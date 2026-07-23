# Pagamentos — Implementation Plan (Plano 6)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) ou superpowers:executing-plans para implementar tarefa a tarefa. Steps usam checkbox (`- [ ]`).
>
> **⚠️ REGRA DESTE PROJETO: NÃO fazer `git commit` nem `git add`.** Deixe tudo na working tree. Nenhuma tarefa tem passo de commit — não adicione.

**Goal:** Uma aba **Pagamentos** no bolão para registrar/excluir pagamentos por cartela, ver o status **em dia / devendo** (= cartela tem ≥1 pagamento), o total pago por cartela e o total arrecadado (por bolão e por ponto de venda); e marcar o "em dia" real na Classificação.

**Architecture:** Lógica pura testável em `lib/pagamentos/schema.ts` (Zod). Queries derivam "em dia" e totais dos pagamentos. Server Actions escopadas por `acessoAoBolao` (o `Pagamento` não tem `bolaoId` direto → escopo pela relação `cartela.bolaoId`). Aba server-component + painel client (filtros + diálogo). Reaproveita `acessoAoBolao`, `BolaoTabs` e a tela de Classificação (Plano 5).

**Tech Stack:** Next.js 16 (Server Actions), Prisma v6, Zod v4, MUI v9, Vitest. **Sem dep nova, sem migração** (o model `Pagamento` já existe).

**Spec:** `docs/superpowers/specs/2026-07-20-pagamentos-design.md`.

---

## Contexto para quem executa

- Já existem (Planos 1–5, working tree, branch `feat/fundacao-motor`): `acessoAoBolao(id)` em `lib/boloes/acesso.ts` → `{ organizadorId, bolao } | null`; `BolaoTabs` (4 abas) em `app/admin/boloes/[id]/`; a tela de Classificação (Plano 5) em `app/admin/boloes/[id]/classificacao/{page.tsx,Classificacao.tsx}` e `obterClassificacao` em `lib/concursos/queries.ts` (hoje usa `emDia: true` placeholder); o motor `lib/bolao/` (`classificar` NÃO lê `emDia`).
- Model `Pagamento` (ver `prisma/schema.prisma`): `id`, `cartelaId`, `rodada Int @default(1)`, `valor Decimal @db.Decimal(12,2)`, `data DateTime @default(now())`, `obs String?`, cartela `onDelete: Cascade`, `@@index([cartelaId])`. **Nenhuma migração** neste plano; `rodada` não é exposta.
- **Pré-requisito:** Postgres/Docker no ar (`docker compose up -d`) — está no ar nesta sessão.
- **Decimal do Prisma:** ler com `Number(p.valor)` para somar/exibir; gravar `number`.
- **MUI v9:** `TextField type="date"` usa `slotProps={{ inputLabel: { shrink: true } }}`.
- **Testes:** TDD só para `lib/pagamentos/schema.ts`. Queries, actions e telas por build + runtime.

## File Structure

- `lib/pagamentos/schema.ts` (+ `.test.ts`) — `pagamentoInputSchema`, tipos, `achatarErrosPagamento`.
- `lib/pagamentos/queries.ts` — `listarCartelasComPagamentos(bolaoId)`.
- `lib/pagamentos/actions.ts` — `criarPagamento(input)`, `excluirPagamento(id, bolaoId)`.
- `app/admin/boloes/[id]/BolaoTabs.tsx` — +1 aba (Pagamentos).
- `app/admin/boloes/[id]/pagamentos/{page,PagamentosPainel,PagamentosDialog}.tsx`.
- `lib/concursos/queries.ts` — `obterClassificacao` computa `emDia` real.
- `app/admin/boloes/[id]/classificacao/{page.tsx,Classificacao.tsx}` — carregar/exibir `emDia`.

---

### Task 1: Validação de pagamento (TDD)

REQUIRED SUB-SKILL: @superpowers:test-driven-development

