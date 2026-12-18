import 'server-only';

// API do site público (repositório site-essense-imoveis, pasta backend/).
// Com SITE_API_URL e SITE_ADMIN_TOKEN na Vercel do portal, a aba "Imóveis do site" edita os anúncios.
// O token fica só no servidor; o navegador nunca o vê.

const BASE = (process.env.SITE_API_URL ?? '').replace(/\/+$/, '');
const TOKEN = process.env.SITE_ADMIN_TOKEN ?? '';
export const usaSiteApi = Boolean(BASE && TOKEN);
export const SITE_PUBLICO = (process.env.SITE_PUBLICO_URL ?? 'https://essenseimoveis.vercel.app').replace(/\/+$/, '');

export type Foto = { g: string; m: string; legenda: string };
export type ImovelSite = {
  codigo: string;
  slug: string;
  titulo: string;
  tipo: string;
  categoria: string;
  finalidade: 'venda' | 'locacao' | 'ambos';
  valorVenda: number;
  valorLocacao: number;
  condominio: number;
  iptu: number;
  cidade: string;
  bairro: string;
  uf: string;
  empreendimento: string;
  areaUtil: number;
  areaTotal: number;
  quartos: number;
  suites: number;
  banheiros: number;
  vagas: number;
  descricao: string;
  caracteristicas: string[];
  aceitaFinanciamento: boolean;
  aceitaPermuta: boolean;
  fgts: boolean;
  destaque: boolean;
  fotos: Foto[];
  corretor: { nome: string; creci: string } | null;
  publicado: boolean;
  atualizadoEm: string;
  criadoEm: string;
  versao: string;
  url?: string;
};
export type ItemLista = Pick<ImovelSite, 'codigo' | 'titulo' | 'tipo' | 'finalidade' | 'bairro' | 'cidade' | 'empreendimento' | 'valorVenda' | 'valorLocacao' | 'publicado' | 'destaque' | 'quartos' | 'versao'> & {
  capa: string;
  totalFotos: number;
  url: string;
};
export type Opcoes = {
  tipos: string[];
  categorias: string[];
  finalidades: string[];
  cidades: string[];
  bairros: Record<string, string[]>;
  caracteristicas: string[];
  empreendimentos: string[];
  corretores: { nome: string; creci: string }[];
};

export class ErroSite extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly corpo: Record<string, unknown> | null
  ) {
    super(message);
  }
}

export async function siteApi<T>(caminho: string, init: RequestInit = {}): Promise<T> {
  if (!usaSiteApi) throw new ErroSite('Configure SITE_API_URL e SITE_ADMIN_TOKEN na Vercel do portal.', 0, null);
  const res = await fetch(`${BASE}${caminho}`, {
    ...init,
    headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json', ...(typeof init.body === 'string' ? { 'Content-Type': 'application/json' } : {}), ...init.headers },
    cache: 'no-store',
    signal: AbortSignal.timeout(45_000)
  });
  const texto = await res.text();
  let corpo: Record<string, unknown> | null = null;
  try {
    corpo = texto ? (JSON.parse(texto) as Record<string, unknown>) : null;
  } catch {
    corpo = null;
  }
  if (!res.ok) {
    const m = corpo?.message;
    const msg = typeof m === 'string' ? m : Array.isArray(m) ? m.join(' ') : `A API do site respondeu ${res.status}.`;
    throw new ErroSite(res.status === 401 ? 'A API do site recusou o token: confira SITE_ADMIN_TOKEN na Vercel do portal.' : msg, res.status, corpo);
  }
  return corpo as T;
}

export const listarImoveis = (p: { q?: string; situacao?: string; pagina?: number }) => {
  const qs = new URLSearchParams();
  if (p.q) qs.set('q', p.q);
  if (p.situacao) qs.set('situacao', p.situacao);
  if (p.pagina && p.pagina > 1) qs.set('pagina', String(p.pagina));
  return siteApi<{ total: number; pagina: number; paginas: number; imoveis: ItemLista[] }>(`/admin/imoveis?${qs}`);
};
export const lerImovel = (codigo: string) => siteApi<ImovelSite>(`/admin/imoveis/${encodeURIComponent(codigo)}`);
export const lerOpcoes = () => siteApi<Opcoes>('/admin/opcoes');

/** Miniatura que carrega rápido (fotos antigas do Kenlo aceitam tamanho na URL). */
export const miniatura = (url: string, w = 320, h = 240) => (/googleusercontent\.com/.test(url) ? url.replace(/=w\d+-h\d+$/, `=w${w}-h${h}`) : url);
