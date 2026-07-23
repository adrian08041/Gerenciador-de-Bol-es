import { prisma } from '@/lib/db';

export function listarPontosDeVenda(organizadorId: string) {
  return prisma.pontoDeVenda.findMany({ where: { organizadorId }, orderBy: { nome: 'asc' } });
}
