-- storage_used: the parameter `owner` clashed with storage.objects.owner, so it counted every account's files
create or replace function public.storage_used(owner uuid) returns bigint
language sql stable security definer set search_path = public, storage as $$
  select coalesce(sum((o.metadata ->> 'size')::bigint), 0)::bigint
  from storage.objects o
  where o.bucket_id in ('files', 'public') and o.name like storage_used.owner::text || '/%'
$$;
