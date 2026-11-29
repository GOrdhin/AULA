'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { salvarLancamento, excluirLancamento } from '@/actions/lancamentos'
import {
  BotaoEnviar,
  CampoData,
  CampoMoeda,
  CampoTexto,
  Mensagem,
  useAcao,
} from '@/components/ui'
import type { Categoria, Lancamento } from '@/lib/types'
import { formatarDataCurta } from '@/lib/dates'
import { formatarMoeda } from '@/lib/money'

type PropsCategorias = {
  categorias: Categoria[]
  mes: string
}

/** Data de hoje no fuso local, ou o dia 1 se o mês escolhido não for o atual. */
function dataPadraoPara(mes: string): string {
  const agora = new Date()
  const mesAtual = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}`
  if (mes === mesAtual) {
    return `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(
      agora.getDate(),
    ).padStart(2, '0')}`
  }
  return `${mes}-01`
}

function SeletorCategoria({
  categorias,
  padrao,
}: {
  categorias: Categoria[]
  padrao?: string | null
}) {
  const id = useId()
  const despesas = categorias.filter((categoria) => categoria.tipo === 'despesa')
  const receitas = categorias.filter((categoria) => categoria.tipo === 'receita')

  return (
    <div className="campo">
      <label htmlFor={id}>Categoria</label>
      <select id={id} name="categoria_id" defaultValue={padrao ?? ''} required>
        <option value="" disabled>
          Escolha…
        </option>
        {despesas.length > 0 ? (
          <optgroup label="Despesas">
            {despesas.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.nome}
              </option>
            ))}
          </optgroup>
        ) : null}
        {receitas.length > 0 ? (
          <optgroup label="Receitas">
            {receitas.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.nome}
              </option>
            ))}
          </optgroup>
        ) : null}
      </select>
      <span className="dica">O tipo (despesa ou receita) vem da categoria.</span>
    </div>
  )
}

const DICAS_REPETIR: Record<string, string> = {
  nao: 'Lançado só uma vez.',
  todo_mes: 'Despesas fixas entram na lista de recorrentes.',
  parcelado: 'Ex.: compra no cartão em 6 vezes.',
}

function SeletorRepetir({ valor, aoMudar }: { valor: string; aoMudar: (valor: string) => void }) {
  const id = useId()
  return (
    <div className="campo">
      <label htmlFor={id}>Repetir</label>
      <select id={id} name="repetir" value={valor} onChange={(evento) => aoMudar(evento.target.value)}>
        <option value="nao">Não repetir</option>
        <option value="todo_mes">Todo mês</option>
        <option value="parcelado">Parcelado</option>
      </select>
      <span className="dica">{DICAS_REPETIR[valor]}</span>
    </div>
  )
}

function Formulario({
  categorias,
  mes,
  lancamento,
  aoFechar,
}: PropsCategorias & { lancamento?: Lancamento; aoFechar: () => void }) {
  const { estado, formulario, pendente } = useAcao(salvarLancamento)
  const [dataPadrao, setDataPadrao] = useState('')
  const [repetir, setRepetir] = useState('nao')

  useEffect(() => {
    setDataPadrao(dataPadraoPara(mes))
  }, [mes])

  useEffect(() => {
    if (estado?.ok) aoFechar()
  }, [estado, aoFechar])

  return (
    <form action={formulario}>
      <input type="hidden" name="id" value={lancamento?.id ?? ''} />
      <div className="dialogo-corpo">
        <CampoTexto
          name="descricao"
          label="Descrição"
          defaultValue={lancamento?.descricao}
          placeholder="Ex.: Supermercado do mês"
          required
          autoComplete="off"
        />

        <div className="duas">
          <CampoMoeda
            name="valor"
            label="Valor"
            defaultValue={lancamento ? String(lancamento.valor) : ''}
            required
          />
          <SeletorCategoria categorias={categorias} padrao={lancamento?.categoria_id} />
        </div>

        <div className="duas">
          <CampoData
            name="data"
            label="Data"
            defaultValue={lancamento?.data ?? dataPadrao}
            required
          />
          {lancamento ? null : <SeletorRepetir valor={repetir} aoMudar={setRepetir} />}
        </div>

        {!lancamento && repetir === 'parcelado' ? (
          <CampoTexto
            name="parcelas"
            label="Número de parcelas"
            type="number"
            inputMode="numeric"
            defaultValue="2"
            required
            dica="Digite o valor total da compra. O app divide e lança uma parcela por mês, no mesmo dia."
          />
        ) : null}

        {lancamento?.recorrente_id ? (
          <p className="aviso aviso-info">
            Este lançamento vem de uma despesa fixa. A alteração vale só para este mês — para
            mudar os próximos, edite em Recorrentes.
          </p>
        ) : null}

        <Mensagem estado={estado} />
      </div>

      <div className="dialogo-pe">
        <button type="button" className="btn btn-ghost" onClick={aoFechar}>
          Cancelar
        </button>
        <BotaoEnviar pendente={pendente}>
          {lancamento ? 'Salvar alterações' : 'Salvar lançamento'}
        </BotaoEnviar>
      </div>
    </form>
  )
}

/** Botão "Novo lançamento" + diálogo. */
export function DialogoLancamento({ categorias, mes }: PropsCategorias) {
  const referencia = useRef<HTMLDialogElement>(null)

  function fechar() {
    referencia.current?.close()
  }

  return (
    <>
      <button type="button" className="btn btn-primario" onClick={() => referencia.current?.showModal()}>
        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        Novo <span className="rotulo-longo">lançamento</span>
      </button>

      <dialog
        ref={referencia}
        className="dialogo"
        onClick={(evento) => {
          if (evento.target === referencia.current) fechar()
        }}
      >
        <div className="dialogo-cab">
          <h3>Novo lançamento</h3>
        </div>
        <Formulario categorias={categorias} mes={mes} aoFechar={fechar} />
      </dialog>
    </>
  )
}

/** Uma linha da lista de lançamentos, com editar e excluir. */
export function LinhaLancamento({
  lancamento,
  categorias,
  cor,
  nomeCategoria,
}: {
  lancamento: Lancamento
  categorias: Categoria[]
  cor: string
  nomeCategoria: string
}) {
  const referencia = useRef<HTMLDialogElement>(null)
  const [excluindo, setExcluindo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const data = formatarDataCurta(lancamento.data)
  const ehReceita = lancamento.tipo === 'receita'

  async function excluir() {
    if (!window.confirm(`Excluir "${lancamento.descricao}"?`)) return
    setExcluindo(true)
    const resultado = await excluirLancamento(lancamento.id)
    setExcluindo(false)
    if (!resultado.ok) setErro(resultado.erro)
  }

  return (
    <div className="lanc">
      <div className="dia">
        <b>{data.dia}</b>
        {data.mes}
      </div>

      <div className="info">
        <div className="desc">{lancamento.descricao}</div>
        <div className="cat">
          <span className="ponto" style={{ backgroundColor: cor }} />
          {nomeCategoria}
          {lancamento.recorrente_id ? <span className="tag-rec">recorrente</span> : null}
        </div>
      </div>

      <div className="leaders" />
      <div className={`val ${ehReceita ? 'receita' : ''}`}>
        {ehReceita ? '+ ' : '− '}
        {formatarMoeda(lancamento.valor)}
      </div>

      <div className="lanc-acoes">
        <button
          type="button"
          className="icone-btn"
          onClick={() => referencia.current?.showModal()}
          aria-label={`Editar ${lancamento.descricao}`}
        >
          Editar
        </button>
        {lancamento.recorrente_id ? null : (
          <button
            type="button"
            className="icone-btn"
            onClick={excluir}
            disabled={excluindo}
            aria-label={`Excluir ${lancamento.descricao}`}
          >
            Excluir
          </button>
        )}
      </div>

      {erro ? <p className="aviso aviso-erro">{erro}</p> : null}

      <dialog
        ref={referencia}
        className="dialogo"
        onClick={(evento) => {
          if (evento.target === referencia.current) referencia.current?.close()
        }}
      >
        <div className="dialogo-cab">
          <h3>Editar lançamento</h3>
        </div>
        <Formulario
          categorias={categorias}
          mes={lancamento.data.slice(0, 7)}
          lancamento={lancamento}
          aoFechar={() => referencia.current?.close()}
        />
      </dialog>
    </div>
  )
}
