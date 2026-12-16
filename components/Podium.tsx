import Link from "next/link";
type Row = { id: string; name: string; value: number };
export default function Podium({ title, rows, unit }: { title: string; rows: Row[]; unit: string }) {
  const top = rows.slice(0, 3), order = [1, 0, 2].filter(i => top[i]);
  const h = ["h-28", "h-20", "h-14"], cor = ["bg-gold text-black", "bg-slate-300 text-black", "bg-flame text-black"];
  return (
    <section className="card">
      <h2 className="title">{title}</h2>
      {!top.length ? <p className="text-slate-500">Sem dados.</p> : <>
        <div className="flex items-end justify-center gap-2 mb-4">{order.map(i => (
          <Link key={top[i].id} href={`/jogadores/${top[i].id}`} className="text-center w-24">
            <p className="text-sm truncate">{top[i].name}</p>
            <div className={`${h[i]} ${cor[i]} rounded-t-lg grid place-items-center font-display text-2xl`}>{i + 1}º</div>
            <p className="text-xs text-gold">{top[i].value} {unit}</p></Link>))}</div>
        {rows.slice(3, 10).map((r, i) => <p key={r.id} className="text-sm flex justify-between border-t border-line py-1"><span>{i + 4}. {r.name}</span><span>{r.value}</span></p>)}</>}
    </section>
  );
}
