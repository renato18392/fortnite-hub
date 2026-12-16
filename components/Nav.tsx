import Avatar from "@/components/Avatar";
import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
export default async function Nav() {
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data: me } = await sb.from("profiles").select("role,username,avatar_url").eq("user_id", user.id).single();
  const links = [["/", "Dashboard"], ["/perfil", "Perfil"], ["/campeonatos", "Campeonatos"], ["/ranking", "Ranking"], ["/duplas", "Duplas"], ["/calendario", "Calendário"], ["/hall", "Hall da Fama"], ["/jogadores", "Jogadores"], ["/chaveamento", "Chaveamento"], ["/comparar", "Comparar"]];
  if (me?.role === "admin") links.push(["/admin", "Admin"]);
  return (
    <header className="border-b border-line bg-black/40 backdrop-blur sticky top-0 z-10">
      <nav className="max-w-6xl mx-auto flex items-center gap-4 px-4 h-14 overflow-x-auto">
        <span className="font-display italic text-xl bg-gradient-to-r from-gold to-flame bg-clip-text text-transparent whitespace-nowrap">⚡ FORTNITE CAMPEONATOS</span>
        {links.map(([h, l]) => <Link key={h} href={h} className="hover:text-brand whitespace-nowrap">{l}</Link>)}
        <form action="/auth/signout" method="post" className="ml-auto"><span className="flex items-center gap-2 text-sm text-slate-300 mr-3"><Avatar url={me?.avatar_url} name={me?.username ?? "?"} size={26} />{me?.username}</span><button className="text-sm text-red-400">Sair</button></form>
      </nav>
    </header>
  );
}
