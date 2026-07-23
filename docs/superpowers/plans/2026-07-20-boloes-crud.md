# Bolões — CRUD + Config + Faixas de Prêmio (Plano 3)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) ou superpowers:executing-plans para implementar tarefa a tarefa. Steps usam checkbox (`- [ ]`).
>
> **⚠️ REGRA DESTE PROJETO: NÃO fazer `git commit` nem `git add`.** Deixe tudo na working tree para o Adrian. Nenhuma tarefa tem passo de commit — não adicione.

**Goal:** Dentro da área `/admin`, o organizador cria, lista e edita **bolões** — com a configuração numérica (padrão Mega-Sena), o texto do regulamento e as 4 **faixas de prêmio**. Introduz o **layout admin** (AppBar + Drawer).

**Architecture:** Páginas server-component sob `app/admin/` (protegidas pelo middleware do Plano 2). Mutações via **Server Actions** com validação **Zod** no servidor e `useActionState` para erros. Lógica pura (slug, schema) em `lib/boloes/` com testes Vitest; acesso a dados via Prisma escopado ao organizador da sessão. Layout compartilhado em `app/admin/layout.tsx` (AppBar + Drawer responsivo, MUI v9).

**Tech Stack:** Next.js Server Actions + `useActionState`, Zod, Prisma (v6), MUI v9.

---

## Contexto para quem executa

- Já existem (Planos 1–2, na working tree, branch `feat/fundacao-motor`): motor `lib/bolao/`, banco Postgres (Docker) + Prisma 6 client gerado (`lib/db.ts`), auth (`lib/auth/*`), middleware protegendo `/admin`, login e um `app/admin/page.tsx` placeholder.
- Entidades relevantes (Prisma, ver `prisma/schema.prisma`): `Bolao` (config numérica + `slugPublico` único + `regulamentoTexto` + `organizadorId`), `FaixaPremio` (`@@unique([bolaoId, tipo])`, `valor Decimal`), enums `StatusBolao` e `TipoFaixa` (`TODAS_DEZENAS|UMA_ABAIXO|MENOS_PONTOS|SEGUNDA_RODADA`).
- Sessão: `obterSessao()` de `@/lib/auth/sessao` devolve `{ sub, nome } | null` (`sub` = id do organizador).
- **MUI v9:** em `Stack`, use `sx={{ alignItems: ... }}` (não a prop direta). Evite `Grid` (API mudou) — use `Stack`/`Box`.
- **Decimal do Prisma:** ao ler `valor`, converta com `Number(faixa.valor)` para exibir no form; ao gravar, passe `number` normalmente.

## File Structure

- `lib/boloes/slug.ts` (+ `.test.ts`) — `gerarSlug(nome)`.
- `lib/boloes/faixas-padrao.ts` — as 4 faixas com valores padrão (Mega).
- `lib/boloes/schema.ts` (+ `.test.ts`) — Zod `bolaoInputSchema`, `parseBolaoFormData`, `achatarErros`.
- `lib/boloes/queries.ts` — `listarBoloes`, `obterBolao`.
- `lib/boloes/actions.ts` — Server Actions `criarBolao`, `atualizarBolao`.
- `app/admin/layout.tsx` + `app/admin/AdminShell.tsx` — casca (AppBar + Drawer + Sair).
- `app/admin/page.tsx` — lista de bolões (substitui o placeholder).
- `app/admin/boloes/BolaoForm.tsx` — formulário compartilhado (criar/editar).
- `app/admin/boloes/novo/page.tsx` — criar.
- `app/admin/boloes/[id]/page.tsx` — editar.

---

### Task 1: Slug helper (TDD) + constante de faixas padrão

REQUIRED SUB-SKILL: @superpowers:test-driven-development

**Files:** Create `lib/boloes/slug.ts`, `lib/boloes/slug.test.ts`, `lib/boloes/faixas-padrao.ts`.

- [ ] **Step 1: Teste que falha** — `lib/boloes/slug.test.ts`

```ts
import { describe, it, expect } from 'vitest';
import { gerarSlug } from './slug';

describe('gerarSlug', () => {
  it('normaliza acentos, espaços e maiúsculas', () => {
    expect(gerarSlug('Bolão Sucesso Patos')).toBe('bolao-sucesso-patos');
  });
  it('remove caracteres especiais e hífens duplicados', () => {
    expect(gerarSlug('  Mega!!  da  Sorte  ')).toBe('mega-da-sorte');
  });
  it('usa "bolao" como fallback para entrada vazia', () => {
    expect(gerarSlug('   ')).toBe('bolao');
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npm test`.

