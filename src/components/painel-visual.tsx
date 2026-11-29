import Link from 'next/link'
import { LinhaLancamento } from '@/components/lancamento'
import { formatarMoeda } from '@/lib/money'
import { rotuloMes, rotuloMesCurto, formatarDataCurta } from '@/lib/dates'
import type { Categoria, Envelope, Lancamento, Meta, Recorrente, ResumoMes } from '@/lib/types'

/* ── cupom do mês ────────────────────────────────────────────────────────── */

export function Cupom({ resumo }: { resumo: ResumoMes }) {
  const mes = rotuloMes(resumo.mes).split(' ')[0].toLowerCase()

  return (
    <div className="card cupom">
      <h2>Cupom de {mes}</h2>
      <div className="recorte" />
      <div className="linha-resumo">
        <span className="rot">Receitas</span>
        <span className="val pos">{formatarMoeda(resumo.receitas)}</span>
      </div>
      <div className="linha-resumo">
        <span className="rot">Despesas</span>
        <span className="val">{formatarMoeda(resumo.despesas)}</span>
      </div>
      <div className="linha-resumo">
        <span className="rot">Orçamento total</span>
        <span className="val">{formatarMoeda(resumo.orcado)}</span>
      </div>
      <div className="recorte" />
      <div className="linha-resumo total">
        <span className="rot">Saldo do mês</span>
        <span className={`val ${resumo.saldo >= 0 ? 'pos' : 'neg'}`}>{formatarMoeda(resumo.saldo)}</span>
      </div>
      <div className="linha-resumo">
        <span className="rot">Gasto do orçamento</span>
        <span className="val">
          {resumo.orcado > 0 ? `${Math.round(resumo.percentualOrcado)}%` : '—'}
        </span>
      </div>
    </div>
  )
}

/* ── saldo + gráfico ─────────────────────────────────────────────────────── */

export function CartaoSaldo({
  resumo,
  historico,
}: {
  resumo: ResumoMes
  historico: { mes: string; saldo: number }[]
}) {
  const nota =
    resumo.orcado > 0
      ? `${Math.round(resumo.percentualOrcado)}% do orçamento de ${formatarMoeda(
          resumo.orcado,
        )} foi usado neste mês.`
      : 'Você ainda não definiu limites por categoria. Defina em Configurações para acompanhar cada envelope.'

  return (
    <div className="card saldo">
      <div className="rot">Saldo do mês</div>
      <div className="num">{formatarMoeda(resumo.saldo)}</div>
      <div className="nota">{nota}</div>
      <GraficoSaldo historico={historico} />
    </div>
  )
}

