# Passe de Design da UI — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dar identidade visual coerente e profissional a toda a UI do admin (login + ~8 telas), sem alterar nenhuma funcionalidade, via tema MUI centralizado + componentes reutilizáveis.

**Architecture:** Trabalho de camada de apresentação. Um sistema de design é definido uma vez no tema MUI (`lib/theme.ts`: paleta, tipografia Inter, raios, sombras, overrides de componentes) e herdado por todas as telas. Padrões recorrentes (hero de prêmio, cartão de estatística, cabeçalho de página, chips semânticos, valor monetário) viram componentes em `components/`. As telas trocam elementos avulsos por esses componentes e recebem ajustes pontuais de `sx`. Lógica de domínio, Server Actions, queries e schema ficam intactos.

**Tech Stack:** Next.js 16 (App Router) · React 19 · MUI Material v9.2 + MUI X DataGrid v9.10 · Emotion 11 · `next/font` (Inter) · TypeScript · Vitest.

**Spec:** `docs/superpowers/specs/2026-07-21-passe-de-design-ui-design.md`

---

## ⚠️ Regras críticas deste projeto (LEIA ANTES DE COMEÇAR)

1. **NÃO FAZER COMMITS GIT.** Regra do dono do projeto: tudo fica na working tree para revisão; **nunca** `git add`/`git commit`/`git push`. Onde o fluxo TDD normalmente commitaria, este plano usa um **Checkpoint** (parar, deixar na working tree, aguardar revisão). Trabalhamos direto no branch atual `feat/fundacao-motor` — **sem worktree novo**.
2. **Este NÃO é o MUI/Next que você conhece** (ver `AGENTS.md`). Antes de escrever o tema (Task 1–2), confirme a API de `createTheme`/`components`/`styleOverrides`/`cssVariables` contra a versão instalada (`@mui/material` 9.2) — cheque os tipos em `node_modules/@mui/material/styles/` e, para Next, `node_modules/next/dist/docs/`. Heed deprecation notices.
3. **Validar SEMPRE em runtime**, não só no build. Gotcha conhecido: **nunca passar `component={Link}` a partir de um Server Component** (quebra em runtime; `tsc`/`build` não pegam). Se precisar de link com estilo MUI, faça dentro de um Client Component.
4. **Zero regressão funcional:** os 62 testes existentes seguem verdes; `npx tsc --noEmit` e `npm run build` limpos a cada task.
5. **Mudança é visual:** só há teste de unidade novo onde há **lógica pura** (Task 3, `formatBRL`). As demais tasks verificam por `tsc` + `build` + testes existentes + **inspeção visual em runtime**.

## Ambiente (pré-requisito, uma vez)

- [ ] Subir banco e app, semear o bolão de exemplo:

```bash
docker compose up -d
npx tsx prisma/seed-exemplo.mts   # idempotente; popula o bolão de exemplo
npm run dev                        # http://localhost:3000
```

- **Login:** `admin@boloes.local` / senha do `SEED_ADMIN_SENHA` no `.env` (ver handoff: `1234`).
- **Bolão de exemplo:** id `cmrsqc86d0001tbk0g0uyp1ge` (6 concursos, 12 cartelas, dados do cliente). URLs de verificação abaixo usam esse id.
- **Baseline:** rode `npm test` e confirme **62 passando** antes de tocar em qualquer coisa.

## Estrutura de arquivos

**Criar:**
- `lib/format.ts` — `formatBRL(n)` puro (consolida o `brl` triplicado). Testável.
- `lib/format.test.ts` — teste de `formatBRL`.
- `components/MoneyText.tsx` — renderiza valor BRL com `tabular-nums`.
- `components/StatusChip.tsx` — chip semântico (status do bolão + em dia/devendo).
- `components/AcertosBadge.tsx` — badge de nº de acertos (mais/menos pontos).
- `components/StatCard.tsx` — cartão rótulo+valor+sublinha (faixas e estatísticas).
- `components/PageHeader.tsx` — título + StatusChip + meta.
- `components/PrizeHero.tsx` — hero do prêmio (gradiente + valor dourado).

