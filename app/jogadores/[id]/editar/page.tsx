import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
async function salvar(fd: FormData) {
  "use server";
  const id = String(fd.get("id")), username = String(fd.get("username")).trim();
  if (username.length < 3) return;
  await supabaseServer().from("profiles").update({ username, fortnite_nick: String(fd.get("nick")).trim() || null, avatar_url: String(fd.get("avatar")).trim() || null }).eq("id", id);
  revalidatePath(`/jogadores/${id}`); redirect(`/jogadores/${id}`);
}
export default async function Editar({ params }: { params: { id: string } }) {
  const sb = supabaseServer(); const { data: { user } } = await sb.auth.getUser();
  const [{ data: p }, { data: me }] = await Promise.all([sb.from("profiles").select("*").eq("id", params.id).single(), sb.from("profiles").select("role").eq("user_id", user!.id).single()]);
  if (!p || (me?.role !== "admin" && p.user_id !== user!.id)) redirect("/jogadores");
  return (<form action={salvar} className="card max-w-md mx-auto space-y-3"><h1 className="title">Editar perfil</h1><input type="hidden" name="id" value={p.id} />
    <input name="username" defaultValue={p.username} required minLength={3} className="input" placeholder="Usuário" />
    <input name="nick" defaultValue={p.fortnite_nick ?? ""} className="input" placeholder="Nick do Fortnite" />
    <input name="avatar" defaultValue={p.avatar_url ?? ""} className="input" placeholder="URL do avatar" /><button className="btn">Salvar</button></form>);
}
