import { redirect } from 'next/navigation'
import {
  usuarioAtual,
  planoAtual,
  carregarCategorias,
  carregarRecorrentes,
} from '@/lib/dados'
import { DialogoRecorrente } from '@/components/formularios'
import { ListaRecorrentes } from '@/components/lista-recorrentes'

export default async function PaginaRecorrentes() {
  const user = await usuarioAtual()
  if (!user) redirect('/entrar')

  const plano = await planoAtual()
  if (!plano) return null

  const [categorias, recorrentes] = await Promise.all([
    carregarCategorias(plano.id),
    carregarRecorrentes(plano.id),
  ])

  const categoriasAtivas = categorias.filter((categoria) => !categoria.arquivada)
  const ativas = recorrentes.filter((recorrente) => recorrente.ativo)
  const pausa = recorrentes.length - ativas.length

  return (
    <>
      <div className="pagina-cab">
        <div>
          <h1>Despesas fixas</h1>
          <p className="sub">
            O que se repete todo mês. Uma vez cadastrado, o app lança sozinho na data certa.
          </p>
        </div>

        <div className="empurra" />

        <div className="pagina-acoes">
          <DialogoRecorrente categorias={categoriasAtivas} />
        </div>
      </div>

      <section className="sec">
        <div className="sec-cab">
          <h3>{ativas.length} {ativas.length === 1 ? 'despesa ativa' : 'despesas ativas'}</h3>
          {pausa > 0 ? <p>{pausa} {pausa === 1 ? 'pausada' : 'pausadas'}</p> : null}
        </div>

        <ListaRecorrentes recorrentes={recorrentes} categorias={categoriasAtivas} />
      </section>
    </>
  )
}
