import "./globals.css";
import Nav from "@/components/Nav";
import SessionGuard from "@/components/SessionGuard";
export const metadata = { title: "Fortnite Campeonatos" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="pt-BR"><body>
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      <img src="/mascots/llama.png" alt="" className="absolute -left-20 top-16 w-[440px] opacity-25 blur-[5px]" />
      <img src="/mascots/peely.png" alt="" className="[mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_72%)] absolute -right-16 bottom-0 w-[400px] opacity-25 blur-[5px]" />
      <div className="absolute -top-40 left-1/3 w-[520px] h-[520px] rounded-full bg-brand/40 blur-[130px]" />
      <div className="absolute bottom-0 left-0 w-96 h-96 rounded-full bg-ice/20 blur-[120px]" />
      <div className="absolute top-1/2 right-0 w-96 h-96 rounded-full bg-flame/20 blur-[120px]" />
    </div><SessionGuard /><Nav /><main className="max-w-6xl mx-auto p-4">{children}</main></body></html>;
}
