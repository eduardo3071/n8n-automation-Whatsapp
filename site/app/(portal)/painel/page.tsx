import type { Metadata } from 'next';
import ErroApi from '@/components/ErroApi';
import { listarPedidos } from '@/lib/n8n';
import { ASSUNTOS, STATUS, assunto, type Pedido } from '@/lib/pedidos';

export const metadata: Metadata = { title: 'Painel de números' };

const TZ = 'America/Sao_Paulo';
const diaChave = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: TZ }); // AAAA-MM-DD

export default async function PainelPage() {
  let pedidos: Pedido[] = [];
  let erro = '';
  try {
    pedidos = await listarPedidos();
  } catch (e) {
    erro = e instanceof Error ? e.message : 'Erro desconhecido.';
  }
  if (erro) return <ErroApi mensagem={erro} />;

  const total = pedidos.length;
  const porStatus = STATUS.map((s) => ({ ...s, n: pedidos.filter((p) => p.status === s.id).length }));

  const chaves = Object.keys(ASSUNTOS);
  const porAssunto = [...chaves, ...new Set(pedidos.map((p) => p.assunto).filter((a) => !chaves.includes(a)))]
    .map((id) => ({ id, ...assunto(id), n: pedidos.filter((p) => p.assunto === id).length }))
    .filter((a) => a.n > 0)
    .sort((a, b) => b.n - a.n);
  const maxAssunto = Math.max(1, ...porAssunto.map((a) => a.n));

  const dias = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(Date.now() - (13 - i) * 86400_000);
    return { chave: diaChave(d), rotulo: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: TZ }), n: 0 };
  });
  for (const p of pedidos) {
    const dia = dias.find((d) => d.chave === diaChave(new Date(p.createdAt)));
    if (dia) dia.n++;
  }
  const maxDia = Math.max(1, ...dias.map((d) => d.n));
  const semana = dias.slice(7).reduce((s, d) => s + d.n, 0);
  const semanaAnterior = dias.slice(0, 7).reduce((s, d) => s + d.n, 0);

  const responsaveis = Object.entries(
    pedidos.filter((p) => p.status !== 'concluido' && p.responsavel).reduce<Record<string, number>>((acc, p) => {
      acc[p.responsavel] = (acc[p.responsavel] ?? 0) + 1;
      return acc;
    }, {})
  ).sort((a, b) => b[1] - a[1]);
  const semDono = pedidos.filter((p) => p.status !== 'concluido' && !p.responsavel).length;

  return (
    <div className="pilha">
      <header>
        <h1>Painel de números</h1>
        <p className="muted">Pedidos registrados pelo assistente do WhatsApp (Locação).</p>
      </header>

      <div className="grade-numeros">
        <div className="card numero destaque">
          <small>Total de pedidos</small>
          <b>{total}</b>
          <span className="muted">{semana} nos últimos 7 dias ({semanaAnterior} na semana anterior)</span>
        </div>
        {porStatus.map((s) => (
          <div key={s.id} className="card numero" style={{ '--cor': s.cor } as React.CSSProperties}>
            <small><i className="ponto" aria-hidden />{s.nome}</small>
            <b>{s.n}</b>
            <span className="muted">{total ? Math.round((s.n / total) * 100) : 0}% do total</span>
          </div>
        ))}
      </div>

      <div className="duas-colunas">
        <section className="card">
          <h2>Pedidos por dia</h2>
          <p className="muted pequeno">Últimos 14 dias</p>
          <div className="colunas" role="img" aria-label={`Pedidos por dia: ${dias.map((d) => `${d.rotulo}: ${d.n}`).join(', ')}`}>
            {dias.map((d) => (
              <div key={d.chave} className="coluna" data-dica={`${d.rotulo}: ${d.n} pedido${d.n === 1 ? '' : 's'}`}>
                <i style={{ height: `${(d.n / maxDia) * 100}%` }} />
                <small>{d.rotulo.slice(0, 2)}</small>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <h2>Por assunto</h2>
          <p className="muted pequeno">Todos os pedidos</p>
          {porAssunto.length === 0 ? (
            <p className="muted">Sem pedidos ainda.</p>
          ) : (
            <ul className="barras">
              {porAssunto.map((a) => (
                <li key={a.id} data-dica={`${a.nome}: ${a.n}`}>
                  <span>{a.emoji} {a.nome}</span>
                  <span className="barra"><i style={{ width: `${(a.n / maxAssunto) * 100}%` }} /></span>
                  <b>{a.n}</b>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card">
        <h2>Quem está cuidando</h2>
        <p className="muted pequeno">Pedidos abertos e em andamento por responsável</p>
        <ul className="barras">
          {responsaveis.map(([nome, n]) => (
            <li key={nome}>
              <span>{nome}</span>
              <span className="barra"><i style={{ width: `${(n / Math.max(1, responsaveis[0][1], semDono)) * 100}%` }} /></span>
              <b>{n}</b>
            </li>
          ))}
          <li className="sem-dono">
            <span>Sem responsável</span>
            <span className="barra"><i style={{ width: `${(semDono / Math.max(1, responsaveis[0]?.[1] ?? 0, semDono)) * 100}%` }} /></span>
            <b>{semDono}</b>
          </li>
        </ul>
      </section>
    </div>
  );
}
