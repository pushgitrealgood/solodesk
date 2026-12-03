-- Referrals and affiliates.
--  referrers: a code that brings in new accounts. kind 'customer' (a DeskPop user's invite link: a free month each) or
--  'affiliate' (a partner paid a share of each payment for a number of months).
--  businesses.referred_by: the code a new account signed up with (set by the server only).
--  referral_earnings: one row per reward: a commission on a paid Stripe invoice, or a free-month credit.
--  status: pending (owed) → paid (paid out) or applied (credit given); a refund makes it reversed, or clawback when it
--  was already paid out (taken off the next payout, then reversed).

create table public.referrers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9][a-z0-9-]{2,31}$'),
  kind text not null check (kind in ('customer', 'affiliate')),
  owner_id uuid references auth.users (id) on delete cascade,
  name text not null default '',
  email text not null default '',
  commission_rate numeric not null default 0.30 check (commission_rate between 0 and 1),
  commission_months integer not null default 12 check (commission_months between 1 and 120),
  active boolean not null default true,
  notes text not null default '',
  created_at timestamptz not null default now()
);
create unique index referrers_one_per_owner on public.referrers (owner_id) where kind = 'customer';
alter table public.referrers enable row level security;
-- you can see your own invite code; everything else goes through the server
create policy "own invite code" on public.referrers for select to authenticated using (owner_id = (select auth.uid()));

alter table public.businesses add column referred_by text references public.referrers (code) on update cascade on delete set null;
alter table public.businesses add column referred_at timestamptz;

create table public.referral_earnings (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.referrers (id) on delete cascade,
  referred_owner uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('commission', 'free_month')),
  stripe_invoice_id text unique,
  stripe_charge_id text,
  amount_paid numeric not null default 0,
  amount numeric not null default 0,
  status text not null default 'pending' check (status in ('pending', 'applied', 'paid', 'reversed', 'clawback')),
  created_at timestamptz not null default now(),
  settled_at timestamptz
);
create index referral_earnings_referrer on public.referral_earnings (referrer_id, status);
alter table public.referral_earnings enable row level security;
-- referrers can see the rewards on their own code (not who the referred account is: the app only shows counts)
create policy "own rewards" on public.referral_earnings for select to authenticated
  using (exists (select 1 from public.referrers r where r.id = referrer_id and r.owner_id = (select auth.uid())));

-- referred_by / referred_at are set by the server, never by the account itself (it would let you credit a friend, or yourself)
create or replace function public.protect_plan() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.role() = 'authenticated' then
    if tg_op = 'INSERT' then
      new.plan := 'free';
      new.plan_status := 'active';
      new.plan_renews_at := null;
      new.stripe_customer_id := null;
      new.stripe_subscription_id := null;
      new.stripe_ready := false;
      new.stripe_account_id := null;
      new.send_domain_id := null;
      new.send_domain_status := 'none';
      new.send_domain_records := '[]'::jsonb;
      new.portal_domain_status := 'none';
      new.referred_by := null;
      new.referred_at := null;
    elsif new.plan is distinct from old.plan or new.plan_status is distinct from old.plan_status or
      new.plan_renews_at is distinct from old.plan_renews_at or
      new.stripe_customer_id is distinct from old.stripe_customer_id or new.stripe_subscription_id is distinct from old.stripe_subscription_id or
      new.stripe_ready is distinct from old.stripe_ready or new.stripe_account_id is distinct from old.stripe_account_id or
      new.send_domain_id is distinct from old.send_domain_id or new.send_domain_status is distinct from old.send_domain_status or
      new.send_domain_records is distinct from old.send_domain_records or new.portal_domain_status is distinct from old.portal_domain_status or
      new.referred_by is distinct from old.referred_by or new.referred_at is distinct from old.referred_at then
      raise exception 'these fields are managed by the server';
    end if;
  end if;
  return new;
end $$;
