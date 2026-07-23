import { describe, it, expect } from 'vitest';
import { pagamentoInputSchema } from './schema';

const base = { valor: 50, data: '2026-07-02', obs: 'pix' };

describe('pagamentoInputSchema', () => {
  it('aceita um pagamento válido', () => {
    expect(pagamentoInputSchema.safeParse(base).success).toBe(true);
  });
  it('rejeita valor zero', () => {
    expect(pagamentoInputSchema.safeParse({ ...base, valor: 0 }).success).toBe(false);
  });
  it('rejeita valor negativo', () => {
    expect(pagamentoInputSchema.safeParse({ ...base, valor: -5 }).success).toBe(false);
  });
  it('rejeita valor acima do limite do Decimal(12,2)', () => {
    expect(pagamentoInputSchema.safeParse({ ...base, valor: 1e12 }).success).toBe(false);
  });
  it('rejeita data inválida', () => {
    expect(pagamentoInputSchema.safeParse({ ...base, data: 'nao-e-data' }).success).toBe(false);
  });
  it('aceita sem obs', () => {
    expect(pagamentoInputSchema.safeParse({ valor: 10, data: '2026-07-02' }).success).toBe(true);
  });
});
