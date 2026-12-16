import { revalidatePath } from "next/cache";
import PageHeader from "@/components/PageHeader";
import { supabaseServer } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
async function alternar(fd: FormData) {
  "use server";
  await supabaseServer().from("profiles").update({ hidden_in_hall: fd.get("hide") === "1" }).eq("id", String(fd.get("id")));
  revalidatePath("/admin/hall"); revalidatePath("/hall");
}
export default async function HallAdmin() {
  const sb = supabaseServer();
  const [{ data: h }, { data: ps }] = await Promise.all([sb.rpc("hall_of_fame"), sb.from("profiles").select("id,hidden_in_hall")]);
  const hid = new Set((ps ?? []).filter(p => p.hidden_in_hall).map(p => p.id));
  const rows = [...(h ?? [])].sort((a: any, b: any) => b.titles - a.titles || Number(b.total_points) - Number(a.total_points));
  return (
    <div className="space-y-4">
      <PageHeader title="Hall da Fama" sub="Quem aparece nos pódios da comunidade" mascot="peely" />
      <p className="text-sm text-slate-400">O Hall é calculado sozinho (títulos, pontos, eliminações, conquistas, MVPs). Aqui você só escolhe quem fica visível. Para mudar números, use Pontos e rankings, Conquistas e os campeonatos.</p>
      {rows.map((r: any) => (
        <div key={r.player_id} className="card flex flex-wrap justify-between gap-2 items-center">
          <div><b className={hid.has(r.player_id) ? "text-slate-500 line-through" : "text-white"}>{r.username}</b>
            <p className="text-sm text-slate-400">{r.titles} títulos · {r.total_points} pts · {r.total_kills} elim. · {r.achievements} conq. · {r.mvps} MVPs</p></div>
          <form action={alternar}><input type="hidden" name="id" value={r.player_id} /><input type="hidden" name="hide" value={hid.has(r.player_id) ? "0" : "1"} />
            <button className="btn">{hid.has(r.player_id) ? "Mostrar no Hall" : "Ocultar do Hall"}</button></form></div>))}
    </div>
  );
}
