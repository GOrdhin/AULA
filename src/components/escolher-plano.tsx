'use client'

import { criarPlano, entrarPlano } from '@/actions/plano'
import { BotaoEnviar, CampoTexto, Mensagem, useAcao } from '@/components/ui'
import type { Plano } from '@/lib/types'

export function FormularioCriarPlano() {
  const { estado, formulario, pendente } = useAcao(criarPlano)

  return (
    <form action={formulario} className="pilha">
      <CampoTexto
        name="nome"
        label="Nome do plano"
        placeholder="Ex.: Gastos da casa"
        required
        autoComplete="off"
      />
      <Mensagem estado={estado} />
      <BotaoEnviar pendente={pendente} textoPendente="Criando…">
        Criar plano
      </BotaoEnviar>
    </form>
  )
}

export function FormularioEntrarComCodigo() {
  const { estado, formulario, pendente } = useAcao(entrarPlano)

  return (
    <form action={formulario} className="pilha">
      <CampoTexto
        name="codigo"
        label="Código de convite"
        placeholder="Ex.: 4F9A2C1B"
        required
        autoComplete="off"
        dica="Peça o código para quem já tem o plano."
      />
      <Mensagem estado={estado} />
      <BotaoEnviar pendente={pendente} textoPendente="Entrando…">
        Entrar no plano
      </BotaoEnviar>
    </form>
  )
}

/** Tela mostrada quando a pessoa ainda não tem nenhum plano. */
export function EscolherPlano({ planos }: { planos: Plano[] }) {
  return (
    <main className="envolucro">
      <div className="escolher">
        <div>
          <h1 style={{ fontSize: 27, marginBottom: 6 }}>Vamos começar</h1>
          <p style={{ color: 'var(--tinta-2)', margin: 0 }}>
            Crie um plano para o orçamento da casa, ou entre em um plano que já existe com o
            código de convite.
          </p>
        </div>

        {planos.length > 0 ? (
          <div className="card" style={{ padding: 24 }}>
            <h2>Seus planos</h2>
            <p className="sub">Escolha qual abrir.</p>
            <div className="lista-config">
              {planos.map((plano) => (
                <div className="item-config" key={plano.id}>
                  <span className="nome">{plano.nome}</span>
                  <span className="detalhe">código {plano.codigo_convite}</span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <div className="card" style={{ padding: 24 }}>
          <h2>Criar um plano novo</h2>
          <p className="sub">
            Você vira dono e pode convidar outras pessoas para lançar gastos junto.
          </p>
          <FormularioCriarPlano />
        </div>

        <div className="card" style={{ padding: 24 }}>
          <h2>Entrar em um plano existente</h2>
          <p className="sub">Use o código de convite que a pessoa dona te passou.</p>
          <FormularioEntrarComCodigo />
        </div>
      </div>
    </main>
  )
}
