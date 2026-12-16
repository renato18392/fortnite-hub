-- FORTNITE COMPETITIVE HUB — Etapa 1: schema, regras e permissões (Supabase/Postgres)
-- Execute no SQL Editor do Supabase. Depois, torne-se admin:
--   update profiles set role='admin' where user_id = '<seu auth.users.id>';

create extension if not exists pgcrypto;

-- ========== PERFIS ==========
-- user_id é opcional: o admin pode cadastrar jogadores que ainda não criaram conta.
create table profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  username text not null unique,
  fortnite_nick text,
  avatar_url text,
  role text not null default 'player' check (role in ('admin','player')),
  created_at timestamptz not null default now()
);

create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where user_id = auth.uid() and role = 'admin');
$$;

-- Cria o perfil automaticamente no cadastro
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (user_id, username)
  values (new.id, coalesce(new.raw_user_meta_data->>'username', split_part(new.email,'@',1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Impede que jogador altere o próprio cargo
create function protect_role() returns trigger language plpgsql as $$
begin
  if new.role is distinct from old.role and not is_admin() then
    raise exception 'Somente administradores podem alterar cargos';
  end if;
  return new;
end $$;
create trigger profiles_protect_role before update on profiles
  for each row execute function protect_role();

-- ========== TEMPORADAS E CAMPEONATOS ==========
create table seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  starts_on date not null,
  ends_on date,
  created_at timestamptz not null default now()
);

create table championships (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  starts_at timestamptz not null,
  mode text not null check (mode in ('solo','duo','trio')),
  format text not null default 'pontos' check (format in ('pontos','eliminatorio')),
  status text not null default 'agendado' check (status in ('agendado','em_andamento','finalizado')),
  max_participants int check (max_participants > 0),
  season_id uuid references seasons(id) on delete set null,
  -- Regras configuráveis por campeonato (nada fixo no código):
  scoring jsonb not null default '{"placement":{"1":12,"2":9,"3":7,"4":5,"5":4},"kill_points":1}',
  mvp_weights jsonb not null default '{"kills":3,"placement":2,"points":1}',
  created_at timestamptz not null default now()
);

-- Participante = time dentro do campeonato (solo = time de 1).
-- A mesma pessoa pode estar em times diferentes em campeonatos diferentes.
create table teams (
  id uuid primary key default gen_random_uuid(),
  championship_id uuid not null references championships(id) on delete cascade,
  name text not null
);
create table team_members (
  team_id uuid references teams(id) on delete cascade,
  player_id uuid references profiles(id) on delete cascade,
  primary key (team_id, player_id)
);

-- ========== PARTIDAS E RESULTADOS ==========
create table matches (
  id uuid primary key default gen_random_uuid(),
  championship_id uuid not null references championships(id) on delete cascade,
  match_number int not null,
  played_at timestamptz,
  unique (championship_id, match_number)
);

create table match_results (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references matches(id) on delete cascade,
  team_id uuid not null references teams(id) on delete cascade,
  placement int not null check (placement > 0),
  kills int not null default 0 check (kills >= 0),
  bonus numeric not null default 0,
  points numeric not null default 0, -- calculado por trigger
  unique (match_id, team_id)         -- evita pontuação duplicada
);

create table match_result_history (
  id uuid primary key default gen_random_uuid(),
  result_id uuid, match_id uuid, team_id uuid,
  op text not null,
  old_placement int, old_kills int, old_bonus numeric, old_points numeric,
  changed_by uuid default auth.uid(),
  changed_at timestamptz not null default now()
);

create function calc_points() returns trigger language plpgsql as $$
declare s jsonb;
begin
  select c.scoring into s from matches m join championships c on c.id = m.championship_id
   where m.id = new.match_id;
  new.points := coalesce((s->'placement'->>new.placement::text)::numeric, 0)
              + new.kills * coalesce((s->>'kill_points')::numeric, 0)
              + new.bonus;
  return new;
end $$;
create trigger results_calc before insert or update on match_results
  for each row execute function calc_points();

create function log_result_change() returns trigger language plpgsql security definer as $$
begin
  if tg_op = 'UPDATE' and (old.placement, old.kills, old.bonus) is not distinct from (new.placement, new.kills, new.bonus) then
    return new;
  end if;
  insert into match_result_history(result_id, match_id, team_id, op, old_placement, old_kills, old_bonus, old_points)
  values (old.id, old.match_id, old.team_id, tg_op, old.placement, old.kills, old.bonus, old.points);
  return coalesce(new, old);
end $$;
create trigger results_history after update or delete on match_results
  for each row execute function log_result_change();

-- Mudou a regra de pontuação? Recalcula tudo, sem duplicar.
create function recalc_championship() returns trigger language plpgsql as $$
begin
  if new.scoring is distinct from old.scoring then
    update match_results set bonus = bonus
     where match_id in (select id from matches where championship_id = new.id);
  end if;
  return new;
end $$;
create trigger championships_recalc after update on championships
  for each row execute function recalc_championship();

-- MVP por partida (calculado pelo app com mvp_weights; admin pode corrigir)
create table match_mvp (
  match_id uuid primary key references matches(id) on delete cascade,
  player_id uuid not null references profiles(id) on delete cascade,
  is_manual boolean not null default false
);

-- ========== AGENDA ==========
create table events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  starts_at timestamptz not null,
  mode text check (mode in ('solo','duo','trio')),
  championship_id uuid references championships(id) on delete set null,
  status text not null default 'agendado' check (status in ('agendado','cancelado','realizado')),
  created_at timestamptz not null default now()
);
create table event_participants (
  event_id uuid references events(id) on delete cascade,
  player_id uuid references profiles(id) on delete cascade,
  primary key (event_id, player_id)
);

-- ========== CHAVEAMENTO (independente dos campeonatos por pontos) ==========
create table brackets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  mode text not null check (mode in ('solo','duo','trio')),
  created_at timestamptz not null default now()
);
create table bracket_entrants (
  id uuid primary key default gen_random_uuid(),
  bracket_id uuid not null references brackets(id) on delete cascade,
  name text not null,
  seed int,
  player_ids uuid[] not null default '{}'
);
create table bracket_matches (
  id uuid primary key default gen_random_uuid(),
  bracket_id uuid not null references brackets(id) on delete cascade,
  round int not null,       -- 1 = primeira fase
  position int not null,
  entrant_a uuid references bracket_entrants(id),
  entrant_b uuid references bracket_entrants(id),
  winner uuid references bracket_entrants(id),
  unique (bracket_id, round, position)
);

