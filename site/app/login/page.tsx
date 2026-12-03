'use client';

import { useActionState } from 'react';
import { entrar, type EstadoLogin } from './actions';

export default function LoginPage() {
  const [estado, acao, enviando] = useActionState<EstadoLogin, FormData>(entrar, {});
  return (
    <main className="login">
      <div className="login-bolhas" aria-hidden>
        <i style={{ background: 'var(--roxo)' }} />
        <i style={{ background: 'var(--rosa)' }} />
        <i style={{ background: 'var(--verde)' }} />
        <i style={{ background: 'var(--azul)' }} />
      </div>
      <form action={acao} className="login-card">
        <span className="marca-logo" aria-hidden>E</span>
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
