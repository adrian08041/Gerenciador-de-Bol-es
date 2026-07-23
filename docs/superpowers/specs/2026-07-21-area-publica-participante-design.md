# Área Pública do Participante — Documento de Design (Spec)

- **Data:** 2026-07-21
- **Autor:** Adrian Santos (desenvolvedor) para um cliente organizador de bolões
- **Status:** Aprovado no brainstorming, pendente de revisão do spec
- **Relacionado:** [Spec geral](2026-07-19-gerenciador-de-boloes-design.md) (§1, §2.6, §6 tela pública) · [Passe de design da UI](2026-07-21-passe-de-design-ui-design.md) (tokens e componentes reutilizados)

---

## 1. Contexto e objetivo

A v1 do Gerenciador de Bolões está funcionalmente completa no lado do **admin** (motor,
banco/auth, CRUD de bolões/cartelas/concursos, pagamentos, fechamento, PDF) e já passou por um
passe de design guiado pelo Figma de referência (verde forest + dourado + fundo menta + Roboto).

Falta a peça que é **objetivo declarado da v1**: a **área pública do participante** — um link
só-leitura, sem login, acessível por `slugPublico`, onde qualquer pessoa que recebeu o link
(tipicamente por WhatsApp, no celular) pode:

1. ver a **classificação ao vivo** do bolão (ranking por acertos, refletindo os concursos já lançados);
2. **encontrar a própria cartela** por nome ou número (busca inline que destaca a cartela);
3. ler o **regulamento** (regras, faixas de prêmio com valores, dezenas sorteadas até agora).

O campo `slugPublico` já existe no schema (`@unique`) e é gerado na criação do bolão
(`lib/boloes/slug.ts` + `slugUnico`), e o admin já **exibe** o link `/{slug}` — mas a rota
`app/[slug]` **não existe**; o link não resolve para lugar nenhum. Esta spec define essa rota e
tudo que ela precisa.

O Figma de referência (Make `Fyd3DZnnb4d5s0N3xjzYri`) já contém as telas públicas
(`PublicClassificacao` + `PublicRegulamento`), que servem de alvo visual.

## 2. Objetivos e não-objetivos

### Objetivos

1. Rota pública `app/[slug]` (fora da autenticação) com **Classificação** e **Regulamento**.
2. **Classificação ao vivo**: reflete o estado atual do bolão. "Ao vivo" significa recomputada a
   cada request (renderização dinâmica), a partir dos concursos e cartelas via o motor — não há
   passo manual de atualização. O resultado é idêntico aos caches `dezenasSorteadas`/`acertos` que
   o admin mantém; a query recalcula em vez de depender da coluna de cache.
3. **Busca inline** por nome ou número que destaca a cartela encontrada na própria lista.
4. **Segurança de dados por construção**: o payload público expõe **apenas** nome, número da
   cartela, dezenas e acertos. Nunca ponto de venda, status de pagamento, valores individuais
   pagos, arrecadação total ou dados do organizador.
5. **Bolão encerrado** exibe, além da classificação, um **banner de resultado final** com
   ganhadores e prêmios apurados (reaproveitando a apuração do Fechamento).
6. **Botão compartilhar** no admin (copiar link + WhatsApp).
7. **Zero regressão**: `tsc` + `build` limpos, testes existentes verdes, novos testes cobrindo a
   query pública e a reserva de slug.

### Não-objetivos

- **Não** exportar PDF a partir do público (o admin já gera; público é só leitura na tela).
- **Não** implementar dark mode (segue fora do escopo, como no passe de design).
- **Não** implementar auto-cadastro de participante nem qualquer escrita a partir do público.
- **Não** alterar o motor (`lib/bolao/*`) nem o schema. A query pública **consome** o motor puro
  já existente.
- **Não** adicionar metadata/Open Graph para preview de link no WhatsApp na v1 (é barato e pode
  vir depois; ver §13).
- **Não** exibir ponto de venda no público (decisão explícita do brainstorming).

## 3. Decisões do brainstorming

| Tema | Decisão |
|---|---|
| Escopo | Classificação ao vivo · busca inline · Regulamento · botão compartilhar (no admin) |
| Dados públicos | Nome, nº da cartela, dezenas, acertos. **Sem** ponto de venda. **Sem** pagamento. |
| Status do bolão | RASCUNHO → 404 · ATIVO → classificação ao vivo · ENCERRADO → + banner de prêmios/ganhadores |
| Valores de prêmio | Sempre visíveis (Regulamento e banner de encerramento) |
| URL | `/[slug]` na raiz + nomes reservados |
| Navegação | Sidebar/drawer verde (2 itens), responsivo, sem toggle de Admin |

