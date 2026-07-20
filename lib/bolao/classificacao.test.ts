import { describe, it, expect } from 'vitest';
import { classificar } from './classificacao';
import type { Cartela } from './types';

function cartela(numero: number, dezenas: number[], emDia = true): Cartela {
  return { id: String(numero), numero, nome: `Cartela ${numero}`, dezenas, emDia };
}

describe('classificar', () => {
  // Sorteadas: 1..5. Cartela A acerta 3, B acerta 1, C acerta 3.
  const sorteadas = new Set([1, 2, 3, 4, 5]);
  const cartelas = [
    cartela(1, [1, 2, 3, 40, 50]), // 3 acertos
    cartela(2, [1, 41, 42, 43, 44]), // 1 acerto
    cartela(3, [3, 4, 5, 45, 46]), // 3 acertos
  ];

  it('ordena por acertos desc e depois por número asc', () => {
    const r = classificar(cartelas, sorteadas);
    expect(r.cartelas.map((c) => c.numero)).toEqual([1, 3, 2]);
    expect(r.cartelas.map((c) => c.acertos)).toEqual([3, 3, 1]);
  });

  it('identifica líderes de mais e de menos pontos', () => {
    const r = classificar(cartelas, sorteadas);
    expect(r.maxAcertos).toBe(3);
    expect(r.minAcertos).toBe(1);
    expect(r.lideresMaisPontos.map((c) => c.numero)).toEqual([1, 3]);
    expect(r.lideresMenosPontos.map((c) => c.numero)).toEqual([2]);
  });

  it('conta cartelas por número de acertos', () => {
    const r = classificar(cartelas, sorteadas);
    expect(r.contagemPorAcertos.get(3)).toBe(2);
    expect(r.contagemPorAcertos.get(1)).toBe(1);
  });

  it('lida com lista vazia sem quebrar', () => {
    const r = classificar([], sorteadas);
    expect(r.cartelas).toEqual([]);
    expect(r.lideresMaisPontos).toEqual([]);
    expect(r.lideresMenosPontos).toEqual([]);
  });
});
