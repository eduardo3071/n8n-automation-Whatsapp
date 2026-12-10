'use client';

import { useActionState } from 'react';
import { entrar, type EstadoLogin } from './actions';

export default function LoginPage() {
  const [estado, acao, enviando] = useActionState<EstadoLogin, FormData>(entrar, {});
  return (
    <main className="login">
      <form action={acao} className="login-card">
        <img src="/marca/logo-vertical.png" alt="Essense Negócios Imobiliários" className="login-logo" width={200} height={115} />
        <h1>Portal da Equipe</h1>
        <p className="muted">Essense Imóveis · Locação, Vendas, Financiamento e Atendimento</p>
        <label htmlFor="senha">Senha da equipe</label>
        <input id="senha" name="senha" type="password" autoComplete="current-password" required autoFocus />
        {estado.erro && <p className="erro" role="alert">{estado.erro}</p>}
        <button className="btn btn-grande" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </main>
  );
}