export function GraficoSaldo({ historico }: { historico: { mes: string; saldo: number }[] }) {
  const largura = 620
  const base = 100
  const topo = 20
  const margem = 4

  const valores = historico.map((item) => Number(item.saldo) || 0)
  const dominioMin = Math.min(0, ...valores)
  const dominioMax = Math.max(0, ...valores)
  const faixa = dominioMax - dominioMin || 1

  const escala = (valor: number) => base - ((valor - dominioMin) / faixa) * (base - topo)
  const zero = escala(0)

  const n = historico.length
  const larguraUtil = largura - margem * 2
  const larguraBarra = Math.min(58, (larguraUtil - (n - 1) * 16) / n)
  const espaco = n > 1 ? (larguraUtil - n * larguraBarra) / (n - 1) : 0

  return (
    <div className="grafico">
      <div className="grafico-titulo">Saldo · últimos 6 meses</div>
      <svg
        viewBox={`0 0 ${largura} 126`}
        role="img"
        aria-label={`Saldo dos últimos ${n} meses`}
      >
        {dominioMin < 0 ? (
          <line className="g-base" x1="0" y1={zero} x2={largura} y2={zero} />
        ) : (
          <line className="g-base" x1="0" y1={base} x2={largura} y2={base} />
        )}

        {historico.map((item, indice) => {
          const valor = valores[indice]
          const x = margem + indice * (larguraBarra + espaco)
          const y = valor >= 0 ? escala(valor) : zero
          const altura = Math.max(2, Math.abs(escala(valor) - zero))
          const atual = indice === historico.length - 1

          return (
            <g key={item.mes}>
              <rect
                className={atual ? 'g-bar atual' : 'g-bar'}
                x={x}
                y={y}
                width={larguraBarra}
                height={altura}
                rx="2"
              />
              <text className="g-v" x={x + larguraBarra / 2} y={y - 6}>
                {formatarNumeroCurto(valor)}
              </text>
              <text className="g-m" x={x + larguraBarra / 2} y="116">
                {rotuloMesCurto(item.mes)}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

function formatarNumeroCurto(valor: number): string {
  if (Math.abs(valor) >= 1000) {
    return `${(valor / 1000).toFixed(1).replace('.', ',')}k`
  }
  return String(Math.round(valor))
}

/* ── envelopes ────────────────────────────────────────────────────────────── */

export function Envelopes({ envelopes }: { envelopes: Envelope[] }) {
  if (envelopes.length === 0) {
    return (
      <div className="vazio">
        <b>Nenhuma categoria de despesa</b>
        Crie categorias em Configurações para começar a acompanhar seus envelopes.
      </div>
    )
  }

  const semLimite = envelopes.every((envelope) => envelope.orcado === 0)

  return (
    <>
      <div className="env-wrap">
        {envelopes.map((envelope) => {
          const estourou = envelope.percentual > 100
          const perto = envelope.percentual >= 85 && !estourou
          const semOrcamento = envelope.orcado === 0
          const altura = semOrcamento ? 0 : Math.min(100, envelope.percentual)

          return (
            <div key={envelope.categoria.id} className={`env ${estourou ? 'env-estourado' : ''}`}>
              <div className="env-top">
                <span className="ponto" style={{ backgroundColor: envelope.categoria.cor }} />
                {envelope.categoria.nome}
              </div>

              <div className="env-janela">
                <div
                  className="env-cheio"
                  style={{ height: `${altura}%`, backgroundColor: envelope.categoria.cor }}
                />
              </div>

              <div className="env-gasto">{formatarMoeda(envelope.gasto)}</div>
              <div className="env-lim">
                {semOrcamento
                  ? 'sem limite definido'
                  : `de ${formatarMoeda(envelope.orcado)} · ${Math.round(envelope.percentual)}%`}
              </div>

              {estourou ? (
                <div className="env-aviso">estourou em {formatarMoeda(Math.abs(envelope.restante))}</div>
              ) : null}
              {perto ? (
                <div className="env-aviso">faltam {formatarMoeda(envelope.restante)}</div>
              ) : null}
            </div>
          )
        })}
      </div>

      {semLimite ? (
        <p style={{ marginTop: 12, fontSize: 13.5 }}>
          <Link href="/painel/configuracoes" style={{ color: 'var(--petroleo)', fontWeight: 600 }}>
            Definir limites por categoria →
          </Link>
        </p>
      ) : null}
    </>
  )
}

/* ── lançamentos ─────────────────────────────────────────────────────────── */

export function ListaLancamentos({
  lancamentos,
  categorias,
  filtro,
}: {
  lancamentos: Lancamento[]
  categorias: Categoria[]
  filtro: string
}) {
  const filtrados = lancamentos.filter((lancamento) => {
    if (filtro === 'despesas') return lancamento.tipo === 'despesa'
    if (filtro === 'receitas') return lancamento.tipo === 'receita'
    return true
  })

  if (filtrados.length === 0) {
    return (
      <div className="vazio">
        <b>Nada lançado aqui ainda</b>
        <p>Registre o primeiro gasto do mês com o botão “Novo lançamento”.</p>
      </div>
    )
  }

  return (
    <div className="card cupom-lista">
      {filtrados.map((lancamento) => {
        const categoria = categorias.find((item) => item.id === lancamento.categoria_id)
        return (
          <LinhaLancamento
            key={lancamento.id}
            lancamento={lancamento}
            categorias={categorias}
            cor={categoria?.cor ?? '#5A6B67'}
            nomeCategoria={categoria?.nome ?? 'Sem categoria'}
          />
        )
      })}
    </div>
  )
}

/* ── metas ───────────────────────────────────────────────────────────────── */

export function PainelMetas({ metas }: { metas: Meta[] }) {
  if (metas.length === 0) {
    return (
      <div className="card painel">
        <h4>Metas de economia</h4>
        <p className="sub">nenhuma meta por aqui ainda</p>
        <Link className="btn btn-ghost btn-pequeno" href="/painel/metas">
          Criar meta
        </Link>
      </div>
    )
  }

  return (
    <div className="card painel">
      <h4>Metas de economia</h4>
      <p className="sub">quanto já foi guardado de cada objetivo</p>

      {metas.map((meta) => {
        const percentual = Math.min(100, (Number(meta.valor_guardado) / Number(meta.valor_alvo)) * 100)
        const falta = Math.max(0, Number(meta.valor_alvo) - Number(meta.valor_guardado))

        return (
          <div className="meta-item" key={meta.id}>
            <div className="meta-cab">
              <span className="meta-nome">{meta.nome}</span>
              <span className="meta-val">
                {formatarMoeda(meta.valor_guardado)} / {formatarMoeda(meta.valor_alvo)}
              </span>
            </div>
            <div className="trilha">
              <i className={percentual >= 80 ? 'ouro' : ''} style={{ width: `${percentual}%` }} />
            </div>
            <div className="meta-prazo">
              {Math.round(percentual)}% · faltam {formatarMoeda(falta)}
              {meta.prazo ? ` · até ${formatarDataCurta(meta.prazo).dia}/${formatarDataCurta(meta.prazo).mes}/${meta.prazo.slice(0, 4)}` : ''}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ── recorrentes ─────────────────────────────────────────────────────────── */

export function PainelRecorrentes({
  recorrentes,
  categorias,
}: {
  recorrentes: Recorrente[]
  categorias: Categoria[]
}) {
  const ativos = recorrentes.filter((recorrente) => recorrente.ativo)

  return (
    <div className="card painel">
      <h4>Despesas recorrentes</h4>
      <p className="sub">lançadas automaticamente todo mês</p>

      {ativos.length === 0 ? (
        <p style={{ margin: 0, fontSize: 13.5, color: 'var(--tinta-2)' }}>
          Nenhuma despesa fixa cadastrada.{' '}
          <Link href="/painel/recorrentes" style={{ color: 'var(--petroleo)', fontWeight: 600 }}>
            Criar
          </Link>
        </p>
      ) : (
        ativos.map((recorrente) => {
          const categoria = categorias.find((item) => item.id === recorrente.categoria_id)
          return (
            <div className="rec-item" key={recorrente.id}>
              <div className="rec-dia">{String(recorrente.dia).padStart(2, '0')}</div>
              <div className="info">
                <div className="desc">{recorrente.descricao}</div>
                <div className="cat">
                  <span className="ponto" style={{ backgroundColor: categoria?.cor ?? '#5A6B67' }} />
                  {categoria?.nome ?? 'Sem categoria'}
                </div>
              </div>
              <div className="leaders" />
              <div className="val">{formatarMoeda(recorrente.valor)}</div>
            </div>
          )
        })
      )}
    </div>
  )
}
