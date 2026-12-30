import 'server-only';
import { normalizaStatus, type Pedido } from './pedidos';
import type { Registro } from './organizacao';
import type { Registro as RegistroMensagem } from './mensagens';
import type { RegistroSemana } from './financiamento';
import * as banco from './supabase';

// Dados do portal. Com SUPABASE_URL e SUPABASE_SECRET_KEY na Vercel, tudo é lido e gravado no Supabase
// (lib/supabase.ts). Sem elas, usa o workflow "API Portal da Equipe Essense" no n8n (modo antigo).
// O botão "Atualizar agora" dos indicadores continua chamando o n8n, que busca os dados no Banco Central.
// Os tokens ficam só no servidor (variáveis da Vercel); o navegador nunca os vê.

const BASE = process.env.N8N_API_URL?.replace(/\/+$/, '');
const HEADER = process.env.N8N_API_HEADER || 'X-Portal-Token';
const TOKEN = process.env.N8N_API_TOKEN || '';

export const modoDemonstracao = !BASE && !banco.usaSupabase;

function headers(): HeadersInit {
  return { [HEADER]: TOKEN, 'Content-Type': 'application/json', Accept: 'application/json' };
}

function paraPedido(r: Record<string, unknown>): Pedido {
  const s = (k: string) => (r[k] == null ? '' : String(r[k]));
  return {
    id: Number(r.id),
    telefone: s('telefone'),
    nome: s('nome'),
    cpf: s('cpf'),
    assunto: s('assunto').toLowerCase(),
    resumo: s('resumo'),
    resumoIa: s('resumoIa') || s('resumo_ia'),
    status: normalizaStatus(s('status')),
    responsavel: s('responsavel'),
    observacao: s('observacao'),
    createdAt: s('createdAt'),
    updatedAt: s('updatedAt')
  };
}

export async function listarPedidos(): Promise<Pedido[]> {
  if (banco.usaSupabase) return banco.listarPedidos();
  if (!BASE) return demo();
  const res = await fetch(`${BASE}/pedidos`, { headers: headers(), cache: 'no-store' });
  if (!res.ok) throw new Error(`O n8n respondeu ${res.status} ao listar os pedidos.`);
  const text = await res.text();
  const data: unknown = text ? JSON.parse(text) : [];
  const rows = Array.isArray(data) ? data : [data];
  return rows
    .filter((r): r is Record<string, unknown> => !!r && typeof r === 'object' && 'id' in r)
    .map(paraPedido)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function atualizarPedido(input: { id: number; status: string; responsavel: string; observacao: string }) {
  if (banco.usaSupabase) return banco.atualizarPedido(input);
  if (!BASE) throw new Error('Modo demonstração: configure N8N_API_URL para salvar.');
  const res = await fetch(`${BASE}/atualizar`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(input),
    cache: 'no-store'
  });
  if (!res.ok) throw new Error(`O n8n respondeu ${res.status} ao salvar.`);
}

// Dados fictícios para ver o portal funcionando antes de ligar o n8n.
function demo(): Pedido[] {
  const agora = Date.now();
  const h = (horas: number) => new Date(agora - horas * 3600_000).toISOString();
  const base = [
    ['Mariana Souza', 'boleto', 'Pediu a 2ª via do boleto de dezembro.', 'aberto', '', 2],
    ['Carlos Pereira', 'manutencao', 'Vazamento embaixo da pia da cozinha, mandou foto.', 'em andamento', 'Ana', 5],
    ['Juliana Lima', 'interesse', 'Quer alugar apartamento de 2 quartos, perguntou sobre seguro fiança.', 'aberto', '', 9],
    ['Roberto Alves', 'rescisao', 'Vai sair do imóvel em fevereiro, contrato com 14 meses.', 'aberto', '', 26],
    ['Fernanda Costa', 'boleto', 'Boleto não chegou no e-mail.', 'concluido', 'Bruno', 30],
    ['Paulo Henrique', 'manutencao', 'Chuveiro queimou (resistência).', 'concluido', 'Ana', 50],
    ['Aline Martins', 'outro', 'Quer falar com um atendente sobre reajuste.', 'em andamento', 'Bruno', 75],
    ['Tiago Ramos', 'interesse', 'Procura sala comercial, prazo de 36 meses.', 'aberto', '', 98],
    ['Beatriz Nogueira', 'boleto', 'Pagou atrasado e quer saber o valor da multa.', 'concluido', 'Ana', 140],
    ['Lucas Ferreira', 'manutencao', 'Infiltração no teto do banheiro.', 'em andamento', 'Carla', 190]
  ] as const;
  return base.map(([nome, assunto, resumo, status, responsavel, horas], i) => ({
    id: i + 1,
    telefone: `55119${String(81234567 + i * 1111).padStart(8, '0')}`,
    nome,
    cpf: '',
    assunto,
    resumo,
    resumoIa: i === 0 ? 'Quer: 2ª via do boleto de dezembro.\nJá informou: nome completo; o boleto não chegou no e-mail.\nHistórico: primeiro contato.\nPróximo passo: enviar a 2ª via pelo WhatsApp e conferir o e-mail cadastrado.' : '',
    status,
    responsavel,
    observacao: '',
    createdAt: h(horas),
    updatedAt: h(horas)
  }));
}

