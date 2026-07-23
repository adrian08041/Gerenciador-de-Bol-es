# Área Pública do Participante — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar o link público só-leitura do bolão (`/[slug]`) com classificação ao vivo, busca inline da cartela e regulamento, além do botão de compartilhar no admin.

**Architecture:** Uma rota dinâmica nova `app/[slug]/` que nasce fora do middleware (que só cobre `/admin`). A leitura pública é uma query dedicada (`lib/publico/`) que **reutiliza o motor puro** (`classificar`/`apurarPremios`) e o arredondamento de fechamento (`fecharApuracao`), montando um payload **só com dados públicos** — a lógica de montagem é uma função pura testável, e o acesso ao Prisma é um wrapper fino memoizado por request. A UI reaproveita o tema e os componentes já existentes (`StatCard`, `PrizeHero`, etc.) e um shell próprio derivado do `AdminShell`.

**Tech Stack:** Next.js App Router (ver `AGENTS.md`: esta versão tem convenções próprias — consultar `node_modules/next/dist/docs/` antes de escrever rota/layout), React 19 (`cache`), Prisma v6 (Postgres via Docker), MUI v9, Vitest.

---

## Convenções deste plano (LER ANTES DE COMEÇAR)

- **NÃO COMMITAR.** Regra do projeto: tudo fica na working tree; o Adrian decide quando/como commitar. Onde um plano normal diria "commit", aqui o passo é **verificar** (`tsc` + testes + build quando fizer sentido) e parar. Nunca rodar `git add`/`git commit`.
- **Docker no ar** para qualquer passo que toque o banco em runtime (`docker compose up -d`). Os testes desta feature são **puros** (sem banco).
- **Ambiente:** ler o guia relevante em `node_modules/next/dist/docs/` antes de criar `layout.tsx`/`page.tsx`/rota dinâmica — a versão do Next do projeto pode divergir do conhecido.
- **Gotchas MUI v9 confirmados** (do handoff): `Stack` usa `sx={{ alignItems }}`; `ListItemText` usa `slotProps={{ primary }}`; `TextField` adornment via `slotProps={{ input: { startAdornment } }}`; `component={Link}` só em Client Component.
- **Verificação após apagar/criar rota:** rodar `npm run build` (regenera `.next/types`) ANTES do `tsc`.
- **Comandos** (confirmar nomes exatos em `package.json`): testes `npm test`; type-check `npx tsc --noEmit`; build `npm run build`; dev `npm run dev`.

## Estrutura de arquivos

**Criar:**
- `lib/publico/types.ts` — tipo `DadosPublicos` (o contrato público) e tipos-filhos.
- `lib/publico/montar.ts` — `montarDadosPublicos(...)`: **função pura** que recebe dados já buscados e monta o `DadosPublicos` (ou `null` p/ RASCUNHO). É onde vive a lógica e a garantia de não-vazamento.
- `lib/publico/montar.test.ts` — testes puros de `montarDadosPublicos` (classificação, stats, encerramento, RASCUNHO→null, vazamento).
- `lib/publico/queries.ts` — `dadosPublicos(slug)`: wrapper Prisma memoizado (`React.cache`) que busca o bolão e delega a `montarDadosPublicos`.
- `components/BolinhasDezenas.tsx` — dezenas como bolinhas (verde = sorteada), extraído do padrão inline. Reutilizado no público.
- `app/[slug]/layout.tsx` — Server Component: resolve slug→cabeçalho, monta o `PublicShell`; `notFound()` se não resolve.
- `app/[slug]/PublicShell.tsx` — Client Component: casca (AppBar verde + drawer 2 itens), derivada do `AdminShell`.
- `app/[slug]/page.tsx` — Server Component: Classificação (`dynamic = 'force-dynamic'`).
- `app/[slug]/PublicClassificacao.tsx` — Client Component: header + busca + StatCards + lista + banner (encerrado).
- `app/[slug]/regulamento/page.tsx` — Server Component: Regulamento.
- `app/[slug]/PublicRegulamento.tsx` — Client Component: regras + faixas + dezenas sorteadas.
- `components/CompartilharBolao.tsx` — Client Component: copiar link + WhatsApp.

