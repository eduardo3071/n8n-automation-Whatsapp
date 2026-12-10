import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Portal da Equipe · Essense', template: '%s · Portal Essense' },
  description: 'Pedidos do WhatsApp, regras, números e contatos da equipe Essense Imóveis.',
  robots: { index: false, follow: false }
};

export const viewport: Viewport = { themeColor: '#0B3D34', colorScheme: 'light' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
