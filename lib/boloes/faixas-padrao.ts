import type { TipoFaixa } from '@prisma/client';

export interface FaixaPadrao {
  tipo: TipoFaixa;
  descricao: string;
  valor: number;
}

// As 3 faixas obrigatórias (exemplo Mega). Editáveis no formulário.
export const FAIXAS_OBRIGATORIAS: FaixaPadrao[] = [
  { tipo: 'TODAS_DEZENAS', descricao: '10 dezenas', valor: 26000 },
  { tipo: 'UMA_ABAIXO', descricao: '9 dezenas', valor: 3300 },
  { tipo: 'MENOS_PONTOS', descricao: 'Menos pontos', valor: 2300 },
];

// Faixa opcional (toggle por bolão): valores sugeridos ao marcar "incluir 2ª rodada".
export const FAIXA_SEGUNDA_RODADA_PADRAO: FaixaPadrao = {
  tipo: 'SEGUNDA_RODADA',
  descricao: '2ª rodada',
  valor: 1136,
};
