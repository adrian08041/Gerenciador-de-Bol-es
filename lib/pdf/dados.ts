import { prisma } from '@/lib/db';
import { classificar } from '@/lib/bolao/classificacao';
import type { CartelaPdf, DadosPdf } from './tipos';

const br = (d: Date) => d.toLocaleDateString('pt-BR', { timeZone: 'UTC' });

// Precondição: o chamador já verificou que `bolaoId` pertence ao organizador logado.
export async function dadosPdf(bolaoId: string): Promise<DadosPdf | null> {
  const bolao = await prisma.bolao.findUnique({
    where: { id: bolaoId },
    select: {
      nome: true,
      regulamentoTexto: true,
      dataInicio: true,
      universoMin: true,
      universoMax: true,
      dezenasPorCartela: true,
      dezenasSorteadas: true,
    },
  });
  if (!bolao) return null;

  const [concursosDb, cartelasDb] = await Promise.all([
    prisma.concurso.findMany({
      where: { bolaoId },
      orderBy: { numero: 'asc' },
      select: { numero: true, data: true, dezenasSorteadas: true },
    }),
    prisma.cartela.findMany({
      where: { bolaoId, ativa: true },
      orderBy: { numero: 'asc' },
      select: { numero: true, nome: true, dezenas: true },
    }),
  ]);

  const sorteadas = new Set(bolao.dezenasSorteadas);
  const cls = classificar(
    cartelasDb.map((c) => ({ id: String(c.numero), numero: c.numero, nome: c.nome, dezenas: c.dezenas, emDia: true })),
    sorteadas,
  );

  const toPdf = (c: { numero: number; nome: string; dezenas: number[]; acertos: number }): CartelaPdf => ({
    numero: c.numero,
    nome: c.nome,
    dezenas: c.dezenas,
    acertos: c.acertos,
  });
  const porNumero = (a: CartelaPdf, b: CartelaPdf) => a.numero - b.numero;

  const concursos = concursosDb.map((c) => ({ numero: c.numero, data: br(c.data), dezenas: c.dezenasSorteadas }));

  return {
    nome: bolao.nome,
    regulamentoTexto: bolao.regulamentoTexto,
    dataInicio: bolao.dataInicio ? br(bolao.dataInicio) : null,
    universoMin: bolao.universoMin,
    universoMax: bolao.universoMax,
    dezenasPorCartela: bolao.dezenasPorCartela,
    concursos,
    dezenasSorteadas: Array.from(sorteadas).sort((a, b) => a - b),
    cartelas: cls.cartelas.map(toPdf).sort(porNumero),
    maxAcertos: cls.maxAcertos,
    minAcertos: cls.minAcertos,
    qtdMax: cls.contagemPorAcertos.get(bolao.dezenasPorCartela) ?? 0,
    qtdUmaAbaixo: cls.contagemPorAcertos.get(bolao.dezenasPorCartela - 1) ?? 0,
    lideresMaisPontos: cls.lideresMaisPontos.map(toPdf).sort(porNumero),
    lideresMenosPontos: cls.lideresMenosPontos.map(toPdf).sort(porNumero),
    ultimoConcurso: concursos.length ? concursos[concursos.length - 1] : null,
  };
}
