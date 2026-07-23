import { z } from 'zod';

export const pontoDeVendaSchema = z.object({
  nome: z.string().trim().min(1, 'Informe o nome do ponto de venda.'),
});

export interface PontoDeVendaFormState {
  erro?: string;
}
