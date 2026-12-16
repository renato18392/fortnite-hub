import Link from "next/link";
import { revalidatePath } from "next/cache";
import PageHeader from "@/components/PageHeader";
import Avatar from "@/components/Avatar";
import { supabaseServer } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
async function cadastrar(fd: FormData) {
  "use server";
  const username = String(fd.get("name")).trim(), nick = String(fd.get("nick")).trim();
  if (username.length < 2 || (nick && nick.length < 3)) return;
  await supabaseServer().from("profiles").insert({ username, fortnite_nick: nick || null });
  revalidatePath("/admin/jogadores");
}
async function remover(fd: FormData) {
  "use server";
  await supabaseServer().rpc("admin_delete_player", { p_profile: String(fd.get("id")) });
  revalidatePath("/admin/jogadores");
}
export default async function Jogadores() {
  const { data: ps } = await supabaseServer().from("profiles").select("*").order("username");
  return (
    <div className="space-y-5">
      <PageHeader title="Jogadores" sub={`${ps?.length ?? 0} cadastrados na comunidade`} mascot="peely" />
      <form action={cadastrar} className="card grid md:grid-cols-3 gap-2"><h2 className="title md:col-span-3">Cadastrar jogador (sem conta)</h2>
        <input name="name" required minLength={2} placeholder="Nome" className="input" /><input name="nick" placeholder="Nick do Fortnite" className="input" /><button className="btn">Cadastrar</button></form>
      <div className="grid md:grid-cols-2 gap-3">{ps?.map(p => (
        <div key={p.id} className="card">
          <div className="flex items-center gap-3"><Avatar url={p.avatar_url} name={p.username} size={48} color={p.accent} />
            <div className="min-w-0 flex-1"><b className="text-white">{p.username}</b> {p.role === "admin" && <span className="text-xs bg-brand px-2 py-0.5 rounded-full">ADMIN</span>}
              <p className="text-sm text-slate-400 truncate">{p.fortnite_nick ?? "sem nick"} · {p.user_id ? "tem conta" : "sem conta"}{p.hidden_in_hall ? " · oculto no Hall" : ""}</p></div>
            <Link href={`/jogadores/${p.id}/editar`} className="text-ice text-sm">Editar</Link></div>
          {p.role !== "admin" && (
            <details className="mt-2"><summary className="text-red-400 cursor-pointer text-sm">Remover do site</summary>
              <form action={remover} className="mt-2 flex flex-wrap gap-2 items-center"><input type="hidden" name="id" value={p.id} />
                <label className="text-sm text-slate-300"><input type="checkbox" required className="mr-1" />Confirmo: apaga a conta, os pontos e o histórico deste jogador</label>
                <button className="bg-red-600 text-white font-bold px-4 py-2 rounded-lg">Remover definitivamente</button></form></details>)}
        </div>))}</div>
    </div>
  );
}
