import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import {
  primeiroDia,
  ultimoDia,
  somarMeses,
  chaveMesValida,
  mesAtual,
} from '@/lib/dates'
import type {
  Categoria,
  Envelope,
  Lancamento,
  Membro,
  Meta,
  Orcamento,
  PapelMembro,
  Perfil,
  Plano,
  Recorrente,
  ResumoMes,
} from '@/lib/types'

export const COOKIE_PLANO = 'plano_id'

export type MembroComPerfil = Membro & { perfil: Perfil | null }

/** Membro com nome, e-mail e cor — vem da RPC membros_do_plano. */
export type MembroDetalhe = {
  usuario_id: string
  nome: string
  email: string
  cor: string
  papel: PapelMembro
  entrou_em: string
}

export type DadosPainel = {
  plano: Plano
  categorias: Categoria[]
  envelopes: Envelope[]
  resumo: ResumoMes
  lancamentos: Lancamento[]
  metas: Meta[]
  recorrentes: Recorrente[]
  historico: { mes: string; saldo: number }[]
}

export async function usuarioAtual() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
}

/** A RLS já devolve apenas os planos em que a pessoa é membro. */
export async function planosDoUsuario(): Promise<Plano[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('planos')
    .select('*')
    .order('criado_em', { ascending: true })

  if (error) throw new Error(error.message)
  return data ?? []
}

/** O plano "atual" é o da cookie; se não houver, o mais antigo. */
export async function planoAtual(): Promise<Plano | null> {
  return planoAtualEntre(await planosDoUsuario())
}

/** Escolhe, entre os planos da pessoa, o que está na cookie. */
export async function planoAtualEntre(planos: Plano[]): Promise<Plano | null> {
  if (planos.length === 0) return null

  const cookieStore = await cookies()
  const escolhido = cookieStore.get(COOKIE_PLANO)?.value
  return planos.find((plano) => plano.id === escolhido) ?? planos[0]
}

/** Gera os lançamentos fixos do mês. É idempotente: pode rodar sempre. */
export async function gerarRecorrentesDoMes(planoId: string, mes: string) {
  const supabase = await createClient()
  const { error } = await supabase.rpc('gerar_recorrentes', {
    p_plano: planoId,
    p_mes: primeiroDia(mes),
  })
  if (error) throw new Error(error.message)
}

export async function carregarPainel(planoId: string, mes: string): Promise<DadosPainel> {
  const supabase = await createClient()

  const inicio = primeiroDia(mes)
  const fim = ultimoDia(mes)
  const inicioHistorico = primeiroDia(somarMeses(mes, -5))

  const [planoRes, categoriasRes, orcamentosRes, lancamentosRes, metasRes, recorrentesRes] =
    await Promise.all([
      supabase.from('planos').select('*').eq('id', planoId).maybeSingle(),
      supabase.from('categorias').select('*').eq('plano_id', planoId).order('ordem', { ascending: true }),
      supabase.from('orcamentos').select('*').eq('plano_id', planoId).eq('mes', inicio),
      supabase
        .from('lancamentos')
        .select('*')
        .eq('plano_id', planoId)
        .gte('data', inicioHistorico)
        .lte('data', fim)
        .order('data', { ascending: false })
        .order('criado_em', { ascending: false }),
      supabase.from('metas').select('*').eq('plano_id', planoId).order('criado_em', { ascending: true }),
      supabase.from('recorrentes').select('*').eq('plano_id', planoId).order('dia', { ascending: true }),
    ])

  if (planoRes.error) throw new Error(planoRes.error.message)
  if (!planoRes.data) throw new Error('Plano não encontrado.')

  const plano = planoRes.data
  const categorias = categoriasRes.data ?? []
  const orcamentos = orcamentosRes.data ?? []
  const todosLancamentos = lancamentosRes.data ?? []
  const metas = metasRes.data ?? []
  const recorrentes = recorrentesRes.data ?? []

  const lancamentos = todosLancamentos.filter((l) => l.data >= inicio && l.data <= fim)

  // ── totais do mês ────────────────────────────────────────────────────────
  const orcadoPorCategoria = new Map<string, number>()
  for (const orcamento of orcamentos) {
    orcadoPorCategoria.set(orcamento.categoria_id, Number(orcamento.valor))
  }

  const gastoPorCategoria = new Map<string, number>()
  let receitas = 0
  let despesas = 0

  for (const lancamento of lancamentos) {
    const valor = Number(lancamento.valor)
    if (lancamento.tipo === 'receita') {
      receitas += valor
    } else {
      despesas += valor
      if (lancamento.categoria_id) {
        gastoPorCategoria.set(
          lancamento.categoria_id,
          (gastoPorCategoria.get(lancamento.categoria_id) ?? 0) + valor,
        )
      }
    }
  }

  // ── envelopes (uma categoria = um envelope que esvazia) ──────────────────
  const envelopes: Envelope[] = categorias
    .filter((categoria) => categoria.tipo === 'despesa' && !categoria.arquivada)
    .sort((a, b) => a.ordem - b.ordem)
    .map((categoria) => {
      const orcado = orcadoPorCategoria.get(categoria.id) ?? 0
      const gasto = gastoPorCategoria.get(categoria.id) ?? 0
      const percentual = orcado > 0 ? (gasto / orcado) * 100 : gasto > 0 ? 100 : 0
      return {
        categoria,
        orcado,
        gasto,
        restante: orcado - gasto,
        percentual,
      }
    })

  const orcado = envelopes.reduce((soma, envelope) => soma + envelope.orcado, 0)

  const resumo: ResumoMes = {
    mes,
    receitas,
    despesas,
    saldo: receitas - despesas,
    orcado,
    percentualOrcado: orcado > 0 ? (despesas / orcado) * 100 : 0,
  }

  // ── saldo dos últimos 6 meses ───────────────────────────────────────────
  const historico = Array.from({ length: 6 }, (_, indice) => somarMeses(mes, indice - 5)).map(
    (chave) => {
      const inicioMes = primeiroDia(chave)
      const fimMes = ultimoDia(chave)
      let receitasMes = 0
      let despesasMes = 0

      for (const lancamento of todosLancamentos) {
        if (lancamento.data < inicioMes || lancamento.data > fimMes) continue
        const valor = Number(lancamento.valor)
        if (lancamento.tipo === 'receita') receitasMes += valor
        else despesasMes += valor
      }

      return { mes: chave, saldo: receitasMes - despesasMes }
    },
  )

  return {
    plano,
    categorias,
    envelopes,
    resumo,
    lancamentos,
    metas,
    recorrentes,
    historico,
  }
}