- [ ] **Step 3: Implementar** — `lib/boloes/slug.ts`

```ts
export function gerarSlug(nome: string): string {
  const slug = nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // remove acentos (marcas diacríticas combinantes)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-') // não-alfanumérico -> hífen
    .replace(/^-+|-+$/g, ''); // apara hífens das pontas
  return slug || 'bolao';
}
```
> **Nota (copy-safe):** a linha que remove acentos usa marcas diacríticas combinantes que podem corromper na cópia. Use esta forma equivalente e 100% ASCII no lugar dela:
> ```ts
> .replace(/\p{Diacritic}/gu, '') // remove acentos (Unicode property escape + flag u)
> ```
> O resto da função é idêntico. Confirme que os testes de `gerarSlug` passam.

- [ ] **Step 4: Rodar e ver passar** — `npm test`.

- [ ] **Step 5: Criar `lib/boloes/faixas-padrao.ts`**

```ts
import type { TipoFaixa } from '@prisma/client';

export interface FaixaPadrao {
  tipo: TipoFaixa;
  descricao: string;
  valor: number;
}

// Ordem fixa das 4 faixas + valores padrão (exemplo Mega). Editáveis no formulário.
export const FAIXAS_PADRAO: FaixaPadrao[] = [
  { tipo: 'TODAS_DEZENAS', descricao: '10 dezenas', valor: 26000 },
  { tipo: 'UMA_ABAIXO', descricao: '9 dezenas', valor: 3300 },
  { tipo: 'MENOS_PONTOS', descricao: 'Menos pontos', valor: 2300 },
  { tipo: 'SEGUNDA_RODADA', descricao: '2ª rodada', valor: 1136 },
];
```

---

### Task 2: Zod schema + parser de FormData (TDD)

REQUIRED SUB-SKILL: @superpowers:test-driven-development

**Files:** Create `lib/boloes/schema.ts`, `lib/boloes/schema.test.ts`. Add `zod`.

- [ ] **Step 1: Instalar zod** — `npm install zod`

- [ ] **Step 2: Teste que falha** — `lib/boloes/schema.test.ts`

```ts
import { describe, it, expect } from 'vitest';
import { bolaoInputSchema, parseBolaoFormData } from './schema';

const faixasValidas = [
  { tipo: 'TODAS_DEZENAS', descricao: '10', valor: 100 },
  { tipo: 'UMA_ABAIXO', descricao: '9', valor: 50 },
  { tipo: 'MENOS_PONTOS', descricao: 'menos', valor: 30 },
  { tipo: 'SEGUNDA_RODADA', descricao: '2a', valor: 10 },
];

const base = {
  nome: 'Bolão Teste',
  universoMin: 1,
  universoMax: 60,
  dezenasPorCartela: 10,
  dezenasPorConcurso: 6,
  regulamentoTexto: 'regras',
  faixas: faixasValidas,
};

describe('bolaoInputSchema', () => {
  it('aceita uma entrada válida', () => {
    expect(bolaoInputSchema.safeParse(base).success).toBe(true);
  });
  it('rejeita nome vazio', () => {
    expect(bolaoInputSchema.safeParse({ ...base, nome: '  ' }).success).toBe(false);
  });
  it('rejeita universoMax <= universoMin', () => {
    expect(bolaoInputSchema.safeParse({ ...base, universoMin: 60, universoMax: 60 }).success).toBe(false);
  });
  it('rejeita cartela maior que o universo', () => {
    expect(bolaoInputSchema.safeParse({ ...base, dezenasPorCartela: 100 }).success).toBe(false);
  });
});

describe('parseBolaoFormData', () => {
  it('extrai config e as 4 faixas do FormData', () => {
    const fd = new FormData();
    fd.set('nome', 'Bolão X');
    fd.set('universoMin', '1');
    fd.set('universoMax', '60');
    fd.set('dezenasPorCartela', '10');
    fd.set('dezenasPorConcurso', '6');
    fd.set('regulamentoTexto', 'r');
    for (const f of faixasValidas) {
      fd.set(`descricao_${f.tipo}`, f.descricao);
      fd.set(`valor_${f.tipo}`, String(f.valor));
    }
    const parsed = parseBolaoFormData(fd);
    expect(parsed.nome).toBe('Bolão X');
    expect(parsed.faixas).toHaveLength(4);
    // parseBolaoFormData extrai strings cruas; quem coage para number é o schema (z.coerce).
    expect(parsed.faixas[0]).toEqual({ tipo: 'TODAS_DEZENAS', descricao: '10', valor: '100' });
  });
});
```

