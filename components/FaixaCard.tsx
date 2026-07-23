import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Avatar from '@mui/material/Avatar';
import Chip from '@mui/material/Chip';
import { alpha } from '@mui/material/styles';
import Star from '@mui/icons-material/Star';
import TrendingUp from '@mui/icons-material/TrendingUp';
import People from '@mui/icons-material/People';
import Casino from '@mui/icons-material/Casino';
import EmojiEvents from '@mui/icons-material/EmojiEvents';
import { formatBRL, iniciais } from '@/lib/format';
import type { TipoFaixa } from '@/lib/bolao';

/** Subconjunto estrutural comum a FaixaFechada (admin) e FaixaApuradaPublica (público). */
export interface FaixaExibivel {
  rotulo: string;
  valorPorGanhador: number;
  ganhadores: { numero: number; nome: string; acertos: number }[];
  observacao?: string;
}

export interface VisualFaixa {
  cor: string;
  corTexto: string;
  icone: ReactNode;
}

// Paleta canônica das faixas, na ordem da apuração: ouro, verde, roxo, azul.
// `cor` é para superfícies (bordas, fundos, chips, avatares); `corTexto` é o tom
// escuro equivalente, com contraste AA (≥4.5:1) sobre os fundos claros do app.
const VISUAIS: ({ tipo: TipoFaixa } & VisualFaixa)[] = [
  { tipo: 'TODAS_DEZENAS', cor: '#F59E0B', corTexto: '#B45309', icone: <Star /> },
  { tipo: 'UMA_ABAIXO', cor: '#22C55E', corTexto: '#15803D', icone: <TrendingUp /> },
  { tipo: 'MENOS_PONTOS', cor: '#8B5CF6', corTexto: '#7C3AED', icone: <People /> },
  { tipo: 'SEGUNDA_RODADA', cor: '#3B82F6', corTexto: '#2563EB', icone: <Casino /> },
];

const VISUAL_PADRAO: VisualFaixa = { cor: '#4A6B55', corTexto: '#4A6B55', icone: <EmojiEvents /> };

/** Visual pela posição da faixa na apuração (Fechamento admin e público). */
export function visualDaFaixa(indice: number): VisualFaixa {
  return VISUAIS[indice] ?? VISUAL_PADRAO;
}

/** Visual pelo tipo da faixa (Regulamento, onde não há ordem de apuração). */
export function visualDoTipo(tipo: TipoFaixa): VisualFaixa {
  return VISUAIS.find((v) => v.tipo === tipo) ?? VISUAL_PADRAO;
}

export default function FaixaCard({ f, indice, dezenasPorCartela }: {
  f: FaixaExibivel; indice: number; dezenasPorCartela: number;
}) {
  const { cor, corTexto, icone } = visualDaFaixa(indice);
  return (
    <Card sx={{ borderTop: `4px solid ${cor}`, height: '100%' }}>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <Box sx={{ color: cor, display: 'flex' }}>{icone}</Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>{f.rotulo}</Typography>
        </Box>
        <Typography variant="h4" sx={{ fontWeight: 800, color: corTexto, mb: 2 }}>
          {formatBRL(f.valorPorGanhador)}
          <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 0.5 }}>
            / pessoa
          </Typography>
        </Typography>

        {f.observacao && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>{f.observacao}</Typography>
        )}

        {f.ganhadores.length === 0 ? (
          !f.observacao && (
            <Typography variant="body2" color="text.secondary">Sem ganhadores (não reclamado).</Typography>
          )
        ) : (
          <Stack spacing={1.5}>
            {f.ganhadores.map((g) => (
              <Box
                key={g.numero}
                sx={{
                  display: 'flex', alignItems: 'center', gap: 1.5, p: 1.5, borderRadius: 2,
                  bgcolor: alpha(cor, 0.08), border: `1px solid ${alpha(cor, 0.25)}`,
                }}
              >
                <Avatar sx={{ bgcolor: cor, color: '#fff', fontWeight: 700, width: 40, height: 40, fontSize: '0.85rem' }}>
                  {iniciais(g.nome)}
                </Avatar>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 700 }} noWrap>{g.nome}</Typography>
                  <Typography variant="caption" color="text.secondary">Cartela #{g.numero}</Typography>
                </Box>
                <Chip label={`${g.acertos}/${dezenasPorCartela}`} size="small" sx={{ bgcolor: cor, color: '#fff', fontWeight: 700 }} />
              </Box>
            ))}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