export async function membrosDoPlano(planoId: string): Promise<MembroComPerfil[]> {
  const supabase = await createClient()
  const { data: membros, error } = await supabase
    .from('membros')
    .select('*')
    .eq('plano_id', planoId)

  if (error) throw new Error(error.message)
  if (!membros || membros.length === 0) return []

  const { data: perfis } = await supabase
    .from('perfis')
    .select('*')
    .in('id', membros.map((membro) => membro.usuario_id))

  return membros.map((membro) => ({
    ...membro,
    perfil: perfis?.find((perfil) => perfil.id === membro.usuario_id) ?? null,
  }))
}

/** Lê o mês pedido na URL e cai no mês atual se não vier nada válido. */
export function resolverMes(parametro: string | string[] | undefined): string {
  const bruto = Array.isArray(parametro) ? parametro[0] : parametro
  return chaveMesValida(bruto) ?? mesAtual()
}

/* ── carregadores das telas auxiliares ────────────────────────────────────── */

export async function carregarCategorias(planoId: string): Promise<Categoria[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('categorias')
    .select('*')
    .eq('plano_id', planoId)
    .order('ordem', { ascending: true })

  if (error) throw new Error(error.message)
  return data ?? []
}

export async function carregarOrcamentos(planoId: string, mes: string): Promise<Orcamento[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('orcamentos')
    .select('*')
    .eq('plano_id', planoId)
    .eq('mes', primeiroDia(mes))

  if (error) throw new Error(error.message)
  return data ?? []
}

export async function carregarRecorrentes(planoId: string): Promise<Recorrente[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('recorrentes')
    .select('*')
    .eq('plano_id', planoId)
    .order('dia', { ascending: true })

  if (error) throw new Error(error.message)
  return data ?? []
}

export async function carregarMetas(planoId: string): Promise<Meta[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('metas')
    .select('*')
    .eq('plano_id', planoId)
    .order('criado_em', { ascending: true })

  if (error) throw new Error(error.message)
  return data ?? []
}

/** Membros do plano com nome e e-mail (via RPC, que enxerga auth.users). */
export async function membrosComDetalhes(planoId: string): Promise<MembroDetalhe[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('membros_do_plano', { p_plano: planoId })

  if (error) throw new Error(error.message)
  return (data ?? []) as MembroDetalhe[]
}

/**
 * De até quando até quando dá para navegar no histórico do plano.
 * Começa no primeiro mês que a família usou (ou na criação do plano) e vai até
 * seis meses à frente do último lançamento — para já poder orçar o futuro.
 */
export async function periodoDoPlano(plano: Plano): Promise<{ inicio: string; fim: string }> {
  const supabase = await createClient()
  const hoje = mesAtual()

  const [antigoRes, novoRes] = await Promise.all([
    supabase
      .from('lancamentos')
      .select('data')
      .eq('plano_id', plano.id)
      .order('data', { ascending: true })
      .limit(1),
    supabase
      .from('lancamentos')
      .select('data')
      .eq('plano_id', plano.id)
      .order('data', { ascending: false })
      .limit(1),
  ])

  const primeiroLancamento = antigoRes.data?.[0]?.data?.slice(0, 7)
  const ultimoLancamento = novoRes.data?.[0]?.data?.slice(0, 7)
  const mesCriacao = plano.criado_em ? plano.criado_em.slice(0, 7) : hoje

  const candidatos = [primeiroLancamento, mesCriacao, hoje].filter(
    (valor): valor is string => Boolean(valor),
  )
  const inicio = candidatos.reduce((menor, valor) => (valor < menor ? valor : menor), hoje)

  const candidatosFim = [ultimoLancamento, hoje].filter(
    (valor): valor is string => Boolean(valor),
  )
  const fim = candidatosFim.reduce((maior, valor) => (valor > maior ? valor : maior), hoje)

  return { inicio, fim: somarMeses(fim, 6) }
}
