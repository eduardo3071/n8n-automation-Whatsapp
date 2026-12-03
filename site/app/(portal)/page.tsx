import Link from 'next/link';
import ErroApi from '@/components/ErroApi';
import { listarPedidos } from '@/lib/n8n';
import { assunto, formataTelefone, tempoAtras, type Pedido } from '@/lib/pedidos';
import { SETORES } from '@/lib/setores';

function saudacao() {
  const h = Number(new Intl.DateTimeFormat('pt-BR', { hour: 'numeric', hour12: false, timeZone: 'America/Sao_Paulo' }).format(new Date()));
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

export default async function Inicio() {
  let pedidos: Pedido[] = [];
  let erro = '';
  try {
    pedidos = await listarPedidos();
  } catch (e) {
    erro = e instanceof Error ? e.message : 'Erro desconhecido.';
  }
  const abertos = pedidos.filter((p) => p.status === 'aberto');
  const andamento = pedidos.filter((p) => p.status === 'em andamento');
  const hoje = new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  const deHoje = pedidos.filter((p) => new Date(p.createdAt).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) === hoje);
  const data = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' }).format(new Date());

  return (
    <div className="pilha">
      <section className="hero">
        <p className="hero-data">{data}</p>
        <h1>{saudacao()}, equipe! 👋</h1>
        <p>Tudo o que vocês precisam no dia a dia: pedidos do WhatsApp, regras de cada setor, números e contatos.</p>
        <div className="hero-numeros">
          <Link href="/pedidos?status=aberto" className="hero-num">
            <b>{abertos.length}</b>
            <span>abertos</span>
          </Link>
          <Link href="/pedidos?status=em+andamento" className="hero-num">
            <b>{andamento.length}</b>
            <span>em andamento</span>
          </Link>
          <Link href="/painel" className="hero-num">
            <b>{deHoje.length}</b>
            <span>chegaram hoje</span>
          </Link>
        </div>
      </section>

      {erro && <ErroApi mensagem={erro} />}

      <section>
        <div className="titulo-linha">
          <h2>Esperando alguém</h2>
          <Link href="/pedidos" className="link-seta">Ver todos →</Link>
        </div>
        {abertos.length === 0 ? (
          <p className="card vazio">Nenhum pedido aberto. 🎉</p>
        ) : (
          <ul className="lista-mini">
            {abertos.slice(0, 5).map((p) => {
              const a = assunto(p.assunto);
              return (
                <li key={p.id}>
                  <Link href={`/pedidos?abrir=${p.id}`} className="mini">
                    <span className="mini-emoji" aria-hidden>{a.emoji}</span>
                    <span className="mini-texto">
                      <b>{p.nome || formataTelefone(p.telefone)}</b>
                      <small>{a.nome} · {p.resumo}</small>
                    </span>
                    <time className="muted">{tempoAtras(p.createdAt)}</time>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2>Setores</h2>
        <div className="grade-setores">
          {SETORES.map((s) => (
            <Link key={s.id} href={`/regras?setor=${s.id}`} className="setor" style={{ '--cor': s.cor } as React.CSSProperties}>
              <span className="setor-emoji" aria-hidden>{s.emoji}</span>
              <b>{s.nome}</b>
              <small>{s.descricao}</small>
              <span className="setor-seta" aria-hidden>→</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
