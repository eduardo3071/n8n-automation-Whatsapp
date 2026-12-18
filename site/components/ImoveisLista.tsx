'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { mudarSituacao } from '@/app/(portal)/imoveis/actions';
import type { ItemLista } from '@/lib/imoveis-site';

const reais = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const mini = (u: string) => (/googleusercontent\.com/.test(u) ? u.replace(/=w\d+-h\d+$/, '=w320-h240') : u);

export function precoTexto(i: Pick<ItemLista, 'finalidade' | 'valorVenda' | 'valorLocacao'>) {
  const p: string[] = [];
  if (i.finalidade !== 'locacao' && i.valorVenda) p.push(reais(i.valorVenda));
  if (i.finalidade !== 'venda' && i.valorLocacao) p.push(`${reais(i.valorLocacao)}/mês`);
  return p.join(' · ') || 'Sem valor';
}

function Linha({ inicial, site }: { inicial: ItemLista; site: string }) {
  const [i, setI] = useState(inicial);
  const [erro, setErro] = useState('');
  const [ocupado, iniciar] = useTransition();
  const mudar = (m: { publicado?: boolean; destaque?: boolean }) =>
    iniciar(async () => {
      setErro('');
      const r = await mudarSituacao(i.codigo, m);
      if (r.ok) setI({ ...i, publicado: r.imovel.publicado, destaque: r.imovel.destaque });
      else setErro(r.erro);
    });

  return (
    <li className={i.publicado ? 'imv-item' : 'imv-item fora'} aria-busy={ocupado}>
      <Link href={`/imoveis/${encodeURIComponent(i.codigo)}`} className="imv-capa" aria-label={`Editar ${i.codigo}`}>
        {i.capa ? <img src={mini(i.capa)} alt="" loading="lazy" /> : <span>sem foto</span>}
      </Link>
      <div className="imv-info">
        <div className="imv-linha1">
          <b>{i.codigo}</b>
          {i.publicado ? <span className="imv-selo ok">No site</span> : <span className="imv-selo">Fora do site</span>}
          {i.destaque && <span className="imv-selo destaque">★ Destaque</span>}
        </div>
        <Link href={`/imoveis/${encodeURIComponent(i.codigo)}`} className="imv-titulo">{i.titulo || `${i.tipo} em ${i.bairro}`}</Link>
        <small className="muted">
          {i.bairro}, {i.cidade} · {precoTexto(i)} · {i.totalFotos} {i.totalFotos === 1 ? 'foto' : 'fotos'}
        </small>
        {erro && <small className="erro">{erro}</small>}
      </div>
      <div className="imv-acoes">
        <button className={i.publicado ? 'btn-texto perigo' : 'btn btn-pequeno'} disabled={ocupado} onClick={() => mudar({ publicado: !i.publicado })}>
          {i.publicado ? 'Tirar do site' : 'Voltar ao site'}
        </button>
        <button className="btn-texto" disabled={ocupado} onClick={() => mudar({ destaque: !i.destaque })} title="Destaques aparecem primeiro na página inicial">
          {i.destaque ? '☆ Tirar destaque' : '★ Destacar'}
        </button>
        <Link href={`/imoveis/${encodeURIComponent(i.codigo)}`} className="btn-texto">Editar</Link>
        {i.publicado && (
          <a href={`${site}${i.url}`} target="_blank" rel="noreferrer" className="btn-texto">Ver no site ↗</a>
        )}
      </div>
    </li>
  );
}

export default function ImoveisLista({ imoveis, site }: { imoveis: ItemLista[]; site: string }) {
  return (
    <ul className="imv-lista">
      {imoveis.map((i) => (
        <Linha key={`${i.codigo}:${i.versao}`} inicial={i} site={site} />
      ))}
    </ul>
  );
}
