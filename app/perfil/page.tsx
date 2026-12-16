import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { playerStats } from "@/lib/stats";
import Avatar from "@/components/Avatar";
import ProfileEditor from "@/components/ProfileEditor";
export const dynamic = "force-dynamic";
export default async function MeuPerfil() {
  const sb = supabaseServer(); const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login");
  const { data: p } = await sb.from("profiles").select("*").eq("user_id", user.id).single();
  if (!p) return <p className="text-red-400">Perfil não encontrado.</p>;
  const [st, { data: rank }, { data: ach }] = await Promise.all([
    playerStats(sb, p.id), sb.rpc("ranking_players"),
    sb.from("player_achievements").select("unlocked_at,achievements(name,description,icon)").eq("player_id", p.id)]);
  const pos = (rank ?? []).findIndex((r: any) => r.player_id === p.id) + 1;
  const stats: [string, string | number][] = [["Posição", pos ? `${pos}º` : "—"], ["Pontos", st["Pontos"]], ["Campeonatos", st["Campeonatos"]], ["Vitórias", st["Vitórias"]], ["Eliminações", st["Eliminações"]], ["Melhor colocação", st["Melhor colocação"] ? `${st["Melhor colocação"]}º` : "—"]];
  return (
    <div className="space-y-6">
      <section className="relative isolate overflow-hidden rounded-2xl border border-line" style={{ background: `linear-gradient(120deg, ${p.accent}88, #15151fcc 70%)` }}>
        <img src="/mascots/peely.png" alt="" className="[mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_72%)] absolute -right-8 -top-10 h-72 -z-10 blur-[6px] opacity-30" />
        <div className="p-6 md:p-8 flex flex-wrap items-center gap-5">
          <Avatar url={p.avatar_url} name={p.username} size={110} color={p.accent} />
          <div className="min-w-0">
            <h1 className="font-display italic uppercase text-4xl md:text-6xl bg-gradient-to-r from-gold via-flame to-ice bg-clip-text text-transparent">{p.username}</h1>
            <p className="text-ice">{p.fortnite_nick ? `@${p.fortnite_nick}` : "Nick não informado"}</p>
            <div className="flex flex-wrap gap-2 mt-2 text-xs">
              <span className="px-2 py-1 rounded-full" style={{ background: p.accent }}>{p.role === "admin" ? "ADMIN" : "JOGADOR"}</span>
              {p.favorite_mode && <span className="px-2 py-1 rounded-full bg-black/40 border border-line">Favorito: {p.favorite_mode.toUpperCase()}</span>}
            </div>
            {p.bio && <p className="mt-3 text-slate-200 max-w-xl">{p.bio}</p>}
          </div>
        </div>
      </section>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">{stats.map(([l, v]) => <div key={l} className="card"><p className="text-sm text-slate-400">{l}</p><p className="font-display italic text-3xl text-gold">{v}</p></div>)}</div>
      <section className="card"><h2 className="title">Minhas medalhas</h2>
        <div className="grid md:grid-cols-2 gap-3">{(ach ?? []).map((a: any) => <div key={a.achievements.name} className="border border-gold/40 rounded-lg p-3">{/\P{ASCII}/u.test(a.achievements.icon ?? "") ? a.achievements.icon : "🏅"} <b>{a.achievements.name}</b>
          <p className="text-sm text-slate-400">{a.achievements.description} · {new Date(a.unlocked_at).toLocaleDateString("pt-BR")}</p></div>)}</div>
        {!ach?.length && <p className="text-slate-500">Nenhuma conquista ainda.</p>}</section>
      <ProfileEditor p={p} />
    </div>
  );
}
