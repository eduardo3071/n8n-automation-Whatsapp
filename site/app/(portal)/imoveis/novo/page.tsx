import type { Metadata } from 'next';
import Link from 'next/link';
import EditorImovel from '@/components/EditorImovel';
import { SITE_PUBLICO, lerOpcoes, usaSiteApi } from '@/lib/imoveis-site';

export const metadata: Metadata = { title: 'Novo imóvel' };

export default async function NovoImovelPage() {
  if (!usaSiteApi) return <p className="card erro-card">Configure SITE_API_URL e SITE_ADMIN_TOKEN na Vercel do portal.</p>;
  let opcoes;
  try {
    opcoes = await lerOpcoes();
  } catch (e) {
    return <div className="card erro-card"><b>Não deu para abrir o cadastro.</b><p>{e instanceof Error ? e.message : 'Erro.'}</p></div>;
  }
  return (
    <div className="pilha">
      <header>
        <Link href="/imoveis" className="link-seta">← Imóveis do site</Link>
        <h1>Novo imóvel</h1>
        <p className="muted">Preencha o básico e clique em <b>Cadastrar</b>. Na tela seguinte você adiciona as fotos.</p>
      </header>
      <EditorImovel inicial={null} opcoes={opcoes} site={SITE_PUBLICO} />
    </div>
  );
}
