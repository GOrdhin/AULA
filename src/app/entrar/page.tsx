import { Suspense } from 'react'
import Link from 'next/link'
import { FormularioLogin } from '@/components/acesso'

export const metadata = { title: 'Entrar · Plano de Gastos' }

export default function PaginaEntrar() {
  return (
    <main className="acesso">
      <div className="acesso-caixa">
        <div className="acesso-marca">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="2.5" y="5.5" width="19" height="13" rx="2" stroke="#0F6E63" strokeWidth="1.6" />
            <path d="M3 7.5 12 13.5 21 7.5" stroke="#0F6E63" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
          Plano de Gastos
        </div>

        <div className="card">
          <h1>Entrar</h1>
          <p className="lead">Acompanhe o orçamento da casa de qualquer lugar.</p>
          <Suspense fallback={null}>
            <FormularioLogin />
          </Suspense>
        </div>

        <p className="acesso-rodape">
          Ainda não tem conta? <Link href="/criar-conta">Criar conta</Link>
        </p>
      </div>
    </main>
  )
}
