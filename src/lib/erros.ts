/** Traduz mensagens do Postgres para uma fala que a pessoa entenda. */
export function mensagemAmigavel(mensagem: string): string {
  const texto = mensagem ?? ''

  const conhecidos = [
    'Você precisa estar logado',
    'Dê um nome ao plano',
    'Código de convite não encontrado',
    'Você não tem acesso a este plano',
    'Você não faz parte deste plano',
  ]

  for (const conhecido of conhecidos) {
    if (texto.includes(conhecido)) {
      return conhecido.endsWith('.') ? conhecido : `${conhecido}.`
    }
  }

  if (texto.includes('duplicate key')) {
    return 'Já existe um registro com esse nome.'
  }
  if (texto.includes('row-level security')) {
    return 'Você não tem permissão para fazer isso.'
  }
  if (texto.includes('violates foreign key')) {
    return 'Este registro está sendo usado em outro lugar.'
  }
  if (texto.includes('invalid input syntax')) {
    return 'Algum campo está fora do formato esperado.'
  }

  return 'Não foi possível concluir agora. Tente de novo.'
}
