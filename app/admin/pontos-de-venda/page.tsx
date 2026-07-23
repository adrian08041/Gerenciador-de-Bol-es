import { obterSessao } from '@/lib/auth/sessao';
import { listarPontosDeVenda } from '@/lib/pontos-de-venda/queries';
import PontosDeVendaAdmin from './PontosDeVendaAdmin';

export default async function PontosDeVendaPage() {
  const sessao = await obterSessao();
  const pontos = sessao ? await listarPontosDeVenda(sessao.sub) : [];
  return <PontosDeVendaAdmin pontos={pontos.map((p) => ({ id: p.id, nome: p.nome }))} />;
}
