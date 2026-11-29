-- ═══════════════════════════════════════════════════════════════════════════
--  Plano de Gastos — esquema inicial
--  Como usar: no painel do Supabase, abra o SQL Editor, cole este arquivo
--  inteiro e execute. É seguro rodar de novo (tudo é "if not exists").
-- ═══════════════════════════════════════════════════════════════════════════

create extension if not exists "pgcrypto";

-- ── tipos ──────────────────────────────────────────────────────────────────
do $$ begin
  create type public.tipo_lancamento as enum ('despesa', 'receita');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.papel_membro as enum ('dono', 'membro');
exception when duplicate_object then null; end $$;

-- ── tabelas ────────────────────────────────────────────────────────────────
create table if not exists public.perfis (
  id        uuid primary key references auth.users (id) on delete cascade,
  nome      text not null default '',
  cor       text not null default '#0F6E63',
  criado_em timestamptz not null default now()
);

create table if not exists public.planos (
  id             uuid primary key default gen_random_uuid(),
  nome           text not null,
  codigo_convite text not null unique,
  criado_por     uuid references auth.users (id) on delete set null,
  criado_em      timestamptz not null default now()
);

create table if not exists public.membros (
  plano_id   uuid not null references public.planos (id) on delete cascade,
  usuario_id uuid not null references auth.users (id) on delete cascade,
  papel      public.papel_membro not null default 'membro',
  entrou_em  timestamptz not null default now(),
  primary key (plano_id, usuario_id)
);

create table if not exists public.categorias (
  id        uuid primary key default gen_random_uuid(),
  plano_id  uuid not null references public.planos (id) on delete cascade,
  nome      text not null,
  tipo      public.tipo_lancamento not null default 'despesa',
  cor       text not null default '#2E5C8A',
  ordem     integer not null default 0,
  arquivada boolean not null default false,
  criado_em timestamptz not null default now(),
  unique (plano_id, nome)
);

create table if not exists public.recorrentes (
  id           uuid primary key default gen_random_uuid(),
  plano_id     uuid not null references public.planos (id) on delete cascade,
  categoria_id uuid references public.categorias (id) on delete set null,
  descricao    text not null,
  valor        numeric (12, 2) not null check (valor > 0),
  tipo         public.tipo_lancamento not null default 'despesa',
  dia          integer not null default 1 check (dia between 1 and 31),
  mes_inicio   date not null,
  mes_fim      date,
  ativo        boolean not null default true,
  criado_em    timestamptz not null default now()
);

create table if not exists public.lancamentos (
  id             uuid primary key default gen_random_uuid(),
  plano_id       uuid not null references public.planos (id) on delete cascade,
  categoria_id   uuid references public.categorias (id) on delete set null,
  usuario_id     uuid references auth.users (id) on delete set null,
  descricao      text not null,
  valor          numeric (12, 2) not null check (valor > 0),
  tipo           public.tipo_lancamento not null default 'despesa',
  data           date not null,
  recorrente_id  uuid references public.recorrentes (id) on delete set null,
  mes_gerado     date,
  observacao     text,
  criado_em      timestamptz not null default now()
);

create table if not exists public.orcamentos (
  id          uuid primary key default gen_random_uuid(),
  plano_id    uuid not null references public.planos (id) on delete cascade,
  categoria_id uuid not null references public.categorias (id) on delete cascade,
  mes         date not null,
  valor       numeric (12, 2) not null default 0 check (valor >= 0),
  unique (categoria_id, mes)
);

create table if not exists public.metas (
  id            uuid primary key default gen_random_uuid(),
  plano_id      uuid not null references public.planos (id) on delete cascade,
  nome          text not null,
  valor_alvo    numeric (12, 2) not null check (valor_alvo > 0),
  valor_guardado numeric (12, 2) not null default 0 check (valor_guardado >= 0),
  prazo         date,
  cor           text not null default '#0F6E63',
  concluida     boolean not null default false,
  criado_em     timestamptz not null default now()
);

