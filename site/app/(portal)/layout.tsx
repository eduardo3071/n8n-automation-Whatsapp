import Link from 'next/link';
import Nav from '@/components/Nav';
import { sair } from '@/app/login/actions';
import { listarPedidos, modoDemonstracao } from '@/lib/n8n';

export const dynamic = 'force-dynamic';

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  let abertos = 0;
  try {
    abertos = (await listarPedidos()).filter((p) => p.status === 'aberto').length;
  } catch {
    // a página mostra o erro; o menu segue funcionando
  }
  return (
    <div className="app">
      <aside className="lateral">
        <Link href="/" className="marca">
          <img src="/marca/logo-horizontal-claro.png" alt="Essense Negócios Imobiliários" className="marca-img" width={190} height={41} />
          <img src="/marca/chaves-dourado.png" alt="Essense" className="marca-mini" width={34} height={30} />
          <small>Portal da Equipe</small>
        </Link>
        <Nav abertos={abertos} />
        <form action={sair} className="sair">
          <button className="btn-texto">Sair</button>
        </form>
      </aside>
      <main className="conteudo">
        {modoDemonstracao && (
          <p className="faixa-demo">
            <b>Modo demonstração:</b> dados de exemplo. Configure <code>N8N_API_URL</code> e <code>N8N_API_TOKEN</code> na Vercel para ver os pedidos reais.
          </p>
        )}
        {children}
      </main>
    </div>
  );
}
