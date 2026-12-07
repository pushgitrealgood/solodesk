-- Onboarding emails from DeskPop to its own users (welcome, first-client / first-send nudges, trial ending, invite a friend).
-- Each kind goes once per user: the row is written before sending, so two runs can't both send it.
alter table public.businesses add column if not exists tips_email boolean not null default true;

create table if not exists public.lifecycle_emails (
  owner_id uuid not null references auth.users on delete cascade,
  kind text not null,
  sent_at timestamptz not null default now(),
  primary key (owner_id, kind)
);
-- server only (service role): no policies
alter table public.lifecycle_emails enable row level security;
