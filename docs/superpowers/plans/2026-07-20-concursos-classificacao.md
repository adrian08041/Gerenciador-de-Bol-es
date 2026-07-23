# Concursos + Classificação — Implementation Plan (Plano 5)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) ou superpowers:executing-plans para implementar tarefa a tarefa. Steps usam checkbox (`- [ ]`).
>
> **⚠️ REGRA DESTE PROJETO: NÃO fazer `git commit` nem `git add`.** Deixe tudo na working tree. Nenhuma tarefa tem passo de commit — não adicione.

**Goal:** Dentro de um bolão, o organizador lança concursos (número oficial, data e dezenas pela grade); cada mudança recalcula os caches (dezenas sorteadas do bolão + acertos das cartelas) e a aba Classificação mostra líderes, contagem por acertos e a lista completa.

**Architecture:** Lógica pura testável em `lib/concursos/schema.ts` (Zod). Recálculo em `lib/concursos/recalculo.ts` reaproveitando o motor `lib/bolao/` (`unirDezenasSorteadas`, `calcularAcertos`). Classificação via `classificar` (motor). Server Actions escopadas por `acessoAoBolao` (Plano 4). Páginas server-component; formulários client. A grade `GradeDezenas` sobe para o nível do bolão e vira genérica (prop `quantidade`) para servir cartela e concurso.

**Tech Stack:** Next.js 16 (Server Actions), Prisma v6, Zod v4, MUI v9, Vitest. **Sem dep nova, sem migração.**

**Spec:** `docs/superpowers/specs/2026-07-20-concursos-classificacao-design.md`.

---

## Contexto para quem executa

- Já existem (Planos 1–4, working tree, branch `feat/fundacao-motor`): motor `lib/bolao/` (`unirDezenasSorteadas(concursos: {numero,dezenas}[]): Set<number>`, `calcularAcertos(dezenas, sorteadas): number`, `classificar(cartelas, sorteadas): Classificacao` em `lib/bolao/classificacao.ts`; o tipo `Cartela` do motor exige `emDia: boolean`); Prisma v6 + `lib/db.ts`; `acessoAoBolao(id)` em `lib/boloes/acesso.ts` → `{ organizadorId, bolao } | null`; a grade `GradeDezenas` e `CamposCartela` em `app/admin/boloes/[id]/cartelas/`; `BolaoTabs` em `app/admin/boloes/[id]/`.
- Model `Concurso` (ver `prisma/schema.prisma`): `numero Int`, `data DateTime`, `dezenasSorteadas Int[]`, `rodada Int @default(1)`, `@@unique([bolaoId, numero])`. **Nenhuma migração** neste plano.
- **Pré-requisito:** Postgres/Docker no ar (`docker compose up -d`) — as Tasks que tocam o banco precisam dele. (Está no ar nesta sessão.)
- **MUI v9:** `TextField type="date"` precisa de `slotProps={{ inputLabel: { shrink: true } }}`. `Stack` usa `sx={{ alignItems }}`.
- **Testes:** TDD só para `lib/concursos/schema.ts`. Recálculo, actions e telas por build + runtime.

## File Structure

- `lib/concursos/schema.ts` (+ `.test.ts`) — `concursoInputSchema(config)`, tipos, `achatarErrosConcurso`.
- `lib/concursos/queries.ts` — `listarConcursos`, `obterConcurso`, `obterClassificacao`.
- `lib/concursos/recalculo.ts` — `recalcularBolao(bolaoId)`.
- `lib/concursos/actions.ts` — `criarConcurso`, `atualizarConcurso`, `excluirConcurso`.
- **Mover** `app/admin/boloes/[id]/cartelas/GradeDezenas.tsx` → `app/admin/boloes/[id]/GradeDezenas.tsx` (prop `quantidade`); ajustar `CamposCartela`.
- `app/admin/boloes/[id]/BolaoTabs.tsx` — +2 abas.
- `app/admin/boloes/[id]/concursos/{page,ConcursoForm,ConcursosList}.tsx` + `concursos/[concursoId]/page.tsx`.
- `app/admin/boloes/[id]/classificacao/{page,Classificacao}.tsx`.

