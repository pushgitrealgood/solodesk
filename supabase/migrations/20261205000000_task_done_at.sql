-- when a to-do was ticked (for "Sam ticked off …" in the activity bell)
alter table public.tasks add column done_at timestamptz;
