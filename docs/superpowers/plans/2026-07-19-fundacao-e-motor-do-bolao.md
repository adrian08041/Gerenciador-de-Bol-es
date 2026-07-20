# Fundação + Motor do Bolão — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Colocar de pé o esqueleto do app (Next.js + MUI) e entregar o **motor do bolão** (`lib/bolao/`) totalmente testado — cálculo de acertos, classificação e apuração de prêmios com a regra 50/50.

**Architecture:** Next.js 16 (App Router, TypeScript) como app único; toda a lógica de negócio vive em `lib/bolao/` como **funções puras** (sem banco, sem UI) validadas por testes unitários (Vitest) com fixtures extraídas dos PDFs reais do cliente. A UI (MUI) entra só como esqueleto de boot nesta fase; telas reais vêm nos planos seguintes.

**Tech Stack:** Next.js 16, TypeScript, MUI (Material UI) + MUI X DataGrid (versão atual/latest), Emotion, Vitest.

---

## Contexto para quem executa (zero contexto do domínio)

- Um **bolão** acompanha vários **concursos** da Mega-Sena. Cada concurso sorteia 6 dezenas (1–60), que se **acumulam** num conjunto único.
- Cada **cartela** tem 10 dezenas. Os **acertos** de uma cartela = quantas das suas 10 dezenas estão no conjunto acumulado (dezena repetida entre concursos conta **uma vez**).
- **Classificação (exibição, relativa):** "mais pontos" = maior nº de acertos observado; "menos pontos" = menor.
- **Prêmios (faixas):**
  - `TODAS_DEZENAS` (absoluto): ganhador = `acertos == dezenasPorCartela`.
  - `UMA_ABAIXO` (absoluto): ganhador = `acertos == dezenasPorCartela - 1`.
  - `MENOS_PONTOS` (relativo): ganhadores = quem tem o **menor** acerto entre os elegíveis.
  - `SEGUNDA_RODADA`: mecânica a confirmar com o cliente — não apurada automaticamente ainda.
  - Só entram no rateio cartelas **em dia** (`emDia === true`).
  - **Regra 50/50:** se `UMA_ABAIXO` não tiver ganhador, seu valor divide 50% para o grupo "mais pontos" (maior acerto entre elegíveis) e 50% para "menos pontos" (menor acerto), cada metade rateada em partes iguais.
- Fonte da verdade do design: `docs/superpowers/specs/2026-07-19-gerenciador-de-boloes-design.md`.

## File Structure (criados nesta fase)

- `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs` — scaffold Next.js.
- `app/layout.tsx` — root layout com `ThemeProvider` do MUI.
- `app/page.tsx` — página de boot (placeholder).
- `lib/theme.ts` — tema MUI (palette verde/âmbar, light/dark).
- `lib/registry/ThemeRegistry.tsx` — integração Emotion + MUI com App Router (SSR).
- `lib/bolao/types.ts` — tipos de domínio do motor.
- `lib/bolao/acertos.ts` — `unirDezenasSorteadas`, `calcularAcertos`.
- `lib/bolao/classificacao.ts` — `classificar`.
- `lib/bolao/premios.ts` — `apurarPremios` (+ regra 50/50).
- `lib/bolao/index.ts` — reexporta a API pública do motor.
- `lib/bolao/__fixtures__/bolao-real.ts` — dados reais dos PDFs para testes.
- `lib/bolao/*.test.ts` — testes unitários (Vitest).
- `vitest.config.ts` — config do Vitest.

---

### Task 0: Branch de trabalho

- [ ] **Step 1: Criar branch a partir de `master`**

Run:
```bash
git checkout -b feat/fundacao-motor
```
Expected: "Switched to a new branch 'feat/fundacao-motor'"

---

### Task 1: Scaffold do Next.js (TypeScript, App Router, sem Tailwind)

O repositório já contém `docs/`, `.gitignore` e os PDFs. `create-next-app` recusa rodar em diretório não-vazio, então geramos num diretório temporário e copiamos para a raiz.

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `app/layout.tsx`, `app/page.tsx`, etc. (gerados)

