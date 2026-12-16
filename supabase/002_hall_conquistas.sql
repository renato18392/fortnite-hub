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
