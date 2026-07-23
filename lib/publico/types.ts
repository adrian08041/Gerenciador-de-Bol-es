import type { TipoFaixa } from '@/lib/bolao';

export interface CartelaPublica {
  posicao: number;
  numero: number;
  nome: string;
  dezenas: number[];
  acertos: number;
  /**
   * Posição BRUTA na classificação, não elegibilidade a prêmio: true quando esta
   * cartela tem o maior nº de acertos (maxAcertos). A apuração de prêmios usa o
   * max/min entre as cartelas EM DIA, que pode diferir. Ambos os flags são false
   * quando não há diferenciação (maxAcertos === minAcertos, ex.: bolão sem sorteios).
   */
  isLiderMais: boolean;
  /** Idem, para o menor nº de acertos (base da faixa "menos pontos"). Ver isLiderMais. */
  isLiderMenos: boolean;
}

export interface FaixaPublica {
  tipo: TipoFaixa;
  descricao: string;
  valor: number;
}

export interface GanhadorPublico {
  numero: number;
  nome: string;
  acertos: number;
}

export interface FaixaApuradaPublica {
  rotulo: string;
  valorTotal: number;
  valorPorGanhador: number;
  ganhadores: GanhadorPublico[];
  observacao?: string;
}

export interface ApuracaoPublica {
  algumEmDia: boolean;
  faixas: FaixaApuradaPublica[];
}

export interface DadosPublicos {
  bolao: {
    nome: string;
    status: 'ATIVO' | 'ENCERRADO';
    universoMin: number;
    universoMax: number;
    dezenasPorCartela: number;
    dezenasSorteadas: number[];
    regulamentoTexto: string;
  };
  ultimoConcurso: { numero: number; data: Date; dezenas: number[] } | null;
  totalConcursos: number;
  stats: {
    maxAcertos: number;
    minAcertos: number;
    qtdNoTopo: number;
    qtdUmAbaixoDoTopo: number;
  };
  classificacao: CartelaPublica[];
  faixas: FaixaPublica[];
  apuracao: ApuracaoPublica | null;
}
