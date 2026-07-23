# Fechamento — Implementation Plan (Plano 7)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) ou superpowers:executing-plans para implementar tarefa a tarefa. Steps usam checkbox (`- [ ]`).
>
> **⚠️ REGRA DESTE PROJETO: NÃO fazer `git commit` nem `git add`.** Deixe tudo na working tree. Nenhuma tarefa tem passo de commit — não adicione.

**Goal:** Uma aba **Fechamento** (read-only) no bolão que mostra, por faixa de prêmio, os ganhadores e o valor final por ganhador — a partir da apuração do motor (`apurarPremios`), com a elegibilidade "em dia" (pagamentos) e arredondamento truncado para baixo a 2 casas.

**Architecture:** Lógica pura testável em `lib/fechamento/rateio.ts` (arredondamento sobre a `Apuracao` do motor). Query monta as cartelas (acertos recalculados + emDia real), as faixas e a config, chama `apurarPremios` e aplica o arredondamento. Aba server-component apresentacional. Reaproveita o motor `lib/bolao/`, `acessoAoBolao` e `BolaoTabs`.

**Tech Stack:** Next.js 16, Prisma v6, MUI v9, Vitest. **Sem dep nova, sem migração.**

**Spec:** `docs/superpowers/specs/2026-07-20-fechamento-design.md`.

---

## Contexto para quem executa

- Já existem (Planos 1–6, working tree, branch `feat/fundacao-motor`): motor `lib/bolao/premios.ts` (`apurarPremios(cartelas: CartelaComAcertos[], faixas: FaixaPremio[], config: ConfigBolao): Apuracao`; `Apuracao = { faixas: ResultadoFaixa[] }`; `ResultadoFaixa = { rotulo, valorTotal, ganhadores: CartelaComAcertos[], valorPorGanhador, observacao? }`), `calcularAcertos` (`lib/bolao/acertos.ts`), tipos (`lib/bolao/types.ts`: `CartelaComAcertos = {id,numero,nome,dezenas,emDia,acertos}`, `FaixaPremio = {tipo,descricao,valor}`, `ConfigBolao = {universoMin,universoMax,dezenasPorCartela,dezenasPorConcurso}`); `acessoAoBolao` (`lib/boloes/acesso.ts`); `BolaoTabs` (5 abas).
- Prisma: `Bolao` tem `faixas FaixaPremio[]` + `dezenasSorteadas Int[]` + a config numérica; `FaixaPremio` tem `tipo/descricao/valor Decimal`; `Cartela` tem `dezenas Int[]` + `pagamentos`.
- **Pré-requisito:** Postgres/Docker no ar — está no ar nesta sessão.
- **MUI v9 / RSC:** a tela é apresentacional (server component, sem `'use client'`, sem hooks); `component={Link}` só no client `BolaoTabs`.
- **Testes:** TDD só para `lib/fechamento/rateio.ts`. Query e tela por build + runtime.

## File Structure

- `lib/fechamento/rateio.ts` (+ `.test.ts`) — `fecharApuracao(apuracao)`, tipo `FaixaFechada`.
- `lib/fechamento/queries.ts` — `dadosFechamento(bolaoId)`.
- `app/admin/boloes/[id]/BolaoTabs.tsx` — +1 aba (Fechamento).
- `app/admin/boloes/[id]/fechamento/{page,Fechamento}.tsx`.

---

### Task 1: Arredondamento do rateio (TDD)

REQUIRED SUB-SKILL: @superpowers:test-driven-development

**Files:** Create `lib/fechamento/rateio.ts`, `lib/fechamento/rateio.test.ts`. (Sem banco.)

- [ ] **Step 1: Teste que falha** — `lib/fechamento/rateio.test.ts`

