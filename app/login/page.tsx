"use client";
import { useState, useEffect } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
const slug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export default function Login() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [f, setF] = useState({ nick: "", name: "", password: "" });
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const [remember, setRemember] = useState(true);
  useEffect(() => { const n = localStorage.getItem("fn_nick"); if (n) setF(v => ({ ...v, nick: n })); }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    const nick = f.nick.trim(), name = f.name.trim();
    if (nick.length < 3 || !slug(nick)) return setErr("Nick: mínimo 3 caracteres.");
    if (mode === "up" && name.length < 2) return setErr("Informe o seu nome.");
    if (f.password.length < 6) return setErr("A senha precisa ter 6+ caracteres.");
    setBusy(true); const sb = supabaseBrowser(), email = `${slug(nick)}@fnhub.app`;
    const { error } = mode === "in"
      ? await sb.auth.signInWithPassword({ email, password: f.password })
      : await sb.auth.signUp({ email, password: f.password, options: { data: { username: name, nick } } });
    setBusy(false);
    if (error) return setErr(/invalid login/i.test(error.message) ? "Nick ou senha incorretos." : /already/i.test(error.message) ? "Esse nick já tem conta. Use Entrar." : error.message);
    localStorage.setItem("fn_remember", remember ? "1" : "0");
    if (remember) localStorage.setItem("fn_nick", nick); else localStorage.removeItem("fn_nick");
    document.cookie = "fn_active=1; path=/; SameSite=Lax"; // cookie de sessão
    window.location.href = "/";
  }
  return (
    <div className="relative isolate max-w-md mx-auto mt-10 card overflow-hidden">
      <img src="/mascots/peely.png" alt="" className="[mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_72%)] absolute -right-6 -bottom-4 h-56 -z-10 opacity-40 blur-[3px]" />
      <h1 className="font-display italic uppercase text-4xl bg-gradient-to-r from-gold via-flame to-ice bg-clip-text text-transparent mb-1">{mode === "in" ? "Entrar" : "Criar conta"}</h1>
      <p className="text-ice mb-4">{mode === "in" ? "Use seu nick do jogo e sua senha" : "Preencha para entrar na comunidade"}</p>
      <form onSubmit={submit} className="space-y-3">
        <input className="input" placeholder="Nick do Fortnite" autoComplete="username" value={f.nick} onChange={e => setF({ ...f, nick: e.target.value })} />
        {mode === "up" && <input className="input" placeholder="Seu nome" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />}
        <input className="input" type="password" placeholder="Senha do site" autoComplete={mode === "in" ? "current-password" : "new-password"} value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
        <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} className="accent-violet-500 w-4 h-4" /> Lembrar de mim</label>
        {err && <p className="text-red-400 text-sm">{err}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Aguarde..." : mode === "in" ? "Entrar" : "Criar minha conta"}</button>
      </form>
      <button className="text-ice mt-3 underline" onClick={() => { setMode(mode === "in" ? "up" : "in"); setErr(""); }}>{mode === "in" ? "Ainda não tem conta? Criar conta" : "Já tenho conta"}</button>
    </div>
  );
}
