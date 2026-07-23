'use client';

import * as React from 'react';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import GradeDezenas from '../GradeDezenas';
import { concursoInputSchema, type ConfigConcurso } from '@/lib/concursos/schema';
import { criarConcurso, atualizarConcurso } from '@/lib/concursos/actions';

export interface ValoresConcurso {
  numero: string;
  data: string; // 'YYYY-MM-DD'
  dezenas: number[];
}

const VAZIO: ValoresConcurso = { numero: '', data: '', dezenas: [] };

export default function ConcursoForm({
  bolaoId,
  config,
  concursoId,
  valores = VAZIO,
}: {
  bolaoId: string;
  config: ConfigConcurso;
  concursoId?: string;
  valores?: ValoresConcurso;
}) {
  const router = useRouter();
  const [numero, setNumero] = React.useState(valores.numero);
  const [data, setData] = React.useState(valores.data);
  const [dezenas, setDezenas] = React.useState<number[]>(valores.dezenas);
  const [erro, setErro] = React.useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const editando = concursoId != null;
  const valido = concursoInputSchema(config).safeParse({ numero: Number(numero), data, dezenas }).success;

  function salvar() {
    setErro(null);
    startTransition(async () => {
      const payload = { bolaoId, numero: Number(numero), data, dezenas };
      const r = editando
        ? await atualizarConcurso(concursoId!, payload)
        : await criarConcurso(payload);
      if (!r.ok) {
        setErro(r.mensagem ?? Object.values(r.erros ?? {})[0] ?? 'Erro ao salvar.');
        return;
      }
      if (editando) {
        router.push(`/admin/boloes/${bolaoId}/concursos`);
      } else {
        setNumero('');
        setData('');
        setDezenas([]);
      }
      router.refresh();
    });
  }

  return (
    <Card sx={{ maxWidth: 560 }}>
      <CardContent>
        <Stack spacing={2.5}>
          <Typography variant="h6">{editando ? `Editar concurso nº ${valores.numero}` : 'Lançar concurso'}</Typography>
          {erro && <Alert severity="error">{erro}</Alert>}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField label="Número" type="number" value={numero} onChange={(e) => setNumero(e.target.value)} fullWidth />
            <TextField
              label="Data"
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              fullWidth
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Stack>
          <GradeDezenas
            universoMin={config.universoMin}
            universoMax={config.universoMax}
            quantidade={config.dezenasPorConcurso}
            value={dezenas}
            onChange={setDezenas}
          />
          <Stack direction="row" spacing={2}>
            <Button variant="contained" disabled={!valido || pending} onClick={salvar}>
              {editando ? 'Salvar alterações' : 'Lançar concurso'}
            </Button>
            {editando && (
              <Button variant="text" onClick={() => router.push(`/admin/boloes/${bolaoId}/concursos`)}>
                Cancelar
              </Button>
            )}
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}
