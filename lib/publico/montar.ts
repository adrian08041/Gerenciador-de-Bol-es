import {
  classificar,
  apurarPremios,
  type Cartela,
  type ConfigBolao,
  type FaixaPremio,
} from '@/lib/bolao';
import { fecharApuracao } from '@/lib/fechamento/rateio';
import type { DadosPublicos } from './types';

export interface BolaoPublicoInput {
  nome: string;
  status: 'RASCUNHO' | 'ATIVO' | 'ENCERRADO';
  universoMin: number;
  universoMax: number;
  dezenasPorCartela: number;
  dezenasPorConcurso: number;
  dezenasSorteadas: number[];
  regulamentoTexto: string;
  faixas: FaixaPremio[];
}

export interface ConcursoPublicoInput {
  numero: number;
  data: Date;
  dezenas: number[];
}

/**
 * Monta o payload público a partir de dados JÁ buscados (sem I/O). Retorna null
 * para bolão em RASCUNHO. Expõe SOMENTE campos públicos — a filtragem é explícita,
 * então dados internos (emDia, pagamentos, ponto de venda) não têm como vazar.
 */
export function montarDadosPublicos(
  bolao: BolaoPublicoInput,
  cartelas: Cartela[],
  concursos: ConcursoPublicoInput[],
): DadosPublicos | null {
  const status = bolao.status;
  if (status === 'RASCUNHO') return null;

  const sorteadas = new Set(bolao.dezenasSorteadas);
  const cls = classificar(cartelas, sorteadas);
  const qtdCom = (a: number) => cls.contagemPorAcertos.get(a) ?? 0;
  // Sem diferenciação (todos empatados — incl. bolão sem sorteios), não há líder a destacar.
  const temDiferenciacao = cls.maxAcertos !== cls.minAcertos;

  const config: ConfigBolao = {
    universoMin: bolao.universoMin,
    universoMax: bolao.universoMax,
    dezenasPorCartela: bolao.dezenasPorCartela,
    dezenasPorConcurso: bolao.dezenasPorConcurso,
  };

  let apuracao: DadosPublicos['apuracao'] = null;
  if (status === 'ENCERRADO') {
    const fechadas = fecharApuracao(apurarPremios(cls.cartelas, bolao.faixas, config));
    apuracao = {
      algumEmDia: cls.cartelas.some((c) => c.emDia),
      faixas: fechadas.map((f) => ({
        rotulo: f.rotulo,
        valorTotal: f.valorTotal,
        valorPorGanhador: f.valorPorGanhador,
        ganhadores: f.ganhadores.map((g) => ({ numero: g.numero, nome: g.nome, acertos: g.acertos })),
        observacao: f.observacao,
      })),
    };
  }

  const ultimo = [...concursos].sort((a, b) => b.numero - a.numero)[0] ?? null;

  return {
    bolao: {
      nome: bolao.nome,
      status,
      universoMin: bolao.universoMin,
      universoMax: bolao.universoMax,
      dezenasPorCartela: bolao.dezenasPorCartela,
      dezenasSorteadas: bolao.dezenasSorteadas,
      regulamentoTexto: bolao.regulamentoTexto,
    },
    ultimoConcurso: ultimo
      ? { numero: ultimo.numero, data: ultimo.data, dezenas: ultimo.dezenas }
      : null,
    totalConcursos: concursos.length,
    stats: {
      maxAcertos: cls.maxAcertos,
      minAcertos: cls.minAcertos,
      qtdNoTopo: qtdCom(cls.maxAcertos),
      qtdUmAbaixoDoTopo: qtdCom(cls.maxAcertos - 1),
    },
    classificacao: cls.cartelas.map((c, i) => ({
      posicao: i + 1,
      numero: c.numero,
      nome: c.nome,
      dezenas: c.dezenas,
      acertos: c.acertos,
      isLiderMais: temDiferenciacao && c.acertos === cls.maxAcertos,
      isLiderMenos: temDiferenciacao && c.acertos === cls.minAcertos,
    })),
    faixas: bolao.faixas.map((f) => ({ tipo: f.tipo, descricao: f.descricao, valor: f.valor })),
    apuracao,
  };
}
