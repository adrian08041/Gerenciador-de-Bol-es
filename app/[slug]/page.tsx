import { notFound } from 'next/navigation';
import { dadosPublicos } from '@/lib/publico/queries';
import PublicClassificacao from './PublicClassificacao';

export const dynamic = 'force-dynamic';

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const dados = await dadosPublicos(slug);
  if (!dados) notFound();
  return <PublicClassificacao dados={dados} />;
}
