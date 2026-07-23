import { notFound } from 'next/navigation';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { acessoAoBolao } from '@/lib/boloes/acesso';
import BolaoTabs from './BolaoTabs';

export default async function BolaoLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const acesso = await acessoAoBolao(id);
  if (!acesso) notFound();

  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1" sx={{ fontSize: { xs: '1.4rem', sm: '2.125rem' } }}>
        {acesso.bolao.nome}
      </Typography>
      <BolaoTabs id={id} />
      {children}
    </Stack>
  );
}
