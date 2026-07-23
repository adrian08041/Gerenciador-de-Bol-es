'use client';

import { createTheme } from '@mui/material/styles';
import type {} from '@mui/x-data-grid/themeAugmentation';

// Direção visual alinhada ao Figma de referência (Gerenciador de Bolões).
// Verde "sorte/loteria" #1B7A3E + dourado #F59E0B, fundo verde-menta, cards com sombra.
const GREEN = { main: '#1B7A3E', light: '#4CAF6F', dark: '#0D5229' };
const GOLD = { main: '#F59E0B', light: '#FCD34D', dark: '#B45309' };

/** Tokens semânticos de domínio, consumidos pelos componentes de `components/`. */
// A paleta das faixas de prêmio (ouro/verde/roxo/azul) mora em components/FaixaCard.tsx.
export const SEMANTIC = {
  brand: { gradient: 'linear-gradient(135deg, #1B7A3E 0%, #2E9E55 100%)' }, // topbar + marca (verde)
  hero: { gradient: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)' },   // hero dourado do Fechamento
  drawerBg: '#F7FDF9',
} as const;

export const theme = createTheme({
  cssVariables: true,
  palette: {
    primary: { main: GREEN.main, light: GREEN.light, dark: GREEN.dark, contrastText: '#ffffff' },
    secondary: { main: GOLD.main, light: GOLD.light, dark: GOLD.dark, contrastText: '#1a1a1a' },
    error: { main: '#EF4444' },
    // dark explícito: tom com contraste AA (≥4.5:1) p/ texto sobre fundo claro.
    success: { main: '#22C55E', dark: '#15803D' },
    background: { default: '#F0FAF4', paper: '#FFFFFF' },
    text: { primary: '#1A2E1F', secondary: '#4A6B55' },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: 'var(--font-roboto), Roboto, system-ui, -apple-system, sans-serif',
    h4: { fontWeight: 700 },
    h5: { fontWeight: 700 },
    h6: { fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: { borderRadius: 16, boxShadow: '0 2px 8px rgba(27,122,62,0.08)' },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          padding: '8px 20px',
          '&.MuiButton-containedPrimary': { boxShadow: '0 2px 8px rgba(27,122,62,0.3)' },
        },
      },
    },
    MuiChip: {
      styleOverrides: { root: { fontWeight: 600, borderRadius: 8 } },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          background: 'linear-gradient(135deg, #1B7A3E 0%, #2E9E55 100%)',
          boxShadow: '0 2px 12px rgba(27,122,62,0.3)',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: { borderRight: 'none', background: '#F7FDF9' },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          margin: '2px 8px',
          '&.Mui-selected': {
            background: 'rgba(27,122,62,0.12)',
            color: '#1B7A3E',
            '& .MuiListItemIcon-root': { color: '#1B7A3E' },
            '&:hover': { background: 'rgba(27,122,62,0.18)' },
          },
        },
      },
    },
    MuiTab: {
      styleOverrides: { root: { textTransform: 'none', fontWeight: 600 } },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          textTransform: 'none',
          fontWeight: 600,
          '&.Mui-selected': {
            backgroundColor: '#1B7A3E',
            color: '#ffffff',
            '&:hover': { backgroundColor: '#0D5229' },
          },
        },
      },
    },
    MuiDataGrid: {
      styleOverrides: {
        root: { border: 'none', borderRadius: 12 },
        columnHeaders: { fontWeight: 700 },
      },
    },
  },
});