-- Um lançamento recorrente por mês: é o que torna a geração idempotente.
create unique index if not exists lancamentos_recorrente_mes_uniq
  on public.lancamentos (recorrente_id, mes_gerado)
  where recorrente_id is not null;

create index if not exists lancamentos_plano_data_idx
  on public.lancamentos (plano_id, data desc);
create index if not exists lancamentos_plano_mes_idx
  on public.lancamentos (plano_id, mes_gerado);
create index if not exists orcamentos_plano_mes_idx
  on public.orcamentos (plano_id, mes);
create index if not exists categorias_plano_idx
  on public.categorias (plano_id, ordem);

-- ── funções de apoio ───────────────────────────────────────────────────────
-- SECURITY DEFINER + search_path fixo: são usadas dentro das políticas de RLS,
-- então precisam enxergar as tabelas sem se auto-bloquearem.

create or replace function public.e_membro(p_plano uuid)
returns boolean
language sql stable security definer set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.membros m
    where m.plano_id = p_plano and m.usuario_id = auth.uid()
  );
$$;

create or replace function public.e_dono(p_plano uuid)
returns boolean
language sql stable security definer set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.membros m
    where m.plano_id = p_plano and m.usuario_id = auth.uid() and m.papel = 'dono'
  );
$$;

create or replace function public.meus_planos()
returns setof uuid
language sql stable security definer set search_path = public, pg_temp
as $$
  select m.plano_id from public.membros m where m.usuario_id = auth.uid();
$$;

-- Código de convite curto, sem letras que confundem (I, O, 0, 1).
create or replace function public.gerar_codigo_convite()
returns text
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_codigo text;
begin
  loop
    v_codigo := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
    exit when not exists (
      select 1 from public.planos p where p.codigo_convite = v_codigo
    );
  end loop;
  return v_codigo;
end;
$$;

-- ── ações do plano ─────────────────────────────────────────────────────────

create or replace function public.criar_plano(p_nome text)
returns uuid
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_plano uuid;
begin
  if auth.uid() is null then
    raise exception 'Você precisa estar logado.';
  end if;
  if length(trim(coalesce(p_nome, ''))) < 2 then
    raise exception 'Dê um nome ao plano (mínimo 2 letras).';
  end if;

  insert into public.planos (nome, codigo_convite, criado_por)
  values (trim(p_nome), public.gerar_codigo_convite(), auth.uid())
  returning id into v_plano;

  insert into public.membros (plano_id, usuario_id, papel)
  values (v_plano, auth.uid(), 'dono');

  -- Categorias iniciais: as de despesa que todo mundo tem, mais duas de receita.
  insert into public.categorias (plano_id, nome, tipo, cor, ordem) values
    (v_plano, 'Moradia',      'despesa', '#2E5C8A', 1),
    (v_plano, 'Mercado',      'despesa', '#4C7A42', 2),
    (v_plano, 'Transporte',   'despesa', '#8C6D1F', 3),
    (v_plano, 'Contas',       'despesa', '#22757F', 4),
    (v_plano, 'Saúde',        'despesa', '#A33B3B', 5),
    (v_plano, 'Lazer',        'despesa', '#B25C33', 6),
    (v_plano, 'Educação',     'despesa', '#6B4E8C', 7),
    (v_plano, 'Assinaturas',  'despesa', '#A64A78', 8),
    (v_plano, 'Outros',       'despesa', '#5A6B67', 9),
    (v_plano, 'Salário',      'receita', '#0F6E63', 20),
    (v_plano, 'Receitas extras', 'receita', '#1E7F86', 21);

  return v_plano;
end;
$$;

create or replace function public.entrar_plano(p_codigo text)
returns uuid
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_plano uuid;
begin
  if auth.uid() is null then
    raise exception 'Você precisa estar logado.';
  end if;

  select p.id into v_plano
  from public.planos p
  where upper(p.codigo_convite) = upper(trim(coalesce(p_codigo, '')));

  if v_plano is null then
    raise exception 'Código de convite não encontrado. Confira as letras.';
  end if;

  insert into public.membros (plano_id, usuario_id, papel)
  values (v_plano, auth.uid(), 'membro')
  on conflict (plano_id, usuario_id) do nothing;

  return v_plano;
