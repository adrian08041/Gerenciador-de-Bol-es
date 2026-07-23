import { notFound } from 'next/navigation';
import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import PageHeader from '@/components/PageHeader';
import { acessoAoBolao } from '@/lib/boloes/acesso';
import { listarCartelas, proximoNumero } from '@/lib/cartelas/queries';
import { listarPontosDeVenda } from '@/lib/pontos-de-venda/queries';
import CartelasGrid from './CartelasGrid';
import CadastroRapido from './CadastroRapido';

export default async function CartelasPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const acesso = await acessoAoBolao(id);
  if (!acesso) notFound();
  const { organizadorId, bolao } = acesso;

  const [cartelas, pontos, numero] = await Promise.all([
    listarCartelas(id),
    listarPontosDeVenda(organizadorId),
    proximoNumero(id),
  ]);

  const rows = cartelas.map((c) => ({
    id: c.id,
    numero: c.numero,
    nome: c.nome,
    ponto: c.pontoDeVenda?.nome ?? '—',
    dezenas: c.dezenas,
    acertos: c.acertos,
    emDia: c._count.pagamentos > 0,
  }));

  return (
    <Stack spacing={3}>
      <PageHeader titulo="Cartelas" meta={`${rows.length} cartela(s)`} />
      <Box
        sx={{
          display: 'grid',
          gap: 3,
          gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 360px' },
          alignItems: 'start',
        }}
      >
        <CartelasGrid
          bolaoId={id}
          rows={rows}
          sorteadas={bolao.dezenasSorteadas}
          dezenasPorCartela={bolao.dezenasPorCartela}
        />
        <Box sx={{ order: { xs: -1, md: 0 }, position: { lg: 'sticky' }, top: 88 }}>
          <CadastroRapido
            bolaoId={id}
            numeroInicial={numero}
            config={{
              universoMin: bolao.universoMin,
              universoMax: bolao.universoMax,
              dezenasPorCartela: bolao.dezenasPorCartela,
            }}
            pontos={pontos.map((p) => ({ id: p.id, nome: p.nome }))}
          />
        </Box>
      </Box>
    </Stack>
  );
}
