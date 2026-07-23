import type { ReactNode } from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

/** Cartão de estatística com ícone em caixinha colorida + valor destacado (estilo do Figma). */
export default function StatCard({ icon, label, valor, sub, color = '#1B7A3E' }: {
  icon?: ReactNode; label: string; valor: ReactNode; sub?: ReactNode; color?: string;
}) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
        {icon && (
          <Box
            sx={{
              bgcolor: alpha(color, 0.12),
              color,
              width: 48,
              height: 48,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {icon}
          </Box>
        )}
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" color="text.secondary">{label}</Typography>
          <Typography variant="h5" sx={{ fontWeight: 700, color, fontVariantNumeric: 'tabular-nums' }}>
            {valor}
          </Typography>
          {sub && <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{sub}</Typography>}
        </Box>
      </CardContent>
    </Card>
  );
}
