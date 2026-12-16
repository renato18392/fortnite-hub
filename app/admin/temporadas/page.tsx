import { revalidatePath } from "next/cache";
import PageHeader from "@/components/PageHeader";
import { supabaseServer } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
async function criar(fd: FormData) {
  "use server";
  const name = String(fd.get("name")).trim(), starts_on = String(fd.get("start"));
  if (name.length < 3 || !starts_on) return;
  await supabaseServer().from("seasons").insert({ name, starts_on });
  revalidatePath("/admin/temporadas");
}
async function vincular(fd: FormData) {
  "use server";
  await supabaseServer().from("championships").update({ season_id: String(fd.get("season")) || null }).eq("id", String(fd.get("camp")));
  revalidatePath("/admin/temporadas");
}
export default async function Temporadas() {
  const sb = supabaseServer();
  const [{ data: ss }, { data: cs }] = await Promise.all([sb.from("seasons").select("*").order("starts_on"), sb.from("championships").select("id,name,season_id").order("starts_at", { ascending: false })]);
  return (
    <div className="space-y-5">
      <PageHeader title="Temporadas" sub="Agrupe campeonatos para o ranking por temporada" mascot="llama" />
      <form action={criar} className="card grid md:grid-cols-3 gap-2"><input name="name" required minLength={3} placeholder="Ex.: Temporada 1" className="input" /><input name="start" type="date" required className="input" /><button className="btn">Criar temporada</button></form>
      <form action={vincular} className="card grid md:grid-cols-3 gap-2"><h2 className="title md:col-span-3">Vincular campeonato</h2>
        <select name="camp" className="input">{cs?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select name="season" className="input"><option value="">Sem temporada</option>{ss?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select><button className="btn">Vincular</button></form>
      {ss?.map(s => <div key={s.id} className="card"><b className="text-gold">{s.name}</b><p className="text-sm text-slate-400">{cs?.filter(c => c.season_id === s.id).map(c => c.name).join(" · ") || "Nenhum campeonato"}</p></div>)}
    </div>
  );
}
