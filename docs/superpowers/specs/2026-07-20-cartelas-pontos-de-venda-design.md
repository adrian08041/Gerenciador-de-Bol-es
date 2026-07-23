# Cartelas + Pontos de Venda — Design (Plano 4)

> Design doc da feature de **cartelas** e **pontos de venda** na área admin, derivado do
> spec geral (`2026-07-19-gerenciador-de-boloes-design.md`, §4, §6, §7) e das decisões de
> brainstorming de 2026-07-20. Vira um plano de implementação (`docs/superpowers/plans/`)
> via a skill writing-plans.
>
> **⚠️ REGRA DO PROJETO: não fazer `git commit` nem `git add`.** Tudo fica na working tree.

## 1. Objetivo

Dentro de um bolão, o organizador **cadastra cartelas rapidamente** (a maior dor do processo
atual em planilha), lista/busca as cartelas e as edita/exclui. Cada cartela tem número
automático, nome, ponto de venda opcional e uma grade de dezenas validada pela config do
bolão. Introduz também a gestão de **pontos de venda** (reutilizáveis pelo organizador).

## 2. Escopo

**Entra na v1:**
- CRUD de **cartelas** dentro de um bolão: cadastro rápido (grade 1–60 clicável + "salvar e
  próxima"), edição, exclusão (soft delete).
- **Lista** de cartelas com MUI X DataGrid (busca por nome/número, ordenação, paginação).
- Cálculo de **acertos** por cartela ao criar/editar (reaproveita o motor `lib/bolao/`).
- Página dedicada de **pontos de venda** (CRUD) no nível do organizador.
- **Abas** no topo do bolão: `Configuração | Cartelas`.

**Fica de fora (planos futuros):** lançamento de concursos, pagamentos, fechamento,
exportar PDF, área pública. O cálculo de acertos já fica pronto, mas sem concursos
cadastrados ele resulta em `0` para todas as cartelas — comportamento esperado.

## 3. Arquitetura

Segue o padrão dos Planos 2–3:

- **Lógica pura** em `lib/cartelas/` e `lib/pontos-de-venda/`, coberta por testes Vitest.
- **Validação Zod** no servidor. Como as regras da cartela dependem da config do bolão
  (`universoMin/Max`, `dezenasPorCartela`), o schema é uma *factory*
  `cartelaInputSchema(config)`.
- **Server Actions** escopadas ao organizador da sessão (`obterSessao()`); acesso a dados via
  Prisma, sempre filtrando pelo `organizadorId` e por `ativa: true`.
- **Acertos:** `calcularAcertos(dezenas, new Set(bolao.dezenasSorteadas))` do motor
  (`lib/bolao/acertos.ts`). Só recalcula a própria cartela ao criar/editar — recálculo de
  todas as cartelas só ocorre quando muda um concurso (Plano 5).
- Páginas server-component sob `app/admin/`, protegidas pelo middleware do Plano 2. Componentes
  interativos (grade, DataGrid, formulários) são client; dados serializáveis descem como props
  (lição do bug RSC: função/componente não cruza Server→Client).

## 4. Mudança de schema (soft delete)

Adicionar à model `Cartela` no `prisma/schema.prisma`:

```prisma
ativa Boolean @default(true) // soft delete: true = ativa; false = excluída
```

- **Semântica:** excluir = setar `ativa = false`. As cartelas excluídas permanecem no
  banco (histórico para relatórios/fechamento), mas somem de todas as visões.
- **Unicidade `@@unique([bolaoId, numero])` intacta:** a cartela excluída mantém seu `numero`,
  então o número **nunca é reciclado**. O próximo número é `max(numero) + 1` considerando
  **todas** as cartelas do bolão (inclusive excluídas).
- **Filtro em todas as queries:** `where: { ..., ativa: true }`.
- **Contagem de cartelas do bolão** (na lista de bolões, Plano 3 — `lib/boloes/queries.ts`)
  precisa contar só as ativas:
  `_count: { select: { cartelas: { where: { ativa: true } } } }`.
- **Requer nova migração Prisma** (`prisma migrate dev --name cartela_soft_delete`), que exige
  o **Docker/Postgres no ar**. Enquanto o Docker estiver parado, o código é escrito normalmente,
  mas a migração/geração do client roda quando o banco subir.

## 5. Navegação (abas no bolão)

- Rota das cartelas: `/admin/boloes/[id]/cartelas`.
- Introduzir um sub-layout do bolão com abas `Configuração` (form de config existente) e
  `Cartelas` (lista). Implementação sugerida: um componente client de abas (MUI `Tabs`) que usa
  `usePathname` para marcar a aba ativa e navega via `Link`. A página de config atual
  (`/admin/boloes/[id]`) passa a ser a aba "Configuração".
- **Pontos de venda** ficam no nível do organizador (não de um bolão): item novo no Drawer do
  `AdminShell` (`/admin/pontos-de-venda`).

## 6. Cartelas — validação (spec §7)

- Exatamente `dezenasPorCartela` dezenas.
- Cada dezena dentro de `[universoMin, universoMax]`.
- Sem dezenas repetidas.
- Validação **em tempo real no client** (espelha o schema, para feedback imediato na grade) e
  **no servidor** via `cartelaInputSchema(config)` (fonte da verdade).

## 7. Cartelas — número automático

O **servidor** calcula o número no momento de salvar: `próximo = max(numero do bolão) + 1`
(sobre todas as cartelas, incluindo excluídas). O número exibido no client é só uma **dica
visual**. Se o `create` colidir com o índice único (`@@unique([bolaoId, numero])`) por uma
corrida entre abas, recalcular e tentar de novo. Isso mantém a numeração consistente sem
confiar no cliente.

## 8. Cartelas — grade de dezenas e cadastro rápido

> **Decisão de brainstorming (2026-07-20):** das duas entradas previstas no design geral §6
> (grade clicável **ou** digitar dezenas separadas por espaço), a v1 usa **apenas a grade
> clicável** — escolhida para conferência visual e menos erro de transcrição da planilha
> antiga. A entrada por digitação fica como **melhoria futura** (fora da v1). O fluxo de
> teclado "Enter salva e abre a próxima" do §6 é preservado como **atalho** da tela de
> cadastro rápido (ver abaixo).

- **`GradeDezenas` (client, reutilizável):** renderiza toggle buttons de `universoMin` a
  `universoMax`; clicar alterna a seleção; destaca as selecionadas; mostra contador `N/total`
  e o estado de validação (faltando / completo / repetida impossível pela própria grade).
  Acessível (cada dezena é um botão com `aria-pressed`). Recebe `config`, `value: number[]` e
  `onChange`.
- **`CadastroRapido` (client):** estado local com `numero` (dica vinda de
  `proximoNumero`), `nome`, `pontoDeVendaId` (lembra o último escolhido) e `dezenas`.
  - **"Salvar e próxima":** chama a Server Action `criarCartela`; no sucesso, limpa nome e
    dezenas, **mantém o ponto de venda**, incrementa o número exibido e devolve o foco ao
    campo de nome. Mostra um contador de quantas foram cadastradas na sessão.
  - **"Salvar e sair":** salva e volta para a lista.
  - **Atalho de teclado:** `Enter` (quando a seleção é válida) dispara "Salvar e próxima",
    preservando o fluxo ágil do design geral §6.
  - Botão de salvar desabilitado enquanto a seleção não passa na validação client.

## 9. Cartelas — edição e exclusão

- **Edição** (`/admin/boloes/[id]/cartelas/[cartelaId]`): reusa a grade e os campos, pré-
  preenchidos; salva via `atualizarCartela` (revalida acertos da cartela).
- **Exclusão (soft delete):** ação `excluirCartela` seta `ativa = false`. Disparada da
  tela de edição e/ou da linha do DataGrid, com **diálogo de confirmação** (MUI `Dialog`).

## 10. Pontos de venda (CRUD mínimo)

- `PontoDeVenda` pertence ao organizador (já no schema). Página `/admin/pontos-de-venda`:
  lista + criar + renomear + excluir.
- **Exclusão:** como `Cartela.pontoDeVendaId` é `onDelete: SetNull`, excluir um ponto de venda
  desvincula as cartelas (não as apaga). Hard delete é aceitável aqui (sem histórico a
  preservar); confirmar com diálogo.
- No formulário de cartela, o ponto de venda é um **select dos existentes** (sem criação
  inline).

## 11. Lista de cartelas (DataGrid)

- **`CartelasGrid` (client):** MUI X DataGrid com colunas Nº, Nome, Ponto de venda, Dezenas
  (formatadas), Acertos e ações (editar/excluir). Busca por nome/número, ordenação por coluna,
  paginação. Escala alvo: centenas a poucos milhares de linhas por bolão (design geral §2,
  "Escala esperada").
- `@mui/x-data-grid` (community, MIT) **já está instalado** (`package.json`, `^9.10.0`) — não
  há dep a adicionar.

## 12. Testes

- `lib/cartelas/schema.test.ts` — quantidade errada de dezenas, dezena fora do range, dezenas
  repetidas, caso válido (com uma config não-padrão para exercitar a factory).
- `lib/pontos-de-venda/schema.test.ts` — nome obrigatório / trim.
- UI (grade, cadastro rápido, DataGrid, abas) verificada por **build + runtime** (como nos
  Planos 2–3), com atenção às fronteiras RSC.
- Nesta fase **não há concursos**, então toda cartela terá `acertos = 0`; nenhum teste/
  verificação de UI deve esperar acertos > 0 aqui (isso só passa a valer no Plano 5).

## 13. Dependências

- **Nenhuma dep nova.** `@mui/x-data-grid` (`^9.10.0`), Zod e o motor já estão instalados; a
  Task de setup apenas confirma isso.

## 14. Itens em aberto / riscos

- **Docker parado:** a migração do soft delete e a geração do Prisma Client só rodam com o
  banco no ar. Sequenciar a Task de schema para quando o Docker estiver disponível; até lá o
  type-check pode falhar por causa do campo novo no client — a Task deixa isso explícito.
- **Pagamentos** (necessários para "em dia"/fechamento) e **concursos** ficam para os próximos
  planos; o cálculo de acertos aqui é preparatório.

## 15. Definição de pronto (fim do Plano 4)

- `npm test` passa (motor + auth + boloes + cartelas + pontos-de-venda).
- `npm run build` compila com as rotas novas (`/admin/pontos-de-venda`,
  `/admin/boloes/[id]/cartelas`, `.../nova`, `.../[cartelaId]`).
- Logado, o organizador: gerencia pontos de venda; abre um bolão, alterna entre as abas
  Configuração/Cartelas; cadastra cartelas em sequência pela grade; vê a lista no DataGrid com
  busca; edita e exclui (soft delete) — tudo escopado ao próprio organizador.
- **Nada commitado.**

## Próximo plano

**Plano 5 — Concursos:** lançar sorteio (nº, data, dezenas) e recalcular `dezenasSorteadas` do
bolão + `acertos` de todas as cartelas ativas (usa o motor). Habilita a classificação.