**Files:** Create `lib/pagamentos/schema.ts`, `lib/pagamentos/schema.test.ts`. (Sem banco.)

- [ ] **Step 1: Teste que falha** — `lib/pagamentos/schema.test.ts`

```ts
import { describe, it, expect } from 'vitest';
import { pagamentoInputSchema } from './schema';

const base = { valor: 50, data: '2026-07-02', obs: 'pix' };

describe('pagamentoInputSchema', () => {
  it('aceita um pagamento válido', () => {
    expect(pagamentoInputSchema.safeParse(base).success).toBe(true);
  });
  it('rejeita valor zero', () => {
    expect(pagamentoInputSchema.safeParse({ ...base, valor: 0 }).success).toBe(false);
  });
  it('rejeita valor negativo', () => {
    expect(pagamentoInputSchema.safeParse({ ...base, valor: -5 }).success).toBe(false);
  });
  it('rejeita data inválida', () => {
    expect(pagamentoInputSchema.safeParse({ ...base, data: 'nao-e-data' }).success).toBe(false);
  });
  it('aceita sem obs', () => {
    expect(pagamentoInputSchema.safeParse({ valor: 10, data: '2026-07-02' }).success).toBe(true);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run lib/pagamentos/schema.test.ts`.

- [ ] **Step 3: Implementar** — `lib/pagamentos/schema.ts`

```ts
import { z } from 'zod';

export const pagamentoInputSchema = z.object({
  valor: z.coerce.number().positive('O valor deve ser maior que zero.'),
  data: z
    .string()
    .min(1, 'Informe a data.')
    .refine((s) => !Number.isNaN(Date.parse(s)), 'Data inválida.')
    .transform((s) => new Date(s)),
  obs: z.string().trim().optional(),
});

export type PagamentoInput = z.infer<typeof pagamentoInputSchema>;

export function achatarErrosPagamento(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const chave = String(issue.path[0] ?? 'form');
    if (!out[chave]) out[chave] = issue.message;
  }
  return out;
}
```

- [ ] **Step 4: Rodar e ver passar** — `npx vitest run`.

---

### Task 2: Query de cartelas com pagamentos

**Files:** Create `lib/pagamentos/queries.ts`.

- [ ] **Step 1: Criar `lib/pagamentos/queries.ts`**

```ts
import { prisma } from '@/lib/db';

// Precondição: o chamador já verificou que `bolaoId` pertence ao organizador logado
// (via `acessoAoBolao`). Escopada por bolão.
export async function listarCartelasComPagamentos(bolaoId: string) {
  const cartelas = await prisma.cartela.findMany({
    where: { bolaoId, ativa: true },
    orderBy: { numero: 'asc' },
    include: {
      pontoDeVenda: { select: { nome: true } },
      pagamentos: {
        orderBy: { data: 'asc' },
        select: { id: true, valor: true, data: true, obs: true },
      },
    },
  });

  return cartelas.map((c) => ({
    id: c.id,
    numero: c.numero,
    nome: c.nome,
    ponto: c.pontoDeVenda?.nome ?? null,
    totalPago: c.pagamentos.reduce((s, p) => s + Number(p.valor), 0),
    emDia: c.pagamentos.length > 0,
    pagamentos: c.pagamentos.map((p) => ({
      id: p.id,
      valor: Number(p.valor),
      data: p.data.toISOString().slice(0, 10),
      obs: p.obs,
    })),
  }));
}
```

- [ ] **Step 2: Type-check** — `npx tsc --noEmit`.

---

### Task 3: Server Actions de pagamento

**Files:** Create `lib/pagamentos/actions.ts`.

- [ ] **Step 1: Criar `lib/pagamentos/actions.ts`**

