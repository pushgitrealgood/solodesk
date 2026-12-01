-- SoloDesk: one account = one sole trader. Every row belongs to its owner (auth.uid()); row level security keeps
-- each account to its own rows. The client portal never uses the owner's session: the server checks the client's
-- PIN and then reads that client's shared rows with the service role.

create extension if not exists pgcrypto;

-- ───────── the business (one per account) ─────────
create table public.businesses (
  owner_id uuid primary key default auth.uid() references auth.users on delete cascade,
  name text not null default '',
  your_name text not null default '',
  email text not null default '',
  phone text not null default '',
  address text not null default '',
  -- printed on invoices (sort code / account, or a payment link)
  payment_details text not null default '',
  invoice_prefix text not null default 'INV-',
  next_invoice_number integer not null default 1,
  payment_terms_days integer not null default 14 check (payment_terms_days between 0 and 365),
  -- tax estimate options
  student_loan_plan text check (student_loan_plan in ('plan1', 'plan2', 'plan4', 'plan5', 'postgrad')),
  scottish_taxpayer boolean not null default false,
  created_at timestamptz not null default now()
);

-- ───────── clients (a light CRM) ─────────
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (length(trim(name)) > 0),
  contact_name text not null default '',
  email text not null default '',
  phone text not null default '',
  address text not null default '',
  notes text not null default '',
  status text not null default 'active' check (status in ('lead', 'active', 'past')),
  -- client portal: /p/<portal_key>, unlocked with a PIN (bcrypt hash; null = portal off)
  portal_key text not null unique default encode(gen_random_bytes(16), 'hex'),
  pin_hash text,
  failed_attempts integer not null default 0,
  locked_until timestamptz,
  lockouts integer not null default 0,
  created_at timestamptz not null default now()
);
create index clients_owner on public.clients (owner_id, status);

-- ───────── projects, their tasks and messages ─────────
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  client_id uuid references public.clients on delete set null,
  name text not null check (length(trim(name)) > 0),
  status text not null default 'active' check (status in ('enquiry', 'quoted', 'active', 'on_hold', 'done')),
  due date,
  -- the agreed price, for "what's still to invoice"
  quote numeric(12, 2) check (quote >= 0),
  notes text not null default '',
  -- shown in the client's portal
  shared boolean not null default true,
  created_at timestamptz not null default now()
);
create index projects_owner on public.projects (owner_id, status);
create index projects_client on public.projects (client_id);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  project_id uuid not null references public.projects on delete cascade,
  title text not null check (length(trim(title)) > 0),
  done boolean not null default false,
  due date,
  -- client tasks ("send the logo files") are theirs to tick in the portal
  for_client boolean not null default false,
  visible_to_client boolean not null default true,
  position double precision not null default extract(epoch from now()),
  created_at timestamptz not null default now()
);
create index tasks_project on public.tasks (project_id, position);
create index tasks_owner_due on public.tasks (owner_id, done, due);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  project_id uuid not null references public.projects on delete cascade,
  from_client boolean not null default false,
  author text not null default '',
  body text not null check (length(trim(body)) > 0),
  created_at timestamptz not null default now()
);
create index messages_project on public.messages (project_id, created_at);

-- ───────── money ─────────
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  client_id uuid references public.clients on delete set null,
  project_id uuid references public.projects on delete set null,
  number text not null,
  issue_date date not null default current_date,
  due_date date not null default current_date + 14,
  status text not null default 'draft' check (status in ('draft', 'sent', 'paid')),
  paid_date date,
  -- [{ "description": text, "quantity": number, "unit_price": number }]
  items jsonb not null default '[]',
  total numeric(12, 2) not null default 0,
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique (owner_id, number)
);
create index invoices_owner on public.invoices (owner_id, status, issue_date);

-- income and expenses (cash basis: the date money came in / went out). Paid invoices add their income here.
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('income', 'expense')),
  date date not null,
  amount numeric(12, 2) not null check (amount > 0),
  category text not null,
  description text not null default '',
  client_id uuid references public.clients on delete set null,
  invoice_id uuid unique references public.invoices on delete cascade,
  created_at timestamptz not null default now()
);
create index transactions_owner_date on public.transactions (owner_id, date);

-- ───────── row level security: owners only ─────────
do $$
declare t text;
begin
  foreach t in array array['businesses', 'clients', 'projects', 'tasks', 'messages', 'invoices', 'transactions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "owner" on public.%I for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))',
      t
    );
  end loop;
end $$;

-- a row may only point at the owner's own client / project / invoice
create or replace function public.check_owned_refs() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if to_jsonb(new) ? 'client_id' and (to_jsonb(new) ->> 'client_id') is not null
     and not exists (select 1 from clients where id = (to_jsonb(new) ->> 'client_id')::uuid and owner_id = new.owner_id) then
    raise exception 'client not found';
  end if;
  if to_jsonb(new) ? 'project_id' and (to_jsonb(new) ->> 'project_id') is not null
     and not exists (select 1 from projects where id = (to_jsonb(new) ->> 'project_id')::uuid and owner_id = new.owner_id) then
    raise exception 'project not found';
  end if;
  if to_jsonb(new) ? 'invoice_id' and (to_jsonb(new) ->> 'invoice_id') is not null
     and not exists (select 1 from invoices where id = (to_jsonb(new) ->> 'invoice_id')::uuid and owner_id = new.owner_id) then
    raise exception 'invoice not found';
  end if;
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['projects', 'tasks', 'messages', 'invoices', 'transactions'] loop
    execute format('create trigger owned_refs before insert or update on public.%I for each row execute function public.check_owned_refs()', t);
  end loop;
end $$;

-- the next invoice number, taken atomically
create or replace function public.take_invoice_number() returns text
language plpgsql security invoker set search_path = public as $$
declare n integer; p text;
begin
  insert into businesses (owner_id) values (auth.uid()) on conflict (owner_id) do nothing;
  update businesses set next_invoice_number = next_invoice_number + 1
    where owner_id = auth.uid()
    returning next_invoice_number - 1, invoice_prefix into n, p;
  return p || lpad(n::text, 4, '0');
end $$;
grant execute on function public.take_invoice_number() to authenticated;
