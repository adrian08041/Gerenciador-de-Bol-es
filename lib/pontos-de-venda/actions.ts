'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { obterSessao } from '@/lib/auth/sessao';
import { pontoDeVendaSchema, type PontoDeVendaFormState } from './schema';

export async function criarPontoDeVenda(
  _prev: PontoDeVendaFormState,
  formData: FormData,
): Promise<PontoDeVendaFormState> {
  const sessao = await obterSessao();
  if (!sessao) redirect('/login');
  const parsed = pontoDeVendaSchema.safeParse({ nome: String(formData.get('nome') ?? '') });
  if (!parsed.success) return { erro: parsed.error.issues[0]?.message };
  await prisma.pontoDeVenda.create({ data: { nome: parsed.data.nome, organizadorId: sessao.sub } });
  revalidatePath('/admin/pontos-de-venda');
  return {};
}

export async function atualizarPontoDeVenda(id: string, formData: FormData): Promise<void> {
  const sessao = await obterSessao();
  if (!sessao) redirect('/login');
  const parsed = pontoDeVendaSchema.safeParse({ nome: String(formData.get('nome') ?? '') });
  if (!parsed.success) return;
  await prisma.pontoDeVenda.updateMany({
    where: { id, organizadorId: sessao.sub },
    data: { nome: parsed.data.nome },
  });
  revalidatePath('/admin/pontos-de-venda');
}

export async function excluirPontoDeVenda(id: string): Promise<void> {
  const sessao = await obterSessao();
  if (!sessao) redirect('/login');
  // hard delete: onDelete SetNull desvincula as cartelas (não as apaga).
  await prisma.pontoDeVenda.deleteMany({ where: { id, organizadorId: sessao.sub } });
  revalidatePath('/admin/pontos-de-venda');
}
