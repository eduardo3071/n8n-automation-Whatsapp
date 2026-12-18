'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { SESSION_COOKIE, isValidSession } from '@/lib/auth';
import * as api from '@/lib/api';
import type { NoPasta, Pasta } from '@/lib/arvore';

// Ações das abas Organização e Mensagens (árvore de pastas). Toda ação devolve a árvore atualizada.

export type Resultado = { ok: true; raizes: NoPasta[]; id?: string } | { ok: false; erro: string; conflito?: Pasta };

async function comSessao(nome: string, fazer: (autor: string) => Promise<string | void>): Promise<Resultado> {
  if (!(await isValidSession((await cookies()).get(SESSION_COOKIE)?.value))) return { ok: false, erro: 'Sessão expirada. Entre de novo.' };
  const autor = String(nome ?? '').trim().slice(0, 60);
  if (!autor) return { ok: false, erro: 'Informe seu nome no topo da página para salvar.' };
  try {
    const id = await fazer(autor);
    const { raizes } = await api.lerArvore();
    revalidatePath('/organizacao');
    revalidatePath('/mensagens');
    revalidatePath('/regras');
    return { ok: true, raizes, id: id || undefined };
  } catch (e) {
    if (e instanceof api.ErroApi && e.status === 409 && e.corpo?.atual) return { ok: false, erro: e.message, conflito: e.corpo.atual as Pasta };
    return { ok: false, erro: e instanceof Error ? e.message : 'Erro ao salvar.' };
  }
}

const CAMPOS = ['nome', 'icone', 'resumo', 'palavrasChave', 'responde', 'assunto', 'noMenu', 'visivelIa', 'conteudo', 'notas', 'tabela', 'lista', 'mensagem1', 'mensagem2'] as const;

export async function salvarPasta(input: { id: string; versao: string; editadoPor: string; dados: Partial<Pasta> }) {
  return comSessao(input.editadoPor, async (autor) => {
    const dados: Partial<Pasta> = {};
    for (const c of CAMPOS) if (input.dados[c] !== undefined) (dados as Record<string, unknown>)[c] = input.dados[c];
    await api.atualizarPasta(String(input.id), { ...dados, versao: String(input.versao ?? ''), editadoPor: autor });
  });
}

export async function novaPasta(input: { paiId: string; nome: string; editadoPor: string }) {
  return comSessao(input.editadoPor, async (autor) => (await api.criarPasta({ paiId: String(input.paiId), nome: String(input.nome ?? ''), editadoPor: autor })).id);
}

export async function moverPasta(input: { id: string; paiId: string; posicao: number; editadoPor: string }) {
  return comSessao(input.editadoPor, async (autor) => {
    await api.moverPasta(String(input.id), { paiId: String(input.paiId), posicao: Math.max(0, Math.floor(Number(input.posicao) || 0)), editadoPor: autor });
  });
}

export async function apagarPasta(input: { id: string; editadoPor: string }) {
  return comSessao(input.editadoPor, async () => {
    await api.excluirPasta(String(input.id));
  });
}

/** Cria as pastas sugeridas a partir da aba Regras (só as que faltam). */
export async function adicionarSugeridas(input: { editadoPor: string }) {
  return comSessao(input.editadoPor, async (autor) => {
    await api.completarSugeridas(autor);
  });
}

export async function verContextoIa(id: string): Promise<{ ok: true; contexto: string; tokens: number } | { ok: false; erro: string }> {
  if (!(await isValidSession((await cookies()).get(SESSION_COOKIE)?.value))) return { ok: false, erro: 'Sessão expirada. Entre de novo.' };
  try {
    return { ok: true, ...(await api.lerContextoIa(String(id))) };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : 'Erro ao carregar.' };
  }
}
