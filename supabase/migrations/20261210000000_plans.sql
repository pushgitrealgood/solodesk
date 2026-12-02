-- SoloDesk's own subscription: which plan an account is on, kept in step by Stripe's webhook
alter table public.businesses add column plan text not null default 'free' check (plan in ('free', 'solo', 'pro'));
alter table public.businesses add column plan_status text not null default 'active';
alter table public.businesses add column plan_renews_at timestamptz;
alter table public.businesses add column stripe_customer_id text unique;
alter table public.businesses add column stripe_subscription_id text;

-- the plan is only ever changed by the server (Stripe webhook), never by the account itself
create or replace function public.protect_plan() returns trigger
language plpgsql as $$
begin
  if current_setting('request.jwt.claim.role', true) = 'authenticated' and (
    new.plan is distinct from old.plan or new.plan_status is distinct from old.plan_status or
    new.stripe_customer_id is distinct from old.stripe_customer_id or new.stripe_subscription_id is distinct from old.stripe_subscription_id or
    new.stripe_ready is distinct from old.stripe_ready
  ) then
    raise exception 'plan fields are managed by billing';
  end if;
  return new;
end $$;
create trigger protect_plan before update on public.businesses for each row execute function public.protect_plan();
