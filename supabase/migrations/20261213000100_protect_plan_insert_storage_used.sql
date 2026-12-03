-- protect_plan only ran on UPDATE, so a signed-in user could delete their businesses row and insert it again with
-- plan = 'pro' (or a Stripe account / verified domain). On INSERT from a signed-in user the server-managed fields now
-- always start at their defaults.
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
    elsif new.plan is distinct from old.plan or new.plan_status is distinct from old.plan_status or
      new.plan_renews_at is distinct from old.plan_renews_at or
      new.stripe_customer_id is distinct from old.stripe_customer_id or new.stripe_subscription_id is distinct from old.stripe_subscription_id or
      new.stripe_ready is distinct from old.stripe_ready or new.stripe_account_id is distinct from old.stripe_account_id or
      new.send_domain_id is distinct from old.send_domain_id or new.send_domain_status is distinct from old.send_domain_status or
      new.send_domain_records is distinct from old.send_domain_records or new.portal_domain_status is distinct from old.portal_domain_status then
      raise exception 'these fields are managed by the server';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists protect_plan on public.businesses;
create trigger protect_plan before insert or update on public.businesses for each row execute function public.protect_plan();

-- storage_used(owner) answered for any owner id; a signed-in user now only gets their own (the server's admin client any).
create or replace function public.storage_used(owner uuid) returns bigint
language sql stable security definer set search_path = '' as $$
  select coalesce(sum((o.metadata ->> 'size')::bigint), 0)::bigint
  from storage.objects o
  where o.bucket_id in ('files', 'public') and o.name like storage_used.owner::text || '/%'
    and (auth.role() = 'service_role' or storage_used.owner = auth.uid())
$$;
