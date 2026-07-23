import * as React from 'react';
import { cartelaInputSchema, type ConfigCartela } from '@/lib/cartelas/schema';

export interface ValoresCartela {
  nome: string;
  pontoDeVendaId: string;
  dezenas: number[];
}

const VAZIO: ValoresCartela = { nome: '', pontoDeVendaId: '', dezenas: [] };

/**
 * Estado + validação compartilhados pelos formulários de cartela (criar e editar).
 * `input` já está no formato que as Server Actions esperam; `valido` reflete o schema.
 */
export function useCartelaForm(config: ConfigCartela, iniciais: ValoresCartela = VAZIO) {
  const [nome, setNome] = React.useState(iniciais.nome);
  const [pontoDeVendaId, setPontoDeVendaId] = React.useState(iniciais.pontoDeVendaId);
  const [dezenas, setDezenas] = React.useState<number[]>(iniciais.dezenas);

  const input = { nome, pontoDeVendaId: pontoDeVendaId || null, dezenas };
  const valido = cartelaInputSchema(config).safeParse(input).success;

  /** Limpa nome e dezenas, mantendo o ponto de venda (para o cadastro em série). */
  function limpar() {
    setNome('');
    setDezenas([]);
  }

  return {
    nome,
    setNome,
    pontoDeVendaId,
    setPontoDeVendaId,
    dezenas,
    setDezenas,
    input,
    valido,
    limpar,
  };
}

/** Primeira mensagem de erro de um resultado de action de cartela. */
export function mensagemErro(r: { mensagem?: string; erros?: Record<string, string> }): string {
  return r.mensagem ?? Object.values(r.erros ?? {})[0] ?? 'Erro ao salvar.';
}
