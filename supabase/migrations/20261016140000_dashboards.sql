-- Dashboards reais (PD-091 · PD-070 · contratos 16, 16.1, 16.2 e 16.3).
--
--   dashboards           os personalizados da empresa, criados por prompt com a IA: título, o que mostra, o pedido que
--                        os criou e as peças (spec validado na API); quem é da empresa lê; escrita só pelas funções
--   links_de_dashboard   compartilhar por link (PD-091 · PD-096): o banco guarda só o hash do token (a API gera o token,
--                        mostra uma vez e grava o hash); o período é móvel ("últimos 30 dias" anda com o calendário);
--                        revogar vale para todos
--   dashboard_publico*   o que o link mostra a quem não tem login (anon): o dashboard vivo, a empresa, o período, quem
--                        compartilhou e a mídia somada só da empresa do link e só na janela do período (e na de comparação)
--
-- Os predefinidos (PD-070) moram no código (server/dashboards/predefinidos.ts): aqui, só o id deles no link.
-- Erros: códigos que a API traduz (sem_permissao · nao_encontrado · dados_invalidos · limite_dashboards · limite_links ·
-- link_encerrado).

-- ─── Tabelas ──────────────────────────────────────────────────────────────────────────────────────────────────

create table public.dashboards (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  titulo text not null check (length(btrim(titulo)) between 1 and 80),
  -- O que mostra, numa frase (a linha de Personalizados).
  descricao text check (descricao is null or length(descricao) <= 300),
  -- O pedido em texto que criou o dashboard (contrato 16: "o pedido que o criou").
  pedido text check (pedido is null or length(pedido) <= 2000),
  -- {versao, pecas: [...]}: as peças da biblioteca, validadas na API (server/dashboards/pecas.ts).
  spec jsonb not null,
  criado_por uuid references public.pessoas (id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index dashboards_empresa on public.dashboards (empresa_id, atualizado_em desc);

create table public.links_de_dashboard (
  -- sha256 do token do link: o token só existe no endereço que a pessoa copiou.
  token_hash bytea primary key check (octet_length(token_hash) = 32),
  -- Para listar e revogar sem o token.
  id uuid not null unique default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  dashboard_id uuid references public.dashboards (id) on delete cascade,
  predefinido text check (predefinido is null or predefinido ~ '^[a-z][a-z0-9-]{1,39}$'),
  -- Período móvel, contado em Brasília como o Período ▾ das telas (src/lib/conta/periodo.ts).
  periodo text not null check (periodo in ('7d', '30d', 'mes', 'mes_anterior')),
  criado_por uuid references public.pessoas (id) on delete set null,
  criado_em timestamptz not null default now(),
  revogado_em timestamptz,
  check ((dashboard_id is null) <> (predefinido is null))
);
create index links_de_dashboard_ativos on public.links_de_dashboard (empresa_id, dashboard_id, predefinido) where revogado_em is null;

alter table public.dashboards enable row level security;
alter table public.links_de_dashboard enable row level security;
revoke all on public.dashboards, public.links_de_dashboard from public, anon, authenticated;

grant select on public.dashboards to authenticated;
create policy dashboards_leitura on public.dashboards for select to authenticated using (interno.e_membro(empresa_id));
-- Links: nenhuma leitura direta (nem do hash); só pelas funções abaixo.

-- ─── Auxiliares ───────────────────────────────────────────────────────────────────────────────────────────────

/** O spec tem a forma que a API grava: objeto com 1 a 8 peças, até 20 KB. */
create function interno.spec_valido(p_spec jsonb) returns boolean
language sql immutable set search_path = ''
as $$
  select coalesce(
    jsonb_typeof(p_spec) = 'object'
    and case when jsonb_typeof(p_spec -> 'pecas') = 'array' then jsonb_array_length(p_spec -> 'pecas') between 1 and 8 else false end
    and octet_length(p_spec::text) <= 20000,
    false);
$$;

alter table public.dashboards add constraint dashboards_spec_valido check (interno.spec_valido(spec));

/**
 * A janela do período móvel do link, em Brasília: "7d" e "30d" terminam ontem; "mes" vai do dia 1 até hoje (parcial);
 * "mes_anterior" é o mês passado inteiro. A de comparação é a anterior do mesmo tamanho (PD-033).
 */
create function interno.janela_do_link(p_periodo text, p_hoje date default (now() at time zone 'America/Sao_Paulo')::date)
returns table (de date, ate date, anterior_de date, anterior_ate date)
language sql stable set search_path = ''
as $$
  with j as (
    select case p_periodo
             when '7d' then p_hoje - 7
             when '30d' then p_hoje - 30
             when 'mes' then date_trunc('month', p_hoje)::date
             when 'mes_anterior' then (date_trunc('month', p_hoje) - interval '1 month')::date
           end as de,
           case p_periodo
             when 'mes' then p_hoje
             when 'mes_anterior' then (date_trunc('month', p_hoje) - interval '1 day')::date
             else p_hoje - 1
           end as ate
  )
  select j.de, j.ate, j.de - (j.ate - j.de + 1), j.de - 1 from j where j.de is not null;
$$;

/** O link do token, se ainda vale: sem ele, `nao_encontrado`; revogado (ou empresa arquivada), `link_encerrado`. */
create function interno.link_valido(p_token_hash bytea) returns public.links_de_dashboard
language plpgsql stable security definer set search_path = ''
as $$
declare
  v public.links_de_dashboard;
begin
  select * into v from public.links_de_dashboard l where l.token_hash = p_token_hash;
  if not found then
    raise exception 'nao_encontrado';
  end if;
  if v.revogado_em is not null or exists (select 1 from public.empresas e where e.id = v.empresa_id and e.arquivada_em is not null) then
    raise exception 'link_encerrado';
  end if;
  return v;
end;
$$;

/** A Meta Ads da empresa como as telas leem o estado da fonte (sem token). */
create function interno.meta_da_empresa(p_empresa uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('estado', c.estado, 'contaNome', c.conta_nome, 'moeda', c.moeda, 'sincronizadaAte', c.sincronizada_ate,
                            'atualizadaEm', c.ultima_sincronizacao_em)
  from public.conexoes c where c.empresa_id = p_empresa and c.fonte = 'meta_ads';
$$;

-- ─── Funções da tela (sessão da pessoa) ───────────────────────────────────────────────────────────────────────

/**
 * A central dos dashboards: a empresa (nome e vocabulário), o estado da Meta Ads e os personalizados (sem as peças, com
 * quantas são e quantos links ativos têm). Com `p_dashboard`, só aquele, com as peças. Os links ativos dos predefinidos
 * vêm contados por id.
 */
create function public.dashboards_da_empresa(p_empresa uuid, p_dashboard uuid default null)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_dashboard is not null and not exists (select 1 from public.dashboards d where d.id = p_dashboard and d.empresa_id = p_empresa) then
    raise exception 'nao_encontrado';
  end if;
  return jsonb_build_object(
    'empresa', (select jsonb_build_object('nome', e.nome, 'vocabulario', e.vocabulario) from public.empresas e where e.id = p_empresa),
    'meta', interno.meta_da_empresa(p_empresa),
    'dashboards', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', d.id, 'titulo', d.titulo, 'descricao', d.descricao, 'pedido', d.pedido,
               'pecas', jsonb_array_length(d.spec -> 'pecas'), 'criadoEm', d.criado_em, 'atualizadoEm', d.atualizado_em,
               'autor', p.nome,
               'links', (select count(*) from public.links_de_dashboard l where l.dashboard_id = d.id and l.revogado_em is null))
             || case when p_dashboard is not null then jsonb_build_object('spec', d.spec) else '{}'::jsonb end
             order by d.atualizado_em desc)
      from public.dashboards d left join public.pessoas p on p.id = d.criado_por
      where d.empresa_id = p_empresa and (p_dashboard is null or d.id = p_dashboard)), '[]'::jsonb),
    'linksDosPredefinidos', coalesce((
      select jsonb_object_agg(x.predefinido, x.n)
      from (select l.predefinido, count(*) as n from public.links_de_dashboard l
            where l.empresa_id = p_empresa and l.predefinido is not null and l.revogado_em is null
            group by l.predefinido) x), '{}'::jsonb)
  );
