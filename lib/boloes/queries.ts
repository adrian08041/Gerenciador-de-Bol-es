import { prisma } from '@/lib/db';

export function listarBoloes(organizadorId: string) {
  return prisma.bolao.findMany({
    where: { organizadorId },
    orderBy: { criadoEm: 'desc' },
    include: { _count: { select: { cartelas: { where: { ativa: true } } } } },
  });
}

export function obterBolao(id: string, organizadorId: string) {
  return prisma.bolao.findFirst({
    where: { id, organizadorId },
    include: { faixas: true },
  });
}
