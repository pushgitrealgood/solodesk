-- Split App: groups share costs. People in a group may or may not have an account (a trip can include someone who never signs up).
create table public.split_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 80),
  join_code text not null unique default encode(gen_random_bytes(9), 'hex'),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.split_people (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.split_groups (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 60),
  user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (group_id, user_id),
  unique (group_id, id)
);

create table public.split_expenses (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.split_groups (id) on delete cascade,
  description text not null check (length(trim(description)) between 1 and 120),
  amount numeric(12, 2) not null check (amount > 0),
  paid_by uuid not null,
  date date not null default current_date,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  -- the payer belongs to the same group; a person who paid for something can't be deleted
  foreign key (group_id, paid_by) references public.split_people (group_id, id) on delete restrict
);

create table public.split_shares (
  expense_id uuid not null references public.split_expenses (id) on delete cascade,
  person_id uuid not null references public.split_people (id) on delete restrict,
  amount numeric(12, 2) not null check (amount >= 0),
  primary key (expense_id, person_id)
);

create table public.split_payments (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.split_groups (id) on delete cascade,
  from_person uuid not null,
  to_person uuid not null,
  amount numeric(12, 2) not null check (amount > 0),
  date date not null default current_date,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (from_person <> to_person),
  foreign key (group_id, from_person) references public.split_people (group_id, id) on delete restrict,
  foreign key (group_id, to_person) references public.split_people (group_id, id) on delete restrict
);

create index on public.split_people (user_id);
create index on public.split_expenses (group_id, date desc);
create index on public.split_payments (group_id, date desc);

create or replace function public.split_is_member(g uuid) returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from split_people where group_id = g and user_id = auth.uid())
$$;
revoke all on function public.split_is_member(uuid) from public, anon;
grant execute on function public.split_is_member(uuid) to authenticated;

alter table public.split_groups enable row level security;
alter table public.split_people enable row level security;
alter table public.split_expenses enable row level security;
alter table public.split_shares enable row level security;
alter table public.split_payments enable row level security;

create policy split_groups_read on public.split_groups for select using (split_is_member(id));
create policy split_groups_rename on public.split_groups for update using (split_is_member(id)) with check (split_is_member(id));
create policy split_groups_delete on public.split_groups for delete using (created_by = auth.uid());

create policy split_people_all on public.split_people for all using (split_is_member(group_id)) with check (split_is_member(group_id));
create policy split_expenses_all on public.split_expenses for all using (split_is_member(group_id)) with check (split_is_member(group_id));
create policy split_payments_all on public.split_payments for all using (split_is_member(group_id)) with check (split_is_member(group_id));
create policy split_shares_all on public.split_shares for all
  using (exists (select 1 from split_expenses e where e.id = expense_id and split_is_member(e.group_id)))
  with check (
    exists (select 1 from split_expenses e join split_people p on p.group_id = e.group_id
            where e.id = expense_id and p.id = person_id and split_is_member(e.group_id))
  );

-- new group: you're its first person
create or replace function public.split_create_group(g_name text, my_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare g uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into split_groups (name, created_by) values (trim(g_name), auth.uid()) returning id into g;
  insert into split_people (group_id, name, user_id) values (g, coalesce(nullif(trim(my_name), ''), 'Me'), auth.uid());
  return g;
end $$;

-- the join page: the group's name and the people nobody has claimed yet (only with the link's code)
create or replace function public.split_group_by_code(code text)
returns table (group_id uuid, group_name text, person_id uuid, person_name text, member boolean)
language sql security definer set search_path = public stable as $$
  select g.id, g.name, p.id, p.name, split_is_member(g.id)
  from split_groups g left join split_people p on p.group_id = g.id and p.user_id is null
  where g.join_code = code
$$;

-- join with the link: as someone already in the group (claim) or as a new person
create or replace function public.split_join_group(code text, my_name text, claim uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare g uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into g from split_groups where join_code = code;
  if g is null then raise exception 'That link has expired'; end if;
  if split_is_member(g) then return g; end if;
  if claim is not null then
    update split_people set user_id = auth.uid() where id = claim and group_id = g and user_id is null;
    if found then return g; end if;
  end if;
  insert into split_people (group_id, name, user_id) values (g, coalesce(nullif(trim(my_name), ''), 'New person'), auth.uid());
  return g;
end $$;

-- a new link (the old one stops working)
create or replace function public.split_new_code(g uuid) returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not split_is_member(g) then raise exception 'not in this group'; end if;
  update split_groups set join_code = encode(gen_random_bytes(9), 'hex') where id = g returning join_code into c;
  return c;
end $$;

revoke all on function public.split_create_group(text, text) from public, anon;
revoke all on function public.split_group_by_code(text) from public, anon;
revoke all on function public.split_join_group(text, text, uuid) from public, anon;
revoke all on function public.split_new_code(uuid) from public, anon;
grant execute on function public.split_create_group(text, text) to authenticated;
grant execute on function public.split_group_by_code(text) to authenticated;
grant execute on function public.split_join_group(text, text, uuid) to authenticated;
grant execute on function public.split_new_code(uuid) to authenticated;
