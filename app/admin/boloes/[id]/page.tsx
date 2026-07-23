import { notFound } from 'next/navigation';
import BolaoForm, { type ValoresBolao } from '../BolaoForm';
import EncerrarBolao from './EncerrarBolao';
import { atualizarBolao } from '@/lib/boloes/actions';
import { obterSessao } from '@/lib/auth/sessao';
import { obterBolao } from '@/lib/boloes/queries';
import { FAIXAS_OBRIGATORIAS } from '@/lib/boloes/faixas-padrao';

export default async function EditarBolaoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sessao = await obterSessao();
  const bolao = sessao ? await obterBolao(id, sessao.sub) : null;
  if (!bolao) notFound();

  // As 3 obrigatórias (valor salvo quando existir) + a 2ª rodada só se o bolão a tiver.
  const faixas = FAIXAS_OBRIGATORIAS.map((padrao) => {
    const salva = bolao.faixas.find((f) => f.tipo === padrao.tipo);
    return salva
      ? { tipo: salva.tipo, descricao: salva.descricao, valor: Number(salva.valor) }
      : padrao;
  });
  const segunda = bolao.faixas.find((f) => f.tipo === 'SEGUNDA_RODADA');
  if (segunda) {
    faixas.push({ tipo: segunda.tipo, descricao: segunda.descricao, valor: Number(segunda.valor) });
  }

  const valores: ValoresBolao = {
    nome: bolao.nome,
    universoMin: bolao.universoMin,
    universoMax: bolao.universoMax,
    dezenasPorCartela: bolao.dezenasPorCartela,
    dezenasPorConcurso: bolao.dezenasPorConcurso,
    regulamentoTexto: bolao.regulamentoTexto,
    faixas,
  };

  const acao = atualizarBolao.bind(null, id);

  return (
    <BolaoForm
      action={acao}
      valores={valores}
      submitLabel="Salvar alterações"
      status={bolao.status}
      headerMeta={<EncerrarBolao id={id} status={bolao.status} />}
    />
  );
}