- [ ] **Step 1: Gerar o scaffold num diretório temporário**

Run:
```bash
npx create-next-app@latest scaffold-tmp --ts --app --no-tailwind --eslint --no-src-dir --import-alias "@/*" --use-npm
```
Expected: cria `scaffold-tmp/` com o projeto Next.js. (Como o diretório pai já é um repo git, o create-next-app não cria outro `.git`.)

> Nota: o nome do diretório temporário **não pode** começar com ponto — o `create-next-app` valida o nome como pacote npm e aborta se começar com `.`. Turbopack é o padrão no Next 16; não passe flag para desativá-lo.

- [ ] **Step 2: Mover os arquivos gerados para a raiz e remover o temporário**

Run:
```bash
cp -r scaffold-tmp/. .
rm -rf scaffold-tmp
```
Expected: `package.json`, `app/`, `tsconfig.json` etc. agora na raiz do repo.

- [ ] **Step 3: Restaurar as entradas customizadas do `.gitignore`**

O scaffold sobrescreveu o `.gitignore`. Garanta que estas linhas existam ao final do arquivo (adicione se faltarem):
```
# Arquivos temporários de trabalho
scratchpad/
scaffold-tmp/

# Prisma
prisma/*.db
```

- [ ] **Step 4: Instalar dependências e subir o dev server**

Run:
```bash
npm install
npm run dev
```
Expected: servidor sobe em `http://localhost:3000` sem erros. Encerre com Ctrl+C.

- [ ] **Step 5: Verificar o build de produção**

Run:
```bash
npm run build
```
Expected: build conclui com sucesso ("Compiled successfully").

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js 16 (App Router, TypeScript, sem Tailwind)"
```

---

### Task 2: Configurar MUI (tema + registry SSR) e página de boot

MUI com App Router precisa de um "registry" Emotion para o SSR não quebrar os estilos.

**Files:**
- Create: `lib/theme.ts`, `lib/registry/ThemeRegistry.tsx`
- Modify: `app/layout.tsx`, `app/page.tsx`

- [ ] **Step 1: Instalar MUI, Emotion e DataGrid**

Run:
```bash
npm install @mui/material @mui/icons-material @emotion/react @emotion/styled @emotion/cache @mui/x-data-grid
```
Expected: pacotes adicionados sem erro.

- [ ] **Step 2: Criar o tema** — `lib/theme.ts`

```ts
'use client';

import { createTheme } from '@mui/material/styles';

// Verde esmeralda (sorte/loteria) como primary; dourado-âmbar para prêmios/líderes.
export const theme = createTheme({
  cssVariables: true,
  palette: {
    primary: { main: '#059669' },   // emerald 600
    secondary: { main: '#d97706' },  // amber 600
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: 'Roboto, system-ui, -apple-system, sans-serif',
  },
});
```

- [ ] **Step 3: Criar o ThemeRegistry (Emotion + SSR)** — `lib/registry/ThemeRegistry.tsx`

```tsx
'use client';

import * as React from 'react';
import createCache from '@emotion/cache';
import { CacheProvider } from '@emotion/react';
import { useServerInsertedHTML } from 'next/navigation';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { theme } from '@/lib/theme';

export default function ThemeRegistry({ children }: { children: React.ReactNode }) {
  const [{ cache, flush }] = React.useState(() => {
    const cache = createCache({ key: 'mui', prepend: true });
    cache.compat = true;
    const prevInsert = cache.insert;
    let inserted: string[] = [];
    cache.insert = (...args) => {
      const serialized = args[1];
      if (cache.inserted[serialized.name] === undefined) inserted.push(serialized.name);
      return prevInsert(...args);
    };
    const flush = () => {
      const prev = inserted;
      inserted = [];
      return prev;
    };
    return { cache, flush };
  });

  useServerInsertedHTML(() => {
    const names = flush();
    if (names.length === 0) return null;
    let styles = '';
    for (const name of names) styles += cache.inserted[name];
    return (
      <style
        data-emotion={`${cache.key} ${names.join(' ')}`}
        dangerouslySetInnerHTML={{ __html: styles }}
      />
    );
  });

  return (
    <CacheProvider value={cache}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </CacheProvider>
  );
}
```

- [ ] **Step 4: Envolver o app com o registry** — `app/layout.tsx`

```tsx
import type { Metadata } from 'next';
import ThemeRegistry from '@/lib/registry/ThemeRegistry';

