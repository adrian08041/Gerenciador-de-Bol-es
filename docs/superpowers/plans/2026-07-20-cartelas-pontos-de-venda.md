# Cartelas + Pontos de Venda — Implementation Plan (Plano 4)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) ou superpowers:executing-plans para implementar tarefa a tarefa. Steps usam checkbox (`- [ ]`).
>
> **⚠️ REGRA DESTE PROJETO: NÃO fazer `git commit` nem `git add`.** Deixe tudo na working tree para o Adrian revisar e commitar. Nenhuma tarefa tem passo de commit — não adicione.

**Goal:** Dentro de um bolão, o organizador cadastra cartelas rapidamente (grade 1–60 clicável, "salvar e próxima"), lista/busca no DataGrid, edita e exclui (soft delete); e gerencia pontos de venda numa página dedicada.

**Architecture:** Lógica pura testável em `lib/cartelas/` e `lib/pontos-de-venda/` (Vitest). Validação Zod no servidor via factory `cartelaInputSchema(config)`. Mutações por Server Actions escopadas ao organizador da sessão; acesso via Prisma filtrando `ativa: true`. Acertos reaproveitam o motor `lib/bolao/`. Páginas server-component sob `app/admin/`, com componentes interativos (grade, DataGrid, formulários) como client — dados serializáveis descem como props (fronteira RSC).

**Tech Stack:** Next.js 16 (App Router, Server Actions), Prisma v6, Zod v4, MUI v9 + MUI X DataGrid (`@mui/x-data-grid`, já instalado), Vitest.

**Spec:** `docs/superpowers/specs/2026-07-20-cartelas-pontos-de-venda-design.md`.

---

## Contexto para quem executa

- Já existem (Planos 1–3, working tree, branch `feat/fundacao-motor`): motor `lib/bolao/` (`calcularAcertos(dezenas: number[], sorteadas: Set<number>): number` em `lib/bolao/acertos.ts`), Prisma v6 + `lib/db.ts`, auth (`obterSessao()` em `@/lib/auth/sessao` → `{ sub, nome } | null`, `sub` = id do organizador), middleware protegendo `/admin`, layout admin (`app/admin/AdminShell.tsx` com Drawer), CRUD de bolões (`lib/boloes/`, `app/admin/boloes/`).
- Entidades (ver `prisma/schema.prisma`): `Cartela` (`bolaoId`, `numero`, `nome`, `pontoDeVendaId?`, `dezenas Int[]`, `acertos`, `@@unique([bolaoId, numero])`), `PontoDeVenda` (do organizador, `onDelete: SetNull` em `Cartela.pontoDeVendaId`).
- **MUI v9:** em `Stack` use `sx={{ alignItems }}`; `TextField` usa `slotProps={{ htmlInput }}` (não `inputProps`). Evite `Grid`; use `Stack`/`Box`.
- **Pré-requisito de banco:** as Tasks a partir da **Task 3** precisam do **Docker/Postgres no ar** (`docker compose up -d`) — a migração adiciona o campo `ativa` e regenera o Prisma Client. Sem o campo, `tsc`/`build` das Tasks seguintes falham. Se o Docker não estiver disponível na Task 3, **pare e reporte NEEDS_CONTEXT** (as Tasks 1–2 podem ser feitas antes, sem banco).
- **Testes:** TDD para a lógica pura (`lib/*/schema.ts`). UI e Server Actions (tocam o banco) são verificadas por **build + runtime**, como nos Planos 2–3.

## File Structure

- `lib/cartelas/schema.ts` (+ `.test.ts`) — factory Zod `cartelaInputSchema(config)`, tipos, `achatarErrosCartela`.
- `lib/cartelas/queries.ts` — `listarCartelas`, `obterCartela`, `proximoNumero`.
- `lib/cartelas/actions.ts` — `criarCartela`, `atualizarCartela`, `excluirCartela`.
- `lib/pontos-de-venda/schema.ts` (+ `.test.ts`) — `pontoDeVendaSchema`.
- `lib/pontos-de-venda/queries.ts` — `listarPontosDeVenda`.
- `lib/pontos-de-venda/actions.ts` — `criarPontoDeVenda`, `atualizarPontoDeVenda`, `excluirPontoDeVenda`.
- `prisma/schema.prisma` — add `Cartela.ativa`. `lib/boloes/queries.ts` — `_count` filtra `ativa`.
- `app/admin/AdminShell.tsx` — add item "Pontos de venda" no Drawer.
- `app/admin/pontos-de-venda/{page.tsx,PontosDeVendaAdmin.tsx}` — CRUD de PDV.
- `app/admin/boloes/[id]/{layout.tsx,BolaoTabs.tsx}` — abas Configuração | Cartelas. `page.tsx` — remove título duplicado.
- `app/admin/boloes/[id]/cartelas/GradeDezenas.tsx` — grade reutilizável.
- `app/admin/boloes/[id]/cartelas/{page.tsx,CartelasGrid.tsx}` — lista (DataGrid).
- `app/admin/boloes/[id]/cartelas/nova/{page.tsx,CadastroRapido.tsx}` — cadastro rápido.
- `app/admin/boloes/[id]/cartelas/[cartelaId]/{page.tsx,EditarCartela.tsx}` — edição.

---

### Task 1: Validação de cartela (TDD)

REQUIRED SUB-SKILL: @superpowers:test-driven-development

**Files:** Create `lib/cartelas/schema.ts`, `lib/cartelas/schema.test.ts`. (Sem banco.)

- [ ] **Step 1: Teste que falha** — `lib/cartelas/schema.test.ts`

