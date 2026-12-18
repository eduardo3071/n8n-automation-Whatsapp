'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import { PREENCHER, ancestrais, type NoPasta } from '@/lib/arvore';

// Peças usadas pelas abas Organização e Mensagens: a árvore lateral, o nome de quem edita e a prévia do WhatsApp.

export const CHAVE_NOME = 'portal_nome';
export const CHAVE_CLIENTE = 'portal_cliente_previa';
const CHAVE_ABERTAS = 'portal_pastas_abertas';

export function lerLocal(chave: string) {
  try {
    return localStorage.getItem(chave) ?? '';
  } catch {
    return '';
  }
}
export function gravarLocal(chave: string, v: string) {
  try {
    localStorage.setItem(chave, v);
  } catch {
    /* navegador sem armazenamento */
  }
}

export function quando(iso: string) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
}

/** Nome de quem edita (guardado no navegador) e um jeito de pedir que preencha. */
export function useNome() {
  const [nome, setNome] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => setNome(lerLocal(CHAVE_NOME)), []);
  const mudar = (v: string) => {
    setNome(v);
    gravarLocal(CHAVE_NOME, v);
  };
  const pedir = () => {
    ref.current?.focus();
    ref.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  return { nome, mudar, pedir, ref };
}

/** Troca ?pasta= na barra de endereço sem recarregar (para dar para compartilhar o link). */
export function marcarNaUrl(slug: string) {
  try {
    const u = new URL(window.location.href);
    u.searchParams.set('pasta', slug);
    window.history.replaceState(null, '', u);
  } catch {
    /* ignora */
  }
}

/* ------------------------------------------------------------------ */

export function ArvorePastas({
  raizes,
  porId,
  selecionada,
  onSelecionar,
  filtro,
  selo
}: {
  raizes: NoPasta[];
  porId: Map<string, NoPasta>;
  selecionada: string;
  onSelecionar: (n: NoPasta) => void;
  filtro: Set<string> | null;
  selo?: (n: NoPasta) => React.ReactNode;
}) {
  const [abertas, setAbertas] = useState<Set<string>>(() => new Set(raizes.map((r) => r.id)));

  // Lembra o que estava aberto e sempre abre o caminho até a pasta escolhida.
  useEffect(() => {
    const salvas = lerLocal(CHAVE_ABERTAS).split(',').filter(Boolean);
    setAbertas((a) => new Set([...a, ...salvas]));
  }, []);
  useEffect(() => {
    setAbertas((a) => {
      const ids = ancestrais(porId, selecionada).slice(1);
      if (ids.every((id) => a.has(id))) return a;
      return new Set([...a, ...ids]);
    });
  }, [selecionada, porId]);

  const alternar = (id: string) =>
    setAbertas((a) => {
      const n = new Set(a);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      gravarLocal(CHAVE_ABERTAS, [...n].join(','));
      return n;
    });

  const item = (n: NoPasta, nivel: number): React.ReactNode => {
    if (filtro && !filtro.has(n.id)) return null;
    const filhas = n.filhas.filter((f) => !filtro || filtro.has(f.id));
    const aberta = !!filtro || abertas.has(n.id);
    const ativa = n.id === selecionada;
    return (
      <li key={n.id} role="treeitem" aria-expanded={filhas.length ? aberta : undefined} aria-selected={ativa}>
        <div className={ativa ? 'arv-no ativa' : 'arv-no'} style={{ paddingLeft: 6 + nivel * 14 }}>
          {filhas.length ? (
            <button type="button" className="arv-seta" onClick={() => alternar(n.id)} aria-label={aberta ? `Fechar ${n.nome}` : `Abrir ${n.nome}`}>
              {aberta ? '▾' : '▸'}
            </button>
          ) : (
            <span className="arv-seta" aria-hidden />
          )}
          <button type="button" className="arv-nome" onClick={() => onSelecionar(n)} aria-current={ativa ? 'true' : undefined}>
            <span aria-hidden>{n.icone}</span>
            <span className={n.iaVe ? undefined : 'arv-interna'}>{n.nome}</span>
            {selo?.(n)}
          </button>
        </div>
        {filhas.length > 0 && aberta && (
          <ul role="group" className="arv-lista">
            {filhas.map((f) => item(f, nivel + 1))}
          </ul>
        )}
      </li>
    );
  };

  const itens = raizes.map((r) => item(r, 0)).filter(Boolean);
  return (
    <nav aria-label="Pastas">
      {itens.length ? (
        <ul role="tree" className="arv-lista arv-raiz">
          {itens}
        </ul>
      ) : (
        <p className="muted pequeno">Nenhuma pasta encontrada.</p>
      )}
    </nav>
  );
}

/* ------------------------------------------------------------------ */

/** Formatação do WhatsApp: *negrito*, _itálico_, ~riscado~. */
const RE_FORMATO = /(\*[^*\n]+\*|_[^_\n]+_|~[^~\n]+~)/g;
export function TextoWhats({ texto }: { texto: string }) {
  const partes = texto.split(RE_FORMATO);
  return (
    <>
      {partes.map((p, i) => {
        if (i % 2 === 0) return <Fragment key={i}>{p}</Fragment>;
        const miolo = p.slice(1, -1);
        if (p[0] === '*') return <b key={i}>{miolo}</b>;
        if (p[0] === '_') return <i key={i}>{miolo}</i>;
        return <s key={i}>{miolo}</s>;
      })}
    </>
  );
}

export type Fala = { de: 'cliente' | 'empresa'; texto: string; destaque?: boolean };

export function Celular({ falas }: { falas: Fala[] }) {
  const fim = useRef<HTMLDivElement>(null);
  const hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
  useEffect(() => {
    const el = fim.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [falas]);
  return (
    <div className="zap" aria-label="Prévia no WhatsApp do cliente">
      <div className="zap-topo">
        <span className="zap-avatar" aria-hidden>
          E
        </span>
        <span>
          <b>Essense Imóveis</b>
          <small>conta comercial</small>
        </span>
      </div>
      <div className="zap-conversa arv-zap" ref={fim}>
        {falas.map((f, i) => (
          <p key={i} className={`zap-balao ${f.de === 'cliente' ? 'zap-cliente' : 'zap-empresa'}${f.destaque ? ' arv-zap-destaque' : ''}`}>
            <TextoWhats texto={f.texto} />
            <time>{hora}</time>
          </p>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

/** Texto com [preencher] destacado, e telefones / e-mails clicáveis. */
export function Texto({ v }: { v: string }) {
  if (!v.trim()) return <mark className="preencher">a preencher</mark>;
  const partes = v.split(PREENCHER);
  return (
    <>
      {partes.map((p, i) => (
        <Fragment key={i}>
          {i > 0 && <mark className="preencher">a preencher</mark>}
          <Links texto={p} />
        </Fragment>
      ))}
    </>
  );
}

const RE_LINK = /([\w.+-]+@[\w-]+\.[\w.]+|\(\d{2}\)\s?\d{4,5}-\d{4})/g;
function Links({ texto }: { texto: string }) {
  const partes = texto.split(RE_LINK);
  return (
    <>
      {partes.map((p, i) => {
        if (i % 2 === 0) return <Fragment key={i}>{p}</Fragment>;
        const href = p.includes('@') ? `mailto:${p}` : `tel:+55${p.replace(/\D/g, '')}`;
        return (
          <a key={i} href={href} className="org-link">
            {p}
          </a>
        );
      })}
    </>
  );
}