**Modificar:**
- `lib/boloes/slug.ts` — adicionar `SLUGS_RESERVADOS` + `ehSlugReservado(slug)`.
- `lib/boloes/slug.test.ts` — testes de `ehSlugReservado`.
- `lib/boloes/actions.ts:10-19` — `slugUnico` passa a pular slugs reservados.
- `app/admin/BoloesList.tsx` — inserir `<CompartilharBolao slug=... />` onde o `/{slug}` já é exibido.
- `prisma/smoke-temp.mts` — (se ainda existir) adicionar checagem da rota pública.

---

## Task 1: Reserva de slugs (evitar colisão com rotas reais)

**Files:**
- Modify: `lib/boloes/slug.ts`
- Test: `lib/boloes/slug.test.ts`
- Modify: `lib/boloes/actions.ts:10-19`

- [ ] **Step 1: Escrever o teste falhando** — em `lib/boloes/slug.test.ts`, acrescentar:

```ts
import { gerarSlug, ehSlugReservado } from './slug';

describe('ehSlugReservado', () => {
  it('reconhece nomes que colidem com rotas reais', () => {
    expect(ehSlugReservado('admin')).toBe(true);
    expect(ehSlugReservado('login')).toBe(true);
    expect(ehSlugReservado('api')).toBe(true);
  });
  it('não marca slugs normais de bolão', () => {
    expect(ehSlugReservado('mega-sena-premium-1')).toBe(false);
    expect(ehSlugReservado(gerarSlug('Bolão da Firma'))).toBe(false);
  });
});
```

(Manter o `import { gerarSlug } from './slug'` existente no topo — ou consolidar num só import.)

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run lib/boloes/slug.test.ts`
Expected: FAIL — `ehSlugReservado is not a function` / erro de import.

- [ ] **Step 3: Implementar em `lib/boloes/slug.ts`** — acrescentar ao final:

```ts
/** Slugs que colidiriam com rotas reais/estáticas — nunca podem ser gerados para um bolão. */
export const SLUGS_RESERVADOS = new Set([
  'admin',
  'login',
  'api',
  '_next',
  'favicon.ico',
  'robots.txt',
  'sitemap.xml',
]);

