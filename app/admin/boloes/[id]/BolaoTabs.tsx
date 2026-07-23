'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';

export default function BolaoTabs({ id }: { id: string }) {
  const pathname = usePathname();
  const base = `/admin/boloes/${id}`;
  const valor = pathname.startsWith(`${base}/cartelas`)
    ? 'cartelas'
    : pathname.startsWith(`${base}/concursos`)
      ? 'concursos'
      : pathname.startsWith(`${base}/pagamentos`)
        ? 'pagamentos'
        : pathname.startsWith(`${base}/fechamento`)
          ? 'fechamento'
          : 'config';
  return (
    <Tabs
      value={valor}
      variant="scrollable"
      scrollButtons="auto"
      sx={{ borderBottom: 1, borderColor: 'divider' }}
    >
      <Tab label="Configuração" value="config" component={Link} href={base} />
      <Tab label="Cartelas" value="cartelas" component={Link} href={`${base}/cartelas`} />
      <Tab label="Concursos" value="concursos" component={Link} href={`${base}/concursos`} />
      <Tab label="Pagamentos" value="pagamentos" component={Link} href={`${base}/pagamentos`} />
      <Tab label="Fechamento" value="fechamento" component={Link} href={`${base}/fechamento`} />
    </Tabs>
  );
}
