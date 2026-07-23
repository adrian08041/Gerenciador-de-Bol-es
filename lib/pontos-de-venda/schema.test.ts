import { describe, it, expect } from 'vitest';
import { pontoDeVendaSchema } from './schema';

describe('pontoDeVendaSchema', () => {
  it('aceita nome válido', () => {
    expect(pontoDeVendaSchema.safeParse({ nome: 'Bar Valmir' }).success).toBe(true);
  });
  it('faz trim do nome', () => {
    const r = pontoDeVendaSchema.safeParse({ nome: '  CP  ' });
    expect(r.success && r.data.nome).toBe('CP');
  });
  it('rejeita nome vazio', () => {
    expect(pontoDeVendaSchema.safeParse({ nome: '   ' }).success).toBe(false);
  });
});
