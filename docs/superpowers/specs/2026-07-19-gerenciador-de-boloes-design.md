# Gerenciador de Bolões — Documento de Design (Spec)

- **Data:** 2026-07-19
- **Autor:** Adrian Santos (desenvolvedor) para um cliente organizador de bolões
- **Status:** Aprovado no brainstorming, pendente de revisão do spec

---

## 1. Visão geral

Aplicação web para **gerenciar bolões da Mega-Sena** (e, futuramente, outras loterias).
Substitui o processo atual em planilha Excel/Sheets, que é lento e sujeito a erro em todas
as etapas: cadastrar cartelas, lançar sorteios, gerar relatórios e controlar pagamentos.

O sistema tem duas faces:

- **Área admin (privada, com login):** o organizador cadastra cartelas, lança concursos,
  controla pagamentos, faz o fechamento e exporta PDF.
- **Área pública (link, só leitura):** os participantes abrem um link e veem a
  classificação ao vivo, buscam a própria cartela e leem o regulamento.

### O domínio (como o bolão funciona)

- Cada participante compra uma ou mais **cartelas**; cada cartela tem **10 dezenas** (1–60).
- O bolão acompanha vários **concursos** da Mega-Sena ao longo do tempo. Cada concurso
  sorteia **6 dezenas**, que se **acumulam** num conjunto único.
- Os **acertos** de uma cartela = quantas das suas 10 dezenas já saíram no conjunto acumulado
  (uma dezena repetida entre concursos conta **uma vez**).
- Premiação (exemplo do bolão real):
  - **10 dezenas** → R$ 26.000 (prêmio principal)
  - **9 dezenas** → R$ 3.300
  - **Menos pontos** → R$ 2.300
  - **Prêmio extra 2ª rodada** → R$ 1.136
  - Vários ganhadores na mesma faixa → prêmio **dividido igualmente**.
  - **Sem ganhador de 9 dezenas** → aquele valor é dividido **50% mais pontos / 50% menos pontos**.
  - Só recebe quem estiver **em dia** com o pagamento na 1ª rodada (antes de iniciar o bolão).
  - O organizador tem 8 dias úteis para pagar o prêmio.

---

## 2. Objetivos e não-objetivos

### Objetivos (v1)

1. **Cadastro rápido de cartelas** — digitação otimizada (ataca a maior dor).
2. **Lançar concurso em segundos** — informar as 6 dezenas e recalcular todos os acertos.
3. **Classificação automática** — mais pontos, menos pontos, contagem de 10/9 pontos.
4. **Controle de pagamento completo** — valor, data, rodada, total arrecadado, por vendedor.
5. **Fechamento do bolão** — aplicar as regras de premiação (incluindo a regra 50/50).
6. **Entrega ao participante** — link público ao vivo **+** exportar PDF sob demanda.
7. **Multi-bolão** — vários bolões simultâneos, cada um com sua configuração.

### Não-objetivos (v1)

- **Importação** da planilha atual — a base começa **do zero**.
- **Auto-cadastro pelo participante** — desejado no futuro; o modelo já deixa aberto,
  mas na v1 quem cadastra é o organizador.
- **Múltiplos organizadores** — a estrutura permite, mas a v1 opera com um organizador.
- **Integração com API da Caixa/Loterias** — as dezenas sorteadas são digitadas manualmente.
- **Pagamentos online / gateway** — o controle é apenas registro (quem pagou o quê).

### Escala esperada

Base **menor** que o bolão atual (que tinha ~1.364 cartelas). O sistema deve rodar
confortavelmente com **centenas a poucos milhares** de cartelas por bolão.

---

## 3. Stack e arquitetura

- **Next.js 16 (App Router) + TypeScript**
- **MUI (Material UI) v6 + MUI X (DataGrid)** — estilização via tema MUI/Emotion (`sx`/`styled`), responsivo (opera no PC, funciona no celular). Sem Tailwind/shadcn.
- **PostgreSQL + Prisma** (ORM)
- **Server Actions** para as operações do admin (evita API REST manual)
- **Deploy na Railway** (app + Postgres no mesmo projeto)

