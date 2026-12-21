-- NovaCRM: tabelas de clientes e negócios, com RLS por dono (owner_id).

-- ---------------------------------------------------------------- clientes
create table public.clientes (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome       text not null check (length(btrim(nome)) > 0),
  empresa    text,
  email      text,
  telefone   text,
  cidade     text,
  uf         char(2) check (uf is null or uf ~ '^[A-Z]{2}$'),
  status     text not null default 'ativo' check (status in ('ativo', 'prospecto', 'inativo')),
  criado_em  timestamptz not null default now()
);

create index clientes_owner_id_idx on public.clientes (owner_id);

-- ---------------------------------------------------------------- negocios
create table public.negocios (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cliente_id          uuid not null references public.clientes (id) on delete cascade,
  titulo              text not null check (length(btrim(titulo)) > 0),
  valor               numeric(12, 2) not null default 0 check (valor >= 0),
  etapa               text not null default 'lead'
                      check (etapa in ('lead', 'contato', 'proposta', 'negociacao', 'ganho', 'perdido')),
  previsao_fechamento date,
  fechado_em          timestamptz,
  criado_em           timestamptz not null default now(),
  atualizado_em       timestamptz not null default now()
);

create index negocios_owner_id_idx on public.negocios (owner_id);
create index negocios_cliente_id_idx on public.negocios (cliente_id);

-- atualizado_em é renovado em todo UPDATE
create function public.tocar_atualizado_em()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

create trigger negocios_atualizado_em
before update on public.negocios
for each row execute function public.tocar_atualizado_em();

-- ---------------------------------------------------------------- permissões
-- Só o usuário logado acessa as tabelas pela API; o anônimo não acessa nada.
revoke all on public.clientes, public.negocios from anon;
grant select, insert, update, delete on public.clientes, public.negocios to authenticated;

-- ---------------------------------------------------------------- RLS
alter table public.clientes enable row level security;
alter table public.negocios enable row level security;

create policy "clientes: dono lê" on public.clientes
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "clientes: dono cria" on public.clientes
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "clientes: dono altera" on public.clientes
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "clientes: dono exclui" on public.clientes
  for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy "negocios: dono lê" on public.negocios
  for select to authenticated
  using (owner_id = (select auth.uid()));

-- O cliente do negócio também precisa ser do mesmo dono (a FK ignora o RLS).
create policy "negocios: dono cria" on public.negocios
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.clientes c
      where c.id = cliente_id and c.owner_id = (select auth.uid())
    )
  );

create policy "negocios: dono altera" on public.negocios
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.clientes c
      where c.id = cliente_id and c.owner_id = (select auth.uid())
    )
  );

create policy "negocios: dono exclui" on public.negocios
  for delete to authenticated
  using (owner_id = (select auth.uid()));
