# Passe de Design da UI — Documento de Design (Spec)

- **Data:** 2026-07-21
- **Autor:** Adrian Santos (desenvolvedor) para um cliente organizador de bolões
- **Status:** Aprovado no brainstorming, pendente de revisão do spec
- **Relacionado:** [Spec geral](2026-07-19-gerenciador-de-boloes-design.md) (§3 stack, §6 telas)

---

## 1. Contexto e objetivo

A v1 do Gerenciador de Bolões está funcionalmente completa (motor, banco/auth, CRUD de
bolões, cartelas, concursos, classificação, pagamentos, fechamento, PDF). Toda a UI foi
construída com a decisão explícita de **"features primeiro, design depois"**: são componentes
**MUI crus**, com um tema provisório mínimo (`lib/theme.ts`: verde `#059669`, âmbar `#d97706`,
Roboto, raio 8px).

Este passe de design dá ao produto uma **identidade visual coerente e profissional**, sem
alterar nenhuma funcionalidade. O trabalho é quase todo em **camada de apresentação**: um
sistema de design aplicado via **tema MUI** (tokens globais) + **overrides de componentes** +
um punhado de **componentes reutilizáveis** novos. A estrutura de navegação e os fluxos
permanecem os mesmos — apenas refinados.

## 2. Objetivos e não-objetivos

### Objetivos

1. **Identidade visual única** aplicada de forma consistente a login + todas as telas do admin.
2. **Tema centralizado** — paleta, tipografia, raios, sombras e spacing definidos uma vez e
   herdados por todas as telas, de modo que mudanças futuras sejam feitas num só lugar.
3. **Componentes reutilizáveis** para os padrões recorrentes (hero de prêmio, cartão de
   estatística, cabeçalho de página, chips semânticos, valor monetário).
4. **Legibilidade de dados** — a UI é uma ferramenta de gestão financeira: tabelas nítidas,
   valores em destaque, hierarquia clara.
5. **Zero regressão funcional** — os 62 testes continuam verdes; `tsc` e `build` limpos.

### Não-objetivos

- **Não alterar lógica de domínio, Server Actions, queries nem schema.** Puramente visual.
- **Não construir a área pública** (link só-leitura do participante) — é trabalho à parte.
- **Não mexer nos PDFs** (`lib/pdf/*`) — o `@react-pdf` tem folha de estilo própria e um
  track de refino separado. Alinhar as cores do PDF ao novo tema fica para depois, se desejado.
- **Não redesenhar a arquitetura de navegação** — mantém-se sidebar de app + abas do bolão.
- **Não implementar dark mode** na v1 (o tema fica preparado; ver §8).

## 3. Direção visual

Escolhida no brainstorming visual: **"Confiança & Gestão" (base) + hero de prêmio "Sorte &
Energia" (destaque)**.

- **Base sóbria e profissional:** cara de painel financeiro. Verde profundo como cor primária,
  neutros frios (slate) para texto e superfícies, muito respiro, sombras suaves, dados nítidos.
- **Destaque de prêmio:** os valores de prêmio (em especial o principal) aparecem num **hero
  com gradiente verde** e o valor em **dourado**, trazendo o clima de loteria/celebração sem
  comprometer a seriedade do restante.

## 4. Sistema de design (tokens)

Definidos em `lib/theme.ts` via `createTheme` (mantendo `cssVariables: true`, já ativo).

### 4.1 Cores

**Primária (verde esmeralda — confiança/sorte):**
- `primary.main` `#047857` · `primary.light` `#10b981` · `primary.dark` `#065f46` · contraste texto `#ffffff`

**Secundária / acento de prêmio (dourado-âmbar):**
- `secondary.main` `#b45309` (uso discreto em labels/acentos) · `secondary.light` `#f59e0b`
- Dourado vivo `#fbbf24` — **reservado** para o valor no hero de prêmio (sobre fundo escuro).

**Neutros (escala slate) — texto e superfícies:**
- `text.primary` `#0f172a` · `text.secondary` `#64748b` · `text.disabled`/terciário `#94a3b8`
- `divider` `#e2e8f0`
- `background.default` `#f1f5f9` (fundo do app) · `background.paper` `#ffffff`

**Semânticos de domínio (tokens auxiliares, fora da paleta MUI):**
- **Em dia:** fundo `#ecfdf5`, texto `#047857`.
- **Devendo:** fundo `#fef3c7`, texto `#b45309`.
- **Badge de acertos (mais pontos):** fundo `#ecfdf5`, texto `#047857`.
- **Badge de acertos (menos pontos / zero):** fundo `#fef3c7`, texto `#b45309`.
- **Hero de prêmio:** gradiente `linear-gradient(135deg, #059669 0%, #064e3b 100%)`;
  valor `#fbbf24`; label `#a7f3d0`; subtítulo `#d1fae5`.

