# Plano de Gastos

Um site para planejar os gastos do mês **com a sua família**. Cada pessoa entra com a própria
conta, cai no mesmo plano de orçamento e o histórico fica salvo na nuvem — acessível de qualquer
celular, tablet ou computador, de qualquer lugar.

O visual segue a ideia de uma **caderneta de cupons**: papel frio, tinta verde-escura, bordas de
1px no lugar de sombras, listas com linha pontilhada e cada categoria do orçamento desenhada como
um **envelope que esvazia** conforme o gasto.

---

## O que o app faz

| Recurso | Onde fica |
| --- | --- |
| Lançamentos do mês (despesas e receitas) | Painel |
| Categorias com cor e **envelope** que mostra quanto ainda resta | Painel |
| Limite por categoria, mês a mês | Configurações → Limites do mês |
| Gráfico de saldo dos últimos 6 meses | Painel |
| Navegação por **qualquer mês e ano**, desde o primeiro uso | Painel e Configurações |
| Despesas fixas que se repetem sozinhas todo mês | Recorrentes |
| Metas de economia com quanto já foi guardado | Metas |
| Várias pessoas no mesmo plano, com código de convite | Configurações → Membros |
| Nome, cor e categorias do plano | Configurações |

---

## Navegar pelos meses e anos

O mês **não some quando termina**. Em cima do painel, entre as setas `‹` e `›`, há um seletor que
abre **todos os meses do plano**, agrupados por ano:

- o histórico começa no **primeiro mês em que o plano foi usado** — se o primeiro lançamento foi em
  março de 2025, março de 2025 aparece na lista;
- a lista vai até **seis meses à frente** do último lançamento, para já poder orçar o futuro;
- as setas continuam pulando um mês por vez, para a contabilidade rápida;
- o mês selecionado fica na URL (`/painel?mes=2025-03`), então dá para mandar o link do mês
  direto para quem está na mesma casa.

O mesmo seletor aparece em **Configurações → Limites do mês**, porque cada categoria tem um
limite diferente em cada mês — o limite de janeiro não é o de março.

---

## Requisitos

