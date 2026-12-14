import type { Metadata } from 'next';
import MensagensEditor from '@/components/Mensagens';
import ErroApi from '@/components/ErroApi';
import { lerMensagens, modoDemonstracao } from '@/lib/n8n';
import { ehSetorMensagem, montarMensagens } from '@/lib/mensagens';

export const metadata: Metadata = { title: 'Mensagens do WhatsApp' };
export const dynamic = 'force-dynamic';

export default async function MensagensPage({ searchParams }: { searchParams: Promise<{ setor?: string }> }) {
  const { setor } = await searchParams;
  let erro = '';
  let registros: Awaited<ReturnType<typeof lerMensagens>> = [];
  try {
    registros = await lerMensagens();
  } catch (e) {
    erro = e instanceof Error ? e.message : 'Erro ao carregar.';
  }
  return (
    <div className="pilha">
      <header>
        <h1>Mensagens do WhatsApp</h1>
        <p className="muted">
          As duas primeiras mensagens que o cliente recebe em cada etapa. O que você salvar aqui o assistente passa a usar na próxima conversa, sem precisar
          mexer no n8n.
        </p>
      </header>
      {erro ? (
        <ErroApi titulo="Não consegui carregar as mensagens" mensagem={erro} />
      ) : (
        <MensagensEditor inicial={montarMensagens(registros)} demonstracao={modoDemonstracao} foco={ehSetorMensagem(setor) ? setor : undefined} />
      )}
    </div>
  );
}
