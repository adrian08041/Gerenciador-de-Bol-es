# PDF + Encerramento — Implementation Plan (Plano 8)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) ou superpowers:executing-plans para implementar tarefa a tarefa. Steps usam checkbox (`- [ ]`).
>
> **⚠️ REGRA DESTE PROJETO: NÃO fazer `git commit` nem `git add`.** Deixe tudo na working tree. Nenhuma tarefa tem passo de commit — não adicione.

**Goal:** Exportar 3 PDFs no formato do cliente (principal + líderes mais/menos pontos) via `@react-pdf/renderer`, e encerrar o bolão (status `ENCERRADO`).

**Architecture:** Dados em `lib/pdf/dados.ts` (reusa o motor `classificar`). Documentos `@react-pdf/renderer` em `lib/pdf/*.tsx`. Rotas de download `app/admin/boloes/[id]/pdf/[tipo]/route.ts` (Node runtime, `renderToBuffer`). Encerramento por Server Action. Botões nas abas Fechamento (downloads) e Configuração (status + encerrar).

**Tech Stack:** Next.js 16, Prisma v6, MUI v9, **`@react-pdf/renderer` (dep nova)**, Vitest. **Sem migração.**

**Spec:** `docs/superpowers/specs/2026-07-21-pdf-encerramento-design.md`.

---

## Contexto para quem executa

- Já existem (Planos 1–7, working tree, branch `feat/fundacao-motor`): motor `lib/bolao/` (`classificar(cartelas, sorteadas): { cartelas, maxAcertos, minAcertos, lideresMaisPontos, lideresMenosPontos, contagemPorAcertos: Map<number,number> }`, `calcularAcertos`); `acessoAoBolao` (`lib/boloes/acesso.ts`); `BolaoTabs` (6 abas); a aba Fechamento e a Configuração (`app/admin/boloes/[id]/page.tsx` = form de config).
- Prisma: `Bolao` tem `status StatusBolao` (enum com `RASCUNHO/ATIVO/ENCERRADO`), `dataInicio`, `regulamentoTexto`, os campos numéricos flat (`universoMin/Max`, `dezenasPorCartela/Concurso`), `dezenasSorteadas`; `Concurso` (numero, data, dezenasSorteadas); `Cartela` (numero, nome, dezenas, ativa).
- **Pré-requisito:** Postgres/Docker no ar.
- **AGENTS.md:** esta é uma versão do Next.js com possíveis diferenças — ao configurar route handlers/runtime, consultar `node_modules/next/dist/docs/`.
- **Fidelidade:** esta entrega captura a estrutura/conteúdo dos exemplos; o refino visual é iterativo (o Adrian gera e manda print). Não é retrabalho não previsto.

## File Structure

- `lib/pdf/tipos.ts` — tipos dos dados do PDF.
- `lib/pdf/dados.ts` — `dadosPdf(bolaoId)`.
- `lib/pdf/estilos.ts` — `StyleSheet` compartilhado.
- `lib/pdf/PrincipalPdf.tsx`, `lib/pdf/LideresPdf.tsx` — documentos `@react-pdf`.
- `app/admin/boloes/[id]/pdf/[tipo]/route.ts` — route handler de download.
- `lib/boloes/actions.ts` — `encerrarBolao(id)` (modificar).
- `app/admin/boloes/[id]/page.tsx` — status + botão encerrar (modificar); `EncerrarBolao.tsx` (client).
- `app/admin/boloes/[id]/fechamento/Fechamento.tsx` — botões de download (modificar).

---

### Task 1: Validar a integração @react-pdf/renderer (⚠️ risco — gate)

**Files:** `package.json` (+ dep), possivelmente `next.config.*`; create `app/admin/boloes/[id]/pdf/[tipo]/route.ts` (versão "hello world").

- [ ] **Step 1: Instalar** — `npm install @react-pdf/renderer`.

- [ ] **Step 2: Route handler "hello world"** — `app/admin/boloes/[id]/pdf/[tipo]/route.ts`. Note que route handlers são `.ts` (sem JSX) — usar `React.createElement`.

