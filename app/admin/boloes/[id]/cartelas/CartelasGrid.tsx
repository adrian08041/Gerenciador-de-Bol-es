'use client';

import * as React from 'react';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import Search from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { StatusPagamento } from '@/components/StatusChip';
import { excluirCartela } from '@/lib/cartelas/actions';
import BolinhasDezenas from '@/components/BolinhasDezenas';

interface Row {
  id: string; numero: number; nome: string; ponto: string; dezenas: number[]; acertos: number; emDia: boolean;
}

export default function CartelasGrid({ bolaoId, rows, sorteadas, dezenasPorCartela }: {
  bolaoId: string; rows: Row[]; sorteadas: number[]; dezenasPorCartela: number;
}) {
  const router = useRouter();
  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down('md'));
  const [busca, setBusca] = React.useState('');
  const [alvo, setAlvo] = React.useState<Row | null>(null);
  const [pending, startTransition] = useTransition();
  const sorteadasSet = React.useMemo(() => new Set(sorteadas), [sorteadas]);

  const q = busca.trim().toLowerCase();
  const filtradas = q
    ? rows.filter((r) => r.nome.toLowerCase().includes(q) || String(r.numero).includes(q))
    : rows;

  function corAcertos(a: number): 'secondary' | 'success' | 'primary' | 'default' {
    if (a >= dezenasPorCartela) return 'secondary';
    if (a >= dezenasPorCartela - 1) return 'success';
    if (a >= dezenasPorCartela - 3) return 'primary';
    return 'default';
  }

  const columns: GridColDef<Row>[] = [
    { field: 'numero', headerName: 'Nº', width: 60 },
    { field: 'nome', headerName: 'Participante', flex: 1, minWidth: 150 },
    { field: 'ponto', headerName: 'Ponto de venda', width: 140 },
    {
      field: 'dezenas', headerName: 'Dezenas', width: 250, sortable: false,
      renderCell: (p) => (
        <Box sx={{ display: 'flex', gap: 0.4, alignItems: 'center', height: '100%' }}>
          {p.row.dezenas.map((d) => {
            const hit = sorteadasSet.has(d);
            return (
              <Box
                key={d}
                sx={{
                  width: 19, height: 19, borderRadius: '50%', flexShrink: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.58rem', fontWeight: 700, fontFamily: 'var(--font-roboto-mono), monospace',
                  bgcolor: hit ? 'primary.main' : 'action.selected',
                  color: hit ? '#fff' : 'text.secondary',
                }}
              >
                {d}
              </Box>
            );
          })}
        </Box>
      ),
    },
    {
      field: 'acertos', headerName: 'Acertos', width: 100,
      renderCell: (p) => <Chip label={`${p.row.acertos}/${dezenasPorCartela}`} size="small" color={corAcertos(p.row.acertos)} />,
    },
    {
      field: 'emDia', headerName: 'Pagamento', width: 130,
      renderCell: (p) => <StatusPagamento emDia={p.row.emDia} />,
    },
    {
      field: 'acoes', headerName: '', width: 90, sortable: false, filterable: false,
      renderCell: (p) => (
        <>
          <IconButton
            size="small"
            aria-label="Editar"
            onClick={() => router.push(`/admin/boloes/${bolaoId}/cartelas/${p.row.id}`)}
          >
            <EditIcon fontSize="small" />
          </IconButton>
          <IconButton size="small" aria-label="Excluir" onClick={() => setAlvo(p.row)}>
            <DeleteIcon fontSize="small" />
          </IconButton>
        </>
      ),
    },
  ];

  function confirmar() {
    if (!alvo) return;
    startTransition(async () => {
      await excluirCartela(alvo.id, bolaoId);
      setAlvo(null);
      router.refresh();
    });
  }

  return (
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
        <Dialog open={!!alvo} onClose={() => setAlvo(null)}>
          <DialogTitle>Excluir a cartela {alvo?.numero} ({alvo?.nome})?</DialogTitle>
          <DialogActions>
            <Button onClick={() => setAlvo(null)}>Cancelar</Button>
            <Button color="error" onClick={confirmar} disabled={pending}>Excluir</Button>
          </DialogActions>
        </Dialog>
      </CardContent>
    </Card>
  );
}