end;
$$;

/**
 * Salva o dashboard que a IA montou (Salvar dashboard · contrato 16.2): sem `p_dashboard`, um novo; com ele, a nova versão
 * de um personalizado ("Pedir mudança"), que mantém o pedido que o criou. Quem é da empresa salva.
 */
create function public.salvar_dashboard(p_empresa uuid, p_titulo text, p_descricao text, p_pedido text, p_spec jsonb, p_dashboard uuid default null)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_id uuid;
  v_espaco uuid;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if coalesce(length(btrim(p_titulo)), 0) not between 1 and 80 or coalesce(length(p_descricao), 0) > 300
     or coalesce(length(p_pedido), 0) > 2000 or not interno.spec_valido(p_spec) then
    raise exception 'dados_invalidos';
  end if;
  select espaco_id into v_espaco from public.empresas where id = p_empresa;
  if p_dashboard is null then
    if (select count(*) from public.dashboards where empresa_id = p_empresa) >= 100 then
      raise exception 'limite_dashboards';
    end if;
    insert into public.dashboards (empresa_id, titulo, descricao, pedido, spec, criado_por)
      values (p_empresa, btrim(p_titulo), nullif(btrim(p_descricao), ''), nullif(btrim(p_pedido), ''), p_spec, (select auth.uid()))
      returning id into v_id;
    perform interno.registrar(v_espaco, p_empresa, 'dashboard.criado', jsonb_build_object('dashboard', v_id, 'titulo', btrim(p_titulo)));
  else
    update public.dashboards
      set titulo = btrim(p_titulo), descricao = nullif(btrim(p_descricao), ''), spec = p_spec, atualizado_em = now()
      where id = p_dashboard and empresa_id = p_empresa
      returning id into v_id;
    if v_id is null then
      raise exception 'nao_encontrado';
    end if;
    perform interno.registrar(v_espaco, p_empresa, 'dashboard.alterado', jsonb_build_object('dashboard', v_id, 'titulo', btrim(p_titulo)));
  end if;
  return v_id;