```ts
import { createElement as h } from 'react';
import { renderToBuffer, Document, Page, Text, View } from '@react-pdf/renderer';

export const runtime = 'nodejs';

export async function GET() {
  const doc = h(Document, null, h(Page, null, h(View, null, h(Text, null, 'Hello PDF'))));
  const buffer = await renderToBuffer(doc as React.ReactElement);
  return new Response(new Uint8Array(buffer), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename="teste.pdf"',
    },
  });
}
```

- [ ] **Step 3: Rodar e validar** — subir o dev server (background) e acessar `http://localhost:3000/admin/boloes/<algum-id>/pdf/principal` logado (ou via `curl -s -o teste.pdf` com o cookie de sessão). **Expected:** baixa/abre um PDF com "Hello PDF".
  - Se o build/dev quebrar por causa do `@react-pdf/renderer` (erros de bundling/Turbopack), tentar `transpilePackages: ['@react-pdf/renderer']` no `next.config` (ler o config atual primeiro; consultar `node_modules/next/dist/docs/`).
  - **Se mesmo assim não integrar após esses ajustes, PARE e reporte NEEDS_CONTEXT** com o erro exato — não invente outra biblioteca sem alinhamento.

- [ ] **Step 4: Type-check + build** — `npx tsc --noEmit` e `npm run build` (a rota `/admin/boloes/[id]/pdf/[tipo]` aparece). Só prosseguir para a Task 2 se a integração estiver validada.

---

### Task 2: Dados do PDF

**Files:** Create `lib/pdf/tipos.ts`, `lib/pdf/dados.ts`.

- [ ] **Step 1: Criar `lib/pdf/tipos.ts`**

```ts
export interface CartelaPdf {
  numero: number;
  nome: string;
  dezenas: number[];
  acertos: number;
}

export interface ConcursoPdf {
  numero: number;
  data: string; // dd/mm/aaaa
  dezenas: number[];
}

export interface DadosPdf {
  nome: string;
  regulamentoTexto: string;
  dataInicio: string | null; // dd/mm/aaaa
  universoMin: number;
  universoMax: number;
  dezenasPorCartela: number;
  concursos: ConcursoPdf[];
  dezenasSorteadas: number[];
  cartelas: CartelaPdf[]; // todas, ordenadas por numero
  maxAcertos: number;
  minAcertos: number;
  qtdMax: number; // nº com dezenasPorCartela acertos (ex.: "10 pontos")
  qtdUmaAbaixo: number; // nº com dezenasPorCartela-1 (ex.: "9 pontos")
  lideresMaisPontos: CartelaPdf[]; // ordenados por numero
  lideresMenosPontos: CartelaPdf[];
  ultimoConcurso: ConcursoPdf | null;
}
```

- [ ] **Step 2: Criar `lib/pdf/dados.ts`**

