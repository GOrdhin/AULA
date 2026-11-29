'use client'

import { excluirCategoria } from '@/actions/categorias'
import { BotaoExcluir, DialogoCategoria } from '@/components/formularios'
import type { Categoria } from '@/lib/types'

export function ListaCategorias({
  planoId,
  categorias,
}: {
  planoId: string
  categorias: Categoria[]
}) {
  if (categorias.length === 0) {
    return (
      <div className="vazio">
        <b>Nenhuma categoria</b>
        <p>As categorias são os envelopes do orçamento: moradia, mercado, transporte…</p>
      </div>
    )
  }

  return (
    <div className="lista-config">
      {categorias.map((categoria) => (
        <div className="item-config" key={categoria.id}>
          <span className="ponto" style={{ backgroundColor: categoria.cor }} />

          <div style={{ minWidth: 160 }}>
            <div className="nome">{categoria.nome}</div>
            <div className="detalhe">
              {categoria.tipo === 'despesa' ? 'Despesa' : 'Receita'}
              {categoria.arquivada ? ' · arquivada' : ''}
            </div>
          </div>

          <div className="empurra" />

          <div className="acoes">
            <DialogoCategoria
              planoId={planoId}
              categoria={categoria}
              textoBotao="Editar"
              classeBotao="btn btn-ghost btn-pequeno"
            />
            <BotaoExcluir
              aoExcluir={() => excluirCategoria(categoria.id)}
              descricao={`a categoria “${categoria.nome}”`}
            >
              Excluir
            </BotaoExcluir>
          </div>
        </div>
      ))}
    </div>
  )
}
