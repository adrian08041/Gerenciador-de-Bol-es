import { z } from 'zod';

export interface ConfigCartela {
  universoMin: number;
  universoMax: number;
  dezenasPorCartela: number;
}

/** Factory: as regras da cartela dependem da config numérica do bolão. */
export function cartelaInputSchema(config: ConfigCartela) {
  const { universoMin, universoMax, dezenasPorCartela } = config;
  return z.object({
    nome: z.string().trim().min(1, 'Informe o nome da cartela.'),
    pontoDeVendaId: z.string().min(1).nullable(),
    dezenas: z
      .array(z.number().int())
      .refine((ds) => ds.length === dezenasPorCartela, {
        message: `Selecione exatamente ${dezenasPorCartela} dezenas.`,
      })
      .refine((ds) => ds.every((d) => d >= universoMin && d <= universoMax), {
        message: `As dezenas devem estar entre ${universoMin} e ${universoMax}.`,
      })
      .refine((ds) => new Set(ds).size === ds.length, {
        message: 'Não repita dezenas.',
      }),
  });
}

export type CartelaInput = z.infer<ReturnType<typeof cartelaInputSchema>>;

/** Reduz um ZodError a um mapa campo -> primeira mensagem. */
export function achatarErrosCartela(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const chave = String(issue.path[0] ?? 'form');
    if (!out[chave]) out[chave] = issue.message;
  }
  return out;
}
