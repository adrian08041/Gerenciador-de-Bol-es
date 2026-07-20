export interface ConfigBolao {
  universoMin: number;
  universoMax: number;
  dezenasPorCartela: number;
  dezenasPorConcurso: number;
}

export const CONFIG_MEGA_SENA: ConfigBolao = {
  universoMin: 1,
  universoMax: 60,
  dezenasPorCartela: 10,
  dezenasPorConcurso: 6,
};

export interface Cartela {
  id: string;
  numero: number;
  nome: string;
  dezenas: number[];
  /** true = pagamento em dia (elegível a prêmio) */
  emDia: boolean;
}

export interface Concurso {
  numero: number;
  dezenas: number[];
}

export type TipoFaixa = 'TODAS_DEZENAS' | 'UMA_ABAIXO' | 'MENOS_PONTOS' | 'SEGUNDA_RODADA';

export interface FaixaPremio {
  tipo: TipoFaixa;
  descricao: string;
  valor: number;
}

export interface CartelaComAcertos extends Cartela {
  acertos: number;
}
