'use client';

import { Fragment, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { salvarMensagens } from '@/app/(portal)/mensagens/actions';
import {
  LIMITE,
  PADRAO,
  SETORES_MENSAGEM,
  VARIAVEIS,
  aplicarVariaveis,
  type InfoSetor,
  type Mensagens,
  type SetorMensagem
} from '@/lib/mensagens';

const CHAVE_NOME = 'portal_nome';
const CHAVE_CLIENTE = 'portal_cliente_previa';

function quando(iso: string) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
}

function lerLocal(chave: string) {
  try {
    return localStorage.getItem(chave) ?? '';
  } catch {
    return '';
  }
}
function gravarLocal(chave: string, v: string) {
  try {
    localStorage.setItem(chave, v);
  } catch {
    /* navegador sem armazenamento */
  }
}

/** Formatação do WhatsApp: *negrito*, _itálico_, ~riscado~. */
const RE_FORMATO = /(\*[^*\n]+\*|_[^_\n]+_|~[^~\n]+~)/g;
function TextoWhats({ texto }: { texto: string }) {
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

const VARIAVEIS_OK = new Set(VARIAVEIS.map((v) => v.chave.toLowerCase()));
function variaveisDesconhecidas(t: string) {
  return [...new Set((t.match(/\{[^}\s]{1,30}\}/g) ?? []).filter((v) => !VARIAVEIS_OK.has(v.toLowerCase())))];
}

const PERGUNTA_CLIENTE: Record<SetorMensagem, string> = {
  atendimento: 'Oi, boa tarde!',
  locacao: '1',
  vendas: '2',
  financiamento: '3',
  geral: '4'
};

function Celular({ setor, m1, m2, cliente }: { setor: SetorMensagem; m1: string; m2: string; cliente: string }) {
  const agora = new Date();
  const hora = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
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
      <div className="zap-conversa">
        <p className="zap-balao zap-cliente">
          {PERGUNTA_CLIENTE[setor]}
          <time>{hora}</time>
        </p>
        {[m1, m2].map((m, i) =>
          m.trim() ? (
            <p key={i} className="zap-balao zap-empresa">
              <TextoWhats texto={aplicarVariaveis(m, cliente, agora)} />
              <time>{hora}</time>
            </p>
          ) : null
        )}
      </div>
    </div>
  );
}

function BotaoCopiar({ texto, rotulo }: { texto: string; rotulo: string }) {
  const [feito, setFeito] = useState(false);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      const t = document.createElement('textarea');
      t.value = texto;
      document.body.appendChild(t);
      t.select();
      document.execCommand('copy');
      t.remove();
    }
    setFeito(true);
    setTimeout(() => setFeito(false), 1800);
  };
  return (
    <button type="button" className="btn-texto msg-copiar" onClick={copiar} aria-live="polite">
      {feito ? '✓ Copiado' : `⧉ ${rotulo}`}
    </button>
  );
}

