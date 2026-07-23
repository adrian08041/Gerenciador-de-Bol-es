'use client';

import * as React from 'react';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import CamposCartela from '../CamposCartela';
import { useCartelaForm, mensagemErro, type ValoresCartela } from '../useCartelaForm';
import type { ConfigCartela } from '@/lib/cartelas/schema';
import { atualizarCartela } from '@/lib/cartelas/actions';

interface PDV { id: string; nome: string; }

export default function EditarCartela({
  bolaoId,
  cartelaId,
  numero,
  config,
  pontos,
  valores,
}: {
  bolaoId: string;
  cartelaId: string;
  numero: number;
  config: ConfigCartela;
  pontos: PDV[];
  valores: ValoresCartela;
}) {
  const router = useRouter();
  const form = useCartelaForm(config, valores);
  const [erro, setErro] = React.useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function salvar() {
    setErro(null);
    startTransition(async () => {
      const r = await atualizarCartela(cartelaId, { bolaoId, ...form.input });
      if (!r.ok) {
        setErro(mensagemErro(r));
        return;
      }
      router.push(`/admin/boloes/${bolaoId}/cartelas`);
      router.refresh();
    });
  }

  return (
    <Stack spacing={2} sx={{ maxWidth: 560 }}>
      <Typography variant="subtitle1">Editar cartela nº {numero}</Typography>
      {erro && <Alert severity="error">{erro}</Alert>}

      <CamposCartela
        config={config}
        pontos={pontos}
        nome={form.nome}
        setNome={form.setNome}
        pontoDeVendaId={form.pontoDeVendaId}
        setPontoDeVendaId={form.setPontoDeVendaId}
        dezenas={form.dezenas}
        setDezenas={form.setDezenas}
      />

      <Stack direction="row" spacing={2}>
        <Button variant="contained" disabled={!form.valido || pending} onClick={salvar}>
          Salvar alterações
        </Button>
        <Button variant="text" onClick={() => router.push(`/admin/boloes/${bolaoId}/cartelas`)}>
          Cancelar
        </Button>
      </Stack>
    </Stack>
  );
}
