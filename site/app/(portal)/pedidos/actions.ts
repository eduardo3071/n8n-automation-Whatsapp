'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { SESSION_COOKIE, isValidSession } from '@/lib/auth';
import { atualizarPedido } from '@/lib/n8n';
import { STATUS } from '@/lib/pedidos';

export type Resultado = { ok: boolean; erro?: string };

export async function salvarPedido(input: { id: number; status: string; responsavel: string; observacao: string }): Promise<Resultado> {
  if (!(await isValidSession((await cookies()).get(SESSION_COOKIE)?.value))) return { ok: false, erro: 'Sessão expirada. Entre de novo.' };
  if (!Number.isInteger(input.id) || input.id <= 0) return { ok: false, erro: 'Pedido inválido.' };
  if (!STATUS.some((s) => s.id === input.status)) return { ok: false, erro: 'Status inválido.' };
  try {
    await atualizarPedido({
      id: input.id,
      status: input.status,
      responsavel: input.responsavel.trim().slice(0, 80),
      observacao: input.observacao.trim().slice(0, 1000)
    });
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : 'Erro ao salvar.' };
  }
  revalidatePath('/', 'layout');
  return { ok: true };
}