**Modificar:**
- `lib/theme.ts` — reescrito (tokens + overrides). Exporta `theme` e `SEMANTIC`.
- `app/layout.tsx` — carregar Inter via `next/font/google` (CSS variable).
- `app/admin/AdminShell.tsx` — sidebar com marca + rodapé usuário/Sair; topbar clara.
- `app/admin/boloes/[id]/BolaoTabs.tsx` — refino (herdado do tema; ajuste mínimo).
- `app/(auth)/login/page.tsx` — card de login com marca.
- `app/admin/BoloesList.tsx` — usar `StatusChip`.
- `app/admin/boloes/[id]/EncerrarBolao.tsx` — usar `StatusChip`.
- `app/admin/boloes/BolaoForm.tsx` — seções em `Paper`.
- `app/admin/boloes/[id]/cartelas/CartelasGrid.tsx`, `CamposCartela.tsx`, `GradeDezenas.tsx`, `cartelas/nova/CadastroRapido.tsx` — refino DataGrid/grade.
- `app/admin/boloes/[id]/concursos/ConcursosList.tsx`, `ConcursoForm.tsx` — refino.
- `app/admin/boloes/[id]/classificacao/Classificacao.tsx` — `StatCard` + `AcertosBadge` + `StatusChip`.
- `app/admin/boloes/[id]/pagamentos/PagamentosPainel.tsx`, `PagamentosDialog.tsx` — `StatCard` + `StatusChip` + `MoneyText`.
- `app/admin/boloes/[id]/fechamento/Fechamento.tsx` — `PrizeHero` + `StatCard` + `MoneyText`.

---

## Task 1: Fundação do tema — fonte Inter + tokens

**Files:**
- Modify: `app/layout.tsx`
- Modify: `lib/theme.ts`

- [ ] **Step 1: Ler a API antes de escrever**

Confira em `node_modules/@mui/material/styles/createTheme.d.ts` (ou `createThemeNoVars`/`createThemeWithVars`) que `cssVariables`, `palette`, `typography`, `shape` são aceitos na versão 9.2 (o tema atual já usa `cssVariables: true`, então a base é válida). Confirme `next/font/google` em `node_modules/next/dist/docs/` se houver dúvida.

- [ ] **Step 2: Carregar Inter no layout (CSS variable)**

Em `app/layout.tsx`, importar a fonte e expor a variável no `<html>`:

```tsx
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import ThemeRegistry from '@/lib/registry/ThemeRegistry';

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'Gerenciador de Bolões',
  description: 'Gestão de bolões da Mega-Sena',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={inter.variable}>
      <body>
        <ThemeRegistry>{children}</ThemeRegistry>
      </body>
    </html>
  );
}
```

- [ ] **Step 3: Reescrever os tokens do tema (sem overrides ainda)**

Em `lib/theme.ts`, substituir o conteúdo pelos tokens da direção aprovada. Exportar também `SEMANTIC` (cores de domínio usadas pelos componentes reutilizáveis):

```ts
'use client';

import { createTheme } from '@mui/material/styles';

// Direção "Confiança & Gestão" + hero de prêmio. Ver spec 2026-07-21-passe-de-design-ui.
const EMERALD = { main: '#047857', light: '#10b981', dark: '#065f46' };
const AMBER = { main: '#b45309', light: '#f59e0b' };
const SLATE = {
  900: '#0f172a', 700: '#334155', 500: '#64748b', 400: '#94a3b8',
  200: '#e2e8f0', 100: '#f1f5f9', 50: '#f8fafc',
};

/** Tokens semânticos de domínio (fora da paleta MUI), consumidos pelos componentes de `components/`. */
export const SEMANTIC = {
  emDia: { bg: '#ecfdf5', fg: '#047857' },
  devendo: { bg: '#fef3c7', fg: '#b45309' },
  acertosAlto: { bg: '#ecfdf5', fg: '#047857' },
  acertosBaixo: { bg: '#fef3c7', fg: '#b45309' },
  hero: {
    gradient: 'linear-gradient(135deg, #059669 0%, #064e3b 100%)',
    valor: '#fbbf24',
    label: '#a7f3d0',
    sub: '#d1fae5',
  },
  cardShadow: '0 1px 2px rgba(15,23,42,.04)',
  cardShadowHover: '0 4px 12px rgba(15,23,42,.08)',
} as const;

export const theme = createTheme({
  cssVariables: true,
  palette: {
    primary: { main: EMERALD.main, light: EMERALD.light, dark: EMERALD.dark, contrastText: '#ffffff' },
    secondary: { main: AMBER.main, light: AMBER.light, contrastText: '#ffffff' },
    success: { main: EMERALD.main, contrastText: '#ffffff' },
    text: { primary: SLATE[900], secondary: SLATE[500] },
    divider: SLATE[200],
    background: { default: SLATE[100], paper: '#ffffff' },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: 'var(--font-inter), system-ui, -apple-system, sans-serif',
    h4: { fontWeight: 800, letterSpacing: '-0.02em' },
    h5: { fontWeight: 700, letterSpacing: '-0.02em' },
    h6: { fontWeight: 700 },
    subtitle2: { fontWeight: 600 },
    button: { fontWeight: 600 },
  },
});
```

