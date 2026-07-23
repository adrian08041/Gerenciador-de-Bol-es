'use client';

import * as React from 'react';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import IconButton from '@mui/material/IconButton';
import Box from '@mui/material/Box';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import DeleteIcon from '@mui/icons-material/Delete';
import { criarPagamento, excluirPagamento } from '@/lib/pagamentos/actions';
import MoneyText from '@/components/MoneyText';

interface Pagamento { id: string; valor: number; data: string; obs: string | null; }
interface Cartela { id: string; numero: number; nome: string; pagamentos: Pagamento[]; }

function hojeISO() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export default function PagamentosDialog({
  bolaoId,
  cartela,
  onClose,
}: {
  bolaoId: string;
  cartela: Cartela | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const [valor, setValor] = React.useState('');
  const [data, setData] = React.useState(hojeISO());
  const [obs, setObs] = React.useState('');
  const [erro, setErro] = React.useState<string | null>(null);
  const [confirmandoId, setConfirmandoId] = React.useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function adicionar() {
    if (!cartela) return;
    setErro(null);
    startTransition(async () => {
      const r = await criarPagamento({
        cartelaId: cartela.id,
        bolaoId,
        valor: Number(valor),
        data,
        obs: obs || undefined,
      });
      if (!r.ok) {
        setErro(r.mensagem ?? Object.values(r.erros ?? {})[0] ?? 'Erro ao salvar.');
        return;
      }
      setValor('');
      setObs('');
      router.refresh();
    });
  }

  function remover(id: string) {
    startTransition(async () => {
      await excluirPagamento(id, bolaoId);
      setConfirmandoId(null);
      router.refresh();
    });
  }

  const valido = Number(valor) > 0 && data.length > 0;

  return (
    <Dialog open={!!cartela} onClose={onClose} fullWidth maxWidth="sm" fullScreen={fullScreen}>
      <DialogTitle>
        Pagamentos — cartela {cartela?.numero} ({cartela?.nome})
      </DialogTitle>
      <DialogContent dividers>
        {cartela && cartela.pagamentos.length > 0 ? (
          <List dense>
            {cartela.pagamentos.map((p) => (
              <ListItem
                key={p.id}
                secondaryAction={
                  confirmandoId === p.id ? (
                    <>
                      <Button size="small" color="error" onClick={() => remover(p.id)} disabled={pending}>
                        Excluir
                      </Button>
                      <Button size="small" onClick={() => setConfirmandoId(null)} disabled={pending}>
                        Cancelar
                      </Button>
                    </>
                  ) : (
                    <IconButton edge="end" aria-label="Excluir" onClick={() => setConfirmandoId(p.id)} disabled={pending}>
                      <DeleteIcon />
                    </IconButton>
                  )
                }
              >
                <ListItemText
                  primary={
                    <Box component="span" sx={{ display: 'inline-flex', gap: 1, alignItems: 'baseline' }}>
                      <MoneyText valor={p.valor} sx={{ fontWeight: 700 }} />
                      <Typography component="span" variant="body2" color="text.secondary">{p.data}</Typography>
                    </Box>
                  }
                  secondary={p.obs ?? undefined}
                />
              </ListItem>
            ))}
          </List>
        ) : (
          <Typography color="text.secondary" sx={{ mb: 2 }}>Nenhum pagamento ainda.</Typography>
        )}

        <Typography variant="subtitle2" sx={{ mt: 3, mb: 0.5 }}>Registrar pagamento</Typography>
        {erro && <Alert severity="error" sx={{ mt: 1 }}>{erro}</Alert>}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 2 }}>
          <TextField label="Valor (R$)" type="number" value={valor} onChange={(e) => setValor(e.target.value)} slotProps={{ htmlInput: { step: '0.01' } }} fullWidth />
          <TextField label="Data" type="date" value={data} onChange={(e) => setData(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} fullWidth />
        </Stack>
        <TextField label="Observação" value={obs} onChange={(e) => setObs(e.target.value)} fullWidth sx={{ mt: 2 }} />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Fechar</Button>
        <Button variant="contained" onClick={adicionar} disabled={!valido || pending}>
          Adicionar pagamento
        </Button>
      </DialogActions>
    </Dialog>
  );
}
