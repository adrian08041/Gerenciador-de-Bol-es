import Box from '@mui/material/Box';
import type { SxProps, Theme } from '@mui/material/styles';
import { formatBRL } from '@/lib/format';

export default function MoneyText({ valor, sx }: { valor: number; sx?: SxProps<Theme> }) {
  return (
    <Box component="span" sx={{ fontVariantNumeric: 'tabular-nums', ...sx }}>
      {formatBRL(valor)}
    </Box>
  );
}
