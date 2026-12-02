-- recurring invoices, late-payment interest, storage use, and white label (own sending address + client-page address)

-- an invoice can repeat: the original is the template, each new one is a copy with fresh dates
alter table public.invoices add column repeat text not null default 'none' check (repeat in ('none', 'weekly', 'monthly', 'quarterly', 'yearly'));
alter table public.invoices add column repeat_next date;
alter table public.invoices add column repeat_until date;
alter table public.invoices add column repeat_email boolean not null default false;
alter table public.invoices add column repeat_of uuid references public.invoices on delete set null;
create index invoices_repeat_due on public.invoices (repeat_next) where repeat <> 'none';
-- statutory late-payment interest and fixed fee added once
alter table public.invoices add column late_fee_added boolean not null default false;

-- white label (Pro): sending from your own domain, client pages on your own domain, brand colour
alter table public.businesses add column brand_color text check (brand_color ~ '^#[0-9a-fA-F]{6}$');
alter table public.businesses add column send_domain text unique;
alter table public.businesses add column send_domain_id text;
alter table public.businesses add column send_domain_status text not null default 'none';
alter table public.businesses add column send_domain_records jsonb not null default '[]';
alter table public.businesses add column send_from text not null default 'invoices' check (send_from ~ '^[a-z0-9._-]{1,40}$');
alter table public.businesses add column portal_domain text unique;
alter table public.businesses add column portal_domain_status text not null default 'none';

-- storage used by an account (its folder in both buckets), for plan limits
create or replace function public.storage_used(owner uuid) returns bigint
language sql stable security definer set search_path = public, storage as $$
  select coalesce(sum((metadata ->> 'size')::bigint), 0)::bigint
  from storage.objects
  where bucket_id in ('files', 'public') and name like owner::text || '/%'
$$;
revoke execute on function public.storage_used(uuid) from public, anon;
grant execute on function public.storage_used(uuid) to authenticated, service_role;

-- domains and their status are set by the server only (it verifies them)
create or replace function public.protect_plan() returns trigger
language plpgsql as $$
begin
  if auth.role() = 'authenticated' and (
    new.plan is distinct from old.plan or new.plan_status is distinct from old.plan_status or
    new.stripe_customer_id is distinct from old.stripe_customer_id or new.stripe_subscription_id is distinct from old.stripe_subscription_id or
    new.stripe_ready is distinct from old.stripe_ready or new.stripe_account_id is distinct from old.stripe_account_id or
    new.send_domain_id is distinct from old.send_domain_id or new.send_domain_status is distinct from old.send_domain_status or
    new.send_domain_records is distinct from old.send_domain_records or new.portal_domain_status is distinct from old.portal_domain_status
  ) then
    raise exception 'these fields are managed by the server';
  end if;
  return new;
end $$;
