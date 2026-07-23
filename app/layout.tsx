import type { Metadata } from 'next';
import { Roboto, Roboto_Mono } from 'next/font/google';
import ThemeRegistry from '@/lib/registry/ThemeRegistry';

const roboto = Roboto({ weight: ['400', '500', '700'], subsets: ['latin'], display: 'swap', variable: '--font-roboto' });
const robotoMono = Roboto_Mono({ subsets: ['latin'], display: 'swap', variable: '--font-roboto-mono' });

export const metadata: Metadata = {
  title: 'Gerenciador de Bolões',
  description: 'Gestão de bolões da Mega-Sena',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${roboto.variable} ${robotoMono.variable}`}>
      <body>
        <ThemeRegistry>{children}</ThemeRegistry>
      </body>
    </html>
  );
}
