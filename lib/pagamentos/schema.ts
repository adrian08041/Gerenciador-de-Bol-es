import { z } from 'zod';

export const pagamentoInputSchema = z.object({
  valor: z
    .coerce.number()
    .positive('O valor deve ser maior que zero.')
    .max(9_999_999_999.99, 'Valor muito alto.'),
  data: z
    .string()
    .min(1, 'Informe a data.')
    .refine((s) => !Number.isNaN(Date.parse(s)), 'Data inválida.')
    .transform((s) => new Date(s)),
  obs: z.string().trim().optional(),
});

export type PagamentoInput = z.infer<typeof pagamentoInputSchema>;

export function achatarErrosPagamento(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const chave = String(issue.path[0] ?? 'form');
    if (!out[chave]) out[chave] = issue.message;
  }
  return out;
}
