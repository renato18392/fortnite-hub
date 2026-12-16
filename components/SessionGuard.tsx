"use client";
import { useEffect } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
// Sem "lembrar de mim": a sessão termina quando o navegador é fechado (cookie de sessão).
export default function SessionGuard() {
  useEffect(() => {
    if (location.pathname === "/login") return;
    if (localStorage.getItem("fn_remember") === "0" && !document.cookie.includes("fn_active=1"))
      supabaseBrowser().auth.signOut().then(() => { location.href = "/login"; });
  }, []);
  return null;
}
