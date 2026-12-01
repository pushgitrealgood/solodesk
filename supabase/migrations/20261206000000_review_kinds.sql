-- approvals cover more than design: what's being reviewed, and change requests as a checklist
alter table public.proofs add column kind text not null default 'design' check (kind in ('design', 'website', 'document'));
alter table public.proof_comments add column is_change boolean not null default false;
alter table public.proof_comments add column resolved_at timestamptz;
