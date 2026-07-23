import { SignJWT, jwtVerify } from 'jose';

export interface SessaoPayload {
  sub: string; // id do organizador
  nome: string;
}

function getSecret(): Uint8Array {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) {
    throw new Error('AUTH_SECRET ausente ou muito curto (mín. 32 caracteres).');
  }
  return new TextEncoder().encode(s);
}

export function criarToken(payload: SessaoPayload): Promise<string> {
  return new SignJWT({ nome: payload.nome })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecret());
}

export async function verificarToken(token: string): Promise<SessaoPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (typeof payload.sub !== 'string' || typeof payload.nome !== 'string') return null;
    return { sub: payload.sub, nome: payload.nome };
  } catch {
    return null;
  }
}
