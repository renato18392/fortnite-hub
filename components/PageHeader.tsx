export default function PageHeader({ title, sub, mascot }: { title: string; sub: string; mascot: "llama" | "peely" }) {
  const src = `/mascots/${mascot}.png`;
  const fade = mascot === "peely" ? "[mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_72%)] " : "";
  return (
    <div className="relative isolate overflow-hidden rounded-2xl border border-line bg-card/60 backdrop-blur-md p-6 md:p-8 mb-6">
      <img src={src} alt="" className={fade + "absolute -right-10 -top-12 h-80 w-auto -z-10 blur-[6px] opacity-30"} />
      <img src={src} alt="" className={fade + "absolute right-4 -bottom-3 h-32 md:h-44 w-auto -z-10 flutua drop-shadow-[0_10px_25px_rgba(139,92,246,.6)]"} />
      <h1 className="font-display italic uppercase text-4xl md:text-6xl bg-gradient-to-r from-gold via-flame to-ice bg-clip-text text-transparent drop-shadow-[0_2px_14px_rgba(250,204,21,.4)]">{title}</h1>
      <p className="text-ice mt-1 max-w-[60%]">{sub}</p>
    </div>
  );
}
