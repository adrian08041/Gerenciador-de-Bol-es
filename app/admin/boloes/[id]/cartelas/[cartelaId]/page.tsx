import { notFound } from 'next/navigation';
import { acessoAoBolao } from '@/lib/boloes/acesso';
import { obterCartela } from '@/lib/cartelas/queries';
import { listarPontosDeVenda } from '@/lib/pontos-de-venda/queries';
import EditarCartela from './EditarCartela';

export default async function EditarCartelaPage({
  params,
}: {
  params: Promise<{ id: string; cartelaId: string }>;
}) {
  const { id, cartelaId } = await params;
  const acesso = await acessoAoBolao(id);
  if (!acesso) notFound();
  const { organizadorId, bolao } = acesso;

  const cartela = await obterCartela(cartelaId, id);
  if (!cartela) notFound();

  const pontos = await listarPontosDeVenda(organizadorId);

  return (
    <EditarCartela
      bolaoId={id}
      cartelaId={cartelaId}
      numero={cartela.numero}
      config={{
        universoMin: bolao.universoMin,
        universoMax: bolao.universoMax,
        dezenasPorCartela: bolao.dezenasPorCartela,
      }}
      pontos={pontos.map((p) => ({ id: p.id, nome: p.nome }))}
      valores={{
        nome: cartela.nome,
        pontoDeVendaId: cartela.pontoDeVendaId ?? '',
        dezenas: cartela.dezenas,
      }}
    />
  );
}
