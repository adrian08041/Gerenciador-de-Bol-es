'use client';

import Box from '@mui/material/Box';
import ToggleButton from '@mui/material/ToggleButton';
import Typography from '@mui/material/Typography';

export default function GradeDezenas({
  universoMin,
  universoMax,
  quantidade,
  value,
  onChange,
}: {
  universoMin: number;
  universoMax: number;
  quantidade: number;
  value: number[];
  onChange: (next: number[]) => void;
}) {
  const numeros = Array.from({ length: universoMax - universoMin + 1 }, (_, i) => universoMin + i);
  const selecionadas = new Set(value);
  const completo = value.length === quantidade;

  function alternar(n: number) {
    if (selecionadas.has(n)) {
      onChange(value.filter((x) => x !== n));
    } else if (value.length < quantidade) {
      onChange([...value, n].sort((a, b) => a - b));
    }
  }

  return (
    <Box>
      <Typography
        variant="body2"
        sx={{ mb: 1, fontWeight: 600 }}
        color={completo ? 'success.main' : 'text.secondary'}
      >
        {value.length}/{quantidade} dezenas
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(10, 1fr)',
          gap: { xs: 0.5, sm: 0.75 },
        }}
      >
        {numeros.map((n) => (
          <ToggleButton
            key={n}
            value={n}
            selected={selecionadas.has(n)}
            onChange={() => alternar(n)}
            aria-pressed={selecionadas.has(n)}
            sx={{
              minWidth: 0,
              p: 0,
              aspectRatio: '1',
              borderRadius: 1.5,
              borderColor: 'divider',
              color: 'text.secondary',
              fontWeight: 700,
              fontSize: '0.8rem',
              lineHeight: 1,
              fontFamily: 'var(--font-roboto-mono), monospace',
              fontVariantNumeric: 'tabular-nums',
              '&:hover': { bgcolor: 'action.hover' },
              '&.Mui-selected': {
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                borderColor: 'primary.dark',
                '&:hover': { bgcolor: 'primary.dark' },
              },
            }}
          >
            {String(n).padStart(2, '0')}
          </ToggleButton>
        ))}
      </Box>
    </Box>
  );
}
