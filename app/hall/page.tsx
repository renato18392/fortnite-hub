import EvolutionChart from "@/components/EvolutionChart";
import PageHeader from "@/components/PageHeader";
import Podium from "@/components/Podium";
import { supabaseServer } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export default async function Hall() {
  const sb = supabaseServer();
  const [{ data: hdata, error }, { data: champs }, { data: res }, { data: mem }, { data: hid }] = await Promise.all([
    sb.rpc("hall_of_fame"),
    sb.from("championships").select("id,name,starts_at").eq("status", "finalizado").order("starts_at"),
    sb.from("match_results").select("team_id,points,matches(championship_id)"),
    sb.from("team_members").select("team_id,player_id"), sb.from("profiles").select("id").eq("hidden_in_hall", true)]);
  const hidden = new Set((hid ?? []).map((h: any) => h.id));
  const data = (hdata ?? []).filter((r: any) => !hidden.has(r.player_id));
  const top = [...(data ?? [])].sort((a: any, b: any) => Number(b.total_points) - Number(a.total_points)).slice(0, 5).filter((p: any) => Number(p.total_points) > 0);
  const tmap: Record<string, string[]> = {}; mem?.forEach((m: any) => (tmap[m.team_id] ??= []).push(m.player_id));
  const pts: Record<string, Record<string, number>> = {};
  res?.forEach((r: any) => { const cid = r.matches?.championship_id; (tmap[r.team_id] ?? []).forEach(pid => { pts[pid] ??= {}; pts[pid][cid] = (pts[pid][cid] ?? 0) + Number(r.points); }); });
  const run: Record<string, number> = {};
  const chart = (champs ?? []).map((c: any) => { const row: any = { label: c.name }; top.forEach((p: any) => { run[p.player_id] = (run[p.player_id] ?? 0) + (pts[p.player_id]?.[c.id] ?? 0); row[p.player_id] = run[p.player_id]; }); return row; });
  const lines = top.map((p: any) => ({ key: p.player_id, name: p.username }));
  const by = (k: string) => (data ?? []).map((r: any) => ({ id: r.player_id, name: r.username, value: Number(r[k]) }))
    .filter((r: any) => r.value > 0).sort((a: any, b: any) => b.value - a.value);
  return (
    <div>
      <PageHeader title="🏆 Hall da Fama" sub="Os maiores campeões da comunidade" mascot="peely" />
      
      {error && <p className="text-red-400">{error.message}</p>}
      <div className="grid md:grid-cols-2 gap-4">
        <Podium title="Títulos" rows={by("titles")} unit="títulos" />
        <Podium title="Pontos acumulados" rows={by("total_points")} unit="pts" />
        <Podium title="Eliminações" rows={by("total_kills")} unit="elim." />
        <Podium title="Campeonatos disputados" rows={by("championships")} unit="camp." />
        <Podium title="Conquistas e medalhas" rows={by("achievements")} unit="conq." />
        <Podium title="Prêmios de MVP" rows={by("mvps")} unit="MVPs" />
      </div>
      <section className="card mt-4"><h2 className="title">Evolução dos líderes</h2><EvolutionChart data={chart} lines={lines} /></section>
      <div>
      </div>
    </div>
  );
}
