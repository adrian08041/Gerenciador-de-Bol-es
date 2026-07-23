import { cookies } from 'next/headers';
import { criarToken, verificarToken, type SessaoPayload } from './session';

const COOKIE = 'sessao';

export async function criarSessao(payload: SessaoPayload): Promise<void> {
  const token = await criarToken(payload);
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function encerrarSessao(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function obterSessao(): Promise<SessaoPayload | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  return verificarToken(token);
}
