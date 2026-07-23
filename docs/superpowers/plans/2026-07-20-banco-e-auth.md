# Banco + Auth — Implementation Plan (Plano 2)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **⚠️ REGRA DESTE PROJETO: NÃO fazer `git commit`.** Deixe todas as mudanças na working tree para o Adrian revisar e commitar. Nenhuma tarefa abaixo tem passo de commit — não adicione.

**Goal:** Ter a camada de persistência (PostgreSQL via Docker + Prisma com todas as entidades do bolão) e a autenticação do organizador (login com sessão em cookie), para o app ter uma área `/admin` protegida.

**Architecture:** PostgreSQL roda localmente em Docker. Prisma é o ORM (client singleton em `lib/db.ts`). A autenticação é leve e própria (sem NextAuth, YAGNI para v1 mono-organizador): senha com `bcryptjs`, sessão em JWT (`jose`) num cookie httpOnly, `middleware.ts` protege `/admin/*`. O organizador é criado por seed. As funções puras de auth (hash/verify de senha, sign/verify de token) são testadas com Vitest; o resto é verificado por build + execução.

**Tech Stack:** Docker (postgres:16), Prisma + @prisma/client, bcryptjs, jose, tsx (seed), Next.js Server Actions + middleware, MUI (login UI).

---

## Contexto para quem executa

- Projeto greenfield já com Next.js 16 + MUI + Vitest e o **motor do bolão** em `lib/bolao/` (Plano 1, já pronto na branch `feat/fundacao-motor`).
- Entidades do domínio (fonte da verdade: `docs/superpowers/specs/2026-07-19-gerenciador-de-boloes-design.md` §4):
  `Organizador`, `Bolao` (com config numérica + cache `dezenasSorteadas`), `FaixaPremio` (tipo único por bolão), `Cartela` (numero único por bolão, cache `acertos`), `Concurso` (numero único por bolão), `Pagamento`, `PontoDeVenda`.
- O enum `TipoFaixa` do banco deve espelhar o do motor: `TODAS_DEZENAS | UMA_ABAIXO | MENOS_PONTOS | SEGUNDA_RODADA`.
- v1 é **mono-organizador**: sem tela de cadastro público; a conta vem do **seed**.
- **Pré-requisito de ambiente:** o Adrian precisa ter o **Docker Desktop instalado e rodando** para as tarefas de banco. Se `docker` não estiver disponível, pare e reporte (NEEDS_CONTEXT) em vez de improvisar outro banco.

## File Structure (criados/alterados nesta fase)

- `docker-compose.yml` — serviço Postgres local.
- `.env` — `DATABASE_URL` + `AUTH_SECRET` (git-ignored; não commitar).
- `.env.example` — modelo sem segredos.
- `prisma/schema.prisma` — datasource, generator e todos os models/enums.
- `prisma/seed.ts` — cria o organizador.
- `prisma/migrations/**` — migração inicial (gerada).
- `lib/db.ts` — PrismaClient singleton.
- `lib/auth/password.ts` (+ `.test.ts`) — hash/verify de senha.
- `lib/auth/session.ts` (+ `.test.ts`) — sign/verify de JWT (edge-safe, só `jose`).
- `lib/auth/sessao.ts` — helpers de cookie de sessão (server-only).
- `lib/auth/actions.ts` — Server Actions `login` / `logout`.
- `middleware.ts` — protege `/admin/*`.
- `app/(auth)/login/page.tsx` — formulário de login (MUI).
- `app/admin/page.tsx` — página protegida (placeholder).
- `package.json` — dep. novas + `prisma.seed`.

---

### Task 1: Postgres via Docker + variáveis de ambiente

**Files:** Create `docker-compose.yml`, `.env`, `.env.example`.

- [ ] **Step 1: Criar `docker-compose.yml`**

```yaml
services:
  db:
    image: postgres:16-alpine
    container_name: boloes-db
    restart: unless-stopped
    environment:
      POSTGRES_USER: boloes
      POSTGRES_PASSWORD: boloes
      POSTGRES_DB: boloes
    ports:
      - "5432:5432"
    volumes:
      - boloes-db-data:/var/lib/postgresql/data

volumes:
  boloes-db-data:
```

- [ ] **Step 2: Criar `.env`** (git-ignored — o scaffold já ignora `.env*`). Gere um segredo real para `AUTH_SECRET`.