```ts
import { describe, it, expect } from 'vitest';
import { cartelaInputSchema } from './schema';

const config = { universoMin: 1, universoMax: 60, dezenasPorCartela: 10 };
const dezenasOk = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const base = { nome: 'Fulano', pontoDeVendaId: null, dezenas: dezenasOk };

describe('cartelaInputSchema', () => {
  it('aceita uma cartela válida', () => {
    expect(cartelaInputSchema(config).safeParse(base).success).toBe(true);
  });
  it('rejeita nome vazio', () => {
    expect(cartelaInputSchema(config).safeParse({ ...base, nome: '  ' }).success).toBe(false);
  });
  it('rejeita quantidade errada de dezenas', () => {
    expect(cartelaInputSchema(config).safeParse({ ...base, dezenas: [1, 2, 3] }).success).toBe(false);
  });
  it('rejeita dezena fora do universo', () => {
    expect(
      cartelaInputSchema(config).safeParse({ ...base, dezenas: [...dezenasOk.slice(0, 9), 61] }).success,
    ).toBe(false);
  });
  it('rejeita dezenas repetidas', () => {
    expect(
      cartelaInputSchema(config).safeParse({ ...base, dezenas: [1, 1, 2, 3, 4, 5, 6, 7, 8, 9] }).success,
    ).toBe(false);
  });
  it('respeita uma config não-padrão', () => {
    const cfg = { universoMin: 1, universoMax: 25, dezenasPorCartela: 5 };
    expect(cartelaInputSchema(cfg).safeParse({ ...base, dezenas: [1, 2, 3, 4, 5] }).success).toBe(true);
    expect(cartelaInputSchema(cfg).safeParse({ ...base, dezenas: [1, 2, 3, 4, 26] }).success).toBe(false);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npm test` → FALHA (import './schema').

- [ ] **Step 3: Implementar** — `lib/cartelas/schema.ts`

```ts
import { z } from 'zod';

export interface ConfigCartela {
  universoMin: number;
  universoMax: number;
  dezenasPorCartela: number;
}

/** Factory: as regras da cartela dependem da config numérica do bolão. */
export function cartelaInputSchema(config: ConfigCartela) {
  const { universoMin, universoMax, dezenasPorCartela } = config;
  return z.object({
    nome: z.string().trim().min(1, 'Informe o nome da cartela.'),
    pontoDeVendaId: z.string().min(1).nullable(),
    dezenas: z
      .array(z.number().int())
      .refine((ds) => ds.length === dezenasPorCartela, {
        message: `Selecione exatamente ${dezenasPorCartela} dezenas.`,
      })
      .refine((ds) => ds.every((d) => d >= universoMin && d <= universoMax), {
        message: `As dezenas devem estar entre ${universoMin} e ${universoMax}.`,
      })
      .refine((ds) => new Set(ds).size === ds.length, {
        message: 'Não repita dezenas.',
      }),
  });
}

export type CartelaInput = z.infer<ReturnType<typeof cartelaInputSchema>>;

/** Reduz um ZodError a um mapa campo -> primeira mensagem. */
export function achatarErrosCartela(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const chave = String(issue.path[0] ?? 'form');
    if (!out[chave]) out[chave] = issue.message;
  }
  return out;
}
```

- [ ] **Step 4: Rodar e ver passar** — `npm test`.

---

### Task 2: Validação de ponto de venda (TDD)

REQUIRED SUB-SKILL: @superpowers:test-driven-development

**Files:** Create `lib/pontos-de-venda/schema.ts`, `lib/pontos-de-venda/schema.test.ts`. (Sem banco.)

- [ ] **Step 1: Teste que falha** — `lib/pontos-de-venda/schema.test.ts`

```ts
import { describe, it, expect } from 'vitest';
import { pontoDeVendaSchema } from './schema';

describe('pontoDeVendaSchema', () => {
  it('aceita nome válido', () => {
    expect(pontoDeVendaSchema.safeParse({ nome: 'Bar Valmir' }).success).toBe(true);
  });
  it('faz trim do nome', () => {
    const r = pontoDeVendaSchema.safeParse({ nome: '  CP  ' });
    expect(r.success && r.data.nome).toBe('CP');
  });
  it('rejeita nome vazio', () => {
    expect(pontoDeVendaSchema.safeParse({ nome: '   ' }).success).toBe(false);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npm test`.

- [ ] **Step 3: Implementar** — `lib/pontos-de-venda/schema.ts`

```ts
import { z } from 'zod';

export const pontoDeVendaSchema = z.object({
  nome: z.string().trim().min(1, 'Informe o nome do ponto de venda.'),
});

export interface PontoDeVendaFormState {
  erro?: string;
}
```

- [ ] **Step 4: Rodar e ver passar** — `npm test`.

---

### Task 3: Schema Prisma — soft delete `ativa` (⚠️ precisa do Docker)

**Files:** Modify `prisma/schema.prisma`, `lib/boloes/queries.ts`. Create migration.

- [ ] **Step 1: Garantir o banco no ar** — `docker compose up -d && docker compose ps` (serviço `db` "Up"). Se `docker` não existir, **pare e reporte NEEDS_CONTEXT**.

- [ ] **Step 2: Adicionar o campo** em `prisma/schema.prisma`, no model `Cartela` (após `acertos`):

```prisma
  ativa          Boolean       @default(true) // soft delete: true = ativa; false = excluída
```

- [ ] **Step 3: Migrar e gerar o client**

```bash
npx prisma migrate dev --name cartela_ativa
npx prisma generate
```
Expected: cria `prisma/migrations/<ts>_cartela_ativa/`, aplica no banco, regenera o client com o campo `ativa`.

- [ ] **Step 4: Contagem só de ativas** — em `lib/boloes/queries.ts`, na função `listarBoloes`, trocar o `include`:

