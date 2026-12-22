-- Check my Balance (was its own Supabase project) lives here in its own schema, "cmb",
-- so its tables (households, transactions, bills...) don't mix with DeskPop's.
-- Built from Check my Balance's migrations 20261215000000 .. 20261222010000, unchanged
-- except: no pgcrypto line (already installed) and functions search cmb first.
-- The API needs "cmb" in Exposed schemas (dashboard: Settings > API).
create schema if not exists cmb;
grant usage on schema cmb to anon, authenticated, service_role;
alter default privileges in schema cmb grant all on tables to anon, authenticated, service_role;
alter default privileges in schema cmb grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema cmb grant execute on functions to anon, authenticated, service_role;
set search_path = cmb, public, extensions;

-- ===== 20261215000000_init.sql =====
-- Pots: personal / family finances as a spreadsheet workbook.
-- One household = one workbook. Everything is scoped to a household and only its members can see it.
create table households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Our money',
  invite_code text not null unique default encode(gen_random_bytes(6), 'hex'),
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table members (
  household_id uuid not null references households (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'editor' check (role in ('owner', 'editor', 'viewer')),
  display_name text,
  created_at timestamptz not null default now(),
  primary key (household_id, user_id)
);
create index members_user on members (user_id);

-- grid = free spreadsheet; the other kinds are views over the tables below (formulas can read them too)
create table sheets (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households (id) on delete cascade,
  name text not null,
  kind text not null default 'grid' check (kind in ('grid', 'transactions', 'bills', 'budget')),
  position int not null default 0,
  color text,
  hidden boolean not null default false,
  -- grid: { cells: { "A1": "text or =formula" }, fmt: { "A1": "money" | "percent" | "bold" ... }, widths: { "A": 120 } }
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  unique (household_id, name)
);
create index sheets_household on sheets (household_id, position);

create table imports (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households (id) on delete cascade,
  file_name text,
  bank text,
  account text,
  row_count int not null default 0,
  added int not null default 0,
  skipped int not null default 0,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table transactions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households (id) on delete cascade,
  date date not null,
  description text not null default '',
  amount numeric(12, 2) not null default 0, -- money in positive, money out negative
  category text,
  account text,
  notes text,
  import_id uuid references imports (id) on delete set null,
  dedupe_key text, -- same file imported twice adds nothing
  created_at timestamptz not null default now(),
  unique (household_id, dedupe_key)
);
create index transactions_household_date on transactions (household_id, date desc);

create table bills (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households (id) on delete cascade,
  name text not null,
  amount numeric(12, 2) not null default 0, -- positive = what it costs
  category text,
  account text,
  every text not null default 'month' check (every in ('week', 'month', 'year')),
  every_n int not null default 1 check (every_n between 1 and 52),
  next_due date,
  match text, -- words in the bank description that mean this bill was paid
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index bills_household on bills (household_id);

create table budgets (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households (id) on delete cascade,
  category text not null,
  monthly numeric(12, 2) not null default 0,
  position int not null default 0,
  unique (household_id, category)
);

-- dashboard summary cards: any formula, e.g. =SPENT("Groceries") or ='Savings plan'!B12
create table cards (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households (id) on delete cascade,
  label text not null,
  formula text not null,
  format text not null default 'money' check (format in ('money', 'number', 'percent', 'text')),
  color text,
  position int not null default 0
);

-- ───────── access ─────────

create or replace function is_member(hh uuid) returns boolean
language sql stable security definer set search_path = cmb, public, extensions as $$
  select exists (select 1 from members where household_id = hh and user_id = auth.uid());
$$;

create or replace function can_edit(hh uuid) returns boolean
language sql stable security definer set search_path = cmb, public, extensions as $$
  select exists (select 1 from members where household_id = hh and user_id = auth.uid() and role in ('owner', 'editor'));
$$;

create or replace function is_owner(hh uuid) returns boolean
language sql stable security definer set search_path = cmb, public, extensions as $$
  select exists (select 1 from members where household_id = hh and user_id = auth.uid() and role = 'owner');
$$;

alter table households enable row level security;
alter table members enable row level security;
alter table sheets enable row level security;
alter table imports enable row level security;
alter table transactions enable row level security;
alter table bills enable row level security;
alter table budgets enable row level security;
alter table cards enable row level security;

create policy households_read on households for select using (is_member(id));
create policy households_update on households for update using (is_owner(id));

create policy members_read on members for select using (is_member(household_id));
create policy members_leave_or_owner_removes on members for delete using (user_id = auth.uid() or is_owner(household_id));

do $$
declare t text;
begin
  foreach t in array array['sheets', 'imports', 'transactions', 'bills', 'budgets', 'cards'] loop
    execute format('create policy %1$s_read on %1$s for select using (is_member(household_id))', t);
    execute format('create policy %1$s_insert on %1$s for insert with check (can_edit(household_id))', t);
    execute format('create policy %1$s_update on %1$s for update using (can_edit(household_id)) with check (can_edit(household_id))', t);
    execute format('create policy %1$s_delete on %1$s for delete using (can_edit(household_id))', t);
  end loop;
end $$;

-- ───────── setup ─────────

-- First sign-in: a household with starter sheets, a budget and dashboard cards. Returns the household id.
create or replace function create_household(hh_name text default 'Our money', person text default null)
returns uuid language plpgsql security definer set search_path = cmb, public, extensions as $$
declare hh uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select household_id into hh from members where user_id = auth.uid() limit 1;
  if hh is not null then return hh; end if;

  insert into households (name, created_by) values (coalesce(nullif(trim(hh_name), ''), 'Our money'), auth.uid()) returning id into hh;
  insert into members (household_id, user_id, role, display_name) values (hh, auth.uid(), 'owner', person);

  insert into sheets (household_id, name, kind, position) values
    (hh, 'Transactions', 'transactions', 1),
    (hh, 'Budget', 'budget', 2),
    (hh, 'Bills', 'bills', 3);
  insert into sheets (household_id, name, kind, position, data) values
    (hh, 'Planner', 'grid', 4, jsonb_build_object(
      'cells', jsonb_build_object(
        'A1', 'Monthly planner', 'A3', 'Take-home pay', 'B3', '2500',
        'A4', 'Budgeted spending', 'B4', '=SUM(Budget!B:B)',
        'A5', 'Bills (monthly)', 'B5', '=BILLSMONTHLY()',
        'A6', 'Left over', 'B6', '=B3-B4-B5',
        'A8', 'Spent this month', 'B8', '=SPENT()',
        'A9', 'Groceries so far', 'B9', '=SPENT("Groceries")',
        'A10', 'Savings rate', 'B10', '=IF(B3=0,0,B6/B3)'
      ),
      'fmt', jsonb_build_object('A1', 'bold', 'B3', 'money', 'B4', 'money', 'B5', 'money', 'B6', 'money bold', 'B8', 'money', 'B9', 'money', 'B10', 'percent'),
      'widths', jsonb_build_object('A', 200)
    ));

  insert into budgets (household_id, category, monthly, position) values
    (hh, 'Groceries', 400, 1), (hh, 'Eating out', 120, 2), (hh, 'Transport', 150, 3),
    (hh, 'Shopping', 150, 4), (hh, 'Entertainment', 60, 5), (hh, 'Kids', 100, 6), (hh, 'General', 100, 7);

  insert into cards (household_id, label, formula, format, position) values
    (hh, 'Spent this month', '=SPENT()', 'money', 1),
    (hh, 'Left in budget', '=SUM(Budget!B:B)-SPENTBUDGETED()', 'money', 2),
    (hh, 'Bills next 14 days', '=BILLSDUE(14)', 'money', 3),
    (hh, 'Left over (plan)', '=Planner!B6', 'money', 4);
  return hh;
end $$;

-- Join a partner's household with its invite code (as an editor).
create or replace function join_household(code text, person text default null)
returns uuid language plpgsql security definer set search_path = cmb, public, extensions as $$
declare hh uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into hh from households where invite_code = lower(trim(code));
  if hh is null then raise exception 'That invite code isn''t right'; end if;
  insert into members (household_id, user_id, role, display_name) values (hh, auth.uid(), 'editor', person)
  on conflict (household_id, user_id) do nothing;
  return hh;
end $$;

revoke all on function create_household(text, text) from public, anon;
revoke all on function join_household(text, text) from public, anon;
grant execute on function create_household(text, text) to authenticated;
grant execute on function join_household(text, text) to authenticated;

-- ===== 20261216000000_empty_start.sql =====
-- New workbooks start empty: no example budget amounts, no planner sheet with made-up pay.
-- Cards only show figures worked out from the household's own data.
create or replace function create_household(hh_name text default 'Our money', person text default null)
returns uuid language plpgsql security definer set search_path = cmb, public, extensions as $$
declare hh uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select household_id into hh from members where user_id = auth.uid() limit 1;
  if hh is not null then return hh; end if;

  insert into households (name, created_by) values (coalesce(nullif(trim(hh_name), ''), 'Our money'), auth.uid()) returning id into hh;
  insert into members (household_id, user_id, role, display_name) values (hh, auth.uid(), 'owner', person);

  insert into sheets (household_id, name, kind, position) values
    (hh, 'Transactions', 'transactions', 1),
    (hh, 'Budget', 'budget', 2),
    (hh, 'Bills', 'bills', 3);

  insert into cards (household_id, label, formula, format, position) values
    (hh, 'Spent this month', '=SPENT()', 'money', 1),
    (hh, 'Income this month', '=INCOME()', 'money', 2),
    (hh, 'Left in budget', '=SUM(Budget!B:B)-SPENTBUDGETED()', 'money', 3),
    (hh, 'Bills next 14 days', '=BILLSDUE(14)', 'money', 4);
  return hh;
end $$;

-- ===== 20261216010000_accounts.sql =====
-- Bank accounts and cards, each belonging to a person in the household or shared ("Joint").
-- Transactions keep the account's name; this table says whose it is and what kind.
create table accounts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households (id) on delete cascade,
  name text not null,
  owner text not null default 'Joint',
  kind text not null default 'current' check (kind in ('current', 'card', 'savings', 'cash', 'other')),
  position int not null default 0,
  unique (household_id, name)
);

alter table accounts enable row level security;
create policy accounts_read on accounts for select using (is_member(household_id));
create policy accounts_insert on accounts for insert with check (can_edit(household_id));
create policy accounts_update on accounts for update using (can_edit(household_id)) with check (can_edit(household_id));
create policy accounts_delete on accounts for delete using (can_edit(household_id));

-- renaming an account renames it on its transactions and bills too
create or replace function rename_account(acc uuid, new_name text) returns void
language plpgsql security invoker set search_path = cmb, public, extensions as $$
declare old text; hh uuid;
begin
  select name, household_id into old, hh from accounts where id = acc;
  if old is null then raise exception 'No such account'; end if;
  update accounts set name = new_name where id = acc;
  update transactions set account = new_name where household_id = hh and account = old;
  update bills set account = new_name where household_id = hh and account = old;
end $$;
grant execute on function rename_account(uuid, text) to authenticated;

-- ===== 20261216020000_no_default_cards.sql =====
-- Home shows only what people pin from their sheets: no starter cards.
create or replace function create_household(hh_name text default 'Our money', person text default null)
returns uuid language plpgsql security definer set search_path = cmb, public, extensions as $$
declare hh uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select household_id into hh from members where user_id = auth.uid() limit 1;
  if hh is not null then return hh; end if;
  insert into households (name, created_by) values (coalesce(nullif(trim(hh_name), ''), 'Our money'), auth.uid()) returning id into hh;
  insert into members (household_id, user_id, role, display_name) values (hh, auth.uid(), 'owner', person);
  insert into sheets (household_id, name, kind, position) values
    (hh, 'Transactions', 'transactions', 1),
    (hh, 'Budget', 'budget', 2),
    (hh, 'Bills', 'bills', 3);
  return hh;
end $$;

-- ===== 20261216030000_one_off_bills.sql =====
-- One-off bills: due once on next_due, then done.
alter table bills drop constraint bills_every_check;
alter table bills add constraint bills_every_check check (every in ('once', 'week', 'month', 'year'));

-- ===== 20261216040000_categories.sql =====
-- Saved categories, kept apart for money in and money out.
create table categories (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households (id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('in', 'out')),
  position int not null default 0,
  unique (household_id, kind, name)
);

alter table categories enable row level security;
create policy categories_read on categories for select using (is_member(household_id));
create policy categories_insert on categories for insert with check (can_edit(household_id));
create policy categories_update on categories for update using (can_edit(household_id)) with check (can_edit(household_id));
create policy categories_delete on categories for delete using (can_edit(household_id));

-- ===== 20261216050000_email_invites.sql =====
-- Sharing by login only: the owner invites an email address; that account joins when it signs in.
-- The old "anyone with the link" invite code no longer works.
drop function if exists join_household(text, text);
update households set invite_code = encode(gen_random_bytes(16), 'hex');

create table invites (
  household_id uuid not null references households (id) on delete cascade,
  email text not null check (email = lower(trim(email)) and email like '%_@_%'),
  role text not null default 'editor' check (role in ('editor', 'viewer')),
  invited_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (household_id, email)
);

alter table invites enable row level security;
create policy invites_read on invites for select using (is_member(household_id));
create policy invites_owner_adds on invites for insert with check (is_owner(household_id));
create policy invites_owner_removes on invites for delete using (is_owner(household_id));

-- on sign-in: join every household that invited this account's email
create or replace function accept_invites() returns int
language plpgsql security definer set search_path = cmb, public, extensions as $$
declare me text; person text; n int := 0; inv record;
begin
  select lower(email), nullif(trim(raw_user_meta_data ->> 'name'), '') into me, person from auth.users where id = auth.uid();
  if me is null then return 0; end if;
  for inv in select * from invites where email = me loop
    insert into members (household_id, user_id, role, display_name) values (inv.household_id, auth.uid(), inv.role, person)
    on conflict (household_id, user_id) do nothing;
    n := n + 1;
  end loop;
  delete from invites where email = me;
  return n;
end $$;
revoke all on function accept_invites() from public, anon;
grant execute on function accept_invites() to authenticated;

-- who has access (with their login email), for members of the household only
create or replace function household_people(hh uuid)
returns table (user_id uuid, display_name text, role text, email text)
language sql security definer set search_path = cmb, public, extensions stable as $$
  select m.user_id, m.display_name, m.role, u.email::text
  from members m join auth.users u on u.id = m.user_id
  where m.household_id = hh and is_member(hh)
  order by m.created_at
$$;
revoke all on function household_people(uuid) from public, anon;
grant execute on function household_people(uuid) to authenticated;

-- ===== 20261216060000_bill_paid_dates.sql =====
-- Bills ticked off by hand (for when the payment isn't in the imported transactions): the due dates marked paid.
alter table bills add column paid_dates text[] not null default '{}';

-- ===== 20261216070000_recurring_income.sql =====
-- Recurring income lives with bills: income = true means money in on that schedule (salary, rent received, benefits).
alter table bills add column if not exists income boolean not null default false;

-- ===== 20261216080000_notes.sql =====
-- Scratch notes on Home: quick reminders you cross off.
create table notes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households (id) on delete cascade,
  text text not null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

alter table notes enable row level security;
create policy notes_read on notes for select using (is_member(household_id));
create policy notes_insert on notes for insert with check (can_edit(household_id));
create policy notes_update on notes for update using (can_edit(household_id)) with check (can_edit(household_id));
create policy notes_delete on notes for delete using (can_edit(household_id));

-- ===== 20261216090000_pick_lists.sql =====
-- Your own version of the everyday bills / income list (headings = categories). No row = the built-in list.
create table pick_lists (
  household_id uuid not null references households (id) on delete cascade,
  kind text not null check (kind in ('in', 'out')),
  items jsonb not null default '[]',
  primary key (household_id, kind)
);

alter table pick_lists enable row level security;
create policy pick_lists_read on pick_lists for select using (is_member(household_id));
create policy pick_lists_insert on pick_lists for insert with check (can_edit(household_id));
create policy pick_lists_update on pick_lists for update using (can_edit(household_id)) with check (can_edit(household_id));
create policy pick_lists_delete on pick_lists for delete using (can_edit(household_id));

-- ===== 20261216100000_bill_ranges.sql =====
-- Planned items with a range (e.g. presents £200–£300): amount is the top of the range, amount_min the bottom.
alter table bills add column if not exists amount_min numeric;

-- ===== 20261216110000_category_colours.sql =====
-- Category colours you pick: a pick_lists row of kind 'colours', items = { "<category>": <colour slot> }.
alter table pick_lists drop constraint if exists pick_lists_kind_check;
alter table pick_lists add constraint pick_lists_kind_check check (kind in ('in', 'out', 'colours'));

-- ===== 20261217010000_note_positions.sql =====
-- To-do cards share one order with pinned cards on Home (drag to reorder).
alter table notes add column if not exists position double precision;

-- ===== 20261217020000_subcategories.sql =====
-- Sub-category: the item picked under a category (e.g. Car › Car finance).
alter table transactions add column if not exists subcategory text;
alter table bills add column if not exists subcategory text;

-- ===== 20261222010000_invites_google_only.sql =====
-- Invites join only through a Google-verified email. Email sign-up isn't verified, so anyone could
-- otherwise sign up as an invited address and claim the invite.
-- Supabase links a Google sign-in to an existing password account with the same email, so an account
-- that had a password before Google is not trusted either (someone could have made it first).
drop function if exists accept_invites();

create function accept_invites() returns table (joined int, waiting int, reason text)
language plpgsql security definer set search_path = cmb, public, extensions as $$
declare me text; person text; g timestamptz; pw timestamptz; n int := 0; inv record;
begin
  select lower(email), nullif(trim(raw_user_meta_data ->> 'name'), '') into me, person from auth.users where id = auth.uid();
  if me is null then return query select 0, 0, null::text; return; end if;
  if not exists (select 1 from invites where email = me) then return query select 0, 0, null::text; return; end if;

  select min(created_at) into g from auth.identities
  where user_id = auth.uid() and provider = 'google'
    and lower(identity_data ->> 'email') = me and coalesce((identity_data ->> 'email_verified')::boolean, false);
  select min(created_at) into pw from auth.identities where user_id = auth.uid() and provider = 'email';

  if g is null then
    return query select 0, (select count(*)::int from invites where email = me), 'google'; return;
  end if;
  if pw is not null and pw < g then
    return query select 0, (select count(*)::int from invites where email = me), 'password'; return;
  end if;

  for inv in select * from invites where email = me loop
    insert into members (household_id, user_id, role, display_name) values (inv.household_id, auth.uid(), inv.role, person)
    on conflict (household_id, user_id) do nothing;
    n := n + 1;
  end loop;
  delete from invites where email = me;
  return query select n, 0, null::text;
end $$;
revoke all on function accept_invites() from public, anon;
grant execute on function accept_invites() to authenticated;

reset search_path;
