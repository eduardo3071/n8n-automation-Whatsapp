'use client';

import { useMemo, useState, useTransition } from 'react';
import { buscarIndicadoresAgora } from '@/app/(portal)/regras/actions';
import { dataBR, explicaModalidade, numBR, type Indicador, type Semana } from '@/lib/financiamento';

function Variacao({ atual, anterior, casas = 2, sufixo = '' }: { atual: number; anterior: number | null | undefined; casas?: number; sufixo?: string }) {
  if (anterior == null || !Number.isFinite(anterior)) return null;
  const d = Math.round((atual - anterior) * 10 ** casas) / 10 ** casas;
  if (d === 0) return <span className="fin-var igual">= sem mudança</span>;
  return (
    <span className={d > 0 ? 'fin-var sobe' : 'fin-var desce'} title={`Antes: ${numBR(anterior, casas)}${sufixo}`}>
      {d > 0 ? '▲' : '▼'} {numBR(Math.abs(d), casas)}
      {sufixo}
    </span>
  );
}

const CASAS: Record<string, number> = { selic: 2, tr: 4, ipca12: 2, poupanca: 4 };

function Card({ i, antes }: { i: Indicador; antes?: Indicador }) {
  const casas = CASAS[i.id] ?? 2;
  return (
    <div className="fin-card" title={i.explica}>
      <span>{i.nome}</span>
      <b>
        {numBR(i.valor, casas)}%<small>{i.unidade.replace('% ', '')}</small>
      </b>
      <Variacao atual={i.valor} anterior={antes?.valor} casas={casas} sufixo=" p.p." />
      <p>{i.explica}</p>
    </div>
  );
}

function Resumo({ texto }: { texto: string }) {
  const itens = texto
    .split('\n')
    .map((l) => l.replace(/^\s*[-•*]\s*/, '').trim())
    .filter(Boolean);
  if (!itens.length) return null;
  return (
    <div className="fin-resumo">
      <h3>O que mudou (resumo automático)</h3>
      <ul>
        {itens.map((l, k) => (
          <li key={k}>{l}</li>
        ))}
      </ul>
    </div>
  );
}

