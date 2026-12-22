-- The finance apps share this project's sign-in. Each app records the accounts that use it, so one app's emails
-- (e.g. DeskPop's onboarding nudges) never go to people who only use another app, and the app switcher knows what you use.
create table if not exists public.suite_app_users (
  user_id uuid not null references auth.users (id) on delete cascade,
  app text not null check (app in ('deskpop', 'checkmybalance', 'split')),
  first_seen timestamptz not null default now(),
  primary key (user_id, app)
);
alter table public.suite_app_users enable row level security;
create policy suite_app_users_own_read on public.suite_app_users for select using (user_id = auth.uid());
create policy suite_app_users_own_add on public.suite_app_users for insert with check (user_id = auth.uid());
