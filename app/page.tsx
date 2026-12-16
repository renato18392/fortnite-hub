import { supabaseServer } from "@/lib/supabase/server";
import Countdown from "@/components/Countdown";
export const dynamic = "force-dynamic";
export default async function Dashboard() {
  const sb = supabaseServer();
  const [players, done, next, running, top, recent] = await Promise.all([
    sb.from("profiles").select("*", { count: "exact", head: true }),
    sb.from("championships").select("*", { count: "exact", head: true }).eq("status", "finalizado"),
    sb.from("championships").select("*").eq("status", "agendado").gte("starts_at", new Date().toISOString()).order("starts_at").limit(1),
    sb.from("championships").select("id,name,mode").eq("status", "em_andamento"),
    sb.rpc("ranking_players").limit(5),
    sb.from("championships").select("id,name,starts_at").eq("status", "finalizado").order("starts_at", { ascending: false }).limit(5),
  ]);
  const n = next.data?.[0];
  return (
    <div className="space-y-6">
      <section className="card border-brand/50 relative isolate overflow-hidden"><img src="/mascots/llama.png" alt="" className="absolute -right-8 -top-10 h-72 -z-10 blur-[6px] opacity-30" /><img src="/mascots/peely.png" alt="" className="[mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_72%)] absolute right-4 -bottom-2 h-40 -z-10 flutua drop-shadow-[0_10px_25px_rgba(250,204,21,.4)]" />
        <p className="text-ice text-sm uppercase">Próximo campeonato</p>
        {n ? <><h1 className="font-display text-4xl text-white my-2">{n.name}</h1>
          <p className="mb-3 text-slate-400">{new Date(n.starts_at).toLocaleString("pt-BR")} · {n.mode.toUpperCase()}</p><Countdown to={n.starts_at} /></>
          : <p className="mt-2 text-slate-400">Nenhum campeonato agendado.</p>}
      </section>
      <div className="grid grid-cols-2 gap-4">
        <div className="card"><p className="text-slate-400">Jogadores</p><p className="font-display text-3xl text-gold">{players.count ?? 0}</p></div>
        <div className="card"><p className="text-slate-400">Campeonatos realizados</p><p className="font-display text-3xl text-flame">{done.count ?? 0}</p></div>
      </div>
      <div className="grid md:grid-cols-3 gap-4">
        <section className="card"><h2 className="title">Top 5</h2>
          {(top.data ?? []).map((p: any, i: number) => <div key={p.player_id} className="flex justify-between py-1"><span>{i + 1}. {p.username}</span><b className="text-gold">{p.total_points}</b></div>)}
          {!top.data?.length && <p className="text-slate-500">Sem resultados ainda.</p>}</section>
        <section className="card"><h2 className="title">Em andamento</h2>
          {(running.data ?? []).map(c => <p key={c.id}>{c.name} · {c.mode}</p>)}
          {!running.data?.length && <p className="text-slate-500">Nenhum.</p>}</section>
        <section className="card"><h2 className="title">Últimos resultados</h2>
          {(recent.data ?? []).map(c => <p key={c.id}>{c.name}</p>)}
          {!recent.data?.length && <p className="text-slate-500">Nenhum.</p>}</section>
      </div>
    </div>
  );
}