export default function PainelFinanciamento({ inicial, demonstracao }: { inicial: Semana[]; demonstracao: boolean }) {
  const [semanas, setSemanas] = useState(inicial);
  const [idx, setIdx] = useState(0);
  const [aba, setAba] = useState('sfh-tr');
  const [todos, setTodos] = useState(false);
  const [erro, setErro] = useState('');
  const [buscando, iniciar] = useTransition();

  const s = semanas[idx];
  const anterior = semanas[idx + 1];
  const modalidade = useMemo(() => s?.taxas.modalidades.find((m) => m.id === aba) ?? s?.taxas.modalidades[0], [s, aba]);

  const buscar = () => {
    setErro('');
    iniciar(async () => {
      const r = await buscarIndicadoresAgora();
      if (r.ok) {
        setSemanas(r.semanas);
        setIdx(0);
      } else setErro(r.erro);
    });
  };

  const botao = (
    <button type="button" className="btn btn-pequeno" onClick={buscar} disabled={buscando || demonstracao} title={demonstracao ? 'Disponível depois de configurar o n8n' : 'Busca os dados no Banco Central agora (leva até 1 minuto)'}>
      {buscando ? 'Buscando no Banco Central…' : '↻ Atualizar agora'}
    </button>
  );

  if (!s) {
    return (
      <section className="card fin">
        <div className="fin-topo">
          <h2>📈 Indicadores da semana</h2>
          {botao}
        </div>
        <p className="muted">Ainda não há dados. Eles chegam sozinhos toda segunda às 07:40, ou clique em “Atualizar agora”.</p>
        {erro && <p className="erro">{erro}</p>}
      </section>
    );
  }

  const bancos = (modalidade?.bancos ?? []).filter((b) => todos || b.principal);
  const maior = Math.max(...(modalidade?.bancos ?? []).map((b) => b.aoAno), 1);
  const menor = Math.min(...bancos.map((b) => b.aoAno));

  return (
    <section className="card fin" aria-labelledby="fin-titulo">
      <div className="fin-topo">
        <div>
          <h2 id="fin-titulo">📈 Indicadores da semana</h2>
          <p className="muted pequeno">
            Atualizado sozinho toda segunda às 07:40 com dados do Banco Central · semana de {dataBR(s.referencia)}
          </p>
        </div>
        <div className="fin-acoes">
          {semanas.length > 1 && (
            <label className="pequeno">
              <span className="sr-only">Semana</span>
              <select value={idx} onChange={(e) => setIdx(Number(e.target.value))} aria-label="Ver outra semana">
                {semanas.map((x, k) => (
                  <option key={x.referencia} value={k}>
                    {k === 0 ? 'Última: ' : ''}
                    {dataBR(x.referencia)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {botao}
        </div>
      </div>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {demonstracao && <p className="pequeno muted">Modo demonstração: números de exemplo.</p>}

      <div className="fin-cards">
        {s.indicadores.map((i) => (
          <Card key={i.id} i={i} antes={anterior?.indicadores.find((x) => x.id === i.id)} />
        ))}
      </div>

      {s.resumo && <Resumo texto={s.resumo} />}

      {modalidade && (
        <div className="fin">
          <div className="fin-topo">
            <div>
              <h3>Taxas de financiamento por banco · {s.taxas.mesNome}</h3>
              <p className="muted pequeno">
                Média ao ano informada pelos bancos ao Banco Central (sai com cerca de 1 mês de atraso). Variação contra {s.taxas.mesAnteriorNome || 'o mês anterior'}.
              </p>
            </div>
            <label className="pequeno" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <input type="checkbox" checked={todos} onChange={(e) => setTodos(e.target.checked)} style={{ width: 'auto' }} />
              Mostrar todos os bancos
            </label>
          </div>
          <div className="fin-abas" role="tablist" aria-label="Modalidade">
            {s.taxas.modalidades.map((m) => (
              <button key={m.id} type="button" role="tab" className="fin-aba" aria-selected={m.id === modalidade.id} onClick={() => setAba(m.id)}>
                {m.nome}
              </button>
            ))}
          </div>
          <p className="pequeno muted">{explicaModalidade(modalidade.id)}</p>
          {bancos.length === 0 ? (
            <p className="muted pequeno">Nenhum dos grandes bancos informou taxa nesta modalidade. Marque “Mostrar todos os bancos”.</p>
          ) : (
            <table className="fin-tabela">
              <thead>
                <tr>
                  <th>Banco</th>
                  <th className="num">Ao ano</th>
                  <th className="num">Ao mês</th>
                  <th className="fin-col-barra" aria-hidden />
                  <th className="num">vs. mês anterior</th>
                </tr>
              </thead>
              <tbody>
                {bancos.map((b) => (
                  <tr key={b.banco} className={b.principal ? 'principal' : ''}>
                    <td>
                      {b.banco}
                      {b.aoAno === menor && <span className="fin-melhor">menor</span>}
                    </td>
                    <td className="num">{numBR(b.aoAno)}%</td>
                    <td className="num">{numBR(b.aoMes)}%</td>
                    <td className="fin-col-barra">
                      <div className="fin-barra">
                        <i style={{ width: `${Math.max(6, (b.aoAno / maior) * 100)}%` }} />
                      </div>
                    </td>
                    <td className="num">
                      <Variacao atual={b.aoAno} anterior={b.anterior} sufixo=" p.p." />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <div className="fin-rodape pequeno muted">
        <span>Fonte: {s.fontes.join(' · ')}.</span>
        <span>Taxa de referência: a do cliente depende da análise de crédito. Sempre confirme na simulação do banco.</span>
      </div>
    </section>
  );
}