-- ========== CONQUISTAS ==========
create table achievements (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text not null,
  icon text not null default 'medal',
  criteria_type text not null,  -- ex.: titulos, eliminacoes, vitorias_seguidas, campeonatos, mvps, personalizada
  criteria_value numeric,
  is_custom boolean not null default false
);
create table player_achievements (
  player_id uuid references profiles(id) on delete cascade,
  achievement_id uuid references achievements(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (player_id, achievement_id)
);

-- ========== RANKINGS (calculados, nunca digitados) ==========
-- Use p_from/p_to para semanal/mensal, p_season para temporada; sem filtros = histórico.
create function ranking_players(p_from timestamptz default null, p_to timestamptz default null, p_season uuid default null)
returns table (player_id uuid, username text, fortnite_nick text, total_points numeric,
               championships bigint, wins bigint, avg_kills numeric, best_placement int)
language sql stable as $$
  select p.id, p.username, p.fortnite_nick,
         coalesce(sum(r.points),0), count(distinct c.id),
         count(*) filter (where r.placement = 1),
         round(avg(r.kills),2), min(r.placement)
  from profiles p
  join team_members tm on tm.player_id = p.id
  join match_results r on r.team_id = tm.team_id
  join matches m on m.id = r.match_id
  join championships c on c.id = m.championship_id and c.status = 'finalizado'
  where (p_from is null or c.starts_at >= p_from) and (p_to is null or c.starts_at < p_to)
    and (p_season is null or c.season_id = p_season)
  group by p.id
  order by 4 desc, 6 desc;
$$;

-- Ranking de duplas: agrupa pelo CONJUNTO de integrantes (mesma pessoa pode ter várias duplas)
create function ranking_duos(p_from timestamptz default null, p_to timestamptz default null, p_season uuid default null)
returns table (members uuid[], total_points numeric, championships bigint, wins bigint,
               avg_points numeric, total_kills bigint)
language sql stable as $$
  with team_sets as (
    select t.id as team_id, array_agg(tm.player_id order by tm.player_id) as members
    from teams t join team_members tm on tm.team_id = t.id
    join championships c on c.id = t.championship_id and c.mode = 'duo'
    group by t.id
  )
  select s.members, sum(r.points), count(distinct c.id), count(*) filter (where r.placement = 1),
         round(avg(r.points),2), sum(r.kills)
  from team_sets s
  join match_results r on r.team_id = s.team_id
  join matches m on m.id = r.match_id
  join championships c on c.id = m.championship_id and c.status = 'finalizado'
  where (p_from is null or c.starts_at >= p_from) and (p_to is null or c.starts_at < p_to)
    and (p_season is null or c.season_id = p_season)
  group by s.members
  order by 2 desc;
$$;

-- ========== RLS: todos logados leem; só admin escreve ==========
do $$
declare t text;
begin
  foreach t in array array['profiles','seasons','championships','teams','team_members','matches',
    'match_results','match_result_history','match_mvp','events','event_participants','brackets',
    'bracket_entrants','bracket_matches','achievements','player_achievements']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "ler_logados" on %I for select to authenticated using (true)', t);
    execute format('create policy "admin_escreve" on %I for all to authenticated using (is_admin()) with check (is_admin())', t);
  end loop;
end $$;

-- Jogador pode editar apenas nome/nick/avatar do próprio perfil (cargo protegido pelo trigger)
create policy "editar_proprio_perfil" on profiles for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Etapa 2/3: Hall da Fama + conquistas automáticas. Rode depois de schema.sql.
create view champ_winners as
  select distinct on (c.id) c.id as championship_id, t.id as team_id
  from championships c join teams t on t.championship_id = c.id join match_results r on r.team_id = t.id
  where c.status = 'finalizado'
  group by c.id, t.id order by c.id, sum(r.points) desc, sum(r.kills) desc;

create function hall_of_fame() returns table (player_id uuid, username text, titles bigint, total_points numeric,
  total_kills bigint, championships bigint, achievements bigint, mvps bigint)
language sql stable as $$
  select p.id, p.username,
    (select count(*) from team_members tm join champ_winners w on w.team_id = tm.team_id where tm.player_id = p.id),
    coalesce(s.pts,0), coalesce(s.kills,0), coalesce(s.champs,0),
    (select count(*) from player_achievements pa where pa.player_id = p.id),
    (select count(*) from match_mvp mv where mv.player_id = p.id)
  from profiles p
  left join lateral (
    select sum(r.points) pts, sum(r.kills) kills, count(distinct c.id) champs
    from team_members tm join match_results r on r.team_id = tm.team_id
    join matches m on m.id = r.match_id join championships c on c.id = m.championship_id and c.status = 'finalizado'
    where tm.player_id = p.id) s on true;
$$;

-- Ao finalizar um campeonato, desbloqueia conquistas automaticamente (sem duplicar).
create function unlock_achievements() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'finalizado' and old.status is distinct from 'finalizado' then
    insert into player_achievements (player_id, achievement_id)
    select h.player_id, a.id from hall_of_fame() h join achievements a on not a.is_custom and (
         (a.criteria_type = 'titulos'      and h.titles       >= a.criteria_value)
      or (a.criteria_type = 'eliminacoes'  and h.total_kills  >= a.criteria_value)
      or (a.criteria_type = 'campeonatos'  and h.championships >= a.criteria_value)
      or (a.criteria_type = 'mvps'         and h.mvps         >= a.criteria_value))
    on conflict do nothing;
  end if;
  return new;
end $$;
create trigger championships_unlock after update on championships for each row execute function unlock_achievements();

insert into achievements (name, description, icon, criteria_type, criteria_value) values
 ('PRIMEIRO TÍTULO','Vencer o primeiro campeonato','trophy','titulos',1),
 ('LENDA','Vencer 5 campeonatos','crown','titulos',5),
 ('CENTENÁRIO','Alcançar 100 eliminações','target','eliminacoes',100),
 ('PARTICIPATIVO','Disputar 10 campeonatos','flag','campeonatos',10),
 ('MVP','Conquistar 3 prêmios de MVP','star','mvps',3);
-- Permite que o script de admin (service role, sem auth.uid) defina o cargo.
-- Jogadores logados continuam sem poder se promover.
create or replace function protect_role() returns trigger language plpgsql as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not is_admin() then
    raise exception 'Somente administradores podem alterar cargos';
  end if;
  return new;
end $$;
-- Cadastro com nick do jogo + nome. Login é pelo nick (único); o nome pode repetir.
alter table profiles drop constraint if exists profiles_username_key;
create unique index if not exists profiles_nick_key on profiles (lower(fortnite_nick)) where fortnite_nick is not null;
create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (user_id, username, fortnite_nick)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'username',''), split_part(new.email,'@',1)), nullif(new.raw_user_meta_data->>'nick',''));
  return new;
