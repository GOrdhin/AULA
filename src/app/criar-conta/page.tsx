import Link from 'next/link'
import { FormularioCadastro } from '@/components/acesso'

export const metadata = { title: 'Criar conta · Plano de Gastos' }

export default function PaginaCriarConta() {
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
          <h1>Criar conta</h1>
          <p className="lead">Depois é só criar o seu plano de gastos e convidar quem você quiser.</p>
          <FormularioCadastro />
        </div>

        <p className="acesso-rodape">
          Já tem conta? <Link href="/entrar">Entrar</Link>
        </p>
      </div>
    </main>
  )
}