end;
$$;

create function public.renomear_dashboard(p_dashboard uuid, p_titulo text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_empresa uuid;
begin
  select empresa_id into v_empresa from public.dashboards where id = p_dashboard;
  if v_empresa is null then
    raise exception 'nao_encontrado';
  end if;
  if not interno.e_membro(v_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if coalesce(length(btrim(p_titulo)), 0) not between 1 and 80 then
    raise exception 'dados_invalidos';
  end if;
  update public.dashboards set titulo = btrim(p_titulo), atualizado_em = now() where id = p_dashboard;
  perform interno.registrar((select espaco_id from public.empresas where id = v_empresa), v_empresa, 'dashboard.renomeado',
                            jsonb_build_object('dashboard', p_dashboard, 'titulo', btrim(p_titulo)));
end;
$$;

/** Exclui o personalizado; os links dele param de abrir junto (on delete cascade). */
create function public.excluir_dashboard(p_dashboard uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_empresa uuid;
  v_titulo text;
begin
  select empresa_id, titulo into v_empresa, v_titulo from public.dashboards where id = p_dashboard;
  if v_empresa is null then
    raise exception 'nao_encontrado';
  end if;
  if not interno.e_membro(v_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  delete from public.dashboards where id = p_dashboard;
  perform interno.registrar((select espaco_id from public.empresas where id = v_empresa), v_empresa, 'dashboard.excluido',
                            jsonb_build_object('dashboard', p_dashboard, 'titulo', v_titulo));
end;
$$;

/**
 * Compartilhar (contrato 16.3): grava o hash do token que a API gerou, para um personalizado (`p_dashboard`) ou um
 * predefinido (`p_predefinido`, o id do catálogo), com o período móvel. Não devolve nada: o token só existe na resposta
 * da API. Quem é da empresa compartilha (PD-096).
 */
create function public.criar_link(p_empresa uuid, p_dashboard uuid, p_predefinido text, p_periodo text, p_token_hash bytea)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if (p_dashboard is null) = (p_predefinido is null) or p_periodo is null or p_periodo not in ('7d', '30d', 'mes', 'mes_anterior')
     or coalesce(octet_length(p_token_hash), 0) <> 32 or (p_predefinido is not null and p_predefinido !~ '^[a-z][a-z0-9-]{1,39}$') then
    raise exception 'dados_invalidos';
  end if;
  if p_dashboard is not null and not exists (select 1 from public.dashboards d where d.id = p_dashboard and d.empresa_id = p_empresa) then
    raise exception 'nao_encontrado';
  end if;
  if (select count(*) from public.links_de_dashboard l where l.empresa_id = p_empresa and l.revogado_em is null) >= 200 then
    raise exception 'limite_links';
  end if;
  insert into public.links_de_dashboard (token_hash, empresa_id, dashboard_id, predefinido, periodo, criado_por)
    values (p_token_hash, p_empresa, p_dashboard, p_predefinido, p_periodo, (select auth.uid()));
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'dashboard.link_criado',
                            jsonb_build_object('dashboard', p_dashboard, 'predefinido', p_predefinido, 'periodo', p_periodo));
end;
$$;

/**
 * Parar de compartilhar: revoga um link (`p_link`) ou todos os ativos do dashboard. Vale para todos na hora. Devolve
 * quantos revogou; um link pedido que não está ativo é `nao_encontrado`.
 */
create function public.revogar_link(p_empresa uuid, p_dashboard uuid, p_predefinido text, p_link uuid default null)
returns integer
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_n integer;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  update public.links_de_dashboard l set revogado_em = now()
    where l.empresa_id = p_empresa and l.revogado_em is null and (p_link is null or l.id = p_link)
      and l.dashboard_id is not distinct from p_dashboard and l.predefinido is not distinct from p_predefinido;
  get diagnostics v_n = row_count;
  if p_link is not null and v_n = 0 then
    raise exception 'nao_encontrado';
  end if;
  if v_n > 0 then
    perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'dashboard.link_revogado',
                              jsonb_build_object('dashboard', p_dashboard, 'predefinido', p_predefinido, 'links', v_n));
  end if;
  return v_n;
end;
$$;

/** Os links ativos de um dashboard: período, quem criou e quando (nunca o token). */
create function public.links_do_dashboard(p_empresa uuid, p_dashboard uuid, p_predefinido text)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', l.id, 'periodo', l.periodo, 'por', p.nome, 'em', l.criado_em) order by l.criado_em desc)
    from public.links_de_dashboard l left join public.pessoas p on p.id = l.criado_por
    where l.empresa_id = p_empresa and l.revogado_em is null
      and l.dashboard_id is not distinct from p_dashboard and l.predefinido is not distinct from p_predefinido), '[]'::jsonb);
