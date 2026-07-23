'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { obterSessao } from '@/lib/auth/sessao';
import { bolaoInputSchema, parseBolaoFormData, achatarErros, type BolaoFormState } from './schema';
import { gerarSlug, ehSlugReservado } from './slug';

async function slugUnico(base: string): Promise<string> {
  const raiz = base || 'bolao';
  let slug = raiz;
  let n = 1;
  while (ehSlugReservado(slug) || (await prisma.bolao.findUnique({ where: { slugPublico: slug } }))) {
    n += 1;
    slug = `${raiz}-${n}`;
  }
  return slug;
}

export async function criarBolao(_prev: BolaoFormState, formData: FormData): Promise<BolaoFormState> {
  const sessao = await obterSessao();
  if (!sessao) redirect('/login');

  const parsed = bolaoInputSchema.safeParse(parseBolaoFormData(formData));
  if (!parsed.success) return { erros: achatarErros(parsed.error) };
  const d = parsed.data;

  await prisma.bolao.create({
    data: {
      nome: d.nome,
      // Nasce ATIVO: o link público funciona assim que o organizador compartilha
      // (não há tela de "ativar" no admin; RASCUNHO daria 404 na área pública).
      status: 'ATIVO',
      slugPublico: await slugUnico(gerarSlug(d.nome)),
      universoMin: d.universoMin,
      universoMax: d.universoMax,
      dezenasPorCartela: d.dezenasPorCartela,
      dezenasPorConcurso: d.dezenasPorConcurso,
      regulamentoTexto: d.regulamentoTexto,
      organizadorId: sessao.sub,
      faixas: {
        create: d.faixas.map((f) => ({ tipo: f.tipo, descricao: f.descricao, valor: f.valor })),
      },
    },
  });

  revalidatePath('/admin');
  redirect('/admin');
}

export async function atualizarBolao(
  id: string,
  _prev: BolaoFormState,
  formData: FormData,
): Promise<BolaoFormState> {
  const sessao = await obterSessao();
  if (!sessao) redirect('/login');

  const existente = await prisma.bolao.findFirst({ where: { id, organizadorId: sessao.sub } });
  if (!existente) return { mensagem: 'Bolão não encontrado.' };

  const parsed = bolaoInputSchema.safeParse(parseBolaoFormData(formData));
  if (!parsed.success) return { erros: achatarErros(parsed.error) };
  const d = parsed.data;
  const tiposPresentes = d.faixas.map((f) => f.tipo);

  await prisma.$transaction([
    prisma.bolao.update({
      where: { id },
      data: {
        nome: d.nome,
        universoMin: d.universoMin,
        universoMax: d.universoMax,
        dezenasPorCartela: d.dezenasPorCartela,
        dezenasPorConcurso: d.dezenasPorConcurso,
        regulamentoTexto: d.regulamentoTexto,
      },
    }),
    // Remove faixas que não vieram no formulário (ex.: 2ª rodada desmarcada).
    prisma.faixaPremio.deleteMany({ where: { bolaoId: id, tipo: { notIn: tiposPresentes } } }),
    ...d.faixas.map((f) =>
      prisma.faixaPremio.upsert({
        where: { bolaoId_tipo: { bolaoId: id, tipo: f.tipo } },
        update: { descricao: f.descricao, valor: f.valor },
        create: { bolaoId: id, tipo: f.tipo, descricao: f.descricao, valor: f.valor },
      }),
    ),
  ]);

  revalidatePath('/admin');
  redirect('/admin');
}

export async function encerrarBolao(id: string): Promise<void> {
  const sessao = await obterSessao();
  if (!sessao) redirect('/login');
  await prisma.bolao.updateMany({
    where: { id, organizadorId: sessao.sub },
    data: { status: 'ENCERRADO' },
  });
  revalidatePath(`/admin/boloes/${id}`);
  revalidatePath('/admin');
}
