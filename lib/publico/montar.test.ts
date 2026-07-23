import { describe, it, expect } from 'vitest';
import { montarDadosPublicos, type BolaoPublicoInput } from './montar';
import type { Cartela } from '@/lib/bolao';

const base: BolaoPublicoInput = {
  nome: 'Bolão Teste',
  status: 'ATIVO',
  universoMin: 1,
  universoMax: 60,
  dezenasPorCartela: 3,
  dezenasPorConcurso: 6,
  dezenasSorteadas: [1, 2, 3],
  regulamentoTexto: 'Regras...',
  faixas: [
    { tipo: 'TODAS_DEZENAS', descricao: 'Todas', valor: 300 },
    { tipo: 'MENOS_PONTOS', descricao: 'Menos', valor: 100 },
  ],
};

const cartelas: Cartela[] = [
  { id: '1', numero: 1, nome: 'Ana', dezenas: [1, 2, 3], emDia: true },   // 3 acertos
  { id: '2', numero: 2, nome: 'Bia', dezenas: [1, 4, 5], emDia: true },   // 1 acerto
  { id: '3', numero: 3, nome: 'Cid', dezenas: [7, 8, 9], emDia: false },  // 0 acertos
];

const concursos = [
  { numero: 10, data: new Date('2025-07-16'), dezenas: [1, 2] },
  { numero: 11, data: new Date('2025-07-20'), dezenas: [3] },
];

describe('montarDadosPublicos', () => {
  it('retorna null para bolão em RASCUNHO', () => {
    expect(montarDadosPublicos({ ...base, status: 'RASCUNHO' }, cartelas, concursos)).toBeNull();
  });

  it('ordena a classificação por acertos (desc) e marca líderes', () => {
    const d = montarDadosPublicos(base, cartelas, concursos)!;
    expect(d.classificacao.map((c) => c.nome)).toEqual(['Ana', 'Bia', 'Cid']);
    expect(d.classificacao[0]).toMatchObject({ posicao: 1, acertos: 3, isLiderMais: true });
    expect(d.classificacao[2]).toMatchObject({ isLiderMenos: true });
  });

  it('calcula stats e o último concurso', () => {
    const d = montarDadosPublicos(base, cartelas, concursos)!;
    expect(d.stats.maxAcertos).toBe(3);
    expect(d.stats.minAcertos).toBe(0);
    expect(d.stats.qtdNoTopo).toBe(1);
    expect(d.totalConcursos).toBe(2);
    expect(d.ultimoConcurso?.numero).toBe(11);
  });

  it('não apura prêmios enquanto ATIVO', () => {
    const d = montarDadosPublicos(base, cartelas, concursos)!;
    expect(d.apuracao).toBeNull();
  });

  it('apura prêmios quando ENCERRADO, com algumEmDia', () => {
    const d = montarDadosPublicos({ ...base, status: 'ENCERRADO' }, cartelas, concursos)!;
    expect(d.apuracao).not.toBeNull();
    expect(d.apuracao!.algumEmDia).toBe(true);
    const todas = d.apuracao!.faixas.find((f) => f.rotulo === 'Todas');
    expect(todas?.ganhadores.map((g) => g.nome)).toEqual(['Ana']);
  });

  it('encerrado sem ninguém em dia → algumEmDia false e faixas sem ganhadores', () => {
    const semPagar = cartelas.map((c) => ({ ...c, emDia: false }));
    const d = montarDadosPublicos({ ...base, status: 'ENCERRADO' }, semPagar, concursos)!;
    expect(d.apuracao!.algumEmDia).toBe(false);
    expect(d.apuracao!.faixas.every((f) => f.ganhadores.length === 0)).toBe(true);
  });

  it('bolão sem sorteios (todos empatados em 0) → ninguém é marcado como líder', () => {
    const d = montarDadosPublicos({ ...base, dezenasSorteadas: [] }, cartelas, [])!;
    expect(d.stats.maxAcertos).toBe(0);
    expect(d.stats.minAcertos).toBe(0);
    expect(d.classificacao.every((c) => c.acertos === 0)).toBe(true);
    // Sem diferenciação (max === min), não há líder a destacar em nenhuma ponta.
    expect(d.classificacao.some((c) => c.isLiderMais || c.isLiderMenos)).toBe(false);
    expect(d.ultimoConcurso).toBeNull();
  });

  it('todos com o mesmo nº de acertos (> 0) → ninguém é marcado como líder', () => {
    const empatadas: Cartela[] = [
      { id: '1', numero: 1, nome: 'Ana', dezenas: [1, 2, 3], emDia: true }, // 3 acertos
      { id: '2', numero: 2, nome: 'Bia', dezenas: [1, 2, 3], emDia: true }, // 3 acertos
    ];
    const d = montarDadosPublicos(base, empatadas, concursos)!;
    expect(d.stats.maxAcertos).toBe(3);
    expect(d.stats.minAcertos).toBe(3);
    expect(d.classificacao.some((c) => c.isLiderMais || c.isLiderMenos)).toBe(false);
  });

  it('bolão sem cartelas → classificação vazia e stats zeradas', () => {
    const d = montarDadosPublicos(base, [], concursos)!;
    expect(d.classificacao).toEqual([]);
    expect(d.stats).toMatchObject({ maxAcertos: 0, minAcertos: 0, qtdNoTopo: 0, qtdUmAbaixoDoTopo: 0 });
  });

  it('NÃO vaza dados internos no payload', () => {
    const d = montarDadosPublicos({ ...base, status: 'ENCERRADO' }, cartelas, concursos)!;
    const json = JSON.stringify(d);
    // Chave literal "emDia" (flag interna por cartela) não pode aparecer — mas o agregado
    // público "algumEmDia" (ApuracaoPublica) contém a substring "emDia" e é esperado.
    expect(json).not.toMatch(/"emDia"\s*:/);
    for (const proibido of ['pagamento', 'pontoDeVenda', 'organizador', 'totalArrecadado', 'senha']) {
      expect(json.toLowerCase()).not.toContain(proibido.toLowerCase());
    }
  });
});
