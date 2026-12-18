import type { Metadata } from 'next';
import Link from 'next/link';
import EditorImovel from '@/components/EditorImovel';
import { ErroSite, SITE_PUBLICO, lerImovel, lerOpcoes, usaSiteApi } from '@/lib/imoveis-site';

type Props = { params: Promise<{ codigo: string }>; searchParams: Promise<{ criado?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Imóvel ${decodeURIComponent((await params).codigo)}` };
}

export default async function EditarImovelPage({ params, searchParams }: Props) {
  const codigo = decodeURIComponent((await params).codigo);
  const { criado } = await searchParams;
  if (!usaSiteApi) return <p className="card erro-card">Configure SITE_API_URL e SITE_ADMIN_TOKEN na Vercel do portal.</p>;
  try {
    const [imovel, opcoes] = await Promise.all([lerImovel(codigo), lerOpcoes()]);
    return (
      <div className="pilha">
        <header>
          <Link href="/imoveis" className="link-seta">← Imóveis do site</Link>
          <h1>{imovel.codigo} · {imovel.tipo || 'Imóvel'} em {imovel.bairro || '—'}</h1>
          {criado && <p className="msg-ok">Cadastrado! Agora adicione as fotos e, quando estiver pronto, marque “Aparece no site”.</p>}
        </header>
        <EditorImovel key={imovel.codigo} inicial={imovel} opcoes={opcoes} site={SITE_PUBLICO} />
      </div>
    );
  } catch (e) {
    const msg = e instanceof ErroSite && e.status === 404 ? 'Esse imóvel não existe (pode ter sido apagado).' : e instanceof Error ? e.message : 'Erro.';
    return (
      <div className="pilha">
        <Link href="/imoveis" className="link-seta">← Imóveis do site</Link>
        <div className="card erro-card"><b>Não deu para abrir o imóvel {codigo}.</b><p>{msg}</p></div>
      </div>
    );
  }
}
