# Concursos + Classificação — Design (Plano 5)

> Design doc da feature de **concursos** (lançamento de sorteios + recálculo) e da **aba de
> classificação** no admin. Deriva do spec geral (`2026-07-19-gerenciador-de-boloes-design.md`,
> §4, §5.2, §5.3, §6) e das decisões de brainstorming de 2026-07-20. Vira um plano de
> implementação via a skill writing-plans.
>
> **⚠️ REGRA DO PROJETO: não fazer `git commit` nem `git add`.** Tudo fica na working tree.

## 1. Objetivo

Dentro de um bolão, o organizador **lança os concursos** da Mega-Sena (número oficial, data e
as dezenas sorteadas). Cada lançamento (e cada edição/exclusão) **recalcula automaticamente**
os caches do bolão — a união das dezenas sorteadas e os acertos de todas as cartelas — e
**habilita a classificação** (líderes de mais/menos pontos e contagem por acertos).

## 2. Escopo

**Entra na v1:**
- CRUD de **concursos** dentro de um bolão: lançar, editar, excluir (hard delete).
- **Recálculo automático** dos caches após cada mudança: `Bolao.dezenasSorteadas` (união dos
  concursos) e `Cartela.acertos` de todas as cartelas ativas — via o motor `lib/bolao/`.
- Aba **Classificação** (admin, read-only): líderes mais/menos pontos, contagem por acertos e a
  lista completa das cartelas ordenada por acertos.

**Fica de fora (planos futuros):** pagamentos / elegibilidade "em dia", fechamento / apuração de
prêmios, exportar PDF, área pública. A **mecânica de 2ª rodada** também fica de fora — o campo
`Concurso.rodada` permanece fixo em `1` (a mecânica está em aberto no spec geral §9 e será
definida com o cliente).

## 3. Sem mudança de schema

O model `Concurso` já existe em `prisma/schema.prisma` com tudo o que é necessário:
`numero Int`, `data DateTime`, `dezenasSorteadas Int[]`, `rodada Int @default(1)`,
`@@unique([bolaoId, numero])`, `@@index([bolaoId])`. **Nenhuma migração é necessária** — este
plano não altera o schema. (Requer apenas o Postgres/Docker no ar para as operações de banco.)

## 4. Arquitetura

Segue o padrão dos Planos 2–4:

- **Lógica pura** em `lib/concursos/schema.ts` (factory Zod), coberta por testes Vitest.
- **Server Actions** escopadas via `acessoAoBolao(id)` (helper do Plano 4); acesso via Prisma.
- **Recálculo** em `lib/concursos/recalculo.ts` — reaproveita o motor
  (`unirDezenasSorteadas`, `calcularAcertos` de `lib/bolao/`).
- **Classificação** — server component que usa o motor `classificar` (já pronto).
- Reaproveita `GradeDezenas` (generalizada), `acessoAoBolao`, e o padrão de abas do bolão.
- Páginas server-component sob `app/admin/boloes/[id]/`, protegidas pelo middleware; componentes
  interativos (grade, formulário) são client.

## 5. Validação do concurso (spec §7, análogo à cartela)

Factory `concursoInputSchema(config)` (depende de `dezenasPorConcurso`, `universoMin/Max`):
- `numero` — inteiro ≥ 1 (o número oficial do sorteio da Mega). Unicidade por bolão é garantida
  pelo `@@unique([bolaoId, numero])` (a action trata a colisão como erro amigável).
- `data` — data obrigatória.
- `dezenas` — exatamente `dezenasPorConcurso` dezenas, cada uma em `[universoMin, universoMax]`,
  sem repetidas.

## 6. Recálculo dos caches (o coração)

`recalcularBolao(bolaoId)` em `lib/concursos/recalculo.ts`, chamado após criar/editar/excluir
concurso:

1. Busca todos os concursos do bolão; `sorteadas = unirDezenasSorteadas(concursos)` (motor,
   **mapeando cada concurso para `{ numero, dezenas: c.dezenasSorteadas }`** — o campo do Prisma
   se chama `dezenasSorteadas`, não `dezenas`); `dezenasSorteadas = Array.from(sorteadas)`.
2. Busca todas as cartelas **ativas** do bolão; para cada, `acertos = calcularAcertos(dezenas,
   sorteadas)` (motor).
3. **Transação Prisma:** atualiza `Bolao.dezenasSorteadas` e os `acertos` das cartelas.
   - **Eficiência:** agrupa as cartelas por valor de acertos e faz **um `updateMany` por grupo**
     (`where: { id: { in: [...] } }, data: { acertos }`), em vez de N updates individuais —
     seguro para os milhares de cartelas da escala esperada (spec geral §2).

O recálculo é sempre reconstrutível a partir dos concursos (os campos de cache são só
otimização, spec §5.2).

## 7. Reuso da grade de dezenas

`GradeDezenas` (do Plano 4) é generalizada e **movida um nível acima** para ser compartilhada:
- **Mover** o arquivo de `app/admin/boloes/[id]/cartelas/GradeDezenas.tsx` para
  `app/admin/boloes/[id]/GradeDezenas.tsx` (nível do bolão), para que `cartelas/` e `concursos/`
  o importem como `../GradeDezenas`.
