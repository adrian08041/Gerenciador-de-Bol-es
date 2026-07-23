import { describe, it, expect } from 'vitest';
import { fecharApuracao } from './rateio';
import type { Apuracao } from '@/lib/bolao/premios';
import type { CartelaComAcertos } from '@/lib/bolao/types';

function ganhador(numero: number): CartelaComAcertos {
  return { id: String(numero), numero, nome: `C${numero}`, dezenas: [], emDia: true, acertos: 10 };
}

function apuracaoUmaFaixa(valorTotal: number, valorPorGanhador: number, n: number): Apuracao {
  return {
    faixas: [
      {
        rotulo: 'Faixa',
        valorTotal,
        ganhadores: Array.from({ length: n }, (_, i) => ganhador(i + 1)),
        valorPorGanhador,
      },
    ],
  };
}

describe('fecharApuracao', () => {
  it('divisão exata mantém o valor por ganhador', () => {
    expect(fecharApuracao(apuracaoUmaFaixa(100, 50, 2))[0].valorPorGanhador).toBe(50);
  });
  it('divisão não exata trunca para baixo (2 casas)', () => {
    expect(fecharApuracao(apuracaoUmaFaixa(100, 100 / 3, 3))[0].valorPorGanhador).toBe(33.33);
  });
  it('faixa sem ganhadores: valor por ganhador 0', () => {
    const f = fecharApuracao(apuracaoUmaFaixa(100, 0, 0))[0];
    expect(f.valorPorGanhador).toBe(0);
    expect(f.ganhadores).toHaveLength(0);
  });
  it('valor traiçoeiro (float): nunca paga a mais', () => {
    // 0.29 * 100 = 28.9999… em IEEE-754 → trunca para 0.28 (perde 1 centavo, não paga a mais).
    const f = fecharApuracao(apuracaoUmaFaixa(0.29, 0.29, 1))[0];
    expect(f.valorPorGanhador).toBe(0.28);
    expect(f.valorPorGanhador).toBeLessThanOrEqual(0.29);
  });
  it('preserva rótulo, valorTotal, ganhadores e observação', () => {
    const ap: Apuracao = {
      faixas: [
        { rotulo: 'X', valorTotal: 10, ganhadores: [ganhador(7)], valorPorGanhador: 10, observacao: 'obs' },
      ],
    };
    const f = fecharApuracao(ap)[0];
    expect(f.rotulo).toBe('X');
    expect(f.valorTotal).toBe(10);
    expect(f.observacao).toBe('obs');
    expect(f.ganhadores[0]).toEqual({ numero: 7, nome: 'C7', acertos: 10 });
  });
});
