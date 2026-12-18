import type { Metadata } from 'next';
import Organizacao from '@/components/Organizacao';
import OrganizacaoArvore from '@/components/OrganizacaoArvore';
import ErroApi from '@/components/ErroApi';
import { lerOrganizacao, modoDemonstracao } from '@/lib/n8n';
import { montarSecoes } from '@/lib/organizacao';
import { lerArvore, lerSugeridas, usaApi, type Sugeridas } from '@/lib/api';
import { acharPorSlugOuId, type NoPasta } from '@/lib/arvore';

export const metadata: Metadata = { title: 'Organização' };
export const dynamic = 'force-dynamic';

export default async function OrganizacaoPage({ searchParams }: { searchParams: Promise<{ pasta?: string }> }) {
  const { pasta } = await searchParams;
  let erro = '';
  let registros: Awaited<ReturnType<typeof lerOrganizacao>> = [];
  let raizes: NoPasta[] = [];
  let sugeridas: Sugeridas | null = null;
  try {
    if (usaApi) {
      [raizes, sugeridas] = await Promise.all([lerArvore().then((r) => r.raizes), lerSugeridas().catch(() => null)]);
    }
    else registros = await lerOrganizacao();
  } catch (e) {
    erro = e instanceof Error ? e.message : 'Erro ao carregar.';
  }
  return (
    <div className="pilha">
      <header>
        <h1>Organização da Essense</h1>
        <p className="muted">
          {usaApi
            ? 'Pastas e subpastas do atendimento: o que o assistente do WhatsApp sabe, quem responde cada assunto e as informações internas da equipe.'
            : 'Quem cuida de quê, ramais, para onde encaminhar cada cliente, régua de cobrança, taxas e horários. A coordenação edita aqui e toda a equipe consulta.'}
        </p>
      </header>
      {erro ? (
        <ErroApi titulo="Não consegui carregar a organização" mensagem={erro} />
      ) : usaApi ? (
        <OrganizacaoArvore inicial={raizes} foco={acharPorSlugOuId(raizes, pasta)?.id} sugeridas={sugeridas} />
      ) : (
        <>
          <p className="aviso pequeno" style={{ '--cor': 'var(--cobre)' } as React.CSSProperties}>
            Versão antiga: a nova versão em pastas aparece quando <code>PORTAL_API_URL</code> e <code>PORTAL_API_TOKEN</code> estão nas variáveis deste
            projeto na Vercel (ambiente Production) e um novo deploy é feito. Diagnóstico em <a href="/estado" className="org-link">/estado</a>.
          </p>
        <Organizacao inicial={montarSecoes(registros)} demonstracao={modoDemonstracao} />
        </>
      )}
    </div>
  );
}
