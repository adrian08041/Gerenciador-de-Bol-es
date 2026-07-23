import { describe, it, expect } from 'vitest';
import { cartelaInputSchema } from './schema';

const config = { universoMin: 1, universoMax: 60, dezenasPorCartela: 10 };
const dezenasOk = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const base = { nome: 'Fulano', pontoDeVendaId: null, dezenas: dezenasOk };

describe('cartelaInputSchema', () => {
  it('aceita uma cartela válida', () => {
    expect(cartelaInputSchema(config).safeParse(base).success).toBe(true);
  });
  it('rejeita nome vazio', () => {
    expect(cartelaInputSchema(config).safeParse({ ...base, nome: '  ' }).success).toBe(false);
  });
  it('rejeita quantidade errada de dezenas', () => {
    expect(cartelaInputSchema(config).safeParse({ ...base, dezenas: [1, 2, 3] }).success).toBe(false);
  });
  it('rejeita dezena fora do universo', () => {
    expect(
      cartelaInputSchema(config).safeParse({ ...base, dezenas: [...dezenasOk.slice(0, 9), 61] }).success,
    ).toBe(false);
  });
  it('rejeita dezenas repetidas', () => {
    expect(
      cartelaInputSchema(config).safeParse({ ...base, dezenas: [1, 1, 2, 3, 4, 5, 6, 7, 8, 9] }).success,
    ).toBe(false);
  });
  it('respeita uma config não-padrão', () => {
    const cfg = { universoMin: 1, universoMax: 25, dezenasPorCartela: 5 };
    expect(cartelaInputSchema(cfg).safeParse({ ...base, dezenas: [1, 2, 3, 4, 5] }).success).toBe(true);
    expect(cartelaInputSchema(cfg).safeParse({ ...base, dezenas: [1, 2, 3, 4, 26] }).success).toBe(false);
  });
});