export const metadata: Metadata = {
  title: 'Gerenciador de Bolões',
  description: 'Gestão de bolões da Mega-Sena',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <ThemeRegistry>{children}</ThemeRegistry>
      </body>
    </html>
  );
}
```

- [ ] **Step 5: Página de boot usando MUI** — `app/page.tsx`

```tsx
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';

export default function HomePage() {
  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Stack spacing={2} alignItems="flex-start">
        <Typography variant="h4" component="h1">
          Gerenciador de Bolões
        </Typography>
        <Typography color="text.secondary">
          Fundação instalada. Motor do bolão em construção.
        </Typography>
        <Button variant="contained">Começar</Button>
      </Stack>
    </Container>
  );
}
```

- [ ] **Step 6: Verificar o boot com MUI**

Run:
```bash
npm run dev
```
Expected: `http://localhost:3000` mostra o título e um botão MUI verde (primary), sem erro de hidratação no console. Encerre com Ctrl+C.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: configura tema MUI e registry SSR (Emotion) com página de boot"
```

---

### Task 3: Configurar Vitest para testes unitários

**Files:**
- Create: `vitest.config.ts`
- Modify: `package.json` (script `test`)

- [ ] **Step 1: Instalar o Vitest**

Run:
```bash
npm install -D vitest
```
Expected: dependência adicionada.

- [ ] **Step 2: Criar a config** — `vitest.config.ts`

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['lib/**/*.test.ts'],
  },
});
```

- [ ] **Step 3: Adicionar o script de teste** — em `package.json`, dentro de `"scripts"`:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 4: Smoke test** — criar `lib/bolao/smoke.test.ts`

```ts
import { describe, it, expect } from 'vitest';

describe('ambiente de testes', () => {
  it('roda', () => {
    expect(1 + 1).toBe(2);
  });
});
```

- [ ] **Step 5: Rodar e ver passar**

Run:
```bash
npm test
```
Expected: 1 teste passa.

- [ ] **Step 6: Remover o smoke test e commitar**

```bash
rm lib/bolao/smoke.test.ts
git add -A
git commit -m "chore: configura Vitest para testes unitários do motor"
```

---

### Task 4: Tipos de domínio do motor

**Files:**
- Create: `lib/bolao/types.ts`

- [ ] **Step 1: Criar os tipos** — `lib/bolao/types.ts`

```ts
export interface ConfigBolao {
  universoMin: number;
  universoMax: number;
  dezenasPorCartela: number;
  dezenasPorConcurso: number;
}

export const CONFIG_MEGA_SENA: ConfigBolao = {
  universoMin: 1,
  universoMax: 60,
  dezenasPorCartela: 10,
  dezenasPorConcurso: 6,
};

export interface Cartela {
  id: string;
  numero: number;
  nome: string;
  dezenas: number[];
  /** true = pagamento em dia (elegível a prêmio) */
  emDia: boolean;
}

export interface Concurso {
  numero: number;
  dezenas: number[];
}

export type TipoFaixa = 'TODAS_DEZENAS' | 'UMA_ABAIXO' | 'MENOS_PONTOS' | 'SEGUNDA_RODADA';

export interface FaixaPremio {
  tipo: TipoFaixa;
  descricao: string;
  valor: number;
}

export interface CartelaComAcertos extends Cartela {
  acertos: number;
}
```

- [ ] **Step 2: Verificar type-check**

Run:
```bash
npx tsc --noEmit
```
Expected: sem erros.

- [ ] **Step 3: Commit**

```bash
git add lib/bolao/types.ts
git commit -m "feat: tipos de domínio do motor do bolão"
```

---

### Task 5: Cálculo de acertos (com fixtures reais)

REQUIRED SUB-SKILL: @superpowers:test-driven-development

