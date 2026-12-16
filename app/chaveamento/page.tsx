import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { supabaseServer } from "@/lib/supabase/server";
import { createBracket } from "./actions";
export const dynamic = "force-dynamic";
export default async function Lista() {
  const sb = supabaseServer(); const { data: { user } } = await sb.auth.getUser();
  const [{ data }, { data: me }] = await Promise.all([sb.from("brackets").select("*").order("created_at", { ascending: false }), sb.from("profiles").select("role").eq("user_id", user!.id).single()]);
  return (
    <div className="space-y-4">
      <PageHeader title="Chaveamento" sub="Torneios eliminatórios: o vencedor avança sozinho" mascot="peely" />
      {me?.role === "admin" && (
        <form action={createBracket} className="card space-y-2"><h2 className="title">Novo torneio</h2>
          <div className="grid md:grid-cols-2 gap-2"><input name="name" required minLength={3} placeholder="Nome do torneio" className="input" />
            <select name="mode" className="input"><option value="solo">Solo</option><option value="duo">Duo</option><option value="trio">Trio</option></select></div>
          <textarea name="names" rows={6} required placeholder={"Um jogador ou dupla por linha (de 2 a 32)\nRaio\nSombra + Fênix"} className="input" />
          <button className="btn">Gerar chaveamento</button></form>)}
      <div className="grid md:grid-cols-2 gap-4">{(data ?? []).map(b => <Link key={b.id} href={`/chaveamento/${b.id}`} className="card block"><b className="text-white text-lg">{b.name}</b><p className="text-sm text-slate-400">{b.mode.toUpperCase()}</p></Link>)}</div>
      {!data?.length && <p className="text-slate-500">Nenhum torneio criado.</p>}
    </div>
  );
}
