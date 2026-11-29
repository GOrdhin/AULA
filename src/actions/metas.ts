'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { paraNumero, paraValorBanco } from '@/lib/money'
import { mensagemAmigavel } from '@/lib/erros'
import type { ResultadoAcao } from '@/lib/types'

export async function salvarMeta(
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
  const valorAlvo = paraNumero(String(formData.get('valor_alvo') ?? ''))
  const prazo = String(formData.get('prazo') ?? '')

  if (!nome) return { ok: false, erro: 'Dê um nome à meta.' }
  if (valorAlvo <= 0) return { ok: false, erro: 'Informe quanto você quer juntar.' }
  if (!planoId) return { ok: false, erro: 'Plano não encontrado.' }
  if (prazo && !/^\d{4}-\d{2}-\d{2}$/.test(prazo)) {
    return { ok: false, erro: 'O prazo está fora do formato.' }
  }

  const dados = {
    nome,
    valor_alvo: paraValorBanco(valorAlvo),
    prazo: prazo || null,
  }

  if (id) {
    const { error } = await supabase.from('metas').update(dados).eq('id', id)
    if (error) return { ok: false, erro: mensagemAmigavel(error.message) }

    revalidatePath('/painel', 'page')
    revalidatePath('/painel/metas', 'page')
    return { ok: true }
  }

  const { error } = await supabase.from('metas').insert({
    ...dados,
    plano_id: planoId,
    valor_guardado: 0,
  })

  if (error) return { ok: false, erro: mensagemAmigavel(error.message) }

  revalidatePath('/painel', 'page')
  revalidatePath('/painel/metas', 'page')
  return { ok: true }
}

/** Soma (ou subtrai) um valor já guardado na meta. */
export async function moverGuardado(
  metaId: string,
  valor: number,
  operacao: 'somar' | 'subtrair',
): Promise<ResultadoAcao> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, erro: 'Faça login novamente.' }

  const { data: meta, error: erroLeitura } = await supabase
    .from('metas')
    .select('id, valor_guardado, valor_alvo')
    .eq('id', metaId)
    .maybeSingle()

  if (erroLeitura || !meta) return { ok: false, erro: 'Meta não encontrada.' }

  const delta = operacao === 'somar' ? valor : -valor
  const novoValor = Math.max(0, Number(meta.valor_guardado) + delta)
  const concluida = novoValor >= Number(meta.valor_alvo)

  const { error } = await supabase
    .from('metas')
    .update({ valor_guardado: paraValorBanco(novoValor), concluida })
    .eq('id', metaId)

  if (error) return { ok: false, erro: mensagemAmigavel(error.message) }

  revalidatePath('/painel', 'page')
  revalidatePath('/painel/metas', 'page')
  return { ok: true }
}

export async function excluirMeta(id: string): Promise<ResultadoAcao> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, erro: 'Faça login novamente.' }

  const { error } = await supabase.from('metas').delete().eq('id', id)
  if (error) return { ok: false, erro: mensagemAmigavel(error.message) }

  revalidatePath('/painel', 'page')
  revalidatePath('/painel/metas', 'page')
  return { ok: true }
}