**Files:**
- Create: `lib/bolao/__fixtures__/bolao-real.ts`, `lib/bolao/acertos.ts`, `lib/bolao/acertos.test.ts`

- [ ] **Step 1: Criar as fixtures dos PDFs reais** — `lib/bolao/__fixtures__/bolao-real.ts`

```ts
import type { Concurso } from '../types';

// Concursos 3021–3026 do "BOLÃO SUCESSO PATOS" (início 20/06/2026).
export const CONCURSOS_REAIS: Concurso[] = [
  { numero: 3021, dezenas: [16, 19, 22, 24, 46, 58] },
  { numero: 3022, dezenas: [2, 3, 8, 11, 17, 22] },
  { numero: 3023, dezenas: [22, 25, 30, 31, 39, 60] },
  { numero: 3024, dezenas: [13, 39, 42, 44, 47, 49] },
  { numero: 3025, dezenas: [7, 14, 16, 21, 33, 58] },
  { numero: 3026, dezenas: [14, 19, 42, 45, 48, 54] },
];

// Conjunto acumulado esperado: 28 dezenas distintas.
export const DEZENAS_ACUMULADAS_ESPERADAS = [
  2, 3, 7, 8, 11, 13, 14, 16, 17, 19, 21, 22, 24, 25, 30, 31, 33, 39, 42, 44,
  45, 46, 47, 48, 49, 54, 58, 60,
];

// Cartelas reais com acertos conhecidos após os 6 concursos.
export const CARTELA_WILLAN = {
  nome: 'Willan caetano reis',
  dezenas: [13, 21, 27, 33, 39, 42, 46, 49, 52, 58],
  acertosEsperados: 8,
};

export const CARTELA_DISK_BEBIDAS = {
  nome: 'Disk bebidas cruzeiro 4',
  dezenas: [1, 4, 9, 18, 32, 38, 51, 52, 57, 59],
  acertosEsperados: 0,
};

export const CARTELA_ALTAIR = {
  nome: 'Altair gervasio',
  dezenas: [3, 8, 17, 19, 22, 33, 38, 42, 48, 54],
  acertosEsperados: 9,
};
```

- [ ] **Step 2: Escrever o teste que falha** — `lib/bolao/acertos.test.ts`

```ts
import { describe, it, expect } from 'vitest';
import { unirDezenasSorteadas, calcularAcertos } from './acertos';
import {
  CONCURSOS_REAIS,
  DEZENAS_ACUMULADAS_ESPERADAS,
  CARTELA_WILLAN,
  CARTELA_DISK_BEBIDAS,
  CARTELA_ALTAIR,
} from './__fixtures__/bolao-real';

describe('unirDezenasSorteadas', () => {
  it('acumula as dezenas distintas dos concursos (repetidas contam 1x)', () => {
    const sorteadas = unirDezenasSorteadas(CONCURSOS_REAIS);
    expect(sorteadas.size).toBe(28);
    expect([...sorteadas].sort((a, b) => a - b)).toEqual(DEZENAS_ACUMULADAS_ESPERADAS);
  });

  it('retorna conjunto vazio quando não há concursos', () => {
    expect(unirDezenasSorteadas([]).size).toBe(0);
  });
});

describe('calcularAcertos', () => {
  const sorteadas = unirDezenasSorteadas(CONCURSOS_REAIS);

  it('conta 8 acertos para a cartela Willan (dado real)', () => {
    expect(calcularAcertos(CARTELA_WILLAN.dezenas, sorteadas)).toBe(
      CARTELA_WILLAN.acertosEsperados,
    );
  });

  it('conta 0 acertos para a cartela Disk bebidas (dado real)', () => {
    expect(calcularAcertos(CARTELA_DISK_BEBIDAS.dezenas, sorteadas)).toBe(0);
  });

  it('conta 9 acertos para a cartela Altair (dado real)', () => {
    expect(calcularAcertos(CARTELA_ALTAIR.dezenas, sorteadas)).toBe(9);
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run:
```bash
npm test
```
Expected: FALHA ("Failed to resolve import './acertos'" ou função indefinida).

- [ ] **Step 4: Implementar** — `lib/bolao/acertos.ts`

```ts
import type { Concurso } from './types';

