-- use Supabase's auth.role() to spot a signed-in user (the server's service role may change plan fields)
create or replace function public.protect_plan() returns trigger
language plpgsql as $$
begin
  if auth.role() = 'authenticated' and (
    new.plan is distinct from old.plan or new.plan_status is distinct from old.plan_status or
    new.stripe_customer_id is distinct from old.stripe_customer_id or new.stripe_subscription_id is distinct from old.stripe_subscription_id or
    new.stripe_ready is distinct from old.stripe_ready or new.stripe_account_id is distinct from old.stripe_account_id
  ) then
    raise exception 'plan fields are managed by billing';
  end if;
  return new;
end $$;