export function ehSlugReservado(slug: string): boolean {
  return SLUGS_RESERVADOS.has(slug);
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run lib/boloes/slug.test.ts`
Expected: PASS (todos, inclusive os de `gerarSlug`).

- [ ] **Step 5: Ligar no `slugUnico`** — em `lib/boloes/actions.ts`, importar o helper e tratar reservado como ocupado:

```ts
// no topo, junto do import existente:
import { gerarSlug, ehSlugReservado } from './slug';

// substituir o corpo de slugUnico (linhas ~10-19):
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
```

- [ ] **Step 6: Verificar (sem commit)**

Run: `npx vitest run lib/boloes/slug.test.ts && npx tsc --noEmit`
Expected: testes PASS; `tsc` sem erros. Deixar na working tree.

---

## Task 2: Contrato público (`DadosPublicos`)

**Files:**
- Create: `lib/publico/types.ts`

Sem teste próprio (só tipos); é validado pelo `tsc` na Task 3.

- [ ] **Step 1: Criar `lib/publico/types.ts`**

```ts
import type { TipoFaixa } from '@/lib/bolao';

export interface CartelaPublica {
  posicao: number;
  numero: number;
  nome: string;
  dezenas: number[];
  acertos: number;
  isLiderMais: boolean;  // acertos === maxAcertos
  isLiderMenos: boolean; // acertos === minAcertos (faixa "menos pontos")
}

export interface FaixaPublica {
  tipo: TipoFaixa;
  descricao: string;
  valor: number;
}

export interface GanhadorPublico {
  numero: number;
  nome: string;
  acertos: number;
}

export interface FaixaApuradaPublica {
  rotulo: string;
  valorTotal: number;
  valorPorGanhador: number;
  ganhadores: GanhadorPublico[];
  observacao?: string;
}

export interface ApuracaoPublica {
  algumEmDia: boolean; // false → banner mostra "nenhum ganhador em dia"
  faixas: FaixaApuradaPublica[];
}

export interface DadosPublicos {
  bolao: {
    nome: string;
    status: 'ATIVO' | 'ENCERRADO'; // RASCUNHO nunca chega aqui (vira null antes)
    universoMin: number;
    universoMax: number;
    dezenasPorCartela: number;
    dezenasSorteadas: number[];
    regulamentoTexto: string;
  };
  ultimoConcurso: { numero: number; data: Date; dezenas: number[] } | null;
  totalConcursos: number;
  stats: {
    maxAcertos: number;
    minAcertos: number;
    qtdNoTopo: number;         // nº de cartelas com maxAcertos
    qtdUmAbaixoDoTopo: number; // nº de cartelas com (maxAcertos - 1)
  };
  classificacao: CartelaPublica[];
  faixas: FaixaPublica[];
  apuracao: ApuracaoPublica | null; // preenchido só quando ENCERRADO
}
```

- [ ] **Step 2: Verificar** — `npx tsc --noEmit` (Expected: sem erros).

---

## Task 3: Montagem pura do payload (`montarDadosPublicos`) — o coração testável

**Files:**
- Create: `lib/publico/montar.ts`
- Test: `lib/publico/montar.test.ts`

- [ ] **Step 1: Escrever os testes falhando** — `lib/publico/montar.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { montarDadosPublicos, type BolaoPublicoInput } from './montar';
import type { Cartela } from '@/lib/bolao';

const base: BolaoPublicoInput = {
  nome: 'Bolão Teste',
  status: 'ATIVO',
  universoMin: 1,
  universoMax: 60,
  dezenasPorCartela: 3,
  dezenasPorConcurso: 6,
  dezenasSorteadas: [1, 2, 3],
  regulamentoTexto: 'Regras...',
  faixas: [
    { tipo: 'TODAS_DEZENAS', descricao: 'Todas', valor: 300 },
    { tipo: 'MENOS_PONTOS', descricao: 'Menos', valor: 100 },
  ],
};

const cartelas: Cartela[] = [
  { id: '1', numero: 1, nome: 'Ana', dezenas: [1, 2, 3], emDia: true },   // 3 acertos
  { id: '2', numero: 2, nome: 'Bia', dezenas: [1, 4, 5], emDia: true },   // 1 acerto
  { id: '3', numero: 3, nome: 'Cid', dezenas: [7, 8, 9], emDia: false },  // 0 acertos
];

const concursos = [
  { numero: 10, data: new Date('2025-07-16'), dezenas: [1, 2] },
  { numero: 11, data: new Date('2025-07-20'), dezenas: [3] },
];

describe('montarDadosPublicos', () => {
  it('retorna null para bolão em RASCUNHO', () => {
    expect(montarDadosPublicos({ ...base, status: 'RASCUNHO' }, cartelas, concursos)).toBeNull();
  });

  it('ordena a classificação por acertos (desc) e marca líderes', () => {
    const d = montarDadosPublicos(base, cartelas, concursos)!;
    expect(d.classificacao.map((c) => c.nome)).toEqual(['Ana', 'Bia', 'Cid']);
    expect(d.classificacao[0]).toMatchObject({ posicao: 1, acertos: 3, isLiderMais: true });
    expect(d.classificacao[2]).toMatchObject({ isLiderMenos: true });
  });

  it('calcula stats e o último concurso', () => {
    const d = montarDadosPublicos(base, cartelas, concursos)!;
    expect(d.stats.maxAcertos).toBe(3);
    expect(d.stats.minAcertos).toBe(0);
    expect(d.stats.qtdNoTopo).toBe(1);
    expect(d.totalConcursos).toBe(2);
    expect(d.ultimoConcurso?.numero).toBe(11);
  });

  it('não apura prêmios enquanto ATIVO', () => {
    const d = montarDadosPublicos(base, cartelas, concursos)!;
    expect(d.apuracao).toBeNull();
  });

  it('apura prêmios quando ENCERRADO, com algumEmDia', () => {
    const d = montarDadosPublicos({ ...base, status: 'ENCERRADO' }, cartelas, concursos)!;
    expect(d.apuracao).not.toBeNull();
    expect(d.apuracao!.algumEmDia).toBe(true);
    // "Todas" (3 acertos) tem a Ana como ganhadora
    const todas = d.apuracao!.faixas.find((f) => f.rotulo === 'Todas');
    expect(todas?.ganhadores.map((g) => g.nome)).toEqual(['Ana']);
  });

  it('encerrado sem ninguém em dia → algumEmDia false e faixas sem ganhadores', () => {
    const semPagar = cartelas.map((c) => ({ ...c, emDia: false }));
    const d = montarDadosPublicos({ ...base, status: 'ENCERRADO' }, semPagar, concursos)!;
    expect(d.apuracao!.algumEmDia).toBe(false);
    expect(d.apuracao!.faixas.every((f) => f.ganhadores.length === 0)).toBe(true);
  });

  it('NÃO vaza dados internos no payload', () => {
    const d = montarDadosPublicos({ ...base, status: 'ENCERRADO' }, cartelas, concursos)!;
    const json = JSON.stringify(d);
    for (const proibido of ['emDia', 'pagamento', 'pontoDeVenda', 'organizador', 'totalArrecadado', 'senha']) {
      expect(json.toLowerCase()).not.toContain(proibido.toLowerCase());
    }
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run lib/publico/montar.test.ts`
Expected: FAIL — módulo `./montar` não existe.

- [ ] **Step 3: Implementar `lib/publico/montar.ts`**

```ts
import {
  classificar,
  apurarPremios,
  type Cartela,
  type ConfigBolao,
  type FaixaPremio,
} from '@/lib/bolao';
import { fecharApuracao } from '@/lib/fechamento/rateio';
import type { DadosPublicos } from './types';

export interface BolaoPublicoInput {
  nome: string;
  status: 'RASCUNHO' | 'ATIVO' | 'ENCERRADO';
  universoMin: number;
  universoMax: number;
  dezenasPorCartela: number;
  dezenasPorConcurso: number;
  dezenasSorteadas: number[];
  regulamentoTexto: string;
  faixas: FaixaPremio[];
}

export interface ConcursoPublicoInput {
  numero: number;
  data: Date;
  dezenas: number[];
}

/**
 * Monta o payload público a partir de dados JÁ buscados (sem I/O). Retorna null
 * para bolão em RASCUNHO. Expõe SOMENTE campos públicos — a filtragem é explícita,
 * então dados internos (emDia, pagamentos, ponto de venda) não têm como vazar.
 */
export function montarDadosPublicos(
  bolao: BolaoPublicoInput,
  cartelas: Cartela[],
  concursos: ConcursoPublicoInput[],
): DadosPublicos | null {
  if (bolao.status === 'RASCUNHO') return null;

  const sorteadas = new Set(bolao.dezenasSorteadas);
  const cls = classificar(cartelas, sorteadas);
  const qtdCom = (a: number) => cls.contagemPorAcertos.get(a) ?? 0;

  const config: ConfigBolao = {
    universoMin: bolao.universoMin,
    universoMax: bolao.universoMax,
    dezenasPorCartela: bolao.dezenasPorCartela,
    dezenasPorConcurso: bolao.dezenasPorConcurso,
  };

  let apuracao: DadosPublicos['apuracao'] = null;
  if (bolao.status === 'ENCERRADO') {
    const fechadas = fecharApuracao(apurarPremios(cls.cartelas, bolao.faixas, config));
    apuracao = {
      algumEmDia: cls.cartelas.some((c) => c.emDia),
      faixas: fechadas.map((f) => ({
        rotulo: f.rotulo,
        valorTotal: f.valorTotal,
        valorPorGanhador: f.valorPorGanhador,
        ganhadores: f.ganhadores.map((g) => ({ numero: g.numero, nome: g.nome, acertos: g.acertos })),
        observacao: f.observacao,
      })),
    };
  }

  const ultimo = [...concursos].sort((a, b) => b.numero - a.numero)[0] ?? null;

  return {
    bolao: {
      nome: bolao.nome,
      // RASCUNHO já retornou null acima:
      status: bolao.status as 'ATIVO' | 'ENCERRADO',
      universoMin: bolao.universoMin,
      universoMax: bolao.universoMax,
      dezenasPorCartela: bolao.dezenasPorCartela,
      dezenasSorteadas: bolao.dezenasSorteadas,
      regulamentoTexto: bolao.regulamentoTexto,
    },
    ultimoConcurso: ultimo
      ? { numero: ultimo.numero, data: ultimo.data, dezenas: ultimo.dezenas }
      : null,
    totalConcursos: concursos.length,
    stats: {
      maxAcertos: cls.maxAcertos,
      minAcertos: cls.minAcertos,
      qtdNoTopo: qtdCom(cls.maxAcertos),
      qtdUmAbaixoDoTopo: qtdCom(cls.maxAcertos - 1),
    },
    classificacao: cls.cartelas.map((c, i) => ({
      posicao: i + 1,
      numero: c.numero,
      nome: c.nome,
      dezenas: c.dezenas,
      acertos: c.acertos,
      isLiderMais: c.acertos === cls.maxAcertos,
      isLiderMenos: c.acertos === cls.minAcertos,
    })),
    faixas: bolao.faixas.map((f) => ({ tipo: f.tipo, descricao: f.descricao, valor: f.valor })),
    apuracao,
  };
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run lib/publico/montar.test.ts`
Expected: PASS (7 testes).

- [ ] **Step 5: Verificar** — `npx tsc --noEmit` (sem erros). Deixar na working tree.

---

## Task 4: Query pública com Prisma (`dadosPublicos`)

**Files:**
- Create: `lib/publico/queries.ts`

Sem teste unitário (é I/O; a lógica já foi coberta na Task 3). Validada por `tsc` e pelo smoke da Task final.

- [ ] **Step 1: Implementar `lib/publico/queries.ts`**

```ts
import { cache } from 'react';
import { prisma } from '@/lib/db';
import { montarDadosPublicos } from './montar';
import type { DadosPublicos } from './types';

/**
 * Resolve o bolão pelo slug público e monta o payload só-leitura. Memoizada por
 * request (React.cache) para que layout e page compartilhem uma única consulta.
 * Retorna null quando o slug não existe OU o bolão está em RASCUNHO.
 */
export const dadosPublicos = cache(async (slug: string): Promise<DadosPublicos | null> => {
  const bolao = await prisma.bolao.findUnique({
    where: { slugPublico: slug },
    select: {
      nome: true,
      status: true,
      universoMin: true,
      universoMax: true,
      dezenasPorCartela: true,
      dezenasPorConcurso: true,
      dezenasSorteadas: true,
      regulamentoTexto: true,
      faixas: { select: { tipo: true, descricao: true, valor: true } },
      cartelas: {
        where: { ativa: true },
        select: {
          numero: true,
          nome: true,
          dezenas: true,
          pagamentos: { select: { id: true } }, // só para derivar emDia — não vai ao payload
        },
      },
      concursos: { select: { numero: true, data: true, dezenas: true } },
    },
  });
  if (!bolao) return null;

  return montarDadosPublicos(
    {
      nome: bolao.nome,
      status: bolao.status,
      universoMin: bolao.universoMin,
      universoMax: bolao.universoMax,
      dezenasPorCartela: bolao.dezenasPorCartela,
      dezenasPorConcurso: bolao.dezenasPorConcurso,
      dezenasSorteadas: bolao.dezenasSorteadas,
      regulamentoTexto: bolao.regulamentoTexto,
      faixas: bolao.faixas.map((f) => ({
        tipo: f.tipo,
        descricao: f.descricao,
        valor: Number(f.valor),
      })),
    },
    bolao.cartelas.map((c) => ({
      id: String(c.numero), // id real (cuid) não é público; numero basta para o motor
      numero: c.numero,
      nome: c.nome,
      dezenas: c.dezenas,
      emDia: c.pagamentos.length > 0,
    })),
    bolao.concursos.map((c) => ({ numero: c.numero, data: c.data, dezenas: c.dezenas })),
  );
});
```

- [ ] **Step 2: Verificar** — `npx tsc --noEmit` (Expected: sem erros). Deixar na working tree.

---

## Fundação de contexto (validada contra o código real nesta sessão)

- **Rota dinâmica (Next 16):** `params` é `Promise<{ slug: string }>` → `const { slug } = await params`. `notFound()` de `next/navigation` quando não resolve. Padrão idêntico ao `app/admin/boloes/[id]/*`.
- **Renderização ao vivo:** `page.tsx` e `regulamento/page.tsx` declaram `export const dynamic = 'force-dynamic'` (a área pública NÃO passa pelo middleware, então precisa ser explícita para não cachear).
- **Tema:** o root `app/layout.tsx` já envolve tudo em `ThemeRegistry` + fontes Roboto — a área pública herda o tema automaticamente. NÃO recriar provider.
- **Componentes reutilizáveis (props confirmadas):**
  - `StatCard` — `{ icon?, label, valor, sub?, color='#1B7A3E' }` (ícone em círculo à esquerda). *A tela pública usa cards centrados próprios do Figma, não o StatCard — ver Task 7.*
  - `PrizeHero` — `{ titulo, subtitulo?, rodape? }` (banner dourado com troféu). Reutilizado no estado ENCERRADO.
  - `MoneyText` — `{ valor: number }`. `AcertosBadge` — `{ acertos, destaque?: 'mais'|'menos' }`.
  - `formatBRL` de `@/lib/format`.
- **Tokens (`lib/theme.ts`):** primary `#1B7A3E` (verde), secondary `#F59E0B` (ouro), success `#22C55E`, accent roxo `#8B5CF6`. `SEMANTIC.brand.gradient` = verde `linear-gradient(135deg,#1B7A3E 0%,#2E9E55 100%)`.
- **Cores por faixa (mesma ordem do Fechamento admin):** `['#F59E0B','#22C55E','#8B5CF6','#3B82F6']` (ouro, verde, roxo, azul).
- **Referências visuais (Figma Make `Fyd3DZnnb4d5s0N3xjzYri`):** telas `PublicClassificacao` e `PublicRegulamento` — código extraído em `scratchpad/MakeApp.tsx` (linhas 900-1078) durante esta sessão. Padrão de bolinhas: `app/admin/visao-geral/Dashboard.tsx`. Banner encerrado: `app/admin/boloes/[id]/fechamento/Fechamento.tsx`. Shell base: `app/admin/AdminShell.tsx`.
- **DESVIOS conscientes do protótipo Figma (decisões de spec, §2/§4/§12):**
  1. **NÃO exibir ponto de venda/vendedor** em lugar nenhum do público (o Figma mostra "Cartela #id · vendedor" — remover o vendedor, deixar só "Cartela #número").
  2. StatCards do topo mapeiam `stats` reais: Mais Acertos=`maxAcertos`, Menos Acertos=`minAcertos`, No Topo=`qtdNoTopo`, A um do topo=`qtdUmAbaixoDoTopo` (o Figma tem valores fixos "Com 10/9 acertos").
  3. Líder = `isLiderMais` do payload (já neutraliza empate total — não recalcular na UI).
  4. Estado ENCERRADO acrescenta banner de prêmios (o protótipo não tem) — reusar `PrizeHero` + cards de faixa do Fechamento, SEM `totalArrecadado` (proibido no público; rodapé mostra só "Prêmio total").

---

## Task 5: `components/BolinhasDezenas.tsx` (componente reutilizável)

**Files:** Create `components/BolinhasDezenas.tsx`

Server-safe (sem `'use client'`; é puro apresentacional). Props: `{ dezenas: number[]; sorteadas: number[] | Set<number>; tamanho?: 'sm' | 'md' }`. Renderiza cada dezena como bolinha; sorteada → `bgcolor: 'primary.main', color: '#fff'`; não-sorteada → `bgcolor: 'action.selected', color: 'text.secondary'`. `sm` = 22px, raio 1 (quadradinha, para a lista); `md` = 32px, raio '50%' (redonda, para o regulamento). Fonte `var(--font-roboto-mono), monospace`, `fontWeight: 700`. Normalizar `sorteadas` para `Set` no topo. Layout: `Box` flex com `gap: 0.5/0.75`, `flexWrap: 'wrap'`.

Verificar: `npx tsc --noEmit`.

## Task 6: Rota base — layout + shell público

**Files:** Create `app/[slug]/layout.tsx` (Server), `app/[slug]/PublicShell.tsx` (Client).

**`layout.tsx`** (Server, async): `const { slug } = await params` (`params: Promise<{ slug: string }>`). Chama `dadosPublicos(slug)` (de `@/lib/publico/queries` — memoizada, compartilha com a page). Se `null` → `notFound()`. Extrai só o cabeçalho (`dados.bolao.nome`) e renderiza `<PublicShell slug={slug} nomeBolao={dados.bolao.nome}>{children}</PublicShell>`. (O payload completo é re-obtido na page via a mesma query memoizada — custo zero.)

**`PublicShell.tsx`** (Client, `'use client'`): derivado do `AdminShell` (mesma casca: AppBar `position="fixed"` verde + ícone `Casino` + o `nomeBolao` no lugar do título; Drawer permanente no desktop (`display: { xs:'none', md:'block' }`) + temporário no mobile com hambúrguer `MenuIcon`). Marca no topo do drawer: caixinha `primary.main` com `Casino` branco + nome do bolão + legenda "Bolão". **NAV com 2 itens** (`usePathname` marca o ativo): `{ href: '/'+slug, label: 'Classificação', icon: <Leaderboard/> }`, `{ href: '/'+slug+'/regulamento', label: 'Regulamento', icon: <Gavel/> }`. **SEM** rodapé de logout e **SEM** toggle "Ir para Admin". `LARGURA = 240`. `component={Link} href=...` nos `ListItemButton`. Ícones: `@mui/icons-material/{Casino,Menu,Leaderboard,Gavel}`.

Verificar: `npm run build` (regenera tipos de rota) e `npx tsc --noEmit`.

## Task 7: Classificação — page + tela

**Files:** Create `app/[slug]/page.tsx` (Server), `app/[slug]/PublicClassificacao.tsx` (Client).

**`page.tsx`** (Server): `export const dynamic = 'force-dynamic'`. `const { slug } = await params`; `const dados = await dadosPublicos(slug)`; `if (!dados) notFound()`; `return <PublicClassificacao dados={dados} />`.

**`PublicClassificacao.tsx`** (Client) — recebe `{ dados: DadosPublicos }`. Container `maxWidth: 800, mx: 'auto'`. Estrutura (espelha `MakeApp.tsx:900-1026`, com as adaptações):
1. **Se `dados.apuracao` (ENCERRADO):** no topo, `PrizeHero` (titulo `"Resultado Final!"`, subtitulo = nº de ganhadores da 1ª faixa com ganhadores + acertos, rodapé = `"Prêmio total: " + formatBRL(soma dos valorTotal)`) seguido de um grid de cards de faixa reusando o padrão do `Fechamento.tsx` (`FaixaCard`: borda-topo colorida por índice via `CORES`, avatar de iniciais, `Cartela #número`, chip de acertos). Se `!dados.apuracao.algumEmDia`, um `Alert severity="warning"` "Nenhuma cartela em dia — prêmios não distribuídos.". (Extraia `FaixaCard`/`iniciais` para um módulo compartilhável ou replique enxuto — NÃO importar do diretório admin de fechamento para o público.)
2. **Header verde** (Card com `background: SEMANTIC.brand.gradient`, texto branco, centralizado): `Casino` (44px), `dados.bolao.nome` (h5, 800), linha "Último concurso: {ultimoConcurso.numero} · {data BR} · {dezenasSorteadas.length} dezenas acumuladas" (ou "Nenhum concurso lançado ainda" se `ultimoConcurso` null), e as `dezenasSorteadas` em bolinhas **brancas translúcidas** (34px, `bgcolor: 'rgba(255,255,255,0.25)'`, monospace) — inline, NÃO o `BolinhasDezenas` (estilo branco é exclusivo do header).
3. **Busca** (`TextField` fullWidth, `useState`): placeholder "Encontre sua cartela (nome ou número)…", `startAdornment` `<Search/>`. Filtra `dados.classificacao` por `nome.includes` (case-insensitive) ou `numero.toString() === busca`. `buscaId` = número da 1ª cartela que casa (para destacar).
4. **4 cards de stats** (Grid, cards centrados — número h4 800 + caption): Mais Acertos=`stats.maxAcertos` (cor `secondary.main`, bg `alpha('#F59E0B',0.1)`), Menos Acertos=`stats.minAcertos` (cor `primary`), No Topo=`stats.qtdNoTopo` (cor `primary`, bg `alpha('#1B7A3E',0.08)`), A um do topo=`stats.qtdUmAbaixoDoTopo` (cor `success.main`).
5. **Lista** (`Stack` de Cards sobre a classificação FILTRADA, mantendo a posição original `c.posicao`): borda 2px (`secondary.main` se for a cartela buscada; `alpha('#F59E0B',0.4)` se `isLiderMais`; senão transparent), bg (`alpha('#F59E0B',0.08)` se buscada; senão paper). Círculo de posição 36px: `Star` se `isLiderMais`, senão `c.posicao`; bg `secondary.main` se líder, `primary.main` se `posicao<=3`, senão `action.selected`. Nome (700, noWrap) + **"Cartela #{numero}"** (SEM vendedor). Dezenas via `<BolinhasDezenas dezenas={c.dezenas} sorteadas={dados.bolao.dezenasSorteadas} tamanho="sm" />`. Chip `${c.acertos}/${dezenasPorCartela}` colorido (secondary se `isLiderMais`; senão default/outlined).

Verificar: `npm run build` + `npx tsc --noEmit`.

## Task 8: Regulamento — page + tela

**Files:** Create `app/[slug]/regulamento/page.tsx` (Server), `app/[slug]/PublicRegulamento.tsx`.

**`page.tsx`**: igual à Task 7 (`force-dynamic`, resolve `dadosPublicos`, `notFound` se null) → `<PublicRegulamento dados={dados} />`.

**`PublicRegulamento.tsx`** — recebe `{ dados: DadosPublicos }`. Container `maxWidth: 800`. Título "Regulamento" (h5). Três Cards (espelha `MakeApp.tsx:1029-1077`):
1. **Regras Gerais** — divide `dados.bolao.regulamentoTexto` em linhas não-vazias (`.split('\n').map(trim).filter(Boolean)`); cada uma vira um item com círculo verde numerado + texto. **Se não sobrar nenhuma linha, OMITIR o Card inteiro** (sem placeholder).
2. **Faixas de Prêmio** — `dados.faixas.map`: linha com bolinha colorida (cor por `tipo`: TODAS_DEZENAS→`#F59E0B`, UMA_ABAIXO→`#22C55E`, MENOS_PONTOS→`#8B5CF6`, SEGUNDA_RODADA→`#3B82F6`) + `descricao` (flex 1, 600) + valor via `MoneyText` na cor da faixa (800). Bg `alpha(cor,0.08)`.
3. **Dezenas Sorteadas até Agora** — `<BolinhasDezenas dezenas={dados.bolao.dezenasSorteadas} sorteadas={dados.bolao.dezenasSorteadas} tamanho="md" />`. Se vazio, texto "Nenhuma dezena sorteada ainda.".

Pode ser Server Component (sem estado). Verificar: `npm run build` + `npx tsc --noEmit`.

## Task 9: Botão compartilhar (admin)

**Files:** Create `components/CompartilharBolao.tsx` (Client); Modify `app/admin/BoloesList.tsx`.

**`CompartilharBolao.tsx`** (`'use client'`): props `{ slug: string }`. Dois `IconButton` (size small): **Copiar** (`ContentCopy`) → `navigator.clipboard.writeText(window.location.origin + '/' + slug)` + `Snackbar`/tooltip "Link copiado!"; **WhatsApp** (`WhatsApp` icon) → `window.open('https://wa.me/?text=' + encodeURIComponent(window.location.origin + '/' + slug), '_blank')`. Ambos com `onClick` que faz `e.preventDefault(); e.stopPropagation();` (o card é um link). URL derivada do `origin` — sem config de domínio.

**`BoloesList.tsx`** — o card hoje é um `CardActionArea` (Link) cobrindo tudo; inserir `<CompartilharBolao slug={b.slugPublico} />` **FORA** do `CardActionArea` para o clique não navegar. Reestruturar: `Card > Stack(row) > [ CardActionArea(flex 1, com nome/contagem·slug/StatusBolao) , Box(borderLeft, px 1, com CompartilharBolao) ]`.

Verificar: `npm run build` + `npx tsc --noEmit`.

## Task 10: Verificação final + smoke (requer Docker)

- [ ] `npm test` (suíte intocada, deve seguir verde) + `npx tsc --noEmit` + `npm run build` limpos.
- [ ] Com **Docker no ar** (`docker compose up -d`) e bolão de exemplo semeado: `npm run dev` e conferir manualmente (ou via smoke) `GET /{slug}` → 200 com classificação; `/{slug}/regulamento` → 200; slug inexistente/RASCUNHO → 404. (Ajustar `prisma/smoke-temp.mts` se ainda existir.)
- [ ] **NÃO commitar.** Deixar tudo na working tree para o Adrian revisar visualmente no dev server.