```ts
    include: { _count: { select: { cartelas: { where: { ativa: true } } } } },
```

- [ ] **Step 5: Type-check** — `npx tsc --noEmit` (sem erros).

---

### Task 4: Queries de cartelas e pontos de venda

**Files:** Create `lib/cartelas/queries.ts`, `lib/pontos-de-venda/queries.ts`.

- [ ] **Step 1: Criar `lib/cartelas/queries.ts`**

```ts
import { prisma } from '@/lib/db';

export function listarCartelas(bolaoId: string) {
  return prisma.cartela.findMany({
    where: { bolaoId, ativa: true },
    orderBy: { numero: 'asc' },
    include: { pontoDeVenda: { select: { nome: true } } },
  });
}

export function obterCartela(id: string, bolaoId: string) {
  return prisma.cartela.findFirst({ where: { id, bolaoId, ativa: true } });
}

/** Próximo número sequencial do bolão. Considera TODAS as cartelas (inclusive inativas)
 *  para nunca reciclar o número de uma excluída. */
export async function proximoNumero(bolaoId: string): Promise<number> {
  const agg = await prisma.cartela.aggregate({ where: { bolaoId }, _max: { numero: true } });
  return (agg._max.numero ?? 0) + 1;
}
```

- [ ] **Step 2: Criar `lib/pontos-de-venda/queries.ts`**

```ts
import { prisma } from '@/lib/db';

export function listarPontosDeVenda(organizadorId: string) {
  return prisma.pontoDeVenda.findMany({ where: { organizadorId }, orderBy: { nome: 'asc' } });
}
```

- [ ] **Step 3: Type-check** — `npx tsc --noEmit`.

---

### Task 5: Server Actions de ponto de venda

**Files:** Create `lib/pontos-de-venda/actions.ts`.

- [ ] **Step 1: Criar `lib/pontos-de-venda/actions.ts`**

```ts
'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { obterSessao } from '@/lib/auth/sessao';
import { pontoDeVendaSchema, type PontoDeVendaFormState } from './schema';

export async function criarPontoDeVenda(
  _prev: PontoDeVendaFormState,
  formData: FormData,
): Promise<PontoDeVendaFormState> {
  const sessao = await obterSessao();
  if (!sessao) redirect('/login');
  const parsed = pontoDeVendaSchema.safeParse({ nome: String(formData.get('nome') ?? '') });
  if (!parsed.success) return { erro: parsed.error.issues[0]?.message };
  await prisma.pontoDeVenda.create({ data: { nome: parsed.data.nome, organizadorId: sessao.sub } });
  revalidatePath('/admin/pontos-de-venda');
  return {};
}

export async function atualizarPontoDeVenda(id: string, formData: FormData): Promise<void> {
  const sessao = await obterSessao();
  if (!sessao) redirect('/login');
  const parsed = pontoDeVendaSchema.safeParse({ nome: String(formData.get('nome') ?? '') });
  if (!parsed.success) return;
  await prisma.pontoDeVenda.updateMany({
    where: { id, organizadorId: sessao.sub },
    data: { nome: parsed.data.nome },
  });
  revalidatePath('/admin/pontos-de-venda');
}

export async function excluirPontoDeVenda(id: string): Promise<void> {
  const sessao = await obterSessao();
  if (!sessao) redirect('/login');
  // hard delete: onDelete SetNull desvincula as cartelas (não as apaga).
  await prisma.pontoDeVenda.deleteMany({ where: { id, organizadorId: sessao.sub } });
  revalidatePath('/admin/pontos-de-venda');
}
```

- [ ] **Step 2: Type-check** — `npx tsc --noEmit`.

---

### Task 6: Página de pontos de venda + item no menu

**Files:** Create `app/admin/pontos-de-venda/page.tsx`, `app/admin/pontos-de-venda/PontosDeVendaAdmin.tsx`. Modify `app/admin/AdminShell.tsx`.

- [ ] **Step 1: Adicionar ao NAV** em `app/admin/AdminShell.tsx`:

```ts
const NAV = [
  { href: '/admin', label: 'Bolões' },
  { href: '/admin/pontos-de-venda', label: 'Pontos de venda' },
];
```

- [ ] **Step 2: Criar `app/admin/pontos-de-venda/page.tsx`** (server)

```tsx
import { obterSessao } from '@/lib/auth/sessao';
import { listarPontosDeVenda } from '@/lib/pontos-de-venda/queries';
import PontosDeVendaAdmin from './PontosDeVendaAdmin';

export default async function PontosDeVendaPage() {
  const sessao = await obterSessao();
  const pontos = sessao ? await listarPontosDeVenda(sessao.sub) : [];
  return <PontosDeVendaAdmin pontos={pontos.map((p) => ({ id: p.id, nome: p.nome }))} />;
}
```

- [ ] **Step 3: Criar `app/admin/pontos-de-venda/PontosDeVendaAdmin.tsx`** (client)

