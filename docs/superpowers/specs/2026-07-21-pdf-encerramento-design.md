# PDF + Encerramento — Design (Plano 8)

> Design doc da **exportação em PDF** (3 relatórios no formato do cliente) e do **encerramento**
> do bolão (status). Deriva do spec geral (`2026-07-19-...`, §6, §8, §9 item 3 — layout do PDF) e
> das decisões de brainstorming de 2026-07-21, com os 3 PDFs de exemplo na raiz do projeto como
> referência de layout.
>
> **⚠️ REGRA DO PROJETO: não fazer `git commit` nem `git add`.** Tudo fica na working tree.

## 1. Objetivo

O organizador exporta os relatórios do bolão em **PDF**, no formato que o cliente já usa, e pode
**encerrar** o bolão (marcá-lo como `ENCERRADO`). São 3 PDFs: o **principal** (relatório completo)
e dois de **líderes** (mais pontos / menos pontos).

## 2. Escopo

**Entra na v1:**
- Geração server-side de **3 PDFs** com `@react-pdf/renderer`:
  - **Principal:** cabeçalho (início do concurso) + regulamento + tabela de concursos realizados +
    grade 1–60 (dezenas já sorteadas destacadas) + painel de contadores + tabela de todas as
    cartelas (nº, nome, 10 dezenas, acertos).
  - **Mais pontos:** cabeçalho ("N participante(s) liderando com X pontos") + tabela dos líderes de
    mais pontos.
  - **Menos pontos:** idem, para os líderes de menos pontos.
- **Encerrar bolão** — botão que muda o status para `ENCERRADO`.

**Fica de fora / iterativo:** o **ajuste visual pixel-perfect**. Esta v1 reproduz a **estrutura e
o conteúdo** dos exemplos; o refino fino (espaçamentos, fontes, cores, destaque da grade) é feito
depois, com o cliente vendo o PDF gerado (decisão de brainstorming — ver §12).

## 3. Dependência nova

- **`@react-pdf/renderer`** (`npm install @react-pdf/renderer`). Gera PDF no Node via
  `renderToBuffer`, com componentes declarativos (`Document/Page/View/Text/StyleSheet`) e
  paginação automática das listas longas.
- **Risco de integração (tratar na Task 1):** `@react-pdf/renderer` é uma lib Node que pode exigir
  `transpilePackages: ['@react-pdf/renderer']` no `next.config` e/ou `export const runtime = 'nodejs'`
  no route handler (não edge) sob Next.js 16 + Turbopack. A Task 1 valida um "hello world" de PDF
  antes de construir os relatórios; se a lib não integrar, **parar e reportar** (NEEDS_CONTEXT)
  antes de investir nos documentos. Ao configurar o route handler (runtime), **consultar os docs
  locais** em `node_modules/next/dist/docs/` (conforme `AGENTS.md` — esta versão do Next pode ter
  diferenças em relação ao conhecido).

## 4. Sem mudança de schema

O enum `StatusBolao` já tem `ENCERRADO` e `Bolao.status` já existe. **Nenhuma migração.**

## 5. Arquitetura

- **Dados** em `lib/pdf/dados.ts` (`dadosPdf(bolaoId)`): monta tudo o que os PDFs precisam
  (bolão + config + regulamento + `dataInicio`, concursos, cartelas com acertos, e a classificação
  via o motor `classificar` — líderes mais/menos + contadores). Reaproveita `calcularAcertos` /
  `classificar` / `unirDezenasSorteadas`.
- **Documentos** em `lib/pdf/*.tsx` — componentes `@react-pdf/renderer` (NÃO MUI): `PrincipalPdf`,
  `MaisPontosPdf`, `MenosPontosPdf`. Recebem os dados e devolvem `<Document>`.
- **Rotas de download:** route handlers `app/admin/boloes/[id]/pdf/[tipo]/route.ts`
  (`tipo` = `principal | mais | menos`), `runtime = 'nodejs'`, escopo por `acessoAoBolao`,
  `renderToBuffer(<Documento/>)` → `Response` com `Content-Type: application/pdf` e
  `Content-Disposition: attachment`. Protegidas pelo middleware `/admin/*`.
- **Encerramento:** Server Action `encerrarBolao(id)` em `lib/boloes/actions.ts` (ou novo módulo) →
  `status: ENCERRADO`, escopado ao organizador.

## 6. Dados (`dadosPdf`)

