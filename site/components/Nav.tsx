'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITENS = [
  { href: '/', nome: 'Início', icone: '◎' },
  { href: '/pedidos', nome: 'Pedidos', icone: '✉' },
  { href: '/regras', nome: 'Regras', icone: '❖' },
  { href: '/mensagens', nome: 'Mensagens', icone: '✆' },
  { href: '/organizacao', nome: 'Organização', icone: '☷' },
  { href: '/imoveis', nome: 'Imóveis do site', icone: '⌂' },
  { href: '/painel', nome: 'Painel', icone: '▤' },
  { href: '/links', nome: 'Links', icone: '↗' }
];

export default function Nav({ abertos }: { abertos: number }) {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Seções do portal">
      {ITENS.map((i) => {
        const ativo = i.href === '/' ? path === '/' : path.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} className={ativo ? 'nav-item ativo' : 'nav-item'} aria-current={ativo ? 'page' : undefined}>
            <span className="nav-icone" aria-hidden>{i.icone}</span>
            <span>{i.nome}</span>
            {i.href === '/pedidos' && abertos > 0 && <span className="nav-badge" aria-label={`${abertos} abertos`}>{abertos}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