end;
$$;

-- ─── Para quem tem o link (sem login) ─────────────────────────────────────────────────────────────────────────

/**
 * O dashboard do link: a empresa, o personalizado (com as peças) ou o id do predefinido, o período móvel resolvido hoje
 * com a janela de comparação, quem compartilhou e quando, e o estado da Meta Ads (o "dados até").
 */
create function public.dashboard_publico(p_token_hash bytea)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v public.links_de_dashboard;
  j record;
begin
  v := interno.link_valido(p_token_hash);
  select * into j from interno.janela_do_link(v.periodo);
  return jsonb_build_object(
    'empresa', (select jsonb_build_object('nome', e.nome, 'vocabulario', e.vocabulario) from public.empresas e where e.id = v.empresa_id),
    'predefinido', v.predefinido,
    'dashboard', (select jsonb_build_object('id', d.id, 'titulo', d.titulo, 'descricao', d.descricao, 'spec', d.spec)
                  from public.dashboards d where d.id = v.dashboard_id),
    'periodo', jsonb_build_object('id', v.periodo, 'de', j.de, 'ate', j.ate),
    'comparacao', jsonb_build_object('de', j.anterior_de, 'ate', j.anterior_ate),
    'compartilhadoPor', (select p.nome from public.pessoas p where p.id = v.criado_por),
    'em', v.criado_em,
    'meta', interno.meta_da_empresa(v.empresa_id)
  );
