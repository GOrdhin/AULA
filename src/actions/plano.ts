'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { COOKIE_PLANO } from '@/lib/dados'
import { mensagemAmigavel } from '@/lib/erros'
import type { ResultadoAcao } from '@/lib/types'

const UM_ANO = 60 * 60 * 24 * 365

async function guardarPlanoAtual(planoId: string) {
  const cookieStore = await cookies()
  cookieStore.set(COOKIE_PLANO, planoId, {
    path: '/',
    maxAge: UM_ANO,
    sameSite: 'lax',
  })
}

export async function criarPlano(
  _estado: ResultadoAcao | null,
  formData: FormData,
): Promise<ResultadoAcao> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { ok: false, erro: 'Faça login novamente.' }

  const nome = String(formData.get('nome') ?? '').trim()
  if (nome.length < 2) {
    return { ok: false, erro: 'Dê um nome ao plano (mínimo 2 letras).' }
  }

  const { data, error } = await supabase.rpc('criar_plano', { p_nome: nome })
  if (error || !data) {
    return { ok: false, erro: mensagemAmigavel(error?.message ?? '') }
  }

  await guardarPlanoAtual(String(data))
  revalidatePath('/painel', 'page')
  redirect('/painel')
}

export async function entrarPlano(
  _estado: ResultadoAcao | null,
  formData: FormData,
): Promise<ResultadoAcao> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { ok: false, erro: 'Faça login novamente.' }

  const codigo = String(formData.get('codigo') ?? '').trim()
  if (!codigo) {
    return { ok: false, erro: 'Digite o código de convite.' }
  }

  const { data, error } = await supabase.rpc('entrar_plano', { p_codigo: codigo })
  if (error || !data) {
    return { ok: false, erro: mensagemAmigavel(error?.message ?? '') }
  }

  await guardarPlanoAtual(String(data))
  revalidatePath('/painel', 'page')
  redirect('/painel')
}

export async function selecionarPlano(planoId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/entrar')

  const { data: planos } = await supabase.from('planos').select('id').eq('id', planoId)
  if (!planos || planos.length === 0) return

  await guardarPlanoAtual(planoId)
  revalidatePath('/painel', 'page')
  redirect('/painel')
}

export async function sairDoPlano(planoId: string) {
  const supabase = await createClient()
  await supabase.rpc('sair_do_plano', { p_plano: planoId })

  const cookieStore = await cookies()
  cookieStore.delete(COOKIE_PLANO)

  revalidatePath('/painel', 'page')
  redirect('/painel')
}

export async function renomearPlano(
  _estado: ResultadoAcao | null,
  formData: FormData,
): Promise<ResultadoAcao> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, erro: 'Faça login novamente.' }

  const planoId = String(formData.get('plano_id') ?? '')
  const nome = String(formData.get('nome') ?? '').trim()
  if (nome.length < 2) {
    return { ok: false, erro: 'Dê um nome ao plano (mínimo 2 letras).' }
  }

  const { error } = await supabase.from('planos').update({ nome }).eq('id', planoId)
  if (error) return { ok: false, erro: mensagemAmigavel(error.message) }

  revalidatePath('/painel', 'page')
  revalidatePath('/painel/configuracoes', 'page')
  return { ok: true }
}

export async function atualizarPerfil(
  _estado: ResultadoAcao | null,
  formData: FormData,
): Promise<ResultadoAcao> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, erro: 'Faça login novamente.' }

  const nome = String(formData.get('nome') ?? '').trim().slice(0, 60)

  const { error } = await supabase.from('perfis').update({ nome }).eq('id', user.id)
  if (error) return { ok: false, erro: mensagemAmigavel(error.message) }

  revalidatePath('/painel', 'layout')
  return { ok: true }
}
