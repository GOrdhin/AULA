import Link from 'next/link'
import { redirect } from 'next/navigation'
import {
  usuarioAtual,
  planoAtual,
  membrosComDetalhes,
  carregarCategorias,
  carregarOrcamentos,
  periodoDoPlano,
  resolverMes,
} from '@/lib/dados'
import { createClient } from '@/lib/supabase/server'
import { DialogoCategoria, LinhaOrcamento } from '@/components/formularios'
import { ListaCategorias } from '@/components/lista-categorias'
import {
  BotaoSairDoPlano,
  CodigoConvite,
  FormularioNomePlano,
  FormularioPerfil,
} from '@/components/configuracoes'
import { mesesEntre, somarMeses } from '@/lib/dates'
import { SeletorMes } from '@/components/seletor-mes'

export default async function PaginaConfiguracoes({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string }>
}) {
  const user = await usuarioAtual()
  if (!user) redirect('/entrar')

  const plano = await planoAtual()
  if (!plano) return null

  const parametros = await searchParams
  const mes = resolverMes(parametros.mes)

  const supabase = await createClient()
  const [categorias, orcamentos, membros, consultaPerfil] = await Promise.all([
    carregarCategorias(plano.id),
    carregarOrcamentos(plano.id, mes),
    membrosComDetalhes(plano.id),
    supabase.from('perfis').select('nome').eq('id', user.id).maybeSingle(),
  ])

  const nomePerfil = consultaPerfil.data?.nome ?? ''
  const categoriasDespesa = categorias.filter(
    (categoria) => categoria.tipo === 'despesa' && !categoria.arquivada,
  )

  const periodo = await periodoDoPlano(plano)
  const meses = mesesEntre(
    periodo.inicio < mes ? periodo.inicio : mes,
    periodo.fim > mes ? periodo.fim : mes,
  )

  return (
    <>
      <div className="pagina-cab">
        <div>
          <h1>Configurações</h1>
          <p className="sub">Plano, pessoas, categorias e o limite de cada envelope.</p>
        </div>
      </div>

      <div className="grade-config">
        <section className="card">
          <h3>O plano</h3>
          <p className="sub">O nome e o código que a sua família usa para entrar.</p>

          <div className="bloco">
            <div className="rotulo-secao">Nome</div>
            <FormularioNomePlano planoId={plano.id} nome={plano.nome} />
          </div>

          <div className="bloco">
            <div className="rotulo-secao">Código de convite</div>
            <CodigoConvite codigo={plano.codigo_convite} />
            <span className="dica">
              Quem tem esse código entra no mesmo plano e vê os mesmos gastos.
            </span>
          </div>

          <div className="bloco">
            <BotaoSairDoPlano planoId={plano.id} nome={plano.nome} />
          </div>
        </section>

        <section className="card">
          <h3>Membros</h3>
          <p className="sub">Todo mundo com acesso a este plano.</p>

          <div className="lista-config">
            {membros.map((membro) => (
              <div className="item-config" key={membro.usuario_id}>
                <span className="ponto" style={{ backgroundColor: membro.cor }} />
                <div style={{ minWidth: 180 }}>
                  <div className="nome">
                    {membro.nome || membro.email.split('@')[0] || 'Sem nome'}
                  </div>
                  <div className="detalhe">{membro.email}</div>
                </div>
                <div className="empurra" />
                <span className="detalhe">
                  {membro.papel === 'dono' ? 'dono' : 'membro'}
                </span>
              </div>
            ))}
          </div>

          <p className="dica" style={{ marginTop: 14 }}>
            Para convidar alguém: mande o código de convite acima. A pessoa cria a conta e entra
            pelo código.
          </p>
        </section>

        <section className="card">
          <h3>Categorias</h3>
          <p className="sub">Os envelopes do orçamento.</p>

          <ListaCategorias planoId={plano.id} categorias={categorias} />

          <div className="linha-flex" style={{ marginTop: 14 }}>
            <DialogoCategoria planoId={plano.id} />
          </div>
        </section>

        <section className="card">
          <h3>Limites do mês</h3>
          <p className="sub">Quanto cada categoria pode gastar.</p>

          <div className="mes" style={{ marginBottom: 14 }}>
            <Link
              href={`/painel/configuracoes?mes=${somarMeses(mes, -1)}`}
              aria-label="Mês anterior"
            >
              ‹
            </Link>
            <SeletorMes mes={mes} meses={meses} caminho="/painel/configuracoes" />
            <Link
              href={`/painel/configuracoes?mes=${somarMeses(mes, 1)}`}
              aria-label="Próximo mês"
            >
              ›
            </Link>
          </div>

          {categoriasDespesa.length === 0 ? (
            <div className="vazio">
              <b>Nenhuma categoria de despesa</b>
              <p>Crie uma categoria antes de definir limites.</p>
            </div>
          ) : (
            <div className="lista-config">
              {categoriasDespesa.map((categoria) => (
                <LinhaOrcamento
                  key={categoria.id}
                  categoria={categoria}
                  mes={mes}
                  orcamento={orcamentos.find(
                    (orcamento) => orcamento.categoria_id === categoria.id,
                  )}
                />
              ))}
            </div>
          )}

          <p className="dica" style={{ marginTop: 14 }}>
            Os limites valem só para o mês escolhido. Para repetir o mesmo valor nos próximos
            meses, copie o número.
          </p>
        </section>

        <section className="card largo">
          <h3>Meu perfil</h3>
          <p className="sub">Como você aparece para o resto da família.</p>
          <FormularioPerfil nome={nomePerfil} />
        </section>
      </div>
    </>
  )
}
