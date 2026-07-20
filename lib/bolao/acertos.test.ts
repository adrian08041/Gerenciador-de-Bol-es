import { describe, it, expect } from 'vitest';
import { unirDezenasSorteadas, calcularAcertos } from './acertos';
import {
  CONCURSOS_REAIS,
  DEZENAS_ACUMULADAS_ESPERADAS,
  CARTELA_WILLAN,
  CARTELA_DISK_BEBIDAS,
  CARTELA_ALTAIR,
} from './__fixtures__/bolao-real';

describe('unirDezenasSorteadas', () => {
  it('acumula as dezenas distintas dos concursos (repetidas contam 1x)', () => {
    const sorteadas = unirDezenasSorteadas(CONCURSOS_REAIS);
    expect(sorteadas.size).toBe(28);
    expect([...sorteadas].sort((a, b) => a - b)).toEqual(DEZENAS_ACUMULADAS_ESPERADAS);
  });

  it('retorna conjunto vazio quando não há concursos', () => {
    expect(unirDezenasSorteadas([]).size).toBe(0);
  });
});

describe('calcularAcertos', () => {
  const sorteadas = unirDezenasSorteadas(CONCURSOS_REAIS);

  it('conta 8 acertos para a cartela Willan (dado real)', () => {
    expect(calcularAcertos(CARTELA_WILLAN.dezenas, sorteadas)).toBe(
      CARTELA_WILLAN.acertosEsperados,
    );
  });

  it('conta 0 acertos para a cartela Disk bebidas (dado real)', () => {
    expect(calcularAcertos(CARTELA_DISK_BEBIDAS.dezenas, sorteadas)).toBe(0);
  });

  it('conta 9 acertos para a cartela Altair (dado real)', () => {
    expect(calcularAcertos(CARTELA_ALTAIR.dezenas, sorteadas)).toBe(9);
  });
});
