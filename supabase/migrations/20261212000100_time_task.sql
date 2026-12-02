-- log time against a to-do (optional); the to-do must be yours and on the same project
alter table public.time_entries add column task_id uuid references public.tasks on delete set null;
create index time_task on public.time_entries (task_id) where task_id is not null;

create or replace function public.check_time_task() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.task_id is not null and not exists (select 1 from tasks where id = new.task_id and owner_id = new.owner_id and project_id = new.project_id) then
    raise exception 'to-do not found';
  end if;
  return new;
end $$;
create trigger time_task before insert or update on public.time_entries for each row execute function public.check_time_task();
