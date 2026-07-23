'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { obterSessao } from '@/lib/auth/sessao';
import { calcularAcertos } from '@/lib/bolao/acertos';
import { cartelaInputSchema, achatarErrosCartela, type ConfigCartela } from './schema';
import { proximoNumero } from './queries';

export interface CartelaInputData {
  bolaoId: string;
  nome: string;
  pontoDeVendaId: string | null;
  dezenas: number[];
}

export interface CartelaResult {
  ok: boolean;
  numero?: number;
  erros?: Record<string, string>;
  mensagem?: string;
}

async function bolaoDoOrganizador(bolaoId: string, organizadorId: string) {
  return prisma.bolao.findFirst({ where: { id: bolaoId, organizadorId } });
}

export async function criarCartela(input: CartelaInputData): Promise<CartelaResult> {
  const sessao = await obterSessao();
  if (!sessao) redirect('/login');

  const bolao = await bolaoDoOrganizador(input.bolaoId, sessao.sub);
  if (!bolao) return { ok: false, mensagem: 'Bolão não encontrado.' };

  const config: ConfigCartela = {
    universoMin: bolao.universoMin,
    universoMax: bolao.universoMax,
    dezenasPorCartela: bolao.dezenasPorCartela,
  };
  const parsed = cartelaInputSchema(config).safeParse({
    nome: input.nome,
    pontoDeVendaId: input.pontoDeVendaId,
    dezenas: input.dezenas,
  });
  if (!parsed.success) return { ok: false, erros: achatarErrosCartela(parsed.error) };
  const d = parsed.data;

  // Garante que o ponto de venda escolhido pertence ao organizador da sessão.
  if (d.pontoDeVendaId) {
    const pdv = await prisma.pontoDeVenda.findFirst({
      where: { id: d.pontoDeVendaId, organizadorId: sessao.sub },
    });
    if (!pdv) return { ok: false, mensagem: 'Ponto de venda inválido.' };
  }

  const acertos = calcularAcertos(d.dezenas, new Set(bolao.dezenasSorteadas));

  // Número automático no servidor, com retry se o índice único colidir (corrida entre abas).
  for (let tentativa = 0; tentativa < 5; tentativa += 1) {
    const numero = await proximoNumero(input.bolaoId);
    try {
      await prisma.cartela.create({
        data: {
          bolaoId: input.bolaoId,
          numero,
          nome: d.nome,
          pontoDeVendaId: d.pontoDeVendaId,
          dezenas: d.dezenas,
          acertos,
        },
      });
      revalidatePath(`/admin/boloes/${input.bolaoId}/cartelas`);
      return { ok: true, numero };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') continue;
      throw e;
    }
  }
  return { ok: false, mensagem: 'Não foi possível gerar o número da cartela. Tente de novo.' };
}

export async function atualizarCartela(
  id: string,
  input: CartelaInputData,
): Promise<CartelaResult> {
  const sessao = await obterSessao();
  if (!sessao) redirect('/login');

  const bolao = await bolaoDoOrganizador(input.bolaoId, sessao.sub);
  if (!bolao) return { ok: false, mensagem: 'Bolão não encontrado.' };
  const existente = await prisma.cartela.findFirst({
    where: { id, bolaoId: input.bolaoId, ativa: true },
  });
  if (!existente) return { ok: false, mensagem: 'Cartela não encontrada.' };

  const config: ConfigCartela = {
    universoMin: bolao.universoMin,
    universoMax: bolao.universoMax,
    dezenasPorCartela: bolao.dezenasPorCartela,
  };
  const parsed = cartelaInputSchema(config).safeParse({
    nome: input.nome,
    pontoDeVendaId: input.pontoDeVendaId,
    dezenas: input.dezenas,
  });
  if (!parsed.success) return { ok: false, erros: achatarErrosCartela(parsed.error) };
  const d = parsed.data;

  // Garante que o ponto de venda escolhido pertence ao organizador da sessão.
  if (d.pontoDeVendaId) {
    const pdv = await prisma.pontoDeVenda.findFirst({
      where: { id: d.pontoDeVendaId, organizadorId: sessao.sub },
    });
    if (!pdv) return { ok: false, mensagem: 'Ponto de venda inválido.' };
  }

  const acertos = calcularAcertos(d.dezenas, new Set(bolao.dezenasSorteadas));

  await prisma.cartela.update({
    where: { id },
    data: { nome: d.nome, pontoDeVendaId: d.pontoDeVendaId, dezenas: d.dezenas, acertos },
  });
  revalidatePath(`/admin/boloes/${input.bolaoId}/cartelas`);
  return { ok: true, numero: existente.numero };
}

export async function excluirCartela(id: string, bolaoId: string): Promise<void> {
  const sessao = await obterSessao();
  if (!sessao) redirect('/login');
  const bolao = await bolaoDoOrganizador(bolaoId, sessao.sub);
  if (!bolao) return;
  await prisma.cartela.updateMany({ where: { id, bolaoId }, data: { ativa: false } });
  revalidatePath(`/admin/boloes/${bolaoId}/cartelas`);
}
