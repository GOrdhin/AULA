import { redirect } from 'next/navigation'
import { usuarioAtual, planoAtual, carregarMetas } from '@/lib/dados'
import { DialogoMeta } from '@/components/formularios'
import { ListaMetas } from '@/components/lista-metas'
import { formatarMoeda } from '@/lib/money'

export default async function PaginaMetas() {
  const user = await usuarioAtual()
  if (!user) redirect('/entrar')

  const plano = await planoAtual()
  if (!plano) return null

  const metas = await carregarMetas(plano.id)

  const guardado = metas.reduce((soma, meta) => soma + Number(meta.valor_guardado), 0)
  const alvo = metas.reduce((soma, meta) => soma + Number(meta.valor_alvo), 0)

  return (
    <>
      <div className="pagina-cab">
        <div>
          <h1>Metas de economia</h1>
          <p className="sub">Cada meta tem um alvo e mostra quanto já foi guardado.</p>
        </div>

        <div className="empurra" />

        <div className="pagina-acoes">
          <DialogoMeta planoId={plano.id} />
        </div>
      </div>

      <section className="sec">
        {metas.length > 0 ? (
          <div className="sec-cab metas-cab">
            <h3>
              <b>{formatarMoeda(guardado)}</b>
              <span>guardados de {formatarMoeda(alvo)}</span>
            </h3>
            <p>
              {metas.filter((meta) => meta.concluida).length} de {metas.length} concluídas
            </p>
          </div>
        ) : null}

        <ListaMetas metas={metas} planoId={plano.id} />
      </section>
    </>
  )
}
