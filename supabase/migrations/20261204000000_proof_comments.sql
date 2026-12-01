-- the back-and-forth on a proof: replies from you or the client, between versions
create table public.proof_comments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  proof_id uuid not null references public.proofs on delete cascade,
  from_client boolean not null default false,
  author text not null default '',
  body text not null check (length(trim(body)) > 0),
  created_at timestamptz not null default now()
);
create index proof_comments_proof on public.proof_comments (proof_id, created_at);
alter table public.proof_comments enable row level security;
create policy "owner" on public.proof_comments for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()) and exists (select 1 from public.proofs p where p.id = proof_id and p.owner_id = (select auth.uid())));
