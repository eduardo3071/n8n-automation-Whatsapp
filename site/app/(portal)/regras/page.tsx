import type { Metadata } from 'next';
import Link from 'next/link';
import { REGRAS } from '@/content/regras';
import { SETORES, getSetor } from '@/lib/setores';
import PainelFinanciamento from '@/components/PainelFinanciamento';
import ErroApi from '@/components/ErroApi';
import { lerFinanciamento, lerMensagens, modoDemonstracao } from '@/lib/n8n';
import { montarSemanas, semanasDemo, type Semana } from '@/lib/financiamento';
import { ehSetorMensagem, montarMensagens, type Mensagens } from '@/lib/mensagens';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Base de regras' };

export default async function RegrasPage({ searchParams }: { searchParams: Promise<{ setor?: string }> }) {
  const setor = getSetor((await searchParams).setor);
  const regras = REGRAS[setor.id];

  // Financiamento: indicadores semanais do Banco Central. Atendimento, Locação e Vendas: mensagens de boas-vindas do WhatsApp.
  let semanas: Semana[] = [];
  let mensagens: Mensagens | undefined;
  let erro = '';
  try {
    if (setor.id === 'financiamento') semanas = modoDemonstracao ? semanasDemo() : montarSemanas(await lerFinanciamento());
    else if (ehSetorMensagem(setor.id)) mensagens = montarMensagens(await lerMensagens()).find((m) => m.setor === setor.id);
  } catch (e) {
    erro = e instanceof Error ? e.message : 'Erro ao carregar.';
  }
  return (
    <div className="pilha" style={{ '--cor': setor.cor } as React.CSSProperties}>
      <header>
        <h1>Base de regras</h1>
        <p className="muted">Consulta rápida das regras de cada setor.</p>
      </header>
      <nav className="abas" aria-label="Setor">
        {SETORES.map((s) => (
          <Link
            key={s.id}
            href={`/regras?setor=${s.id}`}
            className={s.id === setor.id ? 'aba ativa' : 'aba'}
            style={{ '--cor': s.cor } as React.CSSProperties}
            aria-current={s.id === setor.id ? 'page' : undefined}
          >
            {s.emoji} {s.nome}
          </Link>
        ))}
      </nav>

      <div className="regras-topo">
        <h2>{setor.emoji} {setor.nome}</h2>
        {regras.atualizadoEm && <span className="muted">Atualizado em {regras.atualizadoEm}</span>}
      </div>
      {regras.aviso && <p className="aviso">{regras.aviso}</p>}

      {erro && <ErroApi titulo="Não consegui carregar os dados do n8n" mensagem={erro} />}
      {setor.id === 'financiamento' && !erro && <PainelFinanciamento inicial={semanas} demonstracao={modoDemonstracao} />}
      {mensagens && (
        <section className="card regras-msg">
          <div className="regras-msg-topo">
            <h2>💬 Mensagens de boas-vindas no WhatsApp</h2>
            <Link href={`/mensagens?setor=${setor.id}`} className="link-seta">
              Ver prévia e editar →
            </Link>
          </div>
          <div className="regras-msg-baloes">
            {[mensagens.mensagem1, mensagens.mensagem2].filter((t) => t.trim()).map((t, i) => (
              <p key={i}>
                <small>Mensagem {i + 1}</small>
                {t}
              </p>
            ))}
          </div>
        </section>
      )}

      <div className="grade-regras">
        {regras.secoes.map((sec, i) => (
          <section key={sec.titulo} className="card regra">
            <h3><span className="regra-n">{String(i + 1).padStart(2, '0')}</span>{sec.titulo}</h3>
            <ul>
              {sec.itens.map((it, j) => (
                <li key={j}>
                  {it.titulo && <b>{it.titulo}: </b>}
                  {it.texto}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