Rode para gerar o segredo:
```bash
openssl rand -base64 48
```
Depois crie `.env` com o valor gerado no lugar do placeholder:
```
DATABASE_URL="postgresql://boloes:boloes@localhost:5432/boloes?schema=public"
AUTH_SECRET="<cole-aqui-o-valor-gerado-de-48-bytes>"
SEED_ADMIN_EMAIL="admin@boloes.local"
SEED_ADMIN_SENHA="troque-esta-senha"
```

- [ ] **Step 3: Criar `.env.example`** (modelo, sem segredo real)

```
DATABASE_URL="postgresql://boloes:boloes@localhost:5432/boloes?schema=public"
AUTH_SECRET="gere-com-openssl-rand-base64-48"
SEED_ADMIN_EMAIL="admin@boloes.local"
SEED_ADMIN_SENHA="troque-esta-senha"
```

- [ ] **Step 4: Subir o banco e confirmar que está saudável**

```bash
docker compose up -d
docker compose ps
```
Expected: serviço `db` com status "Up"/"running" na porta 5432. Se `docker` não existir, pare e reporte NEEDS_CONTEXT.

---

### Task 2: Prisma — schema, migração inicial e enums

**Files:** Create `prisma/schema.prisma`, `prisma/migrations/**`. Modify `package.json`.

- [ ] **Step 1: Instalar Prisma (fixado na v6 — fluxo clássico)**

> Fixamos o Prisma na major **v6** de propósito. Nela a conexão do banco vem do bloco
> `datasource` do `schema.prisma`, `migrate dev` gera o client e o seed é declarado no
> `package.json` — fluxo estável e bem conhecido. A v7 exige `prisma.config.ts` e um
> `generate` explícito; migrar para v7 fica como melhoria futura.

```bash
npm install -D prisma@6
npm install @prisma/client@6
```

- [ ] **Step 2: Criar `prisma/schema.prisma`**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum StatusBolao {
  RASCUNHO
  ATIVO
  ENCERRADO
}

enum TipoFaixa {
  TODAS_DEZENAS
  UMA_ABAIXO
  MENOS_PONTOS
  SEGUNDA_RODADA
}

model Organizador {
  id        String   @id @default(cuid())
  nome      String
  email     String   @unique
  senhaHash String
  criadoEm  DateTime @default(now())

  boloes        Bolao[]
  pontosDeVenda PontoDeVenda[]
}

model Bolao {
  id                 String      @id @default(cuid())
  nome               String
  status             StatusBolao @default(RASCUNHO)
  slugPublico        String      @unique
  universoMin        Int         @default(1)
  universoMax        Int         @default(60)
  dezenasPorCartela  Int         @default(10)
  dezenasPorConcurso Int         @default(6)
  regulamentoTexto   String      @default("")
  dataInicio         DateTime?
  criadoEm           DateTime    @default(now())
  dezenasSorteadas   Int[]       @default([]) // cache: união dos concursos

  organizadorId String
  organizador   Organizador @relation(fields: [organizadorId], references: [id], onDelete: Cascade)

  faixas    FaixaPremio[]
  cartelas  Cartela[]
  concursos Concurso[]

  @@index([organizadorId])
}

model FaixaPremio {
  id        String    @id @default(cuid())
  bolaoId   String
  bolao     Bolao     @relation(fields: [bolaoId], references: [id], onDelete: Cascade)
  tipo      TipoFaixa
  descricao String
  valor     Decimal   @db.Decimal(12, 2)

  @@unique([bolaoId, tipo]) // no máximo uma faixa por tipo por bolão (espelha o guard do motor)
}

model PontoDeVenda {
  id            String      @id @default(cuid())
  organizadorId String
  organizador   Organizador @relation(fields: [organizadorId], references: [id], onDelete: Cascade)
  nome          String
  cartelas      Cartela[]

  @@index([organizadorId])
}

model Cartela {
  id             String        @id @default(cuid())
  bolaoId        String
  bolao          Bolao         @relation(fields: [bolaoId], references: [id], onDelete: Cascade)
  numero         Int
  nome           String
  pontoDeVendaId String?
  pontoDeVenda   PontoDeVenda? @relation(fields: [pontoDeVendaId], references: [id], onDelete: SetNull)
  dezenas        Int[]
  acertos        Int           @default(0) // cache
  criadoEm       DateTime      @default(now())

  pagamentos Pagamento[]

  @@unique([bolaoId, numero])
  @@index([bolaoId])
}

