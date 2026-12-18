import type { Metadata } from 'next';
import Link from 'next/link';
import { REGRAS } from '@/content/regras';
import { SETORES, getSetor } from '@/lib/setores';
import PainelFinanciamento from '@/components/PainelFinanciamento';
import ErroApi from '@/components/ErroApi';
import { lerFinanciamento, lerMensagens, modoDemonstracao } from '@/lib/n8n';
import { montarSemanas, semanasDemo, type Semana } from '@/lib/financiamento';
import { SETORES_MENSAGEM, ehSetorMensagem, montarMensagens } from '@/lib/mensagens';
import { lerArvore, usaApi } from '@/lib/api';
import { acharPorSlugOuId } from '@/lib/arvore';

type BlocoMensagens = { chave: string; nome: string; emoji: string; link: string; mensagem1: string; mensagem2: string };

// Pastas da árvore mostradas em cada setor (Atendimento mostra o Início e "Outros assuntos").
const PASTAS_DO_SETOR: Record<string, string[]> = { atendimento: ['inicio', 'geral'], locacao: ['locacao'], vendas: ['vendas'], financiamento: ['financiamento'] };

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Base de regras' };

export default async function RegrasPage({ searchParams }: { searchParams: Promise<{ setor?: string }> }) {
  const setor = getSetor((await searchParams).setor);
  const regras = REGRAS[setor.id];

  // Financiamento: indicadores semanais do Banco Central. Atendimento, Locação e Vendas: mensagens de boas-vindas do WhatsApp.
  let semanas: Semana[] = [];
  let mensagens: BlocoMensagens[] = [];
  let erro = '';
  try {
    // Atendimento mostra também o "Atendimento geral" (opção 4 do menu).
    const ids: string[] = setor.id === 'atendimento' ? ['atendimento', 'geral'] : [setor.id];
    const [s, m] = await Promise.all([
      setor.id === 'financiamento' ? (modoDemonstracao ? semanasDemo() : lerFinanciamento().then(montarSemanas)) : Promise.resolve([]),
      lerBlocos(setor.id, ids)
    ]);
    semanas = s;
    mensagens = m;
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
      {mensagens.length > 0 && (
        <section className="card regras-msg">
          <div className="regras-msg-topo">
            <h2>💬 Mensagens de boas-vindas no WhatsApp</h2>
            <Link href={mensagens[0].link} className="link-seta">
              Ver prévia e editar →
            </Link>
          </div>
          {mensagens.map((m) => {
            return (
              <div key={m.chave} className="regras-msg-grupo">
                {mensagens.length > 1 && (
                  <h3>
                    {m.emoji} {m.nome}
                  </h3>
                )}
                <div className="regras-msg-baloes">
                  {[m.mensagem1, m.mensagem2].filter((t) => t.trim()).map((t, i) => (
                    <p key={i}>
                      <small>Mensagem {i + 1}</small>
                      {t}
                    </p>
                  ))}
                </div>
              </div>
            );
          })}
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

/** Mensagens do setor: da árvore de pastas (API) ou do modo antigo (uma por setor). */
async function lerBlocos(setorId: string, ids: string[]): Promise<BlocoMensagens[]> {
  if (usaApi) {
    const { raizes } = await lerArvore();
    return (PASTAS_DO_SETOR[setorId] ?? [])
      .map((slug) => acharPorSlugOuId(raizes, slug))
      .filter((n) => n !== null)
      .map((n) => ({ chave: n.slug, nome: n.nome, emoji: n.icone, link: `/mensagens?pasta=${n.slug}`, mensagem1: n.mensagem1, mensagem2: n.mensagem2 }));
  }
  if (!ids.some(ehSetorMensagem)) return [];
  const todas = montarMensagens(await lerMensagens());
  return todas
    .filter((m) => ids.includes(m.setor))
    .map((m) => {
      const info = SETORES_MENSAGEM.find((x) => x.id === m.setor)!;
      return { chave: m.setor, nome: info.nome, emoji: info.emoji, link: `/mensagens?setor=${m.setor}`, mensagem1: m.mensagem1, mensagem2: m.mensagem2 };
    });
}
