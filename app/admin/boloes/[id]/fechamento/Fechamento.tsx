import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import { alpha } from '@mui/material/styles';
import Star from '@mui/icons-material/Star';
import PageHeader from '@/components/PageHeader';
import PrizeHero from '@/components/PrizeHero';
import FaixaCard, { visualDaFaixa } from '@/components/FaixaCard';
import BotoesPdf from './BotoesPdf';
import { formatBRL } from '@/lib/format';
import type { DadosFechamento } from '@/lib/fechamento/queries';

export default function Fechamento({ dados, id }: { dados: DadosFechamento; id: string }) {
  // Mapa numero-da-cartela -> índice da faixa premiada (mantém a melhor faixa = menor índice).
  const faixaDaCartela = new Map<number, number>();
  dados.faixas.forEach((f, i) =>
    f.ganhadores.forEach((g) => {
      if (!faixaDaCartela.has(g.numero)) faixaDaCartela.set(g.numero, i);
    }),
  );

  // Topo real da classificação: 1ª faixa que efetivamente tem ganhadores (recebe estrela + fundo dourado).
  const topFaixaIdx = dados.faixas.findIndex((f) => f.ganhadores.length > 0);

  const topFaixa = topFaixaIdx >= 0 ? dados.faixas[topFaixaIdx] : undefined;
  const nVencedores = topFaixa?.ganhadores.length ?? 0;
  const acertosTop = topFaixa?.ganhadores[0]?.acertos;
  const premioTotal = dados.faixas.reduce((s, f) => s + f.valorTotal, 0);

  return (
    <Stack spacing={3}>
      <PageHeader titulo="Fechamento" />
      <BotoesPdf id={id} />

      {!dados.temSorteio ? (
        <Alert severity="info">Lance um concurso para apurar o fechamento.</Alert>
      ) : (
        <>
          {!dados.algumEmDia && (
            <Alert severity="warning">Nenhuma cartela está em dia — ninguém entra no rateio ainda.</Alert>
          )}

          <PrizeHero
            titulo="Apuração Encerrada!"
            subtitulo={
              nVencedores > 0
                ? `${nVencedores} vencedor${nVencedores > 1 ? 'es' : ''} com ${acertosTop} acertos`
                : 'Nenhum vencedor ainda'
            }
            rodape={`Total arrecadado: ${formatBRL(dados.totalArrecadado)} · Prêmio total: ${formatBRL(premioTotal)}`}
          />

          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' } }}>
            {dados.faixas.map((f, i) => (
              <FaixaCard key={i} f={f} indice={i} dezenasPorCartela={dados.dezenasPorCartela} />
            ))}
          </Box>

          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>Classificação Completa</Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ '& th': { fontWeight: 700, bgcolor: 'action.hover' } }}>
                      <TableCell>Pos.</TableCell>
                      <TableCell>Participante</TableCell>
                      <TableCell>Cartela</TableCell>
                      <TableCell>Acertos</TableCell>
                      <TableCell>Prêmio</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {dados.classificacao.map((c, i) => {
                      const idx = faixaDaCartela.get(c.numero);
                      const premiada = idx !== undefined;
                      const ehTopo = premiada && idx === topFaixaIdx;
                      const premio = premiada ? dados.faixas[idx].valorPorGanhador : null;
                      const cor = premiada ? visualDaFaixa(idx).corTexto : undefined;
                      // Chip segue a faixa (mesma cor do card): 1ª dourado, 2ª verde, demais cinza.
                      const chipCor = idx === 0 || idx === 1 ? visualDaFaixa(idx).cor : null;
                      return (
                        <TableRow key={c.numero} hover sx={{ bgcolor: ehTopo ? alpha('#F59E0B', 0.06) : 'transparent' }}>
                          <TableCell>
                            {ehTopo ? <Star sx={{ color: '#F59E0B', fontSize: 18 }} /> : i + 1}
                          </TableCell>
                          <TableCell sx={{ fontWeight: premiada ? 700 : 400 }}>{c.nome}</TableCell>
                          <TableCell>#{c.numero}</TableCell>
                          <TableCell>
                            <Chip
                              label={`${c.acertos}/${dados.dezenasPorCartela}`}
                              size="small"
                              variant={chipCor ? 'filled' : 'outlined'}
                              sx={chipCor ? { bgcolor: chipCor, color: '#fff', fontWeight: 700 } : { fontWeight: 700 }}
                            />
                          </TableCell>
                          <TableCell>
                            {premio !== null
                              ? <Typography sx={{ fontWeight: 700, color: cor }}>{formatBRL(premio)}</Typography>
                              : '—'}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </>
      )}
    </Stack>
  );
}