---

### Task 1: Validação de concurso (TDD)

REQUIRED SUB-SKILL: @superpowers:test-driven-development

**Files:** Create `lib/concursos/schema.ts`, `lib/concursos/schema.test.ts`. (Sem banco.)

- [ ] **Step 1: Teste que falha** — `lib/concursos/schema.test.ts`

```ts
import { describe, it, expect } from 'vitest';
import { concursoInputSchema } from './schema';

const config = { universoMin: 1, universoMax: 60, dezenasPorConcurso: 6 };
const dezenasOk = [4, 10, 22, 33, 47, 58];
const base = { numero: 3021, data: '2026-07-02', dezenas: dezenasOk };

describe('concursoInputSchema', () => {
  it('aceita um concurso válido', () => {
    expect(concursoInputSchema(config).safeParse(base).success).toBe(true);
  });
  it('rejeita número menor que 1', () => {
    expect(concursoInputSchema(config).safeParse({ ...base, numero: 0 }).success).toBe(false);
  });
  it('rejeita quantidade errada de dezenas', () => {
    expect(concursoInputSchema(config).safeParse({ ...base, dezenas: [1, 2, 3] }).success).toBe(false);
  });
  it('rejeita dezena fora do universo', () => {
    expect(concursoInputSchema(config).safeParse({ ...base, dezenas: [1, 2, 3, 4, 5, 61] }).success).toBe(false);
  });
  it('rejeita dezenas repetidas', () => {
    expect(concursoInputSchema(config).safeParse({ ...base, dezenas: [1, 1, 2, 3, 4, 5] }).success).toBe(false);
  });
  it('rejeita data inválida', () => {
    expect(concursoInputSchema(config).safeParse({ ...base, data: 'nao-e-data' }).success).toBe(false);
  });
  it('respeita uma config não-padrão', () => {
    const cfg = { universoMin: 1, universoMax: 25, dezenasPorConcurso: 5 };
    expect(concursoInputSchema(cfg).safeParse({ ...base, dezenas: [1, 2, 3, 4, 5] }).success).toBe(true);
    expect(concursoInputSchema(cfg).safeParse({ ...base, dezenas: [1, 2, 3, 4, 26] }).success).toBe(false);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run lib/concursos/schema.test.ts`.

- [ ] **Step 3: Implementar** — `lib/concursos/schema.ts`

```ts
import { z } from 'zod';

export interface ConfigConcurso {
  universoMin: number;
  universoMax: number;
  dezenasPorConcurso: number;
}

/** Factory: as regras do concurso dependem da config numérica do bolão. */
export function concursoInputSchema(config: ConfigConcurso) {
  const { universoMin, universoMax, dezenasPorConcurso } = config;
  return z.object({
    numero: z.coerce.number().int().min(1, 'Informe o número do concurso.'),
    data: z
      .string()
      .min(1, 'Informe a data do concurso.')
      .refine((s) => !Number.isNaN(Date.parse(s)), 'Data inválida.')
      .transform((s) => new Date(s)),
    dezenas: z
      .array(z.number().int())
      .refine((ds) => ds.length === dezenasPorConcurso, {
        message: `Selecione exatamente ${dezenasPorConcurso} dezenas.`,
      })
      .refine((ds) => ds.every((d) => d >= universoMin && d <= universoMax), {
        message: `As dezenas devem estar entre ${universoMin} e ${universoMax}.`,
      })
      .refine((ds) => new Set(ds).size === ds.length, {
        message: 'Não repita dezenas.',
      }),
  });
}

export type ConcursoInput = z.infer<ReturnType<typeof concursoInputSchema>>;

/** Reduz um ZodError a um mapa campo -> primeira mensagem. */
export function achatarErrosConcurso(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const chave = String(issue.path[0] ?? 'form');
    if (!out[chave]) out[chave] = issue.message;
  }
  return out;
}
```

- [ ] **Step 4: Rodar e ver passar** — `npx vitest run` (motor + auth + boloes + cartelas + pontos-de-venda + concursos).

---

### Task 2: Mover + generalizar a grade de dezenas

