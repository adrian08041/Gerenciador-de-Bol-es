import type { Cartela, CartelaComAcertos } from './types';
import { calcularAcertos } from './acertos';

export interface Classificacao {
  /** Ordenadas por acertos desc, depois número asc. */
  cartelas: CartelaComAcertos[];
  maxAcertos: number;
  minAcertos: number;
  lideresMaisPontos: CartelaComAcertos[];
  lideresMenosPontos: CartelaComAcertos[];
  contagemPorAcertos: Map<number, number>;
}

export function classificar(cartelas: Cartela[], sorteadas: Set<number>): Classificacao {
  const comAcertos: CartelaComAcertos[] = cartelas.map((c) => ({
    ...c,
    acertos: calcularAcertos(c.dezenas, sorteadas),
  }));

  comAcertos.sort((a, b) => b.acertos - a.acertos || a.numero - b.numero);

  const contagemPorAcertos = new Map<number, number>();
  for (const c of comAcertos) {
    contagemPorAcertos.set(c.acertos, (contagemPorAcertos.get(c.acertos) ?? 0) + 1);
  }

  if (comAcertos.length === 0) {
    return {
      cartelas: [],
      maxAcertos: 0,
      minAcertos: 0,
      lideresMaisPontos: [],
      lideresMenosPontos: [],
      contagemPorAcertos,
    };
  }

  const valores = comAcertos.map((c) => c.acertos);
  const maxAcertos = Math.max(...valores);
  const minAcertos = Math.min(...valores);

  return {
    cartelas: comAcertos,
    maxAcertos,
    minAcertos,
    lideresMaisPontos: comAcertos.filter((c) => c.acertos === maxAcertos),
    lideresMenosPontos: comAcertos.filter((c) => c.acertos === minAcertos),
    contagemPorAcertos,
  };
}