- [ ] **Step 3: Rodar e ver falhar** — `npm test`.

- [ ] **Step 4: Implementar** — `lib/boloes/schema.ts`

```ts
import { z } from 'zod';

export const TIPOS_FAIXA = [
  'TODAS_DEZENAS',
  'UMA_ABAIXO',
  'MENOS_PONTOS',
  'SEGUNDA_RODADA',
] as const;

export const bolaoInputSchema = z
  .object({
    nome: z.string().trim().min(1, 'Informe o nome do bolão.'),
    universoMin: z.coerce.number().int().min(1, 'A dezena mínima deve ser ao menos 1.'),
    universoMax: z.coerce.number().int().min(1, 'A dezena máxima deve ser ao menos 1.'),
    dezenasPorCartela: z.coerce.number().int().min(1, 'A cartela precisa de ao menos 1 dezena.'),
    dezenasPorConcurso: z.coerce.number().int().min(1, 'O concurso sorteia ao menos 1 dezena.'),
    regulamentoTexto: z.string().default(''),
    faixas: z
      .array(
        z.object({
          tipo: z.enum(TIPOS_FAIXA),
          descricao: z.string().trim().min(1, 'Descrição obrigatória.'),
          valor: z.coerce.number().min(0, 'Valor não pode ser negativo.'),
        }),
      )
      .length(4),
  })
  .refine((d) => d.universoMax > d.universoMin, {
    message: 'O máximo do universo deve ser maior que o mínimo.',
    path: ['universoMax'],
  })
  .refine((d) => d.dezenasPorCartela <= d.universoMax - d.universoMin + 1, {
    message: 'A cartela não pode ter mais dezenas que o universo.',
    path: ['dezenasPorCartela'],
  })
  .refine((d) => d.dezenasPorConcurso <= d.universoMax - d.universoMin + 1, {
    message: 'O sorteio não pode ter mais dezenas que o universo.',
    path: ['dezenasPorConcurso'],
  });

export type BolaoInput = z.infer<typeof bolaoInputSchema>;

export interface BolaoFormState {
  erros?: Record<string, string>;
  mensagem?: string;
}

/** Monta o objeto de entrada a partir do FormData (as 4 faixas pela ordem fixa de TIPOS_FAIXA). */
export function parseBolaoFormData(formData: FormData) {
  return {
    nome: String(formData.get('nome') ?? ''),
    universoMin: String(formData.get('universoMin') ?? ''),
    universoMax: String(formData.get('universoMax') ?? ''),
    dezenasPorCartela: String(formData.get('dezenasPorCartela') ?? ''),
    dezenasPorConcurso: String(formData.get('dezenasPorConcurso') ?? ''),
    regulamentoTexto: String(formData.get('regulamentoTexto') ?? ''),
    faixas: TIPOS_FAIXA.map((tipo) => ({
      tipo,
      descricao: String(formData.get(`descricao_${tipo}`) ?? ''),
      valor: String(formData.get(`valor_${tipo}`) ?? ''),
    })),
  };
}

/** Reduz um ZodError a um mapa campo -> primeira mensagem (faixas viram descricao_TIPO / valor_TIPO). */
export function achatarErros(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const [p0, p1, p2] = issue.path;
    let chave: string;
    if (p0 === 'faixas' && typeof p1 === 'number') {
      chave = `${String(p2)}_${TIPOS_FAIXA[p1]}`;
    } else {
      chave = String(p0);
    }
    if (!out[chave]) out[chave] = issue.message;
  }
  return out;
}
```

- [ ] **Step 5: Rodar e ver passar** — `npm test`.

---

### Task 3: Acesso a dados (queries) + Server Actions

**Files:** Create `lib/boloes/queries.ts`, `lib/boloes/actions.ts`.

- [ ] **Step 1: Criar `lib/boloes/queries.ts`**

