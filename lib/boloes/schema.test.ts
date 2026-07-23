import { describe, it, expect } from 'vitest';
import { bolaoInputSchema, parseBolaoFormData } from './schema';

const faixasObrigatorias = [
  { tipo: 'TODAS_DEZENAS', descricao: '10', valor: 100 },
  { tipo: 'UMA_ABAIXO', descricao: '9', valor: 50 },
  { tipo: 'MENOS_PONTOS', descricao: 'menos', valor: 30 },
];
const faixaSegunda = { tipo: 'SEGUNDA_RODADA', descricao: '2a', valor: 10 };
const faixasComSegunda = [...faixasObrigatorias, faixaSegunda];

const base = {
  nome: 'Bolão Teste',
  universoMin: 1,
  universoMax: 60,
  dezenasPorCartela: 10,
  dezenasPorConcurso: 6,
  regulamentoTexto: 'regras',
  faixas: faixasComSegunda,
};

describe('bolaoInputSchema', () => {
  it('aceita entrada com as 4 faixas', () => {
    expect(bolaoInputSchema.safeParse(base).success).toBe(true);
  });
  it('aceita entrada com 3 faixas (sem 2ª rodada)', () => {
    expect(bolaoInputSchema.safeParse({ ...base, faixas: faixasObrigatorias }).success).toBe(true);
  });
  it('rejeita menos de 3 faixas', () => {
    expect(bolaoInputSchema.safeParse({ ...base, faixas: faixasObrigatorias.slice(0, 2) }).success).toBe(false);
  });
  it('rejeita se faltar uma faixa obrigatória', () => {
    // 3 faixas, mas com a 2ª rodada no lugar de MENOS_PONTOS
    expect(
      bolaoInputSchema.safeParse({
        ...base,
        faixas: [faixasObrigatorias[0], faixasObrigatorias[1], faixaSegunda],
      }).success,
    ).toBe(false);
  });
  it('rejeita nome vazio', () => {
    expect(bolaoInputSchema.safeParse({ ...base, nome: '  ' }).success).toBe(false);
  });
  it('rejeita universoMax <= universoMin', () => {
    expect(bolaoInputSchema.safeParse({ ...base, universoMin: 60, universoMax: 60 }).success).toBe(false);
  });
  it('rejeita cartela maior que o universo', () => {
    expect(bolaoInputSchema.safeParse({ ...base, dezenasPorCartela: 100 }).success).toBe(false);
  });
});

describe('parseBolaoFormData', () => {
  function fdBase() {
    const fd = new FormData();
    fd.set('nome', 'Bolão X');
    fd.set('universoMin', '1');
    fd.set('universoMax', '60');
    fd.set('dezenasPorCartela', '10');
    fd.set('dezenasPorConcurso', '6');
    fd.set('regulamentoTexto', 'r');
    for (const f of faixasComSegunda) {
      fd.set(`descricao_${f.tipo}`, f.descricao);
      fd.set(`valor_${f.tipo}`, String(f.valor));
    }
    return fd;
  }

  it('inclui a 2ª rodada quando o checkbox veio marcado', () => {
    const fd = fdBase();
    fd.set('incluir2aRodada', 'on');
    const parsed = parseBolaoFormData(fd);
    expect(parsed.nome).toBe('Bolão X');
    expect(parsed.faixas).toHaveLength(4);
    expect(parsed.faixas[3].tipo).toBe('SEGUNDA_RODADA');
    // parseBolaoFormData extrai strings cruas; quem coage para number é o schema.
    expect(parsed.faixas[0]).toEqual({ tipo: 'TODAS_DEZENAS', descricao: '10', valor: '100' });
  });

  it('omite a 2ª rodada quando o checkbox não veio', () => {
    const parsed = parseBolaoFormData(fdBase());
    expect(parsed.faixas).toHaveLength(3);
    expect(parsed.faixas.some((f) => f.tipo === 'SEGUNDA_RODADA')).toBe(false);
  });
});
