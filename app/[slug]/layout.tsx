import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { dadosPublicos } from '@/lib/publico/queries';
import { metadataPublico } from '@/lib/publico/metadata';
import PublicShell from './PublicShell';

// Título da aba + preview do link no WhatsApp (OG). Compartilha a consulta com o
// layout via React.cache — não custa query extra.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return metadataPublico(await dadosPublicos(slug));
}

export default async function PublicLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const dados = await dadosPublicos(slug);
  if (!dados) notFound();

  return (
    <PublicShell slug={slug} nomeBolao={dados.bolao.nome}>
      {children}
    </PublicShell>
  );
}
