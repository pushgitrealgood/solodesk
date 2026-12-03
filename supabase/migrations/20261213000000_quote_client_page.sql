-- A quote can be marked Sent without showing on the client's page (sent another way: your own email, a PDF, in person).
-- The private link still opens it so they can accept or decline.
alter table public.quotes add column on_client_page boolean not null default true;