**Files:** Create `app/admin/boloes/[id]/GradeDezenas.tsx`; delete `app/admin/boloes/[id]/cartelas/GradeDezenas.tsx`; modify `app/admin/boloes/[id]/cartelas/CamposCartela.tsx`.

- [ ] **Step 1: Criar `app/admin/boloes/[id]/GradeDezenas.tsx`** (nível do bolão; prop `quantidade`)

```tsx
'use client';

import Box from '@mui/material/Box';
import ToggleButton from '@mui/material/ToggleButton';
import Typography from '@mui/material/Typography';

export default function GradeDezenas({
  universoMin,
  universoMax,
  quantidade,
  value,
  onChange,
}: {
  universoMin: number;
  universoMax: number;
  quantidade: number;
  value: number[];
  onChange: (next: number[]) => void;
}) {
  const numeros = Array.from({ length: universoMax - universoMin + 1 }, (_, i) => universoMin + i);
  const selecionadas = new Set(value);
  const completo = value.length === quantidade;

  function alternar(n: number) {
    if (selecionadas.has(n)) {
      onChange(value.filter((x) => x !== n));
    } else if (value.length < quantidade) {
      onChange([...value, n].sort((a, b) => a - b));
    }
  }

  return (
    <Box>
      <Typography variant="body2" sx={{ mb: 1 }} color={completo ? 'success.main' : 'text.secondary'}>
        {value.length}/{quantidade} dezenas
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

- [ ] **Step 2: Apagar o arquivo antigo** — `rm "app/admin/boloes/[id]/cartelas/GradeDezenas.tsx"`.

- [ ] **Step 3: Ajustar `app/admin/boloes/[id]/cartelas/CamposCartela.tsx`** — trocar o import e o uso da grade. Import: de `import GradeDezenas from './GradeDezenas';` para `import GradeDezenas from '../GradeDezenas';`. Uso: de `<GradeDezenas {...config} value={dezenas} onChange={setDezenas} />` para:

```tsx
      <GradeDezenas
        universoMin={config.universoMin}
        universoMax={config.universoMax}
        quantidade={config.dezenasPorCartela}
        value={dezenas}
        onChange={setDezenas}
      />
```

- [ ] **Step 4: Verificar build** — `npm run build` (compila; o cadastro/edição de cartela continua usando a grade a partir do novo caminho). O warning de `middleware` é pré-existente/esperado.

---

### Task 3: Queries de concurso + recálculo

**Files:** Create `lib/concursos/queries.ts`, `lib/concursos/recalculo.ts`.

- [ ] **Step 1: Criar `lib/concursos/queries.ts`**

```ts
import { prisma } from '@/lib/db';
import { classificar } from '@/lib/bolao/classificacao';

// Precondição: o chamador já verificou que `bolaoId` pertence ao organizador logado
// (via `acessoAoBolao`). Escopadas por bolão.

export function listarConcursos(bolaoId: string) {
  return prisma.concurso.findMany({ where: { bolaoId }, orderBy: { numero: 'asc' } });
}

export function obterConcurso(id: string, bolaoId: string) {
  return prisma.concurso.findFirst({ where: { id, bolaoId } });
}

/** Classificação do bolão a partir do cache `dezenasSorteadas` e das cartelas ativas. */
export async function obterClassificacao(bolaoId: string) {
  const [bolao, cartelas] = await Promise.all([
    prisma.bolao.findUnique({ where: { id: bolaoId }, select: { dezenasSorteadas: true } }),
    prisma.cartela.findMany({
      where: { bolaoId, ativa: true },
      select: { id: true, numero: true, nome: true, dezenas: true },
    }),
  ]);
  const sorteadas = new Set(bolao?.dezenasSorteadas ?? []);
  // `emDia` é placeholder (pagamentos ainda não existem); o motor não lê esse campo.
  return classificar(
    cartelas.map((c) => ({ ...c, emDia: true })),
    sorteadas,
  );
}
```

- [ ] **Step 2: Criar `lib/concursos/recalculo.ts`**

```ts
import { prisma } from '@/lib/db';
import { unirDezenasSorteadas, calcularAcertos } from '@/lib/bolao/acertos';

