-- Cadastro com nick do jogo + nome. Login é pelo nick (único); o nome pode repetir.
alter table profiles drop constraint if exists profiles_username_key;
create unique index if not exists profiles_nick_key on profiles (lower(fortnite_nick)) where fortnite_nick is not null;
create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (user_id, username, fortnite_nick)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'username',''), split_part(new.email,'@',1)), nullif(new.raw_user_meta_data->>'nick',''));
  return new;
end $$;
