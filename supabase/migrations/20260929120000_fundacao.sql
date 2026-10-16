-- Fundação (ADR-002 › Ordem de trabalho, fase 1): espaço de trabalho, empresas, pessoas, perfis e convites.
--
--   espacos ── plano (limites do PRD § 9 · § 10 · § 29; PD-053)
--     └ empresas ── membros (pessoa + perfil Administrador ou Membro, por empresa · PD-041 · PD-053)
--                  └ convites (e-mail + perfil; pendente, aceito ou cancelado)
--   pessoas = contas do Supabase Auth · eventos = registro do que é crítico (PRD § 32)
--
-- Isolamento (PRD § 8 "usuários não acessam workspaces sem autorização"): toda tabela tem RLS. Quem lê uma
-- empresa é membro dela; convites e eventos, só o Administrador. Escrita de membros e convites passa pelas
-- funções abaixo (checam perfil e limite do plano e gravam o evento); nenhuma escrita direta nessas tabelas.
--
-- Erros das funções: a mensagem é um código ("limite_pessoas", "ja_convidado"…) que a API traduz para a tela.
-- errcode 42501 = sem permissão (PostgREST responde 403); P0001 = regra de negócio (400).

-- Funções auxiliares ficam em `interno`, fora do schema que a API do Supabase expõe (public).
create schema interno;

-- ─── Tabelas ──────────────────────────────────────────────────────────────────────────────────────────────────

create table public.planos (
  id text primary key,
  nome text not null,
  empresas integer not null check (empresas > 0),
  pessoas integer not null check (pessoas > 0),
  creditos_mes integer not null check (creditos_mes >= 0)
);

-- Só o Performance, o plano do protótipo (PD-053). Os outros entram com a cobrança (PD-074).
insert into public.planos (id, nome, empresas, pessoas, creditos_mes)
values ('performance', 'Performance', 3, 5, 300);

create table public.pessoas (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null default '',
  email text not null,
  termos_aceitos_em timestamptz,
  termos_versao text,
  criado_em timestamptz not null default now()
);

create table public.espacos (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(btrim(nome)) between 1 and 80),
  plano_id text not null default 'performance' references public.planos (id),
  -- Quem criou o espaço e o gerencia (PD-078 · interno.gere_espaco).
  criado_por uuid references public.pessoas (id) on delete set null,
  criado_em timestamptz not null default now()
);

create index espacos_criado_por on public.espacos (criado_por);

create table public.empresas (
  id uuid primary key default gen_random_uuid(),
  espaco_id uuid not null references public.espacos (id) on delete cascade,
  nome text not null check (length(btrim(nome)) between 1 and 80),
  segmento text check (segmento is null or length(segmento) <= 120),
  site text check (site is null or length(site) <= 200),
  descricao text check (descricao is null or length(descricao) <= 2000),
  -- Como a empresa chama o resultado (PD-048): venda = conversões e CPA · lead = leads e CPL.
  vocabulario text not null default 'venda' check (vocabulario in ('venda', 'lead')),
  arquivada_em timestamptz,
  criado_em timestamptz not null default now()
);

create index empresas_espaco on public.empresas (espaco_id);

create type public.perfil as enum ('administrador', 'membro');

create table public.membros (
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  perfil public.perfil not null default 'membro',
  criado_em timestamptz not null default now(),
  primary key (empresa_id, pessoa_id)
);

create index membros_pessoa on public.membros (pessoa_id);

