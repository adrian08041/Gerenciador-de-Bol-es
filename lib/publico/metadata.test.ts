import { describe, it, expect } from 'vitest';
import { metadataPublico } from './metadata';
import type { DadosPublicos } from './types';

function cartela(numero: number): DadosPublicos['classificacao'][number] {
  return {
    posicao: numero,
    numero,
    nome: `Participante ${numero}`,
    dezenas: [1, 2, 3],
    acertos: 0,
    isLiderMais: false,
    isLiderMenos: false,
  };
}

function dados(over: {
  nome?: string;
  status?: 'ATIVO' | 'ENCERRADO';
  cartelas?: number;
  concursos?: number;
} = {}): DadosPublicos {
  const qtd = over.cartelas ?? 2;
  return {
    bolao: {
      nome: over.nome ?? 'Bolão do Zé',
      status: over.status ?? 'ATIVO',
      universoMin: 0,
      universoMax: 99,
      dezenasPorCartela: 10,
      dezenasSorteadas: [],
      regulamentoTexto: '',
    },
    ultimoConcurso: null,
    totalConcursos: over.concursos ?? 6,
    stats: { maxAcertos: 0, minAcertos: 0, qtdNoTopo: 0, qtdUmAbaixoDoTopo: 0 },
    classificacao: Array.from({ length: qtd }, (_, i) => cartela(i + 1)),
    faixas: [],
    apuracao: null,
  };
}

describe('metadataPublico', () => {
  it('retorna vazio quando o bolão não existe', () => {
    expect(metadataPublico(null)).toEqual({});
  });

  it('usa o nome do bolão como título, com template para subpáginas', () => {
    const md = metadataPublico(dados({ nome: 'Bolão Sucesso Patos' }));
    const title = md.title as { default: string; template: string };
    expect(title.default).toBe('Bolão Sucesso Patos');
    expect(title.template).toContain('%s');
    expect(title.template).toContain('Bolão Sucesso Patos');
  });

  it('descrição de bolão ativo convida a acompanhar ao vivo, com contagens', () => {
    const md = metadataPublico(dados({ cartelas: 2, concursos: 6 }));
    expect(md.description).toMatch(/ao vivo/i);
    expect(md.description).toContain('2 cartelas');
    expect(md.description).toContain('6 concursos');
  });

  it('descrição de bolão encerrado anuncia o resultado final', () => {
    const md = metadataPublico(dados({ status: 'ENCERRADO' }));
    expect(md.description).toMatch(/resultado final/i);
  });

  it('pluraliza corretamente com uma cartela e um concurso', () => {
    const md = metadataPublico(dados({ cartelas: 1, concursos: 1 }));
    expect(md.description).toContain('1 cartela ');
    expect(md.description).toContain('1 concurso');
    expect(md.description).not.toContain('cartelas');
    expect(md.description).not.toContain('concursos');
  });

  it('openGraph espelha título e descrição, em pt_BR', () => {
    const md = metadataPublico(dados({ nome: 'Bolão do Zé' }));
    const og = md.openGraph as Record<string, unknown>;
    expect(og.title).toBe('Bolão do Zé');
    expect(og.description).toBe(md.description);
    expect(og.locale).toBe('pt_BR');
    expect(og.type).toBe('website');
  });
});
