'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logout } from '@/lib/auth/actions';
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
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import MenuIcon from '@mui/icons-material/Menu';
import Casino from '@mui/icons-material/Casino';
import EmojiEvents from '@mui/icons-material/EmojiEvents';
import Storefront from '@mui/icons-material/Storefront';
import Dashboard from '@mui/icons-material/Dashboard';
import Logout from '@mui/icons-material/Logout';

const LARGURA = 240;
const NAV = [
  { href: '/admin', label: 'Bolões', icon: <EmojiEvents /> },
  { href: '/admin/pontos-de-venda', label: 'Pontos de venda', icon: <Storefront /> },
  { href: '/admin/visao-geral', label: 'Visão Geral', icon: <Dashboard /> },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const [aberto, setAberto] = React.useState(false);
  const pathname = usePathname();

  const conteudoDrawer = (
    <Box sx={{ flexGrow: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      {/* Marca */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2, py: 2 }}>
        <Box
          sx={{
            bgcolor: 'primary.main',
            borderRadius: 2,
            p: 1,
            display: 'flex',
          }}
        >
          <Casino sx={{ color: '#fff', fontSize: 22 }} />
        </Box>
        <Box>
          <Typography variant="body1" sx={{ fontWeight: 700, color: 'primary.main', lineHeight: 1.2 }}>
            Mega Patos Magalhães
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Administração
          </Typography>
        </Box>
      </Box>
      <Divider sx={{ mx: 2 }} />

      <List sx={{ px: 0.5, py: 1, flexGrow: 1 }}>
        {NAV.map((item) => (
          <ListItemButton
            key={item.href}
            component={Link}
            href={item.href}
            selected={pathname === item.href}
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

      {/* Rodapé: área do usuário + Sair */}
      <Box sx={{ mt: 'auto' }}>
        <Divider sx={{ mx: 2 }} />
        <Box sx={{ p: 2 }}>
          <Typography variant="subtitle2">Administrador</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Painel de gestão
          </Typography>
          <form action={logout}>
            <Button type="submit" fullWidth variant="outlined" color="inherit" startIcon={<Logout />}>
              Sair
            </Button>
          </form>
        </Box>
      </Box>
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
          <Typography variant="h6" component="div" sx={{ flexGrow: 1, fontWeight: 700, letterSpacing: 0.3 }}>
            Mega Patos Magalhães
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

      {/* minWidth: 0 — sem isso, conteúdo com largura intrínseca (ex.: Tabs scrollable) estica a página no mobile */}
      <Box component="main" sx={{ flexGrow: 1, minWidth: 0, p: { xs: 2, md: 3 }, bgcolor: 'background.default', minHeight: '100vh' }}>
        <Toolbar />
        {children}
      </Box>
    </Box>
  );
}
