import type { Apuracao } from '@/lib/bolao/premios';

export interface GanhadorFechamento {
  numero: number;
  nome: string;
  acertos: number;
}

export interface FaixaFechada {
  rotulo: string;
  valorTotal: number;
  ganhadores: GanhadorFechamento[];
  valorPorGanhador: number; // truncado para baixo, 2 casas
  observacao?: string;
}

/**
 * Trunca para baixo a 2 casas. Nota IEEE-754: `x*100` pode ficar logo abaixo do inteiro
 * (ex.: 0.29*100 = 28.9999…), então às vezes perde 1 centavo — aceitável, pois a política é
 * arredondar PARA BAIXO e a sobra fica no caixa (nunca paga a mais).
 */
function truncar2(n: number): number {
  return Math.floor(n * 100) / 100;
}

/**
 * Aplica a política de arredondamento do fechamento sobre a apuração do motor:
 * valor por ganhador truncado para baixo (2 casas). A sobra fica no caixa (não exibida).
 * As linhas da regra 50/50 já vêm separadas do motor — aqui só truncamos cada uma.
 */
export function fecharApuracao(apuracao: Apuracao): FaixaFechada[] {
  return apuracao.faixas.map((f) => ({
    rotulo: f.rotulo,
    valorTotal: f.valorTotal,
    ganhadores: f.ganhadores.map((g) => ({ numero: g.numero, nome: g.nome, acertos: g.acertos })),
    valorPorGanhador: truncar2(f.valorPorGanhador),
    observacao: f.observacao,
  }));
}