create table public.convites (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  email text not null check (email = lower(btrim(email)) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  perfil public.perfil not null default 'membro',
  -- Só o hash: o token vai no link do e-mail e não fica no banco.
  token_hash text not null unique,
  convidado_por uuid references public.pessoas (id) on delete set null,
  enviado_em timestamptz not null default now(),
  expira_em timestamptz not null default now() + interval '7 days',
  aceito_em timestamptz,
  aceito_por uuid references public.pessoas (id) on delete set null,
  cancelado_em timestamptz
);

-- Um convite pendente por e-mail em cada empresa; convidar de novo = reenviar.
create unique index convites_pendente_unico on public.convites (empresa_id, email)
  where aceito_em is null and cancelado_em is null;

create table public.eventos (
  id bigint generated always as identity primary key,
  espaco_id uuid not null references public.espacos (id) on delete cascade,
  empresa_id uuid references public.empresas (id) on delete cascade,
  -- Quem fez.
  pessoa_id uuid references public.pessoas (id) on delete set null,
  tipo text not null,
  dados jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now()
);

create index eventos_empresa on public.eventos (empresa_id, criado_em desc);
create index eventos_espaco on public.eventos (espaco_id, criado_em desc);

-- ─── Conta nova → pessoa ──────────────────────────────────────────────────────────────────────────────────────
-- O cadastro manda nome e aceite dos termos nos metadados do signUp (options.data): { nome, termos_versao }.
-- O aceite vale a hora do cadastro, gravada aqui, não uma data vinda do navegador.

create function interno.nova_pessoa() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.pessoas (id, nome, email, termos_aceitos_em, termos_versao)
  values (
    new.id,
    coalesce(left(btrim(new.raw_user_meta_data ->> 'nome'), 120), ''),
    lower(new.email),
    case when new.raw_user_meta_data ? 'termos_versao' then now() end,
    left(new.raw_user_meta_data ->> 'termos_versao', 40)
  );
  return new;
end;
$$;

create function interno.email_da_pessoa() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.pessoas set email = lower(new.email) where id = new.id;
  return new;
end;
$$;

create trigger pessoa_nova after insert on auth.users
  for each row execute function interno.nova_pessoa();

create trigger pessoa_email after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function interno.email_da_pessoa();

-- ─── Quem pode o quê (usado nas políticas e nas funções) ──────────────────────────────────────────────────────
-- security definer: lê membros sem passar pela RLS de membros (sem recursão). Schema `interno` não é exposto
-- pela API; o papel `authenticated` só precisa de USAGE e EXECUTE para as políticas rodarem.

grant usage on schema interno to authenticated;

create function interno.e_membro(p_empresa uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.membros m
    where m.empresa_id = p_empresa and m.pessoa_id = (select auth.uid())
  );
$$;

create function interno.e_admin(p_empresa uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.membros m
    where m.empresa_id = p_empresa and m.pessoa_id = (select auth.uid()) and m.perfil = 'administrador'
  );
$$;

create function interno.espacos_da_pessoa() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select distinct e.espaco_id
  from public.membros m join public.empresas e on e.id = m.empresa_id
  where m.pessoa_id = (select auth.uid());
$$;

create function interno.compartilha_empresa(p_pessoa uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.membros a join public.membros b on b.empresa_id = a.empresa_id
    where a.pessoa_id = (select auth.uid()) and b.pessoa_id = p_pessoa
  );
$$;

-- Quem gerencia o espaço (cria empresa; depois, plano e compra de créditos): quem o criou (PD-078).
-- A regra mora só aqui.
create function interno.gere_espaco(p_espaco uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.espacos s where s.id = p_espaco and s.criado_por = (select auth.uid())
  );
$$;

-- Pessoas que ocupam vaga no plano: e-mails únicos entre os membros e os convites pendentes (não vencidos) das
-- empresas não arquivadas do espaço (PD-053: "4 de 5", Arthur conta uma vez, convite pendente ocupa vaga).
create function interno.pessoas_no_plano(p_espaco uuid, p_ignorar_convite uuid default null) returns setof text
language sql stable security definer set search_path = ''
as $$
  select p.email
  from public.membros m
  join public.empresas e on e.id = m.empresa_id
  join public.pessoas p on p.id = m.pessoa_id
  where e.espaco_id = p_espaco and e.arquivada_em is null
  union
  select c.email
  from public.convites c
  join public.empresas e on e.id = c.empresa_id
  where e.espaco_id = p_espaco and e.arquivada_em is null
    and c.aceito_em is null and c.cancelado_em is null and c.expira_em > now()
    and c.id is distinct from p_ignorar_convite;
$$;

create function interno.cabe_pessoa(p_espaco uuid, p_email text, p_ignorar_convite uuid default null) returns boolean
language sql stable security definer set search_path = ''
as $$
  select
    p_email in (select interno.pessoas_no_plano(p_espaco, p_ignorar_convite))
    or (select count(*) from interno.pessoas_no_plano(p_espaco, p_ignorar_convite))
       < (select pl.pessoas from public.espacos s join public.planos pl on pl.id = s.plano_id where s.id = p_espaco);
$$;

create function interno.novo_token() returns text
language sql volatile set search_path = ''
as $$
  select replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
$$;

create function interno.hash(p_token text) returns text
language sql immutable set search_path = ''
as $$
  select encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
$$;

create function interno.registrar(p_espaco uuid, p_empresa uuid, p_tipo text, p_dados jsonb default '{}'::jsonb)
returns void
language sql volatile security definer set search_path = ''
as $$
  insert into public.eventos (espaco_id, empresa_id, pessoa_id, tipo, dados)
  values (p_espaco, p_empresa, (select auth.uid()), p_tipo, coalesce(p_dados, '{}'::jsonb));
$$;

revoke all on all functions in schema interno from public;
grant execute on function
  interno.e_membro(uuid), interno.e_admin(uuid), interno.espacos_da_pessoa(),
  interno.compartilha_empresa(uuid), interno.gere_espaco(uuid)
to authenticated;

-- ─── RLS ──────────────────────────────────────────────────────────────────────────────────────────────────────

alter table public.planos enable row level security;
alter table public.pessoas enable row level security;
alter table public.espacos enable row level security;
alter table public.empresas enable row level security;
alter table public.membros enable row level security;
alter table public.convites enable row level security;
alter table public.eventos enable row level security;

-- O Supabase dá ALL nas tabelas novas para anon e authenticated; aqui cada papel recebe só o que usa.
revoke all on public.planos, public.pessoas, public.espacos, public.empresas, public.membros, public.convites,
  public.eventos from anon, authenticated;

grant select on public.planos to authenticated;
create policy planos_leitura on public.planos for select to authenticated using (true);

grant select on public.pessoas to authenticated;
grant update (nome) on public.pessoas to authenticated;
create policy pessoas_leitura on public.pessoas for select to authenticated
  using (id = (select auth.uid()) or interno.compartilha_empresa(id));
create policy pessoas_edicao on public.pessoas for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

grant select on public.espacos to authenticated;
grant update (nome) on public.espacos to authenticated;
create policy espacos_leitura on public.espacos for select to authenticated
  using (id in (select interno.espacos_da_pessoa()));
create policy espacos_edicao on public.espacos for update to authenticated
  using (interno.gere_espaco(id)) with check (interno.gere_espaco(id));

grant select on public.empresas to authenticated;
grant update (nome, segmento, site, descricao, vocabulario) on public.empresas to authenticated;
create policy empresas_leitura on public.empresas for select to authenticated
  using (interno.e_membro(id));
create policy empresas_edicao on public.empresas for update to authenticated
  using (interno.e_admin(id)) with check (interno.e_admin(id));

grant select on public.membros to authenticated;
create policy membros_leitura on public.membros for select to authenticated
  using (interno.e_membro(empresa_id));

-- Sem token_hash: nem o Administrador lê o hash.
grant select (id, empresa_id, email, perfil, convidado_por, enviado_em, expira_em, aceito_em, aceito_por,
  cancelado_em) on public.convites to authenticated;
create policy convites_leitura on public.convites for select to authenticated
  using (interno.e_admin(empresa_id));

grant select on public.eventos to authenticated;
create policy eventos_leitura on public.eventos for select to authenticated
  using ((empresa_id is not null and interno.e_admin(empresa_id)) or (empresa_id is null and interno.gere_espaco(espaco_id)));

-- ─── Funções chamadas pela API (RPC) ──────────────────────────────────────────────────────────────────────────

-- Primeiro acesso de quem se cadastrou sem convite: cria o espaço e a primeira empresa, com a pessoa como
-- Administrador. Uma pessoa cria um espaço (a cobrança ainda não existe: cada espaço vem com a franquia do plano).
create function public.criar_espaco(p_nome_empresa text, p_segmento text default null, p_vocabulario text default 'venda')
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_pessoa uuid := (select auth.uid());
  v_espaco uuid;
  v_empresa uuid;
begin
  if v_pessoa is null then
    raise exception 'sem_sessao' using errcode = '42501';
  end if;
  if exists (select 1 from public.espacos where criado_por = v_pessoa) then
    raise exception 'ja_tem_espaco';
  end if;
  if length(btrim(coalesce(p_nome_empresa, ''))) = 0 then
    raise exception 'nome_obrigatorio';
  end if;

  insert into public.espacos (nome, criado_por) values (btrim(p_nome_empresa), v_pessoa) returning id into v_espaco;
  insert into public.empresas (espaco_id, nome, segmento, vocabulario)
    values (v_espaco, btrim(p_nome_empresa), nullif(btrim(p_segmento), ''), p_vocabulario)
    returning id into v_empresa;
  insert into public.membros (empresa_id, pessoa_id, perfil) values (v_empresa, v_pessoa, 'administrador');

  perform interno.registrar(v_espaco, null, 'espaco.criado');
  perform interno.registrar(v_espaco, v_empresa, 'empresa.criada', jsonb_build_object('nome', btrim(p_nome_empresa)));
  return v_empresa;
end;
$$;

-- Empresa nova no espaço, dentro do limite do plano (PRD § 9: acima dele, contratar o adicional).
create function public.criar_empresa(p_espaco uuid, p_nome text, p_segmento text default null, p_vocabulario text default 'venda')
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_pessoa uuid := (select auth.uid());
  v_limite integer;
  v_empresa uuid;
begin
  if not interno.gere_espaco(p_espaco) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_nome, ''))) = 0 then
    raise exception 'nome_obrigatorio';
  end if;

  -- Trava o espaço: duas criações ao mesmo tempo não passam juntas do limite.
  select pl.empresas into v_limite
  from public.espacos s join public.planos pl on pl.id = s.plano_id
  where s.id = p_espaco
  for update of s;

  if (select count(*) from public.empresas where espaco_id = p_espaco and arquivada_em is null) >= v_limite then
    raise exception 'limite_empresas';
  end if;

  insert into public.empresas (espaco_id, nome, segmento, vocabulario)
    values (p_espaco, btrim(p_nome), nullif(btrim(p_segmento), ''), p_vocabulario)
    returning id into v_empresa;
  insert into public.membros (empresa_id, pessoa_id, perfil) values (v_empresa, v_pessoa, 'administrador');

  perform interno.registrar(p_espaco, v_empresa, 'empresa.criada', jsonb_build_object('nome', btrim(p_nome)));
  return v_empresa;