```ts
import { prisma } from '@/lib/db';
import { classificar } from '@/lib/bolao/classificacao';
import type { CartelaPdf, DadosPdf } from './tipos';

const br = (d: Date) => d.toLocaleDateString('pt-BR', { timeZone: 'UTC' });

// Precondição: o chamador já verificou que `bolaoId` pertence ao organizador logado.
export async function dadosPdf(bolaoId: string): Promise<DadosPdf | null> {
  const bolao = await prisma.bolao.findUnique({
    where: { id: bolaoId },
    select: {
      nome: true,
      regulamentoTexto: true,
      dataInicio: true,
      universoMin: true,
      universoMax: true,
      dezenasPorCartela: true,
      dezenasSorteadas: true,
    },
  });
  if (!bolao) return null;

  const [concursosDb, cartelasDb] = await Promise.all([
    prisma.concurso.findMany({
      where: { bolaoId },
      orderBy: { numero: 'asc' },
      select: { numero: true, data: true, dezenasSorteadas: true },
    }),
    prisma.cartela.findMany({
      where: { bolaoId, ativa: true },
      orderBy: { numero: 'asc' },
      select: { numero: true, nome: true, dezenas: true },
    }),
  ]);

  const sorteadas = new Set(bolao.dezenasSorteadas);
  const cls = classificar(
    cartelasDb.map((c) => ({ id: String(c.numero), numero: c.numero, nome: c.nome, dezenas: c.dezenas, emDia: true })),
    sorteadas,
  );

  const toPdf = (c: { numero: number; nome: string; dezenas: number[]; acertos: number }): CartelaPdf => ({
    numero: c.numero,
    nome: c.nome,
    dezenas: c.dezenas,
    acertos: c.acertos,
  });
  const porNumero = (a: CartelaPdf, b: CartelaPdf) => a.numero - b.numero;

  const concursos = concursosDb.map((c) => ({ numero: c.numero, data: br(c.data), dezenas: c.dezenasSorteadas }));

  return {
    nome: bolao.nome,
    regulamentoTexto: bolao.regulamentoTexto,
    dataInicio: bolao.dataInicio ? br(bolao.dataInicio) : null,
    universoMin: bolao.universoMin,
    universoMax: bolao.universoMax,
    dezenasPorCartela: bolao.dezenasPorCartela,
    concursos,
    dezenasSorteadas: Array.from(sorteadas).sort((a, b) => a - b),
    cartelas: cls.cartelas.map(toPdf).sort(porNumero),
    maxAcertos: cls.maxAcertos,
    minAcertos: cls.minAcertos,
    qtdMax: cls.contagemPorAcertos.get(bolao.dezenasPorCartela) ?? 0,
    qtdUmaAbaixo: cls.contagemPorAcertos.get(bolao.dezenasPorCartela - 1) ?? 0,
    lideresMaisPontos: cls.lideresMaisPontos.map(toPdf).sort(porNumero),
    lideresMenosPontos: cls.lideresMenosPontos.map(toPdf).sort(porNumero),
    ultimoConcurso: concursos.length ? concursos[concursos.length - 1] : null,
  };
}
```

- [ ] **Step 3: Type-check** — `npx tsc --noEmit`.

---

### Task 3: Encerrar bolão (action + botão)

**Files:** Modify `lib/boloes/actions.ts`; modify `app/admin/boloes/[id]/page.tsx`; create `app/admin/boloes/[id]/EncerrarBolao.tsx`.

- [ ] **Step 1: Action `encerrarBolao`** — adicionar em `lib/boloes/actions.ts`

```ts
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
```
(Usa os imports já presentes no arquivo: `obterSessao`, `redirect`, `prisma`, `revalidatePath`.)

- [ ] **Step 2: Componente `EncerrarBolao.tsx`** (client) — status + botão com confirmação

```tsx
'use client';

import * as React from 'react';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import { encerrarBolao } from '@/lib/boloes/actions';

const COR: Record<string, 'default' | 'success' | 'warning'> = {
  RASCUNHO: 'default',
  ATIVO: 'success',
  ENCERRADO: 'warning',
};

export default function EncerrarBolao({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [aberto, setAberto] = React.useState(false);
  const [pending, startTransition] = useTransition();

  function confirmar() {
    startTransition(async () => {
      await encerrarBolao(id);
      setAberto(false);
      router.refresh();
    });
  }

  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
      <Chip label={status} color={COR[status] ?? 'default'} size="small" />
      {status !== 'ENCERRADO' && (
        <Button variant="outlined" color="warning" size="small" onClick={() => setAberto(true)}>
          Encerrar bolão
        </Button>
      )}
      <Dialog open={aberto} onClose={() => setAberto(false)}>
        <DialogTitle>Encerrar este bolão? Ele ficará marcado como ENCERRADO.</DialogTitle>
        <DialogActions>
          <Button onClick={() => setAberto(false)}>Cancelar</Button>
          <Button color="warning" onClick={confirmar} disabled={pending}>Encerrar</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
```

- [ ] **Step 3: Mostrar na Configuração** — em `app/admin/boloes/[id]/page.tsx`, incluir `EncerrarBolao` acima do `BolaoForm`. A página já busca o bolão via `obterBolao(id, sessao.sub)`; garantir que o `status` está disponível (o `obterBolao` seleciona o bolão — se não trouxer `status`, adicionar). Render (envolver em um Stack):

```tsx
  return (
    <Stack spacing={3}>
      <EncerrarBolao id={id} status={bolao.status} />
      <BolaoForm action={acao} valores={valores} submitLabel="Salvar alterações" />
    </Stack>
  );
```
(Importar `Stack` e `EncerrarBolao`. Se `obterBolao` não retornar `status`, ajustar a query em `lib/boloes/queries.ts` para incluí-lo — verificar.)

