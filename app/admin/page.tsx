import Link from "next/link";
import PageHeader from "@/components/PageHeader";
const itens = [
  ["/admin/campeonatos", "🏆", "Campeonatos", "Criar, editar, lançar resultados e finalizar"],
  ["/admin/jogadores", "👥", "Jogadores", "Cadastrar, editar e remover jogadores"],
  ["/admin/pontos", "📊", "Pontos e rankings", "Ajustar pontos e ver a classificação"],
  ["/admin/hall", "👑", "Hall da Fama", "Escolher quem aparece nos pódios"],
  ["/admin/conquistas", "🏅", "Conquistas", "Criar medalhas e entregar aos jogadores"],
  ["/admin/temporadas", "📅", "Temporadas", "Organizar o ranking por temporada"],
  ["/calendario", "🗓️", "Calendário", "Agendar eventos e partidas"],
  ["/chaveamento", "🥊", "Chaveamento", "Torneios eliminatórios"],
];
export default function Painel() {
  return (
    <div>
      <PageHeader title="Painel do Admin" sub="Tudo da comunidade em um só lugar" mascot="llama" />
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">{itens.map(([h, i, t, d]) => (
        <Link key={h} href={h} className="card block"><p className="text-4xl mb-2">{i}</p><b className="text-white text-lg">{t}</b><p className="text-sm text-slate-400">{d}</p></Link>))}</div>
    </div>
  );
}
