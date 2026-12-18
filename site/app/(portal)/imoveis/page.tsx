import type { Metadata } from 'next';
import Link from 'next/link';
import CopiarFotosKenlo from '@/components/CopiarFotosKenlo';
import ImoveisLista from '@/components/ImoveisLista';
import { SITE_PUBLICO, listarImoveis, siteApi, usaSiteApi } from '@/lib/imoveis-site';

export const metadata: Metadata = { title: 'Imóveis do site' };
// A cópia das fotos do Kenlo roda em lotes de ~40 s.
export const maxDuration = 60;

type SituacaoFotos = { fotosNoGoogle: number; equipeNoGoogle: number; fotosCopiadas: number; publicadosPendentes: number };

const SITUACOES = [
  { v: 'todos', nome: 'Todos' },
  { v: 'publicados', nome: 'No site' },
  { v: 'fora', nome: 'Fora do site' },
  { v: 'destaques', nome: 'Destaques' }
];

export default async function ImoveisPage({ searchParams }: { searchParams: Promise<{ q?: string; situacao?: string; pagina?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? '').slice(0, 100);
  const situacao = SITUACOES.some((s) => s.v === sp.situacao) ? sp.situacao! : 'todos';
  const pagina = Math.max(1, Number(sp.pagina) || 1);
  let dados: Awaited<ReturnType<typeof listarImoveis>> | null = null;
  let erro = '';
  let fotosKenlo: SituacaoFotos | null = null;
  if (usaSiteApi) {
    fotosKenlo = await siteApi<SituacaoFotos>('/admin/fotos/copiar-kenlo').catch(() => null);
    try {
      dados = await listarImoveis({ q, situacao, pagina });
    } catch (e) {
      erro = e instanceof Error ? e.message : 'Erro ao carregar.';
    }
  }
  const link = (mud: Record<string, string | number>) => {
    const p = new URLSearchParams({ ...(q ? { q } : {}), ...(situacao !== 'todos' ? { situacao } : {}) });
    for (const [k, v] of Object.entries(mud)) v ? p.set(k, String(v)) : p.delete(k);
    const s = p.toString();
    return `/imoveis${s ? `?${s}` : ''}`;
  };

  return (
    <div className="pilha">
      <header className="imv-topo">
        <div>
          <h1>Imóveis do site</h1>
          <p className="muted">
            O que aparece em <a href={SITE_PUBLICO} target="_blank" rel="noreferrer" className="link-seta">{SITE_PUBLICO.replace(/^https?:\/\//, '')}</a>. Vendeu ou alugou? Clique em <b>Tirar do site</b>: o anúncio sai na hora e não é apagado.
          </p>
        </div>
        {usaSiteApi && <Link href="/imoveis/novo" className="btn">+ Novo imóvel</Link>}
      </header>

      {!usaSiteApi ? (
        <div className="card erro-card">
          <b>Falta ligar o portal à API do site.</b>
          <p>Na Vercel do portal, crie <code>SITE_API_URL</code> (endereço da API do site) e <code>SITE_ADMIN_TOKEN</code> (o mesmo <code>ADMIN_API_TOKEN</code> da API) e faça Redeploy.</p>
        </div>
      ) : (
        <>
          {fotosKenlo && fotosKenlo.fotosNoGoogle + fotosKenlo.equipeNoGoogle > 0 && <CopiarFotosKenlo situacao={fotosKenlo} />}
          <form className="imv-filtros" action="/imoveis">
            <input name="q" defaultValue={q} placeholder="Código, bairro, cidade ou condomínio" aria-label="Buscar imóvel" />
            {situacao !== 'todos' && <input type="hidden" name="situacao" value={situacao} />}
            <button className="btn">Buscar</button>
          </form>
          <nav className="abas" aria-label="Situação">
            {SITUACOES.map((s) => (
              <Link key={s.v} href={link({ situacao: s.v === 'todos' ? '' : s.v, pagina: '' })} className={s.v === situacao ? 'aba ativa' : 'aba'}>
                {s.nome}
              </Link>
            ))}
          </nav>
          {erro ? (
            <div className="card erro-card"><b>Não deu para carregar os imóveis.</b><p>{erro}</p></div>
          ) : dados && dados.imoveis.length ? (
            <>
              <p className="muted pequeno">{dados.total} {dados.total === 1 ? 'imóvel' : 'imóveis'}</p>
              <ImoveisLista imoveis={dados.imoveis} site={SITE_PUBLICO} />
              {dados.paginas > 1 && (
                <nav className="imv-paginas" aria-label="Páginas">
                  {pagina > 1 && <Link href={link({ pagina: pagina - 1 })} className="aba">← Anteriores</Link>}
                  <span className="muted">Página {dados.pagina} de {dados.paginas}</span>
                  {pagina < dados.paginas && <Link href={link({ pagina: pagina + 1 })} className="aba">Próximos →</Link>}
                </nav>
              )}
            </>
          ) : (
            <p className="card vazio">Nenhum imóvel encontrado.</p>
          )}
        </>
      )}
    </div>
  );
}