```tsx
'use client';

import * as React from 'react';
import { useActionState } from 'react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import IconButton from '@mui/material/IconButton';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DeleteIcon from '@mui/icons-material/Delete';
import {
  criarPontoDeVenda,
  atualizarPontoDeVenda,
  excluirPontoDeVenda,
} from '@/lib/pontos-de-venda/actions';
import type { PontoDeVendaFormState } from '@/lib/pontos-de-venda/schema';

interface PDV { id: string; nome: string; }

export default function PontosDeVendaAdmin({ pontos }: { pontos: PDV[] }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<PontoDeVendaFormState, FormData>(
    criarPontoDeVenda,
    {},
  );
  const [salvando, startTransition] = useTransition();
  const [alvo, setAlvo] = React.useState<PDV | null>(null);
  const formRef = React.useRef<HTMLFormElement>(null);

  React.useEffect(() => {
    if (!pending && !state.erro) formRef.current?.reset();
  }, [pending, state.erro]);

  function renomear(id: string, atual: string) {
    const nome = window.prompt('Novo nome do ponto de venda:', atual);
    if (nome == null) return;
    const fd = new FormData();
    fd.set('nome', nome);
    startTransition(async () => {
      await atualizarPontoDeVenda(id, fd);
      router.refresh();
    });
  }

  function confirmarExclusao() {
    if (!alvo) return;
    startTransition(async () => {
      await excluirPontoDeVenda(alvo.id);
      setAlvo(null);
      router.refresh();
    });
  }

  return (
    <Stack spacing={3} sx={{ maxWidth: 560 }}>
      <Typography variant="h4" component="h1">Pontos de venda</Typography>

      <form action={formAction} ref={formRef}>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
          <TextField name="nome" label="Novo ponto de venda" required fullWidth
            error={!!state.erro} helperText={state.erro} />
          <Button type="submit" variant="contained" disabled={pending}>Adicionar</Button>
        </Stack>
      </form>

      {pontos.length === 0 ? (
        <Typography color="text.secondary">Nenhum ponto de venda ainda.</Typography>
      ) : (
        <List>
          {pontos.map((p) => (
            <ListItem
              key={p.id}
              secondaryAction={
                <>
                  <Button size="small" onClick={() => renomear(p.id, p.nome)} disabled={salvando}>
                    Renomear
                  </Button>
                  <IconButton edge="end" aria-label="Excluir" onClick={() => setAlvo(p)} disabled={salvando}>
                    <DeleteIcon />
                  </IconButton>
                </>
              }
            >
              <ListItemText primary={p.nome} />
            </ListItem>
          ))}
        </List>
      )}

      <Dialog open={!!alvo} onClose={() => setAlvo(null)}>
        <DialogTitle>Excluir o ponto de venda {alvo?.nome}?</DialogTitle>
        <DialogActions>
          <Button onClick={() => setAlvo(null)}>Cancelar</Button>
          <Button color="error" onClick={confirmarExclusao} disabled={salvando}>Excluir</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
```
> Nota: `window.prompt` é suficiente para o "mínimo" de renomear. A exclusão usa um `Dialog` do MUI para confirmar (spec §10) — não use `window.confirm`, que bloqueia. Excluir só desvincula as cartelas (`SetNull`).

- [ ] **Step 4: Verificar build** — `npm run build` (compila; rota `/admin/pontos-de-venda`).

---

### Task 7: Server Actions de cartela

**Files:** Create `lib/cartelas/actions.ts`.

- [ ] **Step 1: Criar `lib/cartelas/actions.ts`**

```ts
'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { obterSessao } from '@/lib/auth/sessao';
import { calcularAcertos } from '@/lib/bolao/acertos';
import { cartelaInputSchema, achatarErrosCartela, type ConfigCartela } from './schema';
import { proximoNumero } from './queries';

export interface CartelaInputData {
  bolaoId: string;
  nome: string;
  pontoDeVendaId: string | null;
  dezenas: number[];
}

export interface CartelaResult {
  ok: boolean;
  numero?: number;
  erros?: Record<string, string>;
  mensagem?: string;
}

async function bolaoDoOrganizador(bolaoId: string, organizadorId: string) {
  return prisma.bolao.findFirst({ where: { id: bolaoId, organizadorId } });
}

export async function criarCartela(input: CartelaInputData): Promise<CartelaResult> {
  const sessao = await obterSessao();
  if (!sessao) redirect('/login');

  const bolao = await bolaoDoOrganizador(input.bolaoId, sessao.sub);
  if (!bolao) return { ok: false, mensagem: 'Bolão não encontrado.' };

  const config: ConfigCartela = {
    universoMin: bolao.universoMin,
    universoMax: bolao.universoMax,
    dezenasPorCartela: bolao.dezenasPorCartela,
  };
  const parsed = cartelaInputSchema(config).safeParse({
    nome: input.nome,
    pontoDeVendaId: input.pontoDeVendaId,
    dezenas: input.dezenas,
  });
  if (!parsed.success) return { ok: false, erros: achatarErrosCartela(parsed.error) };
  const d = parsed.data;

  // Garante que o ponto de venda escolhido pertence ao organizador da sessão.
  if (d.pontoDeVendaId) {
    const pdv = await prisma.pontoDeVenda.findFirst({
      where: { id: d.pontoDeVendaId, organizadorId: sessao.sub },
    });
    if (!pdv) return { ok: false, mensagem: 'Ponto de venda inválido.' };
  }

  const acertos = calcularAcertos(d.dezenas, new Set(bolao.dezenasSorteadas));

  // Número automático no servidor, com retry se o índice único colidir (corrida entre abas).
  for (let tentativa = 0; tentativa < 5; tentativa += 1) {
    const numero = await proximoNumero(input.bolaoId);
    try {
      await prisma.cartela.create({
        data: {
          bolaoId: input.bolaoId,
          numero,
          nome: d.nome,
          pontoDeVendaId: d.pontoDeVendaId,
          dezenas: d.dezenas,
          acertos,
        },
      });
      revalidatePath(`/admin/boloes/${input.bolaoId}/cartelas`);
      return { ok: true, numero };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') continue;
      throw e;
    }
  }
  return { ok: false, mensagem: 'Não foi possível gerar o número da cartela. Tente de novo.' };
}

export async function atualizarCartela(
  id: string,
  input: CartelaInputData,
): Promise<CartelaResult> {
  const sessao = await obterSessao();
  if (!sessao) redirect('/login');

  const bolao = await bolaoDoOrganizador(input.bolaoId, sessao.sub);
  if (!bolao) return { ok: false, mensagem: 'Bolão não encontrado.' };
  const existente = await prisma.cartela.findFirst({
    where: { id, bolaoId: input.bolaoId, ativa: true },
  });
  if (!existente) return { ok: false, mensagem: 'Cartela não encontrada.' };

  const config: ConfigCartela = {
    universoMin: bolao.universoMin,
    universoMax: bolao.universoMax,
    dezenasPorCartela: bolao.dezenasPorCartela,
  };
  const parsed = cartelaInputSchema(config).safeParse({
    nome: input.nome,
    pontoDeVendaId: input.pontoDeVendaId,
    dezenas: input.dezenas,
  });
  if (!parsed.success) return { ok: false, erros: achatarErrosCartela(parsed.error) };
  const d = parsed.data;

  // Garante que o ponto de venda escolhido pertence ao organizador da sessão.
  if (d.pontoDeVendaId) {
    const pdv = await prisma.pontoDeVenda.findFirst({
      where: { id: d.pontoDeVendaId, organizadorId: sessao.sub },
    });
    if (!pdv) return { ok: false, mensagem: 'Ponto de venda inválido.' };
  }

  const acertos = calcularAcertos(d.dezenas, new Set(bolao.dezenasSorteadas));

  await prisma.cartela.update({
    where: { id },
    data: { nome: d.nome, pontoDeVendaId: d.pontoDeVendaId, dezenas: d.dezenas, acertos },
  });
  revalidatePath(`/admin/boloes/${input.bolaoId}/cartelas`);
  return { ok: true, numero: existente.numero };
}

export async function excluirCartela(id: string, bolaoId: string): Promise<void> {
  const sessao = await obterSessao();
  if (!sessao) redirect('/login');
  const bolao = await bolaoDoOrganizador(bolaoId, sessao.sub);
  if (!bolao) return;
  await prisma.cartela.updateMany({ where: { id, bolaoId }, data: { ativa: false } });
  revalidatePath(`/admin/boloes/${bolaoId}/cartelas`);
}
```

