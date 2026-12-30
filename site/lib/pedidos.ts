// Tipos e rótulos dos pedidos registrados pelo assistente do WhatsApp
// (tabela "Atendimentos Locacao" no n8n).

export type Pedido = {
  id: number;
  telefone: string;
  nome: string;
  cpf: string;
  assunto: string;
  resumo: string;
  /** Resumo da conversa escrito pela IA quando o pedido é criado. */
  resumoIa: string;
  status: string;
  responsavel: string;
  observacao: string;
  createdAt: string;
  updatedAt: string;
};

export const STATUS = [
  { id: 'aberto', nome: 'Aberto', cor: 'var(--amarelo)' },
  { id: 'em andamento', nome: 'Em andamento', cor: 'var(--andamento)' },
  { id: 'concluido', nome: 'Concluído', cor: 'var(--ok)' }
] as const;

export const ASSUNTOS: Record<string, { nome: string; emoji: string }> = {
  boleto: { nome: '2ª via de boleto', emoji: '🧾' },
  manutencao: { nome: 'Manutenção', emoji: '🛠️' },
  rescisao: { nome: 'Rescisão', emoji: '📦' },
  interesse: { nome: 'Quer alugar', emoji: '✨' },
  vendas: { nome: 'Vendas (WhatsApp)', emoji: '🏡' },
  financiamento: { nome: 'Financiamento (WhatsApp)', emoji: '💰' },
  atendimento: { nome: 'Atendimento geral (WhatsApp)', emoji: '🙋' },
  outro: { nome: 'Outro', emoji: '💬' }
};

export function normalizaStatus(s: string | undefined): string {
  const v = (s ?? '').trim().toLowerCase();
  if (v === 'concluído' || v === 'concluido' || v === 'fechado') return 'concluido';
  if (v === 'em andamento' || v === 'em_andamento' || v === 'andamento') return 'em andamento';
  return 'aberto';
}

export function nomeStatus(s: string): string {
  return STATUS.find((x) => x.id === s)?.nome ?? s;
}

export function assunto(a: string) {
  return ASSUNTOS[(a ?? '').toLowerCase()] ?? { nome: a || 'Outro', emoji: '💬' };
}

export function formataTelefone(t: string): string {
  const d = (t ?? '').replace(/\D/g, '');
  if (d.startsWith('55') && d.length >= 12) {
    const ddd = d.slice(2, 4);
    const num = d.slice(4);
    return `(${ddd}) ${num.slice(0, num.length - 4)}-${num.slice(-4)}`;
  }
  return d ? `+${d}` : '—';
}

export function tempoAtras(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diff)) return '';
  const min = Math.round(diff / 60000);
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? 'ontem' : `há ${d} dias`;
}
