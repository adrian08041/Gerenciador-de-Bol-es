import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import BolaoForm from '../BolaoForm';
import { criarBolao } from '@/lib/boloes/actions';

export default function NovoBolaoPage() {
  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1">
        Novo bolão
      </Typography>
      <BolaoForm action={criarBolao} submitLabel="Criar bolão" />
    </Stack>
  );
}
