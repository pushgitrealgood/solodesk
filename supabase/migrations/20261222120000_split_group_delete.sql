-- Deleting a group cascades to its people, expenses, shares and payments. "on delete restrict"
-- on the person links blocked that cascade; "no action" is checked at the end of the statement,
-- so a whole group can go while a single person with history still can't be deleted.
do $$
declare c record;
begin
  for c in
    select conrelid::regclass as tbl, conname, pg_get_constraintdef(oid) as def
    from pg_constraint
    where contype = 'f' and confdeltype = 'r'
      and conrelid in ('public.split_expenses'::regclass, 'public.split_shares'::regclass, 'public.split_payments'::regclass)
  loop
    execute format('alter table %s drop constraint %I', c.tbl, c.conname);
    execute format('alter table %s add constraint %I %s', c.tbl, c.conname, replace(c.def, ' ON DELETE RESTRICT', ''));
  end loop;
end $$;