## 4. Arquitetura de rotas

Novo segmento dinâmico na raiz de `app/`, **fora do matcher do middleware** (que cobre apenas
`/admin/:path*`), portanto já nasce público sem alteração no `middleware.ts`:

```
app/[slug]/layout.tsx            Server. Resolve slug→cabeçalho (nome/status); monta o PublicShell.
                                 Se não resolve (inexistente ou RASCUNHO) → notFound().
app/[slug]/page.tsx              Server. Classificação. Renderização dinâmica (estado ao vivo).
app/[slug]/regulamento/page.tsx  Server. Regulamento. Renderização dinâmica.
app/[slug]/not-found.tsx         (opcional) 404 temático dentro do shell público.
```

**Precedência de rotas:** o Next resolve segmentos estáticos (`/admin`, `/login`) antes do
segmento dinâmico `[slug]`, então rotas reais têm prioridade. Como salvaguarda adicional,
reservamos esses nomes no gerador de slug (§10), de modo que nenhum bolão possa *gerar* um slug
que colida com uma rota real.

**Renderização ao vivo:** `page.tsx` e `regulamento/page.tsx` declaram `export const dynamic =
'force-dynamic'` (a página lê o banco a cada request e deve sempre refletir o estado atual). Sem
ISR/cache.

**Uma query por request:** `layout` (precisa do nome) e `page` (precisa de tudo) resolvem o mesmo
slug. Para não consultar o banco duas vezes, a query é embrulhada em `React.cache(...)` — o
layout e a page compartilham o resultado memoizado dentro do mesmo request.

## 5. Camada de dados — query pública dedicada

Nova pasta `lib/publico/` com `queries.ts`. A decisão central é **não** reaproveitar
`dadosFechamento(bolaoId)` diretamente: ela devolve `totalArrecadado` e outros dados internos, e
não é escopada por dono. Em vez disso, criamos uma query dedicada que **reutiliza funções puras já
existentes** — o motor (`lib/bolao/*`: `unirDezenasSorteadas`, `calcularAcertos`, `classificar`,
`apurarPremios`) e o arredondamento de fechamento (`lib/fechamento/rateio.ts`: `fecharApuracao`) —
e monta um payload contendo **somente campos públicos**. A segurança é garantida por construção,
não por confiança no chamador.

### 5.1 Assinatura

```ts
// lib/publico/queries.ts
export const dadosPublicos = cache(
  async (slug: string): Promise<DadosPublicos | null> => { /* ... */ }
)
```

Retorna `null` quando: o slug não existe **ou** o bolão está em `RASCUNHO`. As pages tratam
`null` com `notFound()`.

### 5.2 Passos

1. `prisma.bolao.findUnique({ where: { slugPublico: slug }, include: { faixas, cartelas ativas com
   seus pagamentos, concursos } })`. Os pagamentos são carregados **apenas** para derivar `emDia`
   internamente (passo 3/5) — **nunca** entram no payload.
2. Se `null` ou `status === 'RASCUNHO'` → retorna `null`.
3. Monta os inputs do motor a partir das cartelas ativas e concursos, computando
   `emDia = cartela.pagamentos.length > 0` por cartela (mesma regra de `dadosFechamento`); roda
   `classificar(...)`.
4. Deriva `stats` (max/min/contagens) a partir da `Classificacao`.
5. Se `status === 'ENCERRADO'` → roda `apurarPremios(...)` (que filtra ganhadores por `emDia`)
   seguido de `fecharApuracao(...)` (importado de `lib/fechamento/rateio.ts`), e mapeia para
   `apuracao`. `FaixaFechada` já é pública (`rotulo`, `valorTotal`, `valorPorGanhador`, `ganhadores
   {numero, nome, acertos}`, `observacao?`). Também computa `algumEmDia` (há ao menos uma cartela
   em dia) para o banner distinguir o caso sem ganhadores.
6. Retorna o payload público.

### 5.3 Forma do payload (público)

