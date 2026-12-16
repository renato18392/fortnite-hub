-- Aba Perfil: novos campos + armazenamento das fotos (bucket público "avatars").
alter table profiles add column if not exists bio text check (char_length(bio) <= 200);
alter table profiles add column if not exists favorite_mode text check (favorite_mode in ('solo','duo','trio'));
alter table profiles add column if not exists accent text not null default '#8b5cf6' check (accent ~ '^#[0-9a-fA-F]{6}$');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- Cada jogador só mexe na própria pasta (nome da pasta = id do usuário logado).
create policy "avatars_leitura" on storage.objects for select using (bucket_id = 'avatars');
create policy "avatars_upload_proprio" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars_update_proprio" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars_delete_proprio" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
