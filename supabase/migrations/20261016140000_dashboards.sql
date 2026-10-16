-- Dashboards reais (PD-091 · PD-070 · contratos 16, 16.1, 16.2 e 16.3).
--
--   dashboards           os personalizados da empresa, criados por prompt com a IA: título, o que mostra, o pedido que
--                        os criou e as peças (spec validado na API); quem é da empresa lê; escrita só pelas funções
--   links_de_dashboard   compartilhar por link (PD-091 · PD-096): o banco guarda só o hash do token (a API gera o token,
--                        mostra uma vez e grava o hash); o período é móvel ("últimos 30 dias" anda com o calendário);
--                        revogar vale para todos
--   dashboard_publico*   o que o link mostra a quem não tem login (anon): o dashboard vivo, a empresa, o período, quem
--                        compartilhou e a mídia somada só da empresa do link, só na janela do período (e na de comparação)
--                        e só nas leituras que as peças fazem (nível e filtro), nunca a conta inteira
--   midia_do_dashboard   a mesma soma para a pessoa logada: o filtro por nome e status mora aqui, igual para os dois
--
-- Leitura: o que uma peça lê da mídia, `{nivel, nome, ativas}`. Números e série leem por dia, com o filtro sobre a
-- campanha; barras e tabela, no nível delas, com o filtro sobre a própria linha. A API calcula a lista das peças
-- (server/dashboards/pecas.ts › leiturasDe) e grava no dashboard (personalizado) ou no link (predefinido).
-- Os predefinidos (PD-070) moram no código (server/dashboards/predefinidos.ts): aqui, só o id e as leituras no link.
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
  -- As leituras das peças: o que o link deste dashboard pode ler da mídia.
  leituras jsonb not null,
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
  -- Só no predefinido: as leituras das peças dele quando o link foi criado (o personalizado usa as do dashboard).
  leituras jsonb,
  criado_por uuid references public.pessoas (id) on delete set null,
  criado_em timestamptz not null default now(),
  revogado_em timestamptz,
  check ((dashboard_id is null) <> (predefinido is null)),
  check ((predefinido is null) = (leituras is null))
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

/** As leituras: lista de 1 a 16 `{nivel: dia|campanha|conjunto|anuncio, nome: texto de 1 a 60 ou null, ativas: booleano}`. */
create function interno.leituras_validas(p jsonb) returns boolean
language sql immutable set search_path = ''
as $$
  select coalesce(
    case when jsonb_typeof(p) = 'array' then
      jsonb_array_length(p) between 1 and 16
      and not exists (
        select 1 from jsonb_array_elements(p) l
        where jsonb_typeof(l) is distinct from 'object'
           or coalesce(l ->> 'nivel', '') not in ('dia', 'campanha', 'conjunto', 'anuncio')
           or coalesce(jsonb_typeof(l -> 'nome'), 'null') not in ('string', 'null')
           or coalesce(length(btrim(l ->> 'nome')) not between 1 and 60, false)
           or jsonb_typeof(l -> 'ativas') is distinct from 'boolean')
    else false end,
    false);
$$;

alter table public.dashboards add constraint dashboards_leituras_validas check (interno.leituras_validas(leituras));
alter table public.links_de_dashboard add constraint links_de_dashboard_leituras_validas check (leituras is null or interno.leituras_validas(leituras));

/** Para o filtro por nome: sem acento e em minúsculas ("Implantes" acha "IMPLÂNTES"). */
create function interno.sem_acento(p text) returns text
language sql immutable set search_path = ''
as $$
  select lower(translate(p, 'ÁÀÂÃÄÅáàâãäåÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇçÑñÝýÿ', 'AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNnYyy'));
$$;

