'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { apagarImovel, criarImovel, salvarImovel } from '@/app/(portal)/imoveis/actions';
import type { Foto, ImovelSite, Opcoes } from '@/lib/imoveis-site';

type Dados = Omit<ImovelSite, 'versao' | 'slug' | 'atualizadoEm' | 'criadoEm' | 'url'>;

export const VAZIO: Dados = {
  codigo: '', titulo: '', tipo: '', categoria: 'Residencial', finalidade: 'venda', valorVenda: 0, valorLocacao: 0, condominio: 0, iptu: 0,
  cidade: 'Suzano', bairro: '', uf: 'SP', empreendimento: '', areaUtil: 0, areaTotal: 0, quartos: 0, suites: 0, banheiros: 0, vagas: 0,
  descricao: '', caracteristicas: [], aceitaFinanciamento: false, aceitaPermuta: false, fgts: false, destaque: false, fotos: [],
  corretor: null, publicado: false
};

const CAMPOS = Object.keys(VAZIO) as (keyof Dados)[];
const mini = (u: string) => (/googleusercontent\.com/.test(u) ? u.replace(/=w\d+-h\d+$/, '=w320-h240') : u);
const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
function separar(i: ImovelSite | null): Dados {
  const d = { ...VAZIO };
  if (i) for (const k of CAMPOS) (d as Record<string, unknown>)[k] = i[k] ?? VAZIO[k];
  return d;
}

/** Reduz a foto no navegador (o celular tira fotos de 5 a 10 MB): grande até 1600 px e miniatura até 640 px. */
async function reduzir(arquivo: File, lado: number, qualidade: number) {
  const img = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
  const escala = Math.min(1, lado / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * escala);
  c.height = Math.round(img.height * escala);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return new Promise<Blob>((ok, falha) => c.toBlob((b) => (b ? ok(b) : falha(new Error('Não deu para ler a foto.'))), 'image/jpeg', qualidade));
}

async function subir(codigo: string, blob: Blob) {
  const r = await fetch(`/imoveis/fotos?codigo=${encodeURIComponent(codigo)}`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
  const d = (await r.json().catch(() => ({}))) as { url?: string; erro?: string };
  if (!r.ok || !d.url) throw new Error(d.erro || `Falha ao enviar (${r.status}).`);
  return d.url;
}

function Numero({ rotulo, valor, mudar, dinheiro, dica }: { rotulo: string; valor: number; mudar: (n: number) => void; dinheiro?: boolean; dica?: string }) {
  return (
    <label className="imv-campo">
      <span>{rotulo}</span>
      <div className={dinheiro ? 'imv-dinheiro' : undefined}>
        {dinheiro && <i aria-hidden>R$</i>}
        <input type="number" inputMode="decimal" min={0} step={dinheiro ? 1000 : 1} value={valor || ''} placeholder="0" onChange={(e) => mudar(Math.max(0, Number(e.target.value) || 0))} />
      </div>
      {dinheiro && valor >= 1000 && <small className="muted">{valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })}</small>}
      {dica && <small className="muted">{dica}</small>}
    </label>
  );
}

