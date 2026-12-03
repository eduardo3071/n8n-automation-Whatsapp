'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SESSION_COOKIE, SESSION_MAX_AGE, safeEqual, sessionToken } from '@/lib/auth';

export type EstadoLogin = { erro?: string };

export async function entrar(_: EstadoLogin, form: FormData): Promise<EstadoLogin> {
  const senhaCorreta = process.env.SITE_PASSWORD;
  if (!senhaCorreta) return { erro: 'O portal ainda não tem senha configurada (SITE_PASSWORD na Vercel).' };

  const senha = String(form.get('senha') ?? '');
  if (!safeEqual(senha, senhaCorreta)) {
    await new Promise((r) => setTimeout(r, 700));
    return { erro: 'Senha incorreta. Confira com a coordenação.' };
  }

  (await cookies()).set(SESSION_COOKIE, await sessionToken(senhaCorreta), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE
  });
  redirect('/');
}

export async function sair() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect('/login');
}