// ---------- Organização interna (aba "Organização") ----------

export async function lerOrganizacao(): Promise<Registro[]> {
  if (banco.usaSupabase) return banco.lerOrganizacao();
  if (!BASE) return [];
  const res = await fetch(`${BASE}/organizacao`, { headers: headers(), cache: 'no-store' });
  if (!res.ok) throw new Error(`O n8n respondeu ${res.status} ao ler a organização.`);
  const text = await res.text();
  const data: unknown = text ? JSON.parse(text) : [];
  const rows = Array.isArray(data) ? data : [data];
  return rows
    .filter((r): r is Record<string, unknown> => !!r && typeof r === 'object' && typeof (r as Record<string, unknown>).secao === 'string')
    .map((r) => ({
      secao: String(r.secao),
      conteudo: String(r.conteudo ?? ''),
      editadoPor: String(r.editadoPor ?? ''),
      updatedAt: String(r.updatedAt ?? r.createdAt ?? '')
    }));
}

export async function gravarSecao(input: { secao: string; conteudo: string; editadoPor: string }) {
  if (banco.usaSupabase) return banco.gravarSecao(input);
  if (!BASE) throw new Error('Modo demonstração: configure N8N_API_URL e N8N_API_TOKEN na Vercel para salvar.');
  const res = await fetch(`${BASE}/organizacao-salvar`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(input),
    cache: 'no-store'
  });
  if (!res.ok) throw new Error(`O n8n respondeu ${res.status} ao salvar.`);
}

// ---------- Mensagens do WhatsApp (aba "Mensagens") ----------

function linhas(text: string): Record<string, unknown>[] {
  const data: unknown = text ? JSON.parse(text) : [];
  const rows = Array.isArray(data) ? data : [data];
  return rows.filter((r): r is Record<string, unknown> => !!r && typeof r === 'object');
}

export async function lerMensagens(): Promise<RegistroMensagem[]> {
  if (banco.usaSupabase) return banco.lerMensagens();
  if (!BASE) return [];
  const res = await fetch(`${BASE}/mensagens`, { headers: headers(), cache: 'no-store' });
  if (!res.ok) throw new Error(`O n8n respondeu ${res.status} ao ler as mensagens.`);
  return linhas(await res.text())
    .filter((r) => typeof r.setor === 'string')
    .map((r) => ({
      setor: String(r.setor),
      mensagem1: String(r.mensagem1 ?? ''),
      mensagem2: String(r.mensagem2 ?? ''),
      editadoPor: String(r.editadoPor ?? ''),
      updatedAt: String(r.updatedAt ?? r.createdAt ?? '')
    }));
}

export async function gravarMensagens(input: { setor: string; mensagem1: string; mensagem2: string; editadoPor: string }) {
  if (banco.usaSupabase) return banco.gravarMensagens(input);
  if (!BASE) throw new Error('Modo demonstração: configure N8N_API_URL e N8N_API_TOKEN na Vercel para salvar.');
  const res = await fetch(`${BASE}/mensagens-salvar`, { method: 'POST', headers: headers(), body: JSON.stringify(input), cache: 'no-store' });
  if (!res.ok) throw new Error(`O n8n respondeu ${res.status} ao salvar.`);
}

// ---------- Indicadores de financiamento ----------

export async function lerFinanciamento(): Promise<RegistroSemana[]> {
  if (banco.usaSupabase) return banco.lerFinanciamento();
  if (!BASE) return [];
  const res = await fetch(`${BASE}/financiamento`, { headers: headers(), cache: 'no-store' });
  if (!res.ok) throw new Error(`O n8n respondeu ${res.status} ao ler os indicadores.`);
  return linhas(await res.text())
    .filter((r) => typeof r.dados === 'string')
    .map((r) => ({ referencia: String(r.referencia ?? ''), dados: String(r.dados), resumo: String(r.resumo ?? '') }));
}

/** Pede ao n8n para buscar os dados no Banco Central agora (leva uns 20 a 60 segundos). */
export async function atualizarFinanciamento() {
  if (!BASE) throw new Error('Modo demonstração: configure o n8n na Vercel para buscar os dados.');
  const res = await fetch(`${BASE}/financiamento-atualizar`, { method: 'POST', headers: headers(), body: '{}', cache: 'no-store', signal: AbortSignal.timeout(110_000) });
  if (!res.ok) throw new Error(`O n8n respondeu ${res.status} ao atualizar os indicadores.`);
}
