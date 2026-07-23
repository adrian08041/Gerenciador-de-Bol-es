'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { acessoAoBolao } from '@/lib/boloes/acesso';
import { pagamentoInputSchema, achatarErrosPagamento } from './schema';

export interface PagamentoInputData {
  cartelaId: string;
  bolaoId: string;
  valor: number;
  data: string;
  obs?: string;
}

export interface PagamentoResult {
  ok: boolean;
  erros?: Record<string, string>;
  mensagem?: string;
}

function revalidar(bolaoId: string) {
  revalidatePath(`/admin/boloes/${bolaoId}/pagamentos`);
  revalidatePath(`/admin/boloes/${bolaoId}/fechamento`);
}

export async function criarPagamento(input: PagamentoInputData): Promise<PagamentoResult> {
  const acesso = await acessoAoBolao(input.bolaoId);
  if (!acesso) return { ok: false, mensagem: 'Bolão não encontrado.' };

  // A cartela precisa pertencer ao bolão do organizador (escopo pela relação).
  const cartela = await prisma.cartela.findFirst({
    where: { id: input.cartelaId, bolaoId: input.bolaoId, ativa: true },
    select: { id: true },
  });
  if (!cartela) return { ok: false, mensagem: 'Cartela não encontrada.' };

  const parsed = pagamentoInputSchema.safeParse({
    valor: input.valor,
    data: input.data,
    obs: input.obs,
  });
  if (!parsed.success) return { ok: false, erros: achatarErrosPagamento(parsed.error) };
  const d = parsed.data;

  try {
    await prisma.pagamento.create({
      data: { cartelaId: input.cartelaId, valor: d.valor, data: d.data, obs: d.obs || null },
    });
  } catch {
    return { ok: false, mensagem: 'Não foi possível salvar o pagamento.' };
  }

  revalidar(input.bolaoId);
  return { ok: true };
}

export async function excluirPagamento(id: string, bolaoId: string): Promise<void> {
  const acesso = await acessoAoBolao(bolaoId);
  if (!acesso) return;
  // Escopo pela relação: só apaga se o pagamento é de uma cartela deste bolão.
  await prisma.pagamento.deleteMany({ where: { id, cartela: { bolaoId } } });
  revalidar(bolaoId);
}
