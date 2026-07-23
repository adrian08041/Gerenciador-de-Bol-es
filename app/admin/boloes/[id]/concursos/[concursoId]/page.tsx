import { notFound } from 'next/navigation';
import { acessoAoBolao } from '@/lib/boloes/acesso';
import { obterConcurso } from '@/lib/concursos/queries';
import ConcursoForm from '../ConcursoForm';

export default async function EditarConcursoPage({
  params,
}: {
  params: Promise<{ id: string; concursoId: string }>;
}) {
  const { id, concursoId } = await params;
  const acesso = await acessoAoBolao(id);
  if (!acesso) notFound();
  const { bolao } = acesso;
  const concurso = await obterConcurso(concursoId, id);
  if (!concurso) notFound();

  const config = {
    universoMin: bolao.universoMin,
    universoMax: bolao.universoMax,
    dezenasPorConcurso: bolao.dezenasPorConcurso,
  };

  return (
    <ConcursoForm
      bolaoId={id}
      config={config}
      concursoId={concursoId}
      valores={{
        numero: String(concurso.numero),
        data: concurso.data.toISOString().slice(0, 10),
        dezenas: concurso.dezenasSorteadas,
      }}
    />
  );
}
