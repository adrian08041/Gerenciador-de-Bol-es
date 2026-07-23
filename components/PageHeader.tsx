import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

export default function PageHeader({ titulo, chip, meta }: {
  titulo: string; chip?: ReactNode; meta?: ReactNode;
}) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <Typography variant="h5" component="h1">{titulo}</Typography>
        {chip}
      </Stack>
      {meta && <Box sx={{ color: 'text.secondary', fontSize: '.85rem' }}>{meta}</Box>}
    </Stack>
  );
}
