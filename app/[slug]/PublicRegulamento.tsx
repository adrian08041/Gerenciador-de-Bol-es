import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import { alpha } from '@mui/material/styles';
import MoneyText from '@/components/MoneyText';
import BolinhasDezenas from '@/components/BolinhasDezenas';
import { visualDoTipo } from '@/components/FaixaCard';
import type { DadosPublicos } from '@/lib/publico/types';

export default function PublicRegulamento({ dados }: { dados: DadosPublicos }) {
  const { bolao, faixas } = dados;
  const sorteadas = bolao.dezenasSorteadas;
  const regras = bolao.regulamentoTexto
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto' }}>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 3 }}>Regulamento</Typography>

      {regras.length > 0 && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2 }}>Regras Gerais</Typography>
            <Stack spacing={1.5}>
              {regras.map((r, i) => (
                <Box key={i} sx={{ display: 'flex', gap: 1.5 }}>
                  <Box
                    sx={{
                      width: 24, height: 24, borderRadius: '50%', bgcolor: 'primary.main', color: '#fff',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '0.75rem', fontWeight: 700, flexShrink: 0, mt: 0.2,
                    }}
                  >
                    {i + 1}
                  </Box>
                  <Typography variant="body2">{r}</Typography>
                </Box>
              ))}
            </Stack>
          </CardContent>
        </Card>
      )}

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>Faixas de Prêmio</Typography>
          {faixas.length === 0 ? (
            <Typography variant="body2" color="text.secondary">Nenhuma faixa de prêmio configurada.</Typography>
          ) : (
            <Stack spacing={1}>
              {faixas.map((f, i) => {
                const { cor, corTexto } = visualDoTipo(f.tipo);
                return (
                  <Box
                    key={i}
                    sx={{
                      display: 'flex', alignItems: 'center', gap: 2, p: 1.5, borderRadius: 2,
                      bgcolor: alpha(cor, 0.08),
                    }}
                  >
                    <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: cor, flexShrink: 0 }} />
                    <Typography sx={{ flex: 1, fontWeight: 600 }}>{f.descricao}</Typography>
                    <MoneyText valor={f.valor} sx={{ color: corTexto, fontWeight: 800 }} />
                  </Box>
                );
              })}
            </Stack>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>Dezenas Sorteadas até Agora</Typography>
          {sorteadas.length === 0 ? (
            <Typography variant="body2" color="text.secondary">Nenhuma dezena sorteada ainda.</Typography>
          ) : (
            <BolinhasDezenas dezenas={sorteadas} sorteadas={sorteadas} tamanho="md" />
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