end;
$$;

-- Convida por e-mail com perfil. Devolve o token, que a API põe no link do e-mail (não fica no banco).
-- Quem já está em outra empresa do espaço não ocupa vaga nova (PD-053).
create function public.convidar(p_empresa uuid, p_email text, p_perfil public.perfil default 'membro')
returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_email text := lower(btrim(p_email));
  v_espaco uuid;
  v_token text := interno.novo_token();
  v_convite uuid;
begin
  if not interno.e_admin(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'email_invalido';
  end if;

  select espaco_id into v_espaco from public.empresas where id = p_empresa;
  -- Trava o espaço: dois convites ao mesmo tempo não passam juntos do limite.
  perform 1 from public.espacos where id = v_espaco for update;

  if exists (
    select 1 from public.membros m join public.pessoas p on p.id = m.pessoa_id
    where m.empresa_id = p_empresa and p.email = v_email
  ) then
    raise exception 'ja_e_membro';
  end if;
  if exists (
    select 1 from public.convites c
    where c.empresa_id = p_empresa and c.email = v_email and c.aceito_em is null and c.cancelado_em is null
  ) then
    raise exception 'ja_convidado';
  end if;
  if not interno.cabe_pessoa(v_espaco, v_email) then
    raise exception 'limite_pessoas';
  end if;

  insert into public.convites (empresa_id, email, perfil, token_hash, convidado_por)
    values (p_empresa, v_email, p_perfil, interno.hash(v_token), (select auth.uid()))
    returning id into v_convite;

  perform interno.registrar(v_espaco, p_empresa, 'convite.enviado',
    jsonb_build_object('convite', v_convite, 'email', v_email, 'perfil', p_perfil));
  return v_token;
end;
$$;

-- Reenviar gera outro token (o link antigo para de valer) e renova o prazo, no máximo uma vez por minuto. Convite
-- vencido não ocupava vaga, então volta a conferir o limite.
create function public.reenviar_convite(p_convite uuid)
returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_convite public.convites;
  v_espaco uuid;
  v_token text := interno.novo_token();
begin
  select * into v_convite from public.convites where id = p_convite for update;
  if v_convite.id is null or not interno.e_admin(v_convite.empresa_id) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if v_convite.aceito_em is not null or v_convite.cancelado_em is not null then
    raise exception 'convite_encerrado';
  end if;
  -- Um reenvio por minuto: o botão não vira disparo de e-mail em série para a mesma pessoa.
  if v_convite.enviado_em > now() - interval '1 minute' then
    raise exception 'reenvio_recente';
  end if;

  select espaco_id into v_espaco from public.empresas where id = v_convite.empresa_id;
  perform 1 from public.espacos where id = v_espaco for update;
  if v_convite.expira_em <= now() and not interno.cabe_pessoa(v_espaco, v_convite.email, v_convite.id) then
    raise exception 'limite_pessoas';
  end if;

  update public.convites
    set token_hash = interno.hash(v_token), enviado_em = now(), expira_em = now() + interval '7 days'
    where id = p_convite;

  perform interno.registrar(v_espaco, v_convite.empresa_id, 'convite.reenviado',
    jsonb_build_object('convite', p_convite, 'email', v_convite.email));
  return v_token;
end;
$$;

create function public.cancelar_convite(p_convite uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_convite public.convites;
begin
  select * into v_convite from public.convites where id = p_convite for update;
  if v_convite.id is null or not interno.e_admin(v_convite.empresa_id) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if v_convite.aceito_em is not null or v_convite.cancelado_em is not null then
    raise exception 'convite_encerrado';
  end if;

  update public.convites set cancelado_em = now() where id = p_convite;
  perform interno.registrar(
    (select espaco_id from public.empresas where id = v_convite.empresa_id), v_convite.empresa_id,
    'convite.cancelado', jsonb_build_object('convite', p_convite, 'email', v_convite.email));
end;
$$;

-- O que a tela de aceitar convite mostra antes do login: empresa, quem convidou, perfil e o estado do link.
-- Quem tem o link (o token) pode ver; é o que o e-mail já dizia.
create function public.ver_convite(p_token text)
returns table (empresa text, convidado_por text, perfil public.perfil, email text, estado text)
language sql stable security definer set search_path = ''
as $$
  select
    e.nome,
    nullif(p.nome, ''),
    c.perfil,
    c.email,
    case
      when c.aceito_em is not null then 'aceito'
      when c.cancelado_em is not null or e.arquivada_em is not null then 'cancelado'
      when c.expira_em <= now() then 'vencido'
      else 'pendente'
    end
  from public.convites c
  join public.empresas e on e.id = c.empresa_id
  left join public.pessoas p on p.id = c.convidado_por
  where c.token_hash = interno.hash(p_token);
$$;

-- Aceitar: o convite é do e-mail, então a conta logada precisa ser desse e-mail, já confirmado.
create function public.aceitar_convite(p_token text)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_pessoa uuid := (select auth.uid());
  v_convite public.convites;
  v_espaco uuid;
begin
  if v_pessoa is null then
    raise exception 'sem_sessao' using errcode = '42501';
  end if;

  select * into v_convite from public.convites where token_hash = interno.hash(p_token) for update;
  if v_convite.id is null then
    raise exception 'convite_invalido';
  end if;
  if v_convite.aceito_em is not null then
    -- Aceito por esta pessoa (segundo clique no link): segue para a empresa.
    if v_convite.aceito_por = v_pessoa then
      return v_convite.empresa_id;
    end if;
    raise exception 'convite_encerrado';
  end if;
  if v_convite.cancelado_em is not null then
    raise exception 'convite_encerrado';
  end if;
  if v_convite.expira_em <= now() then
    raise exception 'convite_vencido';
  end if;
  if not exists (
    select 1 from auth.users u
    where u.id = v_pessoa and lower(u.email) = v_convite.email and u.email_confirmed_at is not null
  ) then
    raise exception 'outro_email' using errcode = '42501';
  end if;

  select espaco_id into v_espaco from public.empresas where id = v_convite.empresa_id and arquivada_em is null;
  if v_espaco is null then
    raise exception 'convite_encerrado';
  end if;

  insert into public.membros (empresa_id, pessoa_id, perfil)
    values (v_convite.empresa_id, v_pessoa, v_convite.perfil)
    on conflict (empresa_id, pessoa_id) do nothing;
  update public.convites set aceito_em = now(), aceito_por = v_pessoa where id = v_convite.id;

  perform interno.registrar(v_espaco, v_convite.empresa_id, 'convite.aceito',
    jsonb_build_object('convite', v_convite.id, 'email', v_convite.email, 'perfil', v_convite.perfil));
  return v_convite.empresa_id;
end;
$$;

-- Trocar perfil e remover: só o Administrador, nunca na própria linha (sempre sobra quem administra).
create function public.trocar_perfil(p_empresa uuid, p_pessoa uuid, p_perfil public.perfil)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not interno.e_admin(p_empresa) or p_pessoa = (select auth.uid()) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  update public.membros set perfil = p_perfil where empresa_id = p_empresa and pessoa_id = p_pessoa;
  if not found then
    raise exception 'nao_e_membro';
  end if;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa,
    'membro.perfil', jsonb_build_object('pessoa', p_pessoa, 'perfil', p_perfil));
end;
$$;

create function public.remover_membro(p_empresa uuid, p_pessoa uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not interno.e_admin(p_empresa) or p_pessoa = (select auth.uid()) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  delete from public.membros where empresa_id = p_empresa and pessoa_id = p_pessoa;
  if not found then
    raise exception 'nao_e_membro';
  end if;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa,
    'membro.removido', jsonb_build_object('pessoa', p_pessoa));
end;
$$;

-- Quem está logado, os espaços e as empresas com o perfil em cada uma. Roda com a RLS de quem chama.
create function public.eu()
returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select jsonb_build_object(
    'pessoa', (
      select jsonb_build_object('id', p.id, 'nome', p.nome, 'email', p.email)
      from public.pessoas p where p.id = (select auth.uid())
    ),
    'espacos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id,
        'nome', s.nome,
        'gerencia', interno.gere_espaco(s.id),
        'plano', jsonb_build_object(
          'id', pl.id, 'nome', pl.nome, 'empresas', pl.empresas, 'pessoas', pl.pessoas, 'creditosMes', pl.creditos_mes),
        'empresas', (
          select coalesce(jsonb_agg(jsonb_build_object(
            'id', e.id, 'nome', e.nome, 'segmento', e.segmento, 'vocabulario', e.vocabulario, 'perfil', m.perfil)
            order by e.criado_em), '[]'::jsonb)
          from public.empresas e
          join public.membros m on m.empresa_id = e.id and m.pessoa_id = (select auth.uid())
          where e.espaco_id = s.id and e.arquivada_em is null
        )
      ) order by s.criado_em)
      from public.espacos s join public.planos pl on pl.id = s.plano_id
    ), '[]'::jsonb)
  );
$$;

-- O Supabase dá EXECUTE a anon nas funções novas de public; cada uma aqui diz quem chama.
revoke all on function
  public.criar_espaco(text, text, text), public.criar_empresa(uuid, text, text, text),
  public.convidar(uuid, text, public.perfil), public.reenviar_convite(uuid), public.cancelar_convite(uuid),
  public.ver_convite(text), public.aceitar_convite(text), public.trocar_perfil(uuid, uuid, public.perfil),
  public.remover_membro(uuid, uuid), public.eu()
from public, anon, authenticated;

grant execute on function
  public.criar_espaco(text, text, text), public.criar_empresa(uuid, text, text, text),
  public.convidar(uuid, text, public.perfil), public.reenviar_convite(uuid), public.cancelar_convite(uuid),
  public.ver_convite(text), public.aceitar_convite(text), public.trocar_perfil(uuid, uuid, public.perfil),
  public.remover_membro(uuid, uuid), public.eu()
to authenticated;

grant execute on function public.ver_convite(text) to anon;
