'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { paraNumero, paraValorBanco } from '@/lib/money'
import { mensagemAmigavel } from '@/lib/erros'
import type { ResultadoAcao } from '@/lib/types'

const MIN_PARCELAS = 2
const MAX_PARCELAS = 48

/** Divide em centavos; o resto da divisão fica na primeira parcela, como na fatura. */
function dividirEmParcelas(total: number, parcelas: number): string[] {
  const centavos = Math.round(total * 100)
  const base = Math.floor(centavos / parcelas)
  const resto = centavos - base * parcelas
  return Array.from({ length: parcelas }, (_, indice) =>
    ((indice === 0 ? base + resto : base) / 100).toFixed(2),
  )
}

/** "2026-01-31" + 1 mês -> "2026-02-28": o dia é limitado ao fim do mês. */
function somarMeses(data: string, meses: number): string {
  const ano = Number(data.slice(0, 4))
  const mes = Number(data.slice(5, 7)) - 1 + meses
  const dia = Number(data.slice(8, 10))
  const anoFinal = ano + Math.floor(mes / 12)
  const mesFinal = mes % 12
  const ultimoDia = new Date(Date.UTC(anoFinal, mesFinal + 1, 0)).getUTCDate()
  return `${anoFinal}-${String(mesFinal + 1).padStart(2, '0')}-${String(
    Math.min(dia, ultimoDia),
  ).padStart(2, '0')}`
}

type Validacao =
  | { ok: false; erro: string }
  | { ok: true; descricao: string; valor: number; data: string; categoriaId: string }

function validar(formData: FormData): Validacao {
  const descricao = String(formData.get('descricao') ?? '').trim()
  const valor = paraNumero(String(formData.get('valor') ?? ''))
  const data = String(formData.get('data') ?? '')
  const categoriaId = String(formData.get('categoria_id') ?? '')

  if (!descricao) return { ok: false, erro: 'Descreva o lançamento.' }
  if (valor <= 0) return { ok: false, erro: 'Informe um valor maior que zero.' }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return { ok: false, erro: 'Escolha a data.' }
  if (!categoriaId) return { ok: false, erro: 'Escolha a categoria.' }

  return { ok: true, descricao, valor, data, categoriaId }
}

/**
 * Cria ou edita um lançamento.
 * Se "repetir" for "todo_mes", vira uma despesa fixa em vez de um lançamento solto.
 */
export async function salvarLancamento(
  _estado: ResultadoAcao | null,
  formData: FormData,
): Promise<ResultadoAcao> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, erro: 'Faça login novamente.' }

  const validacao = validar(formData)
  if (!validacao.ok) return { ok: false, erro: validacao.erro }

  const { descricao, valor, data, categoriaId } = validacao
  const id = String(formData.get('id') ?? '')
  const repetir = String(formData.get('repetir') ?? 'nao')

  const { data: categoria, error: erroCategoria } = await supabase
    .from('categorias')
    .select('id, nome, tipo, plano_id')
    .eq('id', categoriaId)
    .maybeSingle()

  if (erroCategoria || !categoria) {
    return { ok: false, erro: 'Categoria não encontrada.' }
  }

  // ── edição ──────────────────────────────────────────────────────────────
  if (id) {
    const { error } = await supabase
      .from('lancamentos')
      .update({
        descricao,
        valor: paraValorBanco(valor),
        data,
        categoria_id: categoria.id,
        tipo: categoria.tipo,
      })
      .eq('id', id)

    if (error) return { ok: false, erro: mensagemAmigavel(error.message) }

    revalidatePath('/painel', 'page')
    return { ok: true }
  }

  // ── novo lançamento recorrente ──────────────────────────────────────────
  if (repetir === 'todo_mes') {
    const dia = Number(data.slice(8, 10))
    const mes = `${data.slice(0, 7)}-01`

    const { error: erroRecorrente } = await supabase.from('recorrentes').insert({
      plano_id: categoria.plano_id,
      categoria_id: categoria.id,
      descricao,
      valor: paraValorBanco(valor),
      tipo: categoria.tipo,
      dia,
      mes_inicio: mes,
      ativo: true,
    })

    if (erroRecorrente) {
      return { ok: false, erro: mensagemAmigavel(erroRecorrente.message) }
    }

    const { error: erroGeracao } = await supabase.rpc('gerar_recorrentes', {
      p_plano: categoria.plano_id,
      p_mes: mes,
    })

    if (erroGeracao) {
      return { ok: false, erro: mensagemAmigavel(erroGeracao.message) }
    }

    revalidatePath('/painel', 'page')
    revalidatePath('/painel/recorrentes', 'page')
    return { ok: true }
  }

  // ── compra parcelada ────────────────────────────────────────────────────
  if (repetir === 'parcelado') {
    const parcelas = Number(formData.get('parcelas') ?? '')
    if (!Number.isInteger(parcelas) || parcelas < MIN_PARCELAS || parcelas > MAX_PARCELAS) {
      return {
        ok: false,
        erro: `Informe de ${MIN_PARCELAS} a ${MAX_PARCELAS} parcelas.`,
      }
    }

    const valores = dividirEmParcelas(valor, parcelas)
    const linhas = valores.map((valorParcela, indice) => ({
      plano_id: categoria.plano_id,
      categoria_id: categoria.id,
      usuario_id: user.id,
      descricao: `${descricao} (${indice + 1}/${parcelas})`,
      valor: valorParcela,
      tipo: categoria.tipo,
      data: somarMeses(data, indice),
    }))

    const { error } = await supabase.from('lancamentos').insert(linhas)
    if (error) return { ok: false, erro: mensagemAmigavel(error.message) }

    revalidatePath('/painel', 'page')
    return { ok: true }
  }

  // ── novo lançamento ─────────────────────────────────────────────────────
  const { error } = await supabase.from('lancamentos').insert({
    plano_id: categoria.plano_id,
    categoria_id: categoria.id,
    usuario_id: user.id,
    descricao,
    valor: paraValorBanco(valor),
    tipo: categoria.tipo,
    data,
  })

  if (error) return { ok: false, erro: mensagemAmigavel(error.message) }

  revalidatePath('/painel', 'page')
  return { ok: true }
}

export async function excluirLancamento(id: string): Promise<ResultadoAcao> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, erro: 'Faça login novamente.' }

  const { error } = await supabase.from('lancamentos').delete().eq('id', id)
  if (error) return { ok: false, erro: mensagemAmigavel(error.message) }

  revalidatePath('/painel', 'page')
  return { ok: true }
}
