'use client'

import { useRouter } from 'next/navigation'
import { mesesPorAno, rotuloMes } from '@/lib/dates'

/**
 * Seletor de mês/ano: deixa abrir qualquer mês do histórico, e não só o
 * anterior e o próximo. Os meses vêm prontos do servidor (vêm do banco).
 */
export function SeletorMes({
  mes,
  meses,
  caminho,
  filtro,
}: {
  mes: string
  meses: string[]
  caminho: string
  filtro?: string
}) {
  const router = useRouter()
  const grupos = mesesPorAno(meses)

  function trocar(valor: string) {
    const parametros = new URLSearchParams()
    parametros.set('mes', valor)
    if (filtro && filtro !== 'todos') parametros.set('filtro', filtro)
    router.push(`${caminho}?${parametros.toString()}`)
  }

  return (
    <label className="seletor-mes">
      <span className="oculto-visual">Mês do plano</span>
      <select
        className="seletor"
        value={mes}
        onChange={(evento) => trocar(evento.target.value)}
        aria-label="Escolher o mês"
      >
        {grupos.map((grupo) => (
          <optgroup key={grupo.ano} label={grupo.ano}>
            {grupo.meses.map((chave) => (
              <option key={chave} value={chave}>
                {rotuloMes(chave)}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  )
}
