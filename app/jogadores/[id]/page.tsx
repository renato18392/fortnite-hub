import Avatar from "@/components/Avatar";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import PointsChart from "@/components/PointsChart";
export const dynamic = "force-dynamic";
export default async function Perfil({ params }: { params: { id: string } }) {
  const sb = supabaseServer();
  const { data: p } = await sb.from("profiles").select("*").eq("id", params.id).single();
  if (!p) notFound();
  const { data: tm } = await sb.from("team_members").select("team_id").eq("player_id", p.id);
  const ids = (tm ?? []).map(t => t.team_id);
  const { data: adjs } = await sb.from("point_adjustments").select("delta").eq("player_id", p.id);
  const adjTotal = (adjs ?? []).reduce((t: number, a: any) => t + Number(a.delta), 0);
  const [{ data: res }, { data: rank }, { data: ach }] = await Promise.all([
    ids.length ? sb.from("match_results").select("placement,kills,points,matches(match_number,championships(id,name,starts_at,status))").in("team_id", ids) : Promise.resolve({ data: [] as any[] }),
    sb.rpc("ranking_players"),
    sb.from("player_achievements").select("unlocked_at,achievements(name,description,icon)").eq("player_id", p.id),
  ]);
  const rows = (res ?? []).filter((r: any) => r.matches?.championships?.status === "finalizado")
    .sort((a: any, b: any) => a.matches.championships.starts_at.localeCompare(b.matches.championships.starts_at) || a.matches.match_number - b.matches.match_number);
  const n = rows.length, sum = (f: (r: any) => number) => rows.reduce((s: number, r: any) => s + f(r), 0);
  const pos = (rank ?? []).findIndex((r: any) => r.player_id === p.id) + 1;
  const stats = [
    ["Posição", pos ? `${pos}º` : "—"], ["Pontos", sum(r => Number(r.points)) + adjTotal], ["Campeonatos", new Set(rows.map((r: any) => r.matches.championships.id)).size],
    ["Vitórias", rows.filter((r: any) => r.placement === 1).length], ["Eliminações", sum(r => r.kills)],
    ["Média elim.", n ? (sum(r => r.kills) / n).toFixed(2) : "0"], ["Média pontos", n ? (sum(r => Number(r.points)) / n).toFixed(1) : "0"],
    ["Melhor colocação", n ? `${Math.min(...rows.map((r: any) => r.placement))}º` : "—"], ["Melhor partida", n ? Math.max(...rows.map((r: any) => Number(r.points))) : 0],
  ];
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4"><Avatar url={p.avatar_url} name={p.username} size={80} color={p.accent ?? "#facc15"} />
        <div><h1 className="title mb-0">{p.username}</h1><p className="text-ice">{p.fortnite_nick ?? "Nick não informado"} · <a href={`/jogadores/${p.id}/editar`} className="text-sm text-slate-400 underline">editar</a></p></div></div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">{stats.map(([l, v]) => <div key={l as string} className="card"><p className="text-sm text-slate-400">{l}</p><p className="font-display text-3xl text-gold">{v}</p></div>)}</div>
      <section className="card"><h2 className="title">Desempenho por partida</h2>
        <PointsChart data={rows.map((r: any, i: number) => ({ label: `#${i + 1}`, pontos: Number(r.points), elim: r.kills }))} /></section>
      <section className="card"><h2 className="title">Medalhas e conquistas</h2>
        <div className="grid md:grid-cols-2 gap-3">{(ach ?? []).map((a: any) => <div key={a.achievements.name} className="border border-gold/40 rounded-lg p-3">{/\P{ASCII}/u.test(a.achievements.icon ?? "") ? a.achievements.icon : "🏅"} <b>{a.achievements.name}</b>
          <p className="text-sm text-slate-400">{a.achievements.description} · {new Date(a.unlocked_at).toLocaleDateString("pt-BR")}</p></div>)}</div>
        {!ach?.length && <p className="text-slate-500">Nenhuma conquista ainda.</p>}</section>
      <section className="card"><h2 className="title">Histórico</h2>
        {rows.slice().reverse().map((r: any, i: number) => <p key={i} className="text-sm border-t border-line py-1">{r.matches.championships.name} · Partida {r.matches.match_number} — {r.placement}º, {r.kills} elim., {r.points} pts</p>)}
        {!n && <p className="text-slate-500">Sem resultados em campeonatos finalizados.</p>}</section>
    </div>
  );
}
