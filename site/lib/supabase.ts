import 'server-only';
import { normalizaStatus, type Pedido } from './pedidos';
import type { Registro } from './organizacao';
import type { Registro as RegistroMensagem } from './mensagens';
import type { RegistroSemana } from './financiamento';

// Banco do portal no Supabase (projeto "n8n-whatsapp").
// A Secret key fica só no servidor (variáveis da Vercel); o navegador nunca a vê.
// As tabelas não têm acesso público: só este servidor e o n8n leem e gravam.

const URL_BASE = (process.env.SUPABASE_URL ?? '').replace(/\/+$/, '');
const CHAVE = process.env.SUPABASE_SECRET_KEY ?? '';
export const usaSupabase = Boolean(URL_BASE && CHAVE);

async function sb(caminho: string, init: RequestInit = {}) {
  const res = await fetch(`${URL_BASE}/rest/v1/${caminho}`, {
    ...init,
    headers: { apikey: CHAVE, 'Content-Type': 'application/json', Accept: 'application/json', ...init.headers },
    cache: 'no-store'
  });
  if (!res.ok) throw new Error(`O banco respondeu ${res.status} (${caminho.split('?')[0]}).`);
  const texto = await res.text();
  return texto ? (JSON.parse(texto) as Record<string, unknown>[]) : [];
}

const txt = (v: unknown) => (v == null ? '' : String(v));
const gravar = (tabela: string, chave: string, linha: Record<string, unknown>) =>
  sb(`${tabela}?on_conflict=${chave}`, {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(linha)
  });

// ---------- Pedidos ----------
export async function listarPedidos(): Promise<Pedido[]> {
  const rows = await sb('pedidos?select=*&order=created_at.desc&limit=1000');
  return rows.map((r) => ({
    id: Number(r.id),
    telefone: txt(r.telefone),
    nome: txt(r.nome),
    cpf: txt(r.cpf),
    assunto: txt(r.assunto).toLowerCase(),
    resumo: txt(r.resumo),
    resumoIa: txt(r.resumo_ia),
    status: normalizaStatus(txt(r.status)),
    responsavel: txt(r.responsavel),
    observacao: txt(r.observacao),
    createdAt: txt(r.created_at),
    updatedAt: txt(r.updated_at)
  }));
}

export async function atualizarPedido(input: { id: number; status: string; responsavel: string; observacao: string }) {
  await sb(`pedidos?id=eq.${Number(input.id)}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ status: input.status, responsavel: input.responsavel, observacao: input.observacao })
  });
}

// ---------- Organização ----------
export async function lerOrganizacao(): Promise<Registro[]> {
  const rows = await sb('organizacao?select=*');
  return rows.map((r) => ({ secao: txt(r.secao), conteudo: txt(r.conteudo), editadoPor: txt(r.editado_por), updatedAt: txt(r.updated_at) }));
}

export async function gravarSecao(input: { secao: string; conteudo: string; editadoPor: string }) {
  await gravar('organizacao', 'secao', { secao: input.secao, conteudo: input.conteudo, editado_por: input.editadoPor });
}

// ---------- Mensagens do WhatsApp ----------
export async function lerMensagens(): Promise<RegistroMensagem[]> {
  const rows = await sb('mensagens_whatsapp?select=*');
  return rows.map((r) => ({
    setor: txt(r.setor),
    mensagem1: txt(r.mensagem1),
    mensagem2: txt(r.mensagem2),
    editadoPor: txt(r.editado_por),
    updatedAt: txt(r.updated_at)
  }));
}

export async function gravarMensagens(input: { setor: string; mensagem1: string; mensagem2: string; editadoPor: string }) {
  await gravar('mensagens_whatsapp', 'setor', {
    setor: input.setor,
    mensagem1: input.mensagem1,
    mensagem2: input.mensagem2,
    editado_por: input.editadoPor
  });
}

// ---------- Indicadores de financiamento ----------
export async function lerFinanciamento(): Promise<RegistroSemana[]> {
  const rows = await sb('indicadores_financiamento?select=referencia,dados,resumo&order=referencia.desc&limit=60');
  return rows.map((r) => ({ referencia: txt(r.referencia), dados: txt(r.dados), resumo: txt(r.resumo) }));
}
