-- money in or out can belong to a project (and so its client), e.g. a cost bought for one job
alter table public.transactions add column project_id uuid references public.projects on delete set null;
create index transactions_project on public.transactions (project_id);
create index transactions_client on public.transactions (client_id);
