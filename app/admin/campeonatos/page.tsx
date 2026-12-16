import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
async function create(fd: FormData) {
  "use server";
  const name = String(fd.get("name") ?? "").trim(), at = String(fd.get("at") ?? ""), mode = String(fd.get("mode"));
  if (name.length < 3 || !at) return;
  await supabaseServer().from("championships").insert({ name, starts_at: new Date(at + ":00-03:00").toISOString(), mode }); // RLS: só admin
  revalidatePath("/admin/campeonatos");
}
async function remove(fd: FormData) {
  "use server";
  await supabaseServer().from("championships").delete().eq("id", String(fd.get("id")));
  revalidatePath("/admin/campeonatos");
}
export default async function Admin() {
  const { data } = await supabaseServer().from("championships").select("*").order("starts_at", { ascending: false });
  return (
    <div className="space-y-6">
      <PageHeader title="Painel do Admin" sub="Crie e gerencie tudo da comunidade" mascot="llama" />
      <div className="flex gap-3"><Link href="/admin/conquistas" className="btn">Conquistas</Link><Link href="/admin/temporadas" className="btn">Temporadas</Link></div>
      <form action={create} className="card grid md:grid-cols-4 gap-3">
        <input name="name" required minLength={3} placeholder="Nome" className="input" />
        <input name="at" type="datetime-local" required className="input" />
        <select name="mode" className="input"><option value="solo">Solo</option><option value="duo">Duo</option><option value="trio">Trio</option></select>
        <button className="btn">Criar</button>
      </form>
      {(data ?? []).map(c => (
        <div key={c.id} className="card flex justify-between items-center">
          <div><b>{c.name}</b> <span className="text-slate-400">· {c.mode} · {c.status} · {new Date(c.starts_at).toLocaleString("pt-BR")}</span></div>
          <form action={remove}><input type="hidden" name="id" value={c.id} /><button className="text-red-400">Excluir</button></form>
        </div>))}
    </div>
  );
}
