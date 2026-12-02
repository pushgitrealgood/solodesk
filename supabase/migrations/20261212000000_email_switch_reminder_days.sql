-- Account → Connections: emailing clients on/off, and which days after the due date overdue reminders go out
alter table public.businesses add column email_on boolean not null default true;
alter table public.businesses add column chaser_days integer[] not null default '{1,7,14}';
alter table public.businesses add constraint chaser_days_sane check (cardinality(chaser_days) between 1 and 6 and 1 <= all(chaser_days) and 365 >= all(chaser_days));