```ts
import { describe, it, expect } from 'vitest';
import { fecharApuracao } from './rateio';
import type { Apuracao } from '@/lib/bolao/premios';
import type { CartelaComAcertos } from '@/lib/bolao/types';

function ganhador(numero: number): CartelaComAcertos {
  return { id: String(numero), numero, nome: `C${numero}`, dezenas: [], emDia: true, acertos: 10 };
}

function apuracaoUmaFaixa(valorTotal: number, valorPorGanhador: number, n: number): Apuracao {
  return {
    faixas: [
      {
        rotulo: 'Faixa',
        valorTotal,
        ganhadores: Array.from({ length: n }, (_, i) => ganhador(i + 1)),
        valorPorGanhador,
      },
    ],
  };
}

describe('fecharApuracao', () => {
  it('divisão exata mantém o valor por ganhador', () => {
    expect(fecharApuracao(apuracaoUmaFaixa(100, 50, 2))[0].valorPorGanhador).toBe(50);
  });
  it('divisão não exata trunca para baixo (2 casas)', () => {
    expect(fecharApuracao(apuracaoUmaFaixa(100, 100 / 3, 3))[0].valorPorGanhador).toBe(33.33);
  });
  it('faixa sem ganhadores: valor por ganhador 0', () => {
    const f = fecharApuracao(apuracaoUmaFaixa(100, 0, 0))[0];
    expect(f.valorPorGanhador).toBe(0);
    expect(f.ganhadores).toHaveLength(0);
  });
  it('valor traiçoeiro (float): nunca paga a mais', () => {
    // 0.29 * 100 = 28.9999… em IEEE-754 → trunca para 0.28 (perde 1 centavo, não paga a mais).
    const f = fecharApuracao(apuracaoUmaFaixa(0.29, 0.29, 1))[0];
    expect(f.valorPorGanhador).toBe(0.28);
    expect(f.valorPorGanhador).toBeLessThanOrEqual(0.29);
  });
  it('preserva rótulo, valorTotal, ganhadores e observação', () => {
    const ap: Apuracao = {
      faixas: [
        { rotulo: 'X', valorTotal: 10, ganhadores: [ganhador(7)], valorPorGanhador: 10, observacao: 'obs' },
      ],
    };
    const f = fecharApuracao(ap)[0];
    expect(f.rotulo).toBe('X');
    expect(f.valorTotal).toBe(10);
    expect(f.observacao).toBe('obs');
    expect(f.ganhadores[0]).toEqual({ numero: 7, nome: 'C7', acertos: 10 });
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run lib/fechamento/rateio.test.ts`.

- [ ] **Step 3: Implementar** — `lib/fechamento/rateio.ts`

```ts
import type { Apuracao } from '@/lib/bolao/premios';

export interface GanhadorFechamento {
  numero: number;
  nome: string;
  acertos: number;
}

export interface FaixaFechada {
  rotulo: string;
  valorTotal: number;
  ganhadores: GanhadorFechamento[];
  valorPorGanhador: number; // truncado para baixo, 2 casas
  observacao?: string;
}

/**
 * Trunca para baixo a 2 casas. Nota IEEE-754: `x*100` pode ficar logo abaixo do inteiro
 * (ex.: 0.29*100 = 28.9999…), então às vezes perde 1 centavo — aceitável, pois a política é
 * arredondar PARA BAIXO e a sobra fica no caixa (nunca paga a mais).
 */
function truncar2(n: number): number {
  return Math.floor(n * 100) / 100;
}

/**
 * Aplica a política de arredondamento do fechamento sobre a apuração do motor:
 * valor por ganhador truncado para baixo (2 casas). A sobra fica no caixa (não exibida).
 * As linhas da regra 50/50 já vêm separadas do motor — aqui só truncamos cada uma.
 */
export function fecharApuracao(apuracao: Apuracao): FaixaFechada[] {
  return apuracao.faixas.map((f) => ({
    rotulo: f.rotulo,
    valorTotal: f.valorTotal,
    ganhadores: f.ganhadores.map((g) => ({ numero: g.numero, nome: g.nome, acertos: g.acertos })),
    valorPorGanhador: truncar2(f.valorPorGanhador),
    observacao: f.observacao,
  }));
}
```

