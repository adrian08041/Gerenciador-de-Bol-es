# Pagamentos — Design (Plano 6)

> Design doc da feature de **pagamentos** (controle financeiro por cartela + elegibilidade
> "em dia" + total arrecadado). Deriva do spec geral (`2026-07-19-...`, §4, §5.3, §5.4, §6) e das
> decisões de brainstorming de 2026-07-20. Vira um plano via a skill writing-plans.
>
> **⚠️ REGRA DO PROJETO: não fazer `git commit` nem `git add`.** Tudo fica na working tree.

## 1. Objetivo

Dentro de um bolão, o organizador **registra os pagamentos** de cada cartela e acompanha quem
está **em dia** (elegível a prêmio) ou **devendo**, com o **total arrecadado** por bolão e por
ponto de venda. Isso habilita a elegibilidade que o fechamento/apuração de prêmios exigirá.

## 2. Escopo

**Entra na v1:**
- Aba **Pagamentos** no bolão: registrar e excluir pagamentos por cartela (valor, data, obs).
- Status **em dia / devendo** por cartela: **"em dia" = a cartela tem ao menos 1 pagamento**
  (decisão de brainstorming; sem valor mínimo).
- **Total pago** por cartela e **total arrecadado** (por bolão e por ponto de venda).
- **Filtros** na aba: em dia / devendo / por ponto de venda.
- A aba **Classificação** passa a marcar o **"em dia" real** (deixa de usar o placeholder `true`).

**Fica de fora (planos futuros):** fechamento / apuração de prêmios (Plano 7), exportar PDF,
área pública, **valor mínimo** por cartela (não escolhido — "em dia" basta ter pagamento).

## 3. Sem mudança de schema

O model `Pagamento` já existe em `prisma/schema.prisma`: `cartelaId`, `rodada Int @default(1)`,
`valor Decimal @db.Decimal(12,2)`, `data DateTime @default(now())`, `obs String?`,
`onDelete: Cascade` da cartela, `@@index([cartelaId])`. **Nenhuma migração.** O campo `rodada`
permanece com default 1 e **não é exposto na UI** (a 2ª rodada foi descontinuada).

## 4. Arquitetura

Segue o padrão dos Planos 4–5:

- **Lógica pura** em `lib/pagamentos/schema.ts` (factory Zod), coberta por testes Vitest.
- **Server Actions** escopadas por `acessoAoBolao(bolaoId)` (Plano 4/5); acesso via Prisma.
- **Queries** que derivam "em dia" e os totais a partir dos pagamentos.
- Aba server-component + painel client (filtros + diálogo).
- **Decimal do Prisma:** ao ler `valor`, converter com `Number(p.valor)` para somar/exibir; ao
  gravar, passar `number` (Prisma aceita).

## 5. "Em dia" e totais (queries)

`lib/pagamentos/queries.ts`:

- `listarCartelasComPagamentos(bolaoId)` — cartelas **ativas** do bolão, cada uma com o ponto de
  venda e os pagamentos (`id`, `valor`, `data`, `obs`). A camada de leitura devolve, por cartela:
  `totalPago = soma(Number(valor))`, `emDia = pagamentos.length > 0`, e a lista de pagamentos
  (para o diálogo).
  - **Escala:** cada cartela tem tipicamente 1–2 pagamentos; incluir os pagamentos na listagem é
    aceitável para os poucos milhares de cartelas do alvo (spec geral §2). Se um dia crescer, o
    diálogo pode passar a buscar sob demanda — fora do escopo desta v1.
- O **total arrecadado** (bolão + por ponto de venda) é derivado dessa mesma lista na página
  (agrupando por ponto de venda) — sem query extra. Cartelas **sem ponto de venda**
  (`pontoDeVendaId` é opcional no schema) entram num grupo **"Sem ponto de venda"**. Os totais
  somam `Number(valor)` (float) — aceitável para valores de 2 casas e poucos pagamentos por
  cartela.

## 6. Validação do pagamento (Zod factory)

`pagamentoInputSchema`:
- `valor` — número **> 0** (`z.coerce.number().positive(...)`).
- `data` — obrigatória, string convertida para `Date` (mesmo padrão do concurso: valida
  `Date.parse` e transforma). Default no formulário: hoje.
- `obs` — opcional (string).

## 7. Tela (aba Pagamentos, `/admin/boloes/[id]/pagamentos`)

- **Resumo (topo):** total arrecadado do bolão + quebra por ponto de venda.
- **Tabela:** Nº · Nome · Ponto de venda · **Pago (R$)** · **Status** (✅ em dia / ❌ devendo) ·
  ação "Pagamentos".
