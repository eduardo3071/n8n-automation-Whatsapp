'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { SESSION_COOKIE, isValidSession } from '@/lib/auth';
import { gravarSecao, lerOrganizacao } from '@/lib/n8n';
import { ehSecaoId, limparConteudo, montarSecoes, type Conteudo, type Secao } from '@/lib/organizacao';

export type ResultadoSalvar =
  | { ok: true; secao: Secao }
  | { ok: false; erro: string; conflito?: Secao };

export async function salvarSecao(input: { id: string; conteudo: Conteudo; versao: string; editadoPor: string }): Promise<ResultadoSalvar> {
  if (!(await isValidSession((await cookies()).get(SESSION_COOKIE)?.value))) return { ok: false, erro: 'Sessão expirada. Entre de novo.' };
  if (!ehSecaoId(input.id)) return { ok: false, erro: 'Seção inválida.' };
  const nome = String(input.editadoPor ?? '').trim().slice(0, 60);
  if (!nome) return { ok: false, erro: 'Informe seu nome para salvar.' };
  const conteudo = limparConteudo(input.conteudo, input.id);
  if (!conteudo) return { ok: false, erro: 'Conteúdo inválido.' };

  try {
    // Evita apagar a edição de um colega: só salva se ninguém mudou a seção desde que ela foi aberta.
    const atual = montarSecoes(await lerOrganizacao()).find((s) => s.id === input.id)!;
    if (atual.versao !== (input.versao ?? '')) {
      return {
        ok: false,
        erro: `${atual.editadoPor || 'Outra pessoa'} alterou esta seção enquanto você editava. Veja a versão atual e refaça sua mudança.`,
        conflito: atual
      };
    }
    await gravarSecao({ secao: input.id, conteudo: JSON.stringify(conteudo), editadoPor: nome });
    const salva = montarSecoes(await lerOrganizacao()).find((s) => s.id === input.id)!;
    revalidatePath('/organizacao');
    return { ok: true, secao: salva };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : 'Erro ao salvar.' };
  }
}
