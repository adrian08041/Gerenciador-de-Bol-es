import type { Concurso } from '../types';

// Concursos 3021–3026 do "BOLÃO SUCESSO PATOS" (início 20/06/2026).
export const CONCURSOS_REAIS: Concurso[] = [
  { numero: 3021, dezenas: [16, 19, 22, 24, 46, 58] },
  { numero: 3022, dezenas: [2, 3, 8, 11, 17, 22] },
  { numero: 3023, dezenas: [22, 25, 30, 31, 39, 60] },
  { numero: 3024, dezenas: [13, 39, 42, 44, 47, 49] },
  { numero: 3025, dezenas: [7, 14, 16, 21, 33, 58] },
  { numero: 3026, dezenas: [14, 19, 42, 45, 48, 54] },
];

// Conjunto acumulado esperado: 28 dezenas distintas.
export const DEZENAS_ACUMULADAS_ESPERADAS = [
  2, 3, 7, 8, 11, 13, 14, 16, 17, 19, 21, 22, 24, 25, 30, 31, 33, 39, 42, 44,
  45, 46, 47, 48, 49, 54, 58, 60,
];

// Cartelas reais com acertos conhecidos após os 6 concursos.
export const CARTELA_WILLAN = {
  nome: 'Willan caetano reis',
  dezenas: [13, 21, 27, 33, 39, 42, 46, 49, 52, 58],
  acertosEsperados: 8,
};

export const CARTELA_DISK_BEBIDAS = {
  nome: 'Disk bebidas cruzeiro 4',
  dezenas: [1, 4, 9, 18, 32, 38, 51, 52, 57, 59],
  acertosEsperados: 0,
};

export const CARTELA_ALTAIR = {
  nome: 'Altair gervasio',
  dezenas: [3, 8, 17, 19, 22, 33, 38, 42, 48, 54],
  acertosEsperados: 9,
};