function Fotos({ codigo, fotos, mudar }: { codigo: string; fotos: Foto[]; mudar: (f: Foto[]) => void }) {
  const [enviando, setEnviando] = useState('');
  const [erro, setErro] = useState('');
  const entrada = useRef<HTMLInputElement>(null);
  const atual = useRef(fotos);
  atual.current = fotos;

  async function adicionar(arquivos: FileList | null) {
    if (!arquivos?.length) return;
    setErro('');
    const lista = [...arquivos].filter((a) => a.type.startsWith('image/'));
    for (let n = 0; n < lista.length; n++) {
      setEnviando(`Enviando ${n + 1} de ${lista.length}…`);
      try {
        const [g, m] = await Promise.all([reduzir(lista[n], 1600, 0.82), reduzir(lista[n], 640, 0.78)]);
        const [ug, um] = await Promise.all([subir(codigo, g), subir(codigo, m)]);
        mudar([...atual.current, { g: ug, m: um, legenda: '' }]);
      } catch (e) {
        setErro(`${lista[n].name}: ${e instanceof Error ? e.message : 'erro'}`);
      }
    }
    setEnviando('');
    if (entrada.current) entrada.current.value = '';
  }

  const mover = (de: number, para: number) => {
    if (para < 0 || para >= fotos.length) return;
    const l = [...fotos];
    const [f] = l.splice(de, 1);
    l.splice(para, 0, f);
    mudar(l);
  };

  return (
    <div className="imv-fotos-bloco">
      <ul className="imv-fotos">
        {fotos.map((f, n) => (
          <li key={f.g} className={n === 0 ? 'capa' : undefined}>
            <img src={mini(f.m && !/googleusercontent/.test(f.g) ? f.m : f.g)} alt={f.legenda || `Foto ${n + 1}`} loading="lazy" />
            {n === 0 && <span className="imv-selo ok">Capa</span>}
            <input value={f.legenda} placeholder="Legenda (opcional)" maxLength={200} onChange={(e) => mudar(fotos.map((x, i) => (i === n ? { ...x, legenda: e.target.value } : x)))} aria-label={`Legenda da foto ${n + 1}`} />
            <div className="imv-foto-acoes">
              <button type="button" className="btn-icone" onClick={() => mover(n, n - 1)} disabled={n === 0} aria-label="Mover para a esquerda">←</button>
              <button type="button" className="btn-icone" onClick={() => mover(n, n + 1)} disabled={n === fotos.length - 1} aria-label="Mover para a direita">→</button>
              {n > 0 && <button type="button" className="btn-texto" onClick={() => mover(n, 0)}>Usar como capa</button>}
              <button type="button" className="btn-icone perigo" onClick={() => mudar(fotos.filter((_, i) => i !== n))} aria-label={`Remover foto ${n + 1}`}>✕</button>
            </div>
          </li>
        ))}
      </ul>
      <div className="imv-enviar">
        <input ref={entrada} type="file" accept="image/jpeg,image/png,image/webp,image/heic" multiple hidden onChange={(e) => adicionar(e.target.files)} />
        <button type="button" className="btn" disabled={!!enviando} onClick={() => entrada.current?.click()}>
          {enviando || '+ Adicionar fotos'}
        </button>
        <small className="muted">Pode escolher várias de uma vez. A primeira é a capa. Fotos removidas somem do site quando você salvar.</small>
        {erro && <small className="erro">{erro}</small>}
      </div>
    </div>
  );
}