- [ ] **Step 2: Type-check** — `npx tsc --noEmit`.

---

### Task 8: Componente GradeDezenas (grade clicável)

**Files:** Create `app/admin/boloes/[id]/cartelas/GradeDezenas.tsx`.

- [ ] **Step 1: Criar `GradeDezenas.tsx`** (client)

```tsx
'use client';

import Box from '@mui/material/Box';
import ToggleButton from '@mui/material/ToggleButton';
import Typography from '@mui/material/Typography';

export default function GradeDezenas({
  universoMin,
  universoMax,
  dezenasPorCartela,
  value,
  onChange,
}: {
  universoMin: number;
  universoMax: number;
  dezenasPorCartela: number;
  value: number[];
  onChange: (next: number[]) => void;
}) {
  const numeros = Array.from({ length: universoMax - universoMin + 1 }, (_, i) => universoMin + i);
  const selecionadas = new Set(value);
  const completo = value.length === dezenasPorCartela;

  function alternar(n: number) {
    if (selecionadas.has(n)) {
      onChange(value.filter((x) => x !== n));
    } else if (value.length < dezenasPorCartela) {
      onChange([...value, n].sort((a, b) => a - b));
    }
  }

  return (
    <Box>
      <Typography
        variant="body2"
        sx={{ mb: 1 }}
        color={completo ? 'success.main' : 'text.secondary'}
      >
        {value.length}/{dezenasPorCartela} dezenas
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 0.5 }}>
        {numeros.map((n) => (
          <ToggleButton
            key={n}
            value={n}
            selected={selecionadas.has(n)}
            onChange={() => alternar(n)}
            size="small"
            aria-pressed={selecionadas.has(n)}
            sx={{ minWidth: 0, py: 0.5 }}
          >
            {String(n).padStart(2, '0')}
          </ToggleButton>
        ))}
      </Box>
    </Box>
  );
}
```

- [ ] **Step 2: Verificar build** — `npm run build` (o componente ainda não é usado por nenhuma rota; só deve compilar).

---

### Task 9: Abas do bolão (Configuração | Cartelas)

**Files:** Create `app/admin/boloes/[id]/layout.tsx`, `app/admin/boloes/[id]/BolaoTabs.tsx`. Modify `app/admin/boloes/[id]/page.tsx`.

- [ ] **Step 1: Criar `app/admin/boloes/[id]/BolaoTabs.tsx`** (client)

```tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';

export default function BolaoTabs({ id }: { id: string }) {
  const pathname = usePathname();
  const base = `/admin/boloes/${id}`;
  const valor = pathname.startsWith(`${base}/cartelas`) ? 'cartelas' : 'config';
  return (
    <Tabs value={valor}>
      <Tab label="Configuração" value="config" component={Link} href={base} />
      <Tab label="Cartelas" value="cartelas" component={Link} href={`${base}/cartelas`} />
    </Tabs>
  );
}
```

- [ ] **Step 2: Criar `app/admin/boloes/[id]/layout.tsx`** (server)

```tsx
import { notFound } from 'next/navigation';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { obterSessao } from '@/lib/auth/sessao';
import { prisma } from '@/lib/db';
import BolaoTabs from './BolaoTabs';

export default async function BolaoLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const sessao = await obterSessao();
  const bolao = sessao
    ? await prisma.bolao.findFirst({ where: { id, organizadorId: sessao.sub }, select: { nome: true } })
    : null;
  if (!bolao) notFound();

  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1">{bolao.nome}</Typography>
      <BolaoTabs id={id} />
      {children}
    </Stack>
  );
}
```

