export async function playerStats(sb: any, id: string): Promise<Record<string, number>> {
  const { data: tm } = await sb.from("team_members").select("team_id").eq("player_id", id);
  const ids = (tm ?? []).map((t: any) => t.team_id);
  const { data } = ids.length ? await sb.from("match_results").select("placement,kills,points,matches(championships(id,status))").in("team_id", ids) : { data: [] };
  const { data: adj } = await sb.from("point_adjustments").select("delta").eq("player_id", id);
  const rows = (data ?? []).filter((r: any) => r.matches?.championships?.status === "finalizado"), n = rows.length;
  const sum = (f: (r: any) => number) => rows.reduce((s: number, r: any) => s + f(r), 0);
  return {
    "Pontos": sum(r => Number(r.points)) + (adj ?? []).reduce((t: number, a: any) => t + Number(a.delta), 0), "Eliminações": sum(r => r.kills), "Vitórias": rows.filter((r: any) => r.placement === 1).length,
    "Campeonatos": new Set(rows.map((r: any) => r.matches.championships.id)).size,
    "Média de pontos": n ? +(sum(r => Number(r.points)) / n).toFixed(1) : 0, "Média de elim.": n ? +(sum(r => r.kills) / n).toFixed(2) : 0,
    "Melhor colocação": n ? Math.min(...rows.map((r: any) => r.placement)) : 0, "Melhor partida": n ? Math.max(...rows.map((r: any) => Number(r.points))) : 0,
  };
}
