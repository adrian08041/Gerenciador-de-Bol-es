import { describe, it, expect } from 'vitest';
import { gerarSlug, ehSlugReservado } from './slug';

describe('gerarSlug', () => {
  it('normaliza acentos, espaços e maiúsculas', () => {
    expect(gerarSlug('Bolão Sucesso Patos')).toBe('bolao-sucesso-patos');
  });
  it('remove caracteres especiais e hífens duplicados', () => {
    expect(gerarSlug('  Mega!!  da  Sorte  ')).toBe('mega-da-sorte');
  });
  it('usa "bolao" como fallback para entrada vazia', () => {
    expect(gerarSlug('   ')).toBe('bolao');
  });
});

describe('ehSlugReservado', () => {
  it('reconhece nomes que colidem com rotas reais', () => {
    expect(ehSlugReservado('admin')).toBe(true);
    expect(ehSlugReservado('login')).toBe(true);
    expect(ehSlugReservado('api')).toBe(true);
  });
  it('não marca slugs normais de bolão', () => {
    expect(ehSlugReservado('mega-sena-premium-1')).toBe(false);
    expect(ehSlugReservado(gerarSlug('Bolão da Firma'))).toBe(false);
  });
});
