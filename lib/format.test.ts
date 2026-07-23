import { describe, it, expect } from 'vitest';
import { formatBRL, iniciais } from './format';

// O Intl (pt-BR) separa "R$" do número com espaço não-quebrável (U+00A0), não espaço comum.
const NBSP = ' ';

describe('formatBRL', () => {
  it('formata inteiros com símbolo e duas casas', () => {
    expect(formatBRL(26000)).toBe(`R$${NBSP}26.000,00`);
  });
  it('formata centavos', () => {
    expect(formatBRL(2300.5)).toBe(`R$${NBSP}2.300,50`);
  });
  it('formata zero', () => {
    expect(formatBRL(0)).toBe(`R$${NBSP}0,00`);
  });
});

describe('iniciais', () => {
  it('pega a primeira letra dos dois primeiros nomes, maiúsculas', () => {
    expect(iniciais('João Silva')).toBe('JS');
  });
  it('nome único vira uma letra', () => {
    expect(iniciais('maria')).toBe('M');
  });
  it('nome composto corta em duas letras', () => {
    expect(iniciais('Ana Beatriz Costa')).toBe('AB');
  });
  it('ignora espaços extras nas pontas e no meio', () => {
    expect(iniciais('  pedro   álvares  ')).toBe('PÁ');
  });
  it('string vazia vira vazio', () => {
    expect(iniciais('')).toBe('');
  });
});