/** União das dezenas de todos os concursos (dezena repetida conta uma vez). */
export function unirDezenasSorteadas(concursos: Concurso[]): Set<number> {
  const sorteadas = new Set<number>();
  for (const concurso of concursos) {
    for (const dezena of concurso.dezenas) {
      sorteadas.add(dezena);
    }
  }
  return sorteadas;
}

/** Quantas dezenas da cartela já foram sorteadas. */
export function calcularAcertos(dezenasCartela: number[], sorteadas: Set<number>): number {
  let total = 0;
  for (const dezena of dezenasCartela) {
    if (sorteadas.has(dezena)) total += 1;
  }
  return total;
}
```

- [ ] **Step 5: Rodar e ver passar**

Run:
```bash
npm test
```
Expected: todos os testes de `acertos` passam.

- [ ] **Step 6: Commit**

```bash
git add lib/bolao/acertos.ts lib/bolao/acertos.test.ts lib/bolao/__fixtures__/bolao-real.ts
git commit -m "feat: cálculo de acertos do bolão com fixtures reais (TDD)"
```

---

### Task 6: Classificação (mais/menos pontos, contadores)

REQUIRED SUB-SKILL: @superpowers:test-driven-development

**Files:**
- Create: `lib/bolao/classificacao.ts`, `lib/bolao/classificacao.test.ts`

- [ ] **Step 1: Escrever o teste que falha** — `lib/bolao/classificacao.test.ts`

```ts
import { describe, it, expect } from 'vitest';
import { classificar } from './classificacao';
import type { Cartela } from './types';

function cartela(numero: number, dezenas: number[], emDia = true): Cartela {
  return { id: String(numero), numero, nome: `Cartela ${numero}`, dezenas, emDia };
}

