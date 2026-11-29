'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { paraNumero, paraValorBanco } from '@/lib/money'
import { mensagemAmigavel } from '@/lib/erros'
import type { ResultadoAcao } from '@/lib/types'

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

export async function salvarCategoria(
  _estado: ResultadoAcao | null,
  formData: FormData,
): Promise<ResultadoAcao> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, erro: 'Faça login novamente.' }

  const id = String(formData.get('id') ?? '')
  const planoId = String(formData.get('plano_id') ?? '')
  const nome = String(formData.get('nome') ?? '').trim()
  const tipo = String(formData.get('tipo') ?? 'despesa') === 'receita' ? 'receita' : 'despesa'
  const cor = String(formData.get('cor') ?? CORES[0])

  if (!nome) return { ok: false, erro: 'Dê um nome à categoria.' }
  if (!planoId) return { ok: false, erro: 'Plano não encontrado.' }

  const dados = {
    nome,
    tipo: tipo as 'despesa' | 'receita',
    cor: CORES.includes(cor) ? cor : CORES[0],
  }

  if (id) {
    const { error } = await supabase.from('categorias').update(dados).eq('id', id)
    if (error) return { ok: false, erro: mensagemAmigavel(error.message) }

    revalidatePath('/painel', 'page')
    revalidatePath('/painel/configuracoes', 'page')
    return { ok: true }
  }

  const { data: ultima } = await supabase
    .from('categorias')
    .select('ordem')
    .eq('plano_id', planoId)
    .order('ordem', { ascending: false })
    .limit(1)
    .maybeSingle()

  const { error } = await supabase.from('categorias').insert({
    ...dados,
    plano_id: planoId,
    ordem: (ultima?.ordem ?? 0) + 1,
  })

  if (error) return { ok: false, erro: mensagemAmigavel(error.message) }

  revalidatePath('/painel', 'page')
  revalidatePath('/painel/configuracoes', 'page')
  return { ok: true }
}

export async function excluirCategoria(id: string): Promise<ResultadoAcao> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, erro: 'Faça login novamente.' }

  const { error } = await supabase.from('categorias').delete().eq('id', id)
  if (error) return { ok: false, erro: mensagemAmigavel(error.message) }

  revalidatePath('/painel', 'page')
  revalidatePath('/painel/configuracoes', 'page')
  return { ok: true }
}

/** Define o limite de uma categoria em um mês (sobrescreve o anterior). */
export async function salvarOrcamento(
  _estado: ResultadoAcao | null,
  formData: FormData,
): Promise<ResultadoAcao> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, erro: 'Faça login novamente.' }

  const categoriaId = String(formData.get('categoria_id') ?? '')
  const mes = String(formData.get('mes') ?? '')
  const valor = paraNumero(String(formData.get('valor') ?? ''))

  if (!categoriaId) return { ok: false, erro: 'Escolha a categoria.' }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(mes)) return { ok: false, erro: 'Escolha o mês.' }
  if (valor < 0) return { ok: false, erro: 'O limite não pode ser negativo.' }

  const { data: categoria, error: erroCategoria } = await supabase
    .from('categorias')
    .select('plano_id')
    .eq('id', categoriaId)
    .maybeSingle()

  if (erroCategoria || !categoria) {
    return { ok: false, erro: 'Categoria não encontrada.' }
  }

  const { error } = await supabase.from('orcamentos').upsert(
    {
      plano_id: categoria.plano_id,
      categoria_id: categoriaId,
      mes,
      valor: paraValorBanco(valor),
    },
    { onConflict: 'categoria_id,mes' },
  )

  if (error) return { ok: false, erro: mensagemAmigavel(error.message) }

  revalidatePath('/painel', 'page')
  revalidatePath('/painel/configuracoes', 'page')
  return { ok: true }
}
