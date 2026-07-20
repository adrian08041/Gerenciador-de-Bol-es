'use client';

import { createTheme } from '@mui/material/styles';

// Verde esmeralda (sorte/loteria) como primary; dourado-âmbar para prêmios/líderes.
export const theme = createTheme({
  cssVariables: true,
  palette: {
    primary: { main: '#059669' },   // emerald 600
    secondary: { main: '#d97706' },  // amber 600
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: 'Roboto, system-ui, -apple-system, sans-serif',
  },
});
