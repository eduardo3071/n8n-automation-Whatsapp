import { NextResponse } from 'next/server';

// Diagnóstico público e sem segredos: só diz se as variáveis existem e se a API responde.
export const dynamic = 'force-dynamic';

export async function GET() {
  const url = (process.env.PORTAL_API_URL ?? '').trim().replace(/\/+$/, '');
  const token = process.env.PORTAL_API_TOKEN ?? '';
  let api = 'sem PORTAL_API_URL';
  if (url) {
    try {
      const saude = await fetch(`${url}/saude`, { cache: 'no-store', signal: AbortSignal.timeout(15_000) });
      const corpo = await saude.text();
      if (!saude.ok) api = `respondeu ${saude.status}${corpo.includes('Vercel Authentication') ? ' (protegida por Vercel Authentication: use o domínio de produção)' : ''}`;
      else {
        const s = JSON.parse(corpo) as { banco?: string };
        const teste = token ? await fetch(`${url}/pastas`, { headers: { 'X-Portal-Token': token }, cache: 'no-store', signal: AbortSignal.timeout(20_000) }) : null;
        api = `ok, banco: ${s.banco ?? '?'}; token ${!teste ? 'ausente' : teste.ok ? 'aceito' : `recusado (${teste.status})`}`;
      }
    } catch (e) {
      api = `não respondeu (${e instanceof Error ? e.message : 'erro'})`;
    }
  }
  // Aba "Imóveis do site"
  const siteUrl = (process.env.SITE_API_URL ?? '').trim().replace(/\/+$/, '');
  const siteToken = process.env.SITE_ADMIN_TOKEN ?? '';
  let siteApi = 'sem SITE_API_URL';
  if (siteUrl) {
    try {
      const r = siteToken ? await fetch(`${siteUrl}/admin/opcoes`, { headers: { Authorization: `Bearer ${siteToken}` }, cache: 'no-store', signal: AbortSignal.timeout(20_000) }) : null;
      siteApi = !r ? 'sem SITE_ADMIN_TOKEN' : r.ok ? 'ok; token aceito' : `token recusado ou erro (${r.status})`;
    } catch (e) {
      siteApi = `não respondeu (${e instanceof Error ? e.message : 'erro'})`;
    }
  }
  return NextResponse.json({
    PORTAL_API_URL: url ? `definida (${new URL(url.startsWith('http') ? url : `https://${url}`).host})` : 'não definida',
    PORTAL_API_TOKEN: token ? 'definido' : 'não definido',
    api,
    SITE_API_URL: siteUrl ? `definida (${new URL(siteUrl.startsWith('http') ? siteUrl : `https://${siteUrl}`).host})` : 'não definida',
    api_do_site: siteApi,
    versao: (process.env.VERCEL_GIT_COMMIT_SHA ?? 'local').slice(0, 7)
  });
}
