import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
import Link from "next/link";
export const dynamic = "force-dynamic";
async function criar(fd: FormData) {
  "use server";
  const sb = supabaseServer(), title = String(fd.get("title")).trim(), at = String(fd.get("at"));
  if (title.length < 3 || !at) return;
  const mode = String(fd.get("mode")) || null;
  const { data: e } = await sb.from("events").insert({ title, mode, starts_at: new Date(at + ":00-03:00").toISOString() }).select("id").single();
  const ps = fd.getAll("players").map(String);
  if (e && ps.length) await sb.from("event_participants").insert(ps.map(player_id => ({ event_id: e.id, player_id })));
  revalidatePath("/calendario");
}
async function mudar(fd: FormData) {
  "use server";
  const sb = supabaseServer(), id = String(fd.get("id"));
  if (fd.get("op") === "del") await sb.from("events").delete().eq("id", id);
  else await sb.from("events").update({ status: "cancelado" }).eq("id", id);
  revalidatePath("/calendario");
}
const dia = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
export default async function Cal({ searchParams }: { searchParams: { m?: string } }) {
  const sb = supabaseServer();
  const now = new Date(), [y, mo] = (searchParams.m ?? `${now.getFullYear()}-${now.getMonth() + 1}`).split("-").map(Number);
  const key = (yy: number, mm: number) => `${yy}-${String(mm).padStart(2, "0")}`;
  const prev = mo === 1 ? key(y - 1, 12) : key(y, mo - 1), next = mo === 12 ? key(y + 1, 1) : key(y, mo + 1);
  const from = new Date(Date.UTC(y, mo - 1, 1)).toISOString(), to = new Date(Date.UTC(y, mo, 1)).toISOString();
  const { data: { user } } = await sb.auth.getUser();
  const [{ data: ev }, { data: ch }, { data: up }, { data: me }, { data: players }] = await Promise.all([
    sb.from("events").select("*").gte("starts_at", from).lt("starts_at", to),
    sb.from("championships").select("id,name,starts_at").gte("starts_at", from).lt("starts_at", to),
    sb.from("events").select("*").eq("status", "agendado").gte("starts_at", now.toISOString()).order("starts_at").limit(8),
    sb.from("profiles").select("role").eq("user_id", user!.id).single(),
    sb.from("profiles").select("id,username").order("username"),
  ]);
  const admin = me?.role === "admin";
  const items = [...(ev ?? []).map(e => ({ d: dia(e.starts_at), t: e.title, off: e.status === "cancelado" })), ...(ch ?? []).map(c => ({ d: dia(c.starts_at), t: "🏆 " + c.name, off: false }))];
  const blanks = new Date(y, mo - 1, 1).getDay(), days = new Date(y, mo, 0).getDate();
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><h1 className="title mb-0">Calendário</h1>
        <div className="flex gap-3 items-center"><Link href={`?m=${prev}`}>◀</Link><b>{String(mo).padStart(2, "0")}/{y}</b><Link href={`?m=${next}`}>▶</Link></div></div>
      <div className="grid grid-cols-7 gap-1 text-xs">{["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => <div key={i} className="text-center text-slate-500">{d}</div>)}
        {Array.from({ length: blanks }).map((_, i) => <div key={"b" + i} />)}
        {Array.from({ length: days }, (_, i) => i + 1).map(n => {
          const k = `${key(y, mo)}-${String(n).padStart(2, "0")}`, it = items.filter(x => x.d === k);
          return <div key={n} className="min-h-16 border border-line rounded p-1 bg-card"><span className="text-slate-400">{n}</span>
            {it.map((x, i) => <p key={i} className={`truncate rounded px-1 mt-0.5 ${x.off ? "line-through text-slate-500" : "bg-brand/40"}`}>{x.t}</p>)}</div>;
        })}</div>
      <section className="card"><h2 className="title">Próximos eventos</h2>
        {(up ?? []).map(e => <div key={e.id} className="flex justify-between py-1 border-t border-line"><span>{e.title} · {new Date(e.starts_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</span>
          {admin && <form action={mudar} className="flex gap-3 text-sm"><input type="hidden" name="id" value={e.id} />
            <button name="op" value="cancel" className="text-flame">Cancelar</button><button name="op" value="del" className="text-red-400">Excluir</button></form>}</div>)}
        {!up?.length && <p className="text-slate-500">Nenhum evento futuro.</p>}</section>
      {admin && <form action={criar} className="card space-y-2"><h2 className="title">Novo evento</h2>
        <div className="grid md:grid-cols-3 gap-2"><input name="title" required minLength={3} placeholder="Título" className="input" /><input name="at" type="datetime-local" required className="input" />
          <select name="mode" className="input"><option value="">Modalidade</option><option value="solo">Solo</option><option value="duo">Duo</option><option value="trio">Trio</option></select></div>
        <select name="players" multiple size={4} className="input">{players?.map(p => <option key={p.id} value={p.id}>{p.username}</option>)}</select><button className="btn">Agendar</button></form>}
    </div>
  );
}