/**
 * A mídia de uma leitura (PD-091), a mesma soma das telas (`midia_dias_da_empresa` · `midia_por_entidade`): por dia,
 * campanha, conjunto ou anúncio, no período. O filtro (`p_nome` contido no nome, sem acento nem caixa; `p_ativas`, só o
 * que está ativo na Meta Ads) lê a campanha no nível "dia" e a própria linha nos outros. Sem conferir a sessão: só para
 * `midia_do_dashboard` e `dashboard_publico_midia`, que conferem quem pede.
 */
create function interno.midia_do_dashboard(p_empresa uuid, p_de date, p_ate date, p_nivel text, p_nome text, p_ativas boolean)
returns table (
  id text, nome text, status text, investimento numeric, impressoes bigint, cliques bigint, cliques_no_link bigint, resultado numeric, valor numeric
)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_acao text;
  v_conexao uuid;
  v_conta text;
  v_nome text := interno.sem_acento(nullif(btrim(p_nome), ''));
  v_ativas boolean := coalesce(p_ativas, false);
  -- De quem o filtro lê nome e status.
  v_alvo text := case p_nivel when 'dia' then 'campanha' else p_nivel end;
begin
  select interno.acao_do_resultado(e.vocabulario) into v_acao from public.empresas e where e.id = p_empresa;
  select c.id, c.conta_id into v_conexao, v_conta from public.conexoes c where c.empresa_id = p_empresa and c.fonte = 'meta_ads';
  return query
    with base as (
      select case p_nivel when 'dia' then d.dia::text when 'campanha' then d.campanha_id when 'conjunto' then d.conjunto_id else d.anuncio_id end as chave,
             case v_alvo when 'campanha' then d.campanha_id when 'conjunto' then d.conjunto_id else d.anuncio_id end as alvo,
             d.investimento as inv, d.impressoes as imp, d.cliques as cli, d.cliques_no_link as lnk,
             coalesce((d.acoes ->> v_acao)::numeric, 0) as res, coalesce((d.valores ->> 'omni_purchase')::numeric, 0) as val
      from public.midia_dias d
      where d.conexao_id = v_conexao and d.conta_id = v_conta and d.dia between p_de and p_ate
    ), aceitos as (
      -- Sem nome cadastrado, o filtro lê o id (como a tela mostra); sem status, não está ativa.
      select a.alvo
      from (select distinct b.alvo from base b) a
      left join public.midia_entidades e on e.conexao_id = v_conexao and e.nivel = v_alvo and e.id_externo = a.alvo
      where (v_nome is null or strpos(interno.sem_acento(coalesce(e.nome, a.alvo)), v_nome) > 0)
        and (not v_ativas or e.status = 'ACTIVE')
    ), somas as (
      select b.chave, sum(b.inv) as inv, sum(b.imp)::bigint as imp, sum(b.cli)::bigint as cli, sum(b.lnk)::bigint as lnk,
             sum(b.res) as res, sum(b.val) as val
      from base b
      where (v_nome is null and not v_ativas) or b.alvo in (select x.alvo from aceitos x)
      group by b.chave
    )
    select s.chave, coalesce(e.nome, s.chave), e.status, s.inv, s.imp, s.cli, s.lnk, s.res, s.val
    from somas s
    left join public.midia_entidades e on p_nivel <> 'dia' and e.conexao_id = v_conexao and e.nivel = p_nivel and e.id_externo = s.chave
    order by case when p_nivel = 'dia' then s.chave end, s.inv desc, s.chave;
