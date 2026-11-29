'use client'

import { useState } from 'react'
import { atualizarPerfil, renomearPlano, sairDoPlano } from '@/actions/plano'
import { BotaoEnviar, CampoTexto, Mensagem, useAcao } from '@/components/ui'

export function FormularioNomePlano({ planoId, nome }: { planoId: string; nome: string }) {
  const { estado, formulario, pendente } = useAcao(renomearPlano)

  return (
    <form action={formulario} className="pilha">
      <input type="hidden" name="plano_id" value={planoId} />
      <CampoTexto
        name="nome"
        label="Nome do plano"
        defaultValue={nome}
        required
        autoComplete="off"
      />
      <Mensagem estado={estado} />
      <BotaoEnviar pendente={pendente} textoPendente="Salvando…" className="btn btn-ghost">
        Salvar nome
      </BotaoEnviar>
    </form>
  )
}

export function CodigoConvite({ codigo }: { codigo: string }) {
  const [copiado, setCopiado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function copiar() {
    try {
      await navigator.clipboard.writeText(codigo)
      setCopiado(true)
      setErro(null)
    } catch {
      setErro('Não foi possível copiar. Selecione o código e copie à mão.')
    }
  }

  return (
    <div className="linha-flex">
      <div className="codigo-convite" style={{ flex: 1, minWidth: 180 }}>
        {codigo}
      </div>
      <button type="button" className="btn btn-ghost btn-pequeno" onClick={copiar}>
        Copiar
      </button>
      {copiado ? <span className="dica">Copiado.</span> : null}
      {erro ? (
        <span className="dica" style={{ color: 'var(--carmim)' }}>
          {erro}
        </span>
      ) : null}
    </div>
  )
}

export function FormularioPerfil({ nome }: { nome: string }) {
  const { estado, formulario, pendente } = useAcao(atualizarPerfil)

  return (
    <form action={formulario} className="pilha">
      <CampoTexto
        name="nome"
        label="Como quer aparecer"
        defaultValue={nome}
        placeholder="Seu nome"
        required
        autoComplete="name"
      />
      <Mensagem estado={estado} />
      <BotaoEnviar pendente={pendente} textoPendente="Salvando…" className="btn btn-ghost">
        Salvar perfil
      </BotaoEnviar>
    </form>
  )
}

export function BotaoSairDoPlano({ planoId, nome }: { planoId: string; nome: string }) {
  const [ocupado, setOcupado] = useState(false)

  async function sair() {
    const confirma = window.confirm(
      `Sair do plano “${nome}”? Você deixa de ver os lançamentos dele, mas o que já foi lançado continua lá.`,
    )
    if (!confirma) return

    setOcupado(true)
    await sairDoPlano(planoId)
  }

  return (
    <button type="button" className="btn btn-perigo" onClick={sair} disabled={ocupado}>
      {ocupado ? 'Saindo…' : 'Sair do plano'}
    </button>
  )
}
