import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import EmojiEvents from '@mui/icons-material/EmojiEvents';

/** Banner dourado de resumo da apuração do Fechamento (troféu + título + resumo), estilo do Figma. */
export default function PrizeHero({ titulo, subtitulo, rodape }: {
  titulo: string; subtitulo?: ReactNode; rodape?: ReactNode;
}) {
  return (
    <Box
      sx={{
        borderRadius: 4,
        px: 3,
        py: 4,
        textAlign: 'center',
        color: '#ffffff',
        background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
        boxShadow: '0 4px 16px rgba(245,158,11,0.3)',
      }}
    >
      <EmojiEvents sx={{ fontSize: 56, mb: 0.5 }} />
      <Typography variant="h4" sx={{ fontWeight: 800 }}>{titulo}</Typography>
      {subtitulo && (
        <Typography variant="h6" sx={{ fontWeight: 500, opacity: 0.9, mt: 0.5 }}>{subtitulo}</Typography>
      )}
      {rodape && (
        <Typography variant="body2" sx={{ opacity: 0.85, mt: 1 }}>{rodape}</Typography>
      )}
    </Box>
  );
}