- **Filtros (client):** em dia / devendo / por ponto de venda.
- **Diálogo por cartela** ("Pagamentos da cartela N — Nome"):
  - Lista os pagamentos existentes (valor, data, obs) com **excluir** (confirmação inline).
  - Form para **adicionar** um pagamento (valor, data padrão hoje, obs).
  - Ao adicionar/excluir, revalida a aba (e a classificação).

## 8. Classificação — "em dia" real

`obterClassificacao` (em `lib/concursos/queries.ts`) deixa de usar `emDia: true` e passa a
computar `emDia = (cartela tem ≥ 1 pagamento)` (via `_count: { pagamentos }`).

**Atenção ao elo intermediário:** hoje `classificacao/page.tsx` (Plano 5) mapeia as cartelas para
`{ numero, nome, acertos }` e **descarta o `emDia`**, e o tipo `DadosClassificacao.cartelas` não
tem esse campo. Para a marcação funcionar, os **três** arquivos mudam: `queries.ts` (computa
`emDia` real), `classificacao/page.tsx` (inclui `emDia` no `dados`) e `Classificacao.tsx`
(`DadosClassificacao.cartelas` ganha `emDia`; a tabela o exibe). O motor `classificar` não lê
`emDia` (segue exibindo todas); a marcação é só de apresentação. *(A elegibilidade a prêmio no
motor `apurarPremios` — que usa `emDia` — só será exercida no fechamento, Plano 7.)*

## 9. Navegação

As abas do bolão passam para **`Configuração | Cartelas | Concursos | Classificação | Pagamentos`**
(atualizar `BolaoTabs`, incluindo a detecção da aba ativa `.../pagamentos`).

## 10. Componentes / arquivos

- `lib/pagamentos/schema.ts` (+ `.test.ts`) — `pagamentoInputSchema`, tipos, `achatarErrosPagamento`.
- `lib/pagamentos/queries.ts` — `listarCartelasComPagamentos(bolaoId)`.
- `lib/pagamentos/actions.ts` — `criarPagamento(input: { cartelaId, bolaoId, valor, data, obs })`
  e `excluirPagamento(id, bolaoId)`. Escopo por `acessoAoBolao(bolaoId)`; como `Pagamento` **não
  tem `bolaoId` direto**, o escopo salta pela relação: criar valida a cartela alvo
  (`cartela: { id: cartelaId, bolaoId }`); excluir usa
  `deleteMany({ where: { id, cartela: { bolaoId } } })`. Ambos revalidam
  `/admin/boloes/[id]/pagamentos` **e** `/admin/boloes/[id]/classificacao`.
- `lib/concursos/queries.ts` — `obterClassificacao` computa `emDia` real (via `_count: { pagamentos }`).
- `app/admin/boloes/[id]/classificacao/{page.tsx,Classificacao.tsx}` (Plano 5) — `page.tsx` passa
  a incluir `emDia` no `dados`; `DadosClassificacao.cartelas` e a tabela de `Classificacao.tsx`
  ganham/exibem o `emDia`.
- `app/admin/boloes/[id]/BolaoTabs.tsx` — +1 aba.
- `app/admin/boloes/[id]/pagamentos/{page,PagamentosPainel,PagamentosDialog}.tsx`.

## 11. Testes

- `lib/pagamentos/schema.test.ts` — valor ≤ 0 rejeitado, valor válido aceito, data inválida
  rejeitada, obs opcional.
- Aba, filtros, diálogo e a marcação "em dia" verificados por **build + runtime**.

## 12. Dependências

- **Nenhuma dep nova.** Reaproveita Prisma, Zod e MUI já instalados.

## 13. Definição de pronto (fim do Plano 6)

- `npm test` passa (motor + auth + boloes + cartelas + pontos-de-venda + concursos + **pagamentos**).
- `npm run build` compila com a rota nova (`/admin/boloes/[id]/pagamentos`).
- Logado, o organizador: abre a aba Pagamentos, vê as cartelas com status/total, registra e
  exclui pagamentos por cartela, filtra por em dia/devendo/ponto de venda e vê o total
  arrecadado; a aba Classificação marca quem está em dia — tudo escopado ao próprio organizador.
- **Nada commitado.**

## Próximo plano

**Plano 7 — Fechamento:** aplica as regras de premiação (motor `apurarPremios`, faixas do bolão,
elegibilidade "em dia" agora real) e mostra ganhadores + valores finais por faixa; abre caminho
para a exportação em PDF.
