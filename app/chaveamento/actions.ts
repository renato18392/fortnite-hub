"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
async function advance(sb: any, bid: string, round: number, pos: number, win: string) {
  await sb.from("bracket_matches").update({ winner: win }).eq("bracket_id", bid).eq("round", round).eq("position", pos);
  await sb.from("bracket_matches").update({ [pos % 2 === 0 ? "entrant_a" : "entrant_b"]: win }).eq("bracket_id", bid).eq("round", round + 1).eq("position", Math.floor(pos / 2));
}
export async function createBracket(fd: FormData) {
  const sb = supabaseServer(), name = String(fd.get("name")).trim();
  const names = String(fd.get("names")).split("\n").map(s => s.trim()).filter(Boolean).sort(() => Math.random() - 0.5);
  if (name.length < 3 || names.length < 2 || names.length > 32) return;
  const { data: b } = await sb.from("brackets").insert({ name, mode: String(fd.get("mode")) }).select("id").single();
  if (!b) return; // RLS: só admin
  const { data: es } = await sb.from("bracket_entrants").insert(names.map((n, i) => ({ bracket_id: b.id, name: n, seed: i + 1 }))).select("id,seed");
  const ids = (es ?? []).sort((x: any, y: any) => x.seed - y.seed).map((e: any) => e.id);
  const size = 2 ** Math.ceil(Math.log2(names.length)), rounds = Math.log2(size), rows: any[] = [];
  for (let r = 1; r <= rounds; r++) for (let p = 0; p < size / 2 ** r; p++)
    rows.push({ bracket_id: b.id, round: r, position: p, entrant_a: r === 1 ? ids[2 * p] ?? null : null, entrant_b: r === 1 ? ids[2 * p + 1] ?? null : null });
  await sb.from("bracket_matches").insert(rows);
  for (let p = 0; p < size / 2; p++) if (ids[2 * p] && !ids[2 * p + 1]) await advance(sb, b.id, 1, p, ids[2 * p]); // folga automática
  redirect(`/chaveamento/${b.id}`);
}
export async function pickWinner(fd: FormData) {
  const sb = supabaseServer(), bid = String(fd.get("bid")), round = Number(fd.get("round")), pos = Number(fd.get("pos")), win = String(fd.get("win"));
  if (!win) return;
  const { data: nx } = await sb.from("bracket_matches").select("winner").eq("bracket_id", bid).eq("round", round + 1).eq("position", Math.floor(pos / 2)).maybeSingle();
  if (nx?.winner) return; // fase seguinte já decidida
  await advance(sb, bid, round, pos, win);
  revalidatePath(`/chaveamento/${bid}`);
}
