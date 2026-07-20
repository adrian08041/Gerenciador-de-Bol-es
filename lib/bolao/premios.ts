import type { CartelaComAcertos, ConfigBolao, FaixaPremio } from './types';

export interface ResultadoFaixa {
  rotulo: string;
  valorTotal: number;
  ganhadores: CartelaComAcertos[];
  valorPorGanhador: number;
  observacao?: string;
}

export interface Apuracao {
  faixas: ResultadoFaixa[];
}

function rateio(valorTotal: number, ganhadores: CartelaComAcertos[]): number {
  return ganhadores.length > 0 ? valorTotal / ganhadores.length : 0;
}

/**
 * Apura os prêmios de um bolão. Só cartelas em dia entram no rateio.
 * Critérios: TODAS_DEZENAS/UMA_ABAIXO são absolutos; MENOS_PONTOS é relativo.
 * Regra 50/50: sem ganhador de UMA_ABAIXO, o valor divide entre líderes (mais)
 * e lanterna (menos) dos elegíveis.
 */
export function apurarPremios(
  cartelas: CartelaComAcertos[],
  faixas: FaixaPremio[],
  config: ConfigBolao,
): Apuracao {
  const elegiveis = cartelas.filter((c) => c.emDia);
  const acertos = elegiveis.map((c) => c.acertos);
  const maxElegivel = acertos.length ? Math.max(...acertos) : 0;
  const minElegivel = acertos.length ? Math.min(...acertos) : 0;
  const porTipo = (tipo: FaixaPremio['tipo']) => faixas.find((f) => f.tipo === tipo);

  const resultado: ResultadoFaixa[] = [];

  const fTodas = porTipo('TODAS_DEZENAS');
  if (fTodas) {
    const ganhadores = elegiveis.filter((c) => c.acertos === config.dezenasPorCartela);
    resultado.push({
      rotulo: fTodas.descricao,
      valorTotal: fTodas.valor,
      ganhadores,
      valorPorGanhador: rateio(fTodas.valor, ganhadores),
    });
  }

  const fUma = porTipo('UMA_ABAIXO');
  if (fUma) {
    const ganhadores = elegiveis.filter((c) => c.acertos === config.dezenasPorCartela - 1);
    if (ganhadores.length > 0) {
      resultado.push({
        rotulo: fUma.descricao,
        valorTotal: fUma.valor,
        ganhadores,
        valorPorGanhador: rateio(fUma.valor, ganhadores),
      });
    } else {
      const metade = fUma.valor / 2;
      const grupoMais = elegiveis.filter((c) => c.acertos === maxElegivel);
      const grupoMenos = elegiveis.filter((c) => c.acertos === minElegivel);
      resultado.push({
        rotulo: `${fUma.descricao} — 50% mais pontos (sem ganhador direto)`,
        valorTotal: metade,
        ganhadores: grupoMais,
        valorPorGanhador: rateio(metade, grupoMais),
        observacao: 'Regra 50/50: sem ganhador na faixa; metade para os líderes.',
      });
      resultado.push({
        rotulo: `${fUma.descricao} — 50% menos pontos (sem ganhador direto)`,
        valorTotal: metade,
        ganhadores: grupoMenos,
        valorPorGanhador: rateio(metade, grupoMenos),
        observacao: 'Regra 50/50: sem ganhador na faixa; metade para os de menos pontos.',
      });
    }
  }

  const fMenos = porTipo('MENOS_PONTOS');
  if (fMenos) {
    const ganhadores = elegiveis.filter((c) => c.acertos === minElegivel);
    resultado.push({
      rotulo: fMenos.descricao,
      valorTotal: fMenos.valor,
      ganhadores,
      valorPorGanhador: rateio(fMenos.valor, ganhadores),
    });
  }

  const fSeg = porTipo('SEGUNDA_RODADA');
  if (fSeg) {
    resultado.push({
      rotulo: fSeg.descricao,
      valorTotal: fSeg.valor,
      ganhadores: [],
      valorPorGanhador: 0,
      observacao: 'Mecânica da 2ª rodada a confirmar — apuração manual por ora.',
    });
  }

  return { faixas: resultado };
}