Alinhar `success` ao verde primário (`#047857`); manter `warning`/`error` do MUI. Todas as
combinações de texto/fundo acima atendem **contraste AA** (ver §8).

### 4.2 Tipografia

- **Família:** **Inter** (via `next/font/google`, `display: swap`), fallback
  `system-ui, -apple-system, sans-serif`. Substitui Roboto. A CSS var da fonte é injetada no
  `<body>` (layout) e referenciada em `theme.typography.fontFamily`.
- **Pesos:** 400 / 500 / 600 / 700 / 800.
- **Escala:** títulos grandes com `letter-spacing: -0.02em` e peso 700–800; corpo 400–500.
- **Valores monetários:** peso 700–800 + `font-variant-numeric: tabular-nums` (alinhamento em
  colunas de tabela). Encapsulado no componente `MoneyText` (§5.2).

### 4.3 Forma, sombras, spacing

- **`shape.borderRadius`:** `10` (base). Cards `12`, hero `14` (via `sx` local).
- **Sombras:** suaves. Override em `Paper`/`Card` para elevação leve
  (repouso `0 1px 2px rgba(15,23,42,.04)`, hover `0 4px 12px rgba(15,23,42,.08)`), no lugar das
  sombras fortes padrão do MUI. AppBar e Drawer sem sombra (usam borda).
- **Spacing:** base 8px do MUI (inalterada).

## 5. Componentes

### 5.1 Overrides de componentes MUI (`theme.components`)

- **MuiButton:** `textTransform: none`, peso 600, `disableElevation`, raio herdado, padding
  confortável.
- **MuiPaper / MuiCard:** borda `1px solid divider`, sombra suave, raio 12.
- **MuiAppBar (topbar):** fundo branco, texto slate, `elevation 0` + borda inferior (hoje é
  verde sólido → passa a barra clara com breadcrumb).
- **MuiDrawer:** paper branco, borda direita, sem sombra.
- **MuiListItemButton:** item selecionado com fundo `#ecfdf5` + texto/ícone verde, raio,
  margem lateral (sidebar).
- **MuiTabs / MuiTab:** indicador verde, `textTransform: none`, peso 600 no ativo.
- **MuiChip:** base arredondada; variantes semânticas aplicadas via `StatusChip` (§5.2).
- **MuiTextField / MuiOutlinedInput:** raio, foco verde, densidade consistente.
- **MuiDataGrid (MUI X v9):** cabeçalho com fundo claro, bordas suaves, tipografia do tema,
  hover de linha; densidade padronizada.

> **Nota de implementação:** a API de tema do **MUI v9** (chave `components`, `styleOverrides`,
> `defaultProps`, `cssVariables`) deve ser conferida nos docs locais antes de escrever os
> overrides — ver §10 (o `AGENTS.md` exige ler `node_modules/next/dist/docs/` e, aqui,
> validar contra a versão instalada do MUI).

### 5.2 Componentes reutilizáveis novos

Em um diretório novo `components/` (UI compartilhada, client components):

- **`PrizeHero`** — hero do prêmio (gradiente + valor dourado). Props: `label`, `valor`,
  `situacao?`. Usado no Fechamento (prêmio principal) e onde couber.
- **`StatCard`** — **um único** cartão reutilizável (rótulo + valor + sublinha), usado tanto
  para faixas de prêmio (Fechamento) quanto para estatísticas/totais (Classificação,
  Pagamentos). Não há componente `FaixaCard` separado — é o mesmo `StatCard`.
- **`PageHeader`** — cabeçalho de tela: título + `StatusChip` + meta à direita. Usado no topo
  de cada aba do bolão.
- **`StatusChip`** — chip semântico ("Ativo", "Em dia", "Devendo", "Encerrado") com as cores
  de §4.1. Consolida os chips hoje espalhados.
- **`AcertosBadge`** — badge de nº de acertos com a cor conforme mais/menos pontos.
- **`MoneyText`** — formata BRL (`Intl.NumberFormat('pt-BR', { currency: 'BRL' })`) com
  `tabular-nums`. **Consolida o helper `brl` hoje duplicado** (dívida citada no handoff).

### 5.3 Shell refinado

- **`AdminShell`** — sidebar com header de marca (bloco "B" + "Bolões"), navegação com item
  ativo em verde, e bloco de usuário + "Sair" no rodapé; topbar branca com breadcrumb.
  Preserva o comportamento responsivo atual (drawer permanente no desktop, temporário no
  mobile).

