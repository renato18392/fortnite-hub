"use server";
import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
const done = (id: string) => revalidatePath(`/campeonatos/${id}`);
// Todas as escritas passam pelo RLS: se não for admin, o banco recusa.
export async function addTeam(fd: FormData) {
  const sb = supabaseServer(), cid = String(fd.get("cid")), name = String(fd.get("name")).trim();
  const players = fd.getAll("players").map(String);
  if (!name || !players.length) return;
  const { data: t } = await sb.from("teams").insert({ championship_id: cid, name }).select("id").single();
  if (t) await sb.from("team_members").insert(players.map(player_id => ({ team_id: t.id, player_id })));
  done(cid);
}
export async function addMatch(fd: FormData) {
  const sb = supabaseServer(), cid = String(fd.get("cid"));
  const { count } = await sb.from("matches").select("*", { count: "exact", head: true }).eq("championship_id", cid);
  await sb.from("matches").insert({ championship_id: cid, match_number: (count ?? 0) + 1, played_at: new Date().toISOString() });
  done(cid);
}
export async function saveResult(fd: FormData) {
  const sb = supabaseServer(), cid = String(fd.get("cid"));
  const placement = Number(fd.get("placement")), kills = Number(fd.get("kills") || 0), bonus = Number(fd.get("bonus") || 0);
  if (!(placement >= 1) || kills < 0) return;
  // upsert: nunca duplica; correções ficam no histórico (trigger)
  await sb.from("match_results").upsert({ match_id: String(fd.get("match_id")), team_id: String(fd.get("team_id")), placement, kills, bonus }, { onConflict: "match_id,team_id" });
  done(cid);
}
export async function setStatus(fd: FormData) {
  const cid = String(fd.get("cid"));
  await supabaseServer().from("championships").update({ status: String(fd.get("status")) }).eq("id", cid);
  done(cid);
}
export async function saveScoring(fd: FormData) {
  const cid = String(fd.get("cid"));
  try {
    const j = JSON.parse(String(fd.get("scoring")));
    if (typeof j.kill_points !== "number" || typeof j.placement !== "object") return;
    await supabaseServer().from("championships").update({ scoring: j }).eq("id", cid); // trigger recalcula tudo
  } catch { return; }
  done(cid);
}
export async function editCamp(fd: FormData) {
  const cid = String(fd.get("cid")), name = String(fd.get("name")).trim(), at = String(fd.get("at"));
  if (name.length < 3 || !at) return;
  await supabaseServer().from("championships").update({ name, mode: String(fd.get("mode")), starts_at: new Date(at + ":00-03:00").toISOString() }).eq("id", cid);
  done(cid);
}
export async function setMvp(fd: FormData) {
  const cid = String(fd.get("cid"));
  await supabaseServer().from("match_mvp").upsert({ match_id: String(fd.get("match_id")), player_id: String(fd.get("player_id")), is_manual: true }, { onConflict: "match_id" });
  done(cid);
}
