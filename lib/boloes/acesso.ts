import { obterSessao } from '@/lib/auth/sessao';
import { prisma } from '@/lib/db';

/**
 * Guard de ownership de um bolão: verifica que ele pertence ao organizador logado.
 * Centraliza o padrão repetido nas páginas do bolão (sessão + findFirst escopado).
 * Retorna `{ organizadorId, bolao }` ou `null` (sem sessão, ou bolão de outro dono).
 */
export async function acessoAoBolao(id: string) {
  const sessao = await obterSessao();
  if (!sessao) return null;
  const bolao = await prisma.bolao.findFirst({ where: { id, organizadorId: sessao.sub } });
  if (!bolao) return null;
  return { organizadorId: sessao.sub, bolao };
}