- [ ] **Step 3: Ajustar `app/admin/boloes/[id]/page.tsx`** — remover o `<Typography variant="h4">Editar bolão</Typography>` (o título agora vem do layout) e o `Stack` externo, deixando o `BolaoForm` como conteúdo da aba; **remova também os imports agora não usados** (`Stack`, `Typography`). O restante (busca do bolão, `notFound`, montagem de `valores`) permanece. Resultado do return:

```tsx
  return <BolaoForm action={acao} valores={valores} submitLabel="Salvar alterações" />;
```

- [ ] **Step 4: Verificar build** — `npm run build` e abrir `/admin/boloes/<id>` em runtime: deve mostrar nome + abas, aba "Configuração" ativa com o formulário.

---

### Task 10: Lista de cartelas (DataGrid)

**Files:** Create `app/admin/boloes/[id]/cartelas/page.tsx`, `app/admin/boloes/[id]/cartelas/CartelasGrid.tsx`.

- [ ] **Step 1: Criar `app/admin/boloes/[id]/cartelas/page.tsx`** (server)

```tsx
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import { obterSessao } from '@/lib/auth/sessao';
import { prisma } from '@/lib/db';
import { listarCartelas } from '@/lib/cartelas/queries';
import CartelasGrid from './CartelasGrid';

export default async function CartelasPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sessao = await obterSessao();
  const bolao = sessao
    ? await prisma.bolao.findFirst({ where: { id, organizadorId: sessao.sub }, select: { id: true } })
    : null;
  if (!bolao) notFound();

  const cartelas = await listarCartelas(id);
  const rows = cartelas.map((c) => ({
    id: c.id,
    numero: c.numero,
    nome: c.nome,
    ponto: c.pontoDeVenda?.nome ?? '—',
    dezenas: c.dezenas.map((d) => String(d).padStart(2, '0')).join(' '),
    acertos: c.acertos,
  }));

  return (
    <Stack spacing={2}>
      <Button
        component={Link}
        href={`/admin/boloes/${id}/cartelas/nova`}
        variant="contained"
        sx={{ alignSelf: 'flex-start' }}
      >
        Cadastrar cartelas
      </Button>
      <CartelasGrid bolaoId={id} rows={rows} />
    </Stack>
  );
}
```

- [ ] **Step 2: Criar `app/admin/boloes/[id]/cartelas/CartelasGrid.tsx`** (client)

```tsx
'use client';

import * as React from 'react';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { excluirCartela } from '@/lib/cartelas/actions';

interface Row {
  id: string; numero: number; nome: string; ponto: string; dezenas: string; acertos: number;
}

export default function CartelasGrid({ bolaoId, rows }: { bolaoId: string; rows: Row[] }) {
  const router = useRouter();
  const [busca, setBusca] = React.useState('');
  const [alvo, setAlvo] = React.useState<Row | null>(null);
  const [pending, startTransition] = useTransition();

  const q = busca.trim().toLowerCase();
  const filtradas = q
    ? rows.filter((r) => r.nome.toLowerCase().includes(q) || String(r.numero).includes(q))
    : rows;

  const columns: GridColDef<Row>[] = [
    { field: 'numero', headerName: 'Nº', width: 70 },
    { field: 'nome', headerName: 'Nome', flex: 1, minWidth: 160 },
    { field: 'ponto', headerName: 'Ponto de venda', width: 170 },
    { field: 'dezenas', headerName: 'Dezenas', flex: 1, minWidth: 220, sortable: false },
    { field: 'acertos', headerName: 'Acertos', width: 90 },
    {
      field: 'acoes',
      headerName: '',
      width: 100,
      sortable: false,
      filterable: false,
      renderCell: (p) => (
        <>
          <IconButton
            size="small"
            aria-label="Editar"
            onClick={() => router.push(`/admin/boloes/${bolaoId}/cartelas/${p.row.id}`)}
          >
            <EditIcon fontSize="small" />
          </IconButton>
          <IconButton size="small" aria-label="Excluir" onClick={() => setAlvo(p.row)}>
            <DeleteIcon fontSize="small" />
          </IconButton>
        </>
      ),
    },
  ];

  function confirmar() {
    if (!alvo) return;
    startTransition(async () => {
      await excluirCartela(alvo.id, bolaoId);
      setAlvo(null);
      router.refresh();
    });
  }

  return (
    <Stack spacing={2}>
      <TextField
        label="Buscar por nome ou número"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        size="small"
        sx={{ maxWidth: 320 }}
      />
      <Box sx={{ height: 600, width: '100%' }}>
        <DataGrid
          rows={filtradas}
          columns={columns}
          pageSizeOptions={[25, 50, 100]}
          initialState={{ pagination: { paginationModel: { pageSize: 25 } } }}
          disableRowSelectionOnClick
        />
      </Box>
      <Dialog open={!!alvo} onClose={() => setAlvo(null)}>
        <DialogTitle>Excluir a cartela {alvo?.numero} ({alvo?.nome})?</DialogTitle>
        <DialogActions>
          <Button onClick={() => setAlvo(null)}>Cancelar</Button>
          <Button color="error" onClick={confirmar} disabled={pending}>Excluir</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
```
> Nota MUI X v9: usamos altura fixa (`Box height: 600`) em vez de `autoHeight`, e busca própria (filtro nas rows) em vez de depender da API de toolbar/quick-filter — mais robusto entre versões.

- [ ] **Step 3: Verificar build + runtime** — `npm run build`; abrir `/admin/boloes/<id>/cartelas` (aba Cartelas ativa, grid vazio com "Cadastrar cartelas").

---

### Task 11: Cadastro rápido

