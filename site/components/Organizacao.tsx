'use client';

import { Fragment, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { salvarSecao } from '@/app/(portal)/organizacao/actions';
import { PREENCHER, contarPendentes, pendente, type Conteudo, type Item, type Linha, type Secao } from '@/lib/organizacao';

const CHAVE_NOME = 'portal_nome';

const normalizar = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function quando(iso: string) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
}

/** Texto com [preencher] destacado, e telefones / e-mails clicáveis. */
function Texto({ v }: { v: string }) {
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

function Progresso({ falta, total }: { falta: number; total: number }) {
  const feito = total ? Math.round(((total - falta) / total) * 100) : 100;
  return (
    <div className="org-progresso" role="progressbar" aria-valuenow={feito} aria-valuemin={0} aria-valuemax={100} aria-label="Preenchimento">
      <i style={{ width: `${feito}%` }} />
    </div>
  );
}

export default function Organizacao({ inicial, demonstracao }: { inicial: Secao[]; demonstracao: boolean }) {
  const [secoes, setSecoes] = useState(inicial);
  const [busca, setBusca] = useState('');
  const [nome, setNome] = useState('');
  const [editando, setEditando] = useState<string | null>(null);
  const nomeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      setNome(localStorage.getItem(CHAVE_NOME) ?? '');
    } catch {
      /* navegador sem armazenamento: o nome é pedido a cada sessão */
    }
  }, []);

  const mudarNome = (v: string) => {
    setNome(v);
    try {
      localStorage.setItem(CHAVE_NOME, v);
    } catch {
      /* ignora */
    }
  };

  const geral = useMemo(
    () =>
      secoes.reduce(
        (acc, s) => {
          const c = contarPendentes(s);
          return { falta: acc.falta + c.falta, total: acc.total + c.total };
        },
        { falta: 0, total: 0 }
      ),
    [secoes]
  );

  const trocarSecao = (s: Secao) => setSecoes((lista) => lista.map((x) => (x.id === s.id ? s : x)));
  const pedirNome = () => {
    nomeRef.current?.focus();
    nomeRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };

  return (
    <div className="org">
      <section className="card org-topo">
        <div className="org-resumo">
          <div>
            <b className="org-num">{geral.falta}</b>
            <span className="muted"> de {geral.total} campos ainda a preencher</span>
          </div>
          <Progresso {...geral} />
        </div>
        <div className="org-ferramentas">
          <label className="org-campo">
            <span>Buscar</span>
            <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Ex.: boleto, Vendas, ramal, FGTS…" />
          </label>
          <label className="org-campo">
            <span>Seu nome (aparece em quem editou)</span>
            <input ref={nomeRef} value={nome} onChange={(e) => mudarNome(e.target.value)} placeholder="Ex.: Ana – Coordenação" maxLength={60} autoComplete="name" />
          </label>
        </div>
        <nav className="org-indice" aria-label="Seções">
          {secoes.map((s) => {
            const c = contarPendentes(s);
            return (
              <a key={s.id} href={`#${s.id}`} className="org-chip">
                <span aria-hidden>{s.icone}</span> {s.titulo}
                {c.falta > 0 && <span className="org-chip-n">{c.falta}</span>}
              </a>
            );
          })}
        </nav>
        {demonstracao && (
          <p className="pequeno muted">Modo demonstração: dá para editar e ver como fica, mas só salva depois de configurar o n8n na Vercel.</p>
        )}
      </section>

      {secoes.map((s) =>
        editando === s.id ? (
          <Editor
            key={s.id + s.versao}
            secao={s}
            nome={nome}
            pedirNome={pedirNome}
            onCancelar={() => setEditando(null)}
            onSalvo={(nova) => {
              trocarSecao(nova);
              setEditando(null);
            }}
            onConflito={trocarSecao}
          />
        ) : (
          <Visualizacao
            key={s.id}
            secao={s}
            busca={busca}
            nome={nome}
            pedirNome={pedirNome}
            podeEditar={editando === null}
            onEditar={() => setEditando(s.id)}
            onSalvo={trocarSecao}
          />
        )
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Cabecalho({ secao, children }: { secao: Secao; children?: React.ReactNode }) {
  const c = contarPendentes(secao);
  return (
    <div className="org-cabeca">
      <div className="org-titulo">
        <span className="org-icone" aria-hidden>
          {secao.icone}
        </span>
        <div>
          <h2>{secao.titulo}</h2>
          <small className="muted">
            {secao.editadoPor ? `Editado por ${secao.editadoPor} em ${quando(secao.versao)}` : 'Versão inicial, ainda não editada'}
          </small>
        </div>
      </div>
      <div className="org-acoes">
        {c.falta > 0 ? <span className="selo-falta">{c.falta} a preencher</span> : <span className="selo-ok">Completo</span>}
        {children}
      </div>
    </div>
  );
}

function Visualizacao(props: {
  secao: Secao;
  busca: string;
  nome: string;
  pedirNome: () => void;
  podeEditar: boolean;
  onEditar: () => void;
  onSalvo: (s: Secao) => void;
}) {
  const { secao: s, busca } = props;
  const [erro, setErro] = useState('');
  const [salvando, iniciar] = useTransition();
  const q = normalizar(busca.trim());
  const bate = (t: string) => !q || normalizar(t).includes(q);
  const tituloBate = q && normalizar(s.titulo).includes(q);
  const linhas = tituloBate ? s.linhas : s.linhas.filter((l) => bate(Object.values(l).join(' ')));
  const itens = tituloBate ? s.itens : s.itens.filter((i) => bate(i.texto));
  if (q && !tituloBate && !linhas.length && !itens.length && !bate(s.descricao)) return null;

  // Na lista de tarefas, marcar/desmarcar salva na hora.
  const alternar = (indice: number) => {
    if (!props.nome.trim()) {
      setErro('Escreva seu nome no topo da página para registrar quem marcou.');
      props.pedirNome();
      return;
    }
    setErro('');
    const itensNovos = s.itens.map((it, i) => (i === indice ? { ...it, feito: !it.feito } : it));
    const anterior = s;
    props.onSalvo({ ...s, itens: itensNovos }); // mostra a marcação na hora
    iniciar(async () => {
      const r = await salvarSecao({ id: s.id, versao: s.versao, editadoPor: props.nome, conteudo: { descricao: s.descricao, linhas: s.linhas, itens: itensNovos } });
      if (r.ok) props.onSalvo(r.secao);
      else {
        props.onSalvo(r.conflito ?? anterior);
        setErro(r.conflito ? `${r.erro.split('.')[0]}. A lista foi atualizada; marque de novo se precisar.` : r.erro);
      }
    });
  };

  return (
    <section className="card org-secao" id={s.id} aria-busy={salvando}>
      <Cabecalho secao={s}>
        <button className="btn btn-pequeno" onClick={props.onEditar} disabled={!props.podeEditar} title={props.podeEditar ? '' : 'Termine a edição aberta primeiro'}>
          Editar
        </button>
      </Cabecalho>
      {s.descricao && (
        <p className="org-descricao">
          <Texto v={s.descricao} />
        </p>
      )}

      {s.colunas.length > 0 && (
        <div className="org-tabela-caixa">
          <table className="org-tabela">
            <thead>
              <tr>
                {s.colunas.map((c) => (
                  <th key={c.id} scope="col" className={c.largo ? 'largo' : undefined}>
                    {c.nome}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {linhas.map((l, i) => (
                <tr key={i}>
                  {s.colunas.map((c, j) => (
                    <td key={c.id} data-rotulo={c.nome} className={j === 0 ? 'primeira' : undefined}>
                      <Texto v={l[c.id] ?? ''} />
                    </td>
                  ))}
                </tr>
              ))}
              {!linhas.length && (
                <tr>
                  <td colSpan={s.colunas.length} className="muted">
                    {q ? 'Nada encontrado nesta tabela.' : 'Nenhuma linha. Clique em Editar para adicionar.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {s.listaTitulo && (itens.length > 0 || s.listaTipo === 'tarefas') && (
        <div className="org-lista">
          <h3>{s.listaTitulo}</h3>
          {s.listaTipo === 'tarefas' ? (
            <ul className="org-tarefas">
              {itens.map((it) => {
                const indice = s.itens.indexOf(it);
                return (
                  <li key={indice} className={it.feito ? 'feito' : undefined}>
                    <label>
                      <input type="checkbox" checked={!!it.feito} onChange={() => alternar(indice)} disabled={salvando} />
                      <span>
                        <Texto v={it.texto} />
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          ) : s.listaTipo === 'numerada' ? (
            <ol>
              {itens.map((it, i) => (
                <li key={i}>
                  <Texto v={it.texto} />
                </li>
              ))}
            </ol>
          ) : (
            <ul>
              {itens.map((it, i) => (
                <li key={i}>
                  <Texto v={it.texto} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */

function mover<T>(lista: T[], i: number, d: number): T[] {
  const j = i + d;
  if (j < 0 || j >= lista.length) return lista;
  const nova = [...lista];
  [nova[i], nova[j]] = [nova[j], nova[i]];
  return nova;
}

function Editor(props: {
  secao: Secao;
  nome: string;
  pedirNome: () => void;
  onCancelar: () => void;
  onSalvo: (s: Secao) => void;
  onConflito: (s: Secao) => void;
}) {
  const s = props.secao;
  // Na edição, um campo que é só "[preencher]" vira campo vazio (com a dica "a preencher").
  const [base] = useState<Conteudo>(() => ({
    descricao: s.descricao,
    linhas: s.linhas.map((l) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, v.trim() === PREENCHER ? '' : v]))),
    itens: s.itens.map((i) => ({ ...i }))
  }));
  const [rascunho, setRascunho] = useState<Conteudo>(base);
  const [erro, setErro] = useState('');
  const [conflito, setConflito] = useState<Secao | null>(null);
  const [salvando, iniciar] = useTransition();
  const raiz = useRef<HTMLElement>(null);

  const alterado = JSON.stringify(rascunho) !== JSON.stringify(base);

  useEffect(() => {
    raiz.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (!alterado) return;
    const aviso = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', aviso);
    return () => window.removeEventListener('beforeunload', aviso);
  }, [alterado]);

  const setLinha = (i: number, col: string, v: string) =>
    setRascunho((r) => ({ ...r, linhas: r.linhas.map((l, k) => (k === i ? { ...l, [col]: v } : l)) }));
  const setItem = (i: number, mud: Partial<Item>) => setRascunho((r) => ({ ...r, itens: r.itens.map((it, k) => (k === i ? { ...it, ...mud } : it)) }));
  const novaLinha = (): Linha => Object.fromEntries(s.colunas.map((c) => [c.id, '']));

  const cancelar = () => {
    if (alterado && !window.confirm('Descartar as mudanças desta seção?')) return;
    props.onCancelar();
  };

  const salvar = () => {
    if (!props.nome.trim()) {
      setErro('Escreva seu nome no topo da página antes de salvar.');
      props.pedirNome();
      return;
    }
    setErro('');
    const limpo: Conteudo = {
      descricao: rascunho.descricao.trim(),
      linhas: rascunho.linhas.filter((l) => Object.values(l).some((v) => v.trim())).map((l) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, v.trim()]))),
      itens: rascunho.itens.filter((i) => i.texto.trim()).map((i) => ({ ...i, texto: i.texto.trim() }))
    };
    iniciar(async () => {
      const r = await salvarSecao({ id: s.id, versao: conflito?.versao ?? s.versao, editadoPor: props.nome, conteudo: limpo });
      if (r.ok) props.onSalvo(r.secao);
      else {
        setErro(r.erro);
        if (r.conflito) setConflito(r.conflito);
      }
    });
  };

  return (
    <section className="card org-secao org-editando" id={s.id} ref={raiz}>
      <Cabecalho secao={{ ...s, ...rascunho }}>
        <span className="pequeno muted">{alterado ? 'Alterações não salvas' : 'Editando'}</span>
      </Cabecalho>

      <label className="org-campo">
        <span>Texto de introdução</span>
        <textarea value={rascunho.descricao} onChange={(e) => setRascunho((r) => ({ ...r, descricao: e.target.value }))} rows={3} />
      </label>

      {s.colunas.length > 0 && (
        <div className="org-edit-linhas">
          <h3>Linhas da tabela</h3>
          {rascunho.linhas.map((l, i) => (
            <div key={i} className="org-edit-linha">
              <div className="org-edit-campos">
                {s.colunas.map((c) => (
                  <label key={c.id} className={c.largo ? 'org-campo largo' : 'org-campo'}>
                    <span>{c.nome}</span>
                    <textarea
                      rows={1}
                      value={l[c.id] ?? ''}
                      onChange={(e) => setLinha(i, c.id, e.target.value)}
                      className={pendente(l[c.id] ?? '') ? 'campo-vazio' : undefined}
                      placeholder="a preencher"
                    />
                  </label>
                ))}
              </div>
              <div className="org-edit-botoes" role="group" aria-label={`Linha ${i + 1}`}>
                <button type="button" className="btn-icone" onClick={() => setRascunho((r) => ({ ...r, linhas: mover(r.linhas, i, -1) }))} disabled={i === 0} aria-label="Subir linha" title="Subir">
                  ↑
                </button>
                <button
                  type="button"
                  className="btn-icone"
                  onClick={() => setRascunho((r) => ({ ...r, linhas: mover(r.linhas, i, 1) }))}
                  disabled={i === rascunho.linhas.length - 1}
                  aria-label="Descer linha"
                  title="Descer"
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="btn-icone perigo"
                  onClick={() => setRascunho((r) => ({ ...r, linhas: r.linhas.filter((_, k) => k !== i) }))}
                  aria-label="Remover linha"
                  title="Remover"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
          <button type="button" className="btn-texto btn-adicionar" onClick={() => setRascunho((r) => ({ ...r, linhas: [...r.linhas, novaLinha()] }))}>
            + Adicionar linha
          </button>
        </div>
      )}

      {s.listaTitulo && (
        <div className="org-edit-linhas">
          <h3>{s.listaTitulo}</h3>
          {rascunho.itens.map((it, i) => (
            <div key={i} className="org-edit-item">
              {s.listaTipo === 'tarefas' && <input type="checkbox" checked={!!it.feito} onChange={(e) => setItem(i, { feito: e.target.checked })} aria-label="Concluída" />}
              {s.listaTipo === 'numerada' && <span className="org-edit-n">{i + 1}.</span>}
              <textarea rows={2} value={it.texto} onChange={(e) => setItem(i, { texto: e.target.value })} aria-label={`Item ${i + 1}`} />
              <div className="org-edit-botoes">
                <button type="button" className="btn-icone" onClick={() => setRascunho((r) => ({ ...r, itens: mover(r.itens, i, -1) }))} disabled={i === 0} aria-label="Subir item">
                  ↑
                </button>
                <button
                  type="button"
                  className="btn-icone"
                  onClick={() => setRascunho((r) => ({ ...r, itens: mover(r.itens, i, 1) }))}
                  disabled={i === rascunho.itens.length - 1}
                  aria-label="Descer item"
                >
                  ↓
                </button>
                <button type="button" className="btn-icone perigo" onClick={() => setRascunho((r) => ({ ...r, itens: r.itens.filter((_, k) => k !== i) }))} aria-label="Remover item">
                  ✕
                </button>
              </div>
            </div>
          ))}
          <button type="button" className="btn-texto btn-adicionar" onClick={() => setRascunho((r) => ({ ...r, itens: [...r.itens, { texto: '', feito: false }] }))}>
            + Adicionar item
          </button>
        </div>
      )}

      <p className="pequeno muted">
        Dica: deixe um campo vazio (ou escreva <code>{PREENCHER}</code>) para ele aparecer como “a preencher”. Linhas totalmente vazias são descartadas ao salvar.
      </p>

      {erro && (
        <div className="aviso org-erro" role="alert" style={{ '--cor': 'var(--vermelho)' } as React.CSSProperties}>
          <p>{erro}</p>
          {conflito && (
            <p className="pequeno">
              Se salvar de novo, sua versão substitui a de {conflito.editadoPor || 'outra pessoa'}.{' '}
              <button type="button" className="btn-texto" onClick={() => props.onConflito(conflito)}>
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
          {salvando ? 'Salvando…' : 'Salvar seção'}
        </button>
      </div>
    </section>
  );
}
