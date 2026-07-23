# Fechamento — Design (Plano 7)

> Design doc da tela de **fechamento** (apuração dos prêmios + valores finais por faixa).
> Deriva do spec geral (`2026-07-19-...`, §4, §5.4, §6, §9 (item 4)) e das decisões de brainstorming de
> 2026-07-20. Vira um plano via a skill writing-plans.
>
> **⚠️ REGRA DO PROJETO: não fazer `git commit` nem `git add`.** Tudo fica na working tree.

## 1. Objetivo

Dentro de um bolão, o organizador abre a aba **Fechamento** e vê, por faixa de prêmio, os
**ganhadores** (cartelas elegíveis pelo critério da faixa) e o **valor final por ganhador** — a
partir dos acertos das cartelas e da elegibilidade "em dia" (pagamentos). É uma tela de
**leitura**: consolida o que o motor `apurarPremios` já calcula.

## 2. Escopo

**Entra na v1:**
- Aba **Fechamento** (read-only): para cada faixa, rótulo, valor total, ganhadores (nº, nome,
  acertos) e o **valor por ganhador** já arredondado.
- **Política de arredondamento** (decisão de brainstorming, resolve o §9 (item 4)): valor por ganhador
  **truncado para baixo a 2 casas**; os centavos que sobram ficam no caixa do organizador e
  **não são exibidos** na tela.
- Elegibilidade: só cartelas **em dia** (com pagamento) entram no rateio — o motor já filtra por
  `emDia`, agora com o dado real (Plano 6).

**Fica de fora (planos futuros):** encerrar o bolão (status `ENCERRADO`), exportar **PDF**
(Plano 8), e a exibição das sobras de caixa.

## 3. Sem mudança de schema

Reaproveita o motor `lib/bolao/premios.ts` (`apurarPremios`, já testado, incluindo a **regra
50/50** da faixa `UMA_ABAIXO`). **Nenhuma migração.** (Requer o Postgres/Docker no ar.)

## 4. Arredondamento (lógica pura, TDD)

O motor devolve `valorPorGanhador` **exato** (float, sem arredondar — §9 (item 4) diz que o motor não
arredonda). A camada de fechamento aplica a política:

`lib/fechamento/rateio.ts` → `fecharApuracao(apuracao)`:
- Por faixa: `valorPorGanhador = Math.floor(exato * 100) / 100` (trunca para baixo, 2 casas).
- Preserva `rotulo`, `valorTotal`, `ganhadores` (mapeados para `{ numero, nome, acertos }`) e a
  `observacao` do motor (ex.: linhas da regra 50/50, ou "2ª rodada — apuração manual").
- **A sobra de caixa não é calculada nem exibida** (decisão de brainstorming); fica implícita
  (valorTotal − valorPorGanhador × nº ganhadores).
- **Caveat de precisão float:** `Math.floor(x*100)/100` pode "comer" um centavo quando o quociente
  exato tem uma forma IEEE-754 logo abaixo do inteiro (ex.: `0.29*100 = 28.9999…` → `0,28`).
  É inofensivo aqui (a política é arredondar **para baixo** e a sobra fica no caixa — nunca paga a
  mais), mas o plano deve incluir um comentário no código e um teste com um valor "traiçoeiro".

## 5. Dados (query)

`lib/fechamento/queries.ts` → `dadosFechamento(bolaoId)`:
1. Busca o bolão (config numérica + `dezenasSorteadas` + `faixas`).
2. Busca as cartelas **ativas** (`id`, numero, nome, dezenas, `_count: { pagamentos }`) — o `id`
   é necessário porque `CartelaComAcertos` (do motor) o exige.
3. Monta `CartelaComAcertos[]` para o motor: `acertos = calcularAcertos(dezenas, sorteadas)`
   (recalculado pelo motor, não pelo cache) e `emDia = pagamentos > 0`.
4. Mapeia as faixas Prisma para o tipo do motor (`{ tipo, descricao, valor: Number(valor) }`).
5. Chama `apurarPremios(cartelas, faixas, config)` e aplica `fecharApuracao`. Retorna as faixas
   fechadas.

Escopo por `acessoAoBolao` na página (a query assume o bolão já verificado).

## 6. Tela (aba Fechamento, `/admin/boloes/[id]/fechamento`)

Read-only. Para cada faixa fechada (um `Card` ou seção):
- **Título:** rótulo + valor total da faixa + nº de ganhadores.
- **Valor por ganhador** (arredondado) em destaque.
- **Lista de ganhadores:** nº · nome · acertos.
- **Observação** do motor, quando houver (regra 50/50, 2ª rodada manual).
- **Avisos:** se ainda **não há sorteio** (derivar de `bolao.dezenasSorteadas.length === 0`, e
  não de "acertos = 0" — uma cartela pode legitimamente ter 0 acertos, ex.: o líder de menos
  pontos), se a faixa não tem ganhadores ("não reclamado"), ou se nenhuma cartela está em dia
  (nada entra no rateio).
- **Caso degenerado da regra 50/50 (todos elegíveis empatados):** quando `maxElegivel ===
  minElegivel`, o motor emite duas linhas 50/50 com **os mesmos ganhadores** (cada um recebendo
  metade). A tela **passa as duas linhas como estão** (os totais continuam corretos); fundir numa
  só é decisão deliberada de não fazer nesta v1.

## 7. Navegação

As abas do bolão passam a incluir **Fechamento** ao final:
`Configuração | Cartelas | Concursos | Classificação | Pagamentos | Fechamento` (atualizar
`BolaoTabs`, incluindo a detecção `.../fechamento`).

## 8. Componentes / arquivos

- `lib/fechamento/rateio.ts` (+ `.test.ts`) — `fecharApuracao(apuracao)`, tipo `FaixaFechada`.
- `lib/fechamento/queries.ts` — `dadosFechamento(bolaoId)`.
- `app/admin/boloes/[id]/BolaoTabs.tsx` — +1 aba.
- `app/admin/boloes/[id]/fechamento/{page,Fechamento}.tsx`.

## 9. Testes

- `lib/fechamento/rateio.test.ts` — divisão exata (100 ÷ 2 = 50,00), divisão não exata
  (100 ÷ 3 = 33,33 truncado), faixa com zero ganhadores (valor por ganhador 0), preservação da
  `observacao`.
- A tela verificada por **build + runtime** (o motor `apurarPremios` já é testado).

## 10. Dependências

- **Nenhuma dep nova.** Reaproveita o motor, Prisma e MUI.

## 11. Definição de pronto (fim do Plano 7)

- `npm test` passa (motor + auth + boloes + cartelas + pontos-de-venda + concursos + pagamentos +
  **fechamento**).
- `npm run build` compila com a rota nova (`/admin/boloes/[id]/fechamento`).
- Logado, num bolão com concurso(s), cartelas e pagamentos, o organizador abre a aba Fechamento e
  vê os ganhadores e o valor final por ganhador (arredondado) por faixa, com as observações e os
  avisos apropriados — só cartelas em dia entram. Tudo escopado ao próprio organizador.
- **Nada commitado.**

## Próximo plano

**Plano 8 — Encerramento + PDF:** marcar o bolão como `ENCERRADO` e **exportar o PDF** no formato
atual do cliente (cabeçalho-resumo, grade 1–60, listas de líderes, ganhadores do fechamento).