export default function MensagensEditor({ inicial, demonstracao, foco }: { inicial: Mensagens[]; demonstracao: boolean; foco?: SetorMensagem }) {
  const [lista, setLista] = useState(inicial);
  const [nome, setNome] = useState('');
  const [cliente, setCliente] = useState('Maria Silva');
  const [editando, setEditando] = useState<SetorMensagem | null>(null);
  const nomeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setNome(lerLocal(CHAVE_NOME));
    const c = lerLocal(CHAVE_CLIENTE);
    if (c) setCliente(c);
    if (foco) document.getElementById(foco)?.scrollIntoView({ block: 'start' });
  }, [foco]);

  const trocar = (m: Mensagens) => setLista((l) => l.map((x) => (x.setor === m.setor ? m : x)));
  const pedirNome = () => {
    nomeRef.current?.focus();
    nomeRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };

  return (
    <div className="msg">
      <section className="card msg-fluxo" aria-label="Como o WhatsApp usa estas mensagens">
        <h2>Como funciona no WhatsApp</h2>
        <ol className="msg-passos">
          <li>
            <span className="msg-passo-n">1</span>
            <span>
              Cliente manda a <b>primeira mensagem</b>
            </span>
          </li>
          <li>
            <a href="#atendimento" className="msg-passo" style={{ '--cor': 'var(--atendimento)' } as React.CSSProperties}>
              💬 Atendimento <small>mensagens 1 e 2</small>
            </a>
          </li>
          <li>
            <span className="msg-passo-n">2</span>
            <span>
              Cliente <b>escolhe o setor</b>
            </span>
          </li>
          <li className="msg-ramos">
            <a href="#locacao" className="msg-passo" style={{ '--cor': 'var(--locacao)' } as React.CSSProperties}>
              🔑 Locação <small>assistente responde as dúvidas</small>
            </a>
            <a href="#vendas" className="msg-passo" style={{ '--cor': 'var(--vendas)' } as React.CSSProperties}>
              🏡 Vendas <small>corretor assume a conversa</small>
            </a>
            <a href="#financiamento" className="msg-passo" style={{ '--cor': 'var(--financiamento)' } as React.CSSProperties}>
              💰 Financiamento <small>equipe de crédito assume</small>
            </a>
            <a href="#geral" className="msg-passo" style={{ '--cor': 'var(--atendimento)' } as React.CSSProperties}>
              🙋 Atendimento geral <small>alguém da equipe assume</small>
            </a>
          </li>
        </ol>
        <div className="org-ferramentas">
          <label className="org-campo">
            <span>Seu nome (aparece em quem editou)</span>
            <input
              ref={nomeRef}
              value={nome}
              onChange={(e) => {
                setNome(e.target.value);
                gravarLocal(CHAVE_NOME, e.target.value);
              }}
              placeholder="Ex.: Ana – Atendimento"
              maxLength={60}
              autoComplete="name"
            />
          </label>
          <label className="org-campo">
            <span>Nome do cliente na prévia e no “Copiar”</span>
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
        {demonstracao && <p className="pequeno muted">Modo demonstração: dá para editar e ver a prévia, mas só salva depois de configurar o n8n na Vercel.</p>}
      </section>

      {SETORES_MENSAGEM.map((info) => {
        const m = lista.find((x) => x.setor === info.id)!;
        return editando === info.id ? (
          <Editor
            key={info.id + m.versao}
            info={info}
            m={m}
            nome={nome}
            cliente={cliente}
            pedirNome={pedirNome}
            onFechar={() => setEditando(null)}
            onSalvo={(n) => {
              trocar(n);
              setEditando(null);
            }}
            onConflito={trocar}
          />
        ) : (
          <Visualizacao key={info.id} info={info} m={m} cliente={cliente} bloqueado={editando !== null} onEditar={() => setEditando(info.id)} />
        );
      })}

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
          <li>Mensagens curtas funcionam melhor: uma ideia por mensagem, no máximo umas 5 linhas.</li>
          <li>Não coloque preços, prazos ou promessas que podem mudar: isso fica com a equipe.</li>
        </ul>
      </section>
    </div>
  );
}

function Cabecalho({ info, m }: { info: InfoSetor; m: Mensagens }) {
  return (
    <div className="org-cabeca">
      <span className="org-icone" aria-hidden>
        {info.emoji}
      </span>
      <div>
        <h2>{info.nome}</h2>
        <p className="muted pequeno">
          {m.versao ? `Editado por ${m.editadoPor || 'alguém'} em ${quando(m.versao)}` : 'Texto padrão (ainda não editado pela equipe)'}
        </p>
      </div>
    </div>
  );
}

function QuandoSai({ info }: { info: InfoSetor }) {
  return (
    <dl className="msg-quando">
      <div>
        <dt>Quando é enviada</dt>
        <dd>{info.quando}</dd>
      </div>
      <div>
        <dt>Depois</dt>
        <dd>{info.depois}</dd>
      </div>
    </dl>
  );
}

