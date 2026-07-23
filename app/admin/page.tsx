import { obterSessao } from '@/lib/auth/sessao';
import { listarBoloes } from '@/lib/boloes/queries';
import BoloesList from './BoloesList';

export default async function BoloesPage() {
  const sessao = await obterSessao();
  const boloes = sessao ? await listarBoloes(sessao.sub) : [];

  return <BoloesList boloes={boloes} />;
}
