'use client'

import { useId, useActionState } from 'react'
import type { ResultadoAcao } from '@/lib/types'

type Acao = (
  estado: ResultadoAcao | null,
  formData: FormData,
) => Promise<ResultadoAcao>

/** Envolve uma server action e devolve estado, formulário e pendência. */
export function useAcao(acao: Acao) {
  const [estado, formulario, pendente] = useActionState(acao, null)
  return { estado, formulario, pendente }
}

export function Mensagem({ estado }: { estado: ResultadoAcao | null }) {
  if (!estado) return null
  return (
    <p className={`aviso ${estado.ok ? 'aviso-ok' : 'aviso-erro'}`} role="status">
      {estado.ok ? 'Pronto.' : estado.erro}
    </p>
  )
}

export function CampoTexto({
  name,
  label,
  defaultValue,
  placeholder,
  type = 'text',
  required,
  autoComplete,
  dica,
  inputMode,
}: {
  name: string
  label: string
  defaultValue?: string
  placeholder?: string
  type?: string
  required?: boolean
  autoComplete?: string
  dica?: string
  inputMode?: 'text' | 'decimal' | 'numeric'
}) {
  const id = useId()
  return (
    <div className="campo">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={name}
        type={type}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={required}
        autoComplete={autoComplete}
        inputMode={inputMode}
      />
      {dica ? <span className="dica">{dica}</span> : null}
    </div>
  )
}

export function CampoMoeda({
  name,
  label,
  defaultValue,
  required,
  dica,
}: {
  name: string
  label: string
  defaultValue?: string
  required?: boolean
  dica?: string
}) {
  const id = useId()
  return (
    <div className="campo">
      <label htmlFor={id}>{label}</label>
      <div className="campo-din">
        <span>R$</span>
        <input
          id={id}
          name={name}
          defaultValue={defaultValue}
          placeholder="0,00"
          inputMode="decimal"
          required={required}
        />
      </div>
      {dica ? <span className="dica">{dica}</span> : null}
    </div>
  )
}

export function CampoSelect({
  name,
  label,
  defaultValue,
  opcoes,
  required,
  dica,
}: {
  name: string
  label: string
  defaultValue?: string
  opcoes: { valor: string; texto: string }[]
  required?: boolean
  dica?: string
}) {
  const id = useId()
  return (
    <div className="campo">
      <label htmlFor={id}>{label}</label>
      <select id={id} name={name} defaultValue={defaultValue} required={required}>
        {opcoes.map((opcao) => (
          <option key={opcao.valor} value={opcao.valor}>
            {opcao.texto}
          </option>
        ))}
      </select>
      {dica ? <span className="dica">{dica}</span> : null}
    </div>
  )
}

export function CampoData({
  name,
  label,
  defaultValue,
  required,
  dica,
}: {
  name: string
  label: string
  defaultValue?: string
  required?: boolean
  dica?: string
}) {
  const id = useId()
  return (
    <div className="campo">
      <label htmlFor={id}>{label}</label>
      <input id={id} name={name} type="date" defaultValue={defaultValue} required={required} />
      {dica ? <span className="dica">{dica}</span> : null}
    </div>
  )
}

export function CampoCores({
  name,
  label,
  defaultValue,
  cores,
}: {
  name: string
  label: string
  defaultValue?: string
  cores: string[]
}) {
  return (
    <div className="campo">
      <label>{label}</label>
      <div className="cores">
        {cores.map((cor) => (
          <label
            key={cor}
            className="cor"
            style={{ backgroundColor: cor }}
            aria-pressed={defaultValue === cor}
            title={cor}
          >
            <input type="radio" name={name} value={cor} defaultChecked={defaultValue === cor} />
            <span className="oculto-visual">{cor}</span>
          </label>
        ))}
      </div>
    </div>
  )
}

export function BotaoEnviar({
  children,
  pendente,
  textoPendente = 'Salvando…',
  className = 'btn btn-primario',
}: {
  children: React.ReactNode
  pendente: boolean
  textoPendente?: string
  className?: string
}) {
  return (
    <button type="submit" className={className} disabled={pendente}>
      {pendente ? textoPendente : children}
    </button>
  )
}
