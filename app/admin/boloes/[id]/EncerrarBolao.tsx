'use client';

import * as React from 'react';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import { encerrarBolao } from '@/lib/boloes/actions';

export default function EncerrarBolao({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [aberto, setAberto] = React.useState(false);
  const [pending, startTransition] = useTransition();

  function confirmar() {
    startTransition(async () => {
      await encerrarBolao(id);
      setAberto(false);
      router.refresh();
    });
  }

  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
      {status !== 'ENCERRADO' && (
        <Button variant="outlined" color="warning" size="small" onClick={() => setAberto(true)}>
          Encerrar bolão
        </Button>
      )}
      <Dialog open={aberto} onClose={() => setAberto(false)}>
        <DialogTitle>Encerrar este bolão? Ele ficará marcado como ENCERRADO.</DialogTitle>
        <DialogActions>
          <Button onClick={() => setAberto(false)}>Cancelar</Button>
          <Button color="warning" onClick={confirmar} disabled={pending}>Encerrar</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
