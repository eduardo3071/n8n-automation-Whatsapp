'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { adicionarSugeridas, apagarPasta, moverPasta, novaPasta, salvarPasta, verContextoIa, type Resultado } from '@/app/(portal)/organizacao/pastas-actions';
import type { Sugeridas } from '@/lib/api';
import {
  ASSUNTOS_PEDIDO,
  PREENCHER,
  aplicarVariaveis,
  contarPendentes,
  filtrar,
  indexar,
  opcoesMenu,
  pendente,
  type Lista,
  type NoPasta,
  type Pasta,
  type Responde,
  type Tabela,
  type TipoLista
} from '@/lib/arvore';
import { ArvorePastas, Texto, TextoWhats, marcarNaUrl, quando, useNome } from './arvore-ui';

type Aplicar = (r: Resultado) => boolean;

export default function OrganizacaoArvore({ inicial, foco, sugeridas }: { inicial: NoPasta[]; foco?: string; sugeridas?: Sugeridas | null }) {
  const [raizes, setRaizes] = useState(inicial);
  // Guarda as sugestões da primeira carga: depois de adicionar, a página recarrega com 0 e a mensagem de sucesso sumiria.
  const [sug] = useState(sugeridas);
  const porId = useMemo(() => indexar(raizes), [raizes]);
  const [selId, setSelId] = useState(foco ?? raizes[0]?.id ?? '');
  const [editando, setEditando] = useState(false);
  const [busca, setBusca] = useState('');
  const { nome, mudar, pedir, ref } = useNome();
  const painel = useRef<HTMLDivElement>(null);

  const sel = porId.get(selId) ?? raizes[0];
  const filtro = useMemo(() => filtrar(raizes, busca), [raizes, busca]);
  const total = useMemo(() => {
    let falta = 0;
    for (const n of porId.values()) if (n.iaVe || n.notas || n.tabela || n.lista) falta += contarPendentes(n).falta;
    return { pastas: porId.size, falta };
  }, [porId]);

  const selecionar = (n: NoPasta) => {
    if (editando && !window.confirm('Sair da edição sem salvar?')) return;
    setEditando(false);
    setSelId(n.id);
    marcarNaUrl(n.slug);
    if (window.matchMedia('(max-width: 900px)').matches) painel.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  /** Aplica o resultado de uma ação: troca a árvore e, se for o caso, seleciona a pasta nova. */
  const aplicar: Aplicar = (r) => {
    if (!r.ok) return false;
    setRaizes(r.raizes);
    const novo = indexar(r.raizes);
    let alvo = r.id ?? selId;
    if (!novo.has(alvo)) alvo = sel?.paiId && novo.has(sel.paiId) ? sel.paiId : (r.raizes[0]?.id ?? '');
    setSelId(alvo);
    const n = novo.get(alvo);
    if (n) marcarNaUrl(n.slug);
    return true;
  };

  if (!sel) return <p className="card vazio">Nenhuma pasta cadastrada.</p>;

  return (
    <div className="arv">
      <section className="card arv-topo">
        <p className="muted">
          Cada pasta é um assunto do atendimento. As de cima viram o menu do WhatsApp e as subpastas detalham o assunto. A IA só lê a pasta em que o
          cliente está (e as de cima), o que deixa as respostas mais certeiras e gasta menos.
        </p>
        <div className="org-ferramentas">
          <label className="org-campo">
            <span>Buscar em todas as pastas</span>
            <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Ex.: boleto, ramal, FGTS, vistoria…" />
          </label>
          <label className="org-campo">
            <span>Seu nome (aparece em quem editou)</span>
            <input ref={ref} value={nome} onChange={(e) => mudar(e.target.value)} placeholder="Ex.: Ana – Coordenação" maxLength={60} autoComplete="name" />
          </label>
        </div>
        <p className="pequeno muted arv-legenda">
          {total.pastas} pastas · {total.falta} campos a preencher · <span aria-hidden>👥</span> a equipe responde · <span aria-hidden>🔒</span> só a equipe vê ·{' '}
          <span className="arv-fora">fora do menu</span>
        </p>
      </section>

      {sug && sug.total > 0 && <PastasSugeridas s={sug} nome={nome} pedirNome={pedir} aplicar={aplicar} />}

      <div className="arv-layout">
        <aside className="card arv-lado">
          <ArvorePastas raizes={raizes} porId={porId} selecionada={sel.id} onSelecionar={selecionar} filtro={filtro} selo={(n) => <Selos n={n} />} />
        </aside>
        <div className="arv-painel" ref={painel}>
          {editando ? (
            <EditorPasta key={sel.id + sel.versao} n={sel} nome={nome} pedirNome={pedir} aplicar={aplicar} onFechar={() => setEditando(false)} />
          ) : (
            <VerPasta key={sel.id} n={sel} porId={porId} nome={nome} pedirNome={pedir} aplicar={aplicar} onEditar={() => setEditando(true)} onSelecionar={selecionar} />
          )}
        </div>
      </div>
    </div>
  );
}

/** Pastas da aba Regras que ainda não estão na árvore: a coordenação adiciona com um clique. */
function PastasSugeridas({ s, nome, pedirNome, aplicar }: { s: Sugeridas; nome: string; pedirNome: () => void; aplicar: Aplicar }) {
  const [fechado, setFechado] = useState(false);
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState('');
  const [feito, setFeito] = useState('');
  const [ocupado, iniciar] = useTransition();
  if (fechado) return null;
  if (feito) return <p className="card msg-ok" role="status">{feito}</p>;
  const grupos = new Map<string, Sugeridas['pastas']>();
  for (const p of s.pastas) grupos.set(p.dentroDe, [...(grupos.get(p.dentroDe) ?? []), p]);
  const adicionar = () => {
    if (!nome.trim()) {
      setErro('Escreva seu nome no campo acima para adicionar.');
      pedirNome();
      return;
    }
    setErro('');
    iniciar(async () => {
      const r = await adicionarSugeridas({ editadoPor: nome });
      if (!r.ok) return setErro(r.erro);
      aplicar(r);
      setFeito(`Pronto! ${s.total} pastas adicionadas. Elas já valem para o assistente do WhatsApp e aparecem também na aba Mensagens.`);
    });
  };
  return (
    <section className="card arv-sugestao">
      <div>
        <h2>📚 {s.total} pastas sugeridas a partir da aba Regras</h2>
        <p className="muted">
          Vendas, Financiamento e Atendimento geral ganham subpastas: o assistente tira as dúvidas gerais (documentos, custos, FGTS, Minha Casa Minha
          Vida…) e só as pastas marcadas com 👥 passam o cliente para a equipe. As regras só da equipe vão para <b>Organização interna › Manual da equipe</b>.
          Nada do que vocês já escreveram é apagado.
        </p>
        {s.passamAoAssistente.length > 0 && (
          <p className="pequeno muted">
            Muda: <b>{s.passamAoAssistente.join(', ')}</b> deixa{s.passamAoAssistente.length > 1 ? 'm' : ''} de ir direto para a equipe e passa
            {s.passamAoAssistente.length > 1 ? 'm' : ''} a mostrar um menu com as subpastas.
          </p>
        )}
        <button type="button" className="btn-texto" onClick={() => setAberto(!aberto)} aria-expanded={aberto}>
          {aberto ? 'Esconder a lista' : 'Ver quais pastas'}
        </button>
        {aberto && (
          <div className="arv-sugestao-lista">
            {[...grupos].map(([pai, l]) => (
              <div key={pai}>
                <b className="pequeno">{pai}</b>
                <ul>
                  {l.map((p) => (
                    <li key={p.slug}>
                      {p.icone} {p.nome} {p.equipe && <span title="A equipe responde">👥</span>} {p.interna && <span title="Só a equipe vê">🔒</span>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
        {erro && <p className="erro">{erro}</p>}
      </div>
      <div className="arv-sugestao-botoes">
        <button type="button" className="btn" onClick={adicionar} disabled={ocupado}>
          {ocupado ? 'Adicionando…' : 'Adicionar pastas'}
        </button>
        <button type="button" className="btn-texto" onClick={() => setFechado(true)}>
          Agora não
        </button>
      </div>
    </section>
  );
}

function Selos({ n }: { n: NoPasta }) {
  const falta = contarPendentes(n).falta;
  return (
    <span className="arv-selos">
      {n.paiId && !n.noMenu && <span className="arv-fora" title="Fora do menu: o cliente chega por palavra-chave" aria-label="fora do menu" />}
      {n.responde === 'equipe' && <span title="A equipe responde" aria-label="a equipe responde">👥</span>}
      {!n.visivelIa && <span title="Só a equipe vê" aria-label="só a equipe vê">🔒</span>}
      {falta > 0 && (
        <span className="org-chip-n" title={`${falta} a preencher`}>
          {falta}
        </span>
      )}
    </span>
  );
}

function Caminho({ n, porId, onSelecionar }: { n: NoPasta; porId: Map<string, NoPasta>; onSelecionar: (n: NoPasta) => void }) {
  const lista: NoPasta[] = [];
  for (let x = n.paiId ? porId.get(n.paiId) : undefined; x; x = x.paiId ? porId.get(x.paiId) : undefined) lista.unshift(x);
  if (!lista.length) return null;
  return (
    <nav className="arv-caminho pequeno" aria-label="Caminho">
      {lista.map((x) => (
        <span key={x.id}>
          <button type="button" className="btn-texto" onClick={() => onSelecionar(x)}>
            {x.nome}
          </button>
          ›
        </span>
      ))}
    </nav>
  );
}

/* ------------------------------------------------------------------ */

function VerPasta(props: {
  n: NoPasta;
  porId: Map<string, NoPasta>;
  nome: string;
  pedirNome: () => void;
  aplicar: Aplicar;
  onEditar: () => void;
  onSelecionar: (n: NoPasta) => void;
}) {
  const { n, porId } = props;
  const pai = n.paiId ? porId.get(n.paiId) : undefined;
  const irmas = pai?.filhas ?? [];
  const pos = irmas.findIndex((f) => f.id === n.id);
  const numero = pai ? opcoesMenu(pai).findIndex((f) => f.id === n.id) + 1 : 0;
  const [erro, setErro] = useState('');
  const [modo, setModo] = useState<'' | 'nova' | 'mover'>('');
  const [nomeNova, setNomeNova] = useState('');
  const [destino, setDestino] = useState(n.paiId ?? '');
  const [ia, setIa] = useState<{ contexto: string; tokens: number } | null>(null);
  const [ocupado, iniciar] = useTransition();

  const rodar = (fazer: () => Promise<Resultado>, depois?: () => void) => {
    if (!props.nome.trim()) {
      setErro('Escreva seu nome no topo da página para salvar.');
      props.pedirNome();
      return;
    }
    setErro('');
    iniciar(async () => {
      const r = await fazer();
      if (props.aplicar(r)) depois?.();
      else if (!r.ok) setErro(r.erro);
    });
  };

  // Destinos possíveis para mover: todas as pastas menos esta e as de dentro dela.
  const destinos = useMemo(() => {
    const fora = new Set<string>();
    const marcar = (x: NoPasta) => {
      fora.add(x.id);
      x.filhas.forEach(marcar);
    };
    marcar(n);
    return [...porId.values()].filter((x) => !fora.has(x.id));
  }, [n, porId]);

  const alternarTarefa = (i: number) => {
    if (!n.lista) return;
    const lista: Lista = { ...n.lista, itens: n.lista.itens.map((it, k) => (k === i ? { ...it, feito: !it.feito } : it)) };
    rodar(() => salvarPasta({ id: n.id, versao: n.versao, editadoPor: props.nome, dados: { lista } }));
  };

  const excluir = () => {
    const sub = n.filhas.length ? ` e as ${contarSub(n)} subpastas dentro dela` : '';
    if (!window.confirm(`Excluir a pasta “${n.nome}”${sub}? Não dá para desfazer.`)) return;
    rodar(() => apagarPasta({ id: n.id, editadoPor: props.nome }));
  };

  const abrirIa = () => {
    if (ia) return setIa(null);
    iniciar(async () => {
      const r = await verContextoIa(n.id);
      if (r.ok) setIa(r);
      else setErro(r.erro);
    });
  };

  return (
    <section className="card org-secao arv-pasta" aria-busy={ocupado}>
      <Caminho n={n} porId={porId} onSelecionar={props.onSelecionar} />
      <div className="org-cabeca">
        <div className="org-titulo">
          <span className="org-icone" aria-hidden>
            {n.icone}
          </span>
          <div>
            <h2>{n.nome}</h2>
            <small className="muted">{n.editadoPor ? `Editado por ${n.editadoPor} em ${quando(n.versao)}` : 'Versão inicial, ainda não editada'}</small>
          </div>
        </div>
        <div className="org-acoes">
          <button className="btn btn-pequeno" onClick={props.onEditar}>
            Editar
          </button>
        </div>
      </div>

      <div className="arv-fatos">
        <span className="selo" style={{ '--cor': n.respondeEfetivo === 'equipe' ? 'var(--vendas)' : 'var(--locacao)' } as React.CSSProperties}>
          {n.respondeEfetivo === 'equipe' ? '👥 A equipe responde' : '🤖 O assistente responde'}
          {n.responde === 'herdar' && n.paiId ? ' (igual à de cima)' : ''}
        </span>
        <span className="selo" style={{ '--cor': n.iaVe ? 'var(--ok)' : 'var(--vermelho)' } as React.CSSProperties}>
          {n.iaVe ? 'A IA lê esta pasta' : '🔒 Só a equipe vê'}
        </span>
        {pai && (
          <span className="selo" style={{ '--cor': 'var(--atendimento)' } as React.CSSProperties}>
            {numero ? `Opção ${numero} no menu de ${pai.nome}` : 'Fora do menu (só palavra-chave)'}
          </span>
        )}
        {n.iaVe && (
          <button type="button" className="selo arv-tokens" style={{ '--cor': 'var(--muted)' } as React.CSSProperties} onClick={abrirIa} aria-expanded={!!ia}>
            ≈ {n.tokensIa} tokens para a IA {ia ? '▴' : '▾'}
          </button>
        )}
      </div>
      {ia && (
        <div className="arv-ia">
          <p className="pequeno muted">
            Isto é tudo o que a IA recebe sobre a Essense quando o cliente está nesta pasta (mais as regras fixas de como responder). Linhas com
            “[preencher]” ficam de fora.
          </p>
          <pre>{ia.contexto}</pre>
        </div>
      )}

      {n.resumo && <p className="org-descricao">{n.resumo}</p>}
      {n.palavrasChave.length > 0 && (
        <p className="arv-chaves pequeno">
          <span className="muted">O cliente chega aqui escrevendo:</span>
          {n.palavrasChave.map((p) => (
            <span key={p} className="arv-chave">
              {p}
            </span>
          ))}
        </p>
      )}

      {n.conteudo && (
        <div className="arv-bloco">
          <h3>{n.iaVe ? 'O que a IA e a equipe sabem' : 'Conteúdo'}</h3>
          <p className="org-descricao arv-pre">
            <Texto v={n.conteudo} />
          </p>
        </div>
      )}
      {n.tabela && <VerTabela t={n.tabela} />}
      {n.lista && (n.lista.itens.length > 0 || n.lista.tipo === 'tarefas') && <VerLista l={n.lista} ocupado={ocupado} alternar={alternarTarefa} />}
      {n.notas && (
        <div className="arv-bloco arv-notas">
          <h3>🔒 Notas internas (a IA não vê)</h3>
          <p className="arv-pre">
            <Texto v={n.notas} />
          </p>
        </div>
      )}

      {n.filhas.length > 0 && (
        <div className="arv-bloco">
          <h3>Subpastas</h3>
          <div className="arv-filhas">
            {n.filhas.map((f) => (
              <button key={f.id} type="button" className="arv-filha" onClick={() => props.onSelecionar(f)}>
                <span aria-hidden>{f.icone}</span>
                <b>{f.nome}</b>
                {f.resumo && <small className="muted">{f.resumo}</small>}
              </button>
            ))}
          </div>
        </div>
      )}

      {n.iaVe && n.mensagem1 && (
        <div className="arv-bloco arv-msg">
          <div className="regras-msg-topo">
            <h3>💬 Mensagens ao entrar nesta pasta</h3>
            <Link href={`/mensagens?pasta=${n.slug}`} className="link-seta">
              Ver prévia e editar →
            </Link>
          </div>
          {[n.mensagem1, n.mensagem2]
            .filter((m) => m.trim())
            .map((m, i) => (
              <p key={i} className="msg-texto">
                <TextoWhats texto={aplicarVariaveis(m, n, 'Maria')} />
              </p>
            ))}
        </div>
      )}

      <div className="acoes arv-acoes">
        <button type="button" className="btn-texto btn-adicionar" onClick={() => setModo(modo === 'nova' ? '' : 'nova')} disabled={ocupado}>
          + Subpasta
        </button>
        {pai && (
          <>
            <button type="button" className="btn-icone" title="Subir" aria-label="Subir na ordem" disabled={ocupado || pos <= 0} onClick={() => rodar(() => moverPasta({ id: n.id, paiId: pai.id, posicao: pos - 1, editadoPor: props.nome }))}>
              ↑
            </button>
            <button
              type="button"
              className="btn-icone"
              title="Descer"
              aria-label="Descer na ordem"
              disabled={ocupado || pos >= irmas.length - 1}
              onClick={() => rodar(() => moverPasta({ id: n.id, paiId: pai.id, posicao: pos + 1, editadoPor: props.nome }))}
            >
              ↓
            </button>
            <button type="button" className="btn-texto" onClick={() => setModo(modo === 'mover' ? '' : 'mover')} disabled={ocupado}>
              Mover para…
            </button>
            <span className="espaco" />
            <button type="button" className="btn-texto arv-perigo" onClick={excluir} disabled={ocupado}>
              Excluir
            </button>
          </>
        )}
      </div>

      {modo === 'nova' && (
        <form
          className="arv-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!nomeNova.trim()) return;
            rodar(() => novaPasta({ paiId: n.id, nome: nomeNova, editadoPor: props.nome }), () => setNomeNova(''));
          }}
        >
          <label className="org-campo">
            <span>Nome da nova subpasta dentro de “{n.nome}”</span>
            <input value={nomeNova} onChange={(e) => setNomeNova(e.target.value)} maxLength={80} placeholder="Ex.: Seguro incêndio" autoFocus />
          </label>
          <button className="btn btn-pequeno" disabled={ocupado || !nomeNova.trim()}>
            Criar
          </button>
        </form>
      )}
      {modo === 'mover' && (
        <form
          className="arv-form"
          onSubmit={(e) => {
            e.preventDefault();
            const alvo = porId.get(destino);
            if (alvo) rodar(() => moverPasta({ id: n.id, paiId: alvo.id, posicao: alvo.filhas.length, editadoPor: props.nome }), () => setModo(''));
          }}
        >
          <label className="org-campo">
            <span>Colocar “{n.nome}” (com as subpastas) dentro de</span>
            <select value={destino} onChange={(e) => setDestino(e.target.value)}>
              {destinos.map((d) => (
                <option key={d.id} value={d.id}>
                  {'\u00a0\u00a0'.repeat(d.caminho.length - 1)}
                  {d.icone} {d.nome}
                </option>
              ))}
            </select>
          </label>
          <button className="btn btn-pequeno" disabled={ocupado || destino === n.paiId}>
            Mover
          </button>
        </form>
      )}
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
    </section>
  );
}

const contarSub = (n: NoPasta): number => n.filhas.reduce((s, f) => s + 1 + contarSub(f), 0);

function VerTabela({ t }: { t: Tabela }) {
  return (
    <div className="org-tabela-caixa">
      <table className="org-tabela">
        <thead>
          <tr>
            {t.colunas.map((c) => (
              <th key={c.id} scope="col">
                {c.nome}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {t.linhas.map((l, i) => (
            <tr key={i}>
              {t.colunas.map((c, j) => (
                <td key={c.id} data-rotulo={c.nome} className={j === 0 ? 'primeira' : undefined}>
                  <Texto v={l[c.id] ?? ''} />
                </td>
              ))}
            </tr>
          ))}
          {!t.linhas.length && (
            <tr>
              <td colSpan={t.colunas.length} className="muted">
                Nenhuma linha. Clique em Editar para adicionar.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function VerLista({ l, ocupado, alternar }: { l: Lista; ocupado: boolean; alternar: (i: number) => void }) {
  return (
    <div className="org-lista">
      <h3>{l.titulo}</h3>
      {l.tipo === 'tarefas' ? (
        <ul className="org-tarefas">
          {l.itens.map((it, i) => (
            <li key={i} className={it.feito ? 'feito' : undefined}>
              <label>
                <input type="checkbox" checked={it.feito} onChange={() => alternar(i)} disabled={ocupado} />
                <span>
                  <Texto v={it.texto} />
                </span>
              </label>
            </li>
          ))}
        </ul>
      ) : l.tipo === 'numerada' ? (
        <ol>
          {l.itens.map((it, i) => (
            <li key={i}>
              <Texto v={it.texto} />
            </li>
          ))}
        </ol>
      ) : (
        <ul>
          {l.itens.map((it, i) => (
            <li key={i}>
              <Texto v={it.texto} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

type Rascunho = {
  nome: string;
  icone: string;
  resumo: string;
  palavras: string;
  responde: Responde;
  assunto: string;
  noMenu: boolean;
  visivelIa: boolean;
  conteudo: string;
  notas: string;
  tabela: Tabela | null;
  lista: Lista | null;
};

const vazioSePreencher = (v: string) => (v.trim() === PREENCHER ? '' : v);

function deRascunho(n: Pasta): Rascunho {
  return {
    nome: n.nome,
    icone: n.icone,
    resumo: n.resumo,
    palavras: n.palavrasChave.join(', '),
    responde: n.responde,
    assunto: n.assunto,
    noMenu: n.noMenu,
    visivelIa: n.visivelIa,
    conteudo: n.conteudo,
    notas: n.notas,
    tabela: n.tabela && {
      colunas: n.tabela.colunas.map((c) => ({ ...c })),
      linhas: n.tabela.linhas.map((l) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, vazioSePreencher(v)])))
    },
    lista: n.lista && { ...n.lista, itens: n.lista.itens.map((i) => ({ ...i })) }
  };
}

function mover<T>(lista: T[], i: number, d: number): T[] {
  const j = i + d;
  if (j < 0 || j >= lista.length) return lista;
  const nova = [...lista];
  [nova[i], nova[j]] = [nova[j], nova[i]];
  return nova;
}

function EditorPasta({ n, nome, pedirNome, aplicar, onFechar }: { n: NoPasta; nome: string; pedirNome: () => void; aplicar: Aplicar; onFechar: () => void }) {
  const [base] = useState(() => deRascunho(n));
  const [r, setR] = useState<Rascunho>(base);
  const [versao, setVersao] = useState(n.versao);
  const [erro, setErro] = useState('');
  const [conflito, setConflito] = useState<Pasta | null>(null);
  const [salvando, iniciar] = useTransition();
  const raiz = useRef<HTMLElement>(null);
  const alterado = JSON.stringify(r) !== JSON.stringify(base);
  const ehRaiz = !n.paiId;

  useEffect(() => {
    raiz.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, []);
  useEffect(() => {
    if (!alterado) return;
    const aviso = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', aviso);
    return () => window.removeEventListener('beforeunload', aviso);
  }, [alterado]);

  const set = <K extends keyof Rascunho>(k: K, v: Rascunho[K]) => setR((x) => ({ ...x, [k]: v }));
  const setTabela = (f: (t: Tabela) => Tabela) => setR((x) => (x.tabela ? { ...x, tabela: f(x.tabela) } : x));
  const setLista = (f: (l: Lista) => Lista) => setR((x) => (x.lista ? { ...x, lista: f(x.lista) } : x));

  const cancelar = () => {
    if (alterado && !window.confirm('Descartar as mudanças desta pasta?')) return;
    onFechar();
  };

  const salvar = () => {
    if (!nome.trim()) {
      setErro('Escreva seu nome no topo da página antes de salvar.');
      pedirNome();
      return;
    }
    if (!r.nome.trim()) return setErro('A pasta precisa de um nome.');
    setErro('');
    const tabela =
      r.tabela && r.tabela.colunas.length
        ? {
            colunas: r.tabela.colunas.map((c) => ({ ...c, nome: c.nome.trim() })),
            linhas: r.tabela.linhas.filter((l) => Object.values(l).some((v) => v.trim())).map((l) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, v.trim()])))
          }
        : null;
    const lista = r.lista ? { ...r.lista, itens: r.lista.itens.filter((i) => i.texto.trim()).map((i) => ({ ...i, texto: i.texto.trim() })) } : null;
    const dados: Partial<Pasta> = {
      nome: r.nome,
      icone: r.icone,
      resumo: r.resumo,
      palavrasChave: r.palavras.split(/[,;\n]/).map((p) => p.trim()).filter(Boolean),
      responde: r.responde,
      assunto: r.assunto,
      noMenu: r.noMenu,
      visivelIa: r.visivelIa,
      conteudo: r.conteudo,
      notas: r.notas,
      tabela,
      lista
    };
    iniciar(async () => {
      const res = await salvarPasta({ id: n.id, versao, editadoPor: nome, dados });
      if (aplicar(res)) onFechar();
      else if (!res.ok) {
        setErro(res.erro);
        if (res.conflito) {
          setConflito(res.conflito);
          setVersao(res.conflito.versao); // o próximo "Salvar" grava por cima, de propósito
        }
      }
    });
  };

  return (
    <section className="card org-secao org-editando arv-editor" ref={raiz} onKeyDown={(e) => (e.ctrlKey || e.metaKey) && e.key === 'Enter' && salvar()}>
      <div className="org-cabeca">
        <h2>
          {r.icone} {r.nome || 'Sem nome'}
        </h2>
        <span className="pequeno muted">{alterado ? 'Alterações não salvas' : 'Editando'}</span>
      </div>

      <div className="arv-grade">
        <label className="org-campo arv-icone-campo">
          <span>Ícone</span>
          <input value={r.icone} onChange={(e) => set('icone', e.target.value)} maxLength={8} />
        </label>
        <label className="org-campo">
          <span>Nome</span>
          <input value={r.nome} onChange={(e) => set('nome', e.target.value)} maxLength={80} />
        </label>
        <label className="org-campo largo">
          <span>Resumo (aparece ao lado do nome no menu do WhatsApp)</span>
          <input value={r.resumo} onChange={(e) => set('resumo', e.target.value)} maxLength={160} placeholder="Ex.: 2ª via, atraso, multa" />
        </label>
        <label className="org-campo largo">
          <span>Palavras-chave (separadas por vírgula): se o cliente escrever uma delas, vai direto para esta pasta, sem gastar IA</span>
          <input value={r.palavras} onChange={(e) => set('palavras', e.target.value)} placeholder="Ex.: boleto, 2a via, pagamento, multa" />
        </label>
        {!ehRaiz && (
          <label className="org-campo">
            <span>Quem responde</span>
            <select value={r.responde} onChange={(e) => set('responde', e.target.value as Responde)}>
              <option value="herdar">Igual à pasta de cima</option>
              <option value="assistente">O assistente (IA)</option>
              <option value="equipe">A equipe (o assistente fica em silêncio)</option>
            </select>
          </label>
        )}
        <label className="org-campo">
          <span>Assunto do pedido no portal</span>
          <select value={r.assunto} onChange={(e) => set('assunto', e.target.value)}>
            {ASSUNTOS_PEDIDO.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nome}
              </option>
            ))}
            {r.assunto && !ASSUNTOS_PEDIDO.some((a) => a.id === r.assunto) && <option value={r.assunto}>{r.assunto}</option>}
          </select>
        </label>
        {!ehRaiz && (
          <label className="arv-check">
            <input type="checkbox" checked={r.noMenu} onChange={(e) => set('noMenu', e.target.checked)} />
            <span>Aparece como opção numerada no menu da pasta de cima</span>
          </label>
        )}
        <label className="arv-check">
          <input type="checkbox" checked={r.visivelIa} onChange={(e) => set('visivelIa', e.target.checked)} disabled={ehRaiz} />
          <span>A IA pode ler esta pasta (desmarque para assuntos só da equipe: ramais, cobrança, pendências)</span>
        </label>
      </div>

      <label className="org-campo">
        <span>{r.visivelIa ? 'Conteúdo (a IA usa para responder; seja direto, uma regra por linha)' : 'Conteúdo'}</span>
        <textarea value={r.conteudo} onChange={(e) => set('conteudo', e.target.value)} rows={7} />
      </label>
      <label className="org-campo">
        <span>🔒 Notas internas (só a equipe vê, nunca vão para a IA)</span>
        <textarea value={r.notas} onChange={(e) => set('notas', e.target.value)} rows={3} />
      </label>

      {r.tabela ? (
        <EditorTabela t={r.tabela} mudar={setTabela} remover={() => window.confirm('Remover a tabela inteira?') && set('tabela', null)} />
      ) : (
        <button type="button" className="btn-texto btn-adicionar" onClick={() => set('tabela', { colunas: [{ id: 'c1', nome: 'Item' }, { id: 'c2', nome: 'Detalhe' }], linhas: [] })}>
          + Adicionar tabela
        </button>
      )}
      {r.lista ? (
        <EditorLista l={r.lista} mudar={setLista} remover={() => window.confirm('Remover a lista inteira?') && set('lista', null)} />
      ) : (
        <button type="button" className="btn-texto btn-adicionar" onClick={() => set('lista', { titulo: 'Lista', tipo: 'marcadores', itens: [{ texto: '', feito: false }] })}>
          + Adicionar lista
        </button>
      )}

      <p className="pequeno muted">
        Dica: deixe um campo vazio (ou escreva <code>{PREENCHER}</code>) para ele aparecer como “a preencher”: a IA ignora esses campos. As mensagens desta
        pasta ficam na aba{' '}
        <Link href={`/mensagens?pasta=${n.slug}`} className="org-link">
          Mensagens
        </Link>
        .
      </p>

      {erro && (
        <div className="aviso org-erro" role="alert" style={{ '--cor': 'var(--vermelho)' } as React.CSSProperties}>
          <p>{erro}</p>
          {conflito && (
            <p className="pequeno">
              Se salvar de novo, sua versão substitui a de {conflito.editadoPor || 'outra pessoa'}.{' '}
              <button type="button" className="btn-texto" onClick={() => window.location.reload()}>
                Descartar a minha e ver a versão atual
              </button>
            </p>
          )}
        </div>
      )}

      <div className="acoes org-barra">
        <button type="button" className="btn-texto" onClick={cancelar} disabled={salvando}>
          Cancelar
        </button>
        <span className="espaco" />
        <button type="button" className="btn" onClick={salvar} disabled={salvando || (!alterado && !conflito)}>
          {salvando ? 'Salvando…' : 'Salvar pasta'}
        </button>
      </div>
    </section>
  );
}

function EditorTabela({ t, mudar, remover }: { t: Tabela; mudar: (f: (t: Tabela) => Tabela) => void; remover: () => void }) {
  const novaColuna = () => {
    const id = `c${Date.now().toString(36)}`;
    mudar((x) => ({ colunas: [...x.colunas, { id, nome: 'Nova coluna' }], linhas: x.linhas.map((l) => ({ ...l, [id]: '' })) }));
  };
  const tirarColuna = (id: string) => {
    if (t.linhas.some((l) => (l[id] ?? '').trim()) && !window.confirm('Esta coluna tem dados. Remover mesmo?')) return;
    mudar((x) => ({ colunas: x.colunas.filter((c) => c.id !== id), linhas: x.linhas.map(({ [id]: _, ...resto }) => resto) }));
  };
  return (
    <div className="org-edit-linhas">
      <div className="regras-msg-topo">
        <h3>Tabela</h3>
        <button type="button" className="btn-texto arv-perigo" onClick={remover}>
          Remover tabela
        </button>
      </div>
      <div className="arv-colunas">
        {t.colunas.map((c, i) => (
          <div key={c.id} className="arv-coluna">
            <input
              value={c.nome}
              aria-label={`Nome da coluna ${i + 1}`}
              maxLength={60}
              onChange={(e) => mudar((x) => ({ ...x, colunas: x.colunas.map((k) => (k.id === c.id ? { ...k, nome: e.target.value } : k)) }))}
            />
            <button type="button" className="btn-icone perigo" onClick={() => tirarColuna(c.id)} disabled={t.colunas.length <= 1} aria-label={`Remover coluna ${c.nome}`}>
              ✕
            </button>
          </div>
        ))}
        <button type="button" className="btn-texto btn-adicionar" onClick={novaColuna} disabled={t.colunas.length >= 12}>
          + Coluna
        </button>
      </div>
      {t.linhas.map((l, i) => (
        <div key={i} className="org-edit-linha">
          <div className="org-edit-campos">
            {t.colunas.map((c) => (
              <label key={c.id} className="org-campo">
                <span>{c.nome}</span>
                <textarea
                  rows={1}
                  value={l[c.id] ?? ''}
                  onChange={(e) => mudar((x) => ({ ...x, linhas: x.linhas.map((k, j) => (j === i ? { ...k, [c.id]: e.target.value } : k)) }))}
                  className={pendente(l[c.id] ?? '') ? 'campo-vazio' : undefined}
                  placeholder="a preencher"
                />
              </label>
            ))}
          </div>
          <div className="org-edit-botoes" role="group" aria-label={`Linha ${i + 1}`}>
            <button type="button" className="btn-icone" onClick={() => mudar((x) => ({ ...x, linhas: mover(x.linhas, i, -1) }))} disabled={i === 0} aria-label="Subir linha">
              ↑
            </button>
            <button type="button" className="btn-icone" onClick={() => mudar((x) => ({ ...x, linhas: mover(x.linhas, i, 1) }))} disabled={i === t.linhas.length - 1} aria-label="Descer linha">
              ↓
            </button>
            <button type="button" className="btn-icone perigo" onClick={() => mudar((x) => ({ ...x, linhas: x.linhas.filter((_, j) => j !== i) }))} aria-label="Remover linha">
              ✕
            </button>
          </div>
        </div>
      ))}
      <button type="button" className="btn-texto btn-adicionar" onClick={() => mudar((x) => ({ ...x, linhas: [...x.linhas, Object.fromEntries(x.colunas.map((c) => [c.id, '']))] }))}>
        + Adicionar linha
      </button>
    </div>
  );
}

function EditorLista({ l, mudar, remover }: { l: Lista; mudar: (f: (l: Lista) => Lista) => void; remover: () => void }) {
  const setItem = (i: number, m: Partial<Lista['itens'][number]>) => mudar((x) => ({ ...x, itens: x.itens.map((it, k) => (k === i ? { ...it, ...m } : it)) }));
  return (
    <div className="org-edit-linhas">
      <div className="regras-msg-topo">
        <h3>Lista</h3>
        <button type="button" className="btn-texto arv-perigo" onClick={remover}>
          Remover lista
        </button>
      </div>
      <div className="arv-grade">
        <label className="org-campo">
          <span>Título</span>
          <input value={l.titulo} onChange={(e) => mudar((x) => ({ ...x, titulo: e.target.value }))} maxLength={120} />
        </label>
        <label className="org-campo">
          <span>Tipo</span>
          <select value={l.tipo} onChange={(e) => mudar((x) => ({ ...x, tipo: e.target.value as TipoLista }))}>
            <option value="marcadores">Marcadores</option>
            <option value="numerada">Passo a passo (numerada)</option>
            <option value="tarefas">Tarefas da equipe (com caixinha; a IA não vê)</option>
          </select>
        </label>
      </div>
      {l.itens.map((it, i) => (
        <div key={i} className="org-edit-item">
          {l.tipo === 'tarefas' ? (
            <input type="checkbox" checked={it.feito} onChange={(e) => setItem(i, { feito: e.target.checked })} aria-label="Concluída" />
          ) : (
            <span className="org-edit-n">{l.tipo === 'numerada' ? `${i + 1}.` : '•'}</span>
          )}
          <textarea rows={2} value={it.texto} onChange={(e) => setItem(i, { texto: e.target.value })} aria-label={`Item ${i + 1}`} />
          <div className="org-edit-botoes">
            <button type="button" className="btn-icone" onClick={() => mudar((x) => ({ ...x, itens: mover(x.itens, i, -1) }))} disabled={i === 0} aria-label="Subir item">
              ↑
            </button>
            <button type="button" className="btn-icone" onClick={() => mudar((x) => ({ ...x, itens: mover(x.itens, i, 1) }))} disabled={i === l.itens.length - 1} aria-label="Descer item">
              ↓
            </button>
            <button type="button" className="btn-icone perigo" onClick={() => mudar((x) => ({ ...x, itens: x.itens.filter((_, k) => k !== i) }))} aria-label="Remover item">
              ✕
            </button>
          </div>
        </div>
      ))}
      <button type="button" className="btn-texto btn-adicionar" onClick={() => mudar((x) => ({ ...x, itens: [...x.itens, { texto: '', feito: false }] }))}>
        + Adicionar item
      </button>
    </div>
  );
}