## 6. Aplicação por tela

Todas herdam o tema; abaixo os ajustes específicos além do que o tema já resolve.

| Tela | Ajuste |
|---|---|
| **Login** | Card centralizado com a marca (bloco "B" + nome), fundo `background.default`, campos e botão no novo estilo. |
| **Meus bolões** | Lista com `StatusChip` por bolão, ação "Novo bolão" em destaque. |
| **Config do bolão** | Formulário em seções (`Paper`), faixas de prêmio agrupadas e legíveis. |
| **Cartelas** | `DataGrid` refinado + grade 1–60 estilizada (dezenas selecionadas em verde) + cadastro rápido no novo estilo. |
| **Concursos** | Lista + formulário no padrão; grade de dezenas sorteadas coerente com Cartelas. |
| **Classificação** | Destaques mais/menos pontos + contadores como `StatCard`; lista com `AcertosBadge` e marca de "em dia". |
| **Pagamentos** | Totais (arrecadado / por PDV) como `StatCard`; tabela + filtros; `StatusChip` em dia/devendo. |
| **Fechamento** | `PrizeHero` (principal) + `StatCard` (demais faixas) + tabela de ganhadores. |

## 7. Arquitetura e arquivos afetados

- **`lib/theme.ts`** — reescrito (paleta, tipografia, shape, sombras, `components`).
- **`app/layout.tsx`** — carregar Inter via `next/font/google`; expor a CSS var da fonte.
- **`lib/registry/ThemeRegistry.tsx`** — conferir integração com a fonte/`cssVariables`.
- **`app/admin/AdminShell.tsx`**, **`.../[id]/BolaoTabs.tsx`** — refinamento de shell/abas.
- **`app/(auth)/login/page.tsx`** e componentes das telas do admin — trocar chips/valores/
  cabeçalhos avulsos pelos componentes reutilizáveis; ajustes pontuais de `sx`.
- **`components/`** (novo) — `PrizeHero`, `StatCard`, `PageHeader`, `StatusChip`,
  `AcertosBadge`, `MoneyText`.

**Princípio:** lógica intacta. As páginas continuam Server Components buscando dados; a
mudança é troca/estilo de componentes de apresentação.

## 8. Acessibilidade e responsividade

- **Contraste AA** garantido nas combinações de §4.1 (texto slate sobre claro; branco sobre
  verde; badges). Verificar as principais na implementação.
- **Responsivo:** opera no PC, funciona no celular. Preserva o drawer responsivo atual; tabelas
  largas com rolagem horizontal quando necessário.
- **Dark mode:** fora do escopo v1, mas `cssVariables: true` e o uso de tokens deixam o caminho
  aberto para adicioná-lo depois sem retrabalho estrutural.

## 9. Testes e verificação

- **Sem novos testes de unidade** (mudança visual; a lógica testada não muda). Os **62 testes
  existentes seguem verdes**.
- **`tsc` + `build` limpos** a cada etapa.
- **Verificação visual em runtime, tela por tela**, no dev server — não confiar só no build.
  Atenção ao gotcha conhecido: **nunca `component={Link}` a partir de Server Component** (quebra
  em runtime; build não pega). Usar o bolão de exemplo já populado (`prisma/seed-exemplo.mts`).

## 10. Riscos e decisões

- **API de tema do MUI v9:** confirmar nos arquivos da versão instalada (`@mui/material` 9.2)
  as chaves de `createTheme`/`components`/`styleOverrides` antes de escrever o tema — conforme
  o `AGENTS.md` ("this is NOT the Next.js/MUI you know"). Validar em runtime.
- **Integração `next/font` + `cssVariables`:** garantir que a fonte Inter seja aplicada tanto
  no SSR quanto no client sem flash; testar no dev server.
- **Fidelidade ao mockup:** o mockup é HTML cru; detalhes de pixel (sombra, raio, spacing) podem
  divergir levemente e serão afinados vendo as telas reais. A "cara" e a sensação são o alvo.
  O mockup foi produzido no companion de brainstorming (efêmero, não versionado); **a fonte de
  verdade autoritativa deste passe são os tokens da §4 e as descrições de §5–6**, não o arquivo
  do mockup.
- **PDF fora de escopo:** as cores do novo tema **não** propagam automaticamente para os PDFs
  (`@react-pdf` tem estilos próprios). Alinhar depois, se o cliente quiser.

## 11. Entregável

UI do admin (login + ~8 telas) com identidade visual coerente, tema centralizado e componentes
reutilizáveis, sem regressão funcional. Conclui o item "passe de design" e destrava a **v1
visualmente completa** (junto com o refino do PDF, que segue em track próprio).
