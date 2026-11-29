// Tipos que espelham as tabelas do Supabase.
// Os nomes das colunas seguem o SQL em supabase/migrations/0001_schema.sql.

export type TipoLancamento = 'despesa' | 'receita'
export type PapelMembro = 'dono' | 'membro'

export type Perfil = {
  id: string
  nome: string
  cor: string
  criado_em: string
}

export type Plano = {
  id: string
  nome: string
  codigo_convite: string
  criado_por: string | null
  criado_em: string
}

export type Membro = {
  plano_id: string
  usuario_id: string
  papel: PapelMembro
  entrou_em: string
}

export type Categoria = {
  id: string
  plano_id: string
  nome: string
  tipo: TipoLancamento
  cor: string
  ordem: number
  arquivada: boolean
  criado_em: string
}

export type Recorrente = {
  id: string
  plano_id: string
  categoria_id: string | null
  descricao: string
  valor: number
  tipo: TipoLancamento
  dia: number
  mes_inicio: string
  mes_fim: string | null
  ativo: boolean
  criado_em: string
}

export type Lancamento = {
  id: string
  plano_id: string
  categoria_id: string | null
  usuario_id: string | null
  descricao: string
  valor: number
  tipo: TipoLancamento
  data: string
  recorrente_id: string | null
  mes_gerado: string | null
  observacao: string | null
  criado_em: string
}

export type Orcamento = {
  id: string
  plano_id: string
  categoria_id: string
  mes: string
  valor: number
}

export type Meta = {
  id: string
  plano_id: string
  nome: string
  valor_alvo: number
  valor_guardado: number
  prazo: string | null
  cor: string
  concluida: boolean
  criado_em: string
}

// ── tipos de apoio para a tela ─────────────────────────────────────────────

export type Envelope = {
  categoria: Categoria
  orcado: number
  gasto: number
  restante: number
  percentual: number
}

export type ResumoMes = {
  mes: string
  receitas: number
  despesas: number
  saldo: number
  orcado: number
  percentualOrcado: number
}

export type ResultadoAcao = { ok: true } | { ok: false; erro: string }
