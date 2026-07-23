import { describe, it, expect } from 'vitest';
import { hashSenha, verificarSenha } from './password';

describe('senha', () => {
  it('gera hash e verifica a senha correta', async () => {
    const hash = await hashSenha('segredo123');
    expect(hash).not.toBe('segredo123');
    expect(await verificarSenha('segredo123', hash)).toBe(true);
  });

  it('rejeita a senha errada', async () => {
    const hash = await hashSenha('segredo123');
    expect(await verificarSenha('errada', hash)).toBe(false);
  });
});
