import { notFound } from 'next/navigation';
import { acessoAoBolao } from '@/lib/boloes/acesso';
import { listarCartelasComPagamentos } from '@/lib/pagamentos/queries';
import PagamentosPainel from './PagamentosPainel';

export default async function PagamentosPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const acesso = await acessoAoBolao(id);
  if (!acesso) notFound();

  const cartelas = await listarCartelasComPagamentos(id);
  return <PagamentosPainel bolaoId={id} cartelas={cartelas} />;
}
