export const NOMES_MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

export const NOMES_MESES_CURTOS = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
]

/** "2026-11" -> "2026-11-01" (sempre o primeiro dia do mês) */
export function primeiroDia(chave: string): string {
  return `${chave}-01`
}

/** "2026-11" -> "Novembro 2026" */
export function rotuloMes(chave: string): string {
  const [ano, mes] = chave.split('-')
  const indice = Number(mes) - 1
  if (!Number.isFinite(indice) || indice < 0 || indice > 11) return chave
  return `${NOMES_MESES[indice]} ${ano}`
}

/** "2026-11" -> "Nov" */
export function rotuloMesCurto(chave: string): string {
  const indice = Number(chave.split('-')[1]) - 1
  if (!Number.isFinite(indice) || indice < 0 || indice > 11) return chave
  return NOMES_MESES_CURTOS[indice]
}

/** Mês atual no fuso de São Paulo, no formato "YYYY-MM". */
export function mesAtual(): string {
  return chaveMes(new Date())
}

/** Date -> "YYYY-MM" usando o fuso local (não o do servidor). */
export function chaveMes(data: Date): string {
  const ano = data.getFullYear()
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  return `${ano}-${mes}`
}

/** "2026-11" + 1 -> "2026-12" (aceita valores negativos) */
export function somarMeses(chave: string, quantidade: number): string {
  const [ano, mes] = chave.split('-').map(Number)
  const total = ano * 12 + (mes - 1) + quantidade
  const novoAno = Math.floor(total / 12)
  const novoMes = (total % 12) + 1
  return `${novoAno}-${String(novoMes).padStart(2, '0')}`
}

/** "2026-11" -> ["2026-11-01", ..., "2026-11-30"] */
export function diasDoMes(chave: string): string[] {
  const [ano, mes] = chave.split('-').map(Number)
  const ultimo = new Date(ano, mes, 0).getDate()
  return Array.from({ length: ultimo }, (_, i) => `${chave}-${String(i + 1).padStart(2, '0')}`)
}

/** "2026-11-20" -> "20/11/2026" */
export function formatarData(dataIso: string): string {
  if (!dataIso) return ''
  const [ano, mes, dia] = dataIso.split('-')
  if (!ano || !mes || !dia) return dataIso
  return `${dia}/${mes}/${ano}`
}

/** "2026-11-20" -> { dia: "20", mes: "nov" } */
export function formatarDataCurta(dataIso: string): { dia: string; mes: string } {
  const partes = dataIso.split('-')
  const dia = partes[2] ?? ''
  const indice = Number(partes[1]) - 1
  const mes = indice >= 0 && indice <= 11 ? NOMES_MESES_CURTOS[indice] : ''
  return { dia, mes }
}

/** "2026-11" -> "2026-11-30" (último dia do mês) */
export function ultimoDia(chave: string): string {
  const [ano, mes] = chave.split('-').map(Number)
  const ultimo = new Date(ano, mes, 0).getDate()
  return `${chave}-${String(ultimo).padStart(2, '0')}`
}

/** Lista de meses para o seletor: de N meses atrás até M meses à frente. */
export function listaMeses(centro: string, antes = 12, depois = 6): string[] {
  const meses: string[] = []
  for (let i = -antes; i <= depois; i += 1) meses.push(somarMeses(centro, i))
  return meses
}

/**
 * Todos os meses entre duas chaves, inclusive.
 * "2025-03" até "2025-07" -> ["2025-03", "2025-04", …, "2025-07"].
 */
export function mesesEntre(inicio: string, fim: string): string[] {
  const meses: string[] = []
  let atual = inicio
  let guarda = 0
  while (atual <= fim && guarda < 1200) {
    meses.push(atual)
    atual = somarMeses(atual, 1)
    guarda += 1
  }
  return meses
}

/** Agrupa meses por ano, para o seletor mostrar "2025" como cabeçalho. */
export function mesesPorAno(chaves: string[]): { ano: string; meses: string[] }[] {
  const grupos: { ano: string; meses: string[] }[] = []
  for (const chave of chaves) {
    const ano = chave.slice(0, 4)
    const ultimo = grupos[grupos.length - 1]
    if (ultimo && ultimo.ano === ano) ultimo.meses.push(chave)
    else grupos.push({ ano, meses: [chave] })
  }
  return grupos
}

/** Valida uma chave "YYYY-MM" vinda da URL. */
export function chaveMesValida(chave: string | undefined | null): string | null {
  if (!chave || !/^\d{4}-\d{2}$/.test(chave)) return null
  const mes = Number(chave.split('-')[1])
  if (mes < 1 || mes > 12) return null
  return chave
}
