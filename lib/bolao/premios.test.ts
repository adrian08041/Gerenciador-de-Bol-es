import { describe, it, expect } from 'vitest';
import { apurarPremios } from './premios';
import { CONFIG_MEGA_SENA } from './types';
import type { CartelaComAcertos, FaixaPremio } from './types';

const FAIXAS: FaixaPremio[] = [
  { tipo: 'TODAS_DEZENAS', descricao: '10 dezenas', valor: 26000 },
  { tipo: 'UMA_ABAIXO', descricao: '9 dezenas', valor: 3300 },
  { tipo: 'MENOS_PONTOS', descricao: 'Menos pontos', valor: 2300 },
];

function c(numero: number, acertos: number, emDia = true): CartelaComAcertos {
  return { id: String(numero), numero, nome: `C${numero}`, dezenas: [], emDia, acertos };
}

const faixa = (r: ReturnType<typeof apurarPremios>, rotuloInclui: string) =>
  r.faixas.find((f) => f.rotulo.includes(rotuloInclui))!;

describe('apurarPremios', () => {
  it('rateia a faixa TODAS_DEZENAS entre os que gabaritaram e em dia', () => {
    const cartelas = [c(1, 10), c(2, 10), c(3, 9), c(4, 3)];
    const r = apurarPremios(cartelas, FAIXAS, CONFIG_MEGA_SENA);
    const f = faixa(r, '10 dezenas');
    expect(f.ganhadores.map((g) => g.numero)).toEqual([1, 2]);
    expect(f.valorPorGanhador).toBe(13000);
  });

  it('ignora cartelas que não estão em dia', () => {
    const cartelas = [c(1, 10, false), c(2, 10, true)];
    const r = apurarPremios(cartelas, FAIXAS, CONFIG_MEGA_SENA);
    const f = faixa(r, '10 dezenas');
    expect(f.ganhadores.map((g) => g.numero)).toEqual([2]);
    expect(f.valorPorGanhador).toBe(26000);
  });

  it('rateia UMA_ABAIXO quando há ganhador de 9', () => {
    const cartelas = [c(1, 9), c(2, 9), c(3, 5)];
    const r = apurarPremios(cartelas, FAIXAS, CONFIG_MEGA_SENA);
    const f = faixa(r, '9 dezenas');
    expect(f.ganhadores.map((g) => g.numero)).toEqual([1, 2]);
    expect(f.valorPorGanhador).toBe(1650);
  });

  it('aplica a regra 50/50 quando NÃO há ganhador de 9', () => {
    // Ninguém com 9. Máximo elegível = 7 (c1), mínimo = 2 (c3).
    const cartelas = [c(1, 7), c(2, 5), c(3, 2)];
    const r = apurarPremios(cartelas, FAIXAS, CONFIG_MEGA_SENA);

    const mais = faixa(r, '50% mais pontos');
    const menos = faixa(r, '50% menos pontos');

    expect(mais.valorTotal).toBe(1650);
    expect(mais.ganhadores.map((g) => g.numero)).toEqual([1]);
    expect(mais.valorPorGanhador).toBe(1650);

    expect(menos.valorTotal).toBe(1650);
    expect(menos.ganhadores.map((g) => g.numero)).toEqual([3]);
    expect(menos.valorPorGanhador).toBe(1650);

    // Não deve existir a faixa "9 dezenas" normal quando cai no fallback.
    expect(r.faixas.find((f) => f.rotulo === '9 dezenas')).toBeUndefined();
  });

  it('rateia MENOS_PONTOS entre os de menor acerto elegível', () => {
    const cartelas = [c(1, 7), c(2, 2), c(3, 2)];
    const r = apurarPremios(cartelas, FAIXAS, CONFIG_MEGA_SENA);
    const f = faixa(r, 'Menos pontos');
    expect(f.ganhadores.map((g) => g.numero)).toEqual([2, 3]);
    expect(f.valorPorGanhador).toBe(1150);
  });

  it('inclui SEGUNDA_RODADA sem apurar ganhadores (mecânica a confirmar)', () => {
    const faixasSeg: FaixaPremio[] = [
      { tipo: 'SEGUNDA_RODADA', descricao: '2ª rodada', valor: 1136 },
    ];
    const r = apurarPremios([c(1, 9)], faixasSeg, CONFIG_MEGA_SENA);
    const f = faixa(r, '2ª rodada');
    expect(f.ganhadores).toEqual([]);
    expect(f.valorPorGanhador).toBe(0);
  });

  it('lança erro quando há faixas do mesmo tipo duplicadas', () => {
    const dup: FaixaPremio[] = [
      { tipo: 'MENOS_PONTOS', descricao: 'A', valor: 1000 },
      { tipo: 'MENOS_PONTOS', descricao: 'B', valor: 500 },
    ];
    expect(() => apurarPremios([c(1, 2)], dup, CONFIG_MEGA_SENA)).toThrow(/duplicada/);
  });

  it('retorna rateio exato, sem arredondar (arredondamento é da camada de fechamento)', () => {
    const faixas: FaixaPremio[] = [{ tipo: 'MENOS_PONTOS', descricao: 'Menos pontos', valor: 100 }];
    const cartelas = [c(1, 2), c(2, 2), c(3, 2)];
    const r = apurarPremios(cartelas, faixas, CONFIG_MEGA_SENA);
    expect(faixa(r, 'Menos pontos').valorPorGanhador).toBeCloseTo(33.333333, 5);
  });

  it('regra 50/50 com todos empatados: grupos coincidem e o total por pessoa é justo', () => {
    const faixas: FaixaPremio[] = [{ tipo: 'UMA_ABAIXO', descricao: '9 dezenas', valor: 3000 }];
    const cartelas = [c(1, 4), c(2, 4)]; // ninguém com 9; empatados em 4
    const r = apurarPremios(cartelas, faixas, CONFIG_MEGA_SENA);
    const mais = faixa(r, '50% mais pontos');
    const menos = faixa(r, '50% menos pontos');
    expect(mais.ganhadores.map((g) => g.numero)).toEqual([1, 2]);
    expect(menos.ganhadores.map((g) => g.numero)).toEqual([1, 2]);
    expect(mais.valorPorGanhador).toBe(750);
    expect(menos.valorPorGanhador).toBe(750);
  });
});