end;
$$;

/**
 * A mídia que as peças do link leem: a mesma soma das telas (`interno.midia_agrupada`), por dia, campanha, conjunto ou
 * anúncio, só da empresa do link e só dentro da janela do período e da de comparação. `id` é o dia no nível "dia".
 */
create function public.dashboard_publico_midia(p_token_hash bytea, p_nivel text, p_de date, p_ate date, p_campanha text default null)
returns table (
  id text, nome text, status text, investimento numeric, impressoes bigint, cliques bigint, cliques_no_link bigint, resultado numeric, valor numeric
)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v public.links_de_dashboard;
  j record;
begin
  v := interno.link_valido(p_token_hash);
  select * into j from interno.janela_do_link(v.periodo);
  if p_nivel is null or p_nivel not in ('dia', 'campanha', 'conjunto', 'anuncio') or p_de is null or p_ate is null
     or p_de > p_ate or p_de < j.anterior_de or p_ate > j.ate then
    raise exception 'dados_invalidos';
  end if;
  return query
    select x ->> 'id', x ->> 'nome', x ->> 'status', (x ->> 'investimento')::numeric, (x ->> 'impressoes')::bigint,
           (x ->> 'cliques')::bigint, (x ->> 'cliquesNoLink')::bigint, (x ->> 'resultado')::numeric, (x ->> 'valor')::numeric
    from jsonb_array_elements(interno.midia_agrupada(v.empresa_id, p_de, p_ate, p_nivel, null, p_campanha, 5000)) x;
end;
$$;

-- ─── Quem chama o quê ─────────────────────────────────────────────────────────────────────────────────────────

revoke all on function
  interno.spec_valido(jsonb), interno.janela_do_link(text, date), interno.link_valido(bytea), interno.meta_da_empresa(uuid)
from public, anon, authenticated;

revoke all on function
  public.dashboards_da_empresa(uuid, uuid), public.salvar_dashboard(uuid, text, text, text, jsonb, uuid),
  public.renomear_dashboard(uuid, text), public.excluir_dashboard(uuid),
  public.criar_link(uuid, uuid, text, text, bytea), public.revogar_link(uuid, uuid, text, uuid),
  public.links_do_dashboard(uuid, uuid, text),
  public.dashboard_publico(bytea), public.dashboard_publico_midia(bytea, text, date, date, text)
from public, anon, authenticated;

grant execute on function
  public.dashboards_da_empresa(uuid, uuid), public.salvar_dashboard(uuid, text, text, text, jsonb, uuid),
  public.renomear_dashboard(uuid, text), public.excluir_dashboard(uuid),
  public.criar_link(uuid, uuid, text, text, bytea), public.revogar_link(uuid, uuid, text, uuid),
  public.links_do_dashboard(uuid, uuid, text)
to authenticated;

grant execute on function public.dashboard_publico(bytea), public.dashboard_publico_midia(bytea, text, date, date, text) to anon, authenticated;
