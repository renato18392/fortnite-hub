import { revalidatePath } from "next/cache";
import PageHeader from "@/components/PageHeader";
import { supabaseServer } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
async function ajustar(fd: FormData) {
  "use server";
  const delta = Number(fd.get("delta")), reason = String(fd.get("reason")).trim();
  if (!delta || reason.length < 3) return;
  await supabaseServer().from("point_adjustments").insert({ player_id: String(fd.get("player")), delta, reason, season_id: String(fd.get("season")) || null });
  revalidatePath("/admin/pontos");
}
async function desfazer(fd: FormData) {
  "use server";
  await supabaseServer().from("point_adjustments").delete().eq("id", String(fd.get("id")));
  revalidatePath("/admin/pontos");
}
export default async function Pontos() {
  const sb = supabaseServer();
  const [{ data: ps }, { data: ss }, { data: adj }, { data: rank }] = await Promise.all([
    sb.from("profiles").select("id,username,fortnite_nick").order("username"), sb.from("seasons").select("id,name").order("starts_on"),
    sb.from("point_adjustments").select("id,delta,reason,created_at,profiles(username)").order("created_at", { ascending: false }).limit(20),
    sb.rpc("ranking_players")]);
  return (
    <div className="space-y-5">
      <PageHeader title="Pontos e rankings" sub="Ajuste a pontuação de qualquer jogador" mascot="llama" />
      <p className="text-sm text-slate-400">Os resultados das partidas se editam dentro de cada campeonato. Aqui você soma ou tira pontos extras (bônus, punição, correção), e o ranking e o Hall da Fama atualizam sozinhos.</p>
      <form action={ajustar} className="card grid md:grid-cols-5 gap-2">
        <select name="player" className="input md:col-span-2">{ps?.map(p => <option key={p.id} value={p.id}>{p.username}{p.fortnite_nick ? ` (${p.fortnite_nick})` : ""}</option>)}</select>
        <input name="delta" type="number" step="0.5" required placeholder="Pontos (+ ou -)" className="input" />
        <select name="season" className="input"><option value="">Sem temporada</option>{ss?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <input name="reason" required minLength={3} placeholder="Motivo" className="input md:col-span-4" /><button className="btn">Aplicar ajuste</button></form>
      <div className="grid md:grid-cols-2 gap-4">
        <section className="card"><h2 className="title">Ranking atual</h2>
          {(rank ?? []).slice(0, 10).map((r: any, i: number) => <div key={r.player_id} className="row flex justify-between py-1 border-t border-line"><span>{i + 1}º {r.username}</span><b className="text-gold">{r.total_points}</b></div>)}
          {!rank?.length && <p className="text-slate-500">Sem pontuação ainda.</p>}</section>
        <section className="card"><h2 className="title">Últimos ajustes</h2>
          {(adj ?? []).map((a: any) => <div key={a.id} className="flex justify-between gap-2 py-1 border-t border-line text-sm">
            <span><b className={a.delta > 0 ? "text-green-400" : "text-red-400"}>{a.delta > 0 ? "+" : ""}{a.delta}</b> {a.profiles?.username} · <span className="text-slate-400">{a.reason}</span></span>
            <form action={desfazer}><input type="hidden" name="id" value={a.id} /><button className="text-red-400">Desfazer</button></form></div>)}
          {!adj?.length && <p className="text-slate-500">Nenhum ajuste.</p>}</section>
      </div>
    </div>
  );
}
