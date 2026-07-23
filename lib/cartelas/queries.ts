import { prisma } from '@/lib/db';

// Precondição: o chamador já verificou que `bolaoId` pertence ao organizador logado
// (via `acessoAoBolao`). Estas queries são escopadas por bolão, não por organizador.

export function listarCartelas(bolaoId: string) {
  return prisma.cartela.findMany({
    where: { bolaoId, ativa: true },
    orderBy: { numero: 'asc' },
    include: {
      pontoDeVenda: { select: { nome: true } },
      _count: { select: { pagamentos: true } },
    },
  });
}

export function obterCartela(id: string, bolaoId: string) {
  return prisma.cartela.findFirst({ where: { id, bolaoId, ativa: true } });
}

/** Próximo número sequencial do bolão. Considera TODAS as cartelas (inclusive inativas)
 *  para nunca reciclar o número de uma excluída. */
export async function proximoNumero(bolaoId: string): Promise<number> {
  const agg = await prisma.cartela.aggregate({ where: { bolaoId }, _max: { numero: true } });
  return (agg._max.numero ?? 0) + 1;
}
