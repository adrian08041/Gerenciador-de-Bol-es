'use client';

import * as React from 'react';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import Search from '@mui/icons-material/Search';
import PagamentosDialog from './PagamentosDialog';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import MoneyText from '@/components/MoneyText';
import { StatusPagamento } from '@/components/StatusChip';
import AttachMoney from '@mui/icons-material/AttachMoney';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Cancel from '@mui/icons-material/Cancel';

interface Pagamento { id: string; valor: number; data: string; obs: string | null; }
export interface CartelaPagamento {
  id: string; numero: number; nome: string; ponto: string | null;
  totalPago: number; emDia: boolean; pagamentos: Pagamento[];
}

const SEM_PDV = 'Sem ponto de venda';

export default function PagamentosPainel({
  bolaoId,
  cartelas,
}: {
  bolaoId: string;
  cartelas: CartelaPagamento[];
}) {
  const [status, setStatus] = React.useState<'todos' | 'emDia' | 'devendo'>('todos');
  const [ponto, setPonto] = React.useState('todos');
  const [busca, setBusca] = React.useState('');
  const [abertaId, setAbertaId] = React.useState<string | null>(null);

  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down('md'));

  const total = cartelas.reduce((s, c) => s + c.totalPago, 0);
  const pagos = cartelas.filter((c) => c.emDia).length;
  const devendo = cartelas.length - pagos;
  const pontos = Array.from(new Set(cartelas.map((c) => c.ponto ?? SEM_PDV))).sort();

  const q = busca.trim().toLowerCase();
  const filtradas = cartelas.filter((c) => {
    if (status === 'emDia' && !c.emDia) return false;
    if (status === 'devendo' && c.emDia) return false;
    if (ponto !== 'todos' && (c.ponto ?? SEM_PDV) !== ponto) return false;
    if (q && !c.nome.toLowerCase().includes(q) && !String(c.numero).includes(q)) return false;
    return true;
  });

  const aberta = cartelas.find((c) => c.id === abertaId) ?? null;

  const columns: GridColDef<CartelaPagamento>[] = [
    { field: 'numero', headerName: 'Cartela', width: 90 },
    { field: 'nome', headerName: 'Participante', flex: 1, minWidth: 150 },
    { field: 'ponto', headerName: 'Ponto de venda', width: 160, renderCell: (p) => p.row.ponto ?? '—' },
    {
      field: 'totalPago', headerName: 'Pago', width: 130, align: 'right', headerAlign: 'right',
      renderCell: (p) => <MoneyText valor={p.row.totalPago} />,
    },
    {
      field: 'emDia', headerName: 'Status', width: 130,
      renderCell: (p) => <StatusPagamento emDia={p.row.emDia} />,
    },
    {
      field: 'acoes', headerName: '', width: 130, sortable: false, filterable: false,
      renderCell: (p) => <Button size="small" onClick={() => setAbertaId(p.row.id)}>Pagamentos</Button>,
    },
  ];

  return (
    <Stack spacing={3}>
      <PageHeader titulo="Pagamentos" meta={`${cartelas.length} cartela(s)`} />

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } }}>
        <StatCard
          icon={<AttachMoney />}
          label="Total Arrecadado"
          valor={<MoneyText valor={total} />}
          sub={`${cartelas.length} cartela(s)`}
          color="#1B7A3E"
        />
        <StatCard icon={<CheckCircle />} label="Pagos" valor={pagos} sub="cartelas em dia" color="#22C55E" />
        <StatCard icon={<Cancel />} label="Devendo" valor={devendo} sub="cartelas devendo" color="#EF4444" />
      </Box>

      <Card>
        <CardContent>
          <TextField
            placeholder="Buscar cartela ou participante…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            size="small"
            fullWidth
            sx={{ mb: 2 }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Search fontSize="small" />
                  </InputAdornment>
                ),
              },
            }}
          />

          <Box sx={{ display: 'flex', gap: 2, mb: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <Tabs
              value={status}
              onChange={(_e, v) => setStatus(v as 'todos' | 'emDia' | 'devendo')}
              sx={{ minHeight: 40, '& .MuiTab-root': { minHeight: 40 } }}
            >
              <Tab label="Todos" value="todos" />
              <Tab label="Em dia" value="emDia" />
              <Tab label="Devendo" value="devendo" />
            </Tabs>
            <Box sx={{ flex: 1 }} />
            <TextField
              select
              size="small"
              label="Ponto de venda"
              value={ponto}
              onChange={(e) => setPonto(e.target.value)}
              sx={{ minWidth: { sm: 200 }, width: { xs: '100%', sm: 'auto' } }}
            >
              <MenuItem value="todos">Todos os pontos</MenuItem>
              {pontos.map((p) => (
                <MenuItem key={p} value={p}>{p}</MenuItem>
              ))}
            </TextField>
          </Box>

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
        </CardContent>
      </Card>

      <PagamentosDialog bolaoId={bolaoId} cartela={aberta} onClose={() => setAbertaId(null)} />
    </Stack>
  );
}
