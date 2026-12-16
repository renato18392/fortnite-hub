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
