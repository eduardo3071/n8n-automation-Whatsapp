import type { Metadata } from 'next';
import { CONTATOS, LINKS } from '@/content/links';
import { SETORES, getSetor } from '@/lib/setores';

export const metadata: Metadata = { title: 'Links e contatos' };

export default function LinksPage() {
  const grupos = [{ id: undefined, nome: 'Geral', emoji: '⭐', cor: 'var(--amarelo)' }, ...SETORES];
  return (
    <div className="pilha">
      <header>
        <h1>Links e contatos</h1>
        <p className="muted">Atalhos dos sistemas e quem procurar em cada setor. Itens “a preencher” ainda precisam do endereço.</p>
      </header>

      {grupos.map((g) => {
        const links = LINKS.filter((l) => l.setor === g.id);
        if (links.length === 0) return null;
        return (
          <section key={g.nome}>
            <h2 className="grupo" style={{ '--cor': g.cor } as React.CSSProperties}>{g.emoji} {g.nome}</h2>
            <div className="grade-links">
              {links.map((l) =>
                l.url ? (
                  <a key={l.nome} href={l.url} target="_blank" rel="noopener noreferrer" className="card link" style={{ '--cor': g.cor } as React.CSSProperties}>
                    <b>{l.nome} <span aria-hidden>↗</span></b>
                    <small>{l.descricao}</small>
                  </a>
                ) : (
                  <div key={l.nome} className="card link pendente">
                    <b>{l.nome}</b>
                    <small>{l.descricao}</small>
                    <span className="selo-pendente">a preencher</span>
                  </div>
                )
              )}
            </div>
          </section>
        );
      })}

      <section>
        <h2>Contatos internos</h2>
        <div className="grade-links">
          {CONTATOS.map((c, i) => {
            const s = getSetor(c.setor);
            return (
              <div key={i} className="card contato" style={{ '--cor': s.cor } as React.CSSProperties}>
                <span className="avatar" aria-hidden>{s.emoji}</span>
                <div>
                  <b>{c.nome}</b>
                  <small>{c.funcao}</small>
                  {c.telefone && <a href={`tel:${c.telefone.replace(/\D/g, '')}`}>{c.telefone}</a>}
                  {c.email && <a href={`mailto:${c.email}`}>{c.email}</a>}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
