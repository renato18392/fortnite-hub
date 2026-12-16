import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { pickWinner } from "../actions";
export const dynamic = "force-dynamic";
export default async function Chave({ params }: { params: { id: string } }) {
  const sb = supabaseServer(); const { data: { user } } = await sb.auth.getUser();
  const [{ data: b }, { data: es }, { data: ms }, { data: me }] = await Promise.all([
    sb.from("brackets").select("*").eq("id", params.id).single(),
    sb.from("bracket_entrants").select("id,name").eq("bracket_id", params.id),
    sb.from("bracket_matches").select("*").eq("bracket_id", params.id).order("round").order("position"),
    sb.from("profiles").select("role").eq("user_id", user!.id).single()]);
  if (!b) notFound();
  const admin = me?.role === "admin", nm = (id: string | null) => es?.find(e => e.id === id)?.name ?? "A definir";
  const rounds = Math.max(1, ...(ms ?? []).map(m => m.round));
  const label = (r: number) => ["Final", "Semifinal", "Quartas de final", "Oitavas de final"][rounds - r] ?? `Fase ${r}`;
  const final = ms?.find(m => m.round === rounds);
  return (
    <div className="space-y-4">
      <h1 className="title">{b.name}</h1>
      {final?.winner && <div className="card text-center border-gold"><p className="text-slate-400">Campeão</p><p className="font-display italic text-5xl text-gold">🏆 {nm(final.winner)}</p></div>}
      <div className="flex gap-6 overflow-x-auto pb-4">
        {Array.from({ length: rounds }, (_, i) => i + 1).map(r => (
          <div key={r} className="flex flex-col justify-around gap-4 min-w-[220px]">
            <h2 className="text-ice text-center font-display italic text-xl">{label(r)}</h2>
            {ms?.filter(m => m.round === r).map(m => (
              <div key={m.id} className="card !p-0 overflow-hidden">
                {([["a", m.entrant_a], ["b", m.entrant_b]] as [string, string | null][]).map(([k, id]) => (
                  <form key={k} action={pickWinner} className="border-t first:border-t-0 border-line">
                    <input type="hidden" name="bid" value={b.id} /><input type="hidden" name="round" value={m.round} /><input type="hidden" name="pos" value={m.position} /><input type="hidden" name="win" value={id ?? ""} />
                    <button disabled={!admin || !m.entrant_a || !m.entrant_b || !!m.winner || !id}
                      className={`w-full text-left px-3 py-2 ${m.winner && m.winner === id ? "bg-brand/60 font-bold text-white" : "disabled:text-slate-400"} ${admin && !m.winner && id ? "hover:bg-brand/30" : ""}`}>{nm(id)}</button>
                  </form>))}
              </div>))}
          </div>))}
      </div>
      {admin && <p className="text-sm text-slate-500">Admin: clique no vencedor de cada confronto.</p>}
    </div>
  );
}