**Files:** Create `app/admin/boloes/[id]/cartelas/nova/page.tsx`, `app/admin/boloes/[id]/cartelas/nova/CadastroRapido.tsx`.

- [ ] **Step 1: Criar `nova/page.tsx`** (server)

```tsx
import { notFound } from 'next/navigation';
import { obterSessao } from '@/lib/auth/sessao';
import { prisma } from '@/lib/db';
import { proximoNumero } from '@/lib/cartelas/queries';
import { listarPontosDeVenda } from '@/lib/pontos-de-venda/queries';
import CadastroRapido from './CadastroRapido';

export default async function NovaCartelaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sessao = await obterSessao();
  const bolao = sessao
    ? await prisma.bolao.findFirst({ where: { id, organizadorId: sessao.sub } })
    : null;
  if (!bolao) notFound();

  const [pontos, numero] = await Promise.all([
    listarPontosDeVenda(sessao!.sub),
    proximoNumero(id),
  ]);

  return (
    <CadastroRapido
      bolaoId={id}
      numeroInicial={numero}
      config={{
        universoMin: bolao.universoMin,
        universoMax: bolao.universoMax,
        dezenasPorCartela: bolao.dezenasPorCartela,
      }}
      pontos={pontos.map((p) => ({ id: p.id, nome: p.nome }))}
    />
  );
}
```

- [ ] **Step 2: Criar `nova/CadastroRapido.tsx`** (client)

```tsx
'use client';

import * as React from 'react';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import GradeDezenas from '../GradeDezenas';
import { cartelaInputSchema, type ConfigCartela } from '@/lib/cartelas/schema';
import { criarCartela } from '@/lib/cartelas/actions';

interface PDV { id: string; nome: string; }

export default function CadastroRapido({
  bolaoId,
  numeroInicial,
  config,
  pontos,
}: {
  bolaoId: string;
  numeroInicial: number;
  config: ConfigCartela;
  pontos: PDV[];
}) {
  const router = useRouter();
  const [numero, setNumero] = React.useState(numeroInicial);
  const [nome, setNome] = React.useState('');
  const [pontoDeVendaId, setPontoDeVendaId] = React.useState('');
  const [dezenas, setDezenas] = React.useState<number[]>([]);
  const [erro, setErro] = React.useState<string | null>(null);
  const [total, setTotal] = React.useState(0);
  const [pending, startTransition] = useTransition();
  const nomeRef = React.useRef<HTMLInputElement>(null);

  const valido = cartelaInputSchema(config).safeParse({
    nome,
    pontoDeVendaId: pontoDeVendaId || null,
    dezenas,
  }).success;

  function salvar(sair: boolean) {
    setErro(null);
    startTransition(async () => {
      const r = await criarCartela({ bolaoId, nome, pontoDeVendaId: pontoDeVendaId || null, dezenas });
      if (!r.ok) {
        setErro(r.mensagem ?? Object.values(r.erros ?? {})[0] ?? 'Erro ao salvar.');
        return;
      }
      setTotal((t) => t + 1);
      if (sair) {
        router.push(`/admin/boloes/${bolaoId}/cartelas`);
        router.refresh();
        return;
      }
      setNome('');
      setDezenas([]);
      setNumero((r.numero ?? numero) + 1);
      nomeRef.current?.focus();
    });
  }

  return (
    <Stack
      spacing={2}
      sx={{ maxWidth: 560 }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && valido && !pending) {
          e.preventDefault();
          salvar(false);
        }
      }}
    >
      <Typography variant="subtitle1">
        Cartela nº {numero}{total > 0 ? ` · ${total} cadastrada(s) nesta sessão` : ''}
      </Typography>
      {erro && <Alert severity="error">{erro}</Alert>}

      <TextField inputRef={nomeRef} label="Nome" value={nome} onChange={(e) => setNome(e.target.value)} autoFocus fullWidth />
      <TextField select label="Ponto de venda" value={pontoDeVendaId} onChange={(e) => setPontoDeVendaId(e.target.value)} fullWidth>
        <MenuItem value="">(nenhum)</MenuItem>
        {pontos.map((p) => (
          <MenuItem key={p.id} value={p.id}>{p.nome}</MenuItem>
        ))}
      </TextField>

      <GradeDezenas {...config} value={dezenas} onChange={setDezenas} />

      <Stack direction="row" spacing={2}>
        <Button variant="contained" disabled={!valido || pending} onClick={() => salvar(false)}>
          Salvar e próxima
        </Button>
        <Button variant="outlined" disabled={!valido || pending} onClick={() => salvar(true)}>
          Salvar e sair
        </Button>
      </Stack>
    </Stack>
  );
}
```

- [ ] **Step 3: Verificar build + runtime** — cadastrar 2–3 cartelas em sequência (grade → "Salvar e próxima"), confirmar que o número incrementa, o ponto de venda é mantido, o foco volta ao nome e o Enter salva. Depois "Salvar e sair" volta à lista com as cartelas visíveis.

---

### Task 12: Editar cartela

**Files:** Create `app/admin/boloes/[id]/cartelas/[cartelaId]/page.tsx`, `app/admin/boloes/[id]/cartelas/[cartelaId]/EditarCartela.tsx`.

- [ ] **Step 1: Criar `[cartelaId]/page.tsx`** (server)