```ts
'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { acessoAoBolao } from '@/lib/boloes/acesso';
import { pagamentoInputSchema, achatarErrosPagamento } from './schema';

export interface PagamentoInputData {
  cartelaId: string;
  bolaoId: string;
  valor: number;
  data: string;
  obs?: string;
}

export interface PagamentoResult {
  ok: boolean;
  erros?: Record<string, string>;
  mensagem?: string;
}

function revalidar(bolaoId: string) {
  revalidatePath(`/admin/boloes/${bolaoId}/pagamentos`);
  revalidatePath(`/admin/boloes/${bolaoId}/classificacao`);
}

export async function criarPagamento(input: PagamentoInputData): Promise<PagamentoResult> {
  const acesso = await acessoAoBolao(input.bolaoId);
  if (!acesso) return { ok: false, mensagem: 'Bolão não encontrado.' };

  // A cartela precisa pertencer ao bolão do organizador (escopo pela relação).
  const cartela = await prisma.cartela.findFirst({
    where: { id: input.cartelaId, bolaoId: input.bolaoId, ativa: true },
    select: { id: true },
  });
  if (!cartela) return { ok: false, mensagem: 'Cartela não encontrada.' };

  const parsed = pagamentoInputSchema.safeParse({
    valor: input.valor,
    data: input.data,
    obs: input.obs,
  });
  if (!parsed.success) return { ok: false, erros: achatarErrosPagamento(parsed.error) };
  const d = parsed.data;

  await prisma.pagamento.create({
    data: { cartelaId: input.cartelaId, valor: d.valor, data: d.data, obs: d.obs || null },
  });

  revalidar(input.bolaoId);
  return { ok: true };
}

export async function excluirPagamento(id: string, bolaoId: string): Promise<void> {
  const acesso = await acessoAoBolao(bolaoId);
  if (!acesso) return;
  // Escopo pela relação: só apaga se o pagamento é de uma cartela deste bolão.
  await prisma.pagamento.deleteMany({ where: { id, cartela: { bolaoId } } });
  revalidar(bolaoId);
}
```

- [ ] **Step 2: Type-check** — `npx tsc --noEmit`.

---

### Task 4: Abas do bolão (+ Pagamentos)

**Files:** Modify `app/admin/boloes/[id]/BolaoTabs.tsx`.

- [ ] **Step 1: Reescrever `BolaoTabs.tsx`** com a 5ª aba e a detecção da aba ativa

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
        : pathname.startsWith(`${base}/pagamentos`)
          ? 'pagamentos'
          : 'config';
  return (
    <Tabs value={valor} variant="scrollable" scrollButtons="auto">
      <Tab label="Configuração" value="config" component={Link} href={base} />
      <Tab label="Cartelas" value="cartelas" component={Link} href={`${base}/cartelas`} />
      <Tab label="Concursos" value="concursos" component={Link} href={`${base}/concursos`} />
      <Tab label="Classificação" value="classificacao" component={Link} href={`${base}/classificacao`} />
      <Tab label="Pagamentos" value="pagamentos" component={Link} href={`${base}/pagamentos`} />
    </Tabs>
  );
}
```

- [ ] **Step 2: Verificar build** — `npm run build`.

---

### Task 5: Tela de pagamentos (painel + diálogo)

**Files:** Create `app/admin/boloes/[id]/pagamentos/{page,PagamentosPainel,PagamentosDialog}.tsx`.

- [ ] **Step 1: Criar `pagamentos/PagamentosDialog.tsx`** (client — lista + adicionar + excluir)

```tsx
'use client';

import * as React from 'react';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import IconButton from '@mui/material/IconButton';
import DeleteIcon from '@mui/icons-material/Delete';
import { criarPagamento, excluirPagamento } from '@/lib/pagamentos/actions';

interface Pagamento { id: string; valor: number; data: string; obs: string | null; }
interface Cartela { id: string; numero: number; nome: string; pagamentos: Pagamento[]; }