end;
$$;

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
create function public.salvar_dashboard(
  p_empresa uuid, p_titulo text, p_descricao text, p_pedido text, p_spec jsonb, p_leituras jsonb, p_dashboard uuid default null
)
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
     or coalesce(length(p_pedido), 0) > 2000 or not interno.spec_valido(p_spec) or not interno.leituras_validas(p_leituras) then
    raise exception 'dados_invalidos';
  end if;
  select espaco_id into v_espaco from public.empresas where id = p_empresa;
  if p_dashboard is null then
    if (select count(*) from public.dashboards where empresa_id = p_empresa) >= 100 then
      raise exception 'limite_dashboards';
    end if;
    insert into public.dashboards (empresa_id, titulo, descricao, pedido, spec, leituras, criado_por)
      values (p_empresa, btrim(p_titulo), nullif(btrim(p_descricao), ''), nullif(btrim(p_pedido), ''), p_spec, p_leituras, (select auth.uid()))
      returning id into v_id;
    perform interno.registrar(v_espaco, p_empresa, 'dashboard.criado', jsonb_build_object('dashboard', v_id, 'titulo', btrim(p_titulo)));
  else
    update public.dashboards
      set titulo = btrim(p_titulo), descricao = nullif(btrim(p_descricao), ''), spec = p_spec, leituras = p_leituras, atualizado_em = now()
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
 * predefinido (`p_predefinido`, o id do catálogo, com as leituras das peças dele em `p_leituras`), com o período móvel.
 * Devolve o id do link (o token só existe na resposta da API). Quem é da empresa compartilha (PD-096).
 */
create function public.criar_link(p_empresa uuid, p_dashboard uuid, p_predefinido text, p_periodo text, p_token_hash bytea, p_leituras jsonb default null)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if (p_dashboard is null) = (p_predefinido is null) or p_periodo is null or p_periodo not in ('7d', '30d', 'mes', 'mes_anterior')
     or coalesce(octet_length(p_token_hash), 0) <> 32 or (p_predefinido is not null and p_predefinido !~ '^[a-z][a-z0-9-]{1,39}$')
     or (p_predefinido is not null and not interno.leituras_validas(p_leituras)) then
    raise exception 'dados_invalidos';
  end if;
  if p_dashboard is not null and not exists (select 1 from public.dashboards d where d.id = p_dashboard and d.empresa_id = p_empresa) then
    raise exception 'nao_encontrado';
  end if;
  if (select count(*) from public.links_de_dashboard l where l.empresa_id = p_empresa and l.revogado_em is null) >= 200 then
    raise exception 'limite_links';
  end if;
  insert into public.links_de_dashboard (token_hash, empresa_id, dashboard_id, predefinido, periodo, leituras, criado_por)
    values (p_token_hash, p_empresa, p_dashboard, p_predefinido, p_periodo, case when p_predefinido is not null then p_leituras end, (select auth.uid()))
    returning id into v_id;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'dashboard.link_criado',
                            jsonb_build_object('dashboard', p_dashboard, 'predefinido', p_predefinido, 'periodo', p_periodo, 'link', v_id));
  return v_id;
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
 * O dashboard do link: a empresa, o personalizado (com as peças) ou o id do predefinido, as leituras que o link pode
 * fazer (a API mostra só as peças delas), o período móvel resolvido hoje com a janela de comparação, quem compartilhou e
 * quando, e o estado da Meta Ads (o "dados até", sem o nome da conta).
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
    'leituras', coalesce((select d.leituras from public.dashboards d where d.id = v.dashboard_id), v.leituras),
    'periodo', jsonb_build_object('id', v.periodo, 'de', j.de, 'ate', j.ate),
    'comparacao', jsonb_build_object('de', j.anterior_de, 'ate', j.anterior_ate),
    'compartilhadoPor', (select p.nome from public.pessoas p where p.id = v.criado_por),
    'em', v.criado_em,
    'meta', interno.meta_da_empresa(v.empresa_id) - 'contaNome'
  );
end;
$$;

/**
 * A mídia que as peças do link leem (`interno.midia_do_dashboard`): só da empresa do link, só dentro da janela do período
 * e da de comparação, e só numa leitura que as peças fazem (o mesmo nível e o mesmo filtro); outra é `sem_permissao`.
 * `id` é o dia no nível "dia".
 */