Retorna um objeto serializável com:
- **Bolão:** nome, regulamentoTexto, dataInicio, e os campos numéricos do `Bolao`
  (`universoMin`, `universoMax`, `dezenasPorCartela`, `dezenasPorConcurso` — são campos flat no
  model, não um objeto/coluna `config`; "config" no texto é só o conceito).
- **Concursos:** lista (numero, data, dezenasSorteadas) ordenada por número.
- **dezenasSorteadas:** união (para a grade 1–60).
- **Cartelas:** todas as ativas (numero, nome, dezenas, acertos), ordenadas por **numero**.
- **Classificação (motor):** `maxAcertos`, `minAcertos`, `lideresMaisPontos`, `lideresMenosPontos`,
  `contagemPorAcertos` (para os contadores "N com 10/9 pontos", "N liderando com mais/menos").
- **Último concurso:** numero, data e dezenas (para o painel de contadores do principal).

> Observação sobre o "Nº": nos exemplos, o "Nº" da tabela é o **número da cartela** (`numero`) —
> ex.: os líderes de mais pontos aparecem com nºs 80, 103, 407… (não uma posição sequencial). Usar
> `cartela.numero`.

## 7. Documentos PDF (estrutura, a partir dos exemplos)

- **PrincipalPdf:** (a) cabeçalho "INÍCIO DO CONCURSO: dd/mm/aaaa"; (b) bloco REGULAMENTO (texto);
  (c) tabela CONCURSOS REALIZADOS (data, concurso, as `dezenasPorConcurso` dezenas) ao lado da
  grade 1–60 com as dezenas sorteadas destacadas; (d) painel de contadores (10 pontos, 9 pontos,
  mais/menos, data+concurso+dezenas do último); (e) tabela de participantes (nº, nome, dezenas,
  acertos) — pagina sozinha.
- **MaisPontosPdf / MenosPontosPdf:** título com a contagem + tabela (nº, nome, dezenas, acertos)
  dos líderes. **Os títulos diferem** nos exemplos: mais pontos usa
  "N participante(s) liderando com X pontos" (X = `maxAcertos`); menos pontos usa
  "N participante(s) com X ponto(s)" (X = `minAcertos`). Ajustar os dois títulos separadamente e
  cuidar da pluralização de "ponto(s)".

## 8. Tela

- Na aba **Fechamento**: 3 botões/links de download — "PDF completo", "Líderes (mais pontos)",
  "Líderes (menos pontos)" — apontando para as rotas `.../pdf/principal|mais|menos`.
- Na aba **Configuração**: mostra o **status** do bolão e um botão **"Encerrar bolão"** (com
  confirmação) que chama `encerrarBolao`.

## 9. Testes

- `lib/pdf/dados.ts` — se contiver lógica pura de derivação além do motor (ex.: formatação de
  contadores), testar essa parte; a classificação/acertos já é coberta pelo motor.
- Os PDFs verificados por **geração** (a rota responde um PDF válido, abre sem erro) + **revisão
  visual** iterativa (§12). O encerramento por build + runtime.

## 10. Dependências

- **`@react-pdf/renderer`** (nova). Reaproveita o motor, Prisma e MUI.

## 11. Definição de pronto (fim do Plano 8)

- `npm test` passa (inclui o que for testável em `lib/pdf`).
- `npm run build` compila com as rotas novas (`/admin/boloes/[id]/pdf/[tipo]`).
- Logado, o organizador baixa os 3 PDFs (com a estrutura/conteúdo dos exemplos: regulamento,
  concursos, grade, contadores, cartelas, líderes) e encerra o bolão (status `ENCERRADO`).
- **Nada commitado.**

## 12. Fidelidade / fluxo de iteração visual (acordado)

Como o ambiente de desenvolvimento não tem renderizador visual de PDF, a entrega captura a
**estrutura e o conteúdo** corretos. O **refino visual** é iterativo: o Adrian gera o PDF e envia
um print (ou abre no navegador); ajustamos estilos (`StyleSheet`) por cima até bater com os
exemplos. Isso é esperado e faz parte deste plano — não é retrabalho não previsto.

## Próximo

Com o PDF e o encerramento, a **v1 do Gerenciador de Bolões** fica completa (fundação → motor →
banco/auth → bolões → cartelas → concursos/classificação → pagamentos → fechamento → PDF). Depois:
passe de design da UI (prompt de Figma já entregue) e itens do "Futuro" do spec geral §10
(auto-cadastro, área pública, outras loterias).
