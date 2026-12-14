'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { SESSION_COOKIE, isValidSession } from '@/lib/auth';
import { atualizarFinanciamento, lerFinanciamento } from '@/lib/n8n';
import { montarSemanas, type Semana } from '@/lib/financiamento';

export async function buscarIndicadoresAgora(): Promise<{ ok: true; semanas: Semana[] } | { ok: false; erro: string }> {
  if (!(await isValidSession((await cookies()).get(SESSION_COOKIE)?.value))) return { ok: false, erro: 'Sessão expirada. Entre de novo.' };
  try {
    await atualizarFinanciamento();
    const semanas = montarSemanas(await lerFinanciamento());
    revalidatePath('/regras');
    return { ok: true, semanas };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erro ao atualizar.';
    return { ok: false, erro: /abort|timeout/i.test(msg) ? 'O Banco Central demorou para responder. Tente de novo em alguns minutos.' : msg };
  }
}
