import { revalidatePath } from "next/cache";
import PageHeader from "@/components/PageHeader";
import { supabaseServer } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
const tipos = [["personalizada", "Manual (você entrega)"], ["titulos", "Títulos"], ["eliminacoes", "Eliminações"], ["campeonatos", "Campeonatos disputados"], ["vitorias_seguidas", "Vitórias seguidas"], ["mvps", "Prêmios de MVP"]];
async function criar(fd: FormData) {
  "use server";
  const name = String(fd.get("name")).trim(), description = String(fd.get("description")).trim(), type = String(fd.get("type"));
  if (name.length < 3 || description.length < 3) return;
  await supabaseServer().from("achievements").insert({ name, description, icon: String(fd.get("icon")).trim() || "🏅", criteria_type: type, criteria_value: Number(fd.get("value")) || null, is_custom: type === "personalizada" });
  revalidatePath("/admin/conquistas");
}
async function entregar(fd: FormData) {
  "use server";
  await supabaseServer().from("player_achievements").upsert({ player_id: String(fd.get("player")), achievement_id: String(fd.get("ach")) }, { ignoreDuplicates: true });
  revalidatePath("/admin/conquistas");
}
async function apagar(fd: FormData) {
  "use server";
  await supabaseServer().from("achievements").delete().eq("id", String(fd.get("id")));
  revalidatePath("/admin/conquistas");
}
export default async function Conquistas() {
  const sb = supabaseServer();
  const [{ data: ach }, { data: ps }] = await Promise.all([sb.from("achievements").select("*").order("name"), sb.from("profiles").select("id,username,fortnite_nick").order("username")]);
  return (
    <div className="space-y-5">
      <PageHeader title="Conquistas" sub="Crie medalhas e entregue aos jogadores" mascot="peely" />
      <form action={criar} className="card grid md:grid-cols-5 gap-2">
        <input name="name" required minLength={3} placeholder="Nome" className="input" />
        <input name="description" required minLength={3} placeholder="Descrição" className="input md:col-span-2" />
        <input name="icon" maxLength={4} placeholder="Ícone (emoji)" className="input" />
        <select name="type" className="input">{tipos.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <input name="value" type="number" min={1} placeholder="Valor (ex.: 3)" className="input" />
        <button className="btn md:col-span-4">Criar conquista</button>
      </form>
      <form action={entregar} className="card grid md:grid-cols-3 gap-2"><h2 className="title md:col-span-3">Entregar conquista</h2>
        <select name="player" className="input">{ps?.map(p => <option key={p.id} value={p.id}>{p.username}{p.fortnite_nick ? ` (${p.fortnite_nick})` : ""}</option>)}</select>
        <select name="ach" className="input">{ach?.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select><button className="btn">Entregar</button></form>
      <div className="grid md:grid-cols-2 gap-3">{ach?.map(a => (
        <div key={a.id} className="card flex justify-between gap-2"><div><b>{/\P{ASCII}/u.test(a.icon ?? "") ? a.icon : "🏅"} {a.name}</b>
          <p className="text-sm text-slate-400">{a.description}</p><p className="text-xs text-ice">{a.criteria_type === "personalizada" ? "Manual" : `${a.criteria_type} ≥ ${a.criteria_value}`}</p></div>
          <form action={apagar}><input type="hidden" name="id" value={a.id} /><button className="text-red-400 text-sm">Excluir</button></form></div>))}</div>
    </div>
  );
}
