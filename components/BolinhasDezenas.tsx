import Box from '@mui/material/Box';

/**
 * Dezenas como bolinhas (verde = sorteada). Apresentacional puro (server-safe).
 * `sm` (22px, quadradinha) na lista de cartelas; `md` (32px, redonda) no regulamento.
 */
export default function BolinhasDezenas({
  dezenas,
  sorteadas,
  tamanho = 'sm',
}: {
  dezenas: number[];
  sorteadas: number[] | Set<number>;
  tamanho?: 'sm' | 'md';
}) {
  const set = sorteadas instanceof Set ? sorteadas : new Set(sorteadas);
  const dim = tamanho === 'md' ? 32 : 22;
  const raio = tamanho === 'md' ? '50%' : 1;
  const fonte = tamanho === 'md' ? '0.75rem' : '0.6rem';
  const gap = tamanho === 'md' ? 0.75 : 0.5;

  return (
    <Box sx={{ display: 'flex', gap, flexWrap: 'wrap' }}>
      {dezenas.map((d) => {
        const sorteada = set.has(d);
        return (
          <Box
            key={d}
            sx={{
              width: dim,
              height: dim,
              borderRadius: raio,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: fonte,
              fontWeight: 700,
              fontFamily: 'var(--font-roboto-mono), monospace',
              bgcolor: sorteada ? 'primary.main' : 'action.selected',
              color: sorteada ? '#fff' : 'text.secondary',
            }}
          >
            {d}
          </Box>
        );
      })}
    </Box>
  );
}
