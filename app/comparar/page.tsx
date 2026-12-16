import { supabaseServer } from "@/lib/supabase/server";
import PageHeader from "@/components/PageHeader";
import { playerStats } from "@/lib/stats";
export const dynamic = "force-dynamic";
export default async function Comparar({ searchParams }: { searchParams: { a?: string; b?: string } }) {
  const sb = supabaseServer();
  const { data: ps } = await sb.from("profiles").select("id,username,fortnite_nick").order("username");
  const { a, b } = searchParams;
  const [sa, sb2] = a && b ? await Promise.all([playerStats(sb, a), playerStats(sb, b)]) : [null, null];
  const nm = (id?: string) => ps?.find(p => p.id === id)?.username ?? "";
  return (
    <div>
      <PageHeader title="Comparar" sub="Frente a frente: quem manda mais?" mascot="llama" />
      <form className="card flex flex-wrap gap-2 mb-4">
        {(["a", "b"] as const).map(k => (
          <select key={k} name={k} defaultValue={searchParams[k]} required className="input flex-1 min-w-40">
            <option value="">Jogador {k.toUpperCase()}</option>
            {ps?.map(p => <option key={p.id} value={p.id}>{p.username}{p.fortnite_nick ? ` (${p.fortnite_nick})` : ""}</option>)}
          </select>))}
        <button className="btn">Comparar</button>
      </form>
      {sa && sb2 && (
        <div className="card">
          <div className="grid grid-cols-3 text-center font-display italic text-3xl pb-3"><span className="text-ice">{nm(a)}</span><span /><span className="text-flame">{nm(b)}</span></div>
          {Object.keys(sa).map(k => {
            const x = sa[k], y = sb2[k], low = k === "Melhor colocação";
            const better = x === y ? 0 : (low ? (x && (!y || x < y)) : x > y) ? 1 : 2;
            return (<div key={k} className="grid grid-cols-3 text-center py-2 border-t border-line">
              <b className={better === 1 ? "text-gold text-2xl" : ""}>{x}</b><span className="text-slate-400 text-sm self-center">{k}</span><b className={better === 2 ? "text-gold text-2xl" : ""}>{y}</b></div>);
          })}
        </div>)}
    </div>
  );
}
