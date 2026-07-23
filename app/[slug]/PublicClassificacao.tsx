'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import { alpha } from '@mui/material/styles';
import Search from '@mui/icons-material/Search';
import Star from '@mui/icons-material/Star';
import Casino from '@mui/icons-material/Casino';
import PrizeHero from '@/components/PrizeHero';
import BolinhasDezenas from '@/components/BolinhasDezenas';
import FaixaCard from '@/components/FaixaCard';
import { formatBRL } from '@/lib/format';
import { SEMANTIC } from '@/lib/theme';
import type { DadosPublicos } from '@/lib/publico/types';

function StatMini({ valor, label, cor, bg }: { valor: number; label: string; cor: string; bg?: string }) {
  return (
    <Card sx={{ textAlign: 'center', bgcolor: bg }}>
      <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
        <Typography variant="h4" sx={{ fontWeight: 800, color: cor }}>{valor}</Typography>
        <Typography variant="caption" color="text.secondary">{label}</Typography>
      </CardContent>
    </Card>
  );
}

export default function PublicClassificacao({ dados }: { dados: DadosPublicos }) {
  const [busca, setBusca] = React.useState('');
  const { bolao, ultimoConcurso, stats, classificacao, apuracao } = dados;
  const sorteadas = bolao.dezenasSorteadas;
  const buscaNorm = busca.trim().toLowerCase();

  const filtrado = classificacao.filter(
    (c) => !buscaNorm || c.nome.toLowerCase().includes(buscaNorm) || c.numero.toString() === buscaNorm,
  );
  const buscaMatch = buscaNorm
    ? classificacao.find((c) => c.numero.toString() === buscaNorm || c.nome.toLowerCase().includes(buscaNorm))
    : undefined;
  const buscaId = buscaMatch?.numero ?? null;

  // Banner ENCERRADO
  const premioTotal = apuracao ? apuracao.faixas.reduce((s, f) => s + f.valorTotal, 0) : 0;
  const topFaixaIdx = apuracao ? apuracao.faixas.findIndex((f) => f.ganhadores.length > 0) : -1;
  const topFaixa = apuracao && topFaixaIdx >= 0 ? apuracao.faixas[topFaixaIdx] : undefined;
  const nVencedores = topFaixa?.ganhadores.length ?? 0;
  const acertosTop = topFaixa?.ganhadores[0]?.acertos;

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto' }}>
      {/* Estado ENCERRADO: banner de prêmios */}
      {apuracao && (
        <Stack spacing={2} sx={{ mb: 3 }}>
          {!apuracao.algumEmDia && (
            <Alert severity="warning">Nenhuma cartela em dia — prêmios não distribuídos.</Alert>
          )}
          <PrizeHero
            titulo="Resultado Final!"
            subtitulo={
              nVencedores > 0
                ? `${nVencedores} vencedor${nVencedores > 1 ? 'es' : ''} com ${acertosTop} acertos`
                : 'Nenhum vencedor ainda'
            }
            rodape={`Prêmio total: ${formatBRL(premioTotal)}`}
          />
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' } }}>
            {apuracao.faixas.map((f, i) => (
              <FaixaCard key={i} f={f} indice={i} dezenasPorCartela={bolao.dezenasPorCartela} />
            ))}
          </Box>
        </Stack>
      )}

      {/* Header verde */}
      <Card sx={{ mb: 3, background: SEMANTIC.brand.gradient, color: '#fff' }}>
        <CardContent sx={{ textAlign: 'center', py: 3 }}>
          <Casino sx={{ fontSize: 44, mb: 1, opacity: 0.9 }} />
          <Typography variant="h5" sx={{ fontWeight: 800 }}>{bolao.nome}</Typography>
          <Typography variant="body2" sx={{ opacity: 0.85, mt: 0.5 }}>
            {ultimoConcurso
              ? `Último concurso: ${ultimoConcurso.numero} · ${new Date(ultimoConcurso.data).toLocaleDateString('pt-BR', { timeZone: 'UTC' })} · ${sorteadas.length} dezenas acumuladas`
              : 'Nenhum concurso lançado ainda'}
          </Typography>
          {sorteadas.length > 0 && (
            <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', mt: 1.5, flexWrap: 'wrap' }}>
              {sorteadas.map((d) => (
                <Box
                  key={d}
                  sx={{
                    width: 34, height: 34, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.25)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.75rem', fontWeight: 700, fontFamily: 'var(--font-roboto-mono), monospace',
                  }}
                >
                  {d}
                </Box>
              ))}
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Busca */}
      <TextField
        fullWidth
        placeholder="Encontre sua cartela (nome ou número)…"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        slotProps={{
          input: { startAdornment: <InputAdornment position="start"><Search /></InputAdornment> },
          htmlInput: { 'aria-label': 'Buscar cartela por nome ou número' },
        }}
        sx={{ mb: 2 }}
      />

      {/* Stats */}
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' }, mb: 3 }}>
        <StatMini valor={stats.maxAcertos} label="Mais Acertos" cor="secondary.dark" bg={alpha('#F59E0B', 0.1)} />
        <StatMini valor={stats.minAcertos} label="Menos Acertos" cor="primary.main" />
        <StatMini valor={stats.qtdNoTopo} label="No Topo" cor="primary.main" bg={alpha('#1B7A3E', 0.08)} />
        <StatMini valor={stats.qtdUmAbaixoDoTopo} label="A um do Topo" cor="success.dark" />
      </Box>

      {/* Lista */}
      {filtrado.length === 0 ? (
        <Typography color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
          {buscaNorm ? 'Nenhuma cartela encontrada.' : 'Ainda não há cartelas neste bolão.'}
        </Typography>
      ) : (
        <Stack spacing={1}>
          {filtrado.map((c) => {
            const destacada = buscaId === c.numero;
            return (
              <Card
                key={c.numero}
                sx={{
                  border: '2px solid',
                  borderColor: destacada ? 'secondary.main' : c.isLiderMais ? alpha('#F59E0B', 0.4) : 'transparent',
                  bgcolor: destacada ? alpha('#F59E0B', 0.08) : 'background.paper',
                }}
              >
                <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                    <Box
                      sx={{
                        width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 800, fontSize: '0.9rem', flexShrink: 0,
                        bgcolor: c.isLiderMais ? 'secondary.main' : c.posicao <= 3 ? 'primary.main' : 'action.selected',
                        color: c.isLiderMais ? '#1a1a1a' : c.posicao <= 3 ? '#fff' : 'text.primary',
                      }}
                    >
                      {c.isLiderMais ? <Star fontSize="small" /> : c.posicao}
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 120 }}>
                      <Typography sx={{ fontWeight: 700 }} noWrap>{c.nome}</Typography>
                      <Typography variant="caption" color="text.secondary">Cartela #{c.numero}</Typography>
                    </Box>
                    <Box sx={{ maxWidth: 200 }}>
                      <BolinhasDezenas dezenas={c.dezenas} sorteadas={sorteadas} tamanho="sm" />
                    </Box>
                    <Chip
                      label={`${c.acertos}/${bolao.dezenasPorCartela}`}
                      size="small"
                      color={c.isLiderMais ? 'secondary' : 'default'}
                      variant={c.isLiderMais ? 'filled' : 'outlined'}
                      sx={{ minWidth: 52, fontWeight: 700 }}
                    />
                  </Box>
                </CardContent>
              </Card>
            );
          })}
        </Stack>
      )}
    </Box>
  );
}
