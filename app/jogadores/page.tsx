import Avatar from "@/components/Avatar";
import PageHeader from "@/components/PageHeader";
import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export default async function Jogadores() {
  const { data } = await supabaseServer().from("profiles").select("id,username,fortnite_nick,avatar_url").order("username");
  return (<div><PageHeader title="Jogadores" sub="Conheça a comunidade" mascot="peely" /><div className="grid grid-cols-2 md:grid-cols-4 gap-4">
    {(data ?? []).map(p => <Link key={p.id} href={`/jogadores/${p.id}`} className="card block text-center">
      <div className="flex justify-center mb-2"><Avatar url={p.avatar_url} name={p.username} size={56} /></div>
      <b>{p.username}</b><p className="text-sm text-slate-400">{p.fortnite_nick ?? "—"}</p></Link>)}</div></div>);
}