model Concurso {
  id               String   @id @default(cuid())
  bolaoId          String
  bolao            Bolao    @relation(fields: [bolaoId], references: [id], onDelete: Cascade)
  numero           Int
  data             DateTime
  dezenasSorteadas Int[]
  rodada           Int      @default(1)

  @@unique([bolaoId, numero])
  @@index([bolaoId])
}

model Pagamento {
  id        String   @id @default(cuid())
  cartelaId String
  cartela   Cartela  @relation(fields: [cartelaId], references: [id], onDelete: Cascade)
  rodada    Int      @default(1)
  valor     Decimal  @db.Decimal(12, 2)
  data      DateTime @default(now())
  obs       String?

  @@index([cartelaId])
}
```

- [ ] **Step 3: Rodar a migração inicial e gerar o client** (com o banco no ar)

```bash
npx prisma migrate dev --name init
npx prisma generate
```
Expected: cria `prisma/migrations/<timestamp>_init/`, aplica no banco e gera o Prisma Client em `node_modules/@prisma/client`. Sem erros. (Na v6 o `migrate dev` já gera o client; o `generate` explícito é garantia extra de que o client existe antes da Task 3.)

- [ ] **Step 4: Validar**

```bash
npx prisma validate
```
Expected: "The schema is valid".

---

### Task 3: PrismaClient singleton

**Files:** Create `lib/db.ts`.

- [ ] **Step 1: Criar `lib/db.ts`**

```ts
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
```

- [ ] **Step 2: Type-check**

```bash
npx tsc --noEmit
```
Expected: sem erros (o Prisma Client já foi gerado na Task 2).

---

### Task 4: Seed do organizador

**Files:** Create `prisma/seed.ts`. Modify `package.json`.

- [ ] **Step 1: Instalar `tsx` e `bcryptjs`** (o seed usa os dois)

```bash
npm install -D tsx
npm install bcryptjs
npm install -D @types/bcryptjs
```

- [ ] **Step 2: Configurar o seed no `package.json`** — adicionar no topo do objeto (fora de `scripts`):

```json
"prisma": {
  "seed": "tsx prisma/seed.ts"
}
```

- [ ] **Step 3: Criar `prisma/seed.ts`**

```ts
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.SEED_ADMIN_EMAIL ?? 'admin@boloes.local').toLowerCase();
  const senha = process.env.SEED_ADMIN_SENHA ?? 'troque-esta-senha';
  const senhaHash = await bcrypt.hash(senha, 10);

  const organizador = await prisma.organizador.upsert({
    where: { email },
    update: {},
    create: { nome: 'Organizador', email, senhaHash },
  });

  console.log(`Organizador pronto: ${organizador.email} (id ${organizador.id})`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
```
(Usa `bcryptjs`, já instalado no Step 1 desta task.)

- [ ] **Step 4: Rodar o seed** (banco no ar)

```bash
npx prisma db seed
```
Expected: imprime "Organizador pronto: admin@boloes.local (id ...)". Rodar de novo não duplica (upsert).

- [ ] **Step 5: Conferir no banco**

```bash
npx prisma studio
```
(ou) confirmar via query rápida que existe 1 organizador. Encerre o Studio (Ctrl+C) após conferir. Não é obrigatório se o log do seed confirmou.

---

### Task 5: Auth — hash/verificação de senha (TDD)

REQUIRED SUB-SKILL: @superpowers:test-driven-development

**Files:** Create `lib/auth/password.ts`, `lib/auth/password.test.ts`.

- [ ] **Step 1: Garantir bcryptjs instalado** (já instalado na Task 4 Step 1; idempotente)

```bash
npm install bcryptjs
npm install -D @types/bcryptjs
```

- [ ] **Step 2: Teste que falha** — `lib/auth/password.test.ts`

```ts
import { describe, it, expect } from 'vitest';
import { hashSenha, verificarSenha } from './password';

describe('senha', () => {
  it('gera hash e verifica a senha correta', async () => {
    const hash = await hashSenha('segredo123');
    expect(hash).not.toBe('segredo123');
    expect(await verificarSenha('segredo123', hash)).toBe(true);
  });

  it('rejeita a senha errada', async () => {
    const hash = await hashSenha('segredo123');
    expect(await verificarSenha('errada', hash)).toBe(false);
  });
});
```

- [ ] **Step 3: Rodar e ver falhar** — `npm test` → FALHA (import './password').

- [ ] **Step 4: Implementar** — `lib/auth/password.ts`

```ts
import bcrypt from 'bcryptjs';

export function hashSenha(senha: string): Promise<string> {
  return bcrypt.hash(senha, 10);
}

export function verificarSenha(senha: string, hash: string): Promise<boolean> {
  return bcrypt.compare(senha, hash);
}
```

- [ ] **Step 5: Rodar e ver passar** — `npm test`.

---

### Task 6: Auth — sessão em JWT (TDD, edge-safe)

REQUIRED SUB-SKILL: @superpowers:test-driven-development

**Files:** Create `lib/auth/session.ts`, `lib/auth/session.test.ts`. **Só pode importar `jose`** (roda no middleware/edge — sem Prisma, sem bcrypt, sem `next/headers`).

- [ ] **Step 1: Instalar jose**

```bash
npm install jose
```

- [ ] **Step 2: Teste que falha** — `lib/auth/session.test.ts`

```ts
import { describe, it, expect, beforeAll } from 'vitest';
import { criarToken, verificarToken } from './session';

beforeAll(() => {
  process.env.AUTH_SECRET = 'x'.repeat(48);
});

describe('sessão JWT', () => {
  it('assina e verifica um token válido', async () => {
    const token = await criarToken({ sub: 'org_1', nome: 'Fulano' });
    const payload = await verificarToken(token);
    expect(payload).toEqual({ sub: 'org_1', nome: 'Fulano' });
  });

  it('retorna null para token inválido', async () => {
    expect(await verificarToken('nao-e-um-jwt')).toBeNull();
  });

  it('retorna null para token assinado com outro segredo', async () => {
    const token = await criarToken({ sub: 'org_1', nome: 'Fulano' });
    process.env.AUTH_SECRET = 'y'.repeat(48);
    const payload = await verificarToken(token);
    process.env.AUTH_SECRET = 'x'.repeat(48);
    expect(payload).toBeNull();
  });
});
```

- [ ] **Step 3: Rodar e ver falhar** — `npm test`.

- [ ] **Step 4: Implementar** — `lib/auth/session.ts`

```ts
import { SignJWT, jwtVerify } from 'jose';

export interface SessaoPayload {
  sub: string; // id do organizador
  nome: string;
}

function getSecret(): Uint8Array {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) {
    throw new Error('AUTH_SECRET ausente ou muito curto (mín. 32 caracteres).');
  }
  return new TextEncoder().encode(s);
}

