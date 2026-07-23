import { describe, it, expect, beforeAll } from 'vitest';
import { criarToken, verificarToken } from './session';

beforeAll(() => {
  process.env.AUTH_SECRET = 'x'.repeat(48);
});

describe('sessão JWT', () => {
  it('assina e verifica um token válido', async () => {
    const token = await criarToken({ sub: 'org_1', nome: 'Fulano' });
    const payload = await verificarToken(token);
    expect(payload).toEqual({ sub: 'org_1', nome: 'Fulano' });
  });

  it('retorna null para token inválido', async () => {
    expect(await verificarToken('nao-e-um-jwt')).toBeNull();
  });

  it('retorna null para token assinado com outro segredo', async () => {
    const token = await criarToken({ sub: 'org_1', nome: 'Fulano' });
    process.env.AUTH_SECRET = 'y'.repeat(48);
    const payload = await verificarToken(token);
    process.env.AUTH_SECRET = 'x'.repeat(48);
    expect(payload).toBeNull();
  });
});
