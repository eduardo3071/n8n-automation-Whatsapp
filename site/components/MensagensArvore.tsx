'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { salvarPasta, type Resultado } from '@/app/(portal)/organizacao/pastas-actions';
import {
  LIMITE_MENSAGEM,
  VARIAVEIS,
  aplicarVariaveis,
  avisosMensagens,
  comoChega,
  filtrar,
  indexar,
  oQueAcontece,
  opcoesMenu,
  type NoPasta,
  type Pasta
} from '@/lib/arvore';
import { ArvorePastas, CHAVE_CLIENTE, Celular, gravarLocal, lerLocal, marcarNaUrl, quando, useNome, type Fala } from './arvore-ui';

const MSG_SUBMENU: [string, string] = ['Certo! Sobre *{pasta}*, escolha uma opção ou escreva sua dúvida:', '{menu}'];
const MSG_FINAL: [string, string] = ['Pode mandar sua dúvida sobre *{pasta}*. 😊', ''];

export default function MensagensArvore({ inicial, foco }: { inicial: NoPasta[]; foco?: string }) {
  const [raizes, setRaizes] = useState(inicial);
  const porId = useMemo(() => indexar(raizes), [raizes]);
  const [selId, setSelId] = useState(foco ?? raizes[0]?.id ?? '');
  const [busca, setBusca] = useState('');
  const [cliente, setCliente] = useState('Maria Silva');
  const [sujo, setSujo] = useState(false);
  const { nome, mudar, pedir, ref } = useNome();
  const painel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const c = lerLocal(CHAVE_CLIENTE);
    if (c) setCliente(c);
  }, []);

  // Só as pastas que o cliente pode alcançar têm mensagens (as internas ficam de fora).
  const visiveis = useMemo(() => filtrarVisiveis(raizes), [raizes]);
  const filtro = useMemo(() => {
    const f = filtrar(visiveis, busca);
    return f;
  }, [visiveis, busca]);
  const sel = porId.get(selId)?.iaVe ? porId.get(selId)! : visiveis[0];

  const selecionar = (n: NoPasta) => {
    if (sujo && !window.confirm('Sair sem salvar as mensagens desta pasta?')) return;
    setSujo(false);
    setSelId(n.id);
    marcarNaUrl(n.slug);
    if (window.matchMedia('(max-width: 900px)').matches) painel.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  const aplicar = (r: Resultado) => {
    if (!r.ok) return false;
    setRaizes(r.raizes);
    return true;
  };

  if (!sel) return <p className="card vazio">Nenhuma pasta cadastrada.</p>;

  return (
    <div className="arv">
      <section className="card arv-topo">
        <p className="muted">
          Cada pasta da aba{' '}
          <Link href="/organizacao" className="org-link">
            Organização
          </Link>{' '}
          tem até duas mensagens, enviadas quando o cliente entra nela (pelo número do menu ou por uma palavra-chave). Use <code>{'{menu}'}</code> para
          mostrar as subpastas como opções numeradas: o menu se atualiza sozinho quando a equipe cria, renomeia ou reordena pastas.
        </p>
        <div className="org-ferramentas">
          <label className="org-campo">
            <span>Seu nome (aparece em quem editou)</span>
            <input ref={ref} value={nome} onChange={(e) => mudar(e.target.value)} placeholder="Ex.: Ana – Atendimento" maxLength={60} autoComplete="name" />
          </label>
          <label className="org-campo">
            <span>Nome do cliente na prévia</span>
            <input
              value={cliente}
              onChange={(e) => {
                setCliente(e.target.value);
                gravarLocal(CHAVE_CLIENTE, e.target.value);
              }}
              placeholder="Deixe vazio para ver sem nome"
              maxLength={60}
            />
          </label>
        </div>
      </section>

      <div className="arv-layout">
        <aside className="card arv-lado">
          <label className="org-campo arv-busca">
            <span className="pequeno muted">Buscar pasta</span>
            <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Ex.: boleto" />
          </label>
          <ArvorePastas
            raizes={visiveis}
            porId={porId}
            selecionada={sel.id}
            onSelecionar={selecionar}
            filtro={filtro}
            selo={(n) => {
              const avisos = avisosMensagens(n, n.mensagem1, n.mensagem2);
              return (
                <span className="arv-selos">
                  {n.paiId && !n.noMenu && <span className="arv-fora" title="Fora do menu: o cliente chega por palavra-chave" aria-label="fora do menu" />}
                  {n.responde === 'equipe' && <span title="A equipe responde" aria-label="a equipe responde">👥</span>}
                  {avisos.length > 0 && (
                    <span title={avisos.join(' ')} aria-label="tem aviso">
                      ⚠️
                    </span>
                  )}
                </span>
              );
            }}
          />
        </aside>
        <div className="arv-painel" ref={painel}>
          <EditorMensagens key={sel.id} n={sel} porId={porId} nome={nome} cliente={cliente} pedirNome={pedir} aplicar={aplicar} onSujo={setSujo} onSelecionar={selecionar} />
          <section className="card msg-ajuda">
            <h2>Dicas para escrever</h2>
            <ul>
              <li>
                <b>Negrito:</b> <code>*texto*</code> · <b>Itálico:</b> <code>_texto_</code> · <b>Riscado:</b> <code>~texto~</code>
              </li>
              {VARIAVEIS.map((v) => (
                <li key={v.chave}>
                  <code>{v.chave}</code> {v.exemplo}.
                </li>
              ))}
              <li>
                O cliente pode digitar <b>0</b> para voltar e <b>menu</b> para recomeçar a qualquer momento.
              </li>
              <li>Mensagens curtas funcionam melhor: uma ideia por mensagem, no máximo umas 5 linhas.</li>
              <li>Não coloque preços, prazos ou promessas que podem mudar: isso fica no conteúdo da pasta, na aba Organização.</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

/** Tira da árvore as pastas que a IA não vê (o cliente nunca chega nelas). */
function filtrarVisiveis(raizes: NoPasta[]): NoPasta[] {
  return raizes.filter((n) => n.iaVe).map((n) => ({ ...n, filhas: filtrarVisiveis(n.filhas) }));
}

/** A conversa do Início até a pasta, com o texto em edição na última etapa. */
function conversa(n: NoPasta, porId: Map<string, NoPasta>, textos: [string, string], cliente: string): Fala[] {
  const caminho: NoPasta[] = [];
  for (let x: NoPasta | undefined = n; x; x = x.paiId ? porId.get(x.paiId) : undefined) caminho.unshift(x);
  const falas: Fala[] = [];
  for (const x of caminho) {
    const ultima = x.id === n.id;
    falas.push({ de: 'cliente', texto: comoChega(x, porId) });
    const [m1, m2] = ultima ? textos : [x.mensagem1, x.mensagem2];
    for (const m of [m1, m2]) if (m.trim()) falas.push({ de: 'empresa', texto: aplicarVariaveis(m, x, cliente), destaque: ultima });
  }
  return falas;
}

function EditorMensagens(props: {
  n: NoPasta;
  porId: Map<string, NoPasta>;
  nome: string;
  cliente: string;
  pedirNome: () => void;
  aplicar: (r: Resultado) => boolean;
  onSujo: (v: boolean) => void;
  onSelecionar: (n: NoPasta) => void;
}) {
  const { n, porId } = props;
  const [textos, setTextos] = useState<[string, string]>([n.mensagem1, n.mensagem2]);
  const [versao, setVersao] = useState(n.versao);
  const [erro, setErro] = useState('');
  const [salvo, setSalvo] = useState(false);
  const [conflito, setConflito] = useState<Pasta | null>(null);
  const [salvando, iniciar] = useTransition();
  const refs = [useRef<HTMLTextAreaElement>(null), useRef<HTMLTextAreaElement>(null)];

  const mudou = textos[0] !== n.mensagem1 || textos[1] !== n.mensagem2;
  const avisos = avisosMensagens(n, textos[0], textos[1]);
  const pai = n.paiId ? porId.get(n.paiId) : undefined;
  const numero = pai ? opcoesMenu(pai).findIndex((f) => f.id === n.id) + 1 : 0;
  const { onSujo } = props;

  useEffect(() => onSujo(mudou), [mudou, onSujo]);
  // Depois de salvar, a pasta volta da API com a versão nova (e o texto como foi gravado).
  useEffect(() => {
    setTextos([n.mensagem1, n.mensagem2]);
    setVersao(n.versao);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n.versao]);
  useEffect(() => {
    if (!mudou) return;
    const aviso = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', aviso);
    return () => window.removeEventListener('beforeunload', aviso);
  }, [mudou]);

  const setTexto = (i: number, v: string) => {
    setSalvo(false);
    setTextos((t) => (i === 0 ? [v.slice(0, LIMITE_MENSAGEM), t[1]] : [t[0], v.slice(0, LIMITE_MENSAGEM)]));
  };

  /** Insere texto (ou envolve a seleção) no campo. */
  const inserir = (i: number, antes: string, depois = '') => {
    const el = refs[i].current;
    if (!el) return;
    const ini = el.selectionStart ?? el.value.length;
    const fim = el.selectionEnd ?? el.value.length;
    const sel = el.value.slice(ini, fim);
    setTexto(i, el.value.slice(0, ini) + antes + sel + depois + el.value.slice(fim));
    requestAnimationFrame(() => {
      el.focus();
      const pos = ini + antes.length + sel.length + (sel ? depois.length : 0);
      el.setSelectionRange(pos, pos);
    });
  };

  const salvar = () => {
    setErro('');
    if (!props.nome.trim()) {
      setErro('Escreva seu nome no topo da página antes de salvar.');
      props.pedirNome();
      return;
    }
    if (!textos[0].trim()) {
      setErro('A mensagem 1 não pode ficar vazia.');
      refs[0].current?.focus();
      return;
    }
    iniciar(async () => {
      const r = await salvarPasta({ id: n.id, versao, editadoPor: props.nome, dados: { mensagem1: textos[0], mensagem2: textos[1] } });
      if (props.aplicar(r)) setSalvo(true);
      else if (!r.ok) {
        setErro(r.erro);
        if (r.conflito) {
          setConflito(r.conflito);
          setVersao(r.conflito.versao);
        }
      }
    });
  };

  const sugestao = opcoesMenu(n).length ? MSG_SUBMENU : MSG_FINAL;
  const falas = useMemo(() => conversa(n, porId, textos, props.cliente), [n, porId, textos, props.cliente]);

  return (
    <section
      className="card org-secao msg-secao arv-msg-editor"
      style={{ '--cor': n.respondeEfetivo === 'equipe' ? 'var(--vendas)' : 'var(--locacao)' } as React.CSSProperties}
      onKeyDown={(e) => (e.ctrlKey || e.metaKey) && e.key === 'Enter' && (e.preventDefault(), salvar())}
    >
      <div className="msg-topo">
        <div className="org-titulo">
          <span className="org-icone" aria-hidden>
            {n.icone}
          </span>
          <div>
            <p className="pequeno muted">{n.caminho.slice(0, -1).join(' › ') || 'Primeira mensagem do cliente'}</p>
            <h2>{n.nome}</h2>
            <p className="muted pequeno">{n.editadoPor ? `Editado por ${n.editadoPor} em ${quando(n.versao)}` : 'Texto inicial (ainda não editado pela equipe)'}</p>
          </div>
        </div>
        <Link href={`/organizacao?pasta=${n.slug}`} className="link-seta">
          Ver na Organização →
        </Link>
      </div>

      <dl className="msg-quando">
        <div>
          <dt>Quando é enviada</dt>
          <dd>
            {!pai
              ? 'Na primeira mensagem do cliente, depois de 24 h sem conversa ou quando ele digita “menu”.'
              : `Quando o cliente ${numero ? `responde ${numero} no menu de ${pai.nome}` : `está em ${pai.nome}`}${
                  n.palavrasChave.length ? ` ou escreve ${n.palavrasChave.slice(0, 4).map((p) => `“${p}”`).join(', ')}` : ''
                }.`}
          </dd>
        </div>
        <div>
          <dt>Depois</dt>
          <dd>{oQueAcontece(n)}</dd>
        </div>
      </dl>

      <div className="msg-corpo">
        <div className="msg-textos">
          {[0, 1].map((i) => (
            <div key={i} className="msg-bloco">
              <label className="msg-bloco-topo" htmlFor={`m${i}`}>
                <b>Mensagem {i + 1}</b>
                {i === 1 && <span className="muted pequeno">opcional</span>}
              </label>
              <div className="msg-barra-ferr" role="toolbar" aria-label={`Formatar mensagem ${i + 1}`}>
                <button type="button" className="btn-icone" title="Negrito (*texto*)" onClick={() => inserir(i, '*', '*')}>
                  <b>N</b>
                </button>
                <button type="button" className="btn-icone" title="Itálico (_texto_)" onClick={() => inserir(i, '_', '_')}>
                  <i>I</i>
                </button>
                {VARIAVEIS.map((v) => (
                  <button key={v.chave} type="button" className="msg-var" title={v.exemplo} onClick={() => inserir(i, v.chave)}>
                    + {v.nome}
                  </button>
                ))}
                <button type="button" className="msg-var" title="Emoji" onClick={() => inserir(i, '😊')}>
                  😊
                </button>
              </div>
              <textarea id={`m${i}`} ref={refs[i]} value={textos[i]} onChange={(e) => setTexto(i, e.target.value)} rows={i === 0 ? 3 : 5} />
              <div className="msg-rodape-campo">
                <button type="button" className="btn-texto" onClick={() => setTexto(i, sugestao[i])}>
                  Usar sugestão
                </button>
                <span className={textos[i].length > LIMITE_MENSAGEM * 0.9 ? 'contador alerta' : 'contador'}>
                  {textos[i].length}/{LIMITE_MENSAGEM}
                </span>
              </div>
            </div>
          ))}
          {avisos.map((a) => (
            <p key={a} className="aviso pequeno" role="status" style={{ '--cor': 'var(--vermelho)' } as React.CSSProperties}>
              {a}
            </p>
          ))}
          {opcoesMenu(n).length > 0 && (
            <div className="arv-bloco">
              <h3 className="pequeno">Opções que {'{menu}'} mostra agora</h3>
              <ol className="arv-opcoes pequeno">
                {opcoesMenu(n).map((f) => (
                  <li key={f.id}>
                    <button type="button" className="btn-texto" onClick={() => props.onSelecionar(f)}>
                      {f.icone} {f.nome}
                    </button>
                  </li>
                ))}
              </ol>
              <p className="pequeno muted">Para mudar a ordem, os nomes ou o resumo de cada opção, use a aba Organização.</p>
            </div>
          )}
        </div>
        <Celular falas={falas} />
      </div>

      {erro && (
        <div className="aviso org-erro" role="alert" style={{ '--cor': 'var(--vermelho)' } as React.CSSProperties}>
          <p>{erro}</p>
          {conflito && (
            <p>
              <button type="button" className="btn-texto" onClick={() => window.location.reload()}>
                Descartar a minha e ver a versão atual
              </button>{' '}
              ou clique em Salvar de novo para gravar a sua por cima.
            </p>
          )}
        </div>
      )}

      <div className="acoes org-barra">
        <button type="button" className="btn-texto" onClick={() => setTextos([n.mensagem1, n.mensagem2])} disabled={salvando || !mudou}>
          Desfazer
        </button>
        <span className="espaco" />
        <span className="muted pequeno msg-dica-tecla" role="status">
          {salvo && !mudou ? '✓ Salvo. O assistente já usa na próxima mensagem.' : mudou ? 'Mudanças não salvas · Ctrl+Enter salva' : 'Sem mudanças'}
        </span>
        <button type="button" className="btn" onClick={salvar} disabled={salvando || (!mudou && !conflito)}>
          {salvando ? 'Salvando…' : 'Salvar mensagens'}
        </button>
      </div>
    </section>
  );
}
