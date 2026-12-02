-- how a project is priced: one fixed amount, line items, or by the hour
alter table public.projects add column pricing text not null default 'fixed' check (pricing in ('fixed', 'items', 'hourly'));
alter table public.projects add column items jsonb not null default '[]';

-- sole trader (Self Assessment) or limited company (Corporation Tax), and a company's year end
alter table public.businesses add column business_type text not null default 'sole_trader' check (business_type in ('sole_trader', 'limited'));
alter table public.businesses add column year_end_month integer not null default 3 check (year_end_month between 1 and 12);
