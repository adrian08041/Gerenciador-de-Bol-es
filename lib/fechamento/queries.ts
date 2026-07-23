import { prisma } from '@/lib/db';
import { calcularAcertos } from '@/lib/bolao/acertos';
import { apurarPremios } from '@/lib/bolao/premios';
import { fecharApuracao, type FaixaFechada } from './rateio';

export interface ClassificacaoItem {
  numero: number;
  nome: string;
  acertos: number;
}

export interface DadosFechamento {
  temSorteio: boolean;
  algumEmDia: boolean;
  faixas: FaixaFechada[];
  totalArrecadado: number;
  dezenasPorCartela: number;
  /** Todas as cartelas ativas, ordenadas por acertos (desc), para a "Classificação Completa". */
  classificacao: ClassificacaoItem[];
}

// Precondição: o chamador já verificou que `bolaoId` pertence ao organizador logado.
export async function dadosFechamento(bolaoId: string): Promise<DadosFechamento> {
  const bolao = await prisma.bolao.findUnique({
    where: { id: bolaoId },
    select: {
      universoMin: true,
      universoMax: true,
      dezenasPorCartela: true,
      dezenasPorConcurso: true,
      dezenasSorteadas: true,
      faixas: { select: { tipo: true, descricao: true, valor: true } },
    },
  });
  if (!bolao) {
    return { temSorteio: false, algumEmDia: false, faixas: [], totalArrecadado: 0, dezenasPorCartela: 0, classificacao: [] };
  }

  const cartelas = await prisma.cartela.findMany({
    where: { bolaoId, ativa: true },
    select: {
      id: true,
      numero: true,
      nome: true,
      dezenas: true,
      pagamentos: { select: { valor: true } },
    },
  });

  const sorteadas = new Set(bolao.dezenasSorteadas);
  const cartelasComAcertos = cartelas.map((c) => ({
    id: c.id,
    numero: c.numero,
    nome: c.nome,
    dezenas: c.dezenas,
    emDia: c.pagamentos.length > 0,
    acertos: calcularAcertos(c.dezenas, sorteadas),
  }));

  const totalArrecadado = cartelas.reduce(
    (s, c) => s + c.pagamentos.reduce((sp, p) => sp + Number(p.valor), 0),
    0,
  );

  const faixas = bolao.faixas.map((f) => ({
    tipo: f.tipo,
    descricao: f.descricao,
    valor: Number(f.valor),
  }));

  const config = {
    universoMin: bolao.universoMin,
    universoMax: bolao.universoMax,
    dezenasPorCartela: bolao.dezenasPorCartela,
    dezenasPorConcurso: bolao.dezenasPorConcurso,
  };

  const apuracao = apurarPremios(cartelasComAcertos, faixas, config);
  const classificacao = cartelasComAcertos
    .map((c) => ({ numero: c.numero, nome: c.nome, acertos: c.acertos }))
    .sort((a, b) => b.acertos - a.acertos || a.numero - b.numero);

  return {
    temSorteio: bolao.dezenasSorteadas.length > 0,
    algumEmDia: cartelasComAcertos.some((c) => c.emDia),
    faixas: fecharApuracao(apuracao),
    totalArrecadado,
    dezenasPorCartela: bolao.dezenasPorCartela,
    classificacao,
  };
}
