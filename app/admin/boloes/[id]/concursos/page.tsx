import { notFound } from 'next/navigation';
import Stack from '@mui/material/Stack';
import PageHeader from '@/components/PageHeader';
import { acessoAoBolao } from '@/lib/boloes/acesso';
import { listarConcursos } from '@/lib/concursos/queries';
import ConcursoForm from './ConcursoForm';
import ConcursosList from './ConcursosList';

export default async function ConcursosPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const acesso = await acessoAoBolao(id);
  if (!acesso) notFound();
  const { bolao } = acesso;

  const concursos = await listarConcursos(id);
  const rows = concursos.map((c) => ({
    id: c.id,
    numero: c.numero,
    data: c.data.toLocaleDateString('pt-BR', { timeZone: 'UTC' }),
    dezenas: c.dezenasSorteadas.map((d) => String(d).padStart(2, '0')).join(' '),
  }));

  const config = {
    universoMin: bolao.universoMin,
    universoMax: bolao.universoMax,
    dezenasPorConcurso: bolao.dezenasPorConcurso,
  };

  return (
    <Stack spacing={3}>
      <PageHeader titulo="Concursos" />
      <ConcursoForm bolaoId={id} config={config} />
      <ConcursosList bolaoId={id} concursos={rows} />
    </Stack>
  );
}
