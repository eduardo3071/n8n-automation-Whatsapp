import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const fonte = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], variable: '--fonte' });

export const metadata: Metadata = {
  title: { default: 'Portal da Equipe · Essense', template: '%s · Portal Essense' },
  description: 'Pedidos do WhatsApp, regras, números e contatos da equipe Essense Imóveis.',
  robots: { index: false, follow: false }
};

export const viewport: Viewport = { themeColor: '#0B0B12', colorScheme: 'dark' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={fonte.variable}>
      <body>{children}</body>
    </html>
  );
}
