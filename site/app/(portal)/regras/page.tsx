import type { Metadata } from 'next';
import Link from 'next/link';
import { REGRAS } from '@/content/regras';
import { SETORES, getSetor } from '@/lib/setores';

export const metadata: Metadata = { title: 'Base de regras' };

export default async function RegrasPage({ searchParams }: { searchParams: Promise<{ setor?: string }> }) {
  const setor = getSetor((await searchParams).setor);
  const regras = REGRAS[setor.id];
  return (
    <div className="pilha" style={{ '--cor': setor.cor } as React.CSSProperties}>
      <header>
        <h1>Base de regras</h1>
        <p className="muted">Consulta rápida das regras de cada setor.</p>
      </header>
      <nav className="abas" aria-label="Setor">
        {SETORES.map((s) => (
          <Link
            key={s.id}
            href={`/regras?setor=${s.id}`}
            className={s.id === setor.id ? 'aba ativa' : 'aba'}
            style={{ '--cor': s.cor } as React.CSSProperties}
            aria-current={s.id === setor.id ? 'page' : undefined}
          >
            {s.emoji} {s.nome}
          </Link>
        ))}
      </nav>

      <div className="regras-topo">
        <h2>{setor.emoji} {setor.nome}</h2>
        {regras.atualizadoEm && <span className="muted">Atualizado em {regras.atualizadoEm}</span>}
      </div>
      {regras.aviso && <p className="aviso">{regras.aviso}</p>}

      <div className="grade-regras">
        {regras.secoes.map((sec, i) => (
          <section key={sec.titulo} className="card regra">
            <h3><span className="regra-n">{String(i + 1).padStart(2, '0')}</span>{sec.titulo}</h3>
            <ul>
              {sec.itens.map((it, j) => (
                <li key={j}>
                  {it.titulo && <b>{it.titulo}: </b>}
                  {it.texto}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
