'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { paraNumero, paraValorBanco } from '@/lib/money'
import { mensagemAmigavel } from '@/lib/erros'
import { mesAtual, primeiroDia } from '@/lib/dates'
import type { ResultadoAcao } from '@/lib/types'

export async function salvarRecorrente(
  _estado: ResultadoAcao | null,
  formData: FormData,
): Promise<ResultadoAcao> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, erro: 'Faça login novamente.' }

  const id = String(formData.get('id') ?? '')
  const descricao = String(formData.get('descricao') ?? '').trim()
  const valor = paraNumero(String(formData.get('valor') ?? ''))
  const categoriaId = String(formData.get('categoria_id') ?? '')
  const dia = Number(formData.get('dia') ?? '1')
  const mesInicio = String(formData.get('mes_inicio') ?? '')
  const mesFim = String(formData.get('mes_fim') ?? '')

  if (!descricao) return { ok: false, erro: 'Descreva a despesa fixa.' }
  if (valor <= 0) return { ok: false, erro: 'Informe um valor maior que zero.' }
  if (!categoriaId) return { ok: false, erro: 'Escolha a categoria.' }
  if (!Number.isFinite(dia) || dia < 1 || dia > 31) {
    return { ok: false, erro: 'Escolha um dia entre 1 e 31.' }
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(mesInicio)) {
    return { ok: false, erro: 'Escolha o mês de início.' }
  }
  if (mesFim && !/^\d{4}-\d{2}-\d{2}$/.test(mesFim)) {
    return { ok: false, erro: 'O mês final está fora do formato.' }
  }

  const { data: categoria, error: erroCategoria } = await supabase
    .from('categorias')
    .select('id, tipo, plano_id')
    .eq('id', categoriaId)
    .maybeSingle()

  if (erroCategoria || !categoria) {
    return { ok: false, erro: 'Categoria não encontrada.' }
  }

  const dados = {
    descricao,
    valor: paraValorBanco(valor),
    categoria_id: categoria.id,
    tipo: categoria.tipo,
    dia,
    mes_inicio: `${mesInicio.slice(0, 7)}-01`,
    mes_fim: mesFim ? `${mesFim.slice(0, 7)}-01` : null,
  }

  if (id) {
    const { error } = await supabase.from('recorrentes').update(dados).eq('id', id)
    if (error) return { ok: false, erro: mensagemAmigavel(error.message) }

    // Alinha os meses futuros já gerados (o mês atual fica como está).
    await supabase
      .from('lancamentos')
      .update({
        descricao: dados.descricao,
        valor: dados.valor,
        categoria_id: dados.categoria_id,
        tipo: dados.tipo,
      })
      .eq('recorrente_id', id)
      .gt('mes_gerado', primeiroDia(mesAtual()))

    revalidatePath('/painel', 'page')
    revalidatePath('/painel/recorrentes', 'page')
    return { ok: true }
  }

  const { error } = await supabase.from('recorrentes').insert({
    ...dados,
    plano_id: categoria.plano_id,
    ativo: true,
  })

  if (error) return { ok: false, erro: mensagemAmigavel(error.message) }

  await supabase.rpc('gerar_recorrentes', {
    p_plano: categoria.plano_id,
    p_mes: primeiroDia(mesAtual()),
  })

  revalidatePath('/painel', 'page')
  revalidatePath('/painel/recorrentes', 'page')
  return { ok: true }
}

export async function alternarRecorrente(id: string): Promise<ResultadoAcao> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, erro: 'Faça login novamente.' }

  const { data: atual, error: erroLeitura } = await supabase
    .from('recorrentes')
    .select('ativo, mes_inicio, plano_id')
    .eq('id', id)
    .maybeSingle()

  if (erroLeitura || !atual) return { ok: false, erro: 'Despesa fixa não encontrada.' }

  const { error } = await supabase
    .from('recorrentes')
    .update({ ativo: !atual.ativo })
    .eq('id', id)

  if (error) return { ok: false, erro: mensagemAmigavel(error.message) }

  if (!atual.ativo) {
    // Reativou: garante que o mês atual esteja lançado.
    await supabase.rpc('gerar_recorrentes', {
      p_plano: atual.plano_id,
      p_mes: primeiroDia(mesAtual()),
    })
  }

  revalidatePath('/painel', 'page')
  revalidatePath('/painel/recorrentes', 'page')
  return { ok: true }
}

export async function excluirRecorrente(id: string): Promise<ResultadoAcao> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, erro: 'Faça login novamente.' }

  // Apaga também os lançamentos que este modelo gerou.
  await supabase.from('lancamentos').delete().eq('recorrente_id', id)

  const { error } = await supabase.from('recorrentes').delete().eq('id', id)
  if (error) return { ok: false, erro: mensagemAmigavel(error.message) }

  revalidatePath('/painel', 'page')
  revalidatePath('/painel/recorrentes', 'page')
  return { ok: true }
}
