'use client';

import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';
import { concluirConexao, type Conexao } from '@/app/(portal)/conectar-whatsapp/actions';

type FBLoginResponse = { authResponse?: { code?: string } | null; status?: string };
type FBSdk = {
  init: (o: Record<string, unknown>) => void;
  login: (cb: (r: FBLoginResponse) => void, o: Record<string, unknown>) => void;
};
declare global {
  interface Window {
    FB?: FBSdk;
    fbAsyncInit?: () => void;
  }
}

export default function ConectarWhatsApp({ appId, configId, versao }: { appId: string; configId: string; versao: string }) {
  const [pronto, setPronto] = useState(false);
  const [etapa, setEtapa] = useState<'inicio' | 'aguardando' | 'concluindo' | 'fim'>('inicio');
  const [evento, setEvento] = useState('');
  const [resultado, setResultado] = useState<Conexao>();
  const sessao = useRef<{ wabaId?: string; phoneNumberId?: string }>({});

  useEffect(() => {
    window.fbAsyncInit = () => {
      window.FB?.init({ appId, autoLogAppEvents: true, xfbml: false, version: versao });
      setPronto(true);
    };
    if (window.FB) window.fbAsyncInit();

    // A janela da Meta avisa como terminou (FINISH..., CANCEL, ERROR) e manda os IDs.
    const ouvir = (e: MessageEvent) => {
      if (!/^https:\/\/([a-z0-9-]+\.)*facebook\.com$/.test(e.origin)) return;
      try {
        const d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
        if (d?.type !== 'WA_EMBEDDED_SIGNUP') return;
        setEvento(String(d.event ?? ''));
        if (d.data?.waba_id) sessao.current.wabaId = String(d.data.waba_id);
        if (d.data?.phone_number_id) sessao.current.phoneNumberId = String(d.data.phone_number_id);
      } catch {
        // mensagens de outros scripts da Meta
      }
    };
    window.addEventListener('message', ouvir);
    return () => window.removeEventListener('message', ouvir);
  }, [appId, versao]);

  function iniciar() {
    if (!window.FB) return;
    setResultado(undefined);
    setEvento('');
    setEtapa('aguardando');
    window.FB.login(
      (r) => {
        const code = r.authResponse?.code;
        if (!code) {
          setEtapa('fim');
          setResultado({ ok: false, erro: 'O cadastro foi fechado antes de terminar.' });
          return;
        }
        setEtapa('concluindo');
        concluirConexao({ code, ...sessao.current }).then((res) => {
          setResultado(res);
          setEtapa('fim');
        });
      },
      {
        config_id: configId,
        response_type: 'code',
        override_default_response_type: true,
        extras: { setup: {}, featureType: 'whatsapp_business_app_onboarding', sessionInfoVersion: '3' }
      }
    );
  }

  return (
    <>
      <Script src="https://connect.facebook.net/pt_BR/sdk.js" strategy="afterInteractive" crossOrigin="anonymous" />
      <section className="card pilha">
        <h2>Antes de começar</h2>
        <ul className="passos">
          <li>Tenha em mãos o aparelho com o <b>app WhatsApp Business</b> do número, atualizado.</li>
          <li>Entre com o perfil do Facebook que é <b>administrador</b> do portfólio Essense Imóveis.</li>
          <li>Quando a Meta pedir, escolha <b>conectar o app WhatsApp Business existente</b> e escaneie o QR code pelo app.</li>
        </ul>
        <div className="acoes">
          <button className="btn btn-grande" style={{ width: 'auto' }} onClick={iniciar} disabled={!pronto || etapa === 'aguardando' || etapa === 'concluindo'}>
            {!pronto ? 'Carregando…' : etapa === 'aguardando' ? 'Siga na janela da Meta…' : etapa === 'concluindo' ? 'Concluindo…' : 'Conectar WhatsApp Business'}
          </button>
          {evento && <span className="muted pequeno">Meta: {evento}</span>}
        </div>
      </section>

      {resultado && !resultado.ok && (
        <div className="card erro-card" role="alert">
          <h2>Não deu certo</h2>
          <p>{resultado.erro}</p>
          <p className="muted">Mande um print desta tela para o suporte técnico.</p>
        </div>
      )}

      {resultado?.ok && (
        <section className="card pilha">
          <h2>✅ Conectado{resultado.nome ? `: ${resultado.nome}` : ''}</h2>
          <dl className="dados">
            <div><dt>Número</dt><dd>{resultado.numero || '—'}</dd></div>
            <div><dt>Identificação do número (phone_number_id)</dt><dd><code>{resultado.phoneNumberId || '—'}</code></dd></div>
            <div><dt>Identificação da conta (WABA ID)</dt><dd><code>{resultado.wabaId}</code></dd></div>
            <div><dt>Ligação da conta ao app</dt><dd>{resultado.inscricao === 'ok' ? 'feita' : resultado.inscricao}</dd></div>
          </dl>
          <div className="aviso" style={{ '--cor': 'var(--amarelo)' } as React.CSSProperties}>
            <b>Token de acesso (aparece só agora).</b> Copie e cole no n8n em <b>Credentials → WhatsApp (Essense) → Access Token</b>. Não
            envie por chat nem e-mail.
          </div>
          <textarea readOnly rows={4} value={resultado.token} onFocus={(e) => e.currentTarget.select()} aria-label="Token de acesso" />
          <div className="acoes">
            <button className="btn" onClick={() => navigator.clipboard.writeText(resultado.token ?? '')}>Copiar token</button>
          </div>
        </section>
      )}
    </>
  );
}
