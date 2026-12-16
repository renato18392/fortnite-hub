"use client";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
export default function PointsChart({ data }: { data: { label: string; pontos: number; elim: number }[] }) {
  if (!data.length) return <p className="text-slate-500">Sem partidas registradas.</p>;
  return (<div className="h-64"><ResponsiveContainer><LineChart data={data}>
    <CartesianGrid stroke="#262638" /><XAxis dataKey="label" stroke="#94a3b8" /><YAxis stroke="#94a3b8" />
    <Tooltip contentStyle={{ background: "#15151f", border: "1px solid #262638" }} />
    <Line dataKey="pontos" stroke="#8b5cf6" strokeWidth={3} /><Line dataKey="elim" stroke="#fb923c" strokeWidth={2} />
  </LineChart></ResponsiveContainer></div>);
}