- [ ] **Step 4: Rodar e ver passar** — `npx vitest run`.

---

### Task 2: Query de dados do fechamento

**Files:** Create `lib/fechamento/queries.ts`.

- [ ] **Step 1: Criar `lib/fechamento/queries.ts`**

```ts
import { prisma } from '@/lib/db';
import { calcularAcertos } from '@/lib/bolao/acertos';
import { apurarPremios } from '@/lib/bolao/premios';
import { fecharApuracao, type FaixaFechada } from './rateio';

export interface DadosFechamento {
  temSorteio: boolean;
  faixas: FaixaFechada[];
}

// Precondição: o chamador já verificou que `bolaoId` pertence ao organizador logado.
export async function dadosFechamento(bolaoId: string): Promise<DadosFechamento> {
  const bolao = await prisma.bolao.findUnique({
    where: { id: bolaoId },
    select: {
      universoMin: true,
      universoMax: true,
      dezenasPorCartela: true,
      dezenasPorConcurso: true,
      dezenasSorteadas: true,
      faixas: { select: { tipo: true, descricao: true, valor: true } },
    },
  });
  if (!bolao) return { temSorteio: false, faixas: [] };

  const cartelas = await prisma.cartela.findMany({
    where: { bolaoId, ativa: true },
    select: {
      id: true,
      numero: true,
      nome: true,
      dezenas: true,
      _count: { select: { pagamentos: true } },
    },
  });

  const sorteadas = new Set(bolao.dezenasSorteadas);
  const cartelasComAcertos = cartelas.map((c) => ({
    id: c.id,
    numero: c.numero,
    nome: c.nome,
    dezenas: c.dezenas,
    emDia: c._count.pagamentos > 0,
    acertos: calcularAcertos(c.dezenas, sorteadas),
  }));

  const faixas = bolao.faixas.map((f) => ({
    tipo: f.tipo,
    descricao: f.descricao,
    valor: Number(f.valor),
  }));

  const config = {
    universoMin: bolao.universoMin,
    universoMax: bolao.universoMax,
    dezenasPorCartela: bolao.dezenasPorCartela,
    dezenasPorConcurso: bolao.dezenasPorConcurso,
  };

  const apuracao = apurarPremios(cartelasComAcertos, faixas, config);
  return { temSorteio: bolao.dezenasSorteadas.length > 0, faixas: fecharApuracao(apuracao) };
}
```

- [ ] **Step 2: Type-check** — `npx tsc --noEmit`. Se o TS reclamar da atribuição de `f.tipo` (Prisma `TipoFaixa`) ao `FaixaPremio.tipo` do motor, os dois enums são o mesmo union de string literais e devem ser compatíveis; se não forem, reporte (NEEDS_CONTEXT) em vez de forçar um cast.

---

### Task 3: Aba Fechamento (BolaoTabs)

**Files:** Modify `app/admin/boloes/[id]/BolaoTabs.tsx`.

