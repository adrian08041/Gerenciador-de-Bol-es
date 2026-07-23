'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Snackbar from '@mui/material/Snackbar';
import ContentCopy from '@mui/icons-material/ContentCopy';
import WhatsApp from '@mui/icons-material/WhatsApp';

/** Botões de compartilhar o link público do bolão (copiar + WhatsApp). */
export default function CompartilharBolao({ slug }: { slug: string }) {
  const [copiado, setCopiado] = React.useState(false);

  const linkPublico = () =>
    `${typeof window !== 'undefined' ? window.location.origin : ''}/${slug}`;

  const copiar = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(linkPublico());
      setCopiado(true);
    } catch {
      // clipboard indisponível — silencioso
    }
  };

  const whatsapp = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    window.open(`https://wa.me/?text=${encodeURIComponent(linkPublico())}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <Box sx={{ display: 'flex', gap: 0.5 }}>
      <Tooltip title="Copiar link">
        <IconButton size="small" onClick={copiar} aria-label="Copiar link público">
          <ContentCopy fontSize="small" />
        </IconButton>
      </Tooltip>
      <Tooltip title="Compartilhar no WhatsApp">
        <IconButton size="small" onClick={whatsapp} aria-label="Compartilhar no WhatsApp">
          <WhatsApp fontSize="small" />
        </IconButton>
      </Tooltip>
      <Snackbar
        open={copiado}
        autoHideDuration={2000}
        onClose={() => setCopiado(false)}
        message="Link copiado!"
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </Box>
  );
}