```tsx
import { notFound } from 'next/navigation';
import { obterSessao } from '@/lib/auth/sessao';
import { prisma } from '@/lib/db';
import { obterCartela } from '@/lib/cartelas/queries';
import { listarPontosDeVenda } from '@/lib/pontos-de-venda/queries';
import EditarCartela from './EditarCartela';

export default async function EditarCartelaPage({
  params,
}: {
  params: Promise<{ id: string; cartelaId: string }>;
}) {
  const { id, cartelaId } = await params;
  const sessao = await obterSessao();
  const bolao = sessao
    ? await prisma.bolao.findFirst({ where: { id, organizadorId: sessao.sub } })
    : null;
  if (!bolao) notFound();
  const cartela = await obterCartela(cartelaId, id);
  if (!cartela) notFound();

  const pontos = await listarPontosDeVenda(sessao!.sub);

  return (
    <EditarCartela
      bolaoId={id}
      cartelaId={cartelaId}
      numero={cartela.numero}
      config={{
        universoMin: bolao.universoMin,
        universoMax: bolao.universoMax,
        dezenasPorCartela: bolao.dezenasPorCartela,
      }}
      pontos={pontos.map((p) => ({ id: p.id, nome: p.nome }))}
      valores={{
        nome: cartela.nome,
        pontoDeVendaId: cartela.pontoDeVendaId ?? '',
        dezenas: cartela.dezenas,
      }}
    />
  );
}
```

- [ ] **Step 2: Criar `[cartelaId]/EditarCartela.tsx`** (client)

```tsx
'use client';

import * as React from 'react';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import GradeDezenas from '../GradeDezenas';
import { cartelaInputSchema, type ConfigCartela } from '@/lib/cartelas/schema';
import { atualizarCartela } from '@/lib/cartelas/actions';

interface PDV { id: string; nome: string; }

export default function EditarCartela({
  bolaoId,
  cartelaId,
  numero,
  config,
  pontos,
  valores,
}: {
  bolaoId: string;
  cartelaId: string;
  numero: number;
  config: ConfigCartela;
  pontos: PDV[];
  valores: { nome: string; pontoDeVendaId: string; dezenas: number[] };
}) {
  const router = useRouter();
  const [nome, setNome] = React.useState(valores.nome);
  const [pontoDeVendaId, setPontoDeVendaId] = React.useState(valores.pontoDeVendaId);
  const [dezenas, setDezenas] = React.useState<number[]>(valores.dezenas);
  const [erro, setErro] = React.useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const valido = cartelaInputSchema(config).safeParse({
    nome,
    pontoDeVendaId: pontoDeVendaId || null,
    dezenas,
  }).success;

  function salvar() {
    setErro(null);
    startTransition(async () => {
      const r = await atualizarCartela(cartelaId, {
        bolaoId,
        nome,
        pontoDeVendaId: pontoDeVendaId || null,
        dezenas,
      });
      if (!r.ok) {
        setErro(r.mensagem ?? Object.values(r.erros ?? {})[0] ?? 'Erro ao salvar.');
        return;
      }
      router.push(`/admin/boloes/${bolaoId}/cartelas`);
      router.refresh();
    });
  }

  return (
    <Stack spacing={2} sx={{ maxWidth: 560 }}>
      <Typography variant="subtitle1">Editar cartela nº {numero}</Typography>
      {erro && <Alert severity="error">{erro}</Alert>}
      <TextField label="Nome" value={nome} onChange={(e) => setNome(e.target.value)} fullWidth />
      <TextField select label="Ponto de venda" value={pontoDeVendaId} onChange={(e) => setPontoDeVendaId(e.target.value)} fullWidth>
        <MenuItem value="">(nenhum)</MenuItem>
        {pontos.map((p) => (
          <MenuItem key={p.id} value={p.id}>{p.nome}</MenuItem>
        ))}
      </TextField>
      <GradeDezenas {...config} value={dezenas} onChange={setDezenas} />
      <Stack direction="row" spacing={2}>
        <Button variant="contained" disabled={!valido || pending} onClick={salvar}>
          Salvar alterações
        </Button>
        <Button variant="text" onClick={() => router.push(`/admin/boloes/${bolaoId}/cartelas`)}>
          Cancelar
        </Button>
      </Stack>
    </Stack>
  );
}
```

- [ ] **Step 3: Verificar build + runtime** — abrir uma cartela pela lista, alterar nome/dezenas, salvar e confirmar a mudança na lista; excluir uma cartela (diálogo) e confirmar que some da lista (soft delete).

---

### Task 13: Verificação final

**Files:** none (verificação).

- [ ] **Step 1: Testes** — `npm test`. Expected: motor + auth + boloes + **cartelas + pontos-de-venda** (schemas) — tudo verde.

- [ ] **Step 2: Build** — `npm run build`. Expected: compila com as rotas novas (`/admin/pontos-de-venda`, `/admin/boloes/[id]/cartelas`, `.../nova`, `.../[cartelaId]`).

- [ ] **Step 3: Fluxo manual** (banco no ar + login) — criar 1–2 pontos de venda; abrir um bolão, alternar Configuração/Cartelas; cadastrar cartelas pela grade (salvar e próxima, Enter, salvar e sair); buscar no DataGrid; editar e excluir (soft delete). Reporte o que verificou; deixe o teste fino no navegador para o Adrian se algo for arriscado.

---

## Definição de pronto (fim do Plano 4)

- `npm test` passa (motor + auth + boloes + cartelas + pontos-de-venda).
- `npm run build` compila com as rotas novas.
- Logado, o organizador gerencia pontos de venda; abre um bolão, alterna entre as abas Configuração/Cartelas; cadastra cartelas em sequência pela grade; vê a lista no DataGrid com busca; edita e exclui (soft delete) — tudo escopado ao próprio organizador.
- **Nada commitado** — tudo na working tree para o Adrian.

## Próximo plano

**Plano 5 — Concursos:** lançar sorteio (nº, data, dezenas), recalcular `dezenasSorteadas` do bolão + `acertos` de todas as cartelas ativas (usa o motor) e habilitar a classificação.
