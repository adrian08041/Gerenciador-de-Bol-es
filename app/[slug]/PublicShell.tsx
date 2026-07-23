'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import Divider from '@mui/material/Divider';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import IconButton from '@mui/material/IconButton';
import MenuIcon from '@mui/icons-material/Menu';
import Casino from '@mui/icons-material/Casino';
import Leaderboard from '@mui/icons-material/Leaderboard';
import Gavel from '@mui/icons-material/Gavel';

const LARGURA = 240;

export default function PublicShell({
  slug,
  nomeBolao,
  children,
}: {
  slug: string;
  nomeBolao: string;
  children: React.ReactNode;
}) {
  const [aberto, setAberto] = React.useState(false);
  const pathname = usePathname();

  const nav = [
    { href: `/${slug}`, label: 'Classificação', icon: <Leaderboard /> },
    { href: `/${slug}/regulamento`, label: 'Regulamento', icon: <Gavel /> },
  ];

  const conteudoDrawer = (
    <Box sx={{ flexGrow: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      {/* Marca */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2, py: 2 }}>
        <Box sx={{ bgcolor: 'primary.main', borderRadius: 2, p: 1, display: 'flex' }}>
          <Casino sx={{ color: '#fff', fontSize: 22 }} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body1" sx={{ fontWeight: 700, color: 'primary.main', lineHeight: 1.2 }} noWrap>
            {nomeBolao}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Bolão
          </Typography>
        </Box>
      </Box>
      <Divider sx={{ mx: 2 }} />

      <List component="nav" aria-label="Navegação do bolão" sx={{ px: 0.5, py: 1, flexGrow: 1 }}>
        {nav.map((item) => (
          <ListItemButton
            key={item.href}
            component={Link}
            href={item.href}
            selected={pathname === item.href}
            aria-current={pathname === item.href ? 'page' : undefined}
            onClick={() => setAberto(false)}
          >
            <ListItemIcon sx={{ minWidth: 36 }}>{item.icon}</ListItemIcon>
            <ListItemText
              primary={item.label}
              slotProps={{ primary: { sx: { fontWeight: pathname === item.href ? 700 : 500, fontSize: '0.9rem' } } }}
            />
          </ListItemButton>
        ))}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar position="fixed" sx={{ zIndex: (t) => t.zIndex.drawer + 1 }}>
        <Toolbar>
          <IconButton
            color="inherit"
            edge="start"
            onClick={() => setAberto(!aberto)}
            sx={{ mr: 1, display: { md: 'none' } }}
            aria-label="Abrir menu"
          >
            <MenuIcon />
          </IconButton>
          <Casino sx={{ mr: 1, opacity: 0.9 }} />
          <Typography variant="h6" component="div" sx={{ flexGrow: 1, fontWeight: 700, letterSpacing: 0.3 }} noWrap>
            {nomeBolao}
          </Typography>
        </Toolbar>
      </AppBar>

      {/* Drawer permanente no desktop */}
      <Drawer
        variant="permanent"
        sx={{
          width: LARGURA,
          flexShrink: 0,
          display: { xs: 'none', md: 'block' },
          [`& .MuiDrawer-paper`]: {
            width: LARGURA,
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
          },
        }}
      >
        <Toolbar />
        {conteudoDrawer}
      </Drawer>

      {/* Drawer temporário no mobile */}
      <Drawer
        variant="temporary"
        open={aberto}
        onClose={() => setAberto(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          [`& .MuiDrawer-paper`]: { width: LARGURA, display: 'flex', flexDirection: 'column' },
        }}
      >
        <Toolbar />
        {conteudoDrawer}
      </Drawer>

      {/* minWidth: 0 — sem isso, conteúdo com largura intrínseca estica a página no mobile (mesmo caso do AdminShell) */}
      <Box component="main" sx={{ flexGrow: 1, minWidth: 0, p: { xs: 2, md: 3 }, bgcolor: 'background.default', minHeight: '100vh' }}>
        <Toolbar />
        {children}
      </Box>
    </Box>
  );
}