/**
 * Reconstrói os caches do bolão a partir dos concursos:
 * `Bolao.dezenasSorteadas` (união) e `Cartela.acertos` de todas as cartelas ativas.
 * Sempre reconstrutível a partir dos concursos (os caches são só otimização).
 */
export async function recalcularBolao(bolaoId: string): Promise<void> {
  const [concursos, cartelas] = await Promise.all([
    prisma.concurso.findMany({
      where: { bolaoId },
      select: { numero: true, dezenasSorteadas: true },
    }),
    prisma.cartela.findMany({ where: { bolaoId, ativa: true }, select: { id: true, dezenas: true } }),
  ]);

  const sorteadas = unirDezenasSorteadas(
    concursos.map((c) => ({ numero: c.numero, dezenas: c.dezenasSorteadas })),
  );
  const dezenasSorteadas = Array.from(sorteadas).sort((a, b) => a - b);

  // Agrupa as cartelas por valor de acertos → um updateMany por grupo (poucos grupos).
  const porAcertos = new Map<number, string[]>();
  for (const c of cartelas) {
    const n = calcularAcertos(c.dezenas, sorteadas);
    const grupo = porAcertos.get(n) ?? [];
    grupo.push(c.id);
    porAcertos.set(n, grupo);
  }

  await prisma.$transaction([
    prisma.bolao.update({ where: { id: bolaoId }, data: { dezenasSorteadas } }),
    ...Array.from(porAcertos.entries()).map(([acertos, ids]) =>
      prisma.cartela.updateMany({ where: { id: { in: ids } }, data: { acertos } }),
    ),
  ]);
}
```

- [ ] **Step 3: Type-check** — `npx tsc --noEmit`.

---

### Task 4: Server Actions de concurso

**Files:** Create `lib/concursos/actions.ts`.

- [ ] **Step 1: Criar `lib/concursos/actions.ts`**

```ts
'use server';

import { revalidatePath } from 'next/cache';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { acessoAoBolao } from '@/lib/boloes/acesso';
import { concursoInputSchema, achatarErrosConcurso, type ConfigConcurso } from './schema';
import { recalcularBolao } from './recalculo';

export interface ConcursoInputData {
  bolaoId: string;
  numero: number;
  data: string;
  dezenas: number[];
}

export interface ConcursoResult {
  ok: boolean;
  erros?: Record<string, string>;
  mensagem?: string;
}

function configDe(bolao: { universoMin: number; universoMax: number; dezenasPorConcurso: number }): ConfigConcurso {
  return {
    universoMin: bolao.universoMin,
    universoMax: bolao.universoMax,
    dezenasPorConcurso: bolao.dezenasPorConcurso,
  };
}

function revalidar(bolaoId: string) {
  revalidatePath(`/admin/boloes/${bolaoId}/concursos`);
  revalidatePath(`/admin/boloes/${bolaoId}/classificacao`);
}

