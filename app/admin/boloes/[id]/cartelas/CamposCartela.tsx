'use client';

import * as React from 'react';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import GradeDezenas from '../GradeDezenas';
import type { ConfigCartela } from '@/lib/cartelas/schema';

interface PDV { id: string; nome: string; }

/** Campos compartilhados dos formulários de cartela: nome, ponto de venda e a grade. */
export default function CamposCartela({
  config,
  pontos,
  nome,
  setNome,
  pontoDeVendaId,
  setPontoDeVendaId,
  dezenas,
  setDezenas,
  nomeRef,
  autoFocus,
}: {
  config: ConfigCartela;
  pontos: PDV[];
  nome: string;
  setNome: (v: string) => void;
  pontoDeVendaId: string;
  setPontoDeVendaId: (v: string) => void;
  dezenas: number[];
  setDezenas: (v: number[]) => void;
  nomeRef?: React.Ref<HTMLInputElement>;
  autoFocus?: boolean;
}) {
  return (
    <Stack spacing={2}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <TextField
          inputRef={nomeRef}
          label="Nome"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          autoFocus={autoFocus}
          fullWidth
          sx={{ flex: 1 }}
        />
        <TextField
          select
          label="Ponto de venda"
          value={pontoDeVendaId}
          onChange={(e) => setPontoDeVendaId(e.target.value)}
          fullWidth
          sx={{ flex: 1 }}
        >
          <MenuItem value="">(nenhum)</MenuItem>
          {pontos.map((p) => (
            <MenuItem key={p.id} value={p.id}>{p.nome}</MenuItem>
          ))}
        </TextField>
      </Stack>
      <GradeDezenas
        universoMin={config.universoMin}
        universoMax={config.universoMax}
        quantidade={config.dezenasPorCartela}
        value={dezenas}
        onChange={setDezenas}
      />
    </Stack>
  );
}
