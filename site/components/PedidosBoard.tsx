'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { salvarPedido } from '@/app/(portal)/pedidos/actions';
import { ASSUNTOS, STATUS, assunto, formataTelefone, nomeStatus, tempoAtras, type Pedido } from '@/lib/pedidos';

type Props = { pedidos: Pedido[]; statusInicial?: string; abrirId?: number; demo: boolean };

export default function PedidosBoard({ pedidos, statusInicial, abrirId, demo }: Props) {
  const [filtroStatus, setFiltroStatus] = useState(STATUS.some((s) => s.id === statusInicial) ? statusInicial! : 'todos');
  const [filtroAssunto, setFiltroAssunto] = useState('todos');
  const [busca, setBusca] = useState('');
  const [aberto, setAberto] = useState<number | undefined>(abrirId);

  const contagem = useMemo(() => {
    const c: Record<string, number> = { todos: pedidos.length };
    for (const p of pedidos) c[p.status] = (c[p.status] ?? 0) + 1;
    return c;
  }, [pedidos]);

  const visiveis = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return pedidos.filter(
      (p) =>
        (filtroStatus === 'todos' || p.status === filtroStatus) &&
        (filtroAssunto === 'todos' || p.assunto === filtroAssunto) &&
        (!q || [p.nome, p.cpf, p.telefone, p.resumo, p.resumoIa, p.responsavel].some((v) => v.toLowerCase().includes(q)))
    );
  }, [pedidos, filtroStatus, filtroAssunto, busca]);

  return (
    <div className="pilha">
      <div className="filtros">
        <div className="abas" role="tablist" aria-label="Status">
          {[{ id: 'todos', nome: 'Todos', cor: 'var(--verde-escuro)' }, ...STATUS].map((s) => (
            <button
              key={s.id}
              role="tab"
              aria-selected={filtroStatus === s.id}
              className={filtroStatus === s.id ? 'aba ativa' : 'aba'}
              style={{ '--cor': s.cor } as React.CSSProperties}
              onClick={() => setFiltroStatus(s.id)}
            >
              {s.nome} <span className="aba-n">{contagem[s.id] ?? 0}</span>
            </button>
          ))}
        </div>
        <div className="filtros-linha">
          <select value={filtroAssunto} onChange={(e) => setFiltroAssunto(e.target.value)} aria-label="Assunto">
            <option value="todos">Todos os assuntos</option>
            {Object.entries(ASSUNTOS).map(([id, a]) => (
              <option key={id} value={id}>{a.emoji} {a.nome}</option>
            ))}
          </select>
          <input type="search" placeholder="Buscar nome, CPF, telefone…" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar" />
        </div>
      </div>

      {visiveis.length === 0 ? (
        <p className="card vazio">Nenhum pedido com esses filtros.</p>
      ) : (
        <ul className="pedidos">
          {visiveis.map((p) => (
            <CartaoPedido key={p.id} p={p} aberto={aberto === p.id} alternar={() => setAberto(aberto === p.id ? undefined : p.id)} demo={demo} />
          ))}
        </ul>
      )}
    </div>
  );
}

function CartaoPedido({ p, aberto, alternar, demo }: { p: Pedido; aberto: boolean; alternar: () => void; demo: boolean }) {
  const router = useRouter();
  const [status, setStatus] = useState(p.status);
  const [responsavel, setResponsavel] = useState(p.responsavel);
  const [observacao, setObservacao] = useState(p.observacao);
  const [msg, setMsg] = useState<{ tipo: 'ok' | 'erro'; texto: string }>();
  const [salvando, iniciar] = useTransition();
  const a = assunto(p.assunto);
  const corStatus = STATUS.find((s) => s.id === p.status)?.cor;
  const mudou = status !== p.status || responsavel !== p.responsavel || observacao !== p.observacao;
  const wa = p.telefone.replace(/\D/g, '');

  function salvar() {
    setMsg(undefined);
    iniciar(async () => {
      const r = await salvarPedido({ id: p.id, status, responsavel, observacao });
      if (r.ok) {
        setMsg({ tipo: 'ok', texto: 'Salvo!' });
        router.refresh();
      } else setMsg({ tipo: 'erro', texto: r.erro ?? 'Erro ao salvar.' });
    });
  }

  return (
    <li className={aberto ? 'pedido aberto' : 'pedido'} style={{ '--cor': corStatus } as React.CSSProperties}>
      <button className="pedido-cabeca" onClick={alternar} aria-expanded={aberto}>
        <span className="pedido-emoji" aria-hidden>{a.emoji}</span>
        <span className="pedido-info">
          <b>{p.nome || 'Sem nome'}</b>
          <small>{a.nome} · {formataTelefone(p.telefone)}</small>
        </span>
        <span className="pedido-lado">
          <span className="selo" style={{ '--cor': corStatus } as React.CSSProperties}>{nomeStatus(p.status)}</span>
          <time className="muted">{tempoAtras(p.createdAt)}</time>
        </span>
      </button>
      <p className="pedido-resumo">{p.resumo || 'Sem resumo.'}</p>
      {!aberto && p.responsavel && <p className="pedido-resp muted">Com {p.responsavel}</p>}

      {aberto && (
        <div className="pedido-detalhes">
          {p.resumoIa && (
            <section className="pedido-resumo-ia">
              <h3>Resumo da conversa</h3>
              <p>{p.resumoIa}</p>
            </section>
          )}
          <dl>
            <div><dt>CPF</dt><dd>{p.cpf || '—'}</dd></div>
            <div><dt>Telefone</dt><dd>{formataTelefone(p.telefone)}</dd></div>
            <div><dt>Registrado</dt><dd>{p.createdAt ? new Date(p.createdAt).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '—'}</dd></div>
            <div><dt>Setor</dt><dd>Locação</dd></div>
          </dl>
          <div className="form-grade">
            <label>
              Status
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                {STATUS.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
              </select>
            </label>
            <label>
              Responsável
              <input value={responsavel} onChange={(e) => setResponsavel(e.target.value)} placeholder="Quem está cuidando" maxLength={80} />
            </label>
            <label className="largo">
              Observação interna
              <textarea value={observacao} onChange={(e) => setObservacao(e.target.value)} rows={3} maxLength={1000} placeholder="O que já foi feito, próximos passos…" />
            </label>
          </div>
          <div className="acoes">
            {wa && (
              <a className="btn btn-whats" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">
                Abrir no WhatsApp
              </a>
            )}
            <span className="espaco" />
            {msg && <span className={msg.tipo === 'ok' ? 'msg-ok' : 'erro'} role="status">{msg.texto}</span>}
            <button className="btn" onClick={salvar} disabled={!mudou || salvando || demo} title={demo ? 'Indisponível no modo demonstração' : undefined}>
              {salvando ? 'Salvando…' : 'Salvar'}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
