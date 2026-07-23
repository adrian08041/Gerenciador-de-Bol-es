'use client';

import * as React from 'react';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import IconButton from '@mui/material/IconButton';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { excluirConcurso } from '@/lib/concursos/actions';

interface Row { id: string; numero: number; data: string; dezenas: string; }

export default function ConcursosList({ bolaoId, concursos }: { bolaoId: string; concursos: Row[] }) {
  const router = useRouter();
  const [alvo, setAlvo] = React.useState<Row | null>(null);
  const [pending, startTransition] = useTransition();

  function confirmar() {
    if (!alvo) return;
    startTransition(async () => {
      await excluirConcurso(alvo.id, bolaoId);
      setAlvo(null);
      router.refresh();
    });
  }

  if (concursos.length === 0) {
    return (
      <Card>
        <CardContent>
          <Typography color="text.secondary">Nenhum concurso lançado ainda.</Typography>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardContent sx={{ pb: 1 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Typography variant="h6">Concursos lançados</Typography>
            <Chip size="small" label={concursos.length} />
          </Stack>
        </CardContent>
        <TableContainer>
          <Table size="small" sx={{ '& tbody tr:last-of-type td': { border: 0 } }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Nº</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Data</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Dezenas</TableCell>
                <TableCell align="right" />
              </TableRow>
            </TableHead>
            <TableBody>
              {concursos.map((c) => (
                <TableRow key={c.id} hover>
                  <TableCell sx={{ fontWeight: 600 }}>{c.numero}</TableCell>
                  <TableCell>{c.data}</TableCell>
                  <TableCell sx={{ fontFamily: 'monospace', letterSpacing: '.06em' }}>{c.dezenas}</TableCell>
                  <TableCell align="right">
                    <IconButton size="small" aria-label="Editar" onClick={() => router.push(`/admin/boloes/${bolaoId}/concursos/${c.id}`)}>
                      <EditIcon fontSize="small" />
                    </IconButton>
                    <IconButton size="small" aria-label="Excluir" onClick={() => setAlvo(c)}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
      <Dialog open={!!alvo} onClose={() => setAlvo(null)}>
        <DialogTitle>Excluir o concurso nº {alvo?.numero}? Os acertos serão recalculados.</DialogTitle>
        <DialogActions>
          <Button onClick={() => setAlvo(null)}>Cancelar</Button>
          <Button color="error" onClick={confirmar} disabled={pending}>Excluir</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