```ts
import { prisma } from '@/lib/db';

export function listarBoloes(organizadorId: string) {
  return prisma.bolao.findMany({
    where: { organizadorId },
    orderBy: { criadoEm: 'desc' },
    include: { _count: { select: { cartelas: true } } },
  });
}

export function obterBolao(id: string, organizadorId: string) {
  return prisma.bolao.findFirst({
    where: { id, organizadorId },
    include: { faixas: true },
  });
}
```

- [ ] **Step 2: Criar `lib/boloes/actions.ts`**

```ts
'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { obterSessao } from '@/lib/auth/sessao';
import { bolaoInputSchema, parseBolaoFormData, achatarErros, type BolaoFormState } from './schema';
import { gerarSlug } from './slug';

async function slugUnico(base: string): Promise<string> {
  const raiz = base || 'bolao';
  let slug = raiz;
  let n = 1;
  while (await prisma.bolao.findUnique({ where: { slugPublico: slug } })) {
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
```

- [ ] **Step 3: Type-check** — `npx tsc --noEmit` (sem erros).

---

### Task 4: Casca do admin (AppBar + Drawer)

**Files:** Create `app/admin/AdminShell.tsx`, `app/admin/layout.tsx`.

- [ ] **Step 1: Criar `app/admin/AdminShell.tsx`** (client)

```tsx
'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logout } from '@/lib/auth/actions';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import MenuIcon from '@mui/icons-material/Menu';

const LARGURA = 240;
const NAV = [{ href: '/admin', label: 'Bolões' }];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const [aberto, setAberto] = React.useState(false);
  const pathname = usePathname();

  const conteudoDrawer = (
    <List>
      {NAV.map((item) => (
        <ListItemButton
          key={item.href}
          component={Link}
          href={item.href}
          selected={pathname === item.href}
          onClick={() => setAberto(false)}
        >
          <ListItemText primary={item.label} />
        </ListItemButton>
      ))}
    </List>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar position="fixed" sx={{ zIndex: (t) => t.zIndex.drawer + 1 }}>
        <Toolbar>
          <IconButton
            color="inherit"
            edge="start"
            onClick={() => setAberto(!aberto)}
            sx={{ mr: 2, display: { md: 'none' } }}
            aria-label="Abrir menu"
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Gerenciador de Bolões
          </Typography>
          <form action={logout}>
            <Button type="submit" color="inherit">
              Sair
            </Button>
          </form>
        </Toolbar>
      </AppBar>

      {/* Drawer permanente no desktop */}
      <Drawer
        variant="permanent"
        sx={{
          width: LARGURA,
          flexShrink: 0,
          display: { xs: 'none', md: 'block' },
          [`& .MuiDrawer-paper`]: { width: LARGURA, boxSizing: 'border-box' },
        }}
      >
        <Toolbar />
        {conteudoDrawer}
      </Drawer>

      {/* Drawer temporário no mobile */}
      <Drawer
        variant="temporary"
        open={aberto}
        onClose={() => setAberto(false)}
        ModalProps={{ keepMounted: true }}
        sx={{ display: { xs: 'block', md: 'none' }, [`& .MuiDrawer-paper`]: { width: LARGURA } }}
      >
        <Toolbar />
        {conteudoDrawer}
      </Drawer>

      <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
        <Toolbar />
        {children}
      </Box>
    </Box>
  );
}
```

- [ ] **Step 2: Criar `app/admin/layout.tsx`** (server)

```tsx
import AdminShell from './AdminShell';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
```

- [ ] **Step 3: Verificar build** — `npm run build` (compila; `@mui/icons-material` já está instalado).

---

### Task 5: Página de lista de bolões

**Files:** Modify `app/admin/page.tsx` (substitui o placeholder).

- [ ] **Step 1: Reescrever `app/admin/page.tsx`** (server)

