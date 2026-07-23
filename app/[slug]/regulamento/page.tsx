import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { dadosPublicos } from '@/lib/publico/queries';
import PublicRegulamento from '../PublicRegulamento';

export const dynamic = 'force-dynamic';

// Com o template do layout ([slug]/layout.tsx) vira "Regulamento · <nome do bolão>".
export const metadata: Metadata = { title: 'Regulamento' };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const dados = await dadosPublicos(slug);
  if (!dados) notFound();
  return <PublicRegulamento dados={dados} />;
}
