import { describe, it, expect } from 'vitest';
import { concursoInputSchema } from './schema';

const config = { universoMin: 1, universoMax: 60, dezenasPorConcurso: 6 };
const dezenasOk = [4, 10, 22, 33, 47, 58];
const base = { numero: 3021, data: '2026-07-02', dezenas: dezenasOk };

describe('concursoInputSchema', () => {
  it('aceita um concurso válido', () => {
    expect(concursoInputSchema(config).safeParse(base).success).toBe(true);
  });
  it('rejeita número menor que 1', () => {
    expect(concursoInputSchema(config).safeParse({ ...base, numero: 0 }).success).toBe(false);
  });
  it('rejeita quantidade errada de dezenas', () => {
    expect(concursoInputSchema(config).safeParse({ ...base, dezenas: [1, 2, 3] }).success).toBe(false);
  });
  it('rejeita dezena fora do universo', () => {
    expect(concursoInputSchema(config).safeParse({ ...base, dezenas: [1, 2, 3, 4, 5, 61] }).success).toBe(false);
  });
  it('rejeita dezenas repetidas', () => {
    expect(concursoInputSchema(config).safeParse({ ...base, dezenas: [1, 1, 2, 3, 4, 5] }).success).toBe(false);
  });
  it('rejeita data inválida', () => {
    expect(concursoInputSchema(config).safeParse({ ...base, data: 'nao-e-data' }).success).toBe(false);
  });
  it('respeita uma config não-padrão', () => {
    const cfg = { universoMin: 1, universoMax: 25, dezenasPorConcurso: 5 };
    expect(concursoInputSchema(cfg).safeParse({ ...base, dezenas: [1, 2, 3, 4, 5] }).success).toBe(true);
    expect(concursoInputSchema(cfg).safeParse({ ...base, dezenas: [1, 2, 3, 4, 26] }).success).toBe(false);
  });
});
