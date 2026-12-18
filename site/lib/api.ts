import 'server-only';
import type { NoPasta, Pasta } from './arvore';

// API do portal (NestJS + Prisma, pasta backend/ deste repositório).
// Com PORTAL_API_URL e PORTAL_API_TOKEN na Vercel, as abas Organização e Mensagens usam a árvore de pastas.
// O token fica só no servidor; o navegador nunca o vê.

const BASE = (process.env.PORTAL_API_URL ?? '').replace(/\/+$/, '');
const TOKEN = process.env.PORTAL_API_TOKEN ?? '';
export const usaApi = Boolean(BASE && TOKEN);

export class ErroApi extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly corpo: Record<string, unknown> | null
  ) {
    super(message);
  }
}

async function api<T>(caminho: string, init: RequestInit = {}): Promise<T> {
  if (!usaApi) throw new ErroApi('Configure PORTAL_API_URL e PORTAL_API_TOKEN na Vercel.', 0, null);
  const res = await fetch(`${BASE}${caminho}`, {
    ...init,
    headers: { 'X-Portal-Token': TOKEN, 'Content-Type': 'application/json', Accept: 'application/json', ...init.headers },
    cache: 'no-store',
    signal: AbortSignal.timeout(30_000)
  });
  const texto = await res.text();
  let corpo: Record<string, unknown> | null = null;
  try {
    corpo = texto ? (JSON.parse(texto) as Record<string, unknown>) : null;
  } catch {
    corpo = null;
  }
  if (!res.ok) {
    const msg = corpo && typeof corpo.message === 'string' ? corpo.message : `A API respondeu ${res.status} (${caminho.split('?')[0]}).`;
    throw new ErroApi(res.status === 401 ? 'A API recusou o token: confira PORTAL_API_TOKEN na Vercel.' : msg, res.status, corpo);
  }
  return corpo as T;
}

const corpo = (dados: unknown) => JSON.stringify(dados);

export const lerArvore = () => api<{ raizes: NoPasta[]; totalPastas: number }>('/pastas');

export const lerContextoIa = (id: string) =>
  api<{ ia: { contexto: string; tokens: number } }>(`/pastas/${encodeURIComponent(id)}`).then((r) => r.ia);

export const criarPasta = (dados: Partial<Pasta> & { paiId: string; editadoPor: string }) =>
  api<Pasta>('/pastas', { method: 'POST', body: corpo(dados) });

export const atualizarPasta = (id: string, dados: Partial<Pasta> & { editadoPor: string; versao: string }) =>
  api<Pasta>(`/pastas/${encodeURIComponent(id)}`, { method: 'PATCH', body: corpo(dados) });

export const moverPasta = (id: string, destino: { paiId: string; posicao: number; editadoPor: string }) =>
  api<{ ok: true }>(`/pastas/${encodeURIComponent(id)}/mover`, { method: 'POST', body: corpo(destino) });

export const excluirPasta = (id: string) => api<{ ok: true; excluidas: number }>(`/pastas/${encodeURIComponent(id)}`, { method: 'DELETE' });

export type Sugeridas = {
  total: number;
  pastas: { slug: string; nome: string; icone: string; dentroDe: string; equipe: boolean; interna: boolean }[];
  passamAoAssistente: string[];
};
export const lerSugeridas = () => api<Sugeridas>('/pastas/sugeridas');
export const completarSugeridas = (editadoPor: string) =>
  api<{ criadas: string[]; alteradas: string[] }>('/pastas/sugeridas', { method: 'POST', body: corpo({ editadoPor }) });