```
┌─────────────────────────────────────────────────────────┐
│                    NEXT.JS (App Router)                   │
│   ÁREA ADMIN (login)          ÁREA PÚBLICA (slug)         │
│   • config bolão              • classificação ao vivo     │
│   • cadastrar cartelas        • buscar minha cartela      │
│   • lançar concurso           • regulamento               │
│   • pagamentos / fechamento           (só leitura)        │
│   • exportar PDF                                          │
│         └─────── Server Actions ─────┘                    │
│              ┌────────────────────┐                       │
│              │  MOTOR DO BOLÃO    │  (lógica pura, TS,    │
│              │  /lib/bolao/*      │   isolada e testável) │
│              └─────────┬──────────┘                       │
└────────────────────────┼──────────────────────────────────┘
                    Prisma │
                  ┌────────▼─────┐
                  │  PostgreSQL  │  ── Railway ──
                  └──────────────┘
```

### Princípio de isolamento

O **motor do bolão** (`/lib/bolao/`) é um conjunto de **funções puras** — recebe dados,
devolve resultados, sem tocar em banco nem em UI. Isso o torna trivial de testar e permite
reutilizá-lo tanto nas telas quanto na geração do PDF.

---

## 4. Modelo de dados

Relações (Prisma):

```
Organizador ──< Bolao ──< Cartela ──< Pagamento
                  │           │
                  ├──< Concurso│
                  ├──< FaixaPremio
                  │            │
              PontoDeVenda ────┘
```

### Entidades

**`Organizador`** — login do admin.
- `id`, `nome`, `email` (único), `senhaHash`, `criadoEm`

**`Bolao`** — o evento, com toda a configuração.
- `id`, `nome`, `status` (`RASCUNHO` | `ATIVO` | `ENCERRADO`)
- `slugPublico` (único) — usado na URL pública
- Config numérica (defaults Mega-Sena, editável para outras loterias):
  `universoMin` (1), `universoMax` (60), `dezenasPorCartela` (10), `dezenasPorConcurso` (6)
- `regulamentoTexto` (texto livre exibido no topo do PDF/página)
- `dataInicio`, `criadoEm`
- **Cache:** `dezenasSorteadas` (array — união de todos os concursos)

**`FaixaPremio`** — as faixas de prêmio de um bolão (dado configurável).
- `id`, `bolaoId`, `tipo`, `descricao`, `valor` (decimal)
- `tipo` (enum) e o **critério de ganhador** de cada faixa:

  | `tipo` | Critério de ganhador | Natureza | Ex. (Mega) |
  |---|---|---|---|
  | `TODAS_DEZENAS` | `acertos == dezenasPorCartela` (gabaritou) | absoluto | R$ 26.000 (10 dezenas) |
  | `UMA_ABAIXO` | `acertos == dezenasPorCartela - 1` | absoluto | R$ 3.300 (9 dezenas) |
  | `MENOS_PONTOS` | `acertos == menor acerto entre as cartelas elegíveis` | relativo | R$ 2.300 |
  | `SEGUNDA_RODADA` | prêmio extra (mecânica a confirmar — §9) | — | R$ 1.136 |

- **Importante:** os critérios de `TODAS_DEZENAS`/`UMA_ABAIXO` são **absolutos** (limiar fixo
  em cima do nº de acertos), e **não** devem ser confundidos com a classificação de exibição
  "mais pontos" da §5.3, que é **relativa** (o maior acerto observado no momento). Os dois só
  coincidem quando alguém de fato atingiu o limiar absoluto.
- Modeladas como dados (não hard-coded) para suportar outras configurações de bolão.

**`Cartela`** — a aposta de um participante.
- `id`, `bolaoId`, `numero` (sequencial automático dentro do bolão), `nome`
- `pontoDeVendaId` (opcional)
- `dezenas` (array — as N dezenas escolhidas)
- **Cache:** `acertos` (int, recalculado a cada concurso)
- `criadoEm`
- Restrição: `(bolaoId, numero)` único.

