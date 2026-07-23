import { prisma } from '@/lib/db';

// Precondição: o chamador já verificou que `bolaoId` pertence ao organizador logado
// (via `acessoAoBolao`). Escopada por bolão.
export async function listarCartelasComPagamentos(bolaoId: string) {
  const cartelas = await prisma.cartela.findMany({
    where: { bolaoId, ativa: true },
    orderBy: { numero: 'asc' },
    include: {
      pontoDeVenda: { select: { nome: true } },
      pagamentos: {
        orderBy: { data: 'asc' },
        select: { id: true, valor: true, data: true, obs: true },
      },
    },
  });

  return cartelas.map((c) => ({
    id: c.id,
    numero: c.numero,
    nome: c.nome,
    ponto: c.pontoDeVenda?.nome ?? null,
    totalPago: c.pagamentos.reduce((s, p) => s + Number(p.valor), 0),
    emDia: c.pagamentos.length > 0,
    pagamentos: c.pagamentos.map((p) => ({
      id: p.id,
      valor: Number(p.valor),
      data: p.data.toISOString().slice(0, 10),
      obs: p.obs,
    })),
  }));
}