end;
$$;

create or replace function public.sair_do_plano(p_plano uuid)
returns boolean
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_restantes integer;
begin
  if not public.e_membro(p_plano) then
    raise exception 'Você não faz parte deste plano.';
  end if;

  delete from public.membros where plano_id = p_plano and usuario_id = auth.uid();

  select count(*) into v_restantes from public.membros where plano_id = p_plano;
  if v_restantes = 0 then
    delete from public.planos where id = p_plano;
  end if;
  return true;
end;
$$;

-- Lista os membros do plano com nome e e-mail.
-- auth.users só pode ser lido por função security definer, então a lista
-- passa por aqui em vez de uma consulta direta do cliente.
create or replace function public.membros_do_plano(p_plano uuid)
returns table (
  usuario_id uuid,
  nome       text,
  email      text,
  cor        text,
  papel      public.papel_membro,
  entrou_em  timestamptz
)
language sql stable security definer set search_path = public, pg_temp
as $$
  select
    m.usuario_id,
    coalesce(pf.nome, '') as nome,
    coalesce(u.email, '') as email,
    coalesce(pf.cor, '#0F6E63') as cor,
    m.papel,
    m.entrou_em
  from public.membros m
  left join public.perfis pf on pf.id = m.usuario_id
  left join auth.users u on u.id = m.usuario_id
  where m.plano_id = p_plano
    and public.e_membro(p_plano)
  order by m.entrou_em asc;
$$;

-- ── recorrentes ────────────────────────────────────────────────────────────
-- Materializa as despesas fixas de cada mês. Pode ser chamada várias vezes:
-- o índice único (recorrente_id, mes_gerado) impede duplicar.
create or replace function public.gerar_recorrentes(p_plano uuid, p_mes date)
returns integer
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  r       record;
  v_mes   date;
  v_data  date;
  v_dia   integer;
  v_total integer := 0;
begin
  if not public.e_membro(p_plano) then
    raise exception 'Você não tem acesso a este plano.';
  end if;

  for r in
    select * from public.recorrentes rc
    where rc.plano_id = p_plano
      and rc.ativo
      and rc.mes_inicio <= p_mes
      and (rc.mes_fim is null or rc.mes_fim >= p_mes)
  loop
    for v_mes in
      select generate_series(
        date_trunc('month', r.mes_inicio)::date,
        date_trunc('month', p_mes)::date,
        interval '1 month'
      )::date
    loop
      -- dia 31 vira 28/29/30 quando o mês é menor; nunca cai no mês seguinte
      v_dia  := least(r.dia, 28);
      v_data := least(
        (v_mes + (v_dia - 1) * interval '1 day')::date,
        (v_mes + interval '1 month - 1 day')::date
      );

      insert into public.lancamentos (
        plano_id, categoria_id, descricao, valor, tipo, data, recorrente_id, mes_gerado
      )
      values (
        p_plano, r.categoria_id, r.descricao, r.valor, r.tipo, v_data, r.id, v_mes
      )
      on conflict (recorrente_id, mes_gerado) where recorrente_id is not null do nothing;

      if found then
        v_total := v_total + 1;
      end if;
    end loop;
  end loop;

  return v_total;
end;
$$;

-- ── perfil automático ──────────────────────────────────────────────────────
create or replace function public.criar_perfil()
returns trigger
language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  insert into public.perfis (id, nome)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'nome', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.criar_perfil();

-- ═══════════════════════════════════════════════════════════════════════════
--  RLS — cada linha pertence a um plano; só membros enxergam o plano.
-- ═══════════════════════════════════════════════════════════════════════════

