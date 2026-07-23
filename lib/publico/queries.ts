import { cache } from 'react';
import { prisma } from '@/lib/db';
import { unirDezenasSorteadas } from '@/lib/bolao';
import { montarDadosPublicos } from './montar';
import type { DadosPublicos } from './types';

/**
 * Resolve o bolão pelo slug público e monta o payload só-leitura. Memoizada por
 * request (React.cache) para que layout e page compartilhem uma única consulta.
 * Retorna null quando o slug não existe OU o bolão está em RASCUNHO.
 * "Ao vivo": as dezenas sorteadas são recomputadas dos concursos, não lidas do cache.
 */
export const dadosPublicos = cache(async (slug: string): Promise<DadosPublicos | null> => {
  const bolao = await prisma.bolao.findUnique({
    where: { slugPublico: slug },
    select: {
      nome: true,
      status: true,
      universoMin: true,
      universoMax: true,
      dezenasPorCartela: true,
      dezenasPorConcurso: true,
      regulamentoTexto: true,
      faixas: { select: { tipo: true, descricao: true, valor: true } },
      cartelas: {
        where: { ativa: true },
        select: {
          numero: true,
          nome: true,
          dezenas: true,
          pagamentos: { select: { id: true } }, // só para derivar emDia — não vai ao payload
        },
      },
      concursos: { select: { numero: true, data: true, dezenasSorteadas: true } },
    },
  });
  if (!bolao) return null;

  const concursos = bolao.concursos.map((c) => ({
    numero: c.numero,
    data: c.data,
    dezenas: c.dezenasSorteadas,
  }));
  const dezenasSorteadas = [...unirDezenasSorteadas(concursos)];

  return montarDadosPublicos(
    {
      nome: bolao.nome,
      status: bolao.status,
      universoMin: bolao.universoMin,
      universoMax: bolao.universoMax,
      dezenasPorCartela: bolao.dezenasPorCartela,
      dezenasPorConcurso: bolao.dezenasPorConcurso,
      dezenasSorteadas,
      regulamentoTexto: bolao.regulamentoTexto,
      faixas: bolao.faixas.map((f) => ({
        tipo: f.tipo,
        descricao: f.descricao,
        valor: Number(f.valor),
      })),
    },
    bolao.cartelas.map((c) => ({
      id: String(c.numero), // id real (cuid) não é público; numero basta para o motor
      numero: c.numero,
      nome: c.nome,
      dezenas: c.dezenas,
      emDia: c.pagamentos.length > 0,
    })),
    concursos,
  );
});
