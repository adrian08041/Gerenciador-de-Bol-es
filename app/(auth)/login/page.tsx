'use client';

import { useActionState } from 'react';
import { login, type LoginState } from '@/lib/auth/actions';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import InputAdornment from '@mui/material/InputAdornment';
import Casino from '@mui/icons-material/Casino';
import AccountCircle from '@mui/icons-material/AccountCircle';
import Lock from '@mui/icons-material/Lock';

export default function LoginPage() {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(login, {});

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        position: 'relative',
        p: 2,
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(135deg, rgba(27,122,62,0.15) 0%, transparent 60%)',
          pointerEvents: 'none',
        }}
      />
      <Card sx={{ width: '100%', maxWidth: 420, position: 'relative' }}>
        <CardContent sx={{ p: 4 }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Box sx={{ display: 'inline-flex', bgcolor: 'primary.main', borderRadius: 3, p: 2, mb: 2 }}>
              <Casino sx={{ fontSize: 40, color: '#fff' }} />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 700 }} color="primary">
              Gerenciador de Bolões
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Área Administrativa
            </Typography>
          </Box>
          <form action={formAction}>
            <Stack spacing={2.5}>
              {state.erro && <Alert severity="error">{state.erro}</Alert>}
              <TextField
                name="email"
                type="email"
                label="E-mail"
                required
                autoFocus
                fullWidth
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <AccountCircle color="action" />
                      </InputAdornment>
                    ),
                  },
                }}
              />
              <TextField
                name="senha"
                type="password"
                label="Senha"
                required
                fullWidth
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Lock color="action" />
                      </InputAdornment>
                    ),
                  },
                }}
              />
              <Button type="submit" variant="contained" size="large" fullWidth disabled={pending}>
                {pending ? 'Entrando…' : 'Entrar'}
              </Button>
            </Stack>
          </form>
        </CardContent>
      </Card>
    </Box>
  );
}