**`Concurso`** — cada sorteio lançado.
- `id`, `bolaoId`, `numero` (ex.: 3021), `data`, `dezenasSorteadas` (array de `dezenasPorConcurso`)
- `rodada` (int, default 1) — para associar concursos à rodada, quando a mecânica for confirmada
- Restrição: `(bolaoId, numero)` único.
- **Efeito colateral ao criar/editar/excluir:** recalcula `Bolao.dezenasSorteadas` e
  `Cartela.acertos` de todas as cartelas do bolão.

**`Pagamento`** — controle financeiro por cartela.
- `id`, `cartelaId`, `rodada` (int, default 1), `valor` (decimal), `data`, `obs`
- Uma cartela pode ter vários pagamentos (ex.: 1ª e 2ª rodada).
- Derivações: cartela **"em dia"** (tem pagamento na rodada exigida) → elegível a prêmio;
  **total arrecadado** por bolão e por ponto de venda.

**`PontoDeVenda`** — quem vendeu/indicou a cartela ("Bar Valmir", "CP"…).
- `id`, `organizadorId`, `nome`
- Reutilizável entre bolões (pertence ao organizador).

---

## 5. Motor do bolão (`/lib/bolao/`)

Funções puras, cobertas por testes (TDD).

**5.1 — Acertos de uma cartela**
```
acertos(dezenasCartela, dezenasSorteadas) =
  | dezenasCartela ∩ conjunto(dezenasSorteadas) |
```
Dezena sorteada repetida entre concursos conta uma vez (usa conjunto).

**5.2 — Recálculo ao lançar/editar/excluir concurso**
1. Recomputa `dezenasSorteadas` do bolão = união das dezenas de todos os concursos.
2. Recomputa `acertos` de cada cartela.
(Os campos de cache são só otimização; sempre reconstrutíveis a partir dos concursos.)

**5.3 — Classificação (exibição, relativa)**
- **Mais pontos:** cartelas com o maior valor de `acertos` observado no momento.
- **Menos pontos:** cartelas com o menor valor de `acertos` observado no momento.
- **Contadores:** nº de cartelas com 10, com 9, "liderando com mais/menos".
- A classificação exibe **todas** as cartelas, marcando visualmente quem está **em dia**.
- Estes conceitos são **relativos** (dependem do que já foi sorteado) e servem à exibição;
  não confundir com os critérios de prêmio absolutos da §5.4.

**5.4 — Prêmios e fechamento**

**Elegibilidade:** só entram no rateio as cartelas **em dia**. Na v1, "em dia" =
possui pagamento registrado na **1ª rodada** (ver §9.2 — item em aberto sobre valor mínimo).

- Para cada `FaixaPremio`, seleciona os ganhadores **elegíveis** pelo critério da faixa
  (tabela da §4) e calcula o **rateio** = `valor ÷ nº de ganhadores elegíveis`, em partes iguais.
- **Regra 50/50 (fallback da faixa `UMA_ABAIXO`):** se essa faixa **não tiver nenhum ganhador**
  (ninguém com `dezenasPorCartela - 1` acertos), o seu `valor` é dividido:
  - **50% para o grupo "mais pontos"** = cartelas elegíveis com o **maior** acerto observado
    (conceito relativo da §5.3), rateado em partes iguais entre elas;
  - **50% para o grupo "menos pontos"** = cartelas elegíveis com o **menor** acerto observado,
    rateado em partes iguais entre elas.
  - Nesse cenário, "mais pontos" é necessariamente **relativo** (líderes atuais), pois por
    definição ninguém atingiu o limiar absoluto de `UMA_ABAIXO`/`TODAS_DEZENAS`.
- Tela de **fechamento** consolida ganhadores e valores finais por faixa.

---

## 6. Fluxos e telas

### Admin (login)

