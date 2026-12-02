-- private links (no PIN) for one invoice or quote, view tracking, email log, overdue chasers, calendar feed, Stripe

-- each invoice / quote gets its own private link for emails; opening it is recorded
alter table public.invoices add column share_token text not null unique default encode(gen_random_bytes(16), 'hex');
alter table public.invoices add column viewed_at timestamptz;
alter table public.invoices add column view_count integer not null default 0;
alter table public.invoices add column emailed_at timestamptz;
alter table public.invoices add column chasers_sent integer not null default 0;
alter table public.invoices add column last_chased_at timestamptz;

alter table public.quotes add column share_token text not null unique default encode(gen_random_bytes(16), 'hex');
alter table public.quotes add column viewed_at timestamptz;
alter table public.quotes add column view_count integer not null default 0;
alter table public.quotes add column emailed_at timestamptz;

-- calendar feed, chasers on/off, Stripe (Connect account for "Pay now")
alter table public.businesses add column calendar_token text not null unique default encode(gen_random_bytes(16), 'hex');
alter table public.businesses add column email_chasers boolean not null default false;
alter table public.businesses add column stripe_account_id text;
alter table public.businesses add column stripe_ready boolean not null default false;

-- every email sent, and what happened to it (delivered, bounced…) from the provider's webhook
create table public.emails (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('invoice', 'quote', 'approval', 'chaser')),
  to_email text not null,
  subject text not null default '',
  invoice_id uuid references public.invoices on delete set null,
  quote_id uuid references public.quotes on delete set null,
  proof_id uuid references public.proofs on delete set null,
  provider_id text unique,
  status text not null default 'sent' check (status in ('sent', 'delivered', 'bounced', 'complained', 'failed')),
  error text not null default '',
  created_at timestamptz not null default now()
);
create index emails_owner on public.emails (owner_id, created_at desc);
alter table public.emails enable row level security;
create policy "owner" on public.emails for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