- [ ] **Step 4: Aplicar fundo do app**

Confirme que `background.default` (`#f1f5f9`) aparece atrás do conteúdo. `CssBaseline` (já em `ThemeRegistry`) aplica `background.default` no body — nada a mudar, só verificar. **`lib/registry/ThemeRegistry.tsx` não precisa de alteração** (a fonte entra via `--font-inter` no `<html>` pelo layout, e o `ThemeProvider`/`CssBaseline` já estão montados) — apesar de o spec §7 pedir para "conferir", basta esta verificação.

- [ ] **Step 5: Verificar**

```bash
npx tsc --noEmit
npm run build
npm test          # 62 verdes
```

Runtime: abrir `http://localhost:3000/admin` (logado). Esperado: fonte **Inter** (não Roboto), fundo levemente cinza-azulado, verde mais profundo. Layout ainda "cru" (overrides vêm na Task 2) — ok.

- [ ] **Step 6: Checkpoint** — deixar na working tree para revisão. **Não commitar.**

---

## Task 2: Overrides de componentes MUI no tema

**Files:**
- Modify: `lib/theme.ts` (adicionar a chave `components` ao `createTheme`)

- [ ] **Step 1: Adicionar os overrides**

Acrescentar a propriedade `components` ao objeto passado para `createTheme` (mesmo objeto da Task 1):

```ts
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { textTransform: 'none', borderRadius: 8 } },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
        outlined: { borderColor: SLATE[200] },
      },
    },
    MuiCard: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: {
        root: {
          borderColor: SLATE[200],
          borderRadius: 12,
          boxShadow: SEMANTIC.cardShadow,
        },
      },
    },
    MuiAppBar: {
      defaultProps: { elevation: 0, color: 'inherit' },
      styleOverrides: {
        root: {
          backgroundColor: '#ffffff',
          color: SLATE[900],
          borderBottom: `1px solid ${SLATE[200]}`,
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: { backgroundColor: '#ffffff', borderRight: `1px solid ${SLATE[200]}` },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          marginInline: 8,
          '&.Mui-selected': {
            backgroundColor: SEMANTIC.emDia.bg,
            color: SEMANTIC.emDia.fg,
            '&:hover': { backgroundColor: SEMANTIC.emDia.bg },
          },
        },
      },
    },
    MuiTab: {
      styleOverrides: { root: { textTransform: 'none', fontWeight: 600 } },
    },
    MuiOutlinedInput: {
      styleOverrides: { root: { borderRadius: 10 } },
    },
    MuiChip: {
      styleOverrides: { root: { fontWeight: 600 } },
    },
    MuiDataGrid: {
      styleOverrides: {
        root: { border: `1px solid ${SLATE[200]}`, borderRadius: 12 },
        columnHeaders: { backgroundColor: SLATE[50] },
      },
    },
  },
```

