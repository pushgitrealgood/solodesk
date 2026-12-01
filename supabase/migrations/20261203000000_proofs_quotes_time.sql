-- Proofs and sign-off, quotes the client accepts online, time tracking, standalone reminders, receipts and per-user layout prefs.

-- ───────── layout prefs (section order / hidden sections) ─────────
alter table public.businesses add column prefs jsonb not null default '{}';

-- ───────── reminders: a to-do no longer needs a project (optionally a client) ─────────
alter table public.tasks alter column project_id drop not null;
alter table public.tasks add column client_id uuid references public.clients on delete cascade;
create index tasks_client on public.tasks (client_id);

-- ───────── proofs: a design shown to the client for approval, in versions ─────────
create table public.proofs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  project_id uuid not null references public.projects on delete cascade,
  version integer not null default 1,
  title text not null default '',
  -- a Figma / web link, or an uploaded file in storage (files bucket)
  url text,
  file_path text,
  file_type text,
  note text not null default '',
  status text not null default 'waiting' check (status in ('waiting', 'approved', 'changes')),
  client_comment text not null default '',
  responded_by text not null default '',
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  check (url is not null or file_path is not null)
);
create index proofs_project on public.proofs (project_id, version);

-- ───────── quotes ─────────
create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  client_id uuid not null references public.clients on delete cascade,
  project_id uuid references public.projects on delete set null,
  number text not null,
  title text not null check (length(trim(title)) > 0),
  items jsonb not null default '[]',
  total numeric(12, 2) not null default 0,
  deposit_percent integer not null default 0 check (deposit_percent between 0 and 100),
  notes text not null default '',
  status text not null default 'draft' check (status in ('draft', 'sent', 'accepted', 'declined')),
  valid_until date,
  accepted_by text not null default '',
  responded_at timestamptz,
  created_at timestamptz not null default now()
);
create index quotes_client on public.quotes (client_id, status);

-- ───────── time ─────────
alter table public.projects add column hourly_rate numeric(10, 2) check (hourly_rate >= 0);
create table public.time_entries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  project_id uuid not null references public.projects on delete cascade,
  date date not null default current_date,
  minutes integer not null default 0 check (minutes >= 0),
  note text not null default '',
  -- set while the timer runs
  running_since timestamptz,
  invoice_id uuid references public.invoices on delete set null,
  created_at timestamptz not null default now()
);
create index time_project on public.time_entries (project_id, date);
create index time_running on public.time_entries (owner_id) where running_since is not null;

-- ───────── receipts ─────────
alter table public.transactions add column receipt_path text;

-- ───────── row level security + owned refs ─────────
do $$
declare t text;
begin
  foreach t in array array['proofs', 'quotes', 'time_entries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "owner" on public.%I for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))',
      t
    );
    execute format('create trigger owned_refs before insert or update on public.%I for each row execute function public.check_owned_refs()', t);
  end loop;
end $$;

-- the next invoice number for an owner, for server code acting for the client (quote accepted → deposit invoice)
create or replace function public.take_invoice_number_for(owner uuid) returns text
language plpgsql security definer set search_path = public as $$
declare n integer; p text;
begin
  insert into businesses (owner_id) values (owner) on conflict (owner_id) do nothing;
  update businesses set next_invoice_number = next_invoice_number + 1
    where owner_id = owner
    returning next_invoice_number - 1, invoice_prefix into n, p;
  return p || lpad(n::text, 4, '0');
end $$;
revoke execute on function public.take_invoice_number_for(uuid) from public, anon, authenticated;
grant execute on function public.take_invoice_number_for(uuid) to service_role;

-- ───────── storage: one private bucket, each account in its own folder (<owner id>/...) ─────────
insert into storage.buckets (id, name, public, file_size_limit)
values ('files', 'files', false, 26214400)
on conflict (id) do nothing;

create policy "own folder read" on storage.objects for select to authenticated
  using (bucket_id = 'files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own folder write" on storage.objects for insert to authenticated
  with check (bucket_id = 'files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own folder delete" on storage.objects for delete to authenticated
  using (bucket_id = 'files' and (storage.foldername(name))[1] = (select auth.uid())::text);
