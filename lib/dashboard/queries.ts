import { prisma } from '@/lib/db';

export interface DashTop {
  numero: number; nome: string; ponto: string | null; acertos: number; total: number; bolao: string;
}
export interface DashConcurso {
  numero: number; data: string; dezenas: number[]; bolao: string;
}
export interface DadosDashboard {
  totalCartelas: number;
  totalBoloes: number;
  arrecadado: number;
  pagos: number;
  devendo: number;
  maior: { acertos: number; total: number; nome: string } | null;
  top5: DashTop[];
  ultimosConcursos: DashConcurso[];
}

/** Visão geral agregada de todos os bolões do organizador. */
export async function dadosDashboard(organizadorId: string): Promise<DadosDashboard> {
  const [boloes, agg] = await Promise.all([
    prisma.bolao.findMany({
      where: { organizadorId },
      select: {
        nome: true,
        dezenasPorCartela: true,
        cartelas: {
          where: { ativa: true },
          select: {
            numero: true,
            nome: true,
            acertos: true,
            pontoDeVenda: { select: { nome: true } },
            _count: { select: { pagamentos: true } },
          },
        },
        concursos: {
          orderBy: { data: 'desc' },
          select: { numero: true, data: true, dezenasSorteadas: true },
        },
      },
    }),
    prisma.pagamento.aggregate({
      where: { cartela: { bolao: { organizadorId } } },
      _sum: { valor: true },
    }),
  ]);

  const cartelasFlat = boloes.flatMap((b) =>
    b.cartelas.map((c) => ({
      numero: c.numero,
      nome: c.nome,
      ponto: c.pontoDeVenda?.nome ?? null,
      acertos: c.acertos,
      total: b.dezenasPorCartela,
      bolao: b.nome,
      emDia: c._count.pagamentos > 0,
    })),
  );

  const totalCartelas = cartelasFlat.length;
  const pagos = cartelasFlat.filter((c) => c.emDia).length;
  const devendo = totalCartelas - pagos;
  const arrecadado = Number(agg._sum.valor ?? 0);

  const ordenadas = [...cartelasFlat].sort((a, b) => b.acertos - a.acertos || a.numero - b.numero);
  const top5 = ordenadas.slice(0, 5).map((c) => ({
    numero: c.numero, nome: c.nome, ponto: c.ponto, acertos: c.acertos, total: c.total, bolao: c.bolao,
  }));
  const maior = ordenadas[0]
    ? { acertos: ordenadas[0].acertos, total: ordenadas[0].total, nome: ordenadas[0].nome }
    : null;

  const concursosFlat = boloes.flatMap((b) =>
    b.concursos
      .filter((c) => c.dezenasSorteadas.length > 0)
      .map((c) => ({ numero: c.numero, data: c.data, dezenas: c.dezenasSorteadas, bolao: b.nome })),
  );
  concursosFlat.sort((a, b) => b.data.getTime() - a.data.getTime());
  const ultimosConcursos = concursosFlat.slice(0, 4).map((c) => ({
    numero: c.numero,
    data: c.data.toISOString().slice(0, 10).split('-').reverse().join('/'),
    dezenas: c.dezenas,
    bolao: c.bolao,
  }));

  return { totalCartelas, totalBoloes: boloes.length, arrecadado, pagos, devendo, maior, top5, ultimosConcursos };
}