```ts
type DadosPublicos = {
  bolao: {
    nome: string
    status: 'ATIVO' | 'ENCERRADO'          // RASCUNHO nunca chega aqui
    universoMin: number
    universoMax: number
    dezenasPorCartela: number
    dezenasSorteadas: number[]             // união dos concursos, recomputada por request
    regulamentoTexto: string
  }
  ultimoConcurso: { numero: number; data: Date; dezenas: number[] } | null
  totalConcursos: number
  stats: {
    maxAcertos: number
    minAcertos: number
    qtdNoTopo: number                      // nº de cartelas com maxAcertos
    qtdUmAbaixoDoTopo: number              // nº de cartelas com (maxAcertos - 1)
  }
  classificacao: Array<{
    posicao: number
    numero: number
    nome: string
    dezenas: number[]
    acertos: number
    isLiderMais: boolean                   // acertos === maxAcertos
    isLiderMenos: boolean                  // acertos === minAcertos (faixa "menos pontos")
  }>
  faixas: Array<{ tipo: TipoFaixa; descricao: string; valor: number }>
  apuracao: {
    algumEmDia: boolean                    // false → banner mostra "nenhum ganhador em dia"
    faixas: Array<{
      rotulo: string
      valorTotal: number
      valorPorGanhador: number
      ganhadores: Array<{ numero: number; nome: string; acertos: number }>
      observacao?: string
    }>
  } | null                                 // preenchido só quando ENCERRADO
}
```

Campos deliberadamente **ausentes** do payload: ponto de venda, qualquer coisa de `Pagamento`,
`emDia` (usado só internamente na apuração), `totalArrecadado`, `organizadorId`/organizador.

## 6. Componentes

### 6.1 Novos

- **`app/[slug]/PublicShell.tsx`** (client) — casca da área pública, derivada do `AdminShell`:
  AppBar com gradiente verde + marca Casino + nome do bolão; drawer responsivo (permanente no
  desktop, temporário com hambúrguer no mobile) com **2 itens**: Classificação (`/[slug]`) e
  Regulamento (`/[slug]/regulamento`). **Sem** o toggle "Ir para Admin" do protótipo Figma.
  Recebe `slug` e `nomeBolao` por props; usa `usePathname` para marcar o item ativo.
- **`app/[slug]/PublicClassificacao.tsx`** (client) — recebe `dados: DadosPublicos`. Header verde
  (nome + "Último concurso: N · data · X dezenas acumuladas" + dezenas em bolinhas brancas);
  campo de busca (`useState`, filtro por nome/número, destaca a cartela encontrada); 4 StatCards
  (Mais acertos / Menos acertos / No topo / A um do topo, derivados de `stats`); lista ordenada
  com posição, estrela para líderes, `BolinhasDezenas` e chip de acertos. Se `dados.apuracao` não
  for nulo (encerrado), renderiza o **banner de resultado** no topo (via `PrizeHero` + faixas com
  ganhadores).
- **`app/[slug]/PublicRegulamento.tsx`** (client ou server) — ver §8.
- **`components/BolinhasDezenas.tsx`** — extração do padrão inline hoje duplicado (ex.:
  `app/admin/visao-geral/Dashboard.tsx`): renderiza um array de dezenas como bolinhas, marcando as
  sorteadas em verde e as demais em cinza. Props: `{ dezenas: number[]; sorteadas: number[] | Set<number>; tamanho?: 'sm' | 'md' }`. Usado no header (só sorteadas), na lista e no regulamento.

### 6.2 Reutilizados sem alteração

`StatCard`, `AcertosBadge`, `PrizeHero` (banner de encerramento), `MoneyText`, e o
`ThemeRegistry`/tema (`lib/theme.ts`). O banner de encerramento reaproveita a mesma estética do
Fechamento do admin.

## 7. Comportamento por status

| Status | `dadosPublicos` | Página |
|---|---|---|
| RASCUNHO | retorna `null` | `notFound()` → 404 |
| ATIVO | payload com `apuracao: null` | header + busca + StatCards + classificação ao vivo |
| ENCERRADO | payload com `apuracao` preenchido | igual ao ATIVO + banner de resultado (ganhadores/prêmios) no topo |

**Sem concursos ainda (ATIVO):** `dezenasSorteadas` vazio → todos com 0 acertos; a lista mostra as
cartelas com 0 e o header indica que ainda não houve sorteio (sem "último concurso"). É um estado
válido, não um erro.

**Encerrado sem ninguém em dia (ENCERRADO):** `apurarPremios` devolve as faixas com `ganhadores:
[]` e `apuracao.algumEmDia === false`; o banner de resultado renderiza "prêmios não distribuídos —
nenhuma cartela em dia" em vez de listar ganhadores. Espelha o `algumEmDia` que o Fechamento do
admin já usa para esse caso.

## 8. Regulamento

`app/[slug]/regulamento/page.tsx` consome `dadosPublicos(slug)` (memoizada) e renderiza três blocos,
espelhando o Figma mas com dados reais:

