import type { Metadata } from 'next';
import ErroApi from '@/components/ErroApi';
import PedidosBoard from '@/components/PedidosBoard';
import { listarPedidos, modoDemonstracao } from '@/lib/n8n';
import type { Pedido } from '@/lib/pedidos';

export const metadata: Metadata = { title: 'Pedidos do WhatsApp' };

export default async function PedidosPage({ searchParams }: { searchParams: Promise<{ status?: string; abrir?: string }> }) {
  const { status, abrir } = await searchParams;
  let pedidos: Pedido[] = [];
  let erro = '';
  try {
    pedidos = await listarPedidos();
  } catch (e) {
    erro = e instanceof Error ? e.message : 'Erro desconhecido.';
  }
  return (
    <div className="pilha">
      <header>
        <h1>Pedidos do WhatsApp</h1>
        <p className="muted">Registrados pelo assistente de Locação quando o cliente precisa de uma pessoa. Atualize o status para a equipe saber quem está cuidando.</p>
      </header>
      {erro ? (
        <ErroApi mensagem={erro} />
      ) : (
        <PedidosBoard pedidos={pedidos} statusInicial={status} abrirId={Number(abrir) || undefined} demo={modoDemonstracao} />
      )}
    </div>
  );
}
