'use client';

import { useActionState, useState, type ReactNode } from 'react';
import { FAIXAS_OBRIGATORIAS, FAIXA_SEGUNDA_RODADA_PADRAO } from '@/lib/boloes/faixas-padrao';
import type { BolaoFormState } from '@/lib/boloes/schema';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import PageHeader from '@/components/PageHeader';
import { StatusBolao } from '@/components/StatusChip';

export interface ValoresBolao {
  nome: string;
  universoMin: number;
  universoMax: number;
  dezenasPorCartela: number;
  dezenasPorConcurso: number;
  regulamentoTexto: string;
  faixas: { tipo: string; descricao: string; valor: number }[];
}

const PADRAO: ValoresBolao = {
  nome: '',
  universoMin: 1,
  universoMax: 60,
  dezenasPorCartela: 10,
  dezenasPorConcurso: 6,
  regulamentoTexto: '',
  faixas: FAIXAS_OBRIGATORIAS,
};

export default function BolaoForm({
  action,
  valores = PADRAO,
  submitLabel,
  status,
  headerMeta,
}: {
  action: (prev: BolaoFormState, fd: FormData) => Promise<BolaoFormState>;
  valores?: ValoresBolao;
  submitLabel: string;
  status?: string;
  headerMeta?: ReactNode;
}) {
  const [state, formAction, pending] = useActionState<BolaoFormState, FormData>(action, {});
  const erro = (campo: string) => state.erros?.[campo];

  // A 2ª rodada é opcional: vem marcada se o bolão já tem essa faixa salva.
  const faixa2aSalva = valores.faixas.find((f) => f.tipo === 'SEGUNDA_RODADA');
  const [incluir2a, setIncluir2a] = useState(faixa2aSalva != null);
  const faixa2a = faixa2aSalva ?? FAIXA_SEGUNDA_RODADA_PADRAO;
  const obrigatorias = valores.faixas.filter((f) => f.tipo !== 'SEGUNDA_RODADA');

  return (
    <form action={formAction}>
      <Stack spacing={3} sx={{ maxWidth: 640 }}>
        {valores.nome ? (
          <PageHeader
            titulo={valores.nome}
            chip={status ? <StatusBolao status={status} /> : undefined}
            meta={headerMeta}
          />
        ) : null}

        {state.mensagem && <Alert severity="error">{state.mensagem}</Alert>}

        <Card>
          <CardContent>
            <Stack spacing={2.5}>
              <Typography variant="subtitle1">Dados do bolão</Typography>
              <TextField
                name="nome"
                label="Nome do bolão"
                defaultValue={valores.nome}
                required
                fullWidth
                error={!!erro('nome')}
                helperText={erro('nome')}
              />

              <Typography variant="subtitle2" color="text.secondary">
                Configuração dos números
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField name="universoMin" label="Dezena mínima" type="number" defaultValue={valores.universoMin} fullWidth error={!!erro('universoMin')} helperText={erro('universoMin')} />
                <TextField name="universoMax" label="Dezena máxima" type="number" defaultValue={valores.universoMax} fullWidth error={!!erro('universoMax')} helperText={erro('universoMax')} />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField name="dezenasPorCartela" label="Dezenas por cartela" type="number" defaultValue={valores.dezenasPorCartela} fullWidth error={!!erro('dezenasPorCartela')} helperText={erro('dezenasPorCartela')} />
                <TextField name="dezenasPorConcurso" label="Dezenas por concurso" type="number" defaultValue={valores.dezenasPorConcurso} fullWidth error={!!erro('dezenasPorConcurso')} helperText={erro('dezenasPorConcurso')} />
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack spacing={2.5}>
              <Typography variant="subtitle1">Faixas de prêmio</Typography>
              {obrigatorias.map((f) => (
                <Stack key={f.tipo} direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField
                    name={`descricao_${f.tipo}`}
                    label="Descrição"
                    defaultValue={f.descricao}
                    fullWidth
                    error={!!erro(`descricao_${f.tipo}`)}
                    helperText={erro(`descricao_${f.tipo}`)}
                  />
                  <TextField
                    name={`valor_${f.tipo}`}
                    label="Valor (R$)"
                    type="number"
                    slotProps={{ htmlInput: { step: '0.01' } }}
                    defaultValue={f.valor}
                    fullWidth
                    error={!!erro(`valor_${f.tipo}`)}
                    helperText={erro(`valor_${f.tipo}`)}
                  />
                </Stack>
              ))}

              <FormControlLabel
                control={
                  <Checkbox
                    name="incluir2aRodada"
                    checked={incluir2a}
                    onChange={(e) => setIncluir2a(e.target.checked)}
                  />
                }
                label="Incluir prêmio de 2ª rodada"
              />
              {incluir2a && (
                <Stack key="SEGUNDA_RODADA" direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField
                    name="descricao_SEGUNDA_RODADA"
                    label="Descrição"
                    defaultValue={faixa2a.descricao}
                    fullWidth
                    error={!!erro('descricao_SEGUNDA_RODADA')}
                    helperText={erro('descricao_SEGUNDA_RODADA')}
                  />
                  <TextField
                    name="valor_SEGUNDA_RODADA"
                    label="Valor (R$)"
                    type="number"
                    slotProps={{ htmlInput: { step: '0.01' } }}
                    defaultValue={faixa2a.valor}
                    fullWidth
                    error={!!erro('valor_SEGUNDA_RODADA')}
                    helperText={erro('valor_SEGUNDA_RODADA')}
                  />
                </Stack>
              )}
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack spacing={2.5}>
              <Typography variant="subtitle1">Regulamento</Typography>
              <TextField
                name="regulamentoTexto"
                label="Regulamento"
                defaultValue={valores.regulamentoTexto}
                multiline
                minRows={4}
                fullWidth
              />
            </Stack>
          </CardContent>
        </Card>

        <Button type="submit" variant="contained" disabled={pending} sx={{ alignSelf: 'flex-start' }}>
          {pending ? 'Salvando…' : submitLabel}
        </Button>
      </Stack>
    </form>
  );
}
