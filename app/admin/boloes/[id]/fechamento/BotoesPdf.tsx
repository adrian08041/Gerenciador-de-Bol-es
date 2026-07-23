'use client';

import Link from 'next/link';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';

export default function BotoesPdf({ id }: { id: string }) {
  const base = `/admin/boloes/${id}/pdf`;
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 1, sm: 2 }} useFlexGap sx={{ flexWrap: 'wrap' }}>
      <Button component={Link} href={`${base}/principal`} variant="contained">PDF completo</Button>
      <Button component={Link} href={`${base}/mais`} variant="outlined">Líderes (mais pontos)</Button>
      <Button component={Link} href={`${base}/menos`} variant="outlined">Líderes (menos pontos)</Button>
    </Stack>
  );
}