```tsx
import Link from 'next/link';
import { obterSessao } from '@/lib/auth/sessao';
import { listarBoloes } from '@/lib/boloes/queries';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';

const CHIP: Record<string, 'default' | 'success' | 'warning'> = {
  RASCUNHO: 'default',
  ATIVO: 'success',
  ENCERRADO: 'warning',
};

export default async function BoloesPage() {
  const sessao = await obterSessao();
  const boloes = sessao ? await listarBoloes(sessao.sub) : [];

  return (
    <Stack spacing={3}>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h4" component="h1">
          Bolões
        </Typography>
        <Button component={Link} href="/admin/boloes/novo" variant="contained">
          Novo bolão
        </Button>
      </Stack>

      {boloes.length === 0 ? (
        <Typography color="text.secondary">Nenhum bolão ainda. Crie o primeiro.</Typography>
      ) : (
        <Stack spacing={2}>
          {boloes.map((b) => (
            <Card key={b.id}>
              <CardActionArea component={Link} href={`/admin/boloes/${b.id}`}>
                <CardContent>
                  <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                    <Stack>
                      <Typography variant="h6">{b.nome}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {b._count.cartelas} cartela(s) · /{b.slugPublico}
                      </Typography>
                    </Stack>
                    <Chip label={b.status} color={CHIP[b.status] ?? 'default'} size="small" />
                  </Stack>
                </CardContent>
              </CardActionArea>
            </Card>
          ))}
        </Stack>
      )}
    </Stack>
  );
}
```

- [ ] **Step 2: Verificar build** — `npm run build`.

---

### Task 6: Formulário compartilhado + páginas criar/editar

**Files:** Create `app/admin/boloes/BolaoForm.tsx`, `app/admin/boloes/novo/page.tsx`, `app/admin/boloes/[id]/page.tsx`.

- [ ] **Step 1: Criar o formulário compartilhado** — `app/admin/boloes/BolaoForm.tsx` (client)

```tsx
'use client';

import { useActionState } from 'react';
import { FAIXAS_PADRAO } from '@/lib/boloes/faixas-padrao';
import type { BolaoFormState } from '@/lib/boloes/schema';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Divider from '@mui/material/Divider';

export interface ValoresBolao {
  nome: string;
  universoMin: number;
  universoMax: number;
  dezenasPorCartela: number;
  dezenasPorConcurso: number;
  regulamentoTexto: string;
  faixas: { tipo: string; descricao: string; valor: number }[];
}

const PADRAO: ValoresBolao = {
  nome: '',
  universoMin: 1,
  universoMax: 60,
  dezenasPorCartela: 10,
  dezenasPorConcurso: 6,
  regulamentoTexto: '',
  faixas: FAIXAS_PADRAO,
};

export default function BolaoForm({
  action,
  valores = PADRAO,
  submitLabel,
}: {
  action: (prev: BolaoFormState, fd: FormData) => Promise<BolaoFormState>;
  valores?: ValoresBolao;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState<BolaoFormState, FormData>(action, {});
  const erro = (campo: string) => state.erros?.[campo];

  return (
    <form action={formAction}>
      <Stack spacing={3} sx={{ maxWidth: 640 }}>
        {state.mensagem && <Alert severity="error">{state.mensagem}</Alert>}

        <TextField
          name="nome"
          label="Nome do bolão"
          defaultValue={valores.nome}
          required
          fullWidth
          error={!!erro('nome')}
          helperText={erro('nome')}
        />

        <Typography variant="subtitle1">Configuração dos números</Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField name="universoMin" label="Dezena mínima" type="number" defaultValue={valores.universoMin} fullWidth error={!!erro('universoMin')} helperText={erro('universoMin')} />
          <TextField name="universoMax" label="Dezena máxima" type="number" defaultValue={valores.universoMax} fullWidth error={!!erro('universoMax')} helperText={erro('universoMax')} />
        </Stack>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField name="dezenasPorCartela" label="Dezenas por cartela" type="number" defaultValue={valores.dezenasPorCartela} fullWidth error={!!erro('dezenasPorCartela')} helperText={erro('dezenasPorCartela')} />
          <TextField name="dezenasPorConcurso" label="Dezenas por concurso" type="number" defaultValue={valores.dezenasPorConcurso} fullWidth error={!!erro('dezenasPorConcurso')} helperText={erro('dezenasPorConcurso')} />
        </Stack>

        <Divider />
        <Typography variant="subtitle1">Faixas de prêmio</Typography>
        {valores.faixas.map((f) => (
          <Stack key={f.tipo} direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              name={`descricao_${f.tipo}`}
              label="Descrição"
              defaultValue={f.descricao}
              fullWidth
              error={!!erro(`descricao_${f.tipo}`)}
              helperText={erro(`descricao_${f.tipo}`)}
            />
            <TextField
              name={`valor_${f.tipo}`}
              label="Valor (R$)"
              type="number"
              inputProps={{ step: '0.01' }}
              defaultValue={f.valor}
              fullWidth
              error={!!erro(`valor_${f.tipo}`)}
              helperText={erro(`valor_${f.tipo}`)}
            />
          </Stack>
        ))}

        <Divider />
        <TextField
          name="regulamentoTexto"
          label="Regulamento"
          defaultValue={valores.regulamentoTexto}
          multiline
          minRows={4}
          fullWidth
        />

        <Button type="submit" variant="contained" disabled={pending} sx={{ alignSelf: 'flex-start' }}>
          {pending ? 'Salvando…' : submitLabel}
        </Button>
      </Stack>
    </form>
  );
}
```

