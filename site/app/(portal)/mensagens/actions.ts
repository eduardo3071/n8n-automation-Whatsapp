'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { SESSION_COOKIE, isValidSession } from '@/lib/auth';
import { gravarMensagens, lerMensagens } from '@/lib/n8n';
import { ehSetorMensagem, limparTexto, montarMensagens, type Mensagens } from '@/lib/mensagens';

export type ResultadoMensagens = { ok: true; mensagens: Mensagens } | { ok: false; erro: string; conflito?: Mensagens };

export async function salvarMensagens(input: {
  setor: string;
  mensagem1: string;
  mensagem2: string;
  versao: string;
  editadoPor: string;
}): Promise<ResultadoMensagens> {
  if (!(await isValidSession((await cookies()).get(SESSION_COOKIE)?.value))) return { ok: false, erro: 'Sessão expirada. Entre de novo.' };
  if (!ehSetorMensagem(input.setor)) return { ok: false, erro: 'Setor inválido.' };
  const nome = String(input.editadoPor ?? '').trim().slice(0, 60);
  if (!nome) return { ok: false, erro: 'Informe seu nome para salvar.' };
  const mensagem1 = limparTexto(input.mensagem1);
  const mensagem2 = limparTexto(input.mensagem2);
  if (!mensagem1) return { ok: false, erro: 'A mensagem 1 não pode ficar vazia.' };

  try {
    const atual = montarMensagens(await lerMensagens()).find((m) => m.setor === input.setor)!;
    if (atual.versao !== (input.versao ?? '')) {
      return {
        ok: false,
        erro: `${atual.editadoPor || 'Outra pessoa'} alterou estas mensagens enquanto você editava. Veja a versão atual e refaça sua mudança.`,
        conflito: atual
      };
    }
    await gravarMensagens({ setor: input.setor, mensagem1, mensagem2, editadoPor: nome });
    const salva = montarMensagens(await lerMensagens()).find((m) => m.setor === input.setor)!;
    revalidatePath('/mensagens');
    revalidatePath('/regras');
    return { ok: true, mensagens: salva };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : 'Erro ao salvar.' };
  }
}
