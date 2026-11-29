import Link from 'next/link'
import { redirect } from 'next/navigation'
import {
  usuarioAtual,
  planoAtual,
  carregarPainel,
  gerarRecorrentesDoMes,
  periodoDoPlano,
  resolverMes,
} from '@/lib/dados'
import { DialogoLancamento } from '@/components/lancamento'
import {
  CartaoSaldo,
  Cupom,
  Envelopes,
  ListaLancamentos,
  PainelMetas,
  PainelRecorrentes,
} from '@/components/painel-visual'
import { mesesEntre, rotuloMes, somarMeses } from '@/lib/dates'
import { SeletorMes } from '@/components/seletor-mes'

const FILTROS = [
  { chave: 'todos', texto: 'Todos' },
  { chave: 'despesas', texto: 'Despesas' },
  { chave: 'receitas', texto: 'Receitas' },
]

export default async function PaginaPainel({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string; filtro?: string }>
}) {
  const user = await usuarioAtual()
  if (!user) redirect('/entrar')

  const plano = await planoAtual()
  if (!plano) return null

  const parametros = await searchParams
  const mes = resolverMes(parametros.mes)
  const filtro = parametros.filtro ?? 'todos'

  // Lança as despesas fixas do mês (idempotente) antes de desenhar a tela.
  await gerarRecorrentesDoMes(plano.id, mes)

  const [dados, periodo] = await Promise.all([
    carregarPainel(plano.id, mes),
    periodoDoPlano(plano),
  ])
  const categorias = dados.categorias.filter((categoria) => !categoria.arquivada)

  // Todos os meses que a família pode abrir: do primeiro uso até o fim do
  // período planejado, sempre incluindo o mês que está na tela.
  const meses = mesesEntre(
    periodo.inicio < mes ? periodo.inicio : mes,
    periodo.fim > mes ? periodo.fim : mes,
  )

  const consultar = (mesNovo: string, filtroNovo: string) =>
    `/painel?mes=${mesNovo}${filtroNovo === 'todos' ? '' : `&filtro=${filtroNovo}`}`

  return (
    <>
      <div className="pagina-cab">
        <div>
          <h1>{rotuloMes(mes)}</h1>
          <p className="sub">
            {dados.lancamentos.length} {dados.lancamentos.length === 1 ? 'lançamento' : 'lançamentos'} ·{' '}
            {dados.envelopes.length}{' '}
            {dados.envelopes.length === 1 ? 'categoria' : 'categorias'} com orçamento
          </p>
        </div>

        <div className="empurra" />

        <div className="pagina-acoes">
          <div className="mes">
            <Link href={consultar(somarMeses(mes, -1), filtro)} aria-label="Mês anterior">
              ‹
            </Link>
            <SeletorMes mes={mes} meses={meses} caminho="/painel" filtro={filtro} />
            <Link href={consultar(somarMeses(mes, 1), filtro)} aria-label="Próximo mês">
              ›
            </Link>
          </div>

          <DialogoLancamento categorias={categorias} mes={mes} />
        </div>
      </div>

      <section className="hero">
        <Cupom resumo={dados.resumo} />
        <CartaoSaldo resumo={dados.resumo} historico={dados.historico} />
      </section>

      <section className="sec">
        <div className="sec-cab">
          <h3>Envelopes</h3>
          <p>quanto ainda está disponível em cada categoria</p>
        </div>
        <Envelopes envelopes={dados.envelopes} />
      </section>

      <section className="corpo">
        <div>
          <div className="sec-cab">
            <h3>Lançamentos</h3>
          </div>

          <div className="abas">
            {FILTROS.map((item) => (
              <Link
                key={item.chave}
                href={consultar(mes, item.chave)}
                className="aba"
                aria-current={filtro === item.chave ? 'true' : undefined}
              >
                {item.texto}
              </Link>
            ))}
          </div>

          <ListaLancamentos
            lancamentos={dados.lancamentos}
            categorias={categorias}
            filtro={filtro}
          />
        </div>

        <div>
          <PainelMetas metas={dados.metas} />
          <PainelRecorrentes recorrentes={dados.recorrentes} categorias={categorias} />
        </div>
      </section>
    </>
  )
}
