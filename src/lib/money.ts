const formatadorMoeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

const formatadorNumero = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** 1234.5 -> "R$ 1.234,50" */
export function formatarMoeda(valor: number): string {
  return formatadorMoeda.format(Number(valor) || 0)
}

/** 1234.5 -> "1.234,50" (sem o R$) */
export function formatarNumero(valor: number): string {
  return formatadorNumero.format(Number(valor) || 0)
}

/** 1234.5 -> "R$ 1,2 mil" — usado nos rótulos pequenos dos gráficos. */
export function formatarMoedaCompacta(valor: number): string {
  const n = Number(valor) || 0
  const abs = Math.abs(n)
  if (abs >= 1_000_000) return `${n < 0 ? '-' : ''}R$ ${(abs / 1_000_000).toFixed(1).replace('.', ',')} mi`
  if (abs >= 1_000) return `${n < 0 ? '-' : ''}R$ ${(abs / 1_000).toFixed(1).replace('.', ',')} mil`
  return formatarMoeda(n)
}

/**
 * Converte o que a pessoa digitou para número.
 * Aceita "1.234,56", "1234,56", "1234.56" e "1.234" (milhar).
 */
export function paraNumero(texto: string): number {
  if (!texto) return 0
  let limpo = texto.replace(/[^\d.,-]/g, '').trim()
  if (!limpo) return 0

  const temPonto = limpo.includes('.')
  const temVirgula = limpo.includes(',')

  if (temPonto && temVirgula) {
    // formato brasileiro: ponto é milhar, vírgula é decimal
    limpo = limpo.replace(/\./g, '').replace(',', '.')
  } else if (temVirgula) {
    limpo = limpo.replace(',', '.')
  } else if (temPonto) {
    const partes = limpo.split('.')
    // "1.234" com 3 casas depois do ponto é separador de milhar
    if (partes.length === 2 && partes[1].length === 3) {
      limpo = limpo.replace(/\./g, '')
    }
  }

  const numero = Number.parseFloat(limpo)
  return Number.isFinite(numero) ? numero : 0
}

/** "1234.5" -> "1234.50" (string para mandar ao Postgres) */
export function paraValorBanco(valor: number): string {
  return (Math.round((Number(valor) || 0) * 100) / 100).toFixed(2)
}