export default function EditorImovel({ inicial, opcoes, site }: { inicial: ImovelSite | null; opcoes: Opcoes; site: string }) {
  const router = useRouter();
  const novo = !inicial;
  const [base, setBase] = useState<ImovelSite | null>(inicial);
  const [d, setD] = useState<Dados>(() => separar(inicial));
  const [novaCarac, setNovaCarac] = useState('');
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);
  const [conflito, setConflito] = useState<ImovelSite | null>(null);
  const [ocupado, iniciar] = useTransition();
  const original = useMemo(() => separar(base), [base]);
  const mudado = CAMPOS.filter((k) => !igual(d[k], original[k]));
  const sujo = novo ? true : mudado.length > 0;

  useEffect(() => {
    if (!sujo || novo) return;
    const sair = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', sair);
    return () => window.removeEventListener('beforeunload', sair);
  }, [sujo, novo]);

  const set = <K extends keyof Dados>(k: K, v: Dados[K]) => setD((x) => ({ ...x, [k]: v }));
  const bairros = opcoes.bairros[d.cidade] ?? [];
  const venda = d.finalidade !== 'locacao';
  const aluguel = d.finalidade !== 'venda';

  function addCarac(c: string) {
    const v = c.trim();
    if (v && !d.caracteristicas.some((x) => x.toLowerCase() === v.toLowerCase())) set('caracteristicas', [...d.caracteristicas, v]);
    setNovaCarac('');
  }

  function salvar() {
    setAviso(null);
    iniciar(async () => {
      if (novo) {
        const r = await criarImovel({ ...d, codigo: d.codigo.trim().toUpperCase() || undefined } as Partial<ImovelSite>);
        if (!r.ok) return setAviso({ tipo: 'erro', texto: r.erro });
        router.replace(`/imoveis/${encodeURIComponent(r.imovel.codigo)}?criado=1`);
        return;
      }
      const dados: Partial<ImovelSite> = {};
      for (const k of mudado) (dados as Record<string, unknown>)[k] = d[k];
      const r = await salvarImovel(base!.codigo, { ...dados, versao: base!.versao });
      if (!r.ok) {
        if (r.conflito) setConflito(r.conflito);
        return setAviso({ tipo: 'erro', texto: r.erro });
      }
      setBase(r.imovel);
      setD(separar(r.imovel));
      setConflito(null);
      setAviso({ tipo: 'ok', texto: r.imovel.publicado ? 'Salvo. O site já mostra a mudança.' : 'Salvo. O imóvel está fora do site.' });
    });
  }

  function apagar() {
    if (!base || !confirm(`Apagar de vez o imóvel ${base.codigo}? Use isso só para cadastro feito por engano. Para vendido ou alugado, use "Tirar do site".`)) return;
    iniciar(async () => {
      const r = await apagarImovel(base.codigo);
      if (!r.ok) return setAviso({ tipo: 'erro', texto: r.erro });
      router.replace('/imoveis');
    });
  }

  return (
    <div className="imv-editor">
      <section className="card imv-situacao">
        <label className="imv-chave">
          <input type="checkbox" checked={d.publicado} onChange={(e) => set('publicado', e.target.checked)} />
          <span>
            <b>{d.publicado ? 'Aparece no site' : 'Fora do site'}</b>
            <small className="muted">{d.publicado ? 'Desmarque quando vender ou alugar (o anúncio não é apagado).' : 'Marque para publicar o anúncio.'}</small>
          </span>
        </label>
        <label className="imv-chave">
          <input type="checkbox" checked={d.destaque} onChange={(e) => set('destaque', e.target.checked)} />
          <span>
            <b>Destaque</b>
            <small className="muted">Aparece primeiro na página inicial.</small>
          </span>
        </label>
      </section>

      <section className="card imv-secao">
        <h2>O imóvel</h2>
        <div className="imv-grade">
          {novo && (
            <label className="imv-campo">
              <span>Código</span>
              <input value={d.codigo} onChange={(e) => set('codigo', e.target.value.toUpperCase())} placeholder="Automático (ex.: CA0531)" maxLength={30} />
            </label>
          )}
          <label className="imv-campo">
            <span>Tipo *</span>
            <select value={d.tipo} onChange={(e) => set('tipo', e.target.value)}>
              <option value="">Escolha…</option>
              {[...new Set([...opcoes.tipos, d.tipo].filter(Boolean))].map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          <label className="imv-campo">
            <span>Categoria</span>
            <select value={d.categoria} onChange={(e) => set('categoria', e.target.value)}>
              {[...new Set([...opcoes.categorias, d.categoria].filter(Boolean))].map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          <label className="imv-campo">
            <span>Finalidade *</span>
            <select value={d.finalidade} onChange={(e) => set('finalidade', e.target.value as Dados['finalidade'])}>
              <option value="venda">Venda</option>
              <option value="locacao">Locação</option>
              <option value="ambos">Venda e locação</option>
            </select>
          </label>
        </div>
        <div className="imv-grade">
          {venda && <Numero rotulo="Valor de venda *" valor={d.valorVenda} mudar={(n) => set('valorVenda', n)} dinheiro />}
          {aluguel && <Numero rotulo="Aluguel por mês *" valor={d.valorLocacao} mudar={(n) => set('valorLocacao', n)} dinheiro />}
          <Numero rotulo="Condomínio" valor={d.condominio} mudar={(n) => set('condominio', n)} dinheiro />
          <Numero rotulo="IPTU" valor={d.iptu} mudar={(n) => set('iptu', n)} dinheiro />
        </div>
        <div className="imv-check">
          <label><input type="checkbox" checked={d.aceitaFinanciamento} onChange={(e) => set('aceitaFinanciamento', e.target.checked)} /> Aceita financiamento</label>
          <label><input type="checkbox" checked={d.fgts} onChange={(e) => set('fgts', e.target.checked)} /> Aceita FGTS</label>
          <label><input type="checkbox" checked={d.aceitaPermuta} onChange={(e) => set('aceitaPermuta', e.target.checked)} /> Aceita permuta</label>
        </div>
      </section>

      <section className="card imv-secao">
        <h2>Onde fica</h2>
        <p className="muted pequeno">O site mostra só cidade, bairro e condomínio. Não coloque rua nem número.</p>
        <div className="imv-grade">
          <label className="imv-campo">
            <span>Cidade *</span>
            <input list="imv-cidades" value={d.cidade} onChange={(e) => set('cidade', e.target.value)} maxLength={100} />
          </label>
          <label className="imv-campo">
            <span>Bairro *</span>
            <input list="imv-bairros" value={d.bairro} onChange={(e) => set('bairro', e.target.value)} maxLength={100} />
          </label>
          <label className="imv-campo imv-uf">
            <span>UF</span>
            <input value={d.uf} onChange={(e) => set('uf', e.target.value.toUpperCase().slice(0, 2))} maxLength={2} />
          </label>
          <label className="imv-campo">
            <span>Condomínio / empreendimento</span>
            <input list="imv-condominios" value={d.empreendimento} onChange={(e) => set('empreendimento', e.target.value)} maxLength={150} />
          </label>
        </div>
        <datalist id="imv-cidades">{opcoes.cidades.map((c) => <option key={c} value={c} />)}</datalist>
        <datalist id="imv-bairros">{bairros.map((b) => <option key={b} value={b} />)}</datalist>
        <datalist id="imv-condominios">{opcoes.empreendimentos.map((c) => <option key={c} value={c} />)}</datalist>
      </section>

      <section className="card imv-secao">
        <h2>Medidas</h2>
        <div className="imv-grade imv-grade-6">
          <Numero rotulo="Área útil (m²)" valor={d.areaUtil} mudar={(n) => set('areaUtil', n)} />
          <Numero rotulo="Área total (m²)" valor={d.areaTotal} mudar={(n) => set('areaTotal', n)} />
          <Numero rotulo="Quartos" valor={d.quartos} mudar={(n) => set('quartos', Math.trunc(n))} />
          <Numero rotulo="Suítes" valor={d.suites} mudar={(n) => set('suites', Math.trunc(n))} />
          <Numero rotulo="Banheiros" valor={d.banheiros} mudar={(n) => set('banheiros', Math.trunc(n))} />
          <Numero rotulo="Vagas" valor={d.vagas} mudar={(n) => set('vagas', Math.trunc(n))} />
        </div>
      </section>

      <section className="card imv-secao">
        <h2>Anúncio</h2>
        <label className="imv-campo">
          <span>Título</span>
          <input value={d.titulo} onChange={(e) => set('titulo', e.target.value)} maxLength={300} placeholder="Em branco, o site cria um (ex.: Casa à venda com 2 quartos em Centro, Suzano/SP)" />
        </label>
        <label className="imv-campo">
          <span>Descrição</span>
          <textarea rows={9} value={d.descricao} onChange={(e) => set('descricao', e.target.value)} maxLength={20000} />
          <small className="muted">Não coloque endereço exato, nome do proprietário nem telefone. A busca do site procura também neste texto.</small>
        </label>
        <div className="imv-campo">
          <span>Características</span>
          <ul className="imv-chips">
            {d.caracteristicas.map((c) => (
              <li key={c}>
                {c}
                <button type="button" onClick={() => set('caracteristicas', d.caracteristicas.filter((x) => x !== c))} aria-label={`Remover ${c}`}>✕</button>
              </li>
            ))}
          </ul>
          <div className="imv-add">
            <input
              list="imv-caracs"
              value={novaCarac}
              placeholder="Ex.: Piscina, Churrasqueira, Quintal…"
              onChange={(e) => setNovaCarac(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCarac(novaCarac);
                }
              }}
            />
            <button type="button" className="btn-texto" onClick={() => addCarac(novaCarac)}>Adicionar</button>
          </div>
          <datalist id="imv-caracs">{opcoes.caracteristicas.filter((c) => !d.caracteristicas.includes(c)).map((c) => <option key={c} value={c} />)}</datalist>
        </div>
        <label className="imv-campo">
          <span>Corretor responsável</span>
          <select
            value={d.corretor?.nome ?? ''}
            onChange={(e) => set('corretor', [...opcoes.corretores, ...(d.corretor ? [d.corretor] : [])].find((c) => c.nome === e.target.value) ?? null)}
          >
            <option value="">Nenhum (contato geral da Essense)</option>
            {[...opcoes.corretores, ...(d.corretor && !opcoes.corretores.some((c) => c.nome === d.corretor!.nome) ? [d.corretor] : [])].map((c) => (
              <option key={c.nome} value={c.nome}>{c.nome}{c.creci ? ` · CRECI ${c.creci}` : ''}</option>
            ))}
          </select>
        </label>
      </section>

      <section className="card imv-secao">
        <h2>Fotos {d.fotos.length > 0 && <span className="muted">({d.fotos.length})</span>}</h2>
        {novo ? (
          <p className="muted">Salve o cadastro primeiro; depois desta etapa você adiciona as fotos.</p>
        ) : (
          <Fotos codigo={base!.codigo} fotos={d.fotos} mudar={(f) => set('fotos', f)} />
        )}
      </section>

      <div className="imv-barra" role="region" aria-label="Salvar">
        <div className="imv-barra-texto">
          {aviso ? (
            <span className={aviso.tipo === 'ok' ? 'msg-ok' : 'erro'} role="status">{aviso.texto}</span>
          ) : novo ? (
            <span className="muted">Imóvel novo{d.publicado ? ': vai direto para o site' : ': fica fora do site até você marcar'}</span>
          ) : sujo ? (
            <span className="muted">{mudado.length} {mudado.length === 1 ? 'mudança' : 'mudanças'} sem salvar</span>
          ) : (
            <span className="muted">Tudo salvo</span>
          )}
          {conflito && (
            <button type="button" className="btn-texto" onClick={() => { setBase(conflito); setD(separar(conflito)); setConflito(null); setAviso(null); }}>
              Descartar as minhas e carregar a versão atual
            </button>
          )}
        </div>
        <div className="imv-barra-botoes">
          {!novo && base?.publicado && base.url && (
            <a className="btn-texto" href={`${site}${base.url}`} target="_blank" rel="noreferrer">Ver no site ↗</a>
          )}
          {!novo && <button type="button" className="btn-texto perigo" onClick={apagar} disabled={ocupado}>Apagar</button>}
          <Link href="/imoveis" className="btn-texto">Voltar</Link>
          <button type="button" className="btn" onClick={salvar} disabled={ocupado || !sujo}>
            {ocupado ? 'Salvando…' : novo ? 'Cadastrar' : 'Salvar'}
          </button>
        </div>
      </div>
    </div>
  );
}
