import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Avatar from '@mui/material/Avatar';
import Chip from '@mui/material/Chip';
import { alpha } from '@mui/material/styles';
import ConfirmationNumber from '@mui/icons-material/ConfirmationNumber';
import AttachMoney from '@mui/icons-material/AttachMoney';
import Cancel from '@mui/icons-material/Cancel';
import Star from '@mui/icons-material/Star';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import MoneyText from '@/components/MoneyText';
import type { DadosDashboard } from '@/lib/dashboard/queries';

export default function Dashboard({ dados }: { dados: DadosDashboard }) {
  const multi = dados.totalBoloes > 1;

  // Ranking com empate: cartelas com a mesma pontuação compartilham a posição (1,1,1,4,4...).
  let posicao = 0;
  let acertosAnterior: number | null = null;
  const ranked = dados.top5.map((c, i) => {
    if (c.acertos !== acertosAnterior) {
      posicao = i + 1;
      acertosAnterior = c.acertos;
    }
    return { ...c, posicao };
  });

  return (
    <Stack spacing={3}>
      <PageHeader titulo="Visão Geral" />

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' } }}>
        <StatCard
          icon={<ConfirmationNumber />}
          label="Total de Cartelas"
          valor={dados.totalCartelas}
          sub={`${dados.totalBoloes} ${dados.totalBoloes === 1 ? 'bolão' : 'bolões'}`}
          color="#1B7A3E"
        />
        <StatCard
          icon={<AttachMoney />}
          label="Arrecadado"
          valor={<MoneyText valor={dados.arrecadado} />}
          sub={`${dados.pagos} pagos`}
          color="#F59E0B"
        />
        <StatCard
          icon={<Cancel />}
          label="Em Atraso"
          valor={dados.devendo}
          sub="cartelas devendo"
          color="#EF4444"
        />
        <StatCard
          icon={<Star />}
          label="Maior Acerto"
          valor={dados.maior ? `${dados.maior.acertos}/${dados.maior.total}` : '—'}
          sub={dados.maior?.nome ?? '—'}
          color="#8B5CF6"
        />
      </Box>

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, alignItems: 'start' }}>
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2 }}>Top 5 Cartelas</Typography>
            {dados.top5.length === 0 ? (
              <Typography color="text.secondary">Nenhuma cartela ainda.</Typography>
            ) : (
              <Stack spacing={1}>
                {ranked.map((c) => {
                  const lider = c.posicao === 1;
                  return (
                    <Box
                      key={`${c.bolao}-${c.numero}`}
                      sx={{
                        display: 'flex', alignItems: 'center', gap: 2, p: 1.5, borderRadius: 2,
                        bgcolor: lider ? alpha('#F59E0B', 0.1) : 'transparent',
                      }}
                    >
                      <Avatar sx={{
                        width: 32, height: 32, fontSize: '0.85rem', fontWeight: 700,
                        bgcolor: lider ? 'secondary.main' : 'primary.main',
                        color: lider ? '#1a1a1a' : '#fff',
                      }}>
                        {c.posicao}
                      </Avatar>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 700 }} noWrap>{c.nome}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {c.ponto ?? 'Sem ponto'}{multi ? ` · ${c.bolao}` : ''}
                        </Typography>
                      </Box>
                      <Chip label={`${c.acertos} acertos`} size="small" color={lider ? 'secondary' : 'default'} />
                    </Box>
                  );
                })}
              </Stack>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2 }}>Últimos Concursos</Typography>
            {dados.ultimosConcursos.length === 0 ? (
              <Typography color="text.secondary">Nenhum concurso lançado.</Typography>
            ) : (
              <Stack spacing={2}>
                {dados.ultimosConcursos.map((c, i) => (
                  <Box key={i} sx={{ p: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                      <Typography sx={{ fontWeight: 700 }}>
                        Concurso {c.numero}{multi ? ` · ${c.bolao}` : ''}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">{c.data}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
                      {c.dezenas.map((d) => (
                        <Box key={d} sx={{
                          width: 32, height: 32, borderRadius: '50%', bgcolor: 'primary.main', color: '#fff',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '0.75rem', fontWeight: 700, fontFamily: 'var(--font-roboto-mono), monospace',
                        }}>
                          {d}
                        </Box>
                      ))}
                    </Box>
                  </Box>
                ))}
              </Stack>
            )}
          </CardContent>
        </Card>
      </Box>
    </Stack>
  );
}