> **Nota:** `MuiDataGrid` no theme requer o módulo de tipos do `@mui/x-data-grid`. Se o TypeScript reclamar da chave `MuiDataGrid`, adicione `import type {} from '@mui/x-data-grid/themeAugmentation';` no topo de `lib/theme.ts`. Confirme o caminho exato do themeAugmentation na v9.10 dentro de `node_modules/@mui/x-data-grid/`.

- [ ] **Step 2: Verificar**

```bash
npx tsc --noEmit
npm run build
npm test
```

Runtime: `http://localhost:3000/admin`. Esperado: AppBar branca com borda (não mais verde sólido), botões sem sombra e sem CAIXA ALTA, cards com borda suave, item ativo do menu em verde claro, abas do bolão com aba ativa em verde.

- [ ] **Step 3: Checkpoint** — não commitar.

---

## Task 3: `formatBRL` (TDD) + `MoneyText` — consolidar o `brl` duplicado

**Files:**
- Create: `lib/format.ts`, `lib/format.test.ts`
- Create: `components/MoneyText.tsx`
- Modify: `PagamentosDialog.tsx:25`, `PagamentosPainel.tsx:27`, `Fechamento.tsx:19` (remover `const brl` local; importar)

- [ ] **Step 1: Escrever o teste que falha**

`lib/format.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { formatBRL } from './format';

describe('formatBRL', () => {
  it('formata inteiros com símbolo e duas casas', () => {
    expect(formatBRL(26000)).toBe('R$ 26.000,00');
  });
  it('formata centavos', () => {
    expect(formatBRL(2300.5)).toBe('R$ 2.300,50');
  });
  it('formata zero', () => {
    expect(formatBRL(0)).toBe('R$ 0,00');
  });
});
```

