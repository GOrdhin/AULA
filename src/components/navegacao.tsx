'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const ITENS = [
  { href: '/painel', texto: 'Painel' },
  { href: '/painel/recorrentes', texto: 'Recorrentes' },
  { href: '/painel/metas', texto: 'Metas' },
  { href: '/painel/configuracoes', texto: 'Configurações' },
]

export function Navegacao() {
  const caminho = usePathname()

  return (
    <nav className="abas-topo" aria-label="Seções do plano">
      {ITENS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="aba-topo"
          aria-current={caminho === item.href ? 'page' : undefined}
        >
          {item.texto}
        </Link>
      ))}
    </nav>
  )
}
