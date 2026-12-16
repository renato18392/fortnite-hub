import PageHeader from "@/components/PageHeader";
import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
const cor: Record<string, string> = { agendado: "text-ice", em_andamento: "text-flame", finalizado: "text-slate-400" };
export default async function Lista() {
  const { data, error } = await supabaseServer().from("championships").select("*").order("starts_at", { ascending: false });
  return (
    <div><PageHeader title="Campeonatos" sub="Torneios da galera, do agendado ao finalizado" mascot="llama" />
      {error && <p className="text-red-400">{error.message}</p>}
      <div className="grid md:grid-cols-2 gap-4">{(data ?? []).map(c => (
        <Link key={c.id} href={`/campeonatos/${c.id}`} className="card block">
          <b className="text-white text-lg">{c.name}</b>
          <p className="text-sm text-slate-400">{new Date(c.starts_at).toLocaleString("pt-BR")} · {c.mode.toUpperCase()}</p>
          <p className={`text-sm uppercase ${cor[c.status]}`}>{c.status.replace("_", " ")}</p>
        </Link>))}</div>
      {!data?.length && <p className="text-slate-500">Nenhum campeonato ainda.</p>}
    </div>
  );
}
