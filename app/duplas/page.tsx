import PageHeader from "@/components/PageHeader";
import { supabaseServer } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export default async function Duplas() {
  const sb = supabaseServer();
  const { data, error } = await sb.rpc("ranking_duos");
  const ids = [...new Set((data ?? []).flatMap((d: any) => d.members))] as string[];
  const { data: ps } = ids.length ? await sb.from("profiles").select("id,username").in("id", ids) : { data: [] };
  const nm = (id: string) => ps?.find(p => p.id === id)?.username ?? "?";
  return (
    <div><PageHeader title="Duplas" sub="As melhores parcerias" mascot="llama" />
      {error && <p className="text-red-400">{error.message}</p>}
      <div className="space-y-3">{(data ?? []).map((d: any, i: number) => (
        <div key={d.members.join()} className={`card flex flex-wrap justify-between gap-2 ${i === 0 ? "border-gold" : ""}`}>
          <b className={i === 0 ? "text-gold" : i === 1 ? "text-slate-300" : i === 2 ? "text-flame" : ""}>{i + 1}. {d.members.map(nm).join(" + ")}</b>
          <span className="text-sm text-slate-400">{d.total_points} pts · {d.championships} camp. · {d.wins} vit. · média {d.avg_points} · {d.total_kills} elim.</span>
        </div>))}</div>
      {!data?.length && <p className="text-slate-500">Nenhuma dupla com campeonato finalizado.</p>}
    </div>
  );
}