end $$;
-- Sequência máxima de vitórias (1º lugar) de um jogador, em ordem cronológica.
create or replace function win_streak(p_player uuid) returns int language sql stable as $$
  with seq as (
    select mr.placement = 1 as win, row_number() over (order by c.starts_at, m.match_number) as rn
    from team_members tm join match_results mr on mr.team_id = tm.team_id
    join matches m on m.id = mr.match_id
    join championships c on c.id = m.championship_id and c.status = 'finalizado'
    where tm.player_id = p_player),
  g as (select rn - row_number() over (order by rn) as grp from seq where win)
  select coalesce(max(cnt), 0)::int from (select count(*) cnt from g group by grp) x;
$$;

create or replace function unlock_achievements() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'finalizado' and old.status is distinct from 'finalizado' then
    insert into player_achievements (player_id, achievement_id)
    select h.player_id, a.id from hall_of_fame() h join achievements a on a.criteria_type <> 'personalizada' and (
         (a.criteria_type = 'titulos'           and h.titles        >= a.criteria_value)
      or (a.criteria_type = 'eliminacoes'       and h.total_kills   >= a.criteria_value)
      or (a.criteria_type = 'campeonatos'       and h.championships >= a.criteria_value)
      or (a.criteria_type = 'mvps'              and h.mvps          >= a.criteria_value)
      or (a.criteria_type = 'vitorias_seguidas' and win_streak(h.player_id) >= a.criteria_value))
    on conflict do nothing;
  end if;
  return new;
