import { z } from 'zod';

export interface ConfigConcurso {
  universoMin: number;
  universoMax: number;
  dezenasPorConcurso: number;
}

/** Factory: as regras do concurso dependem da config numérica do bolão. */
export function concursoInputSchema(config: ConfigConcurso) {
  const { universoMin, universoMax, dezenasPorConcurso } = config;
  return z.object({
    numero: z.coerce.number().int().min(1, 'Informe o número do concurso.'),
    data: z
      .string()
      .min(1, 'Informe a data do concurso.')
      .refine((s) => !Number.isNaN(Date.parse(s)), 'Data inválida.')
      .transform((s) => new Date(s)),
    dezenas: z
      .array(z.number().int())
      .refine((ds) => ds.length === dezenasPorConcurso, {
        message: `Selecione exatamente ${dezenasPorConcurso} dezenas.`,
      })
      .refine((ds) => ds.every((d) => d >= universoMin && d <= universoMax), {
        message: `As dezenas devem estar entre ${universoMin} e ${universoMax}.`,
      })
      .refine((ds) => new Set(ds).size === ds.length, {
        message: 'Não repita dezenas.',
      }),
  });
}

export type ConcursoInput = z.infer<ReturnType<typeof concursoInputSchema>>;

/** Reduz um ZodError a um mapa campo -> primeira mensagem. */
export function achatarErrosConcurso(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const chave = String(issue.path[0] ?? 'form');
    if (!out[chave]) out[chave] = issue.message;
  }
  return out;
}
