'use server';

import { cookies } from 'next/headers';
import { SESSION_COOKIE, isValidSession } from '@/lib/auth';

// Conclui o "Embedded Signup" da Meta (coexistência do app WhatsApp Business):
// troca o código pelo token da empresa e liga a conta do WhatsApp ao app.
// O token é mostrado uma única vez para ser colado na credencial do n8n; não é guardado aqui.

const VERSAO = process.env.META_GRAPH_VERSION || 'v24.0';

export type Conexao = {
  ok: boolean;
  erro?: string;
  token?: string;
  wabaId?: string;
  phoneNumberId?: string;
  numero?: string;
  nome?: string;
  inscricao?: string;
};

async function graph(path: string, init?: RequestInit & { token?: string }) {
  const res = await fetch(`https://graph.facebook.com/${VERSAO}/${path}`, {
    ...init,
    headers: { ...(init?.token ? { Authorization: `Bearer ${init.token}` } : {}), 'Content-Type': 'application/json' },
    cache: 'no-store'
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `A Meta respondeu ${res.status}.`);
  return data;
}

export async function concluirConexao(input: { code: string; wabaId?: string; phoneNumberId?: string }): Promise<Conexao> {
  if (!(await isValidSession((await cookies()).get(SESSION_COOKIE)?.value))) return { ok: false, erro: 'Sessão expirada. Entre de novo.' };
  const appId = process.env.NEXT_PUBLIC_META_APP_ID;
  const secret = process.env.META_APP_SECRET;
  if (!appId || !secret) return { ok: false, erro: 'Faltam NEXT_PUBLIC_META_APP_ID ou META_APP_SECRET na Vercel.' };
  if (!input.code) return { ok: false, erro: 'A Meta não devolveu o código de autorização.' };

  try {
    const q = new URLSearchParams({ client_id: appId, client_secret: secret, code: input.code });
    const { access_token: token } = await graph(`oauth/access_token?${q}`);
    if (!token) throw new Error('A Meta não devolveu o token.');

    let wabaId = input.wabaId;
    let phoneNumberId = input.phoneNumberId;

    // Se a janela não informou os IDs, descobre pelo token.
    if (!wabaId) {
      const dbg = await graph(`debug_token?${new URLSearchParams({ input_token: token, access_token: `${appId}|${secret}` })}`);
      const escopo = (dbg?.data?.granular_scopes ?? []).find((s: { scope: string }) => s.scope === 'whatsapp_business_management');
      wabaId = escopo?.target_ids?.[0];
    }
    if (!wabaId) throw new Error('Não consegui identificar a conta do WhatsApp conectada.');

    let numero = '';
    let nome = '';
    const numeros = await graph(`${wabaId}/phone_numbers?fields=id,display_phone_number,verified_name`, { token });
    const lista: { id: string; display_phone_number: string; verified_name: string }[] = numeros?.data ?? [];
    const escolhido = lista.find((n) => n.id === phoneNumberId) ?? lista[0];
    if (escolhido) {
      phoneNumberId = escolhido.id;
      numero = escolhido.display_phone_number;
      nome = escolhido.verified_name;
    }

    // Liga a conta do WhatsApp ao app para os webhooks de mensagens chegarem ao n8n.
    const sub = await graph(`${wabaId}/subscribed_apps`, { method: 'POST', token });

    return { ok: true, token, wabaId, phoneNumberId, numero, nome, inscricao: sub?.success ? 'ok' : JSON.stringify(sub) };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : 'Erro ao concluir a conexão.' };
  }
}