const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function hojeISO() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export default function PagamentosDialog({
  bolaoId,
  cartela,
  onClose,
}: {
  bolaoId: string;
  cartela: Cartela | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const [valor, setValor] = React.useState('');
  const [data, setData] = React.useState(hojeISO());
  const [obs, setObs] = React.useState('');
  const [erro, setErro] = React.useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function adicionar() {
    if (!cartela) return;
    setErro(null);
    startTransition(async () => {
      const r = await criarPagamento({
        cartelaId: cartela.id,
        bolaoId,
        valor: Number(valor),
        data,
        obs: obs || undefined,
      });
      if (!r.ok) {
        setErro(r.mensagem ?? Object.values(r.erros ?? {})[0] ?? 'Erro ao salvar.');
        return;
      }
      setValor('');
      setObs('');
      router.refresh();
    });
  }

  function remover(id: string) {
    startTransition(async () => {
      await excluirPagamento(id, bolaoId);
      router.refresh();
    });
  }

  const valido = Number(valor) > 0 && data.length > 0;

  return (
    <Dialog open={!!cartela} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>
        Pagamentos — cartela {cartela?.numero} ({cartela?.nome})
      </DialogTitle>
      <DialogContent dividers>
        {cartela && cartela.pagamentos.length > 0 ? (
          <List dense>
            {cartela.pagamentos.map((p) => (
              <ListItem
                key={p.id}
                secondaryAction={
                  <IconButton edge="end" aria-label="Excluir" onClick={() => remover(p.id)} disabled={pending}>
                    <DeleteIcon />
                  </IconButton>
                }
              >
                <ListItemText
                  primary={`${brl(p.valor)} · ${p.data}`}
                  secondary={p.obs ?? undefined}
                />
              </ListItem>
            ))}
          </List>
        ) : (
          <Typography color="text.secondary" sx={{ mb: 2 }}>Nenhum pagamento ainda.</Typography>
        )}

        {erro && <Alert severity="error" sx={{ mt: 1 }}>{erro}</Alert>}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 2 }}>
          <TextField label="Valor (R$)" type="number" value={valor} onChange={(e) => setValor(e.target.value)} slotProps={{ htmlInput: { step: '0.01' } }} fullWidth />
          <TextField label="Data" type="date" value={data} onChange={(e) => setData(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} fullWidth />
        </Stack>
        <TextField label="Observação" value={obs} onChange={(e) => setObs(e.target.value)} fullWidth sx={{ mt: 2 }} />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Fechar</Button>
        <Button variant="contained" onClick={adicionar} disabled={!valido || pending}>
          Adicionar pagamento
        </Button>
      </DialogActions>
    </Dialog>
  );
}
```

- [ ] **Step 2: Criar `pagamentos/PagamentosPainel.tsx`** (client — resumo + filtros + tabela)

```tsx
'use client';

import * as React from 'react';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Chip from '@mui/material/Chip';
import Button from '@mui/material/Button';
import PagamentosDialog from './PagamentosDialog';

interface Pagamento { id: string; valor: number; data: string; obs: string | null; }
export interface CartelaPagamento {
  id: string; numero: number; nome: string; ponto: string | null;
  totalPago: number; emDia: boolean; pagamentos: Pagamento[];
}

const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const SEM_PDV = 'Sem ponto de venda';

