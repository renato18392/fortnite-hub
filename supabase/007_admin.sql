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
