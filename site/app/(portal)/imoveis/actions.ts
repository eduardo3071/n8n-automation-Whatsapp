'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { SESSION_COOKIE, isValidSession } from '@/lib/auth';
import { ErroSite, type ImovelSite, siteApi } from '@/lib/imoveis-site';

// Ações da aba "Imóveis do site". Cada mudança vai para a API do site, que avisa o site para atualizar na hora.

export type Salvo = { ok: true; imovel: ImovelSite } | { ok: false; erro: string; conflito?: ImovelSite };

async function comSessao<T>(fazer: () => Promise<T>): Promise<{ ok: true; r: T } | { ok: false; erro: string; conflito?: ImovelSite }> {
  if (!(await isValidSession((await cookies()).get(SESSION_COOKIE)?.value))) return { ok: false, erro: 'Sessão expirada. Entre de novo.' };
  try {
    const r = await fazer();
    revalidatePath('/imoveis');
    return { ok: true, r };
  } catch (e) {
    if (e instanceof ErroSite && e.status === 409 && e.corpo?.atual) return { ok: false, erro: e.message, conflito: e.corpo.atual as ImovelSite };
    return { ok: false, erro: e instanceof Error ? e.message : 'Erro ao salvar.' };
  }
}

const cod = (c: string) => encodeURIComponent(String(c ?? '').slice(0, 30));

/** Tirar do site / voltar ao site / destaque, direto da lista. */
export async function mudarSituacao(codigo: string, mudanca: { publicado?: boolean; destaque?: boolean }): Promise<Salvo> {
  const dados: Record<string, boolean> = {};
  if (typeof mudanca.publicado === 'boolean') dados.publicado = mudanca.publicado;
  if (typeof mudanca.destaque === 'boolean') dados.destaque = mudanca.destaque;
  const r = await comSessao(() => siteApi<ImovelSite>(`/admin/imoveis/${cod(codigo)}`, { method: 'PATCH', body: JSON.stringify(dados) }));
  return r.ok ? { ok: true, imovel: r.r } : r;
}

export async function salvarImovel(codigo: string, dados: Partial<ImovelSite> & { versao: string }): Promise<Salvo> {
  const r = await comSessao(() => siteApi<ImovelSite>(`/admin/imoveis/${cod(codigo)}`, { method: 'PATCH', body: JSON.stringify(dados) }));
  if (r.ok) revalidatePath(`/imoveis/${codigo}`);
  return r.ok ? { ok: true, imovel: r.r } : r;
}

export async function criarImovel(dados: Partial<ImovelSite>): Promise<Salvo> {
  const r = await comSessao(() => siteApi<ImovelSite>('/admin/imoveis', { method: 'POST', body: JSON.stringify(dados) }));
  return r.ok ? { ok: true, imovel: r.r } : r;
}

export async function apagarImovel(codigo: string): Promise<{ ok: true } | { ok: false; erro: string }> {
  const r = await comSessao(() => siteApi(`/admin/imoveis/${cod(codigo)}`, { method: 'DELETE' }));
  return r.ok ? { ok: true } : { ok: false, erro: r.erro };
}

export type CopiaFotos = { equipe: number; imoveis: number; fotos: number; megabytes: number; falhas: { codigo: string; erro: string }[]; proximo: string | null };

/** Um lote da cópia das fotos do Google do Kenlo para o Supabase Storage (a página chama de novo até proximo vir null). */
export async function copiarFotosKenlo(depois: string): Promise<{ ok: true; r: CopiaFotos } | { ok: false; erro: string }> {
  // Sem revalidatePath: recarregar a página a cada lote esconderia o cartão no último lote.
  if (!(await isValidSession((await cookies()).get(SESSION_COOKIE)?.value))) return { ok: false, erro: 'Sessão expirada. Entre de novo.' };
  try {
    const q = depois ? `?depois=${encodeURIComponent(depois.slice(0, 30))}` : '';
    return { ok: true, r: await siteApi<CopiaFotos>(`/admin/fotos/copiar-kenlo${q}`, { method: 'POST' }) };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : 'Falhou.' };
  }
}