alter table public.perfis      enable row level security;
alter table public.planos      enable row level security;
alter table public.membros     enable row level security;
alter table public.categorias  enable row level security;
alter table public.recorrentes enable row level security;
alter table public.lancamentos enable row level security;
alter table public.orcamentos  enable row level security;
alter table public.metas       enable row level security;

-- perfis ---------------------------------------------------------------------
drop policy if exists "ler perfis do proprio plano" on public.perfis;
create policy "ler perfis do proprio plano" on public.perfis
  for select to authenticated
  using (
    id = auth.uid()
    or exists (
      select 1
      from public.membros m1
      join public.membros m2 on m2.plano_id = m1.plano_id
      where m1.usuario_id = auth.uid() and m2.usuario_id = perfis.id
    )
  );

drop policy if exists "atualizar o proprio perfil" on public.perfis;
create policy "atualizar o proprio perfil" on public.perfis
  for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "inserir o proprio perfil" on public.perfis;
create policy "inserir o proprio perfil" on public.perfis
  for insert to authenticated
  with check (id = auth.uid());

-- planos ---------------------------------------------------------------------
drop policy if exists "ler planos do usuario" on public.planos;
create policy "ler planos do usuario" on public.planos
  for select to authenticated
  using (public.e_membro(id));

drop policy if exists "atualizar planos do usuario" on public.planos;
create policy "atualizar planos do usuario" on public.planos
  for update to authenticated
  using (public.e_dono(id)) with check (public.e_dono(id));

drop policy if exists "remover planos do usuario" on public.planos;
create policy "remover planos do usuario" on public.planos
  for delete to authenticated
  using (public.e_dono(id));

-- membros --------------------------------------------------------------------
drop policy if exists "ler membros do plano" on public.membros;
create policy "ler membros do plano" on public.membros
  for select to authenticated
  using (public.e_membro(plano_id));

drop policy if exists "remover a si mesmo do plano" on public.membros;
create policy "remover a si mesmo do plano" on public.membros
  for delete to authenticated
  using (usuario_id = auth.uid());

-- categorias, orçamentos, lançamentos, recorrentes e metas -------------------
-- Membros do plano administram tudo; o dono ainda é o único que pode
-- renomear o plano, gerenciar membros e apagar o plano.

drop policy if exists "gerenciar categorias" on public.categorias;
create policy "gerenciar categorias" on public.categorias
  for all to authenticated
  using (public.e_membro(plano_id)) with check (public.e_membro(plano_id));

drop policy if exists "gerenciar orcamentos" on public.orcamentos;
create policy "gerenciar orcamentos" on public.orcamentos
  for all to authenticated
  using (public.e_membro(plano_id)) with check (public.e_membro(plano_id));

drop policy if exists "gerenciar lancamentos" on public.lancamentos;
create policy "gerenciar lancamentos" on public.lancamentos
  for all to authenticated
  using (public.e_membro(plano_id)) with check (public.e_membro(plano_id));

drop policy if exists "gerenciar recorrentes" on public.recorrentes;
create policy "gerenciar recorrentes" on public.recorrentes
  for all to authenticated
  using (public.e_membro(plano_id)) with check (public.e_membro(plano_id));

drop policy if exists "gerenciar metas" on public.metas;
create policy "gerenciar metas" on public.metas
  for all to authenticated
  using (public.e_membro(plano_id)) with check (public.e_membro(plano_id));

-- ── permissões ─────────────────────────────────────────────────────────────
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage on type public.tipo_lancamento to authenticated;
grant usage on type public.papel_membro to authenticated;

grant execute on function public.e_membro(uuid) to authenticated;
grant execute on function public.e_dono(uuid) to authenticated;
grant execute on function public.meus_planos() to authenticated;
grant execute on function public.gerar_codigo_convite() to authenticated;
grant execute on function public.criar_plano(text) to authenticated;
grant execute on function public.entrar_plano(text) to authenticated;
grant execute on function public.sair_do_plano(uuid) to authenticated;
grant execute on function public.membros_do_plano(uuid) to authenticated;
grant execute on function public.gerar_recorrentes(uuid, date) to authenticated;
