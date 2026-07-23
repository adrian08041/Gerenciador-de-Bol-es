import { createElement as h } from 'react';
import { notFound } from 'next/navigation';
import { renderToBuffer } from '@react-pdf/renderer';
import { acessoAoBolao } from '@/lib/boloes/acesso';
import { dadosPdf } from '@/lib/pdf/dados';
import PrincipalPdf from '@/lib/pdf/PrincipalPdf';
import LideresPdf from '@/lib/pdf/LideresPdf';

export const runtime = 'nodejs';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string; tipo: string }> },
) {
  const { id, tipo } = await params;
  const acesso = await acessoAoBolao(id);
  if (!acesso) notFound();

  const dados = await dadosPdf(id);
  if (!dados) notFound();

  // Nome de arquivo seguro (o nome do bolão pode ter acentos/maiúsculas/aspas).
  const nomeArq = dados.nome.normalize('NFD').replace(/[^\w.-]+/g, '_') || 'bolao';
  let elemento: React.ReactElement;
  let arquivo: string;
  if (tipo === 'mais') {
    elemento = h(LideresPdf, {
      nomeBolao: dados.nome,
      titulo: `${dados.lideresMaisPontos.length} participante(s) liderando com ${dados.maxAcertos} pontos`,
      lideres: dados.lideresMaisPontos,
      dezenasSorteadas: dados.dezenasSorteadas,
      max: dados.maxAcertos,
      min: dados.minAcertos,
      cor: '#F59E0B',
    });
    arquivo = 'lideres-mais-pontos.pdf';
  } else if (tipo === 'menos') {
    elemento = h(LideresPdf, {
      nomeBolao: dados.nome,
      titulo: `${dados.lideresMenosPontos.length} participante(s) com ${dados.minAcertos} ponto(s)`,
      lideres: dados.lideresMenosPontos,
      dezenasSorteadas: dados.dezenasSorteadas,
      max: dados.maxAcertos,
      min: dados.minAcertos,
      cor: '#8B5CF6',
    });
    arquivo = 'lideres-menos-pontos.pdf';
  } else if (tipo === 'principal') {
    elemento = h(PrincipalPdf, { dados });
    arquivo = `${nomeArq}.pdf`;
  } else {
    notFound();
  }

  // `as any`: renderToBuffer exige ReactElement<DocumentProps>; o ReactElement genérico do React 19
  // não satisfaz esse tipo (validado na Task 1). É só um cast de tipo, sem efeito em runtime.
  const buffer = await renderToBuffer(elemento as any);
  return new Response(new Uint8Array(buffer), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${arquivo}"`,
    },
  });
}
