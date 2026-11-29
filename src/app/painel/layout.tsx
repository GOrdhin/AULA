import Link from 'next/link'
import { redirect } from 'next/navigation'
import { usuarioAtual, planosDoUsuario, planoAtualEntre } from '@/lib/dados'
import { createClient } from '@/lib/supabase/server'
import { selecionarPlano } from '@/actions/plano'
import { Navegacao } from '@/components/navegacao'
import { EscolherPlano } from '@/components/escolher-plano'

export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  const user = await usuarioAtual()
  if (!user) redirect('/entrar')

  const planos = await planosDoUsuario()
  const plano = await planoAtualEntre(planos)

  if (!plano) {
    return <EscolherPlano planos={planos} />
  }

  const supabase = await createClient()
  const { data: perfil } = await supabase
    .from('perfis')
    .select('nome')
    .eq('id', user.id)
    .maybeSingle()

  const nome = perfil?.nome || user.email?.split('@')[0] || 'Você'

  return (
    <>
      <header className="topo">
        <div className="topo-linha">
          <Link className="marca" href="/painel">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="2.5" y="5.5" width="19" height="13" rx="2" stroke="#0F6E63" strokeWidth="1.6" />
              <path
                d="M3 7.5 12 13.5 21 7.5"
                stroke="#0F6E63"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
            Plano de Gastos
          </Link>

          <details className="menu">
            <summary>{plano.nome}</summary>
            <div className="menu-conteudo">
              <div className="menu-titulo">Seus planos</div>
              {planos.map((item) => (
                <form action={selecionarPlano.bind(null, item.id)} key={item.id}>
                  <button type="submit" className="menu-item">
                    {item.nome}
                    {item.id === plano.id ? ' · aberto' : ''}
                  </button>
                </form>
              ))}
              <div className="menu-separador" />
              <Link className="menu-item" href="/painel/configuracoes">
                Membros e convite
              </Link>
            </div>
          </details>

          <div className="empurra" />

          <details className="menu">
            <summary>{nome}</summary>
            <div className="menu-conteudo">
              <div className="menu-titulo">{user.email}</div>
              <div className="menu-separador" />
              <Link className="menu-item" href="/painel/configuracoes">
                Meu perfil
              </Link>
              <form action="/auth/sair" method="post">
                <button type="submit" className="menu-item acao">
                  Sair da conta
                </button>
              </form>
            </div>
          </details>
        </div>

        <Navegacao />
      </header>

      <main className="envolucro">{children}</main>
    </>
  )
}