end $$;

insert into achievements (name, description, icon, criteria_type, criteria_value)
values ('DOMINANTE', 'Conquistar 3 vitórias consecutivas', '🔥', 'vitorias_seguidas', 3)
on conflict (name) do nothing;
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
-- Painel admin: ajuste de pontos, ocultar do Hall, remover jogador.
alter table profiles add column if not exists hidden_in_hall boolean not null default false;

create table if not exists point_adjustments (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references profiles(id) on delete cascade,
  delta numeric not null check (delta <> 0),
  reason text not null,
  season_id uuid references seasons(id) on delete set null,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);
alter table point_adjustments enable row level security;
create policy "ler_logados" on point_adjustments for select to authenticated using (true);
create policy "admin_escreve" on point_adjustments for all to authenticated using (is_admin()) with check (is_admin());

-- Remover jogador: apaga perfil, times vazios e a conta de login. Só admin; nunca remove admin.
create or replace function admin_delete_player(p_profile uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_uid uuid; v_role text;
begin
  if not is_admin() then raise exception 'Somente administradores'; end if;
  select user_id, role into v_uid, v_role from profiles where id = p_profile;
  if v_role = 'admin' then raise exception 'Não é possível remover um administrador'; end if;
  delete from profiles where id = p_profile;
  delete from teams t where not exists (select 1 from team_members tm where tm.team_id = t.id);
  if v_uid is not null then delete from auth.users where id = v_uid; end if;
end $$;
revoke all on function admin_delete_player(uuid) from public, anon;
grant execute on function admin_delete_player(uuid) to authenticated;

-- Ranking e Hall agora somam os ajustes de pontos.
create or replace function ranking_players(p_from timestamptz default null, p_to timestamptz default null, p_season uuid default null)
returns table (player_id uuid, username text, fortnite_nick text, total_points numeric,
               championships bigint, wins bigint, avg_kills numeric, best_placement int)
language sql stable as $$
  with res as (
    select tm.player_id, r.points, r.kills, r.placement, c.id as cid
    from team_members tm join match_results r on r.team_id = tm.team_id
    join matches m on m.id = r.match_id
    join championships c on c.id = m.championship_id and c.status = 'finalizado'
    where (p_from is null or c.starts_at >= p_from) and (p_to is null or c.starts_at < p_to)
      and (p_season is null or c.season_id = p_season)),
  adj as (
    select pa.player_id, sum(pa.delta) as d from point_adjustments pa
    where (p_from is null or pa.created_at >= p_from) and (p_to is null or pa.created_at < p_to)
      and (p_season is null or pa.season_id = p_season)
    group by pa.player_id)
  select p.id, p.username, p.fortnite_nick,
    coalesce((select sum(points) from res where res.player_id = p.id), 0) + coalesce((select d from adj where adj.player_id = p.id), 0),
    (select count(distinct cid) from res where res.player_id = p.id),
    (select count(*) from res where res.player_id = p.id and placement = 1),
    (select round(avg(kills), 2) from res where res.player_id = p.id),
    (select min(placement) from res where res.player_id = p.id)
  from profiles p
  where exists (select 1 from res where res.player_id = p.id) or exists (select 1 from adj where adj.player_id = p.id)
  order by 4 desc, 6 desc;
$$;

create or replace function hall_of_fame() returns table (player_id uuid, username text, titles bigint, total_points numeric,
  total_kills bigint, championships bigint, achievements bigint, mvps bigint)
language sql stable as $$
  select p.id, p.username,
    (select count(*) from team_members tm join champ_winners w on w.team_id = tm.team_id where tm.player_id = p.id),
    coalesce(s.pts,0) + coalesce((select sum(delta) from point_adjustments pa where pa.player_id = p.id), 0),
    coalesce(s.kills,0), coalesce(s.champs,0),
    (select count(*) from player_achievements pa where pa.player_id = p.id),
    (select count(*) from match_mvp mv where mv.player_id = p.id)
  from profiles p
  left join lateral (
    select sum(r.points) pts, sum(r.kills) kills, count(distinct c.id) champs
    from team_members tm join match_results r on r.team_id = tm.team_id
    join matches m on m.id = r.match_id join championships c on c.id = m.championship_id and c.status = 'finalizado'
    where tm.player_id = p.id) s on true;
$$;