- Generalizar o prop `dezenasPorCartela` → **`quantidade`** (o número máximo de dezenas
  selecionáveis).
- `CamposCartela` (Plano 4): o import passa de `./GradeDezenas` para `../GradeDezenas`, e o uso
  passa de `{...config}` (spread) para props explícitos, incluindo `quantidade={config.dezenasPorCartela}`.
- O formulário de concurso passa `quantidade={config.dezenasPorConcurso}`.

Assim a mesma grade serve cartela (ex.: 10 dezenas) e concurso (ex.: 6 dezenas), sem duplicação.

## 8. Navegação

As abas do bolão passam de `Configuração | Cartelas` para
**`Configuração | Cartelas | Concursos | Classificação`** (atualizar `BolaoTabs`). A lógica de
aba ativa deixa de ser binária (`startsWith('/cartelas') ? 'cartelas' : 'config'`): passa a
detectar também `.../concursos` e `.../classificacao`, com `config` como padrão.

## 9. Telas

- **Concursos** (`/admin/boloes/[id]/concursos`): tabela simples (Nº, data, dezenas, ações) —
  concursos são poucos, não precisa de DataGrid. Botão "Lançar concurso" abre o formulário
  (número, data, grade). Editar reusa o formulário; excluir pede confirmação (MUI `Dialog`) e
  dispara o recálculo.
- **Classificação** (`/admin/boloes/[id]/classificacao`): read-only, a partir de `classificar`:
  - **Líderes mais pontos** e **líderes menos pontos** (nome + nº + acertos).
  - **Contagem por acertos** (tabela acertos → quantidade de cartelas).
  - **Lista completa** das cartelas ordenada por acertos (desc), depois número.
  - Se ainda não há concursos, todos os acertos são 0 — a tela deve deixar isso claro
    (ex.: aviso "lance um concurso para ver a classificação").
  - A classificação **recomputa** os acertos pelo motor (`classificar` recebe as cartelas +
    `Bolao.dezenasSorteadas` e recalcula); o cache `Cartela.acertos` é fonte para outros
    consumidores, não para esta tela.

## 10. Componentes / arquivos

- `lib/concursos/schema.ts` (+ `.test.ts`) — `concursoInputSchema(config)`, tipos,
  `achatarErrosConcurso`.
- `lib/concursos/queries.ts` — `listarConcursos`, `obterConcurso` e `obterClassificacao(bolaoId)`
  (busca as cartelas ativas + `Bolao.dezenasSorteadas` e devolve `classificar(...)`, mapeando
  cada cartela Prisma para o tipo do motor com `emDia: true` como placeholder — o motor não lê
  esse campo). Fica aqui, e não em `lib/boloes/classificacao.ts`, para não colidir com o basename
  do motor `lib/bolao/classificacao.ts`.
- `lib/concursos/recalculo.ts` — `recalcularBolao(bolaoId)`.
- `lib/concursos/actions.ts` — `criarConcurso`, `atualizarConcurso`, `excluirConcurso` (cada um
  chama `recalcularBolao` ao final).
- **Mover** `app/admin/boloes/[id]/cartelas/GradeDezenas.tsx` → `app/admin/boloes/[id]/GradeDezenas.tsx`;
  generalizar o prop (`dezenasPorCartela` → `quantidade`); atualizar o import em `CamposCartela`
  (`./GradeDezenas` → `../GradeDezenas`, props explícitos).
- `app/admin/boloes/[id]/BolaoTabs.tsx` — +2 abas.
- `app/admin/boloes/[id]/concursos/{page,ConcursosList,ConcursoForm}.tsx`.
- `app/admin/boloes/[id]/concursos/[concursoId]/page.tsx` — editar.
- `app/admin/boloes/[id]/classificacao/{page,Classificacao}.tsx`.

## 11. Testes

- `lib/concursos/schema.test.ts` — número inválido, quantidade errada de dezenas, fora do range,
  repetidas, caso válido (config não-padrão).
- Recálculo e telas verificados por **build + runtime** (o motor `lib/bolao/` já é testado:
  `unirDezenasSorteadas`, `calcularAcertos`, `classificar`).

## 12. Dependências

- **Nenhuma dep nova.** Reaproveita motor, Zod, Prisma e MUI já instalados.

## 13. Definição de pronto (fim do Plano 5)

- `npm test` passa (motor + auth + boloes + cartelas + pontos-de-venda + **concursos**).
- `npm run build` compila com as rotas novas (`/admin/boloes/[id]/concursos`,
  `.../concursos/[concursoId]`, `/admin/boloes/[id]/classificacao`).
- Logado, o organizador lança um concurso pela grade → os acertos das cartelas são recalculados
  → a aba Classificação mostra líderes, contagem e a lista ordenada. Editar/excluir concurso
  recalcula de novo. Tudo escopado ao próprio organizador.
- **Nada commitado.**

## Próximo plano

**Plano 6 — Pagamentos:** controle financeiro por cartela (rodada, valor, obs), derivação de
cartela "em dia" (elegível a prêmio) e total arrecadado. Habilita a elegibilidade que o
fechamento/apuração de prêmios exigirá.