- [ ] **Step 4: Type-check + build** — `npx tsc --noEmit`; `npm run build`.

---

### Task 4: Documentos PDF (@react-pdf/renderer)

**Files:** Create `lib/pdf/estilos.ts`, `lib/pdf/PrincipalPdf.tsx`, `lib/pdf/LideresPdf.tsx`. Estrutura funcional (visual será iterado — §12 do spec).

- [ ] **Step 1: Criar `lib/pdf/estilos.ts`**

```ts
import { StyleSheet } from '@react-pdf/renderer';

export const estilos = StyleSheet.create({
  page: { padding: 24, fontSize: 9, fontFamily: 'Helvetica' },
  titulo: { fontSize: 12, marginBottom: 6, fontFamily: 'Helvetica-Bold' },
  secao: { fontSize: 10, marginTop: 10, marginBottom: 4, fontFamily: 'Helvetica-Bold' },
  regulamento: { fontSize: 8, marginBottom: 8, lineHeight: 1.3 },
  row: { flexDirection: 'row' },
  th: { fontFamily: 'Helvetica-Bold', padding: 2, borderBottom: '1 solid #000' },
  td: { padding: 2, borderBottom: '0.5 solid #ccc' },
  grade: { flexDirection: 'row', flexWrap: 'wrap', width: 132 },
  celula: { width: 22, height: 14, textAlign: 'center', border: '0.5 solid #999', paddingTop: 2 },
  celulaSorteada: { backgroundColor: '#cfe8cf' },
});
```

- [ ] **Step 2: Criar `lib/pdf/PrincipalPdf.tsx`** — relatório completo

```tsx
import { Document, Page, View, Text } from '@react-pdf/renderer';
import { estilos } from './estilos';
import type { DadosPdf } from './tipos';

export default function PrincipalPdf({ dados }: { dados: DadosPdf }) {
  const todas = Array.from(
    { length: dados.universoMax - dados.universoMin + 1 },
    (_, i) => dados.universoMin + i,
  );
  const sorteadas = new Set(dados.dezenasSorteadas);

  return (
    <Document>
      <Page size="A4" style={estilos.page}>
        <Text style={estilos.titulo}>{dados.nome}</Text>
        {dados.dataInicio && <Text>INÍCIO DO CONCURSO: {dados.dataInicio}</Text>}

        <Text style={estilos.secao}>REGULAMENTO</Text>
        <Text style={estilos.regulamento}>{dados.regulamentoTexto}</Text>

        <Text style={estilos.secao}>CONCURSOS REALIZADOS</Text>
        <View style={estilos.row}>
          <View style={{ flexGrow: 1 }}>
            <View style={estilos.row}>
              <Text style={[estilos.th, { width: 60 }]}>DATA</Text>
              <Text style={[estilos.th, { width: 50 }]}>CONCURSO</Text>
              <Text style={[estilos.th, { flexGrow: 1 }]}>DEZENAS</Text>
            </View>
            {dados.concursos.map((c) => (
              <View key={c.numero} style={estilos.row}>
                <Text style={[estilos.td, { width: 60 }]}>{c.data}</Text>
                <Text style={[estilos.td, { width: 50 }]}>{c.numero}</Text>
                <Text style={[estilos.td, { flexGrow: 1 }]}>{c.dezenas.join('  ')}</Text>
              </View>
            ))}
          </View>
          <View style={{ marginLeft: 10 }}>
            <Text style={estilos.th}>DEZENAS JÁ SORTEADAS</Text>
            <View style={estilos.grade}>
              {todas.map((n) => (
                <Text key={n} style={[estilos.celula, sorteadas.has(n) ? estilos.celulaSorteada : {}]}>
                  {String(n).padStart(2, '0')}
                </Text>
              ))}
            </View>
          </View>
        </View>

        <Text style={estilos.secao}>
          {dados.dezenasPorCartela} PONTOS: {dados.qtdMax} · {dados.dezenasPorCartela - 1} PONTOS: {dados.qtdUmaAbaixo} · MAIS PONTOS ({dados.maxAcertos}): {dados.lideresMaisPontos.length} · MENOS PONTOS ({dados.minAcertos}): {dados.lideresMenosPontos.length}
        </Text>
        {dados.ultimoConcurso && (
          <Text>DATA: {dados.ultimoConcurso.data}  CONCURSO: {dados.ultimoConcurso.numero}  —  {dados.ultimoConcurso.dezenas.join('  ')}</Text>
        )}

        <Text style={estilos.secao}>PARTICIPANTES</Text>
        <View style={estilos.row}>
          <Text style={[estilos.th, { width: 40 }]}>Nº</Text>
          <Text style={[estilos.th, { flexGrow: 1 }]}>PARTICIPANTE</Text>
          <Text style={[estilos.th, { width: 170 }]}>DEZENAS</Text>
          <Text style={[estilos.th, { width: 45 }]}>ACERTOS</Text>
        </View>
        {dados.cartelas.map((c) => (
          <View key={c.numero} style={estilos.row} wrap={false}>
            <Text style={[estilos.td, { width: 40 }]}>{c.numero}</Text>
            <Text style={[estilos.td, { flexGrow: 1 }]}>{c.nome}</Text>
            <Text style={[estilos.td, { width: 170 }]}>{c.dezenas.join(' ')}</Text>
            <Text style={[estilos.td, { width: 45 }]}>{c.acertos}</Text>
          </View>
        ))}
      </Page>
    </Document>
  );
}
```