> ` ` é o espaço não-quebrável que o `Intl` do Node insere entre `R$` e o número. Se o runner divergir do runtime, ajuste a asserção ao valor real observado — o objetivo é travar o comportamento, não a codificação do espaço.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run lib/format.test.ts`
Expected: FAIL (`formatBRL` não existe).

- [ ] **Step 3: Implementar**

`lib/format.ts`:

```ts
const brlFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** Formata um número como Real brasileiro (ex.: 26000 → "R$ 26.000,00"). */
export function formatBRL(n: number): string {
  return brlFormatter.format(n);
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run lib/format.test.ts` → PASS. Depois `npm test` → **65 verdes** (62 + 3).

- [ ] **Step 5: Criar `MoneyText`**

`components/MoneyText.tsx`:

```tsx
import Box from '@mui/material/Box';
import type { SxProps, Theme } from '@mui/material/styles';
import { formatBRL } from '@/lib/format';

export default function MoneyText({ valor, sx }: { valor: number; sx?: SxProps<Theme> }) {
  return (
    <Box component="span" sx={{ fontVariantNumeric: 'tabular-nums', ...sx }}>
      {formatBRL(valor)}
    </Box>
  );
}
```

- [ ] **Step 6: Substituir os `brl` locais**

Em `PagamentosDialog.tsx`, `PagamentosPainel.tsx`, `Fechamento.tsx`: remover a linha `const brl = (n: number) => ...` e trocar as chamadas `brl(x)` por `formatBRL(x)` (importando de `@/lib/format`) — ou por `<MoneyText valor={x} />` onde já é JSX e faz sentido o alinhamento tabular (valores em tabela). Manter a menor mudança que remove a duplicação.

- [ ] **Step 7: Verificar**

```bash
npx tsc --noEmit
npm run build
npm test          # 65 verdes
```

Runtime: aba Pagamentos e Fechamento do bolão de exemplo — valores idênticos aos de antes.

- [ ] **Step 8: Checkpoint** — não commitar.

---

## Task 4: `StatusChip` + `AcertosBadge`

**Files:**
- Create: `components/StatusChip.tsx`, `components/AcertosBadge.tsx`
- Modify: `BoloesList.tsx:53`, `EncerrarBolao.tsx:35`, `Classificacao.tsx:76,79`, `PagamentosPainel.tsx:110`

- [ ] **Step 1: `StatusChip`**

Cobre dois usos: status do bolão (`RASCUNHO`/`ATIVO`/`ENCERRADO`) e pagamento (`emDia`). `components/StatusChip.tsx`:

```tsx
import Chip from '@mui/material/Chip';
import { SEMANTIC } from '@/lib/theme';

type Status = 'RASCUNHO' | 'ATIVO' | 'ENCERRADO';

const STATUS_LABEL: Record<Status, string> = {
  RASCUNHO: 'Rascunho', ATIVO: 'Ativo', ENCERRADO: 'Encerrado',
};

export function StatusBolao({ status }: { status: Status }) {
  const cor = status === 'ATIVO' ? SEMANTIC.emDia : status === 'ENCERRADO' ? SEMANTIC.devendo : null;
  return (
    <Chip
      label={STATUS_LABEL[status] ?? status}
      size="small"
      sx={cor ? { bgcolor: cor.bg, color: cor.fg } : undefined}
    />
  );
}

export function StatusPagamento({ emDia }: { emDia: boolean }) {
  const cor = emDia ? SEMANTIC.emDia : SEMANTIC.devendo;
  return <Chip label={emDia ? 'Em dia' : 'Devendo'} size="small" sx={{ bgcolor: cor.bg, color: cor.fg }} />;
}
```

> Confirme o tipo real do status do bolão no schema/queries (enum Prisma). Ajuste `Status` se os valores diferirem.

- [ ] **Step 2: `AcertosBadge`**

`components/AcertosBadge.tsx` — badge do nº de acertos, cor conforme líder de mais/menos pontos:

```tsx
import Box from '@mui/material/Box';
import { SEMANTIC } from '@/lib/theme';

export default function AcertosBadge({ acertos, destaque }: { acertos: number; destaque?: 'mais' | 'menos' }) {
  const cor = destaque === 'menos' ? SEMANTIC.acertosBaixo
    : destaque === 'mais' ? SEMANTIC.acertosAlto : null;
  return (
    <Box component="span" sx={{
      display: 'inline-block', minWidth: 24, textAlign: 'center', px: 1, py: '2px',
      borderRadius: 1.5, fontWeight: 700, fontVariantNumeric: 'tabular-nums',
      ...(cor ? { bgcolor: cor.bg, color: cor.fg } : { color: 'text.secondary' }),
    }}>
      {acertos}
    </Box>
  );
}
```

- [ ] **Step 3: Substituir usos**

- `BoloesList.tsx:53` e `EncerrarBolao.tsx:35` → `<StatusBolao status={...} />` (remover os mapas `CHIP`/`COR` locais).
- `Classificacao.tsx:76` e `PagamentosPainel.tsx:110` → `<StatusPagamento emDia={c.emDia} />`.
- `Classificacao.tsx:79` → `<AcertosBadge acertos={c.acertos} destaque={c.acertos === dados.maxAcertos ? 'mais' : c.acertos === dados.minAcertos ? 'menos' : undefined} />`. Confirme se `dados` expõe `minAcertos`; se não, use só `'mais'` para o máximo (mantendo o comportamento atual) e deixe os demais sem destaque.

- [ ] **Step 4: Verificar**

```bash
npx tsc --noEmit && npm run build && npm test   # 65 verdes
```

Runtime: `/admin` (lista de bolões), aba Classificação e Pagamentos do bolão de exemplo — chips com as novas cores; nada de comportamento muda.

- [ ] **Step 5: Checkpoint** — não commitar.

---

## Task 5: `StatCard` + `PageHeader` + `PrizeHero`

**Files:**
- Create: `components/StatCard.tsx`, `components/PageHeader.tsx`, `components/PrizeHero.tsx`

- [ ] **Step 1: `StatCard`** — `components/StatCard.tsx`:

```tsx
import Card from '@mui/material/Card';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

export default function StatCard({ label, valor, sub, corLabel }: {
  label: string; valor: React.ReactNode; sub?: React.ReactNode; corLabel?: string;
}) {
  return (
    <Card sx={{ p: 2 }}>
      <Typography sx={{ fontSize: '.7rem', fontWeight: 700, letterSpacing: '.06em', color: corLabel ?? 'text.secondary', textTransform: 'uppercase' }}>
        {label}
      </Typography>
      <Box sx={{ fontSize: '1.25rem', fontWeight: 800, color: 'text.primary', mt: .25, fontVariantNumeric: 'tabular-nums' }}>
        {valor}
      </Box>
      {sub && <Typography sx={{ fontSize: '.72rem', color: 'text.secondary', mt: .25 }}>{sub}</Typography>}
    </Card>
  );
}
```

- [ ] **Step 2: `PageHeader`** — `components/PageHeader.tsx`:

```tsx
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

export default function PageHeader({ titulo, chip, meta }: {
  titulo: string; chip?: React.ReactNode; meta?: React.ReactNode;
}) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <Typography variant="h5" component="h1">{titulo}</Typography>
        {chip}
      </Stack>
      {meta && <Box sx={{ color: 'text.secondary', fontSize: '.85rem' }}>{meta}</Box>}
    </Stack>
  );
}
```

- [ ] **Step 3: `PrizeHero`** — `components/PrizeHero.tsx`:

```tsx
import Box from '@mui/material/Box';
import { SEMANTIC } from '@/lib/theme';
import { formatBRL } from '@/lib/format';

