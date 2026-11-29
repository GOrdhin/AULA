'use client'

import { useState } from 'react'
import { alternarRecorrente, excluirRecorrente } from '@/actions/recorrentes'
import { BotaoExcluir, DialogoRecorrente } from '@/components/formularios'
import { formatarMoeda } from '@/lib/money'
import { rotuloMes } from '@/lib/dates'
import type { Categoria, Recorrente } from '@/lib/types'

export function ListaRecorrentes({
  recorrentes,
  categorias,
}: {
  recorrentes: Recorrente[]
  categorias: Categoria[]
}) {
  if (recorrentes.length === 0) {
    return (
      <div className="vazio">
        <b>Nenhuma despesa fixa</b>
        <p>
          Cadastre o aluguel, a internet, a academia… o app lança essas contas todo mês, sozinho.
        </p>
      </div>
    )
  }

  return (
    <div className="lista-config">
      {recorrentes.map((recorrente) => {
        const categoria = categorias.find((item) => item.id === recorrente.categoria_id)

        return (
          <div className="item-config" key={recorrente.id}>
            <span className="rec-dia">{String(recorrente.dia).padStart(2, '0')}</span>

            <div style={{ minWidth: 180 }}>
              <div className="nome">{recorrente.descricao}</div>
              <div className="detalhe">
                <span className="ponto" style={{ backgroundColor: categoria?.cor ?? '#5A6B67' }} />{' '}
                {categoria?.nome ?? 'Sem categoria'} · todo mês
                {recorrente.mes_inicio
                  ? ` · desde ${rotuloMes(recorrente.mes_inicio.slice(0, 7))}`
                  : ''}
                {recorrente.mes_fim ? ` · até ${rotuloMes(recorrente.mes_fim.slice(0, 7))}` : ''}
                {!recorrente.ativo ? ' · pausada' : ''}
              </div>
            </div>

            <div className="empurra" />

            <span className="nome">{formatarMoeda(recorrente.valor)}</span>

            <div className="acoes">
              <BotaoAlternarRecorrente id={recorrente.id} ativo={recorrente.ativo} />
              <DialogoRecorrente
                categorias={categorias}
                recorrente={recorrente}
                textoBotao="Editar"
                classeBotao="btn btn-ghost btn-pequeno"
              />
              <BotaoExcluir
                aoExcluir={() => excluirRecorrente(recorrente.id)}
                descricao={`a despesa fixa “${recorrente.descricao}”`}
              >
                Excluir
              </BotaoExcluir>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function BotaoAlternarRecorrente({ id, ativo }: { id: string; ativo: boolean }) {
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function alternar() {
    setOcupado(true)
    setErro(null)
    const resultado = await alternarRecorrente(id)
    setOcupado(false)
    if (!resultado.ok) setErro(resultado.erro ?? 'Não foi possível mudar a despesa fixa.')
  }

  return (
    <span
      style={{ display: 'inline-flex', flexDirection: 'column', gap: 4, alignItems: 'flex-end' }}
    >
      <button
        type="button"
        className="btn btn-ghost btn-pequeno"
        onClick={alternar}
        disabled={ocupado}
      >
        {ativo ? 'Pausar' : 'Reativar'}
      </button>
      {erro ? <span className="dica">{erro}</span> : null}
    </span>
  )
}
