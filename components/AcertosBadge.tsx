import Chip from '@mui/material/Chip';

// Roxo do Figma para o líder de "menos pontos".
const ROXO = '#8B5CF6';

export default function AcertosBadge({ acertos, destaque }: { acertos: number; destaque?: 'mais' | 'menos' }) {
  if (destaque === 'mais') {
    return <Chip label={acertos} size="small" color="secondary" sx={{ fontWeight: 700 }} />;
  }
  if (destaque === 'menos') {
    return <Chip label={acertos} size="small" sx={{ fontWeight: 700, bgcolor: ROXO, color: '#fff' }} />;
  }
  return <Chip label={acertos} size="small" variant="outlined" sx={{ fontWeight: 700 }} />;
}
