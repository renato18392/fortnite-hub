"use client";
import { useEffect, useState } from "react";
export default function Countdown({ to }: { to: string }) {
  const [ms, setMs] = useState<number | null>(null);
  useEffect(() => { const t = () => setMs(new Date(to).getTime() - Date.now()); t(); const i = setInterval(t, 1000); return () => clearInterval(i); }, [to]);
  if (ms === null) return null;
  if (ms <= 0) return <span className="text-flame font-bold">Começou!</span>;
  const p = (n: number) => String(n).padStart(2, "0");
  const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
  return <div className="flex gap-3 font-display text-4xl text-gold">{[["d", d], ["h", h], ["m", m], ["s", s]].map(([l, v]) => <div key={l as string}>{p(v as number)}<span className="text-sm text-slate-400">{l}</span></div>)}</div>;
}
