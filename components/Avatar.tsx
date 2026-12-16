export default function Avatar({ url, name, size = 48, color = "#facc15" }: { url?: string | null; name: string; size?: number; color?: string }) {
  const s = { width: size, height: size, borderColor: color };
  return url
    ? <img src={url} alt={name} style={s} className="rounded-full object-cover border-4 shrink-0" />
    : <div style={{ ...s, fontSize: size * 0.45 }} className="rounded-full bg-brand grid place-items-center font-display italic border-4 shrink-0">{(name[0] ?? "?").toUpperCase()}</div>;
}
