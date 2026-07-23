import { prisma } from '@/lib/db';
import { unirDezenasSorteadas, calcularAcertos } from '@/lib/bolao/acertos';

/**
 * Reconstrói os caches do bolão a partir dos concursos:
 * `Bolao.dezenasSorteadas` (união) e `Cartela.acertos` de todas as cartelas ativas.
 * Sempre reconstrutível a partir dos concursos (os caches são só otimização).
 */
export async function recalcularBolao(bolaoId: string): Promise<void> {
  const [concursos, cartelas] = await Promise.all([
    prisma.concurso.findMany({
      where: { bolaoId },
      select: { numero: true, dezenasSorteadas: true },
    }),
    prisma.cartela.findMany({ where: { bolaoId, ativa: true }, select: { id: true, dezenas: true } }),
  ]);

  const sorteadas = unirDezenasSorteadas(
    concursos.map((c) => ({ numero: c.numero, dezenas: c.dezenasSorteadas })),
  );
  const dezenasSorteadas = Array.from(sorteadas).sort((a, b) => a - b);

  // Agrupa as cartelas por valor de acertos → um updateMany por grupo (poucos grupos).
  const porAcertos = new Map<number, string[]>();
  for (const c of cartelas) {
    const n = calcularAcertos(c.dezenas, sorteadas);
    const grupo = porAcertos.get(n) ?? [];
    grupo.push(c.id);
    porAcertos.set(n, grupo);
  }

  await prisma.$transaction([
    prisma.bolao.update({ where: { id: bolaoId }, data: { dezenasSorteadas } }),
    ...Array.from(porAcertos.entries()).map(([acertos, ids]) =>
      prisma.cartela.updateMany({ where: { id: { in: ids } }, data: { acertos } }),
    ),
  ]);
}
