'use client';

import * as React from 'react';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';
import Add from '@mui/icons-material/Add';
import HowToReg from '@mui/icons-material/HowToReg';
import CamposCartela from './CamposCartela';
import { useCartelaForm, mensagemErro } from './useCartelaForm';
import type { ConfigCartela } from '@/lib/cartelas/schema';
import { criarCartela } from '@/lib/cartelas/actions';

interface PDV { id: string; nome: string; }

/** Painel de cadastro rápido ao lado da lista: salva e prepara a próxima cartela (Enter salva). */
export default function CadastroRapido({
  bolaoId,
  numeroInicial,
  config,
  pontos,
}: {
  bolaoId: string;
  numeroInicial: number;
  config: ConfigCartela;
  pontos: PDV[];
}) {
  const router = useRouter();
  const form = useCartelaForm(config);
  const [numero, setNumero] = React.useState(numeroInicial);
  const [erro, setErro] = React.useState<string | null>(null);
  const [total, setTotal] = React.useState(0);
  const [pending, startTransition] = useTransition();
  const nomeRef = React.useRef<HTMLInputElement>(null);

  function salvar() {
    setErro(null);
    startTransition(async () => {
      const r = await criarCartela({ bolaoId, ...form.input });
      if (!r.ok) {
        setErro(mensagemErro(r));
        return;
      }
      setTotal((t) => t + 1);
      form.limpar();
      setNumero((r.numero ?? numero) + 1);
      router.refresh(); // atualiza a lista ao lado
      nomeRef.current?.focus();
    });
  }

  return (
    <Card>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <HowToReg color="primary" />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>Cadastro Rápido</Typography>
        </Box>

        <Box
          onKeyDown={(e) => {
            if (e.key === 'Enter' && form.valido && !pending) {
              e.preventDefault();
              salvar();
            }
          }}
        >
          {erro && <Alert severity="error" sx={{ mb: 2 }}>{erro}</Alert>}

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
            <Typography variant="subtitle2">Cartela nº {numero}</Typography>
            {total > 0 && <Chip size="small" label={`${total} nesta sessão`} />}
          </Box>

          <CamposCartela
            config={config}
            pontos={pontos}
            nome={form.nome}
            setNome={form.setNome}
            pontoDeVendaId={form.pontoDeVendaId}
            setPontoDeVendaId={form.setPontoDeVendaId}
            dezenas={form.dezenas}
            setDezenas={form.setDezenas}
            nomeRef={nomeRef}
            autoFocus
          />

          <Button
            variant="contained"
            fullWidth
            startIcon={<Add />}
            disabled={!form.valido || pending}
            onClick={salvar}
            sx={{ mt: 2 }}
          >
            Salvar e próxima cartela
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
}
