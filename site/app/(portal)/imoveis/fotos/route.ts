import { cookies } from 'next/headers';
import { SESSION_COOKIE, isValidSession } from '@/lib/auth';
import { ErroSite, siteApi } from '@/lib/imoveis-site';

// Recebe uma foto já reduzida no navegador e repassa para a API do site (que guarda no Supabase Storage).
export async function POST(req: Request) {
  if (!(await isValidSession((await cookies()).get(SESSION_COOKIE)?.value))) return Response.json({ erro: 'Sessão expirada. Entre de novo.' }, { status: 401 });
  const tipo = (req.headers.get('content-type') ?? '').split(';')[0];
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(tipo)) return Response.json({ erro: 'Envie JPG, PNG ou WEBP.' }, { status: 400 });
  const corpo = await req.arrayBuffer();
  if (corpo.byteLength > 4 * 1024 * 1024) return Response.json({ erro: 'Foto grande demais (máximo 4 MB).' }, { status: 413 });
  const codigo = new URL(req.url).searchParams.get('codigo') ?? '';
  try {
    const r = await siteApi<{ url: string }>(`/admin/fotos?codigo=${encodeURIComponent(codigo.slice(0, 30))}`, {
      method: 'POST',
      headers: { 'Content-Type': tipo },
      body: corpo
    });
    return Response.json(r);
  } catch (e) {
    return Response.json({ erro: e instanceof Error ? e.message : 'Erro ao enviar.' }, { status: e instanceof ErroSite && e.status ? e.status : 500 });
  }
}
