import { redirect } from 'next/navigation';
import { obterSessao } from '@/lib/auth/sessao';
import { dadosDashboard } from '@/lib/dashboard/queries';
import Dashboard from './Dashboard';

export default async function VisaoGeralPage() {
  const sessao = await obterSessao();
  if (!sessao) redirect('/login');

  const dados = await dadosDashboard(sessao.sub);
  return <Dashboard dados={dados} />;
}