- [ ] **Step 3: Criar `lib/pdf/LideresPdf.tsx`** — reutilizável para mais/menos pontos

```tsx
import { Document, Page, View, Text } from '@react-pdf/renderer';
import { estilos } from './estilos';
import type { CartelaPdf } from './tipos';

export default function LideresPdf({ titulo, lideres }: { titulo: string; lideres: CartelaPdf[] }) {
  return (
    <Document>
      <Page size="A4" style={estilos.page}>
        <Text style={estilos.titulo}>{titulo}</Text>
        <View style={estilos.row}>
          <Text style={[estilos.th, { width: 45 }]}>Nº</Text>
          <Text style={[estilos.th, { flexGrow: 1 }]}>PARTICIPANTE</Text>
          <Text style={[estilos.th, { width: 200 }]}>DEZENAS</Text>
          <Text style={[estilos.th, { width: 45 }]}>ACERTOS</Text>
        </View>
        {lideres.map((c) => (
          <View key={c.numero} style={estilos.row} wrap={false}>
            <Text style={[estilos.td, { width: 45 }]}>{c.numero}</Text>
            <Text style={[estilos.td, { flexGrow: 1 }]}>{c.nome}</Text>
            <Text style={[estilos.td, { width: 200 }]}>{c.dezenas.join(' ')}</Text>
            <Text style={[estilos.td, { width: 45 }]}>{c.acertos}</Text>
          </View>
        ))}
      </Page>
    </Document>
  );
}
```

- [ ] **Step 4: Build** — `npm run build` (os componentes compilam; ainda não usados por rota até a Task 5).

---

### Task 5: Rota de download (substitui o hello world)

**Files:** Rewrite `app/admin/boloes/[id]/pdf/[tipo]/route.ts`.

- [ ] **Step 1: Reescrever o route handler** com os 3 tipos