export function criarToken(payload: SessaoPayload): Promise<string> {
  return new SignJWT({ nome: payload.nome })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecret());
}

export async function verificarToken(token: string): Promise<SessaoPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (typeof payload.sub !== 'string' || typeof payload.nome !== 'string') return null;
    return { sub: payload.sub, nome: payload.nome };
  } catch {
    return null;
  }
}
```

- [ ] **Step 5: Rodar e ver passar** — `npm test`.

---

### Task 7: Helpers de cookie + Server Actions de login/logout

**Files:** Create `lib/auth/sessao.ts`, `lib/auth/actions.ts`.

- [ ] **Step 1: Criar `lib/auth/sessao.ts`** (server-only; usa `next/headers`)

```ts
import { cookies } from 'next/headers';
import { criarToken, verificarToken, type SessaoPayload } from './session';

const COOKIE = 'sessao';

export async function criarSessao(payload: SessaoPayload): Promise<void> {
  const token = await criarToken(payload);
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function encerrarSessao(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function obterSessao(): Promise<SessaoPayload | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  return verificarToken(token);
}
```

- [ ] **Step 2: Criar `lib/auth/actions.ts`** (Server Actions)

```ts
'use server';

import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { verificarSenha } from './password';
import { criarSessao, encerrarSessao } from './sessao';

export interface LoginState {
  erro?: string;
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const senha = String(formData.get('senha') ?? '');

  const organizador = await prisma.organizador.findUnique({ where: { email } });
  if (!organizador || !(await verificarSenha(senha, organizador.senhaHash))) {
    return { erro: 'E-mail ou senha inválidos.' };
  }

  await criarSessao({ sub: organizador.id, nome: organizador.nome });
  redirect('/admin');
}

export async function logout(): Promise<void> {
  await encerrarSessao();
  redirect('/login');
}
```

- [ ] **Step 3: Type-check** — `npx tsc --noEmit` (sem erros).

---

### Task 8: Middleware + página de login + área /admin protegida

**Files:** Create `middleware.ts`, `app/(auth)/login/page.tsx`, `app/admin/page.tsx`.

- [ ] **Step 1: Criar `middleware.ts`** (edge — só `jose` via `session.ts`)

```ts
import { NextResponse, type NextRequest } from 'next/server';
import { verificarToken } from '@/lib/auth/session';

export async function middleware(request: NextRequest) {
  const token = request.cookies.get('sessao')?.value;
  const sessao = token ? await verificarToken(token) : null;

  if (!sessao) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
```

- [ ] **Step 2: Criar a página de login** — `app/(auth)/login/page.tsx` (client, MUI + useActionState)

```tsx
'use client';

import { useActionState } from 'react';
import { login, type LoginState } from '@/lib/auth/actions';
import Container from '@mui/material/Container';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';

export default function LoginPage() {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(login, {});

  return (
    <Container maxWidth="xs" sx={{ py: 10 }}>
      <Card>
        <CardContent>
          <form action={formAction}>
            <Stack spacing={2}>
              <Typography variant="h5" component="h1">
                Entrar
              </Typography>
              {state.erro && <Alert severity="error">{state.erro}</Alert>}
              <TextField name="email" type="email" label="E-mail" required autoFocus fullWidth />
              <TextField name="senha" type="password" label="Senha" required fullWidth />
              <Button type="submit" variant="contained" disabled={pending}>
                {pending ? 'Entrando…' : 'Entrar'}
              </Button>
            </Stack>
          </form>
        </CardContent>
      </Card>
    </Container>
  );
}
```

- [ ] **Step 3: Criar a área admin protegida** — `app/admin/page.tsx` (server component)

```tsx
import { obterSessao } from '@/lib/auth/sessao';
import { logout } from '@/lib/auth/actions';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';

export default async function AdminHome() {
  const sessao = await obterSessao();

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
        <Typography variant="h4" component="h1">
          Olá, {sessao?.nome ?? 'organizador'}
        </Typography>
        <Typography color="text.secondary">Área administrativa (em construção).</Typography>
        <form action={logout}>
          <Button type="submit" variant="outlined" color="secondary">
            Sair
          </Button>
        </form>
      </Stack>
    </Container>
  );
}
```

- [ ] **Step 4: Verificar build + testes**

```bash
npm run build
npm test
```
Expected: build compila sem erros; todos os testes (motor + auth) passam.

- [ ] **Step 5: Verificação manual do fluxo de login** (com banco no ar e organizador semeado)

Suba o dev server em segundo plano e cheque as rotas (NÃO rode `npm run dev` em foreground bloqueante). Por exemplo:
```bash
# em background:
npm run dev
# depois, num shell separado:
curl -sI http://localhost:3000/admin   # deve redirecionar (3xx) para /login
curl -sI http://localhost:3000/login   # deve responder 200
```
Depois encerre o dev server. Verificação de credenciais reais (login pelo navegador) fica para o Adrian. Reporte o que conseguiu verificar automaticamente.

---

## Definição de pronto (fim do Plano 2)

- `docker compose up -d` sobe o Postgres; `prisma migrate dev` aplica o schema com todas as entidades; `prisma db seed` cria o organizador.
- `npm test` passa: motor (Plano 1) + auth (senha, sessão JWT).
- `npm run build` compila.
- `/admin` redireciona para `/login` sem sessão; com login válido (organizador semeado) chega em `/admin` e o botão "Sair" limpa a sessão.
- **Nada commitado** — tudo na working tree para o Adrian.

## Próximo plano

**Plano 3 — Bolões (CRUD + config + faixas de prêmio):** dentro da área `/admin`, criar/editar bolão, configurar números e faixas de prêmio, gerar o `slugPublico`. Usa o Prisma e o layout admin (a introduzir).
