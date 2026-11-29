'use client'

import { useEffect, useRef, useState } from 'react'
import { salvarRecorrente } from '@/actions/recorrentes'
import { salvarMeta } from '@/actions/metas'
import { salvarCategoria, salvarOrcamento } from '@/actions/categorias'
import {
  BotaoEnviar,
  CampoCores,
  CampoData,
  CampoMoeda,
  CampoSelect,
  CampoTexto,
  Mensagem,
  useAcao,
} from '@/components/ui'
import type { Categoria, Meta, Orcamento, Recorrente } from '@/lib/types'
import { listaMeses, mesAtual, primeiroDia, rotuloMes } from '@/lib/dates'

const CORES = [
  '#2E5C8A',
  '#4C7A42',
  '#8C6D1F',
  '#A33B3B',
  '#6B4E8C',
  '#B25C33',
  '#22757F',
  '#A64A78',
  '#5A6B67',
  '#0F6E63',
]

function useFecharAoSalvar(estado: { ok: boolean } | null, aoFechar: () => void) {
  useEffect(() => {
    if (estado?.ok) aoFechar()
  }, [estado, aoFechar])
}

/* ── despesa fixa (recorrente) ───────────────────────────────────────────── */

export function DialogoRecorrente({
  categorias,
  recorrente,
  textoBotao,
  classeBotao,
}: {
  categorias: Categoria[]
  recorrente?: Recorrente
  textoBotao?: string
  classeBotao?: string
}) {
  const referencia = useRef<HTMLDialogElement>(null)
  const { estado, formulario, pendente } = useAcao(salvarRecorrente)

  const fechar = () => referencia.current?.close()
  useFecharAoSalvar(estado, fechar)

  const meses = listaMeses(mesAtual(), 24, 12).map((chave) => ({
    valor: primeiroDia(chave),
    texto: rotuloMes(chave),
  }))

  const dias = Array.from({ length: 31 }, (_, indice) => ({
    valor: String(indice + 1),
    texto: `Dia ${indice + 1}`,
  }))

  return (
    <>
      <button
        type="button"
        className={classeBotao ?? 'btn btn-primario'}
        onClick={() => referencia.current?.showModal()}
      >
        {textoBotao ?? (
          <>
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            Nova <span className="rotulo-longo">despesa fixa</span>
          </>
        )}
      </button>

      <dialog
        ref={referencia}
        className="dialogo"
        onClick={(evento) => {
          if (evento.target === referencia.current) fechar()
        }}
      >
        <form action={formulario}>
          <input type="hidden" name="id" value={recorrente?.id ?? ''} />
          <div className="dialogo-cab">
            <h3>{recorrente ? 'Editar despesa fixa' : 'Nova despesa fixa'}</h3>
          </div>

          <div className="dialogo-corpo">
            <CampoTexto
              name="descricao"
              label="Descrição"
              defaultValue={recorrente?.descricao}
              placeholder="Ex.: Aluguel"
              required
              autoComplete="off"
            />

            <div className="duas">
              <CampoMoeda
                name="valor"
                label="Valor"
                defaultValue={recorrente ? String(recorrente.valor) : ''}
                required
              />
              <CampoSelect
                name="categoria_id"
                label="Categoria"
                defaultValue={recorrente?.categoria_id ?? ''}
                opcoes={[
                  { valor: '', texto: 'Escolha…' },
                  ...categorias.map((categoria) => ({
                    valor: categoria.id,
                    texto: categoria.nome,
                  })),
                ]}
                required
              />
            </div>

            <div className="duas">
              <CampoSelect
                name="dia"
                label="Dia do lançamento"
                defaultValue={String(recorrente?.dia ?? 1)}
                opcoes={dias}
                dica="Meses curtos recebem no dia 28."
              />
              <CampoSelect
                name="mes_inicio"
                label="Começa em"
                defaultValue={
                  recorrente ? primeiroDia(recorrente.mes_inicio.slice(0, 7)) : primeiroDia(mesAtual())
                }
                opcoes={meses}
              />
            </div>

            <CampoSelect
              name="mes_fim"
              label="Termina em (opcional)"
              defaultValue={recorrente?.mes_fim ?? ''}
              opcoes={[{ valor: '', texto: 'Não termina' }, ...meses]}
            />

            <Mensagem estado={estado} />
          </div>

          <div className="dialogo-pe">
            <button type="button" className="btn btn-ghost" onClick={fechar}>
              Cancelar
            </button>
            <BotaoEnviar pendente={pendente}>
              {recorrente ? 'Salvar alterações' : 'Criar despesa fixa'}
            </BotaoEnviar>
          </div>
        </form>
      </dialog>
    </>
  )
}

/* ── meta de economia ────────────────────────────────────────────────────── */

