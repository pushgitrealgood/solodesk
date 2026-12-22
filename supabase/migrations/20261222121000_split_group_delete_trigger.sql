-- Deleting a group: remove its expenses (and so their shares) and payments first, so the
-- cascade to people isn't blocked by the person links. Deleting one person with history
-- is still refused.
create or replace function public.split_before_group_delete() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from split_payments where group_id = old.id;
  delete from split_expenses where group_id = old.id;
  return old;
end $$;
revoke all on function public.split_before_group_delete() from public, anon, authenticated;

drop trigger if exists split_groups_before_delete on public.split_groups;
create trigger split_groups_before_delete before delete on public.split_groups
  for each row execute function public.split_before_group_delete();