export async function criarConcurso(input: ConcursoInputData): Promise<ConcursoResult> {
  const acesso = await acessoAoBolao(input.bolaoId);
  if (!acesso) return { ok: false, mensagem: 'Bolão não encontrado.' };

  const parsed = concursoInputSchema(configDe(acesso.bolao)).safeParse({
    numero: input.numero,
    data: input.data,
    dezenas: input.dezenas,
  });
  if (!parsed.success) return { ok: false, erros: achatarErrosConcurso(parsed.error) };
  const d = parsed.data;

  try {
    await prisma.concurso.create({
      data: { bolaoId: input.bolaoId, numero: d.numero, data: d.data, dezenasSorteadas: d.dezenas },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return { ok: false, erros: { numero: 'Já existe um concurso com esse número.' } };
    }
    throw e;
  }

  await recalcularBolao(input.bolaoId);
  revalidar(input.bolaoId);
  return { ok: true };
}

export async function atualizarConcurso(id: string, input: ConcursoInputData): Promise<ConcursoResult> {
  const acesso = await acessoAoBolao(input.bolaoId);
  if (!acesso) return { ok: false, mensagem: 'Bolão não encontrado.' };
  const existente = await prisma.concurso.findFirst({ where: { id, bolaoId: input.bolaoId } });
  if (!existente) return { ok: false, mensagem: 'Concurso não encontrado.' };

  const parsed = concursoInputSchema(configDe(acesso.bolao)).safeParse({
    numero: input.numero,
    data: input.data,
    dezenas: input.dezenas,
  });
  if (!parsed.success) return { ok: false, erros: achatarErrosConcurso(parsed.error) };
  const d = parsed.data;

  try {
    await prisma.concurso.update({
      where: { id },
      data: { numero: d.numero, data: d.data, dezenasSorteadas: d.dezenas },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return { ok: false, erros: { numero: 'Já existe um concurso com esse número.' } };
    }
    throw e;
  }

  await recalcularBolao(input.bolaoId);
  revalidar(input.bolaoId);
  return { ok: true };
}

export async function excluirConcurso(id: string, bolaoId: string): Promise<void> {
  const acesso = await acessoAoBolao(bolaoId);
  if (!acesso) return;
  await prisma.concurso.deleteMany({ where: { id, bolaoId } });
  await recalcularBolao(bolaoId);
  revalidar(bolaoId);
}
```

- [ ] **Step 2: Type-check** — `npx tsc --noEmit`.

---

### Task 5: Abas do bolão (+ Concursos, Classificação)

**Files:** Modify `app/admin/boloes/[id]/BolaoTabs.tsx`.

- [ ] **Step 1: Reescrever `BolaoTabs.tsx`** com as 4 abas e a lógica de aba ativa

```tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';

export default function BolaoTabs({ id }: { id: string }) {
  const pathname = usePathname();
  const base = `/admin/boloes/${id}`;
  const valor = pathname.startsWith(`${base}/cartelas`)
    ? 'cartelas'
    : pathname.startsWith(`${base}/concursos`)
      ? 'concursos'
      : pathname.startsWith(`${base}/classificacao`)
        ? 'classificacao'
        : 'config';
  return (
    <Tabs value={valor}>
      <Tab label="Configuração" value="config" component={Link} href={base} />
      <Tab label="Cartelas" value="cartelas" component={Link} href={`${base}/cartelas`} />
      <Tab label="Concursos" value="concursos" component={Link} href={`${base}/concursos`} />
      <Tab label="Classificação" value="classificacao" component={Link} href={`${base}/classificacao`} />
    </Tabs>
  );
}
```

- [ ] **Step 2: Verificar build** — `npm run build`.

---

### Task 6: Tela de concursos (lista + formulário + edição)

**Files:** Create `app/admin/boloes/[id]/concursos/page.tsx`, `ConcursoForm.tsx`, `ConcursosList.tsx`, `concursos/[concursoId]/page.tsx`.

- [ ] **Step 1: Criar `concursos/ConcursoForm.tsx`** (client, compartilhado criar/editar)

```tsx
'use client';

import * as React from 'react';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import GradeDezenas from '../GradeDezenas';
import { concursoInputSchema, type ConfigConcurso } from '@/lib/concursos/schema';
import { criarConcurso, atualizarConcurso } from '@/lib/concursos/actions';

export interface ValoresConcurso {
  numero: string;
  data: string; // 'YYYY-MM-DD'
  dezenas: number[];
}

const VAZIO: ValoresConcurso = { numero: '', data: '', dezenas: [] };

export default function ConcursoForm({
  bolaoId,
  config,
  concursoId,
  valores = VAZIO,
}: {
  bolaoId: string;
  config: ConfigConcurso;
  concursoId?: string;
  valores?: ValoresConcurso;
}) {
  const router = useRouter();
  const [numero, setNumero] = React.useState(valores.numero);
  const [data, setData] = React.useState(valores.data);
  const [dezenas, setDezenas] = React.useState<number[]>(valores.dezenas);
  const [erro, setErro] = React.useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const editando = concursoId != null;
  const valido = concursoInputSchema(config).safeParse({ numero: Number(numero), data, dezenas }).success;

  function salvar() {
    setErro(null);
    startTransition(async () => {
      const payload = { bolaoId, numero: Number(numero), data, dezenas };
      const r = editando
        ? await atualizarConcurso(concursoId!, payload)
        : await criarConcurso(payload);
      if (!r.ok) {
        setErro(r.mensagem ?? Object.values(r.erros ?? {})[0] ?? 'Erro ao salvar.');
        return;
      }
      if (editando) {
        router.push(`/admin/boloes/${bolaoId}/concursos`);
      } else {
        setNumero('');
        setData('');
        setDezenas([]);
      }
      router.refresh();
    });
  }

  return (
    <Stack spacing={2} sx={{ maxWidth: 560 }}>
      <Typography variant="subtitle1">{editando ? `Editar concurso nº ${valores.numero}` : 'Lançar concurso'}</Typography>
      {erro && <Alert severity="error">{erro}</Alert>}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <TextField label="Número" type="number" value={numero} onChange={(e) => setNumero(e.target.value)} fullWidth />
        <TextField
          label="Data"
          type="date"
          value={data}
          onChange={(e) => setData(e.target.value)}
          fullWidth
          slotProps={{ inputLabel: { shrink: true } }}
        />
      </Stack>
      <GradeDezenas
        universoMin={config.universoMin}
        universoMax={config.universoMax}
        quantidade={config.dezenasPorConcurso}
        value={dezenas}
        onChange={setDezenas}
      />
      <Stack direction="row" spacing={2}>
        <Button variant="contained" disabled={!valido || pending} onClick={salvar}>
          {editando ? 'Salvar alterações' : 'Lançar concurso'}
        </Button>
        {editando && (
          <Button variant="text" onClick={() => router.push(`/admin/boloes/${bolaoId}/concursos`)}>
            Cancelar
          </Button>
        )}
      </Stack>
    </Stack>
  );
}
```

- [ ] **Step 2: Criar `concursos/ConcursosList.tsx`** (client, tabela + excluir)

```tsx
'use client';

import * as React from 'react';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Typography from '@mui/material/Typography';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import IconButton from '@mui/material/IconButton';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { excluirConcurso } from '@/lib/concursos/actions';

interface Row { id: string; numero: number; data: string; dezenas: string; }

export default function ConcursosList({ bolaoId, concursos }: { bolaoId: string; concursos: Row[] }) {
  const router = useRouter();
  const [alvo, setAlvo] = React.useState<Row | null>(null);
  const [pending, startTransition] = useTransition();

  function confirmar() {
    if (!alvo) return;
    startTransition(async () => {
      await excluirConcurso(alvo.id, bolaoId);
      setAlvo(null);
      router.refresh();
    });
  }

  if (concursos.length === 0) {
    return <Typography color="text.secondary">Nenhum concurso lançado ainda.</Typography>;
  }

  return (
    <>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Nº</TableCell>
            <TableCell>Data</TableCell>
            <TableCell>Dezenas</TableCell>
            <TableCell align="right" />
          </TableRow>
        </TableHead>
        <TableBody>
          {concursos.map((c) => (
            <TableRow key={c.id}>
              <TableCell>{c.numero}</TableCell>
              <TableCell>{c.data}</TableCell>
              <TableCell>{c.dezenas}</TableCell>
              <TableCell align="right">
                <IconButton size="small" aria-label="Editar" onClick={() => router.push(`/admin/boloes/${bolaoId}/concursos/${c.id}`)}>
                  <EditIcon fontSize="small" />
                </IconButton>
                <IconButton size="small" aria-label="Excluir" onClick={() => setAlvo(c)}>
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Dialog open={!!alvo} onClose={() => setAlvo(null)}>
        <DialogTitle>Excluir o concurso nº {alvo?.numero}? Os acertos serão recalculados.</DialogTitle>
        <DialogActions>
          <Button onClick={() => setAlvo(null)}>Cancelar</Button>
          <Button color="error" onClick={confirmar} disabled={pending}>Excluir</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
```

- [ ] **Step 3: Criar `concursos/page.tsx`** (server: form de criação + lista)

```tsx
import { notFound } from 'next/navigation';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import { acessoAoBolao } from '@/lib/boloes/acesso';
import { listarConcursos } from '@/lib/concursos/queries';
import ConcursoForm from './ConcursoForm';
import ConcursosList from './ConcursosList';

export default async function ConcursosPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const acesso = await acessoAoBolao(id);
  if (!acesso) notFound();
  const { bolao } = acesso;

  const concursos = await listarConcursos(id);
  const rows = concursos.map((c) => ({
    id: c.id,
    numero: c.numero,
    data: c.data.toISOString().slice(0, 10),
    dezenas: c.dezenasSorteadas.map((d) => String(d).padStart(2, '0')).join(' '),
  }));

  const config = {
    universoMin: bolao.universoMin,
    universoMax: bolao.universoMax,
    dezenasPorConcurso: bolao.dezenasPorConcurso,
  };

  return (
    <Stack spacing={3}>
      <ConcursoForm bolaoId={id} config={config} />
      <Divider />
      <ConcursosList bolaoId={id} concursos={rows} />
    </Stack>
  );
}
```

- [ ] **Step 4: Criar `concursos/[concursoId]/page.tsx`** (server: edição)

```tsx
import { notFound } from 'next/navigation';
import { acessoAoBolao } from '@/lib/boloes/acesso';
import { obterConcurso } from '@/lib/concursos/queries';
import ConcursoForm from '../ConcursoForm';

export default async function EditarConcursoPage({
  params,
}: {
  params: Promise<{ id: string; concursoId: string }>;
}) {
  const { id, concursoId } = await params;
  const acesso = await acessoAoBolao(id);
  if (!acesso) notFound();
  const { bolao } = acesso;
  const concurso = await obterConcurso(concursoId, id);
  if (!concurso) notFound();

  const config = {
    universoMin: bolao.universoMin,
    universoMax: bolao.universoMax,
    dezenasPorConcurso: bolao.dezenasPorConcurso,
  };

  return (
    <ConcursoForm
      bolaoId={id}
      config={config}
      concursoId={concursoId}
      valores={{
        numero: String(concurso.numero),
        data: concurso.data.toISOString().slice(0, 10),
        dezenas: concurso.dezenasSorteadas,
      }}
    />
  );
}
```

- [ ] **Step 5: Verificar build + runtime** — `npm run build`; abrir `/admin/boloes/<id>/concursos`, lançar um concurso pela grade, confirmar que aparece na tabela; editar e excluir.

---

### Task 7: Tela de classificação

**Files:** Create `app/admin/boloes/[id]/classificacao/page.tsx`, `classificacao/Classificacao.tsx`.

- [ ] **Step 1: Criar `classificacao/Classificacao.tsx`** (apresentacional)

```tsx
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Chip from '@mui/material/Chip';

interface Lider { numero: number; nome: string; }
export interface DadosClassificacao {
  temSorteio: boolean;
  maxAcertos: number;
  minAcertos: number;
  lideresMaisPontos: Lider[];
  lideresMenosPontos: Lider[];
  contagem: { acertos: number; qtd: number }[];
  cartelas: { numero: number; nome: string; acertos: number }[];
}

export default function Classificacao({ dados }: { dados: DadosClassificacao }) {
  if (!dados.temSorteio) {
    return <Alert severity="info">Lance um concurso para ver a classificação.</Alert>;
  }

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="subtitle1">Mais pontos ({dados.maxAcertos} acertos)</Typography>
            {dados.lideresMaisPontos.map((c) => (
              <Typography key={c.numero} variant="body2">nº {c.numero} · {c.nome}</Typography>
            ))}
          </CardContent>
        </Card>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="subtitle1">Menos pontos ({dados.minAcertos} acertos)</Typography>
            {dados.lideresMenosPontos.map((c) => (
              <Typography key={c.numero} variant="body2">nº {c.numero} · {c.nome}</Typography>
            ))}
          </CardContent>
        </Card>
      </Stack>

      <div>
        <Typography variant="subtitle1" sx={{ mb: 1 }}>Contagem por acertos</Typography>
        <Table size="small">
          <TableHead>
            <TableRow><TableCell>Acertos</TableCell><TableCell align="right">Cartelas</TableCell></TableRow>
          </TableHead>
          <TableBody>
            {dados.contagem.map((r) => (
              <TableRow key={r.acertos}><TableCell>{r.acertos}</TableCell><TableCell align="right">{r.qtd}</TableCell></TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div>
        <Typography variant="subtitle1" sx={{ mb: 1 }}>Todas as cartelas</Typography>
        <Table size="small">
          <TableHead>
            <TableRow><TableCell>Nº</TableCell><TableCell>Nome</TableCell><TableCell align="right">Acertos</TableCell></TableRow>
          </TableHead>
          <TableBody>
            {dados.cartelas.map((c) => (
              <TableRow key={c.numero}>
                <TableCell>{c.numero}</TableCell>
                <TableCell>{c.nome}</TableCell>
                <TableCell align="right">
                  {c.acertos === dados.maxAcertos ? <Chip label={c.acertos} color="success" size="small" /> : c.acertos}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Stack>
  );
}
```

- [ ] **Step 2: Criar `classificacao/page.tsx`** (server)

```tsx
import { notFound } from 'next/navigation';
import { acessoAoBolao } from '@/lib/boloes/acesso';
import { obterClassificacao } from '@/lib/concursos/queries';
import Classificacao, { type DadosClassificacao } from './Classificacao';

export default async function ClassificacaoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const acesso = await acessoAoBolao(id);
  if (!acesso) notFound();

  const cls = await obterClassificacao(id);
  const dados: DadosClassificacao = {
    temSorteio: (acesso.bolao.dezenasSorteadas?.length ?? 0) > 0,
    maxAcertos: cls.maxAcertos,
    minAcertos: cls.minAcertos,
    lideresMaisPontos: cls.lideresMaisPontos.map((c) => ({ numero: c.numero, nome: c.nome })),
    lideresMenosPontos: cls.lideresMenosPontos.map((c) => ({ numero: c.numero, nome: c.nome })),
    contagem: Array.from(cls.contagemPorAcertos.entries())
      .sort((a, b) => b[0] - a[0])
      .map(([acertos, qtd]) => ({ acertos, qtd })),
    cartelas: cls.cartelas.map((c) => ({ numero: c.numero, nome: c.nome, acertos: c.acertos })),
  };

  return <Classificacao dados={dados} />;
}
```

- [ ] **Step 3: Verificar build + runtime** — `npm run build`; abrir `/admin/boloes/<id>/classificacao`: sem concursos mostra o aviso; após lançar um concurso, mostra líderes, contagem e a lista ordenada.

---

### Task 8: Verificação final

**Files:** none.

- [ ] **Step 1: Testes** — `npm test`. Expected: motor + auth + boloes + cartelas + pontos-de-venda + **concursos** — tudo verde.

- [ ] **Step 2: Build** — `npm run build`. Expected: compila com as rotas novas (`/admin/boloes/[id]/concursos`, `.../concursos/[concursoId]`, `/admin/boloes/[id]/classificacao`).

- [ ] **Step 3: Fluxo manual** (banco no ar + login) — num bolão com cartelas: lançar um concurso pela grade → conferir que os acertos das cartelas mudam (lista de cartelas) e que a aba Classificação mostra líderes/contagem/lista; editar o concurso e excluir, conferindo o recálculo. Reporte o que verificou; o teste fino no navegador fica para o Adrian.

---

## Definição de pronto (fim do Plano 5)

- `npm test` passa (inclui `lib/concursos/schema`).
- `npm run build` compila com as rotas novas.
- Logado, o organizador lança/edita/exclui concursos pela grade; os acertos são recalculados a cada mudança; a aba Classificação mostra líderes, contagem por acertos e a lista completa — tudo escopado ao próprio organizador.
- **Nada commitado** — tudo na working tree para o Adrian.

## Próximo plano

**Plano 6 — Pagamentos:** controle financeiro por cartela (rodada, valor, obs), derivação de cartela "em dia" (elegível a prêmio) e total arrecadado — habilita a elegibilidade que o fechamento/apuração de prêmios exigirá.
