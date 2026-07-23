'use server';

import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { verificarSenha } from './password';
import { criarSessao, encerrarSessao } from './sessao';

export interface LoginState {
  erro?: string;
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const senha = String(formData.get('senha') ?? '');

  const organizador = await prisma.organizador.findUnique({ where: { email } });
  if (!organizador || !(await verificarSenha(senha, organizador.senhaHash))) {
    return { erro: 'E-mail ou senha inválidos.' };
  }

  await criarSessao({ sub: organizador.id, nome: organizador.nome });
  redirect('/admin/visao-geral');
}

export async function logout(): Promise<void> {
  await encerrarSessao();
  redirect('/login');
}
