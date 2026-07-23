import { z } from 'zod';

export const TIPOS_FAIXA = [
  'TODAS_DEZENAS',
  'UMA_ABAIXO',
  'MENOS_PONTOS',
  'SEGUNDA_RODADA',
] as const;

// As 3 primeiras são obrigatórias; SEGUNDA_RODADA é opcional (toggle por bolão).
export const TIPOS_OBRIGATORIOS = ['TODAS_DEZENAS', 'UMA_ABAIXO', 'MENOS_PONTOS'] as const;

export const bolaoInputSchema = z
  .object({
    nome: z.string().trim().min(1, 'Informe o nome do bolão.'),
    universoMin: z.coerce.number().int().min(1, 'A dezena mínima deve ser ao menos 1.'),
    universoMax: z.coerce.number().int().min(1, 'A dezena máxima deve ser ao menos 1.'),
    dezenasPorCartela: z.coerce.number().int().min(1, 'A cartela precisa de ao menos 1 dezena.'),
    dezenasPorConcurso: z.coerce.number().int().min(1, 'O concurso sorteia ao menos 1 dezena.'),
    regulamentoTexto: z.string().default(''),
    faixas: z
      .array(
        z.object({
          tipo: z.enum(TIPOS_FAIXA),
          descricao: z.string().trim().min(1, 'Descrição obrigatória.'),
          valor: z.coerce.number().min(0, 'Valor não pode ser negativo.'),
        }),
      )
      .min(3, 'Faltam faixas de prêmio.')
      .max(4, 'Faixas de prêmio demais.')
      .refine((fs) => TIPOS_OBRIGATORIOS.every((t) => fs.some((f) => f.tipo === t)), {
        message: 'Faltam faixas de prêmio obrigatórias.',
      }),
  })
  .refine((d) => d.universoMax > d.universoMin, {
    message: 'O máximo do universo deve ser maior que o mínimo.',
    path: ['universoMax'],
  })
  .refine((d) => d.dezenasPorCartela <= d.universoMax - d.universoMin + 1, {
    message: 'A cartela não pode ter mais dezenas que o universo.',
    path: ['dezenasPorCartela'],
  })
  .refine((d) => d.dezenasPorConcurso <= d.universoMax - d.universoMin + 1, {
    message: 'O sorteio não pode ter mais dezenas que o universo.',
    path: ['dezenasPorConcurso'],
  });

export type BolaoInput = z.infer<typeof bolaoInputSchema>;

export interface BolaoFormState {
  erros?: Record<string, string>;
  mensagem?: string;
}

/**
 * Monta o objeto de entrada a partir do FormData. As 3 faixas obrigatórias sempre;
 * a SEGUNDA_RODADA só entra se o checkbox `incluir2aRodada` veio marcado. A ordem
 * é sempre [obrigatórias..., (2ª rodada)] — casada com TIPOS_FAIXA p/ o mapa de erros.
 */
export function parseBolaoFormData(formData: FormData) {
  const incluir2a = formData.get('incluir2aRodada') === 'on';
  const tipos = incluir2a ? TIPOS_FAIXA : TIPOS_OBRIGATORIOS;
  return {
    nome: String(formData.get('nome') ?? ''),
    universoMin: String(formData.get('universoMin') ?? ''),
    universoMax: String(formData.get('universoMax') ?? ''),
    dezenasPorCartela: String(formData.get('dezenasPorCartela') ?? ''),
    dezenasPorConcurso: String(formData.get('dezenasPorConcurso') ?? ''),
    regulamentoTexto: String(formData.get('regulamentoTexto') ?? ''),
    faixas: tipos.map((tipo) => ({
      tipo,
      descricao: String(formData.get(`descricao_${tipo}`) ?? ''),
      valor: String(formData.get(`valor_${tipo}`) ?? ''),
    })),
  };
}

/** Reduz um ZodError a um mapa campo -> primeira mensagem (faixas viram descricao_TIPO / valor_TIPO). */
export function achatarErros(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const [p0, p1, p2] = issue.path;
    let chave: string;
    if (p0 === 'faixas' && typeof p1 === 'number') {
      chave = `${String(p2)}_${TIPOS_FAIXA[p1]}`;
    } else {
      chave = String(p0);
    }
    if (!out[chave]) out[chave] = issue.message;
  }
  return out;
}