create function public.dashboard_publico_midia(p_token_hash bytea, p_nivel text, p_de date, p_ate date, p_nome text default null, p_ativas boolean default false)
returns table (
  id text, nome text, status text, investimento numeric, impressoes bigint, cliques bigint, cliques_no_link bigint, resultado numeric, valor numeric
)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v public.links_de_dashboard;
  j record;
  v_leituras jsonb;
begin
  v := interno.link_valido(p_token_hash);
  select * into j from interno.janela_do_link(v.periodo);
  if p_nivel is null or p_nivel not in ('dia', 'campanha', 'conjunto', 'anuncio') or p_de is null or p_ate is null
     or p_de > p_ate or p_de < j.anterior_de or p_ate > j.ate then
    raise exception 'dados_invalidos';
  end if;
  v_leituras := coalesce((select d.leituras from public.dashboards d where d.id = v.dashboard_id), v.leituras);
  if not exists (
    select 1 from jsonb_array_elements(coalesce(v_leituras, '[]'::jsonb)) l
    where l ->> 'nivel' = p_nivel and nullif(btrim(l ->> 'nome'), '') is not distinct from nullif(btrim(p_nome), '')
      and (l ->> 'ativas')::boolean = coalesce(p_ativas, false)
  ) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return query select * from interno.midia_do_dashboard(v.empresa_id, p_de, p_ate, p_nivel, p_nome, p_ativas);
end;
$$;

/** A mesma leitura para a pessoa logada (a tela do dashboard e a prévia): quem é da empresa lê qualquer uma. */
create function public.midia_do_dashboard(p_empresa uuid, p_nivel text, p_de date, p_ate date, p_nome text default null, p_ativas boolean default false)
returns table (
  id text, nome text, status text, investimento numeric, impressoes bigint, cliques bigint, cliques_no_link bigint, resultado numeric, valor numeric
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_nivel is null or p_nivel not in ('dia', 'campanha', 'conjunto', 'anuncio') or p_de is null or p_ate is null or p_de > p_ate
     or p_ate - p_de > 800 or coalesce(length(p_nome), 0) > 60 then
    raise exception 'dados_invalidos';
  end if;
  return query select * from interno.midia_do_dashboard(p_empresa, p_de, p_ate, p_nivel, p_nome, p_ativas);
end;
$$;

-- ─── Quem chama o quê ─────────────────────────────────────────────────────────────────────────────────────────

revoke all on function
  interno.spec_valido(jsonb), interno.leituras_validas(jsonb), interno.sem_acento(text),
  interno.midia_do_dashboard(uuid, date, date, text, text, boolean),
  interno.janela_do_link(text, date), interno.link_valido(bytea), interno.meta_da_empresa(uuid)
from public, anon, authenticated;

revoke all on function
  public.dashboards_da_empresa(uuid, uuid), public.salvar_dashboard(uuid, text, text, text, jsonb, jsonb, uuid),
  public.renomear_dashboard(uuid, text), public.excluir_dashboard(uuid),
  public.criar_link(uuid, uuid, text, text, bytea, jsonb), public.revogar_link(uuid, uuid, text, uuid),
  public.links_do_dashboard(uuid, uuid, text), public.midia_do_dashboard(uuid, text, date, date, text, boolean),
  public.dashboard_publico(bytea), public.dashboard_publico_midia(bytea, text, date, date, text, boolean)
from public, anon, authenticated;

grant execute on function
  public.dashboards_da_empresa(uuid, uuid), public.salvar_dashboard(uuid, text, text, text, jsonb, jsonb, uuid),
  public.renomear_dashboard(uuid, text), public.excluir_dashboard(uuid),
  public.criar_link(uuid, uuid, text, text, bytea, jsonb), public.revogar_link(uuid, uuid, text, uuid),
  public.links_do_dashboard(uuid, uuid, text), public.midia_do_dashboard(uuid, text, date, date, text, boolean)
to authenticated;

grant execute on function public.dashboard_publico(bytea), public.dashboard_publico_midia(bytea, text, date, date, text, boolean) to anon, authenticated;
