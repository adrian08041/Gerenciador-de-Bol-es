# Responsividade Mobile das Páginas do Bolão — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tornar as 5 abas internas do bolão usáveis no celular (cards abaixo de `md`, cadastro em campo primeiro), sem mudar nada no desktop.

**Architecture:** Troca condicional de visão via `useMediaQuery(theme.breakpoints.down('md'))` nos dois componentes de lista (`CartelasGrid`, `PagamentosPainel`): abaixo de `md` renderiza cards empilhados (reusando `BolinhasDezenas`/`StatusPagamento`/`MoneyText`); de `md` para cima, o DataGrid atual intocado. Busca/filtros/dialogs ficam fora da condicional e servem às duas visões. Nenhuma mudança em `lib/*`.

**Tech Stack:** Next 16 (App Router), MUI v7 (`useMediaQuery`, breakpoints), @mui/x-data-grid (só desktop).

**Spec:** `docs/superpowers/specs/2026-07-22-responsividade-mobile-bolao-design.md`

**REGRAS DO PROJETO (sobrepõem o template):**
- **NUNCA `git commit`/`git add`** — tudo fica na working tree para revisão do Adrian.
- Sem testes novos: mudança é 100% UI client; o padrão do projeto é testar apenas lib pura (spec §7). A verificação é `tsc` + suíte existente + `build` + smoke em runtime.
- Validação visual final é do Adrian (dev server + DevTools mobile).

---

### Task 1: Título do bolão com fonte responsiva

**Files:**
- Modify: `app/admin/boloes/[id]/layout.tsx` (linha do `Typography h4`)

- [ ] **Step 1: Aplicar fontSize responsivo**

Trocar:

```tsx
<Typography variant="h4" component="h1">{acesso.bolao.nome}</Typography>
```

por:

```tsx
<Typography variant="h4" component="h1" sx={{ fontSize: { xs: '1.4rem', sm: '2.125rem' } }}>
  {acesso.bolao.nome}
</Typography>
```

(Quebra de linha natural para nomes longos — NÃO adicionar `noWrap`.)

- [ ] **Step 2: Verificar**

Run: `npx tsc --noEmit`
Expected: sem erros.

---

### Task 2: Cards mobile na lista de Cartelas

**Files:**
- Modify: `app/admin/boloes/[id]/cartelas/CartelasGrid.tsx`

- [ ] **Step 1: Adicionar imports**

```tsx
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import BolinhasDezenas from '@/components/BolinhasDezenas';
```

- [ ] **Step 2: Detectar mobile no início do componente**

Logo após `const router = useRouter();`:

```tsx
const theme = useTheme();
const mobile = useMediaQuery(theme.breakpoints.down('md'));
```

- [ ] **Step 3: Renderização condicional da lista**

Substituir o bloco `<Box sx={{ height: 560, width: '100%' }}>…<DataGrid …/>…</Box>` por:

```tsx
{mobile ? (
  filtradas.length === 0 ? (
    <Typography color="text.secondary" sx={{ textAlign: 'center', py: 3 }}>
      Nenhuma cartela encontrada.
    </Typography>
  ) : (
    <Stack spacing={1}>
      {filtradas.map((r) => (
        <Card key={r.id} variant="outlined">
          <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.5 }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 700 }}>#{r.numero} {r.nome}</Typography>
                {r.ponto !== '—' && (
                  <Typography variant="caption" color="text.secondary">{r.ponto}</Typography>
                )}
              </Box>
              <IconButton
                size="small"
                aria-label="Editar"
                onClick={() => router.push(`/admin/boloes/${bolaoId}/cartelas/${r.id}`)}
              >
                <EditIcon fontSize="small" />
              </IconButton>
              <IconButton size="small" aria-label="Excluir" onClick={() => setAlvo(r)}>
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Box>
            <Box sx={{ my: 1 }}>
              <BolinhasDezenas dezenas={r.dezenas} sorteadas={sorteadas} tamanho="sm" />
            </Box>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <Chip label={`${r.acertos}/${dezenasPorCartela}`} size="small" color={corAcertos(r.acertos)} />
              <StatusPagamento emDia={r.emDia} />
            </Box>
          </CardContent>
        </Card>
      ))}
    </Stack>
  )
) : (
  <Box sx={{ height: 560, width: '100%' }}>
    <DataGrid
      rows={filtradas}
      columns={columns}
      pageSizeOptions={[10, 25, 50]}
      initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
      disableRowSelectionOnClick
      sx={{ '& .MuiDataGrid-columnHeaders': { bgcolor: 'action.hover' } }}
    />
  </Box>
)}
```