1. **Regras Gerais** — parágrafos de `bolao.regulamentoTexto`. Se o texto estiver **vazio**, a
   seção é **omitida** (nada de placeholder).
2. **Faixas de Prêmio** — de `dados.faixas`: descrição + valor em R$ (`MoneyText`), com o mesmo
   tratamento de cor por tipo de faixa do Figma (dourado/verde/roxo).
3. **Dezenas Sorteadas até Agora** — `BolinhasDezenas` sobre `dados.bolao.dezenasSorteadas`.

## 9. Botão compartilhar (admin)

Novo `components/CompartilharBolao.tsx` (client), colocado no `app/admin/BoloesList.tsx` — onde o
`/{slug}` já é exibido:

- **Copiar link** — monta a URL absoluta do link público a partir de `window.location.origin +
  '/' + slug` e usa `navigator.clipboard.writeText`, com feedback (Snackbar/tooltip "copiado").
- **WhatsApp** — abre `https://wa.me/?text=<URL codificada>` em nova aba.

Sem dependência de configuração de domínio: a URL é derivada do `origin` do próprio admin.

## 10. Segurança de slug — nomes reservados

Em `lib/boloes/slug.ts` (junto de `gerarSlug`, onde já existe `slug.test.ts`), adicionar a
constante exportada `SLUGS_RESERVADOS = new Set(['admin', 'login', 'api', '_next', 'favicon.ico',
'robots.txt', ...])` e um helper puro exportado `ehSlugReservado(slug): boolean`. Manter isso em
`slug.ts` — e não escondido no `slugUnico` privado de `actions.ts` — o torna testável diretamente.

`slugUnico` (em `actions.ts`) passa a tratar um slug reservado como "ocupado", aplicando o mesmo
sufixo `-2`, `-3`… que já usa para colisões. Assim, um bolão chamado "Admin" gera `admin-2`, nunca
`admin`. O gerador `gerarSlug` continua igual; a reserva entra na etapa de unicidade. Bolões
existentes não são afetados (slug é imutável após a criação).

## 11. Renderização e frescor

- Pages públicas: `dynamic = 'force-dynamic'` (lê o banco a cada request; reflete o estado ao vivo).
- A query completa é memoizada por request com `React.cache`, então layout + page = uma consulta.
- Nenhum dado sensível trafega: o Client Component recebe apenas o `DadosPublicos` filtrado.

## 12. Testes

- **`lib/publico/queries.test.ts`**:
  - slug inexistente → `null`;
  - bolão RASCUNHO → `null`;
  - bolão ATIVO → classificação correta (ordem por acertos; líderes; stats) e `apuracao === null`;
  - bolão ENCERRADO → `apuracao` preenchido coerente com o Fechamento;
  - **teste de vazamento**: o objeto retornado **não** contém chaves sensíveis (ponto de venda,
    pagamento, `emDia`, `totalArrecadado`, organizador).
- **Reserva de slug** (`lib/boloes/slug.test.ts`, onde já há testes de `gerarSlug`): `ehSlugReservado`
  reconhece os nomes reservados; e a combinação `gerarSlug` + reserva não produz um slug reservado
  para um nome como "Admin". Cobre a lógica pura sem precisar de banco.
- O motor (`lib/bolao/*`) já é testado; não reimplementamos cálculo.
- Smoke opcional: adicionar a rota `/[slug]` ao smoke temporário existente (bolão de exemplo)
  para confirmar 200 sem autenticação, e RASCUNHO → 404.

## 13. Fora do escopo (candidatos futuros)

- Metadata/Open Graph (`generateMetadata`) para preview bonito do link no WhatsApp (título = nome
  do bolão). Barato, mas não essencial à v1.
- Exportar PDF a partir do público.
- Dark mode.
- Auto-cadastro de participante e qualquer escrita a partir do público.

## 14. Riscos e mitigações

| Risco | Mitigação |
|---|---|
| Slug colidir com rota real (`/admin`) | Precedência do Next + reserva de nomes no `slugUnico` (§10) |
| Vazar dado interno no payload público | Query dedicada com payload explícito + teste de vazamento (§12) |
| Layout e page consultarem o banco em dobro | `React.cache` na query (§4, §11) |
| Bolão sem concursos renderizar quebrado | Estado "sem sorteio" tratado como válido (§7) |
| Nome de participante exposto publicamente | Decisão consciente do brainstorming (é o que permite a pessoa se achar); só nome, sem outros dados pessoais |