export function DialogoMeta({
  planoId,
  meta,
  textoBotao,
  classeBotao,
}: {
  planoId: string
  meta?: Meta
  textoBotao?: string
  classeBotao?: string
}) {
  const referencia = useRef<HTMLDialogElement>(null)
  const { estado, formulario, pendente } = useAcao(salvarMeta)

  const fechar = () => referencia.current?.close()
  useFecharAoSalvar(estado, fechar)

  return (
    <>
      <button
        type="button"
        className={classeBotao ?? 'btn btn-primario'}
        onClick={() => referencia.current?.showModal()}
      >
        {textoBotao ?? (
          <>
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            Nova <span className="rotulo-longo">meta</span>
          </>
        )}
      </button>

      <dialog
        ref={referencia}
        className="dialogo"
        onClick={(evento) => {
          if (evento.target === referencia.current) fechar()
        }}
      >
        <form action={formulario}>
          <input type="hidden" name="id" value={meta?.id ?? ''} />
          <input type="hidden" name="plano_id" value={planoId} />
          <div className="dialogo-cab">
            <h3>{meta ? 'Editar meta' : 'Nova meta'}</h3>
          </div>

          <div className="dialogo-corpo">
            <CampoTexto
              name="nome"
              label="Para o que é"
              defaultValue={meta?.nome}
              placeholder="Ex.: Viagem no fim do ano"
              required
              autoComplete="off"
            />
            <div className="duas">
              <CampoMoeda
                name="valor_alvo"
                label="Quanto quer juntar"
                defaultValue={meta ? String(meta.valor_alvo) : ''}
                required
              />
              <CampoData
                name="prazo"
                label="Prazo (opcional)"
                defaultValue={meta?.prazo ?? ''}
              />
            </div>
            <Mensagem estado={estado} />
          </div>

          <div className="dialogo-pe">
            <button type="button" className="btn btn-ghost" onClick={fechar}>
              Cancelar
            </button>
            <BotaoEnviar pendente={pendente}>
              {meta ? 'Salvar alterações' : 'Criar meta'}
            </BotaoEnviar>
          </div>
        </form>
      </dialog>
    </>
  )
}

/* ── categoria ───────────────────────────────────────────────────────────── */

export function DialogoCategoria({
  planoId,
  categoria,
  textoBotao,
  classeBotao,
}: {
  planoId: string
  categoria?: Categoria
  textoBotao?: string
  classeBotao?: string
}) {
  const referencia = useRef<HTMLDialogElement>(null)
  const { estado, formulario, pendente } = useAcao(salvarCategoria)

  const fechar = () => referencia.current?.close()
  useFecharAoSalvar(estado, fechar)

  return (
    <>
      <button
        type="button"
        className={classeBotao ?? 'btn btn-ghost'}
        onClick={() => referencia.current?.showModal()}
      >
        {textoBotao ?? 'Nova categoria'}
      </button>

      <dialog
        ref={referencia}
        className="dialogo"
        onClick={(evento) => {
          if (evento.target === referencia.current) fechar()
        }}
      >
        <form action={formulario}>
          <input type="hidden" name="id" value={categoria?.id ?? ''} />
          <input type="hidden" name="plano_id" value={planoId} />
          <div className="dialogo-cab">
            <h3>{categoria ? 'Editar categoria' : 'Nova categoria'}</h3>
          </div>

          <div className="dialogo-corpo">
            <CampoTexto
              name="nome"
              label="Nome"
              defaultValue={categoria?.nome}
              placeholder="Ex.: Pets"
              required
              autoComplete="off"
            />
            <CampoSelect
              name="tipo"
              label="Tipo"
              defaultValue={categoria?.tipo ?? 'despesa'}
              opcoes={[
                { valor: 'despesa', texto: 'Despesa' },
                { valor: 'receita', texto: 'Receita' },
              ]}
              dica="Despesas viram envelopes no painel."
            />
            <CampoCores
              name="cor"
              label="Cor"
              defaultValue={categoria?.cor ?? CORES[0]}
              cores={CORES}
            />
            <Mensagem estado={estado} />
          </div>

          <div className="dialogo-pe">
            <button type="button" className="btn btn-ghost" onClick={fechar}>
              Cancelar
            </button>
            <BotaoEnviar pendente={pendente}>
              {categoria ? 'Salvar alterações' : 'Criar categoria'}
            </BotaoEnviar>
          </div>
        </form>
      </dialog>
    </>
  )
}

/* ── orçamento do mês ────────────────────────────────────────────────────── */

export function LinhaOrcamento({
  categoria,
  mes,
  orcamento,
}: {
  categoria: Categoria
  mes: string
  orcamento?: Orcamento
}) {
  const { estado, formulario, pendente } = useAcao(salvarOrcamento)

  return (
    <form action={formulario} className="item-config">
      <input type="hidden" name="categoria_id" value={categoria.id} />
      <input type="hidden" name="mes" value={primeiroDia(mes)} />
      <span className="ponto" style={{ backgroundColor: categoria.cor }} />
      <span className="nome" style={{ minWidth: 150 }}>
        {categoria.nome}
      </span>
      <div className="campo-din" style={{ width: 150 }}>
        <span>R$</span>
        <input
          name="valor"
          defaultValue={orcamento ? String(orcamento.valor) : ''}
          placeholder="0,00"
          inputMode="decimal"
          aria-label={`Limite de ${categoria.nome}`}
        />
      </div>
      <BotaoEnviar pendente={pendente} textoPendente="…" className="btn btn-ghost btn-pequeno">
        Salvar
      </BotaoEnviar>
      {estado?.ok ? <span className="dica">Salvo</span> : null}
      {estado && !estado.ok ? <span className="dica">{estado.erro}</span> : null}
    </form>
  )
}

/* ── confirmação genérica ────────────────────────────────────────────────── */

export function BotaoExcluir({
  aoExcluir,
  descricao,
  children,
}: {
  aoExcluir: () => Promise<{ ok: boolean; erro?: string }>
  descricao: string
  children: React.ReactNode
}) {
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function executar() {
    if (!window.confirm(`Excluir ${descricao}?`)) return
    setOcupado(true)
    setErro(null)
    const resultado = await aoExcluir()
    setOcupado(false)
    if (!resultado.ok) setErro(resultado.erro ?? 'Não foi possível excluir.')
  }

  return (
    <span style={{ display: 'inline-flex', flexDirection: 'column', gap: 4, alignItems: 'flex-end' }}>
      <button type="button" className="btn btn-perigo btn-pequeno" onClick={executar} disabled={ocupado}>
        {children}
      </button>
      {erro ? <span className="dica">{erro}</span> : null}
    </span>
  )
}