```ts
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
      titulo: `${dados.lideresMaisPontos.length} participante(s) liderando com ${dados.maxAcertos} pontos`,
      lideres: dados.lideresMaisPontos,
    });
    arquivo = 'lideres-mais-pontos.pdf';
  } else if (tipo === 'menos') {
    elemento = h(LideresPdf, {
      titulo: `${dados.lideresMenosPontos.length} participante(s) com ${dados.minAcertos} ponto(s)`,
      lideres: dados.lideresMenosPontos,
    });
    arquivo = 'lideres-menos-pontos.pdf';
  } else if (tipo === 'principal') {
    elemento = h(PrincipalPdf, { dados });
    arquivo = `${nomeArq}.pdf`;
  } else {
    notFound(); // tipo inválido — `notFound()` retorna `never`, então `elemento` fica definitely-assigned
  }

  const buffer = await renderToBuffer(elemento);
  return new Response(new Uint8Array(buffer), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${arquivo}"`,
    },
  });
}
```

- [ ] **Step 2: Build + runtime** — `npm run build`; baixar os 3 PDFs (`/pdf/principal`, `/pdf/mais`, `/pdf/menos`) logado, num bolão com concurso/cartelas; conferir que abrem e têm o conteúdo esperado.

---

### Task 6: Botões de download na aba Fechamento

**Files:** Modify `app/admin/boloes/[id]/fechamento/Fechamento.tsx`.

- [ ] **Step 1: Adicionar os botões** — no `Fechamento.tsx`, `page.tsx` já passa `dados` e o `id` está na rota. Como `Fechamento` é server component, receber o `id` por prop e renderizar links (`Button component={Link}`... — MAS `Fechamento` é server; para evitar o problema RSC de `component={Link}`, usar `<a href>` simples com estilo de botão, OU um pequeno client component `BotoesPdf`). Recomendado: um client component `BotoesPdf`.

Criar `app/admin/boloes/[id]/fechamento/BotoesPdf.tsx` (client):

```tsx
'use client';

import Link from 'next/link';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';

export default function BotoesPdf({ id }: { id: string }) {
  const base = `/admin/boloes/${id}/pdf`;
  return (
    <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }}>
      <Button component={Link} href={`${base}/principal`} variant="contained">PDF completo</Button>
      <Button component={Link} href={`${base}/mais`} variant="outlined">Líderes (mais pontos)</Button>
      <Button component={Link} href={`${base}/menos`} variant="outlined">Líderes (menos pontos)</Button>
    </Stack>
  );
}
```

- [ ] **Step 2: Passar o `id` e renderizar `BotoesPdf` SEMPRE no topo** — em `fechamento/page.tsx`, passar `id` (`<Fechamento dados={dados} id={id} />`); em `Fechamento.tsx`, mudar a assinatura para `{ dados, id }: { dados: DadosFechamento; id: string }` e **reestruturar** para os botões aparecerem mesmo sem sorteio (o early-return atual os esconderia). Botões no topo, conteúdo condicional abaixo:

```tsx
  return (
    <Stack spacing={2}>
      <BotoesPdf id={id} />
      {!dados.temSorteio ? (
        <Alert severity="info">Lance um concurso para apurar o fechamento.</Alert>
      ) : (
        <>
          {!dados.algumEmDia && (
            <Alert severity="warning">Nenhuma cartela está em dia — ninguém entra no rateio ainda.</Alert>
          )}
          {dados.faixas.map((f, i) => (
            /* ... os mesmos Cards de faixa de hoje, inalterados ... */
          ))}
        </>
      )}
    </Stack>
  );
```
Importar `BotoesPdf`. Os `Card`s de faixa não mudam — só o envelope condicional.

- [ ] **Step 3: Build + runtime** — `npm run build`; na aba Fechamento, os 3 botões aparecem e baixam os PDFs.

---

### Task 7: Verificação final

**Files:** none.

- [ ] **Step 1: Testes** — `npm test`. Expected: todos os anteriores verdes (nenhum teste novo obrigatório; a lógica de dados reusa o motor já testado).

- [ ] **Step 2: Build** — `npm run build`. Expected: compila com as rotas novas (`/admin/boloes/[id]/pdf/[tipo]`).

- [ ] **Step 3: Fluxo manual** (banco no ar + login) — num bolão com concurso/cartelas/pagamentos: baixar os 3 PDFs (conferir regulamento, concursos, grade 1–60, contadores, tabela de cartelas, e as duas listas de líderes); encerrar o bolão (status vira ENCERRADO). **Reporte + gere os PDFs e mande um print** para iniciarmos o refino visual (§12 do spec).

---

## Definição de pronto (fim do Plano 8)

- `npm run build` compila com as rotas de PDF; `npm test` verde.
- Logado, o organizador baixa os 3 PDFs (estrutura/conteúdo dos exemplos) e encerra o bolão.
- **Nada commitado** — tudo na working tree para o Adrian.
- **Refino visual** dos PDFs em aberto (iterativo, por design).

## Próximo

**v1 completa** após o refino visual. Depois: passe de design da UI (Figma) e itens do "Futuro" (§10 do spec geral) — área pública, auto-cadastro, outras loterias.