- [ ] **Step 2: Criar a página de criação** — `app/admin/boloes/novo/page.tsx` (server)

```tsx
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import BolaoForm from '../BolaoForm';
import { criarBolao } from '@/lib/boloes/actions';

export default function NovoBolaoPage() {
  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1">
        Novo bolão
      </Typography>
      <BolaoForm action={criarBolao} submitLabel="Criar bolão" />
    </Stack>
  );
}
```

- [ ] **Step 3: Criar a página de edição** — `app/admin/boloes/[id]/page.tsx` (server)

```tsx
import { notFound } from 'next/navigation';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import BolaoForm, { type ValoresBolao } from '../BolaoForm';
import { atualizarBolao } from '@/lib/boloes/actions';
import { obterSessao } from '@/lib/auth/sessao';
import { obterBolao } from '@/lib/boloes/queries';
import { FAIXAS_PADRAO } from '@/lib/boloes/faixas-padrao';

export default async function EditarBolaoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sessao = await obterSessao();
  const bolao = sessao ? await obterBolao(id, sessao.sub) : null;
  if (!bolao) notFound();

  // Garante as 4 faixas na ordem padrão, usando o valor salvo quando existir.
  const faixas = FAIXAS_PADRAO.map((padrao) => {
    const salva = bolao.faixas.find((f) => f.tipo === padrao.tipo);
    return salva
      ? { tipo: salva.tipo, descricao: salva.descricao, valor: Number(salva.valor) }
      : padrao;
  });

  const valores: ValoresBolao = {
    nome: bolao.nome,
    universoMin: bolao.universoMin,
    universoMax: bolao.universoMax,
    dezenasPorCartela: bolao.dezenasPorCartela,
    dezenasPorConcurso: bolao.dezenasPorConcurso,
    regulamentoTexto: bolao.regulamentoTexto,
    faixas,
  };

  const acao = atualizarBolao.bind(null, id);

  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1">
        Editar bolão
      </Typography>
      <BolaoForm action={acao} valores={valores} submitLabel="Salvar alterações" />
    </Stack>
  );
}
```

- [ ] **Step 4: Verificar build + testes** — `npm run build` (compila; rotas `/admin`, `/admin/boloes/novo`, `/admin/boloes/[id]`) e `npm test` (motor + auth + boloes: slug e schema passam).

- [ ] **Step 5: Verificação manual** (com banco no ar + login) — opcional, sem servidor em foreground: subir `npm run dev` em background, criar um bolão em `/admin/boloes/novo`, confirmar que aparece na lista e que a edição carrega os valores; depois encerrar o dev server. Se for arriscado, reporte como "verificado por build" e deixe o teste no navegador para o Adrian.

---

## Definição de pronto (fim do Plano 3)

- `npm test` passa (motor + auth + `lib/boloes/` slug e schema).
- `npm run build` compila com as rotas `/admin`, `/admin/boloes/novo`, `/admin/boloes/[id]`.
- Logado, o organizador vê a lista de bolões, cria um (com config + 4 faixas, slug gerado automaticamente) e edita — tudo escopado ao próprio organizador.
- Layout admin (AppBar + Drawer responsivo) envolvendo as páginas.
- **Nada commitado.**

## Próximo plano

**Plano 4 — Cartelas (CRUD + cadastro rápido):** dentro de um bolão, cadastrar cartelas (nº automático, nome, ponto de venda, grade de dezenas com validação), listar/buscar com o MUI X DataGrid. Usa o `bolaoInputSchema`/config para validar as dezenas.