export default function PrizeHero({ label, valor, situacao }: {
  label: string; valor: number; situacao?: string;
}) {
  return (
    <Box sx={{ position: 'relative', overflow: 'hidden', borderRadius: 3.5, p: 2.5, mb: 2, background: SEMANTIC.hero.gradient }}>
      <Box sx={{ position: 'absolute', right: 16, top: -8, fontSize: '3.4rem', opacity: .18 }}>✦</Box>
      <Box sx={{ fontSize: '.62rem', fontWeight: 700, letterSpacing: '.09em', color: SEMANTIC.hero.label }}>{label}</Box>
      <Box sx={{ fontSize: '2.1rem', fontWeight: 800, letterSpacing: '-.02em', mt: .5, color: SEMANTIC.hero.valor, fontVariantNumeric: 'tabular-nums', textShadow: '0 1px 8px rgba(251,191,36,.28)' }}>
        {formatBRL(valor)}
      </Box>
      {situacao && <Box sx={{ fontSize: '.7rem', color: SEMANTIC.hero.sub, mt: .5 }}>{situacao}</Box>}
    </Box>
  );
}
```

- [ ] **Step 4: Verificar** — `npx tsc --noEmit && npm run build`. (Componentes ainda não usados; só garantir que compilam. `npm test` segue 65.)

- [ ] **Step 5: Checkpoint** — não commitar.

---

## Task 6: Refinar `AdminShell` + `BolaoTabs`

**Files:**
- Modify: `app/admin/AdminShell.tsx`
- Modify: `app/admin/boloes/[id]/BolaoTabs.tsx`

- [ ] **Step 1: Sidebar com marca + rodapé** — em `AdminShell.tsx`, dentro do `conteudoDrawer`, adicionar acima da `List` um cabeçalho de marca (bloco "B" em gradiente + "Bolões") e, no rodapé do Drawer, o bloco de usuário + botão "Sair" (mover o `form action={logout}` da AppBar para cá, ou manter nos dois). Usar `SEMANTIC.hero.gradient` no quadradinho da marca. Manter a estrutura de `Drawer` permanente/temporário intacta (responsividade).

- [ ] **Step 2: Topbar** — a AppBar já ficou branca (Task 2). Trocar o `Typography` fixo "Gerenciador de Bolões" por um breadcrumb simples quando fizer sentido, ou manter o título. Manter o botão de menu (mobile) e o "Sair".

> Cuidado com o gotcha: `AdminShell` é Client Component (`'use client'`), então `component={Link}` é permitido aqui. Não introduza `component={Link}` em nenhum arquivo Server Component.

- [ ] **Step 3: `BolaoTabs`** — herdou o estilo do tema (Task 2). Ajuste mínimo se necessário (ex.: `sx` de container). Não precisa reescrever.

- [ ] **Step 4: Verificar** — `npx tsc --noEmit && npm run build && npm test`. Runtime: navegar `/admin`, `/admin/pontos-de-venda`, entrar no bolão de exemplo e circular pelas abas. Sidebar com marca, item ativo verde, usuário no rodapé; nada quebrado.

- [ ] **Step 5: Checkpoint** — não commitar.

---

## Task 7: Login

**Files:**
- Modify: `app/(auth)/login/page.tsx` (e o componente de formulário, se separado)

- [ ] **Step 1:** Envolver o formulário num `Card` centralizado (largura ~380px) sobre `background.default`, com a marca no topo (bloco "B" + "Gerenciador de Bolões"). Campos e botão herdam o tema. Se a página for Server Component com um form Client, mantenha essa separação; **não** passe `component={Link}` de server.

- [ ] **Step 2: Verificar** — `npx tsc --noEmit && npm run build`. Runtime: deslogar e abrir `/login`. Card centralizado, marca visível, login funciona (`admin@boloes.local`).

- [ ] **Step 3: Checkpoint** — não commitar.

---

## Task 8: Meus bolões (lista)

**Files:**
- Modify: `app/admin/BoloesList.tsx`

- [ ] **Step 1:** Aplicar `PageHeader` ("Meus bolões" + ação "Novo bolão" no `meta` ou ao lado). `StatusBolao` já entrou na Task 4. Deixar os itens da lista como `Card`/`ListItemButton` legíveis, com status e um resumo (nº de concursos/cartelas se disponível). Botão "Novo bolão" com destaque (`variant="contained"`).

- [ ] **Step 2: Verificar** — build + runtime `/admin`. Lista organizada, ação de criar destacada.

- [ ] **Step 3: Checkpoint** — não commitar.

---

## Task 9: Configuração do bolão

**Files:**
- Modify: `app/admin/boloes/BolaoForm.tsx`

- [ ] **Step 1:** Agrupar o formulário em seções visuais (`Card`/`Paper` com título): "Dados do bolão", "Faixas de prêmio", "Regulamento", "Link público". Usar `PageHeader` no topo com o nome do bolão + `StatusBolao`. Campos herdam o tema. Preservar toda a lógica (checkbox 2ª rodada, validação Zod, Server Actions).

- [ ] **Step 2: Verificar** — build + runtime: abrir Configuração do bolão de exemplo; criar/editar continua funcionando; valores monetários das faixas via `formatBRL`/`MoneyText` onde exibidos.

- [ ] **Step 3: Checkpoint** — não commitar.

---

## Task 10: Cartelas (DataGrid + grade + cadastro rápido)

**Files:**
- Modify: `CartelasGrid.tsx`, `CamposCartela.tsx`, `GradeDezenas.tsx`, `cartelas/nova/CadastroRapido.tsx`

- [ ] **Step 1:** DataGrid herda o tema (Task 2). Estilizar a **grade 1–60** (`GradeDezenas`): dezenas selecionadas em verde primário, não-selecionadas neutras, alvo de toque confortável no mobile. `PageHeader` na página de cartelas. Cadastro rápido com layout limpo (campos + grade lado a lado no desktop). Preservar o fluxo de teclado (Enter salva e abre a próxima) e a lógica.

- [ ] **Step 2: Verificar** — build + runtime: aba Cartelas do bolão de exemplo; DataGrid legível; abrir "Cadastrar cartelas", selecionar dezenas na grade, salvar. Confirme que **não** há `component={Link}` vindo de server (o botão de cadastro já foi movido p/ client num fix anterior — não regredir).

- [ ] **Step 3: Checkpoint** — não commitar.

---

## Task 11: Concursos

**Files:**
- Modify: `ConcursosList.tsx`, `ConcursoForm.tsx`

- [ ] **Step 1:** `PageHeader` + tabela/lista de concursos legível; `ConcursoForm` (nº, data, grade de dezenas) coerente com a grade de Cartelas. Preservar a confirmação de ações destrutivas e o recálculo.

- [ ] **Step 2: Verificar** — build + runtime: aba Concursos; lançar/editar concurso e ver o recálculo; grade coerente.

- [ ] **Step 3: Checkpoint** — não commitar.

---

## Task 12: Classificação

**Files:**
- Modify: `app/admin/boloes/[id]/classificacao/Classificacao.tsx`

- [ ] **Step 1:** Topo com `StatCard`s dos contadores (nº com 10, nº com 9, líderes mais/menos pontos). Destaques de mais/menos pontos. Lista completa com `AcertosBadge` e `StatusPagamento` (já entraram na Task 4). `PageHeader`.

- [ ] **Step 2: Verificar** — build + runtime: aba Classificação do bolão de exemplo. Confirme os números batendo com os dados do cliente (Willan = 8, Disk bebidas = 0). Nada de lógica muda.

- [ ] **Step 3: Checkpoint** — não commitar.

---

## Task 13: Pagamentos

**Files:**
- Modify: `PagamentosPainel.tsx`, `PagamentosDialog.tsx`

- [ ] **Step 1:** Totais (arrecadado geral / por ponto de venda) como `StatCard` (valores via `MoneyText`). Tabela por cartela com `StatusPagamento` e total pago. Filtros (em dia/devendo/PDV) em barra clara. Diálogo de registrar/excluir pagamento no novo estilo, preservando a **confirmação inline** do delete e a validação (`.max()`/try-catch). `PageHeader`.

- [ ] **Step 2: Verificar** — build + runtime: aba Pagamentos; registrar e excluir pagamento (com confirmação inline); totais e filtros corretos.

- [ ] **Step 3: Checkpoint** — não commitar.

---

## Task 14: Fechamento

**Files:**
- Modify: `app/admin/boloes/[id]/fechamento/Fechamento.tsx`

- [ ] **Step 1:** Aplicar a tela aprovada no mockup: `PrizeHero` para o prêmio **principal** (`TODAS_DEZENAS`), `StatCard` para as demais faixas (9 acertos, menos pontos), tabela de ganhadores/líderes com `AcertosBadge` e `MoneyText`. Botões de PDF no novo estilo. `PageHeader`. Preservar **toda** a lógica de rateio/apuração (truncamento, avisos de sem-sorteio / nenhuma em dia / faixa não reclamada, regra 50/50).

- [ ] **Step 2: Verificar** — build + runtime: aba Fechamento do bolão de exemplo. Hero com R$ 26.000 em dourado; faixas e ganhadores corretos; os avisos aparecem nos cenários certos; os 3 PDFs ainda geram (clicar nos botões).

- [ ] **Step 3: Checkpoint** — não commitar.

---

## Task 15: Verificação global e limpeza

**Files:** (varredura)

- [ ] **Step 1: Remover restos** — garantir que não sobrou nenhum `const brl` local nem mapas `CHIP`/`COR` de status duplicados; tudo aponta para `lib/format.ts` e `components/`.

- [ ] **Step 2: Suite completa**

```bash
npx tsc --noEmit     # limpo
npm run build        # limpo
npm test             # 65 verdes (62 originais + 3 de formatBRL)
```

- [ ] **Step 3: Revisão visual tela a tela** (logado, bolão de exemplo `cmrsqc86d0001tbk0g0uyp1ge`):
  - `/login` (deslogado) · `/admin` · `/admin/pontos-de-venda`
  - Bolão: Configuração · Cartelas (+ cadastro) · Concursos · Classificação · Pagamentos · Fechamento
  - Checar contraste AA das principais combinações (texto slate sobre claro; branco sobre verde; badges).
  - Conferir responsivo (janela estreita / mobile): drawer temporário abre, tabelas rolam.

- [ ] **Step 4: Checkpoint final** — deixar tudo na working tree. **Não commitar.** Reportar ao dono do projeto para revisão e, se quiser, um review com `superpowers:requesting-code-review`.

---

## Notas de execução

- **Ordem:** Tasks 1–5 são fundação (tema + biblioteca de componentes) e destravam as demais. 6–14 aplicam por tela e são bem independentes entre si — bons candidatos a subagentes paralelos **após** a Task 5, desde que cada um só toque nos arquivos da sua tela.
- **Se algo visual sair diferente do mockup:** a fonte de verdade são os tokens da §4 e os componentes; afinar vendo a tela real. Registrar dúvidas de layout para o dono decidir.
- **Nada de commit em nenhuma etapa.**
