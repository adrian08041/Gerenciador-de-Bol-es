import type { Concurso } from './types';

/** União das dezenas de todos os concursos (dezena repetida conta uma vez). */
export function unirDezenasSorteadas(concursos: Concurso[]): Set<number> {
  const sorteadas = new Set<number>();
  for (const concurso of concursos) {
    for (const dezena of concurso.dezenas) {
      sorteadas.add(dezena);
    }
  }
  return sorteadas;
}

/** Quantas dezenas da cartela já foram sorteadas. */
export function calcularAcertos(dezenasCartela: number[], sorteadas: Set<number>): number {
  let total = 0;
  for (const dezena of dezenasCartela) {
    if (sorteadas.has(dezena)) total += 1;
  }
  return total;
}
