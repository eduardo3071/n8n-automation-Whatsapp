'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { copiarFotosKenlo } from '@/app/(portal)/imoveis/actions';

type Situacao = { fotosNoGoogle: number; equipeNoGoogle: number; fotosCopiadas: number; publicadosPendentes: number };

/**
 * As fotos antigas estão no Google do Kenlo e podem sumir com o cancelamento da assinatura.
 * Este cartão copia todas para o Supabase Storage, em lotes, mostrando o andamento.
 */
export default function CopiarFotosKenlo({ situacao }: { situacao: Situacao }) {
  const router = useRouter();
  const total = situacao.fotosNoGoogle + situacao.equipeNoGoogle;
  const [rodando, setRodando] = useState(false);
  const [feitas, setFeitas] = useState(0);
  const [mb, setMb] = useState(0);
  const [falhas, setFalhas] = useState<{ codigo: string; erro: string }[]>([]);
  const [erro, setErro] = useState('');
  const [fim, setFim] = useState(false);
  const parar = useRef(false);

  const copiar = async () => {
    setRodando(true);
    setErro('');
    parar.current = false;
    let depois = '';
    let tentativas = 0;
    for (;;) {
      if (parar.current) break;
      const r = await copiarFotosKenlo(depois).catch((e: unknown) => ({ ok: false as const, erro: e instanceof Error ? e.message : 'Falhou.' }));
      if (!r.ok) {
        // A Vercel às vezes corta um lote: tenta de novo algumas vezes antes de desistir.
        if (++tentativas <= 3) continue;
        setErro(`${r.erro} Clique de novo para continuar de onde parou.`);
        break;
      }
      tentativas = 0;
      setFeitas((n) => n + r.r.fotos + r.r.equipe);
      setMb((n) => Math.round((n + r.r.megabytes) * 10) / 10);
      if (r.r.falhas.length) setFalhas((f) => [...f, ...r.r.falhas]);
      if (!r.r.proximo) {
        setFim(true);
        setRodando(false);
        return; // sem refresh aqui: a página recarregada esconderia o cartão antes de mostrar o "pronto"
      }
      depois = r.r.proximo;
    }
    setRodando(false);
    router.refresh();
  };

  const pct = Math.min(100, Math.round((feitas / Math.max(1, total)) * 100));
  return (
    <section className="card imv-kenlo" aria-live="polite">
      <h2>📸 {total.toLocaleString('pt-BR')} fotos ainda estão no Kenlo</h2>
      <p className="muted">
        As fotos antigas dos anúncios{situacao.equipeNoGoogle ? ' e da página Nossa equipe' : ''} estão hospedadas no Google do Kenlo e podem sumir quando a
        assinatura for cancelada. Copie tudo para o nosso armazenamento (Supabase) <b>antes de cancelar</b>. Leva uns 10 minutos: deixe esta página aberta.
      </p>
      {(rodando || feitas > 0) && (
        <>
          <div className="imv-barra" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${pct}%` }} />
          </div>
          <p className="pequeno">
            {feitas.toLocaleString('pt-BR')} de {total.toLocaleString('pt-BR')} fotos copiadas ({mb.toLocaleString('pt-BR')} MB)
            {fim && ' — pronto! O site já usa as cópias. Pode recarregar a página.'}
          </p>
        </>
      )}
      {falhas.length > 0 && (
        <details className="pequeno">
          <summary>{falhas.length} imóvel(is) com foto que não abriu no Google</summary>
          <ul>
            {falhas.slice(0, 50).map((f, i) => (
              <li key={i}>
                {f.codigo}: {f.erro}
              </li>
            ))}
          </ul>
        </details>
      )}
      {erro && <p className="erro">{erro}</p>}
      <div className="acoes">
        {rodando ? (
          <button type="button" className="btn-texto" onClick={() => (parar.current = true)}>
            Pausar
          </button>
        ) : (
          !fim && (
            <button type="button" className="btn" onClick={copiar}>
              {feitas ? 'Continuar a cópia' : 'Copiar fotos do Kenlo'}
            </button>
          )
        )}
      </div>
    </section>
  );
}
