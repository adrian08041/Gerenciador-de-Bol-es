import type { Metadata } from 'next';
import type { DadosPublicos } from './types';

function contar(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

/**
 * Metadata da área pública (título da aba + preview de link no WhatsApp/OG).
 * Consome apenas o payload público (whitelist) — nada financeiro/sensível.
 * Retorna vazio para slug inexistente: o notFound() do layout cuida do resto.
 */
export function metadataPublico(dados: DadosPublicos | null): Metadata {
  if (!dados) return {};
  const { nome, status } = dados.bolao;
  const contagens = `${contar(dados.classificacao.length, 'cartela', 'cartelas')} · ${contar(dados.totalConcursos, 'concurso', 'concursos')}`;
  const description =
    status === 'ENCERRADO'
      ? `Resultado final do bolão · ${contagens}.`
      : `Acompanhe a classificação ao vivo · ${contagens}.`;
  return {
    title: { default: nome, template: `%s · ${nome}` },
    description,
    openGraph: { title: nome, description, type: 'website', locale: 'pt_BR' },
  };
}
