'use client'

import { useState } from 'react'
import { excluirMeta, moverGuardado } from '@/actions/metas'
import { BotaoExcluir, DialogoMeta } from '@/components/formularios'
import { formatarMoeda, paraNumero } from '@/lib/money'
import { formatarDataCurta } from '@/lib/dates'
import type { Meta } from '@/lib/types'

export function ListaMetas({ metas, planoId }: { metas: Meta[]; planoId: string }) {
  if (metas.length === 0) {
    return (
      <div className="vazio">
        <b>Nenhuma meta ainda</b>
        <p>
          Crie uma meta para guardar dinheiro com um propósito: viagem, reserva de emergência, um
          presente.
        </p>
      </div>
    )
  }

  return (
    <div className="pilha">
      {metas.map((meta) => (
        <CartaoMeta key={meta.id} meta={meta} planoId={planoId} />
      ))}
    </div>
  )
}

function CartaoMeta({ meta, planoId }: { meta: Meta; planoId: string }) {
  const alvo = Number(meta.valor_alvo)
  const guardado = Number(meta.valor_guardado)
  const percentual = Math.min(100, alvo > 0 ? (guardado / alvo) * 100 : 0)
  const falta = Math.max(0, alvo - guardado)

  const prazo = meta.prazo ? formatarDataCurta(meta.prazo) : null
  const prazoTexto =
    prazo && meta.prazo ? `até ${prazo.dia}/${prazo.mes}/${meta.prazo.slice(0, 4)}` : null

  return (
    <div className="card meta-card">
      <div className="meta-cab">
        <span className="meta-nome">{meta.nome}</span>

        <div className="leaders" />

        <span className="meta-val">
          <b>{formatarMoeda(guardado)}</b>
          <i>de {formatarMoeda(alvo)}</i>
        </span>
      </div>

      <div className="trilha">
        <i className={percentual >= 80 ? 'ouro' : ''} style={{ width: `${percentual}%` }} />
      </div>

      <div className="meta-pe">
        <span className="meta-percentual">{Math.round(percentual)}%</span>

        {meta.concluida ? (
          <span className="meta-selo">Meta batida</span>
        ) : (
          <span className="meta-falta">faltam {formatarMoeda(falta)}</span>
        )}

        {prazoTexto ? (
          <>
            <div className="leaders" />
            <span className="meta-prazo-chip">{prazoTexto}</span>
          </>
        ) : null}
      </div>

      <div className="recorte" />

      <div className="linha-flex meta-acoes">
        <GuardarMeta meta={meta} />
        <div className="empurra" />
        <DialogoMeta
          planoId={planoId}
          meta={meta}
          textoBotao="Editar"
          classeBotao="btn btn-ghost btn-pequeno"
        />
        <BotaoExcluir aoExcluir={() => excluirMeta(meta.id)} descricao={`a meta “${meta.nome}”`}>
          Excluir
        </BotaoExcluir>
      </div>
    </div>
  )
}

function GuardarMeta({ meta }: { meta: Meta }) {
  const [operacao, setOperacao] = useState<'somar' | 'subtrair'>('somar')
  const [valor, setValor] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null)

  async function registrar() {
    const numero = paraNumero(valor)
    if (numero <= 0) {
      setAviso({ ok: false, texto: 'Informe um valor maior que zero.' })
      return
    }

    setOcupado(true)
    setAviso(null)
    const resultado = await moverGuardado(meta.id, numero, operacao)
    setOcupado(false)

    if (resultado.ok) {
      setValor('')
      setAviso({ ok: true, texto: 'Registrado.' })
    } else {
      setAviso({ ok: false, texto: resultado.erro ?? 'Não foi possível registrar o valor.' })
    }
  }

  return (
    <div className="meta-guardar">
      <div className="meta-guardar-linha">
        <select
          className="seletor"
          value={operacao}
          onChange={(evento) => setOperacao(evento.target.value as 'somar' | 'subtrair')}
          aria-label={`Operação na meta ${meta.nome}`}
        >
          <option value="somar">Guardar</option>
          <option value="subtrair">Resgatar</option>
        </select>

        <div className="campo-din meta-valor-campo">
          <span>R$</span>
          <input
            value={valor}
            onChange={(evento) => setValor(evento.target.value)}
            placeholder="0,00"
            inputMode="decimal"
            aria-label={`Valor para ${meta.nome}`}
          />
        </div>

        <button
          type="button"
          className="btn btn-primario btn-pequeno"
          onClick={registrar}
          disabled={ocupado}
        >
          {ocupado ? '…' : 'Registrar'}
        </button>
      </div>

      {aviso ? (
        <p className={`meta-msg ${aviso.ok ? 'ok' : 'erro'}`} role="status">
          {aviso.texto}
        </p>
      ) : null}
    </div>
  )
}