- **Node.js 18.17 ou mais novo** — [nodejs.org](https://nodejs.org) (a versão LTS serve).
- Uma conta no **[Supabase](https://supabase.com)** (grátis) — é onde o banco fica.
- Opcional: uma conta na **[Vercel](https://vercel.com)** para publicar na internet.

Não precisa de servidor próprio nem de banco instalado: o Supabase cuida do banco, dos backups e
do login por e-mail.

---

## Passo 1 — Criar o projeto no Supabase

1. Entre em [supabase.com](https://supabase.com) e crie uma conta.
2. **New project**. Dê um nome (ex.: `plano-de-gastos`), escolha uma senha do banco e uma região
   perto de você (São Paulo).
3. Aguarde dois ou três minutos enquanto o banco é provisionado.

## Passo 2 — Criar as tabelas

1. No painel do Supabase, abra **SQL Editor** (ícone de terminal no menu lateral).
2. **New query**, cole **todo** o conteúdo do arquivo `supabase/migrations/0001_schema.sql` e
   clique em **Run**.

Esse script cria as 8 tabelas, as políticas de segurança (RLS), as funções e já deixa 11 categorias
prontas (moradia, mercado, transporte, contas, saúde, lazer, educação, assinaturas, outros,
salário e receitas extras) quando você criar o primeiro plano.

> O script pode ser executado quantas vezes quiser: tudo é `if not exists`. Se você já tinha rodado
> uma versão antiga dele, rode de novo para pegar a função `membros_do_plano`.

## Passo 3 — Pegar as chaves e criar o `.env.local`

1. No painel do Supabase: **Project Settings → API** (ou **Settings → Data API**).
2. Copie dois valores:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Na pasta do projeto, copie o arquivo de exemplo e renomeie:

   ```bash
   # Windows (PowerShell)
   copy .env.local.example .env.local

   # macOS / Linux
   cp .env.local.example .env.local
   ```

4. Abra o `.env.local` e cole os dois valores:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9....
   ```

> **Nunca coloque a `service_role key` neste projeto.** Ela é a senha mestra do banco: com ela
> qualquer pessoa ignoraria todas as regras de acesso. A `anon key` é a chave pública e pode (e
> deve) ir no front-end. O `.env.local` já está no `.gitignore`.

## Passo 4 — Rodar na sua máquina

```bash
npm install
npm run dev
```

Abra **http://localhost:3000**. O site sobe, pede cadastro e pronto.

Outros comandos úteis:

```bash
npm run build      # gera a versão de produção
npm run start      # roda a versão de produção
npm run typecheck  # checa os tipos sem gerar nada
```

## Passo 5 — Criar a conta e o plano

1. Clique em **Criar conta**, preencha nome, e-mail e senha.
2. Na primeira vez, o app mostra **“Vamos começar”**. Dê um nome ao plano (ex.: *Gastos da casa*) e
   clique em **Criar plano**. Você vira o dono.
3. Vá em **Configurações** e copie o **código de convite** (8 caracteres).
4. Para a sua família: a pessoa cria a conta no mesmo endereço do site e, na tela “Vamos começar”,
   clica em **Entrar em um plano existente** e digita o código. Ela passa a ver e lançar no mesmo
   plano.

## Passo 6 — Colocar no ar (Vercel)

1. Suba o projeto para o GitHub (pasta de um repositório novo, `git init`, `git add .`, `git commit`,
   `git push`).
2. Em [vercel.com](https://vercel.com), **Add New → Project** e importe o repositório.
3. A Vercel detecta o Next.js sozinha. Em **Environment Variables**, cadastre as duas mesmas
   variáveis do `.env.local` (`NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`) para os
   três ambientes (*Production*, *Preview*, *Development*).
4. **Deploy**. Em menos de um minuto o site fica no ar com um endereço `https://seu-projeto.vercel.app`.

Depois de publicar, volte ao Supabase e ajuste **Authentication → URL Configuration**:

- **Site URL**: o endereço do site publicado.
- **Redirect URLs**: acrescente `https://seu-projeto.vercel.app/**` e
  `http://localhost:3000/**`.

Sem isso, o e-mail de confirmação e o link de “voltar ao site” apontam para o lugar errado.

### Confirmação de e-mail (opcional)

Por padrão o Supabase exige confirmar o e-mail antes do primeiro login. Para pular esse passo:
**Authentication → Providers → Email → desmarque “Confirm email”**. É o mais prático para uso
familiar. Se preferir manter a confirmação, tudo continua funcionando — só é preciso clicar no
link enviado por e-mail.

---

## Como a segurança funciona

- Toda tabela tem **RLS** (Row Level Security) ligado: uma pessoa só enxerga e mexe nas linhas
  dos planos em que ela é membro. Isso vale no banco, não no navegador — dá para mexer nas
  políticas pelo SQL Editor sem quebrar o app.
- As funções que escrevem dados (`criar_plano`, `entrar_plano`, `sair_do_plano`, `gerar_recorrentes`,
  `membros_do_plano`) são `SECURITY DEFINER` com `search_path` fixo: elas rodam com permissão
  elevada mas só dentro do escopo do plano de quem chamou.
- Toda escrita passa por **Server Actions** do Next.js. O navegador nunca conversa direto com o
  banco por fora do cliente oficial do Supabase.
- A sessão fica em cookie `httpOnly`, gerenciado pelo `src/middleware.ts`, que também bloqueia
  `/painel/*` para quem não está logado.

---

## Estrutura do projeto

```
supabase/migrations/0001_schema.sql   tabelas, RLS, funções e RPCs
src/
  actions/          Server Actions (escrita no banco)
    plano.ts          criar / entrar / sair / renomear plano, perfil
    lancamentos.ts    salvar e excluir lançamentos
    recorrentes.ts    despesas fixas: criar, pausar, excluir
    metas.ts          metas de economia
    categorias.ts     categorias e limites por mês
  app/
    entrar/           tela de login
    criar-conta/      tela de cadastro
    painel/           o app logado
      page.tsx           painel do mês
      recorrentes/       despesas fixas
      metas/             metas de economia
      configuracoes/     plano, membros, categorias, limites, perfil
    globals.css      folha de estilo única (tokens + componentes)
  components/       componentes de interface
  lib/
    dados.ts         consultas ao Supabase (Server Components)
    money.ts         dinheiro em pt-BR ("1.234,56")
    dates.ts         meses e datas
    erros.ts         traduz mensagens do Postgres para português
    supabase/        cliente de servidor, de navegador e middleware
preview/painel.html  protótipo estático — abre no navegador sem instalar nada
```

## Modelo de dados

| Tabela | Para que serve |
| --- | --- |
| `planos` | o plano de gastos (nome, código de convite) |
| `membros` | quem participa do plano e com qual papel (dono / membro) |
| `perfis` | nome e cor de cada pessoa |
| `categorias` | moradia, mercado… com cor e tipo (despesa / receita) |
| `orcamentos` | o limite de uma categoria em um mês |
| `lancamentos` | os gastos e receitas de fato |
| `recorrentes` | a regra das despesas fixas (dia do mês, valor, início e fim) |
| `metas` | objetivos de economia (alvo, quanto já foi guardado, prazo) |

Duas decisões que valem explicar:

- **Despesa fixa não duplica.** Cada `(recorrente, mês)` é único no banco, então a geração do mês
  pode rodar quantas vezes quiser — abrir a tela três vezes não cria três lançamentos.
- **Dia 31 vira dia 28** nos meses curtos, e nunca vira dia 1 do mês seguinte. Um aluguel em dia 31
  cai no dia 28 de fevereiro, sem escape para março.

---

## Problemas comuns

**“Invalid API key” ou “Fetch error”**
A `NEXT_PUBLIC_SUPABASE_URL` ou a `NEXT_PUBLIC_SUPABASE_ANON_KEY` estão erradas no `.env.local`.
Depois de editar o arquivo, reinicie o `npm run dev`.

**“relation does not exist”**
O SQL do Passo 2 não foi executado (ou foi executado em outro projeto). Abra o SQL Editor e rode o
`0001_schema.sql` de novo.

**A conta foi criada mas não entra**
O Supabase está exigindo confirmação de e-mail. Veja “Confirmação de e-mail” acima, ou confira a
caixa de entrada (e o spam).

**“code already exists” ao criar o plano**
Já existe um plano com esse código de convite. Tente outro nome — o código é gerado automaticamente.

**A pessoa entrou no plano mas não vê nada**
Confirme que ela digitou o código certo (Configurações → Membros mostra quem entrou) e que ela
está com o plano certo aberto no seletor do topo.

---

## Uma ressalva honesta sobre a verificação

O ambiente onde este projeto foi escrito **não tinha acesso à rede do npm** (o registro estava
bloqueado), então **não foi possível rodar `npm install` nem `next build` aqui**. O que foi feito:

- checagem de tipos completa com `tsc` em modo `strict`, usando declarações equivalentes para
  `next`, `react` e `@supabase/*` — **0 erros**;
- revisão estrutural de todos os arquivos (rotas, ações, consultas e nomes de coluna conferidos
  contra o SQL);
- o protótipo visual (`preview/painel.html`) foi renderizado e conferido no navegador.

Ou seja: o código está revisado e tipado, mas **o primeiro `npm install && npm run dev` é a prova
definitiva**. Se aparecer qualquer erro de build ou de runtime, é só dizer a mensagem de erro que
eu corrijo.