Notas para o implementador:
- A busca (`TextField`) e o `Dialog` de exclusão ficam ONDE ESTÃO (fora da condicional) —
  servem às duas visões; o estado `alvo`/`confirmar()` não muda.
- `corAcertos`, `sorteadas`, `dezenasPorCartela` já existem no componente.
- O array `columns` e o `DataGrid` NÃO mudam.

- [ ] **Step 4: Verificar**

Run: `npx tsc --noEmit`
Expected: sem erros.

---

### Task 3: Cadastro Rápido no topo no mobile (Cartelas)

**Files:**
- Modify: `app/admin/boloes/[id]/cartelas/page.tsx`
- Modify: `app/admin/boloes/[id]/cartelas/CadastroRapido.tsx` (só o `sx` do Card raiz)

- [ ] **Step 1: Mover o sticky do Card para um wrapper Box com order responsivo**

Em `CadastroRapido.tsx`, trocar `<Card sx={{ position: { lg: 'sticky' }, top: 88 }}>` por `<Card>`.

Em `cartelas/page.tsx`, envolver APENAS o `<CadastroRapido …/>` num Box:

```tsx
<Box sx={{ order: { xs: -1, md: 0 }, position: { lg: 'sticky' }, top: 88 }}>
  <CadastroRapido
    bolaoId={id}
    numeroInicial={numero}
    config={{
      universoMin: bolao.universoMin,
      universoMax: bolao.universoMax,
      dezenasPorCartela: bolao.dezenasPorCartela,
    }}
    pontos={pontos.map((p) => ({ id: p.id, nome: p.nome }))}
  />
</Box>
```

Por que assim: `order: -1` sobe o cadastro acima da lista SÓ abaixo de `md` (spec §4.1 —
corte único em `md`); de `md` em diante `order: 0` restaura a ordem do DOM (lista primeiro,
e no `lg+` as duas colunas). O sticky migra para o wrapper porque um Box wrapper sem sticky
mataria o efeito (o Box teria a altura do card e o sticky não deslizaria dentro dele);
como filho direto do grid com `alignItems: 'start'`, o comportamento fica idêntico ao atual.
O `<CartelasGrid …/>` continua SEM wrapper.

- [ ] **Step 2: Verificar**

Run: `npx tsc --noEmit`
Expected: sem erros.

---

### Task 4: Cards mobile na lista de Pagamentos + select largura cheia

**Files:**
- Modify: `app/admin/boloes/[id]/pagamentos/PagamentosPainel.tsx`

- [ ] **Step 1: Adicionar imports**

```tsx
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
```

- [ ] **Step 2: Detectar mobile**

Logo após os `useState`:

```tsx
const theme = useTheme();
const mobile = useMediaQuery(theme.breakpoints.down('md'));
```

- [ ] **Step 3: Select de ponto de venda com largura cheia no xs**

No `TextField select` "Ponto de venda", trocar `sx={{ minWidth: 200 }}` por:

```tsx
sx={{ minWidth: { sm: 200 }, width: { xs: '100%', sm: 'auto' } }}
```

- [ ] **Step 4: Renderização condicional da lista**

Substituir o bloco `<Box sx={{ height: 560, width: '100%' }}>…<DataGrid …/>…</Box>` por:

```tsx
{mobile ? (
  filtradas.length === 0 ? (
    <Typography color="text.secondary" sx={{ textAlign: 'center', py: 3 }}>
      Nenhuma cartela encontrada.
    </Typography>
  ) : (
    <Stack spacing={1}>
      {filtradas.map((c) => (
        <Card key={c.id} variant="outlined">
          <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 700 }}>#{c.numero} {c.nome}</Typography>
                {c.ponto && (
                  <Typography variant="caption" color="text.secondary">{c.ponto}</Typography>
                )}
              </Box>
              <StatusPagamento emDia={c.emDia} />
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 1 }}>
              <MoneyText valor={c.totalPago} sx={{ fontWeight: 700 }} />
              <Button size="small" onClick={() => setAbertaId(c.id)}>Pagamentos</Button>
            </Box>
          </CardContent>
        </Card>
      ))}
    </Stack>
  )
) : (
  <Box sx={{ height: 560, width: '100%' }}>
    <DataGrid
      rows={filtradas}
      columns={columns}
      pageSizeOptions={[10, 25, 50]}
      initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
      disableRowSelectionOnClick
      sx={{ '& .MuiDataGrid-columnHeaders': { bgcolor: 'action.hover' } }}
    />
  </Box>
)}
```

Notas: stats, busca, tabs de status e `PagamentosDialog` ficam onde estão (fora da
condicional). `columns` e `DataGrid` não mudam.

- [ ] **Step 5: Verificar**

Run: `npx tsc --noEmit`
Expected: sem erros.

---

### Task 5: PagamentosDialog em tela cheia no celular

**Files:**
- Modify: `app/admin/boloes/[id]/pagamentos/PagamentosDialog.tsx`

- [ ] **Step 1: Adicionar imports e media query**

```tsx
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
```

No início do componente:

```tsx
const theme = useTheme();
const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
```

- [ ] **Step 2: Aplicar no Dialog**

```tsx
<Dialog open={!!cartela} onClose={onClose} fullWidth maxWidth="sm" fullScreen={fullScreen}>
```

(Conteúdo do dialog inalterado — os campos já empilham no `xs`.)

- [ ] **Step 3: Verificar**

Run: `npx tsc --noEmit`
Expected: sem erros.

---

### Task 6: Verificação final e smoke em runtime

**Files:** nenhum (verificação).

- [ ] **Step 1: Suíte e build**

Run: `npm test` → Expected: todos passam (nenhum teste toca UI).
Run: `npx tsc --noEmit` → Expected: limpo.
Run: `npm run build` → Expected: exit 0, rotas `ƒ /admin/boloes/[id]/*` presentes.

- [ ] **Step 2: Smoke em runtime (Docker + dev server no ar)**

Gerar cookie: script temporário na raiz com `criarToken` + `prisma.organizador.findFirst()`
(rodar com `set -a && . ./.env && set +a && npx tsx <script>` no Git Bash; cookie chama-se
`sessao`; APAGAR o script depois). Id do bolão de exemplo: slug `teste`.

Com o cookie, cada aba deve responder 200:
`/admin/boloes/<id>`, `<id>/cartelas`, `<id>/concursos`, `<id>/pagamentos`, `<id>/fechamento`.

(O smoke por curl NÃO valida layout — só que nada quebrou em runtime. `useMediaQuery` no
SSR renderiza a visão desktop; o HTML do curl conterá o DataGrid — é o esperado.)

- [ ] **Step 3: Handoff visual**

Avisar o Adrian para validar no dev server com DevTools mobile (~360-430px) ou celular:
- Cartelas: Cadastro Rápido no topo, cards legíveis, busca funciona nas duas visões.
- Pagamentos: cards + dialog em tela cheia.
- Sem scroll horizontal de página em nenhuma das 5 abas.
- Desktop (≥900px): visualmente idêntico ao atual.
