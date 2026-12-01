-- your logo / business image: shown in the app, on the client page and on invoices and quotes
alter table public.businesses add column logo_url text;

-- a public bucket for images that clients see (logos); each account writes only its own folder
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('public', 'public', true, 2097152, array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/gif'])
on conflict (id) do nothing;
create policy "own folder write (public)" on storage.objects for insert to authenticated
  with check (bucket_id = 'public' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own folder delete (public)" on storage.objects for delete to authenticated
  using (bucket_id = 'public' and (storage.foldername(name))[1] = (select auth.uid())::text);
