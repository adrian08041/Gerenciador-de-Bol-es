'use client';

import Link from 'next/link';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import PageHeader from '@/components/PageHeader';
import CompartilharBolao from '@/components/CompartilharBolao';
import { StatusBolao } from '@/components/StatusChip';

export interface BolaoResumo {
  id: string;
  nome: string;
  status: string;
  slugPublico: string;
  _count: { cartelas: number };
}

export default function BoloesList({ boloes }: { boloes: BolaoResumo[] }) {
  return (
    <Stack spacing={3}>
      <PageHeader
        titulo="Bolões"
        meta={
          <Button component={Link} href="/admin/boloes/novo" variant="contained">
            Novo bolão
          </Button>
        }
      />

      {boloes.length === 0 ? (
        <Typography color="text.secondary">Nenhum bolão ainda. Crie o primeiro.</Typography>
      ) : (
        <Stack spacing={2}>
          {boloes.map((b) => (
            <Card key={b.id}>
              <Stack direction="row" sx={{ alignItems: 'stretch' }}>
                <CardActionArea component={Link} href={`/admin/boloes/${b.id}`} sx={{ flex: 1 }}>
                  <CardContent>
                    <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                      <Stack>
                        <Typography variant="h6">{b.nome}</Typography>
                        <Typography variant="body2" color="text.secondary">
                          {b._count.cartelas} cartela(s) · /{b.slugPublico}
                        </Typography>
                      </Stack>
                      <StatusBolao status={b.status} />
                    </Stack>
                  </CardContent>
                </CardActionArea>
                <Box sx={{ display: 'flex', alignItems: 'center', px: 1, borderLeft: '1px solid', borderColor: 'divider' }}>
                  <CompartilharBolao slug={b.slugPublico} />
                </Box>
              </Stack>
            </Card>
          ))}
        </Stack>
      )}
    </Stack>
  );
}
