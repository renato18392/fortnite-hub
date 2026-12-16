import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { addTeam, addMatch, saveResult, setStatus, saveScoring, editCamp, setMvp } from "./actions";
export const dynamic = "force-dynamic";
export default async function Camp({ params }: { params: { id: string } }) {
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const [{ data: c }, { data: teams }, { data: matches }, { data: me }, { data: players }] = await Promise.all([
    sb.from("championships").select("*").eq("id", params.id).single(),
    sb.from("teams").select("id,name,team_members(profiles(id,username))").eq("championship_id", params.id),
    sb.from("matches").select("id,match_number,match_results(team_id,placement,kills,bonus,points)").eq("championship_id", params.id).order("match_number"),
    sb.from("profiles").select("role").eq("user_id", user!.id).single(),
    sb.from("profiles").select("id,username").order("username"),
  ]);
  if (!c) notFound();
  const admin = me?.role === "admin";
  const tname = (id: string) => teams?.find(t => t.id === id)?.name ?? "?";
  const { data: mvps } = await sb.from("match_mvp").select("match_id,player_id,is_manual").in("match_id", (matches ?? []).map(m => m.id));
  const mvpUI = (m: any) => {
    const w = c.mvp_weights, mx = Math.max(1, ...m.match_results.map((r: any) => r.placement));
    const sug = [...m.match_results].map((r: any) => ({ id: r.team_id, s: r.kills * w.kills + (mx - r.placement + 1) * w.placement + Number(r.points) * w.points })).sort((a, b) => b.s - a.s)[0]?.id;
    const cur = mvps?.find((v: any) => v.match_id === m.id);
    const sugNames = teams?.find(t => t.id === sug)?.team_members.map((x: any) => x.profiles?.username).join(" + ");
    const cand = m.match_results.flatMap((r: any) => teams?.find(t => t.id === r.team_id)?.team_members.map((x: any) => x.profiles) ?? []);
    return (<div className="mt-2 text-sm">
      {cur ? <p className="text-gold">⭐ MVP: <b>{players?.find(p => p.id === cur.player_id)?.username}</b></p> : sug ? <p className="text-slate-400">MVP sugerido (pelos pesos do campeonato): {sugNames}</p> : null}
      {admin && cand.length > 0 && <form action={setMvp} className="flex gap-2 mt-1"><input type="hidden" name="cid" value={c.id} /><input type="hidden" name="match_id" value={m.id} />
        <select name="player_id" defaultValue={cur?.player_id} className="input">{cand.map((p: any) => <option key={p.id} value={p.id}>{p.username}</option>)}</select><button className="btn">Definir MVP</button></form>}
    </div>);
  };
  const total: Record<string, { pts: number; kills: number; wins: number }> = {};
  (teams ?? []).forEach(t => (total[t.id] = { pts: 0, kills: 0, wins: 0 }));
  (matches ?? []).forEach(m => m.match_results.forEach((r: any) => { const x = total[r.team_id]; if (x) { x.pts += Number(r.points); x.kills += r.kills; x.wins += r.placement === 1 ? 1 : 0; } }));
  const table = Object.entries(total).sort((a, b) => b[1].pts - a[1].pts || b[1].kills - a[1].kills);
  return (
    <div className="space-y-6">
      <div><h1 className="title mb-1">{c.name}</h1>
        <p className="text-slate-400">{new Date(c.starts_at).toLocaleString("pt-BR")} · {c.mode.toUpperCase()} · {c.status.replace("_", " ")}</p></div>
      <section className="card"><h2 className="title">Classificação</h2>
        {table.map(([id, v], i) => (
          <div key={id} className={`flex justify-between py-1 border-t border-line ${i === 0 ? "text-gold font-bold" : ""}`}>
            <span>{i + 1}. {tname(id)} <small className="text-slate-500">{teams?.find(t => t.id === id)?.team_members.map((m: any) => m.profiles?.username).join(" + ")}</small></span>
            <span>{v.pts} pts · {v.kills} elim. · {v.wins} vit.</span></div>))}
        {!table.length && <p className="text-slate-500">Nenhum participante.</p>}</section>
      <section className="space-y-3"><h2 className="title">Partidas</h2>
        {(matches ?? []).map(m => (
          <div key={m.id} className="card"><b>Partida {m.match_number}</b>
            {[...m.match_results].sort((a: any, b: any) => a.placement - b.placement).map((r: any) => (
              <p key={r.team_id} className="text-sm">{r.placement}º {tname(r.team_id)} — {r.kills} elim. + {r.bonus} bônus = <b className="text-gold">{r.points}</b></p>))}
            {mvpUI(m)}{admin && <form action={saveResult} className="grid grid-cols-2 md:grid-cols-6 gap-2 mt-3">
              <input type="hidden" name="cid" value={c.id} /><input type="hidden" name="match_id" value={m.id} />
              <select name="team_id" className="input md:col-span-2">{teams?.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
              <input name="placement" type="number" min={1} required placeholder="Colocação" className="input" />
              <input name="kills" type="number" min={0} placeholder="Elim." className="input" />
              <input name="bonus" type="number" step="0.5" placeholder="Bônus" className="input" />
              <button className="btn">Salvar</button></form>}
          </div>))}
        {!matches?.length && <p className="text-slate-500">Nenhuma partida registrada.</p>}</section>
      {admin && <section className="card space-y-4"><h2 className="title">Administração</h2>
        <form action={addMatch}><input type="hidden" name="cid" value={c.id} /><button className="btn">+ Nova partida</button></form>
        <form action={addTeam} className="space-y-2"><input type="hidden" name="cid" value={c.id} />
          <input name="name" required placeholder="Nome do time/dupla" className="input" />
          <select name="players" multiple required size={5} className="input">{players?.map(p => <option key={p.id} value={p.id}>{p.username}</option>)}</select>
          <p className="text-xs text-slate-500">Segure Ctrl/Cmd para escolher mais de um integrante.</p><button className="btn">Adicionar participante</button></form>
        <form action={editCamp} className="grid md:grid-cols-4 gap-2"><input type="hidden" name="cid" value={c.id} />
          <input name="name" defaultValue={c.name} required minLength={3} className="input" />
          <input name="at" type="datetime-local" required defaultValue={new Date(new Date(c.starts_at).getTime() - 3 * 36e5).toISOString().slice(0, 16)} className="input" />
          <select name="mode" defaultValue={c.mode} className="input"><option value="solo">Solo</option><option value="duo">Duo</option><option value="trio">Trio</option></select><button className="btn">Editar dados</button></form>
        <form action={setStatus} className="flex gap-2"><input type="hidden" name="cid" value={c.id} />
          <select name="status" defaultValue={c.status} className="input"><option value="agendado">Agendado</option><option value="em_andamento">Em andamento</option><option value="finalizado">Finalizado</option></select><button className="btn">Status</button></form>
        <form action={saveScoring} className="space-y-2"><input type="hidden" name="cid" value={c.id} />
          <label className="text-sm text-slate-400">Regras de pontuação (JSON)</label>
          <textarea name="scoring" rows={5} defaultValue={JSON.stringify(c.scoring, null, 2)} className="input font-mono text-sm" /><button className="btn">Salvar regras e recalcular</button></form>
      </section>}
    </div>
  );
}
