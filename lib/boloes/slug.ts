export function gerarSlug(nome: string): string {
  const slug = nome
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '') // remove acentos (Unicode property escape + flag u)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-') // não-alfanumérico -> hífen
    .replace(/^-+|-+$/g, ''); // apara hífens das pontas
  return slug || 'bolao';
}

/** Slugs que colidiriam com rotas reais/estáticas — nunca podem ser gerados para um bolão. */
export const SLUGS_RESERVADOS = new Set([
  'admin', 'login', 'api', '_next', 'favicon.ico', 'robots.txt', 'sitemap.xml',
]);

export function ehSlugReservado(slug: string): boolean {
  return SLUGS_RESERVADOS.has(slug);
}