function Visualizacao({ info, m, cliente, bloqueado, onEditar }: { info: InfoSetor; m: Mensagens; cliente: string; bloqueado: boolean; onEditar: () => void }) {
  return (
    <section id={info.id} className="card org-secao msg-secao" style={{ '--cor': info.cor } as React.CSSProperties}>
      <div className="msg-topo">
        <Cabecalho info={info} m={m} />
        <button type="button" className="btn" onClick={onEditar} disabled={bloqueado} title={bloqueado ? 'Termine a outra edição primeiro' : undefined}>
          ✎ Editar
        </button>
      </div>
      <div className="msg-corpo">
        <div className="msg-textos">
          <QuandoSai info={info} />
          {[m.mensagem1, m.mensagem2].map((t, i) => (
            <div key={i} className="msg-bloco">
              <div className="msg-bloco-topo">
                <b>Mensagem {i + 1}</b>
                {t.trim() && <BotaoCopiar texto={aplicarVariaveis(t, cliente)} rotulo="Copiar" />}
              </div>
              {t.trim() ? <p className="msg-texto">{t}</p> : <p className="muted pequeno">Sem segunda mensagem: o cliente recebe só a primeira.</p>}
            </div>
          ))}
        </div>
        <Celular setor={info.id} m1={m.mensagem1} m2={m.mensagem2} cliente={cliente} />
      </div>
    </section>
  );
}

