import PageHeader from "@/components/PageHeader";
import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
const days: Record<string, number> = { semanal: 7, mensal: 30 };
export default async function Ranking({ searchParams }: { searchParams: { p?: string; s?: string } }) {
  const p = searchParams.p ?? "historico";
  const from = days[p] ? new Date(Date.now() - days[p] * 864e5).toISOString() : null;
  const sb = supabaseServer();
  const { data: seasons } = await sb.from("seasons").select("id,name").order("starts_on");
  const { data, error } = await sb.rpc("ranking_players", { p_from: from, p_season: searchParams.s || null });
  const medal = ["text-gold", "text-slate-300", "text-flame"];
  return (
    <div>
      <PageHeader title="Ranking" sub="Quem está dominando a ilha" mascot="peely" />
      <div className="flex gap-2 mb-4">{["semanal", "mensal", "historico"].map(k =>
        <Link key={k} href={`/ranking?p=${k}${searchParams.s ? "&s=" + searchParams.s : ""}`} className={`px-3 py-1 rounded-full border ${p === k ? "bg-brand border-brand" : "border-line"}`}>{k}</Link>)}</div>
      {!!seasons?.length && <div className="flex flex-wrap gap-2 mb-4 items-center"><span className="text-slate-400 text-sm">Temporada:</span>
        {[{ id: "", name: "Todas" }, ...seasons].map(t => <Link key={t.id} href={`/ranking?p=${p}${t.id ? "&s=" + t.id : ""}`} className={`px-3 py-1 rounded-full border ${(searchParams.s ?? "") === t.id ? "bg-flame text-black border-flame" : "border-line"}`}>{t.name}</Link>)}</div>}
      {error && <p className="text-red-400">Erro ao carregar: {error.message}</p>}
      <div className="overflow-x-auto"><table className="w-full text-left">
        <thead className="text-slate-400 text-sm"><tr>{["#", "Jogador", "Pontos", "Camp.", "Vitórias", "Méd. elim.", "Melhor"].map(h => <th key={h} className="p-2">{h}</th>)}</tr></thead>
        <tbody>{(data ?? []).map((r: any, i: number) => (
          <tr key={r.player_id} className={`border-t border-line ${i < 3 ? medal[i] + " font-bold" : ""}`}>
            <td className="p-2">{i + 1}</td><td><Link href={`/jogadores/${r.player_id}`} className="hover:underline">{r.username}</Link></td><td>{r.total_points}</td><td>{r.championships}</td><td>{r.wins}</td><td>{r.avg_kills}</td><td>{r.best_placement}º</td></tr>))}</tbody>
      </table></div>
      {!data?.length && !error && <p className="text-slate-500 mt-4">Ainda não há campeonatos finalizados.</p>}
    </div>
  );
}
