import type { Metadata } from 'next';
import MensagensEditor from '@/components/Mensagens';
import MensagensArvore from '@/components/MensagensArvore';
import ErroApi from '@/components/ErroApi';
import { lerMensagens, modoDemonstracao } from '@/lib/n8n';
import { ehSetorMensagem, montarMensagens } from '@/lib/mensagens';
import { lerArvore, usaApi } from '@/lib/api';
import { acharPorSlugOuId, type NoPasta } from '@/lib/arvore';

export const metadata: Metadata = { title: 'Mensagens do WhatsApp' };
export const dynamic = 'force-dynamic';

// Setores antigos (links da aba Regras) → pastas da árvore.
const SETOR_PARA_PASTA: Record<string, string> = { atendimento: 'inicio' };

export default async function MensagensPage({ searchParams }: { searchParams: Promise<{ setor?: string; pasta?: string }> }) {
  const { setor, pasta } = await searchParams;
  let erro = '';
  let registros: Awaited<ReturnType<typeof lerMensagens>> = [];
  let raizes: NoPasta[] = [];
  try {
    if (usaApi) raizes = (await lerArvore()).raizes;
    else registros = await lerMensagens();
  } catch (e) {
    erro = e instanceof Error ? e.message : 'Erro ao carregar.';
  }
  const foco = usaApi ? acharPorSlugOuId(raizes, pasta ?? (setor ? (SETOR_PARA_PASTA[setor] ?? setor) : undefined))?.id : undefined;
  return (
    <div className="pilha">
      <header>
        <h1>Mensagens do WhatsApp</h1>
        <p className="muted">
          {usaApi
            ? 'As mensagens que o cliente recebe ao entrar em cada pasta do atendimento. As pastas são as mesmas da aba Organização.'
            : 'As duas primeiras mensagens que o cliente recebe em cada etapa. O que você salvar aqui o assistente passa a usar na próxima conversa, sem precisar mexer no n8n.'}
        </p>
      </header>
      {erro ? (
        <ErroApi titulo="Não consegui carregar as mensagens" mensagem={erro} />
      ) : usaApi ? (
        <MensagensArvore inicial={raizes} foco={foco} />
      ) : (
        <>
          <p className="aviso pequeno" style={{ '--cor': 'var(--cobre)' } as React.CSSProperties}>
            Versão antiga: a nova versão em pastas aparece quando <code>PORTAL_API_URL</code> e <code>PORTAL_API_TOKEN</code> estão nas variáveis deste
            projeto na Vercel (ambiente Production) e um novo deploy é feito. Diagnóstico em <a href="/estado" className="org-link">/estado</a>.
          </p>
        <MensagensEditor inicial={montarMensagens(registros)} demonstracao={modoDemonstracao} foco={ehSetorMensagem(setor) ? setor : undefined} />
        </>
      )}
    </div>
  );
}
