import type { Metadata } from 'next';
import ConectarWhatsApp from '@/components/ConectarWhatsApp';

export const metadata: Metadata = { title: 'Conectar WhatsApp' };

export default function ConectarWhatsAppPage() {
  const appId = process.env.NEXT_PUBLIC_META_APP_ID ?? '';
  const configId = process.env.NEXT_PUBLIC_META_CONFIG_ID ?? '';
  const versao = process.env.META_GRAPH_VERSION || 'v24.0';
  return (
    <div className="pilha">
      <header>
        <h1>Conectar WhatsApp</h1>
        <p className="muted">
          Liga o número do WhatsApp Business da Essense ao assistente, mantendo o app no celular (coexistência). Use uma vez, com o
          celular do número em mãos.
        </p>
      </header>
      {!appId || !configId ? (
        <div className="card erro-card">
          <h2>Falta configurar</h2>
          <p>
            Cadastre na Vercel <code>NEXT_PUBLIC_META_APP_ID</code>, <code>NEXT_PUBLIC_META_CONFIG_ID</code> e <code>META_APP_SECRET</code> e
            faça <i>Redeploy</i>.
          </p>
        </div>
      ) : (
        <ConectarWhatsApp appId={appId} configId={configId} versao={versao} />
      )}
    </div>
  );
}
