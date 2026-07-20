import type { Metadata } from 'next';
import ThemeRegistry from '@/lib/registry/ThemeRegistry';

export const metadata: Metadata = {
  title: 'Gerenciador de Bolões',
  description: 'Gestão de bolões da Mega-Sena',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <ThemeRegistry>{children}</ThemeRegistry>
      </body>
    </html>
  );
}
