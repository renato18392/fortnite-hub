"use client";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";
const cores = ["#facc15", "#38bdf8", "#fb923c", "#8b5cf6", "#f472b6"];
export default function EvolutionChart({ data, lines }: { data: any[]; lines: { key: string; name: string }[] }) {
  if (!data.length || !lines.length) return <p className="text-slate-500">Sem campeonatos finalizados ainda.</p>;
  return (<div className="h-72"><ResponsiveContainer><LineChart data={data}><CartesianGrid stroke="#262638" /><XAxis dataKey="label" stroke="#94a3b8" /><YAxis stroke="#94a3b8" />
    <Tooltip contentStyle={{ background: "#15151f", border: "1px solid #262638" }} /><Legend />
    {lines.map((l, i) => <Line key={l.key} dataKey={l.key} name={l.name} stroke={cores[i % 5]} strokeWidth={3} />)}</LineChart></ResponsiveContainer></div>);
}
