import { notFound } from 'next/navigation';
import { acessoAoBolao } from '@/lib/boloes/acesso';
import { dadosFechamento } from '@/lib/fechamento/queries';
import Fechamento from './Fechamento';

export default async function FechamentoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const acesso = await acessoAoBolao(id);
  if (!acesso) notFound();

  const dados = await dadosFechamento(id);
  return <Fechamento dados={dados} id={id} />;
}