- [ ] **Step 1: Reescrever `BolaoTabs.tsx`** com a 6ª aba e a detecção da aba ativa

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
          : pathname.startsWith(`${base}/fechamento`)
            ? 'fechamento'
            : 'config';
  return (
    <Tabs value={valor} variant="scrollable" scrollButtons="auto">
      <Tab label="Configuração" value="config" component={Link} href={base} />
      <Tab label="Cartelas" value="cartelas" component={Link} href={`${base}/cartelas`} />
      <Tab label="Concursos" value="concursos" component={Link} href={`${base}/concursos`} />
      <Tab label="Classificação" value="classificacao" component={Link} href={`${base}/classificacao`} />
      <Tab label="Pagamentos" value="pagamentos" component={Link} href={`${base}/pagamentos`} />
      <Tab label="Fechamento" value="fechamento" component={Link} href={`${base}/fechamento`} />
    </Tabs>
  );
}
```

- [ ] **Step 2: Verificar build** — `npm run build`.

---

### Task 4: Tela de fechamento

**Files:** Create `app/admin/boloes/[id]/fechamento/{Fechamento,page}.tsx`.

- [ ] **Step 1: Criar `fechamento/Fechamento.tsx`** (apresentacional — NO `'use client'`)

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

interface Ganhador { numero: number; nome: string; acertos: number; }
interface FaixaFechada {
  rotulo: string; valorTotal: number; ganhadores: Ganhador[]; valorPorGanhador: number; observacao?: string;
}
export interface DadosFechamento { temSorteio: boolean; faixas: FaixaFechada[]; }

const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export default function Fechamento({ dados }: { dados: DadosFechamento }) {
  if (!dados.temSorteio) {
    return <Alert severity="info">Lance um concurso para apurar o fechamento.</Alert>;
  }

  return (
    <Stack spacing={2}>
      {dados.faixas.map((f, i) => (
        <Card key={i}>
          <CardContent>
            <Typography variant="subtitle1">{f.rotulo} — {brl(f.valorTotal)}</Typography>
            {f.observacao && (
              <Typography variant="body2" color="text.secondary">{f.observacao}</Typography>
            )}
            {f.ganhadores.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Sem ganhadores (não reclamado).
              </Typography>
            ) : (
              <>
                <Typography variant="body2" sx={{ mt: 1 }}>
                  {f.ganhadores.length} ganhador(es) · {brl(f.valorPorGanhador)} cada
                </Typography>
                <Table size="small" sx={{ mt: 1 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Nº</TableCell>
                      <TableCell>Nome</TableCell>
                      <TableCell align="right">Acertos</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {f.ganhadores.map((g) => (
                      <TableRow key={g.numero}>
                        <TableCell>{g.numero}</TableCell>
                        <TableCell>{g.nome}</TableCell>
                        <TableCell align="right">{g.acertos}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </>
            )}
          </CardContent>
        </Card>
      ))}
    </Stack>
  );
}
```

- [ ] **Step 2: Criar `fechamento/page.tsx`** (server)

```tsx
import { notFound } from 'next/navigation';
import { acessoAoBolao } from '@/lib/boloes/acesso';
import { dadosFechamento } from '@/lib/fechamento/queries';
import Fechamento from './Fechamento';

export default async function FechamentoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const acesso = await acessoAoBolao(id);
  if (!acesso) notFound();

  const dados = await dadosFechamento(id);
  return <Fechamento dados={dados} />;
}
```

- [ ] **Step 3: Verificar build + runtime** — `npm run build`; abrir `/admin/boloes/<id>/fechamento`: com concurso(s) + cartelas em dia, ver os ganhadores e o valor por ganhador por faixa; sem sorteio, o aviso.

---

### Task 5: Verificação final

**Files:** none.

- [ ] **Step 1: Testes** — `npm test`. Expected: todos os anteriores + **fechamento** (rateio) verdes.

- [ ] **Step 2: Build** — `npm run build`. Expected: compila com a rota nova (`/admin/boloes/[id]/fechamento`).

- [ ] **Step 3: Fluxo manual** (banco no ar + login) — num bolão com concurso, cartelas e pagamentos: abrir a aba Fechamento, conferir que só cartelas em dia entram, os valores por ganhador por faixa (arredondados), as observações (regra 50/50 se aplicável) e os avisos. Reporte o que verificou; o teste fino fica para o Adrian.

---

## Definição de pronto (fim do Plano 7)

- `npm test` passa (inclui `lib/fechamento/rateio`).
- `npm run build` compila com a rota nova.
- Logado, num bolão com sorteio/cartelas/pagamentos, o organizador vê o fechamento: ganhadores e valor final por ganhador por faixa, com a elegibilidade "em dia" real e o arredondamento truncado — tudo escopado ao próprio organizador.
- **Nada commitado** — tudo na working tree para o Adrian.

## Próximo plano

**Plano 8 — Encerramento + PDF:** marcar o bolão como `ENCERRADO` e exportar o PDF no formato atual do cliente (cabeçalho-resumo, grade 1–60, líderes, ganhadores do fechamento).
