import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';

export default function HomePage() {
  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
        <Typography variant="h4" component="h1">
          Gerenciador de Bolões
        </Typography>
        <Typography color="text.secondary">
          Fundação instalada. Motor do bolão em construção.
        </Typography>
        <Button variant="contained">Começar</Button>
      </Stack>
    </Container>
  );
}
