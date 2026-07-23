const brlFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** Formata um número como Real brasileiro (ex.: 26000 → "R$ 26.000,00"). */
export function formatBRL(n: number): string {
  return brlFormatter.format(n);
}

/** Iniciais para avatar (ex.: "João Silva" → "JS"), no máximo 2 letras. */
export function iniciais(nome: string): string {
  return nome.trim().split(/\s+/).map((p) => p[0] ?? '').join('').slice(0, 2).toUpperCase();
}