| Tela | Função |
|---|---|
| **Login** | acesso do organizador |
| **Meus bolões** | listar (ativos/encerrados) + criar novo |
| **Config do bolão** | números, faixas de prêmio, regulamento, slug público |
| **Cartelas** | lista + busca + cadastro rápido + edição |
| **Concursos** | lançar sorteio (data, nº, dezenas) → recálculo automático |
| **Pagamentos** | por cartela; filtros *em dia / devendo / por vendedor*; total arrecadado |
| **Fechamento** | aplica regras de premiação e mostra ganhadores + valores finais |
| **Exportar PDF** | gera PDF no formato atual |

> **Conta do organizador:** na v1 (mono-organizador) **não há tela de cadastro público**.
> A conta é provisionada por **seed/script** na configuração inicial; a tela de Login apenas
> autentica essa conta.

**Cadastro rápido de cartela (crítico — ataca a maior dor):**
- Número **automático** (sequencial no bolão).
- Fluxo pelo teclado: digita nome → dezenas → Enter salva e **abre a próxima**.
- Grade 1–60 clicável **ou** digitar as dezenas separadas por espaço.
- Validação em tempo real (ver §7).
- Lembra o último **ponto de venda** para não redigitar.

### Público (via `slugPublico`, só leitura)

- Classificação ao vivo: lista completa, ordenável, **busca por nome/número**.
- Destaques: mais pontos, menos pontos, quem tem 10/9.
- Regulamento + grade de dezenas sorteadas + info do último concurso.

---

## 7. Validações e tratamento de erros

**Cartela:**
- Exatamente `dezenasPorCartela` dezenas.
- Cada dezena dentro de `[universoMin, universoMax]`.
- Sem dezenas repetidas.
- `numero` único no bolão (gerado automaticamente).

**Concurso:**
- Exatamente `dezenasPorConcurso` dezenas, dentro do universo, sem repetição.
- `numero` de concurso único no bolão.

**Ações destrutivas** (editar/excluir concurso, que disparam recálculo geral) exigem
**confirmação** explícita.

**Pagamento:** `valor` > 0; `rodada` ≥ 1.

Erros de validação são exibidos inline no formulário, em português, sem perder o que já
foi digitado.

---

## 8. Testes

- **TDD no motor do bolão** (`/lib/bolao/`): acertos, recálculo, rankings, rateio, regra 50/50.
- **Fixtures dos PDFs reais** para garantir paridade com o que o cliente já conhece — ex.:
  - Dezenas acumuladas dos concursos 3021–3026 →
    a cartela **"Willan caetano reis"** (`13 21 27 33 39 42 46 49 52 58`) deve dar **8 acertos**.
  - A cartela **"Disk bebidas cruzeiro 4"** deve dar **0 acertos** (líder de menos pontos).
- Testes de validação (dezenas fora do range, repetidas, quantidade errada).

---

## 9. Itens em aberto (confirmar com o cliente)

1. **Mecânica exata da 2ª rodada** — se é nova cobrança no meio do bolão, só um prêmio
   extra, ou continuação quando ninguém gabarita. O modelo já suporta pagamento e concurso
   por `rodada`; a regra de negócio será plugada quando confirmada.
2. **Elegibilidade "em dia"** — confirmar se basta ter *algum* pagamento na 1ª rodada ou se
   há um valor mínimo esperado por cartela.
3. **Formato exato do PDF** — reproduzir fielmente o layout atual (cabeçalho-resumo, grade
   1–60, listas de líderes) a partir dos exemplos fornecidos.
4. **Política de arredondamento do rateio** — o motor (`lib/bolao/premios.ts`) devolve o
   valor por ganhador **exato** (float, sem arredondar). Falta decidir como a camada de
   fechamento arredonda e distribui o resto (ex.: centavos que sobram numa divisão não
   exata como R$ 100 ÷ 3). Definir junto com o fechamento.

---

## 10. Futuro (fora da v1, mas o design não impede)

- Auto-cadastro da cartela pelo próprio participante (com aprovação do organizador).
- Múltiplos organizadores.
- Outras loterias (a config numérica por bolão já prevê isso).
- Notificações (ex.: avisar líderes / status ao participante).
