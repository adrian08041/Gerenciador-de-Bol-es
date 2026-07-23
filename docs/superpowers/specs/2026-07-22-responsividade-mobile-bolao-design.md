# Responsividade mobile das páginas internas do bolão — Design

**Data:** 2026-07-22
**Status:** aprovado pelo Adrian (brainstorming em sessão)

## 1. Contexto e problema

O admin é usado **em campo, pelo celular** (cadastro de cartelas no ponto de venda, lançamento
de concursos). O shell do admin (drawer/topbar), a Dashboard, a lista de bolões e a área
pública já são responsivos. O que **não** funciona bem no celular são as páginas internas do
bolão (`app/admin/boloes/[id]/*`):

- **Cartelas** (`cartelas/CartelasGrid.tsx`): DataGrid com ~920px de colunas (nº, participante,
  ponto de venda, 10 bolinhas de dezenas, acertos, pagamento, ações) — vira planilha espremida
  com scroll horizontal duplo. O Cadastro Rápido (essencial em campo) fica **abaixo** da lista
  no empilhamento atual (`xs: '1fr'` em `cartelas/page.tsx` segue a ordem do DOM).
- **Pagamentos** (`pagamentos/PagamentosPainel.tsx`): DataGrid com ~790px de colunas — mesmo
  problema. O select "Ponto de venda" tem `minWidth: 200` solto na linha de filtros.
- **Título do bolão** (`[id]/layout.tsx`): `Typography h4` (2.125rem) grande demais em 360px.
- **Dialog de pagamentos** (`pagamentos/PagamentosDialog.tsx`): dialog denso em janela pequena.

Diagnóstico do que **já está ok** (não mexer): `BolaoTabs` (variant scrollable), `BolaoForm`,
`CamposCartela`, `ConcursoForm` (Stacks com `direction={{ xs: 'column', sm: 'row' }}`),
grid de FaixaCards e StatCards (breakpoints), tabelas de `ConcursosList` e da Classificação
do Fechamento (`TableContainer` com scroll horizontal nativo — são estreitas, aceitável).

## 2. Objetivo

Nas larguras de celular/tablet-retrato, as 5 abas do bolão (Configuração, Cartelas, Concursos,
Pagamentos, Fechamento) devem ser usáveis sem scroll horizontal de página e com o fluxo de
**cadastro em campo** privilegiado. No desktop, **nada muda visualmente**.

## 3. Decisão central: cards no mobile, DataGrid no desktop

- **Breakpoint de corte: `md` (900px).** Abaixo de `md`, as listas de Cartelas e Pagamentos
  são renderizadas como **cards empilhados** (mesmo padrão visual da lista da área pública,
  já aprovado); de `md` para cima, o DataGrid atual permanece intocado.
- A troca usa `useMediaQuery(theme.breakpoints.down('md'))` renderizando **só uma** das
  visões (sem DOM duplo escondido; DataGrid é pesado). Páginas autenticadas, sem SEO — o
  flash de primeiro render do SSR é aceitável.
- Busca e filtros ficam **fora** da condicional e alimentam as duas visões.
- **Sem paginação nos cards** — a busca filtra e o volume real é de dezenas de cartelas por
  bolão. O DataGrid do desktop mantém a paginação dele. Se um dia pesar, pagina-se depois.

## 4. Design por tela

### 4.1 Cartelas (`cartelas/page.tsx` + `CartelasGrid.tsx`)

- **Ordem mobile:** Cadastro Rápido **acima** da lista (cadastro em campo primeiro),
  **apenas abaixo de `md`** — o mesmo corte único da troca card/DataGrid (§3). De `md` em
  diante NADA muda: na faixa `md`–`lg` continua o empilhamento atual (lista primeiro), e no
  `lg+` as duas colunas com cadastro sticky à direita. Implementação: `order` responsivo nos
  filhos do grid existente.
- **Card de cartela** (uma cartela por card, empilhados com spacing 1):
  - Linha 1: `#<numero> <nome>` (peso 700, nome com quebra) + IconButtons Editar/Excluir à direita.
  - Linha 2: ponto de venda (caption, text.secondary; omitir quando '—').
  - Linha 3: dezenas via `components/BolinhasDezenas` (tamanho sm, já quebra linha), com as
    sorteadas destacadas (prop `sorteadas` — mesma semântica de hoje).
  - Linha 4: `Chip` de acertos `x/dezenasPorCartela` (mesma função `corAcertos`) +
    `StatusPagamento` (componente existente).
- Excluir usa o **mesmo** Dialog de confirmação já existente (estado `alvo` compartilhado
  entre as duas visões).

### 4.2 Pagamentos (`pagamentos/PagamentosPainel.tsx` + `PagamentosDialog.tsx`)

- Stats: já respondem — não mexer.
- Filtros: select "Ponto de venda" com largura cheia no `xs` (`minWidth`/`fullWidth`
  responsivos); tabs de status já couberam (3 labels curtos).
- **Card de pagamento por cartela:**
  - Linha 1: `#<numero> <nome>` + `StatusPagamento` à direita.
  - Linha 2: ponto de venda (caption; omitir quando null).
  - Linha 3: `MoneyText` do total pago + Button "Pagamentos" (abre o dialog atual).
- **`PagamentosDialog`: `fullScreen` abaixo de `sm`** (`useMediaQuery` + prop `fullScreen`),
  conteúdo inalterado.

### 4.3 Ajustes menores

- **Título do bolão** (`[id]/layout.tsx`): `fontSize` responsivo no h4
  (ex.: `{ xs: '1.4rem', sm: '2.125rem' }`), quebrando linha — **sem truncar**.
- **GradeDezenas: mantém as 10 colunas** (decisão consciente): botões ficam ~29px em 360px —
  acima do mínimo de toque WCAG (24px) — e o alinhamento 00-09/10-19 acelera achar o número
  no cadastro em campo. Reavaliar se na prática ficar duro no dedo.
- Concursos e Fechamento: sem mudança (ver §1, "já está ok").

## 5. Fora do escopo

- Qualquer mudança visual no desktop (`md+`), no shell do admin, na Dashboard, na lista de
  bolões, na área pública ou nos PDFs.
- Trocar/aposentar o DataGrid no desktop.
- Paginação/virtualização nos cards mobile.
- Reduzir colunas do DataGrid por breakpoint (abordagem descartada no brainstorming: perde
  as dezenas e continua planilha apertada).

## 6. Componentes e reuso

- Reuso: `BolinhasDezenas`, `StatusPagamento`, `MoneyText`, `Chip`, dialogs existentes.
- As listas de cards são **locais a cada tela** (shapes diferentes — cartela vs. pagamento);
  não criar abstração prematura de "CardList" genérico.
- Nenhuma mudança em `lib/*` (motor, queries, actions): é só camada de UI client.

## 7. Validação

- `npx tsc --noEmit`, `npm test` (todos passam — nenhum teste novo: mudança é de UI client,
  padrão do projeto é testar lib pura), `npm run build`.
- Smoke em runtime (dev server): páginas das 5 abas respondem 200 com cookie de sessão.
- **Validação visual é do Adrian** (dev server + DevTools mobile ou celular real): Cartelas
  com cadastro no topo e cards legíveis; Pagamentos com cards e dialog fullscreen; sem
  scroll horizontal de página em ~360-430px.
- Regra do projeto: **nada de commit** — tudo na working tree para revisão.