describe('classificar', () => {
  // Sorteadas: 1..5. Cartela A acerta 3, B acerta 1, C acerta 3.
  const sorteadas = new Set([1, 2, 3, 4, 5]);
  const cartelas = [
    cartela(1, [1, 2, 3, 40, 50]), // 3 acertos
    cartela(2, [1, 41, 42, 43, 44]), // 1 acerto
    cartela(3, [3, 4, 5, 45, 46]), // 3 acertos
  ];

  it('ordena por acertos desc e depois por número asc', () => {
    const r = classificar(cartelas, sorteadas);
    expect(r.cartelas.map((c) => c.numero)).toEqual([1, 3, 2]);
    expect(r.cartelas.map((c) => c.acertos)).toEqual([3, 3, 1]);
  });

  it('identifica líderes de mais e de menos pontos', () => {
    const r = classificar(cartelas, sorteadas);
    expect(r.maxAcertos).toBe(3);
    expect(r.minAcertos).toBe(1);
    expect(r.lideresMaisPontos.map((c) => c.numero)).toEqual([1, 3]);
    expect(r.lideresMenosPontos.map((c) => c.numero)).toEqual([2]);
  });

  it('conta cartelas por número de acertos', () => {
    const r = classificar(cartelas, sorteadas);
    expect(r.contagemPorAcertos.get(3)).toBe(2);
    expect(r.contagemPorAcertos.get(1)).toBe(1);
  });

  it('lida com lista vazia sem quebrar', () => {
    const r = classificar([], sorteadas);
    expect(r.cartelas).toEqual([]);
    expect(r.lideresMaisPontos).toEqual([]);
    expect(r.lideresMenosPontos).toEqual([]);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run:
```bash
npm test
```
Expected: FALHA (import './classificacao' não resolve).

- [ ] **Step 3: Implementar** — `lib/bolao/classificacao.ts`

```ts
import type { Cartela, CartelaComAcertos } from './types';
import { calcularAcertos } from './acertos';

export interface Classificacao {
  /** Ordenadas por acertos desc, depois número asc. */
  cartelas: CartelaComAcertos[];
  maxAcertos: number;
  minAcertos: number;
  lideresMaisPontos: CartelaComAcertos[];
  lideresMenosPontos: CartelaComAcertos[];
  contagemPorAcertos: Map<number, number>;
}

export function classificar(cartelas: Cartela[], sorteadas: Set<number>): Classificacao {
  const comAcertos: CartelaComAcertos[] = cartelas.map((c) => ({
    ...c,
    acertos: calcularAcertos(c.dezenas, sorteadas),
  }));

  comAcertos.sort((a, b) => b.acertos - a.acertos || a.numero - b.numero);

  const contagemPorAcertos = new Map<number, number>();
  for (const c of comAcertos) {
    contagemPorAcertos.set(c.acertos, (contagemPorAcertos.get(c.acertos) ?? 0) + 1);
  }

  if (comAcertos.length === 0) {
    return {
      cartelas: [],
      maxAcertos: 0,
      minAcertos: 0,
      lideresMaisPontos: [],
      lideresMenosPontos: [],
      contagemPorAcertos,
    };
  }

  const valores = comAcertos.map((c) => c.acertos);
  const maxAcertos = Math.max(...valores);
  const minAcertos = Math.min(...valores);

  return {
    cartelas: comAcertos,
    maxAcertos,
    minAcertos,
    lideresMaisPontos: comAcertos.filter((c) => c.acertos === maxAcertos),
    lideresMenosPontos: comAcertos.filter((c) => c.acertos === minAcertos),
    contagemPorAcertos,
  };
}
```

- [ ] **Step 4: Rodar e ver passar**

Run:
```bash
npm test
```
Expected: todos os testes de `classificacao` passam.

- [ ] **Step 5: Commit**

```bash
git add lib/bolao/classificacao.ts lib/bolao/classificacao.test.ts
git commit -m "feat: classificação do bolão (líderes e contadores) (TDD)"
```

---

### Task 7: Apuração de prêmios (faixas + regra 50/50)

REQUIRED SUB-SKILL: @superpowers:test-driven-development

**Files:**
- Create: `lib/bolao/premios.ts`, `lib/bolao/premios.test.ts`
- Create: `lib/bolao/index.ts`

- [ ] **Step 1: Escrever o teste que falha** — `lib/bolao/premios.test.ts`

```ts
import { describe, it, expect } from 'vitest';
import { apurarPremios } from './premios';
import { CONFIG_MEGA_SENA } from './types';
import type { CartelaComAcertos, FaixaPremio } from './types';

const FAIXAS: FaixaPremio[] = [
  { tipo: 'TODAS_DEZENAS', descricao: '10 dezenas', valor: 26000 },
  { tipo: 'UMA_ABAIXO', descricao: '9 dezenas', valor: 3300 },
  { tipo: 'MENOS_PONTOS', descricao: 'Menos pontos', valor: 2300 },
];

function c(numero: number, acertos: number, emDia = true): CartelaComAcertos {
  return { id: String(numero), numero, nome: `C${numero}`, dezenas: [], emDia, acertos };
}

const faixa = (r: ReturnType<typeof apurarPremios>, rotuloInclui: string) =>
  r.faixas.find((f) => f.rotulo.includes(rotuloInclui))!;

describe('apurarPremios', () => {
  it('rateia a faixa TODAS_DEZENAS entre os que gabaritaram e em dia', () => {
    const cartelas = [c(1, 10), c(2, 10), c(3, 9), c(4, 3)];
    const r = apurarPremios(cartelas, FAIXAS, CONFIG_MEGA_SENA);
    const f = faixa(r, '10 dezenas');
    expect(f.ganhadores.map((g) => g.numero)).toEqual([1, 2]);
    expect(f.valorPorGanhador).toBe(13000);
  });

  it('ignora cartelas que não estão em dia', () => {
    const cartelas = [c(1, 10, false), c(2, 10, true)];
    const r = apurarPremios(cartelas, FAIXAS, CONFIG_MEGA_SENA);
    const f = faixa(r, '10 dezenas');
    expect(f.ganhadores.map((g) => g.numero)).toEqual([2]);
    expect(f.valorPorGanhador).toBe(26000);
  });

  it('rateia UMA_ABAIXO quando há ganhador de 9', () => {
    const cartelas = [c(1, 9), c(2, 9), c(3, 5)];
    const r = apurarPremios(cartelas, FAIXAS, CONFIG_MEGA_SENA);
    const f = faixa(r, '9 dezenas');
    expect(f.ganhadores.map((g) => g.numero)).toEqual([1, 2]);
    expect(f.valorPorGanhador).toBe(1650);
  });

  it('aplica a regra 50/50 quando NÃO há ganhador de 9', () => {
    // Ninguém com 9. Máximo elegível = 7 (c1), mínimo = 2 (c3).
    const cartelas = [c(1, 7), c(2, 5), c(3, 2)];
    const r = apurarPremios(cartelas, FAIXAS, CONFIG_MEGA_SENA);

    const mais = faixa(r, '50% mais pontos');
    const menos = faixa(r, '50% menos pontos');

    expect(mais.valorTotal).toBe(1650);
    expect(mais.ganhadores.map((g) => g.numero)).toEqual([1]);
    expect(mais.valorPorGanhador).toBe(1650);

    expect(menos.valorTotal).toBe(1650);
    expect(menos.ganhadores.map((g) => g.numero)).toEqual([3]);
    expect(menos.valorPorGanhador).toBe(1650);

    // Não deve existir a faixa "9 dezenas" normal quando cai no fallback.
    expect(r.faixas.find((f) => f.rotulo === '9 dezenas')).toBeUndefined();
  });

  it('rateia MENOS_PONTOS entre os de menor acerto elegível', () => {
    const cartelas = [c(1, 7), c(2, 2), c(3, 2)];
    const r = apurarPremios(cartelas, FAIXAS, CONFIG_MEGA_SENA);
    const f = faixa(r, 'Menos pontos');
    expect(f.ganhadores.map((g) => g.numero)).toEqual([2, 3]);
    expect(f.valorPorGanhador).toBe(1150);
  });

  it('inclui SEGUNDA_RODADA sem apurar ganhadores (mecânica a confirmar)', () => {
    const faixasSeg: FaixaPremio[] = [
      { tipo: 'SEGUNDA_RODADA', descricao: '2ª rodada', valor: 1136 },
    ];
    const r = apurarPremios([c(1, 9)], faixasSeg, CONFIG_MEGA_SENA);
    const f = faixa(r, '2ª rodada');
    expect(f.ganhadores).toEqual([]);
    expect(f.valorPorGanhador).toBe(0);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run:
```bash
npm test
```
Expected: FALHA (import './premios' não resolve).

- [ ] **Step 3: Implementar** — `lib/bolao/premios.ts`

```ts
import type { CartelaComAcertos, ConfigBolao, FaixaPremio } from './types';

export interface ResultadoFaixa {
  rotulo: string;
  valorTotal: number;
  ganhadores: CartelaComAcertos[];
  valorPorGanhador: number;
  observacao?: string;
}

export interface Apuracao {
  faixas: ResultadoFaixa[];
}

function rateio(valorTotal: number, ganhadores: CartelaComAcertos[]): number {
  return ganhadores.length > 0 ? valorTotal / ganhadores.length : 0;
}

/**
 * Apura os prêmios de um bolão. Só cartelas em dia entram no rateio.
 * Critérios: TODAS_DEZENAS/UMA_ABAIXO são absolutos; MENOS_PONTOS é relativo.
 * Regra 50/50: sem ganhador de UMA_ABAIXO, o valor divide entre líderes (mais)
 * e lanterna (menos) dos elegíveis.
 */
export function apurarPremios(
  cartelas: CartelaComAcertos[],
  faixas: FaixaPremio[],
  config: ConfigBolao,
): Apuracao {
  const elegiveis = cartelas.filter((c) => c.emDia);
  const acertos = elegiveis.map((c) => c.acertos);
  const maxElegivel = acertos.length ? Math.max(...acertos) : 0;
  const minElegivel = acertos.length ? Math.min(...acertos) : 0;
  const porTipo = (tipo: FaixaPremio['tipo']) => faixas.find((f) => f.tipo === tipo);

  const resultado: ResultadoFaixa[] = [];

  const fTodas = porTipo('TODAS_DEZENAS');
  if (fTodas) {
    const ganhadores = elegiveis.filter((c) => c.acertos === config.dezenasPorCartela);
    resultado.push({
      rotulo: fTodas.descricao,
      valorTotal: fTodas.valor,
      ganhadores,
      valorPorGanhador: rateio(fTodas.valor, ganhadores),
    });
  }

  const fUma = porTipo('UMA_ABAIXO');
  if (fUma) {
    const ganhadores = elegiveis.filter((c) => c.acertos === config.dezenasPorCartela - 1);
    if (ganhadores.length > 0) {
      resultado.push({
        rotulo: fUma.descricao,
        valorTotal: fUma.valor,
        ganhadores,
        valorPorGanhador: rateio(fUma.valor, ganhadores),
      });
    } else {
      const metade = fUma.valor / 2;
      const grupoMais = elegiveis.filter((c) => c.acertos === maxElegivel);
      const grupoMenos = elegiveis.filter((c) => c.acertos === minElegivel);
      resultado.push({
        rotulo: `${fUma.descricao} — 50% mais pontos (sem ganhador direto)`,
        valorTotal: metade,
        ganhadores: grupoMais,
        valorPorGanhador: rateio(metade, grupoMais),
        observacao: 'Regra 50/50: sem ganhador na faixa; metade para os líderes.',
      });
      resultado.push({
        rotulo: `${fUma.descricao} — 50% menos pontos (sem ganhador direto)`,
        valorTotal: metade,
        ganhadores: grupoMenos,
        valorPorGanhador: rateio(metade, grupoMenos),
        observacao: 'Regra 50/50: sem ganhador na faixa; metade para os de menos pontos.',
      });
    }
  }

  const fMenos = porTipo('MENOS_PONTOS');
  if (fMenos) {
    const ganhadores = elegiveis.filter((c) => c.acertos === minElegivel);
    resultado.push({
      rotulo: fMenos.descricao,
      valorTotal: fMenos.valor,
      ganhadores,
      valorPorGanhador: rateio(fMenos.valor, ganhadores),
    });
  }

  const fSeg = porTipo('SEGUNDA_RODADA');
  if (fSeg) {
    resultado.push({
      rotulo: fSeg.descricao,
      valorTotal: fSeg.valor,
      ganhadores: [],
      valorPorGanhador: 0,
      observacao: 'Mecânica da 2ª rodada a confirmar — apuração manual por ora.',
    });
  }

  return { faixas: resultado };
}
```

- [ ] **Step 4: Rodar e ver passar**

Run:
```bash
npm test
```
Expected: todos os testes de `premios` passam.

- [ ] **Step 5: Criar a API pública do motor** — `lib/bolao/index.ts`

```ts
export * from './types';
export * from './acertos';
export * from './classificacao';
export * from './premios';
```

- [ ] **Step 6: Rodar toda a suíte + type-check**

Run:
```bash
npm test && npx tsc --noEmit
```
Expected: todos os testes passam e sem erros de tipo.

- [ ] **Step 7: Commit**

```bash
git add lib/bolao/premios.ts lib/bolao/premios.test.ts lib/bolao/index.ts
git commit -m "feat: apuração de prêmios com regra 50/50 (TDD)"
```

---

## Definição de pronto (fim do Plano 1)

- `npm run dev` sobe o app com o tema MUI.
- `npm run build` conclui sem erros.
- `npm test` passa: acertos, classificação e apuração de prêmios — incluindo as fixtures reais dos PDFs (Willan = 8, Altair = 9, Disk bebidas = 0) e a regra 50/50.
- Motor exportado por `lib/bolao/index.ts`, pronto para ser consumido pelos planos seguintes (Concursos, Fechamento, Área pública).

## Próximo plano

**Plano 2 — Banco + Auth:** Prisma + PostgreSQL (schema das entidades do spec), migrations, seed do organizador e login. O motor deste plano será consumido pela camada de dados (recálculo de `acertos` ao lançar concurso) sem alteração.
