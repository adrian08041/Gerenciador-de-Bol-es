'use server';

import { revalidatePath } from 'next/cache';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { acessoAoBolao } from '@/lib/boloes/acesso';
import { concursoInputSchema, achatarErrosConcurso, type ConfigConcurso } from './schema';
import { recalcularBolao } from './recalculo';

export interface ConcursoInputData {
  bolaoId: string;
  numero: number;
  data: string;
  dezenas: number[];
}

export interface ConcursoResult {
  ok: boolean;
  erros?: Record<string, string>;
  mensagem?: string;
}

function configDe(bolao: { universoMin: number; universoMax: number; dezenasPorConcurso: number }): ConfigConcurso {
  return {
    universoMin: bolao.universoMin,
    universoMax: bolao.universoMax,
    dezenasPorConcurso: bolao.dezenasPorConcurso,
  };
}

function revalidar(bolaoId: string) {
  revalidatePath(`/admin/boloes/${bolaoId}/concursos`);
  revalidatePath(`/admin/boloes/${bolaoId}/fechamento`);
}

export async function criarConcurso(input: ConcursoInputData): Promise<ConcursoResult> {
  const acesso = await acessoAoBolao(input.bolaoId);
  if (!acesso) return { ok: false, mensagem: 'Bolão não encontrado.' };

  const parsed = concursoInputSchema(configDe(acesso.bolao)).safeParse({
    numero: input.numero,
    data: input.data,
    dezenas: input.dezenas,
  });
  if (!parsed.success) return { ok: false, erros: achatarErrosConcurso(parsed.error) };
  const d = parsed.data;

  try {
    await prisma.concurso.create({
      data: { bolaoId: input.bolaoId, numero: d.numero, data: d.data, dezenasSorteadas: d.dezenas },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return { ok: false, erros: { numero: 'Já existe um concurso com esse número.' } };
    }
    throw e;
  }

  await recalcularBolao(input.bolaoId);
  revalidar(input.bolaoId);
  return { ok: true };
}

export async function atualizarConcurso(id: string, input: ConcursoInputData): Promise<ConcursoResult> {
  const acesso = await acessoAoBolao(input.bolaoId);
  if (!acesso) return { ok: false, mensagem: 'Bolão não encontrado.' };
  const existente = await prisma.concurso.findFirst({ where: { id, bolaoId: input.bolaoId } });
  if (!existente) return { ok: false, mensagem: 'Concurso não encontrado.' };

  const parsed = concursoInputSchema(configDe(acesso.bolao)).safeParse({
    numero: input.numero,
    data: input.data,
    dezenas: input.dezenas,
  });
  if (!parsed.success) return { ok: false, erros: achatarErrosConcurso(parsed.error) };
  const d = parsed.data;

  try {
    await prisma.concurso.update({
      where: { id },
      data: { numero: d.numero, data: d.data, dezenasSorteadas: d.dezenas },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return { ok: false, erros: { numero: 'Já existe um concurso com esse número.' } };
    }
    throw e;
  }

  await recalcularBolao(input.bolaoId);
  revalidar(input.bolaoId);
  return { ok: true };
}

export async function excluirConcurso(id: string, bolaoId: string): Promise<void> {
  const acesso = await acessoAoBolao(bolaoId);
  if (!acesso) return;
  await prisma.concurso.deleteMany({ where: { id, bolaoId } });
  await recalcularBolao(bolaoId);
  revalidar(bolaoId);
}
