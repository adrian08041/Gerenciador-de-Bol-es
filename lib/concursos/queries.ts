import { prisma } from '@/lib/db';

// Precondição: o chamador já verificou que `bolaoId` pertence ao organizador logado
// (via `acessoAoBolao`). Escopadas por bolão.

export function listarConcursos(bolaoId: string) {
  return prisma.concurso.findMany({ where: { bolaoId }, orderBy: { numero: 'asc' } });
}

export function obterConcurso(id: string, bolaoId: string) {
  return prisma.concurso.findFirst({ where: { id, bolaoId } });
}
