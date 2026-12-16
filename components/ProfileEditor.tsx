"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import Avatar from "@/components/Avatar";
type P = { id: string; user_id: string; username: string; fortnite_nick: string | null; bio: string | null; favorite_mode: string | null; accent: string; avatar_url: string | null };
const CORES = ["#8b5cf6", "#facc15", "#fb923c", "#38bdf8", "#f472b6", "#22c55e"];
async function toSquare(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file), s = Math.min(bmp.width, bmp.height), c = document.createElement("canvas");
  c.width = c.height = 256;
  c.getContext("2d")!.drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, 256, 256);
  return new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error("Falha ao processar a imagem."))), "image/jpeg", 0.9));
}
export default function ProfileEditor({ p }: { p: P }) {
  const router = useRouter(), sb = supabaseBrowser(), fileRef = useRef<HTMLInputElement>(null);
  const [f, setF] = useState({ username: p.username, nick: p.fortnite_nick ?? "", bio: p.bio ?? "", mode: p.favorite_mode ?? "", accent: p.accent });
  const [avatar, setAvatar] = useState(p.avatar_url);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg(null);
    if (f.username.trim().length < 2) return setMsg({ ok: false, t: "Informe o seu nome (mínimo 2 letras)." });
    if (f.nick.trim() && f.nick.trim().length < 3) return setMsg({ ok: false, t: "O nick precisa ter ao menos 3 caracteres." });
    if (f.bio.length > 200) return setMsg({ ok: false, t: "A bio pode ter no máximo 200 caracteres." });
    setBusy(true);
    const { error } = await sb.from("profiles").update({ username: f.username.trim(), fortnite_nick: f.nick.trim() || null, bio: f.bio.trim() || null, favorite_mode: f.mode || null, accent: f.accent }).eq("id", p.id);
    setBusy(false);
    if (error) return setMsg({ ok: false, t: error.code === "23505" ? "Esse nick já está em uso por outro jogador." : error.message });
    setMsg({ ok: true, t: "Perfil salvo!" }); router.refresh();
  }
  async function upload(file?: File) {
    if (!file) return; setMsg(null);
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setMsg({ ok: false, t: "Use uma imagem JPG, PNG ou WEBP." });
    if (file.size > 8 * 1024 * 1024) return setMsg({ ok: false, t: "Imagem muito grande (máximo 8 MB)." });
    setBusy(true);
    try {
      const blob = await toSquare(file), path = `${p.user_id}/${Date.now()}.jpg`;
      const up = await sb.storage.from("avatars").upload(path, blob, { contentType: "image/jpeg" });
      if (up.error) throw up.error;
      const url = sb.storage.from("avatars").getPublicUrl(path).data.publicUrl;
      const { error } = await sb.from("profiles").update({ avatar_url: url }).eq("id", p.id);
      if (error) throw error;
      setAvatar(url); setMsg({ ok: true, t: "Foto atualizada!" }); router.refresh();
    } catch (err: any) { setMsg({ ok: false, t: err.message ?? "Não foi possível enviar a foto." }); }
    setBusy(false); if (fileRef.current) fileRef.current.value = "";
  }
  async function removePhoto() {
    setBusy(true);
    const { error } = await sb.from("profiles").update({ avatar_url: null }).eq("id", p.id);
    setBusy(false);
    if (error) return setMsg({ ok: false, t: error.message });
    setAvatar(null); setMsg({ ok: true, t: "Foto removida." }); router.refresh();
  }
  return (
    <form onSubmit={save} className="card space-y-4">
      <h2 className="title">Editar perfil</h2>
      <div className="flex items-center gap-4">
        <Avatar url={avatar} name={f.username} size={88} color={f.accent} />
        <div className="space-y-2">
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={e => upload(e.target.files?.[0])} />
          <button type="button" className="btn" disabled={busy} onClick={() => fileRef.current?.click()}>Escolher foto</button>
          {avatar && <button type="button" className="ml-2 text-sm text-red-400" disabled={busy} onClick={removePhoto}>Remover</button>}
          <p className="text-xs text-slate-500">JPG, PNG ou WEBP. A foto é recortada em quadrado.</p>
        </div>
      </div>
      <div className="grid md:grid-cols-2 gap-3">
        <label className="text-sm text-slate-400">Nome<input className="input mt-1" value={f.username} onChange={e => setF({ ...f, username: e.target.value })} /></label>
        <label className="text-sm text-slate-400">Nick do Fortnite<input className="input mt-1" value={f.nick} onChange={e => setF({ ...f, nick: e.target.value })} /></label>
        <label className="text-sm text-slate-400">Modalidade favorita
          <select className="input mt-1" value={f.mode} onChange={e => setF({ ...f, mode: e.target.value })}><option value="">Não informar</option><option value="solo">Solo</option><option value="duo">Duo</option><option value="trio">Trio</option></select></label>
        <div className="text-sm text-slate-400">Cor do perfil
          <div className="flex gap-2 mt-2">{CORES.map(c => <button key={c} type="button" aria-label={c} onClick={() => setF({ ...f, accent: c })} style={{ background: c }} className={`w-8 h-8 rounded-full border-2 ${f.accent === c ? "border-white scale-110" : "border-transparent"}`} />)}</div></div>
      </div>
      <label className="text-sm text-slate-400 block">Bio ({f.bio.length}/200)<textarea rows={3} maxLength={200} className="input mt-1" value={f.bio} onChange={e => setF({ ...f, bio: e.target.value })} /></label>
      <p className="text-xs text-slate-500">Seu login continua sendo o nick que você usou ao criar a conta.</p>
      {msg && <p className={msg.ok ? "text-green-400" : "text-red-400"}>{msg.t}</p>}
      <button className="btn" disabled={busy}>{busy ? "Salvando..." : "Salvar alterações"}</button>
    </form>
  );
}