function Editor({
  info,
  m,
  nome,
  cliente,
  pedirNome,
  onFechar,
  onSalvo,
  onConflito
}: {
  info: InfoSetor;
  m: Mensagens;
  nome: string;
  cliente: string;
  pedirNome: () => void;
  onFechar: () => void;
  onSalvo: (m: Mensagens) => void;
  onConflito: (m: Mensagens) => void;
}) {
  const [textos, setTextos] = useState<[string, string]>([m.mensagem1, m.mensagem2]);
  const [versao, setVersao] = useState(m.versao);
  const [erro, setErro] = useState('');
  const [conflito, setConflito] = useState<Mensagens | null>(null);
  const [salvando, iniciar] = useTransition();
  const refs = [useRef<HTMLTextAreaElement>(null), useRef<HTMLTextAreaElement>(null)];

  const mudou = textos[0] !== m.mensagem1 || textos[1] !== m.mensagem2;
  const desconhecidas = useMemo(() => variaveisDesconhecidas(textos.join(' ')), [textos]);

  useEffect(() => {
    if (!mudou) return;
    const aviso = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', aviso);
    return () => window.removeEventListener('beforeunload', aviso);
  }, [mudou]);

  useEffect(() => {
    refs[0].current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setTexto = (i: number, v: string) => setTextos((t) => (i === 0 ? [v, t[1]] : [t[0], v]));

  /** Insere texto (ou envolve a seleção) no campo que está sendo editado. */
  const inserir = (i: number, antes: string, depois = '') => {
    const el = refs[i].current;
    if (!el) return;
    const ini = el.selectionStart ?? el.value.length;
    const fim = el.selectionEnd ?? el.value.length;
    const sel = el.value.slice(ini, fim);
    const novo = el.value.slice(0, ini) + antes + sel + depois + el.value.slice(fim);
    setTexto(i, novo.slice(0, LIMITE));
    requestAnimationFrame(() => {
      el.focus();
      const pos = ini + antes.length + sel.length + (sel ? depois.length : 0);
      el.setSelectionRange(pos, pos);
    });
  };

  const cancelar = () => {
    if (mudou && !window.confirm('Descartar as mudanças nestas mensagens?')) return;
    onFechar();
  };

  const salvar = () => {
    setErro('');
    if (!nome.trim()) {
      setErro('Escreva seu nome no topo da página antes de salvar.');
      pedirNome();
      return;
    }
    if (!textos[0].trim()) {
      setErro('A mensagem 1 não pode ficar vazia.');
      refs[0].current?.focus();
      return;
    }
    iniciar(async () => {
      const r = await salvarMensagens({ setor: info.id, mensagem1: textos[0], mensagem2: textos[1], versao, editadoPor: nome });
      if (r.ok) {
        onSalvo(r.mensagens);
      } else {
        setErro(r.erro);
        if (r.conflito) {
          setConflito(r.conflito);
          setVersao(r.conflito.versao); // o próximo "Salvar" sobrescreve conscientemente
        }
      }
    });
  };

  const teclas = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      salvar();
    }
    if (e.key === 'Escape') cancelar();
  };

  return (
    <section id={info.id} className="card org-secao org-editando msg-secao" style={{ '--cor': info.cor } as React.CSSProperties} onKeyDown={teclas}>
      <div className="msg-topo">
        <Cabecalho info={info} m={m} />
        <span className="selo-falta">Editando</span>
      </div>
      <div className="msg-corpo">
        <div className="msg-textos">
          <QuandoSai info={info} />
          {info.id === 'atendimento' && (
            <p className="aviso pequeno">
              O assistente entende <b>1 = Locação</b>, <b>2 = Vendas</b>, <b>3 = Financiamento</b> e <b>4 = Atendimento geral</b> (e também palavras como
              alugar, boleto, comprar, vender, financiar, FGTS, atendente). Pode mudar o texto à vontade, mas mantenha esses números: se mudar a ordem do
              menu, avise quem cuida do n8n.
            </p>
          )}
          {[0, 1].map((i) => (
            <div key={i} className="msg-bloco">
              <label className="msg-bloco-topo" htmlFor={`${info.id}-m${i}`}>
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
                <button type="button" className="msg-var" title="Emoji de aceno" onClick={() => inserir(i, '👋')}>
                  👋
                </button>
                <button type="button" className="msg-var" title="Emoji sorrindo" onClick={() => inserir(i, '😊')}>
                  😊
                </button>
              </div>
              <textarea
                id={`${info.id}-m${i}`}
                ref={refs[i]}
                value={textos[i]}
                onChange={(e) => setTexto(i, e.target.value.slice(0, LIMITE))}
                rows={i === 0 ? 3 : 6}
                placeholder={i === 0 ? 'Ex.: {saudacao}, {nome}! Aqui é a Essense Imóveis.' : 'Deixe vazio para enviar só a mensagem 1.'}
              />
              <div className="msg-rodape-campo">
                <button type="button" className="btn-texto" onClick={() => setTexto(i, i === 0 ? PADRAO[info.id].mensagem1 : PADRAO[info.id].mensagem2)}>
                  Usar texto padrão
                </button>
                <span className={textos[i].length > LIMITE * 0.9 ? 'contador alerta' : 'contador'}>
                  {textos[i].length}/{LIMITE}
                </span>
              </div>
            </div>
          ))}
          {desconhecidas.length > 0 && (
            <p className="aviso pequeno" role="status" style={{ '--cor': 'var(--vermelho)' } as React.CSSProperties}>
              {desconhecidas.join(', ')} não é uma variável conhecida: o cliente vai ver exatamente assim. Use só {VARIAVEIS.map((v) => v.chave).join(' ou ')}.
            </p>
          )}
        </div>
        <Celular setor={info.id} m1={textos[0]} m2={textos[1]} cliente={cliente} />
      </div>

      {erro && (
        <div className="aviso org-erro" role="alert" style={{ '--cor': 'var(--vermelho)' } as React.CSSProperties}>
          <p>{erro}</p>
          {conflito && (
            <p>
              <button
                type="button"
                className="btn-texto"
                onClick={() => {
                  onConflito(conflito);
                  onFechar();
                }}
              >
                Descartar a minha e ver a versão atual
              </button>{' '}
              ou clique em Salvar de novo para gravar a sua por cima.
            </p>
          )}
        </div>
      )}

      <div className="acoes org-barra">
        <button type="button" className="btn-texto" onClick={cancelar} disabled={salvando}>
          Cancelar
        </button>
        <span className="espaco" />
        <span className="muted pequeno msg-dica-tecla">{mudou ? 'Mudanças não salvas · Ctrl+Enter salva' : 'Sem mudanças'}</span>
        <button type="button" className="btn" onClick={salvar} disabled={salvando || (!mudou && !conflito)}>
          {salvando ? 'Salvando…' : 'Salvar mensagens'}
        </button>
      </div>
    </section>
  );
}