export default function PagamentosPainel({
  bolaoId,
  cartelas,
}: {
  bolaoId: string;
  cartelas: CartelaPagamento[];
}) {
  const [status, setStatus] = React.useState<'todos' | 'emDia' | 'devendo'>('todos');
  const [ponto, setPonto] = React.useState('todos');
  const [abertaId, setAbertaId] = React.useState<string | null>(null);

  const total = cartelas.reduce((s, c) => s + c.totalPago, 0);
  const porPonto = new Map<string, number>();
  for (const c of cartelas) {
    const chave = c.ponto ?? SEM_PDV;
    porPonto.set(chave, (porPonto.get(chave) ?? 0) + c.totalPago);
  }
  const pontos = Array.from(new Set(cartelas.map((c) => c.ponto ?? SEM_PDV))).sort();

  const filtradas = cartelas.filter((c) => {
    if (status === 'emDia' && !c.emDia) return false;
    if (status === 'devendo' && c.emDia) return false;
    if (ponto !== 'todos' && (c.ponto ?? SEM_PDV) !== ponto) return false;
    return true;
  });

  const aberta = cartelas.find((c) => c.id === abertaId) ?? null;

  return (
    <Stack spacing={3}>
      <Card>
        <CardContent>
          <Typography variant="h6">Total arrecadado: {brl(total)}</Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap' }}>
            {Array.from(porPonto.entries()).map(([nome, v]) => (
              <Chip key={nome} label={`${nome}: ${brl(v)}`} size="small" />
            ))}
          </Stack>
        </CardContent>
      </Card>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
        <ToggleButtonGroup
          size="small"
          exclusive
          value={status}
          onChange={(_e, v) => v && setStatus(v)}
        >
          <ToggleButton value="todos">Todos</ToggleButton>
          <ToggleButton value="emDia">Em dia</ToggleButton>
          <ToggleButton value="devendo">Devendo</ToggleButton>
        </ToggleButtonGroup>
        <TextField select size="small" label="Ponto de venda" value={ponto} onChange={(e) => setPonto(e.target.value)} sx={{ minWidth: 200 }}>
          <MenuItem value="todos">Todos</MenuItem>
          {pontos.map((p) => (
            <MenuItem key={p} value={p}>{p}</MenuItem>
          ))}
        </TextField>
      </Stack>

      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Nº</TableCell>
            <TableCell>Nome</TableCell>
            <TableCell>Ponto de venda</TableCell>
            <TableCell align="right">Pago</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="right" />
          </TableRow>
        </TableHead>
        <TableBody>
          {filtradas.map((c) => (
            <TableRow key={c.id}>
              <TableCell>{c.numero}</TableCell>
              <TableCell>{c.nome}</TableCell>
              <TableCell>{c.ponto ?? '—'}</TableCell>
              <TableCell align="right">{brl(c.totalPago)}</TableCell>
              <TableCell>
                <Chip
                  label={c.emDia ? 'Em dia' : 'Devendo'}
                  color={c.emDia ? 'success' : 'default'}
                  size="small"
                />
              </TableCell>
              <TableCell align="right">
                <Button size="small" onClick={() => setAbertaId(c.id)}>Pagamentos</Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <PagamentosDialog bolaoId={bolaoId} cartela={aberta} onClose={() => setAbertaId(null)} />
    </Stack>
  );
}
```

- [ ] **Step 3: Criar `pagamentos/page.tsx`** (server)

```tsx
import { notFound } from 'next/navigation';
import { acessoAoBolao } from '@/lib/boloes/acesso';
import { listarCartelasComPagamentos } from '@/lib/pagamentos/queries';
import PagamentosPainel from './PagamentosPainel';

export default async function PagamentosPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const acesso = await acessoAoBolao(id);
  if (!acesso) notFound();

  const cartelas = await listarCartelasComPagamentos(id);
  return <PagamentosPainel bolaoId={id} cartelas={cartelas} />;
}
```

- [ ] **Step 4: Verificar build + runtime** — `npm run build`; abrir `/admin/boloes/<id>/pagamentos`: ver as cartelas, registrar um pagamento pelo diálogo (status vira "em dia", total sobe), excluir, e conferir os filtros e o total por ponto de venda.

---

### Task 6: Classificação com "em dia" real

**Files:** Modify `lib/concursos/queries.ts`, `app/admin/boloes/[id]/classificacao/page.tsx`, `app/admin/boloes/[id]/classificacao/Classificacao.tsx`.

- [ ] **Step 1: `obterClassificacao` computa `emDia` real** — em `lib/concursos/queries.ts`, trocar a função `obterClassificacao` por:

```ts
export async function obterClassificacao(bolaoId: string) {
  const [bolao, cartelas] = await Promise.all([
    prisma.bolao.findUnique({ where: { id: bolaoId }, select: { dezenasSorteadas: true } }),
    prisma.cartela.findMany({
      where: { bolaoId, ativa: true },
      select: {
        id: true,
        numero: true,
        nome: true,
        dezenas: true,
        _count: { select: { pagamentos: true } },
      },
    }),
  ]);
  const sorteadas = new Set(bolao?.dezenasSorteadas ?? []);
  return classificar(
    cartelas.map((c) => ({
      id: c.id,
      numero: c.numero,
      nome: c.nome,
      dezenas: c.dezenas,
      emDia: c._count.pagamentos > 0,
    })),
    sorteadas,
  );
}
```

- [ ] **Step 2: `classificacao/page.tsx` inclui `emDia` no `dados`** — na montagem de `dados.cartelas`, trocar:

```tsx
    cartelas: cls.cartelas.map((c) => ({ numero: c.numero, nome: c.nome, acertos: c.acertos })),
```
por:
```tsx
    cartelas: cls.cartelas.map((c) => ({ numero: c.numero, nome: c.nome, acertos: c.acertos, emDia: c.emDia })),
```

- [ ] **Step 3: `Classificacao.tsx` recebe e exibe `emDia`** — no tipo `DadosClassificacao`, a lista `cartelas` ganha `emDia: boolean`:

```tsx
  cartelas: { numero: number; nome: string; acertos: number; emDia: boolean }[];
```

E na tabela "Todas as cartelas", adicionar uma coluna de status.

**Cabeçalho** — trocar a linha:
```tsx
            <TableRow><TableCell>Nº</TableCell><TableCell>Nome</TableCell><TableCell align="right">Acertos</TableCell></TableRow>
```
por:
```tsx
            <TableRow><TableCell>Nº</TableCell><TableCell>Nome</TableCell><TableCell>Pgto</TableCell><TableCell align="right">Acertos</TableCell></TableRow>
```

**Corpo** — na `<TableRow key={c.numero}>`, inserir uma célula **logo após** `<TableCell>{c.nome}</TableCell>`:
```tsx
                <TableCell>
                  <Chip label={c.emDia ? 'Em dia' : 'Devendo'} color={c.emDia ? 'success' : 'default'} size="small" />
                </TableCell>
```
(`Chip` já está importado em `Classificacao.tsx`.)

- [ ] **Step 4: Verificar build + runtime** — `npm run build`; abrir `/admin/boloes/<id>/classificacao`: a lista de cartelas mostra "Em dia/Devendo" refletindo os pagamentos registrados.

---

### Task 7: Verificação final

**Files:** none.

- [ ] **Step 1: Testes** — `npm test`. Expected: motor + auth + boloes + cartelas + pontos-de-venda + concursos + **pagamentos** — tudo verde.

- [ ] **Step 2: Build** — `npm run build`. Expected: compila com a rota nova (`/admin/boloes/[id]/pagamentos`).

- [ ] **Step 3: Fluxo manual** (banco no ar + login) — num bolão com cartelas: abrir a aba Pagamentos, registrar 1–2 pagamentos por cartela (status vira "em dia", total sobe), excluir um, testar os filtros (em dia/devendo/ponto de venda) e o total por ponto de venda; conferir que a aba Classificação marca "em dia". Reporte o que verificou; o teste fino no navegador fica para o Adrian.

---

## Definição de pronto (fim do Plano 6)

- `npm test` passa (inclui `lib/pagamentos/schema`).
- `npm run build` compila com a rota nova.
- Logado, o organizador registra/exclui pagamentos por cartela, vê status/total/filtros e o total arrecadado (por bolão e por ponto de venda); a Classificação marca quem está em dia — tudo escopado ao próprio organizador.
- **Nada commitado** — tudo na working tree para o Adrian.

## Próximo plano

**Plano 7 — Fechamento:** aplica as regras de premiação (motor `apurarPremios`, faixas do bolão, elegibilidade "em dia" agora real) e mostra ganhadores + valores finais por faixa; abre caminho para a exportação em PDF.
