'use client';

import * as React from 'react';
import { useActionState } from 'react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import IconButton from '@mui/material/IconButton';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DeleteIcon from '@mui/icons-material/Delete';
import {
  criarPontoDeVenda,
  atualizarPontoDeVenda,
  excluirPontoDeVenda,
} from '@/lib/pontos-de-venda/actions';
import type { PontoDeVendaFormState } from '@/lib/pontos-de-venda/schema';

interface PDV { id: string; nome: string; }

export default function PontosDeVendaAdmin({ pontos }: { pontos: PDV[] }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<PontoDeVendaFormState, FormData>(
    criarPontoDeVenda,
    {},
  );
  const [salvando, startTransition] = useTransition();
  const [alvo, setAlvo] = React.useState<PDV | null>(null);
  const formRef = React.useRef<HTMLFormElement>(null);

  React.useEffect(() => {
    if (!pending && !state.erro) formRef.current?.reset();
  }, [pending, state.erro]);

  function renomear(id: string, atual: string) {
    const nome = window.prompt('Novo nome do ponto de venda:', atual);
    if (nome == null) return;
    const fd = new FormData();
    fd.set('nome', nome);
    startTransition(async () => {
      await atualizarPontoDeVenda(id, fd);
      router.refresh();
    });
  }

  function confirmarExclusao() {
    if (!alvo) return;
    startTransition(async () => {
      await excluirPontoDeVenda(alvo.id);
      setAlvo(null);
      router.refresh();
    });
  }

  return (
    <Stack spacing={3} sx={{ maxWidth: 560 }}>
      <Typography variant="h4" component="h1">Pontos de venda</Typography>

      <form action={formAction} ref={formRef}>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
          <TextField name="nome" label="Novo ponto de venda" required fullWidth
            error={!!state.erro} helperText={state.erro} />
          <Button type="submit" variant="contained" disabled={pending}>Adicionar</Button>
        </Stack>
      </form>

      {pontos.length === 0 ? (
        <Typography color="text.secondary">Nenhum ponto de venda ainda.</Typography>
      ) : (
        <List>
          {pontos.map((p) => (
            <ListItem
              key={p.id}
              secondaryAction={
                <>
                  <Button size="small" onClick={() => renomear(p.id, p.nome)} disabled={salvando}>
                    Renomear
                  </Button>
                  <IconButton edge="end" aria-label="Excluir" onClick={() => setAlvo(p)} disabled={salvando}>
                    <DeleteIcon />
                  </IconButton>
                </>
              }
            >
              <ListItemText primary={p.nome} />
            </ListItem>
          ))}
        </List>
      )}

      <Dialog open={!!alvo} onClose={() => setAlvo(null)}>
        <DialogTitle>Excluir o ponto de venda {alvo?.nome}?</DialogTitle>
        <DialogActions>
          <Button onClick={() => setAlvo(null)}>Cancelar</Button>
          <Button color="error" onClick={confirmarExclusao} disabled={salvando}>Excluir</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
