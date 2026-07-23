import Chip from '@mui/material/Chip';

const STATUS_LABEL: Record<string, string> = {
  RASCUNHO: 'Rascunho', ATIVO: 'Ativo', ENCERRADO: 'Encerrado',
};
const STATUS_COLOR: Record<string, 'default' | 'success' | 'secondary'> = {
  ATIVO: 'success', ENCERRADO: 'secondary', RASCUNHO: 'default',
};

export function StatusBolao({ status }: { status: string }) {
  return (
    <Chip
      label={STATUS_LABEL[status] ?? status}
      size="small"
      color={STATUS_COLOR[status] ?? 'default'}
    />
  );
}

export function StatusPagamento({ emDia }: { emDia: boolean }) {
  return (
    <Chip
      label={emDia ? 'Em dia' : 'Devendo'}
      size="small"
      color={emDia ? 'success' : 'error'}
      variant={emDia ? 'filled' : 'outlined'}
    />
  );
}
