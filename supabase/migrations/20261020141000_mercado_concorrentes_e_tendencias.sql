-- PD-110 a PD-116: Mercado de verdade (Concorrentes e Tendências), no lugar da Análise competitiva em Beta (PD-087).
--
--   mercado_projetos         o projeto da empresa, como o do Ubersuggest: o site e a etapa do começo (1 a 4)
--   concorrentes             os domínios que a empresa acompanha, com o dossiê que a IA escreve
--   concorrente_paginas      as páginas que anunciam por cada concorrente (Meta, Google, LinkedIn), confirmadas
--   anunciantes              cada página de anúncio, uma vez só para todos os espaços (a coleta não se repete)
--   anuncios_do_mercado      os anúncios dessas páginas, com a primeira e a última vez vistos e o criativo no Storage
--   mercado_acompanhamentos  blog do concorrente, sites, perfis e notícias monitorados (os últimos itens de cada um)
--   mercado_palavras         as palavras-chave do projeto, com a posição do site no Google (acompanhamento de posição)
--   tendencias_termos        os termos que a empresa monitora no Google Trends
--   mercado_auditorias       a auditoria do site (DataForSEO On-Page): o estado, o resumo e as páginas com problema
--   interno.mercado_cache    as respostas pagas (DataForSEO, SearchAPI), compartilhadas entre espaços até vencer
--   interno.uso_do_mercado   o custo de cada chamada paga (e do cache), por espaço e empresa: a medição por dentro
--
-- A tela lê pela sessão da pessoa (RLS por membro e funções que conferem quem ela é); criar e remover também, por
-- funções que gravam evento. Administrador e Membro mexem (é uso do produto, como as metas · Q81 A). Os anúncios e o
-- cache são globais e só a chave secreta grava (funções `mercado_*`, chamadas pela API depois de a sessão dizer quem
-- é a pessoa, ou pelo job diário). O limite de gasto é por espaço, em US$ por mês (`espacos.limite_mercado_usd`).

-- ─── Limite do espaço ────────────────────────────────────────────────────────────────────────────────────────

-- US$ por mês de consultas pagas do Mercado (DataForSEO e SearchAPI; o cache não conta). A equipe ajusta pelo SQL.
alter table public.espacos add column limite_mercado_usd numeric(10, 2) not null default 20 check (limite_mercado_usd >= 0);

-- ─── Por empresa ─────────────────────────────────────────────────────────────────────────────────────────────

create table public.mercado_projetos (
  empresa_id uuid primary key references public.empresas (id) on delete cascade,
  -- Só o domínio, sem protocolo nem www ("escale.biz").
  dominio text not null check (dominio ~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$' and length(dominio) <= 253),
  -- 1 resumo do negócio · 2 concorrentes · 3 prompts de IA · 4 palavras-chave · 5 pronto
  etapa smallint not null default 1 check (etapa between 1 and 5),
  criado_por uuid references public.pessoas (id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table public.concorrentes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  dominio text not null check (dominio ~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$' and length(dominio) <= 253),
  nome text not null check (length(nome) between 1 and 120),
  origem text not null check (origem in ('sugerido', 'manual', 'csv')),
  -- {resumo, publico, oferta, diferenciais[], canais[], tom, pontosFracos[], fontes[]} escrito pela IA (PD-112)
  dossie jsonb,
  dossie_em timestamptz,
  criado_por uuid references public.pessoas (id) on delete set null,
  criado_em timestamptz not null default now(),
  unique (empresa_id, dominio)
);
create index concorrentes_da_empresa on public.concorrentes (empresa_id, criado_em);

-- Cada página que anuncia, uma vez só: dois espaços que acompanham o mesmo concorrente leem a mesma coleta.
create table public.anunciantes (
  id uuid primary key default gen_random_uuid(),
  plataforma text not null check (plataforma in ('meta', 'google', 'linkedin')),
  -- page_id da Meta · AR… do Google · id da empresa no LinkedIn
  id_externo text not null check (length(id_externo) between 1 and 100),
  nome text not null check (length(nome) between 1 and 200),
  -- O que a fonte diz da página: categoria, seguidores, @ do Instagram, domínio, foto.
  extra jsonb not null default '{}'::jsonb,
  coletado_em timestamptz,
  proxima_coleta_em timestamptz not null default now(),
  falha text,
  criado_em timestamptz not null default now(),
  unique (plataforma, id_externo)
);
create index anunciantes_a_coletar on public.anunciantes (proxima_coleta_em);

create table public.concorrente_paginas (
  id uuid primary key default gen_random_uuid(),
  concorrente_id uuid not null references public.concorrentes (id) on delete cascade,
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  anunciante_id uuid not null references public.anunciantes (id) on delete cascade,
  confirmada_por uuid references public.pessoas (id) on delete set null,
  criado_em timestamptz not null default now(),
  unique (concorrente_id, anunciante_id)
);
create index concorrente_paginas_da_empresa on public.concorrente_paginas (empresa_id);
create index concorrente_paginas_do_anunciante on public.concorrente_paginas (anunciante_id);

create table public.anuncios_do_mercado (
  id uuid primary key default gen_random_uuid(),
  anunciante_id uuid not null references public.anunciantes (id) on delete cascade,
  id_externo text not null check (length(id_externo) between 1 and 200),
  formato text not null check (formato in ('imagem', 'video', 'carrossel', 'texto', 'outro')),
  ativo boolean not null default true,
  -- Onde roda: facebook, instagram, messenger, audience_network · search, youtube, display… · linkedin
  plataformas text[] not null default '{}',
  titulo text,
  texto text,
  chamada text,
  link text,
  -- O endereço da imagem (ou do quadro do vídeo) na fonte, que expira; e onde a cópia ficou no Storage.
  midia_url text,
  midia_caminho text,
  -- O que a biblioteca diz (Meta: início; Google: primeira e última exibição; LinkedIn: nada).
  inicio date,
  fim date,
  -- O que a coleta viu: a primeira e a última vez, e quando sumiu da lista de ativos.
  primeira_vez timestamptz not null default now(),
  ultima_vez timestamptz not null default now(),
  saiu_em timestamptz,
  bruto jsonb,
  unique (anunciante_id, id_externo)
);
create index anuncios_do_mercado_por_anunciante on public.anuncios_do_mercado (anunciante_id, ativo, primeira_vez desc);
create index anuncios_do_mercado_sem_midia on public.anuncios_do_mercado (primeira_vez) where midia_caminho is null and midia_url is not null;

create table public.mercado_acompanhamentos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  -- blog: os últimos temas do blog de um concorrente · site, perfil: uma página que muda · noticia: notícias de um termo
  tipo text not null check (tipo in ('blog', 'site', 'perfil', 'noticia')),
  concorrente_id uuid references public.concorrentes (id) on delete cascade,
  -- Endereço (blog, site, perfil) ou termo (notícia).
  alvo text not null check (length(alvo) between 2 and 500),
  rotulo text check (rotulo is null or length(rotulo) <= 120),
  -- [{titulo, url, data, fonte?}], os mais novos primeiro (até 10)
  itens jsonb not null default '[]'::jsonb,
  -- Assinatura do conteúdo (site e perfil): quando muda, `mudou_em` anda.
  assinatura text,
  mudou_em timestamptz,
  estado text not null default 'novo' check (estado in ('novo', 'ok', 'erro')),
  falha text,
  verificado_em timestamptz,
  proxima_em timestamptz not null default now(),
  criado_por uuid references public.pessoas (id) on delete set null,
  criado_em timestamptz not null default now(),
  check (tipo <> 'blog' or concorrente_id is not null),
  unique (empresa_id, tipo, alvo)
);
create index mercado_acompanhamentos_a_verificar on public.mercado_acompanhamentos (proxima_em);

create table public.mercado_palavras (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  palavra text not null check (length(palavra) between 1 and 120 and palavra = lower(palavra)),
  -- Posição do site da empresa no Google (Brasil, computador · 1 a 100; nula = fora dos 100 primeiros) e a página.
  posicao integer check (posicao is null or posicao between 1 and 100),
  posicao_anterior integer check (posicao_anterior is null or posicao_anterior between 1 and 100),
  url text,
  volume integer,
  -- [{dia, posicao}] dos últimos 90 dias
  historico jsonb not null default '[]'::jsonb,
  verificada_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (empresa_id, palavra)
);
create index mercado_palavras_a_verificar on public.mercado_palavras (verificada_em nulls first);

create table public.tendencias_termos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  termo text not null check (length(termo) between 1 and 100 and termo = lower(termo)),
  criado_em timestamptz not null default now(),
  unique (empresa_id, termo)
);

create table public.mercado_auditorias (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  dominio text not null,
  -- id da tarefa na DataForSEO On-Page
  tarefa text,
  estado text not null default 'rodando' check (estado in ('rodando', 'ok', 'erro')),
  -- {nota, paginas, problemas: [{id, quantas, gravidade}], velocidade: {celular, computador}}
  resumo jsonb,
  -- [{url, status, nota, problemas[]}] das páginas com problema (até 100)
  paginas jsonb not null default '[]'::jsonb,
  falha text,
  pedida_por uuid references public.pessoas (id) on delete set null,
  iniciada_em timestamptz not null default now(),
  concluida_em timestamptz
);
create index mercado_auditorias_da_empresa on public.mercado_auditorias (empresa_id, iniciada_em desc);
create index mercado_auditorias_rodando on public.mercado_auditorias (iniciada_em) where estado = 'rodando';

-- ─── Cache e medição (só a chave secreta) ────────────────────────────────────────────────────────────────────

create table interno.mercado_cache (
  -- sha256 de fornecedor · endpoint · parâmetros (server/mercado/consulta.ts)
  chave text primary key check (length(chave) = 64),
  fornecedor text not null,
  endpoint text not null,
  resposta jsonb not null,
  custo_usd numeric(12, 6) not null default 0,
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null
);
create index mercado_cache_vencido on interno.mercado_cache (expira_em);

create table interno.uso_do_mercado (
  id bigint generated always as identity primary key,
  espaco_id uuid not null references public.espacos (id) on delete cascade,
  empresa_id uuid references public.empresas (id) on delete set null,
  -- dataforseo · searchapi · openrouter (o dossiê do concorrente)
  fornecedor text not null check (fornecedor in ('dataforseo', 'searchapi', 'openrouter')),
  endpoint text not null,
  custo_usd numeric(12, 6) not null default 0 check (custo_usd >= 0),
  -- Veio do cache: não custou nada agora, mas conta quanto o cache economiza.
  do_cache boolean not null default false,
  -- Quem pediu (nula: o job diário).
  pessoa_id uuid references public.pessoas (id) on delete set null,
  em timestamptz not null default now()
);
create index uso_do_mercado_por_espaco on interno.uso_do_mercado (espaco_id, em);

/** Custo do Mercado por mês, fornecedor e endpoint: o que gastou e quanto o cache poupou. Só o time lê. */
create view interno.custo_do_mercado as
  select date_trunc('month', u.em at time zone 'America/Sao_Paulo')::date as mes, u.fornecedor, u.endpoint,
         count(*) filter (where not u.do_cache) as chamadas, count(*) filter (where u.do_cache) as do_cache,
         round(sum(u.custo_usd) filter (where not u.do_cache), 4) as custo_usd,
         round(sum(u.custo_usd) filter (where u.do_cache), 4) as poupado_usd
  from interno.uso_do_mercado u
  group by 1, 2, 3;

-- ─── RLS ─────────────────────────────────────────────────────────────────────────────────────────────────────

alter table public.mercado_projetos enable row level security;
alter table public.concorrentes enable row level security;
alter table public.anunciantes enable row level security;
alter table public.concorrente_paginas enable row level security;
alter table public.anuncios_do_mercado enable row level security;
alter table public.mercado_acompanhamentos enable row level security;
alter table public.mercado_palavras enable row level security;
alter table public.tendencias_termos enable row level security;
alter table public.mercado_auditorias enable row level security;

revoke all on public.mercado_projetos, public.concorrentes, public.anunciantes, public.concorrente_paginas,
  public.anuncios_do_mercado, public.mercado_acompanhamentos, public.mercado_palavras, public.tendencias_termos,
  public.mercado_auditorias from public, anon, authenticated;
revoke all on interno.mercado_cache, interno.uso_do_mercado, interno.custo_do_mercado from public, anon, authenticated;

-- O que é da empresa, quem é dela lê; anunciantes e anúncios (globais) só pelas funções abaixo.
grant select on public.mercado_projetos, public.concorrentes, public.concorrente_paginas, public.mercado_acompanhamentos,
  public.mercado_palavras, public.tendencias_termos, public.mercado_auditorias to authenticated;
create policy mercado_projetos_leitura on public.mercado_projetos for select to authenticated using (interno.e_membro(empresa_id));
create policy concorrentes_leitura on public.concorrentes for select to authenticated using (interno.e_membro(empresa_id));
create policy concorrente_paginas_leitura on public.concorrente_paginas for select to authenticated using (interno.e_membro(empresa_id));
create policy mercado_acompanhamentos_leitura on public.mercado_acompanhamentos for select to authenticated using (interno.e_membro(empresa_id));
create policy mercado_palavras_leitura on public.mercado_palavras for select to authenticated using (interno.e_membro(empresa_id));
create policy tendencias_termos_leitura on public.tendencias_termos for select to authenticated using (interno.e_membro(empresa_id));
create policy mercado_auditorias_leitura on public.mercado_auditorias for select to authenticated using (interno.e_membro(empresa_id));

-- ─── Regras ──────────────────────────────────────────────────────────────────────────────────────────────────

create function interno.mercado_membro(p_empresa uuid) returns uuid
language plpgsql stable security definer set search_path = ''
as $$
declare v_espaco uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'sem_sessao' using errcode = '42501';
  end if;
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  select espaco_id into v_espaco from public.empresas where id = p_empresa;
  return v_espaco;
end;
$$;

/** "https://www.Escale.biz/blog?x" → "escale.biz"; nulo se não for domínio. */
create function interno.dominio_limpo(p_texto text) returns text
language plpgsql immutable set search_path = ''
as $$
declare v text := lower(btrim(coalesce(p_texto, '')));
begin
  v := regexp_replace(v, '^[a-z]+://', '');
  v := regexp_replace(v, '^www\.', '');
  v := split_part(split_part(split_part(v, '/', 1), '?', 1), '#', 1);
  v := split_part(v, ':', 1);
  if v !~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$' or length(v) > 253 then
    return null;
  end if;
  return v;
end;
$$;

/** O nome que um domínio vira quando ninguém deu nome: "escale.biz" → "Escale". */
create function interno.nome_do_dominio(p_dominio text) returns text
language sql immutable set search_path = ''
as $$ select initcap(replace(split_part(p_dominio, '.', 1), '-', ' ')) $$;

/** Indicadores de anúncios de um conjunto de anunciantes: ativos, novos em 7 dias, mediana no ar e o formato mais usado. */
create function interno.indicadores_de_anuncios(p_anunciantes uuid[]) returns jsonb
language sql stable security definer set search_path = ''
as $$
  with a as (
    select x.formato, x.ativo, coalesce(x.inicio, (x.primeira_vez at time zone 'America/Sao_Paulo')::date) as desde
    from public.anuncios_do_mercado x where x.anunciante_id = any (p_anunciantes)
  )
  select jsonb_build_object(
    'ativos', (select count(*) from a where ativo),
    'novos7d', (select count(*) from a where desde >= (now() at time zone 'America/Sao_Paulo')::date - 7),
    'medianaNoAr', (select percentile_cont(0.5) within group (order by (now() at time zone 'America/Sao_Paulo')::date - desde) from a where ativo),
    'formatoMaisUsado', (select formato from a where ativo group by formato order by count(*) desc, formato limit 1),
    'total', (select count(*) from a)
  )
$$;

-- ─── Leitura da tela ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * Tudo do Mercado de uma empresa: o projeto, os concorrentes (com as páginas que anunciam e os indicadores de
 * anúncios), quantas palavras e termos, e se o limite do mês do espaço já acabou.
 */
create function public.mercado_da_empresa(p_empresa uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_espaco uuid := interno.mercado_membro(p_empresa);
  v_gasto numeric;
  v_limite numeric;
begin
  select coalesce(sum(custo_usd), 0) into v_gasto from interno.uso_do_mercado
    where espaco_id = v_espaco and not do_cache and em >= date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
  select limite_mercado_usd into v_limite from public.espacos where id = v_espaco;
  return jsonb_build_object(
    'projeto', (select jsonb_build_object('dominio', p.dominio, 'etapa', p.etapa, 'criadoEm', p.criado_em) from public.mercado_projetos p where p.empresa_id = p_empresa),
    'concorrentes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'dominio', c.dominio, 'nome', c.nome, 'origem', c.origem, 'dossieEm', c.dossie_em,
        'resumo', c.dossie ->> 'resumo',
        'paginas', coalesce((
          select jsonb_agg(jsonb_build_object('id', cp.id, 'plataforma', a.plataforma, 'idExterno', a.id_externo, 'nome', a.nome,
                                              'coletadoEm', a.coletado_em, 'falha', a.falha) order by a.plataforma, a.nome)
          from public.concorrente_paginas cp join public.anunciantes a on a.id = cp.anunciante_id where cp.concorrente_id = c.id), '[]'::jsonb),
        'anuncios', interno.indicadores_de_anuncios(array(select cp.anunciante_id from public.concorrente_paginas cp where cp.concorrente_id = c.id))
      ) order by c.criado_em)
      from public.concorrentes c where c.empresa_id = p_empresa), '[]'::jsonb),
    'palavras', (select count(*) from public.mercado_palavras where empresa_id = p_empresa),
    'termos', (select count(*) from public.tendencias_termos where empresa_id = p_empresa),
    'limiteAtingido', v_gasto >= v_limite
  );
end;
$$;

create function public.concorrente(p_concorrente uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v public.concorrentes;
begin
  select * into v from public.concorrentes where id = p_concorrente;
  if v.id is null then
    raise exception 'nao_encontrado';
  end if;
  perform interno.mercado_membro(v.empresa_id);
  return jsonb_build_object(
    'id', v.id, 'dominio', v.dominio, 'nome', v.nome, 'origem', v.origem, 'dossie', v.dossie, 'dossieEm', v.dossie_em,
    'paginas', coalesce((
      select jsonb_agg(jsonb_build_object('id', cp.id, 'plataforma', a.plataforma, 'idExterno', a.id_externo, 'nome', a.nome,
                                          'extra', a.extra, 'coletadoEm', a.coletado_em, 'falha', a.falha) order by a.plataforma, a.nome)
      from public.concorrente_paginas cp join public.anunciantes a on a.id = cp.anunciante_id where cp.concorrente_id = v.id), '[]'::jsonb),
    'acompanhamentos', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.id, 'tipo', m.tipo, 'alvo', m.alvo, 'rotulo', m.rotulo, 'itens', m.itens,
                                          'estado', m.estado, 'falha', m.falha, 'verificadoEm', m.verificado_em) order by m.criado_em)
      from public.mercado_acompanhamentos m where m.concorrente_id = v.id), '[]'::jsonb),
    'anuncios', interno.indicadores_de_anuncios(array(select cp.anunciante_id from public.concorrente_paginas cp where cp.concorrente_id = v.id))
  );
end;
$$;

/**
 * A biblioteca de anúncios dos concorrentes da empresa, com filtros; `p_concorrente` nulo = todos. Os mais novos
 * primeiro, até `p_limite`. O caminho do criativo é o do Storage (a API monta o endereço público).
 */
create function public.anuncios_dos_concorrentes(
  p_empresa uuid, p_concorrente uuid default null, p_plataforma text default null, p_formato text default null,
  p_so_ativos boolean default true, p_limite integer default 60, p_antes timestamptz default null
) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform interno.mercado_membro(p_empresa);
  return coalesce((
    select jsonb_agg(x.j order by x.ordem desc)
    from (
      select jsonb_build_object(
          'id', an.id, 'concorrente', jsonb_build_object('id', c.id, 'nome', c.nome, 'dominio', c.dominio),
          'pagina', jsonb_build_object('plataforma', a.plataforma, 'nome', a.nome, 'idExterno', a.id_externo),
          'idExterno', an.id_externo, 'formato', an.formato, 'ativo', an.ativo, 'plataformas', an.plataformas,
          'titulo', an.titulo, 'texto', an.texto, 'chamada', an.chamada, 'link', an.link,
          'midiaCaminho', an.midia_caminho, 'midiaUrl', case when an.midia_caminho is null then an.midia_url end,
          'inicio', an.inicio, 'fim', an.fim, 'primeiraVez', an.primeira_vez, 'ultimaVez', an.ultima_vez, 'saiuEm', an.saiu_em
        ) as j, an.primeira_vez as ordem
      from public.anuncios_do_mercado an
      join public.anunciantes a on a.id = an.anunciante_id
      join lateral (
        select cc.* from public.concorrente_paginas cp join public.concorrentes cc on cc.id = cp.concorrente_id
        where cp.anunciante_id = a.id and cp.empresa_id = p_empresa and (p_concorrente is null or cc.id = p_concorrente)
        order by cc.criado_em limit 1
      ) c on true
      where (p_plataforma is null or a.plataforma = p_plataforma)
        and (p_formato is null or an.formato = p_formato)
        and (not coalesce(p_so_ativos, true) or an.ativo)
        and (p_antes is null or an.primeira_vez < p_antes)
      order by an.primeira_vez desc
      limit least(greatest(coalesce(p_limite, 60), 1), 200)
    ) x
  ), '[]'::jsonb);
end;
$$;

create function public.palavras_do_mercado(p_empresa uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform interno.mercado_membro(p_empresa);
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', p.id, 'palavra', p.palavra, 'posicao', p.posicao, 'posicaoAnterior', p.posicao_anterior,
                                        'url', p.url, 'volume', p.volume, 'historico', p.historico, 'verificadaEm', p.verificada_em)
                     order by p.posicao nulls last, p.palavra)
    from public.mercado_palavras p where p.empresa_id = p_empresa), '[]'::jsonb);
end;
$$;

create function public.tendencias_da_empresa(p_empresa uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform interno.mercado_membro(p_empresa);
  return jsonb_build_object(
    'termos', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'termo', t.termo) order by t.criado_em)
                        from public.tendencias_termos t where t.empresa_id = p_empresa), '[]'::jsonb),
    'monitorados', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.id, 'tipo', m.tipo, 'alvo', m.alvo, 'rotulo', m.rotulo, 'itens', m.itens,
                                          'estado', m.estado, 'falha', m.falha, 'verificadoEm', m.verificado_em, 'mudouEm', m.mudou_em)
                       order by m.criado_em)
      from public.mercado_acompanhamentos m where m.empresa_id = p_empresa and m.tipo in ('site', 'perfil', 'noticia')), '[]'::jsonb)
  );
end;
$$;

create function public.auditoria_do_mercado(p_empresa uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform interno.mercado_membro(p_empresa);
  return (
    select jsonb_build_object('id', a.id, 'dominio', a.dominio, 'estado', a.estado, 'resumo', a.resumo, 'paginas', a.paginas,
                              'falha', a.falha, 'iniciadaEm', a.iniciada_em, 'concluidaEm', a.concluida_em)
    from public.mercado_auditorias a where a.empresa_id = p_empresa order by a.iniciada_em desc limit 1
  );
end;
$$;

/** O concorrente para a API (antes de uma consulta paga ou do dossiê), com o nome e o segmento da empresa. */
create function public.concorrente_do_mercado(p_concorrente uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare v jsonb;
begin
  select jsonb_build_object('id', c.id, 'empresa', c.empresa_id, 'dominio', c.dominio, 'nome', c.nome, 'empresaNome', e.nome, 'segmento', e.segmento)
    into v from public.concorrentes c join public.empresas e on e.id = c.empresa_id where c.id = p_concorrente;
  if v is null then
    raise exception 'nao_encontrado';
  end if;
  perform interno.mercado_membro((v ->> 'empresa')::uuid);
  return v;
end;
$$;

/** O acompanhamento para o "ler agora" da API. */
create function public.acompanhamento_do_mercado(p_acompanhamento uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare v public.mercado_acompanhamentos;
begin
  select * into v from public.mercado_acompanhamentos where id = p_acompanhamento;
  if v.id is null then
    raise exception 'nao_encontrado';
  end if;
  perform interno.mercado_membro(v.empresa_id);
  return jsonb_build_object('id', v.id, 'empresa', v.empresa_id, 'tipo', v.tipo, 'alvo', v.alvo, 'assinatura', v.assinatura, 'verificadoEm', v.verificado_em);
end;
$$;

-- ─── Mudanças da pessoa ──────────────────────────────────────────────────────────────────────────────────────

/** Cria o projeto pelo site (ou troca o site) e anda a etapa. Etapa nula: mantém. */
create function public.salvar_projeto_de_mercado(p_empresa uuid, p_dominio text default null, p_etapa integer default null)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_espaco uuid := interno.mercado_membro(p_empresa);
  v_dominio text := interno.dominio_limpo(p_dominio);
  v_existe boolean := exists (select 1 from public.mercado_projetos where empresa_id = p_empresa);
begin
  if (p_dominio is not null and v_dominio is null) or (p_etapa is not null and p_etapa not between 1 and 5) or (not v_existe and v_dominio is null) then
    raise exception 'dados_invalidos';
  end if;
  if v_existe then
    update public.mercado_projetos set dominio = coalesce(v_dominio, dominio), etapa = coalesce(p_etapa::smallint, etapa), atualizado_em = now()
      where empresa_id = p_empresa;
  else
    insert into public.mercado_projetos (empresa_id, dominio, etapa, criado_por) values (p_empresa, v_dominio, coalesce(p_etapa, 1), (select auth.uid()));
  end if;
  -- O site da empresa não é concorrente dela.
  delete from public.concorrentes where empresa_id = p_empresa and dominio = v_dominio;
  if not v_existe or v_dominio is not null then
    perform interno.registrar(v_espaco, p_empresa, case when v_existe then 'mercado.site_trocado' else 'mercado.projeto_criado' end,
      jsonb_build_object('dominio', coalesce(v_dominio, (select dominio from public.mercado_projetos where empresa_id = p_empresa))));
  end if;
  return (select jsonb_build_object('dominio', p.dominio, 'etapa', p.etapa, 'criadoEm', p.criado_em) from public.mercado_projetos p where p.empresa_id = p_empresa);
end;
$$;

/**
 * Adiciona concorrentes por domínio (marcados na sugestão, digitados ou de um CSV): ignora o que não é domínio, o
 * próprio site e o que já está; até 10 por empresa. `p_nomes` é opcional, na mesma ordem. Devolve os adicionados.
 */
create function public.adicionar_concorrentes(p_empresa uuid, p_dominios text[], p_origem text, p_nomes text[] default null)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_espaco uuid := interno.mercado_membro(p_empresa);
  v_proprio text := (select dominio from public.mercado_projetos where empresa_id = p_empresa);
  v_dominio text;
  v_nome text;
  v_novos jsonb := '[]'::jsonb;
  v_id uuid;
begin
  if p_origem not in ('sugerido', 'manual', 'csv') or coalesce(cardinality(p_dominios), 0) = 0 or cardinality(p_dominios) > 200 then
    raise exception 'dados_invalidos';
  end if;
  for i in 1..cardinality(p_dominios) loop
    v_dominio := interno.dominio_limpo(p_dominios[i]);
    continue when v_dominio is null or v_dominio = v_proprio;
    continue when exists (select 1 from public.concorrentes where empresa_id = p_empresa and dominio = v_dominio);
    if (select count(*) from public.concorrentes where empresa_id = p_empresa) >= 10 then
      raise exception 'limite_concorrentes';
    end if;
    v_nome := left(nullif(btrim(coalesce(p_nomes[i], '')), ''), 120);
    insert into public.concorrentes (empresa_id, dominio, nome, origem, criado_por)
      values (p_empresa, v_dominio, coalesce(v_nome, interno.nome_do_dominio(v_dominio)), p_origem, (select auth.uid()))
      returning id into v_id;
    v_novos := v_novos || jsonb_build_object('id', v_id, 'dominio', v_dominio);
  end loop;
  if jsonb_array_length(v_novos) > 0 then
    perform interno.registrar(v_espaco, p_empresa, 'mercado.concorrentes_adicionados', jsonb_build_object('origem', p_origem, 'dominios', v_novos));
  end if;
  return v_novos;
end;
$$;

create function public.renomear_concorrente(p_concorrente uuid, p_nome text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare v_empresa uuid := (select empresa_id from public.concorrentes where id = p_concorrente);
begin
  if v_empresa is null then
    raise exception 'nao_encontrado';
  end if;
  perform interno.mercado_membro(v_empresa);
  if length(btrim(coalesce(p_nome, ''))) not between 1 and 120 then
    raise exception 'nome_obrigatorio';
  end if;
  update public.concorrentes set nome = btrim(p_nome) where id = p_concorrente;
end;
$$;

create function public.remover_concorrente(p_concorrente uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v public.concorrentes;
  v_espaco uuid;
begin
  select * into v from public.concorrentes where id = p_concorrente;
  if v.id is null then
    raise exception 'nao_encontrado';
  end if;
  v_espaco := interno.mercado_membro(v.empresa_id);
  delete from public.concorrentes where id = p_concorrente;
  perform interno.registrar(v_espaco, v.empresa_id, 'mercado.concorrente_removido', jsonb_build_object('dominio', v.dominio));
end;
$$;

/**
 * Confirma uma página que anuncia pelo concorrente (a pessoa escolheu entre as que a busca achou): cria o anunciante
 * global se ainda não existe e liga ao concorrente. Até 3 páginas por plataforma por concorrente.
 */
create function public.confirmar_pagina(p_concorrente uuid, p_plataforma text, p_id_externo text, p_nome text, p_extra jsonb default '{}'::jsonb)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v public.concorrentes;
  v_espaco uuid;
  v_anunciante uuid;
  v_id uuid;
begin
  select * into v from public.concorrentes where id = p_concorrente;
  if v.id is null then
    raise exception 'nao_encontrado';
  end if;
  v_espaco := interno.mercado_membro(v.empresa_id);
  if p_plataforma not in ('meta', 'google', 'linkedin') or length(btrim(coalesce(p_id_externo, ''))) not between 1 and 100
     or length(btrim(coalesce(p_nome, ''))) not between 1 and 200 or jsonb_typeof(coalesce(p_extra, '{}'::jsonb)) <> 'object' then
    raise exception 'dados_invalidos';
  end if;
  if (select count(*) from public.concorrente_paginas cp join public.anunciantes a on a.id = cp.anunciante_id
      where cp.concorrente_id = p_concorrente and a.plataforma = p_plataforma) >= 3 then
    raise exception 'limite_paginas';
  end if;
  insert into public.anunciantes (plataforma, id_externo, nome, extra)
    values (p_plataforma, btrim(p_id_externo), btrim(p_nome), coalesce(p_extra, '{}'::jsonb))
    on conflict (plataforma, id_externo) do update set nome = excluded.nome
    returning id into v_anunciante;
  insert into public.concorrente_paginas (concorrente_id, empresa_id, anunciante_id, confirmada_por)
    values (p_concorrente, v.empresa_id, v_anunciante, (select auth.uid()))
    on conflict (concorrente_id, anunciante_id) do nothing
    returning id into v_id;
  if v_id is not null then
    perform interno.registrar(v_espaco, v.empresa_id, 'mercado.pagina_confirmada',
      jsonb_build_object('concorrente', v.dominio, 'plataforma', p_plataforma, 'pagina', btrim(p_nome)));
  end if;
  return jsonb_build_object('id', coalesce(v_id, (select id from public.concorrente_paginas where concorrente_id = p_concorrente and anunciante_id = v_anunciante)),
                            'anunciante', v_anunciante, 'novo', v_id is not null,
                            'coletadoEm', (select coletado_em from public.anunciantes where id = v_anunciante));
end;
$$;

create function public.remover_pagina(p_pagina uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare v_empresa uuid := (select empresa_id from public.concorrente_paginas where id = p_pagina);
begin
  if v_empresa is null then
    raise exception 'nao_encontrado';
  end if;
  perform interno.mercado_membro(v_empresa);
  delete from public.concorrente_paginas where id = p_pagina;
end;
$$;

/** Palavras-chave do projeto (etapa 4 e Acompanhamento de posição): em minúsculas, até 50 por empresa. */
create function public.salvar_palavras(p_empresa uuid, p_palavras text[])
returns integer
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_espaco uuid := interno.mercado_membro(p_empresa);
  v_palavra text;
  v_n integer := 0;
begin
  if coalesce(cardinality(p_palavras), 0) = 0 or cardinality(p_palavras) > 200 then
    raise exception 'dados_invalidos';
  end if;
  foreach v_palavra in array p_palavras loop
    v_palavra := lower(regexp_replace(btrim(coalesce(v_palavra, '')), '\s+', ' ', 'g'));
    continue when length(v_palavra) not between 1 and 120;
    continue when exists (select 1 from public.mercado_palavras where empresa_id = p_empresa and palavra = v_palavra);
    if (select count(*) from public.mercado_palavras where empresa_id = p_empresa) >= 50 then
      raise exception 'limite_palavras';
    end if;
    insert into public.mercado_palavras (empresa_id, palavra) values (p_empresa, v_palavra);
    v_n := v_n + 1;
  end loop;
  if v_n > 0 then
    perform interno.registrar(v_espaco, p_empresa, 'mercado.palavras_adicionadas', jsonb_build_object('quantas', v_n));
  end if;
  return v_n;
end;
$$;

create function public.remover_palavra(p_palavra uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare v_empresa uuid := (select empresa_id from public.mercado_palavras where id = p_palavra);
begin
  if v_empresa is null then
    raise exception 'nao_encontrado';
  end if;
  perform interno.mercado_membro(v_empresa);
  delete from public.mercado_palavras where id = p_palavra;
end;
$$;

create function public.salvar_termo(p_empresa uuid, p_termo text)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_espaco uuid := interno.mercado_membro(p_empresa);
  v_termo text := lower(regexp_replace(btrim(coalesce(p_termo, '')), '\s+', ' ', 'g'));
  v_id uuid;
begin
  if length(v_termo) not between 1 and 100 then
    raise exception 'dados_invalidos';
  end if;
  select id into v_id from public.tendencias_termos where empresa_id = p_empresa and termo = v_termo;
  if v_id is null then
    if (select count(*) from public.tendencias_termos where empresa_id = p_empresa) >= 20 then
      raise exception 'limite_termos';
    end if;
    insert into public.tendencias_termos (empresa_id, termo) values (p_empresa, v_termo) returning id into v_id;
    perform interno.registrar(v_espaco, p_empresa, 'tendencias.termo_adicionado', jsonb_build_object('termo', v_termo));
  end if;
  return jsonb_build_object('id', v_id, 'termo', v_termo);
end;
$$;

create function public.remover_termo(p_termo uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare v_empresa uuid := (select empresa_id from public.tendencias_termos where id = p_termo);
begin
  if v_empresa is null then
    raise exception 'nao_encontrado';
  end if;
  perform interno.mercado_membro(v_empresa);
  delete from public.tendencias_termos where id = p_termo;
end;
$$;

/**
 * Acompanhamento novo: o blog de um concorrente (endereço do blog ou do site) ou, em Tendências, um site, um perfil ou
 * as notícias de um termo. Até 30 por empresa; o job verifica no mesmo dia.
 */
create function public.salvar_acompanhamento(p_empresa uuid, p_tipo text, p_alvo text, p_concorrente uuid default null, p_rotulo text default null)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_espaco uuid := interno.mercado_membro(p_empresa);
  v_alvo text := btrim(coalesce(p_alvo, ''));
  v_id uuid;
begin
  if p_tipo not in ('blog', 'site', 'perfil', 'noticia') or length(v_alvo) not between 2 and 500
     or (p_tipo = 'blog') <> (p_concorrente is not null)
     or (p_concorrente is not null and not exists (select 1 from public.concorrentes where id = p_concorrente and empresa_id = p_empresa)) then
    raise exception 'dados_invalidos';
  end if;
  if p_tipo = 'noticia' then
    v_alvo := lower(regexp_replace(v_alvo, '\s+', ' ', 'g'));
  elsif v_alvo !~* '^https?://' then
    v_alvo := 'https://' || v_alvo;
  end if;
  if p_tipo <> 'noticia' and interno.dominio_limpo(v_alvo) is null then
    raise exception 'dados_invalidos';
  end if;
  select id into v_id from public.mercado_acompanhamentos where empresa_id = p_empresa and tipo = p_tipo and alvo = v_alvo;
  if v_id is null then
    if (select count(*) from public.mercado_acompanhamentos where empresa_id = p_empresa) >= 30 then
      raise exception 'limite_acompanhamentos';
    end if;
    insert into public.mercado_acompanhamentos (empresa_id, tipo, concorrente_id, alvo, rotulo, criado_por)
      values (p_empresa, p_tipo, p_concorrente, v_alvo, left(nullif(btrim(coalesce(p_rotulo, '')), ''), 120), (select auth.uid()))
      returning id into v_id;
    perform interno.registrar(v_espaco, p_empresa, 'mercado.acompanhamento_criado', jsonb_build_object('tipo', p_tipo, 'alvo', v_alvo));
  end if;
  return jsonb_build_object('id', v_id, 'tipo', p_tipo, 'alvo', v_alvo);
end;
$$;

create function public.remover_acompanhamento(p_acompanhamento uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare v_empresa uuid := (select empresa_id from public.mercado_acompanhamentos where id = p_acompanhamento);
begin
  if v_empresa is null then
    raise exception 'nao_encontrado';
  end if;
  perform interno.mercado_membro(v_empresa);
  delete from public.mercado_acompanhamentos where id = p_acompanhamento;
end;
$$;

-- ─── Servidor (chave secreta): cache, medição, coleta ───────────────────────────────────────────────────────

create function public.mercado_cache_ler(p_chave text) returns jsonb
language sql stable security definer set search_path = ''
as $$ select resposta from interno.mercado_cache where chave = p_chave and expira_em > now() $$;

create function public.mercado_cache_gravar(p_chave text, p_fornecedor text, p_endpoint text, p_resposta jsonb, p_custo numeric, p_validade interval)
returns void
language sql volatile security definer set search_path = ''
as $$
  insert into interno.mercado_cache (chave, fornecedor, endpoint, resposta, custo_usd, expira_em)
  values (p_chave, p_fornecedor, p_endpoint, p_resposta, coalesce(p_custo, 0), now() + p_validade)
  on conflict (chave) do update set resposta = excluded.resposta, custo_usd = excluded.custo_usd, criado_em = now(), expira_em = excluded.expira_em;
$$;

/** Uma chamada paga (ou servida do cache) de uma empresa; `p_empresa` nulo = o job, que não é de ninguém. */
create function public.mercado_registrar_uso(p_empresa uuid, p_fornecedor text, p_endpoint text, p_custo numeric, p_do_cache boolean, p_pessoa uuid default null, p_espaco uuid default null)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare v_espaco uuid := coalesce(p_espaco, (select espaco_id from public.empresas where id = p_empresa));
begin
  if v_espaco is null then
    return;
  end if;
  insert into interno.uso_do_mercado (espaco_id, empresa_id, fornecedor, endpoint, custo_usd, do_cache, pessoa_id)
    values (v_espaco, p_empresa, p_fornecedor, left(p_endpoint, 120), greatest(coalesce(p_custo, 0), 0), coalesce(p_do_cache, false), p_pessoa);
end;
$$;

/** O espaço da empresa ainda cabe no limite do mês (US$, sem contar o cache). */
create function public.mercado_pode_gastar(p_empresa uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select coalesce(sum(u.custo_usd) filter (where not u.do_cache), 0) < s.limite_mercado_usd
    from public.empresas e join public.espacos s on s.id = e.espaco_id
    left join interno.uso_do_mercado u on u.espaco_id = s.id
      and u.em >= date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo'
    where e.id = p_empresa
    group by s.limite_mercado_usd
  ), false)
$$;

/** O site da empresa e os domínios dos concorrentes: o que as ferramentas da IA e a coleta precisam. */
create function public.mercado_contexto(p_empresa uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'espaco', (select espaco_id from public.empresas where id = p_empresa),
    'dominio', (select dominio from public.mercado_projetos where empresa_id = p_empresa),
    'concorrentes', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'dominio', c.dominio, 'nome', c.nome) order by c.criado_em)
                              from public.concorrentes c where c.empresa_id = p_empresa), '[]'::jsonb)
  )
$$;

/** O mesmo contexto para a pessoa da empresa: a API confere com a sessão antes de qualquer consulta paga. */
create function public.mercado_acesso(p_empresa uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform interno.mercado_membro(p_empresa);
  return public.mercado_contexto(p_empresa);
end;
$$;

/** Anunciantes ligados a algum concorrente cuja coleta venceu, os mais atrasados primeiro. */
create function public.mercado_anunciantes_a_coletar(p_limite integer default 20) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'plataforma', a.plataforma, 'idExterno', a.id_externo, 'nome', a.nome,
                                               'extra', a.extra, 'empresa', (select cp.empresa_id from public.concorrente_paginas cp where cp.anunciante_id = a.id limit 1))
                            order by a.proxima_coleta_em), '[]'::jsonb)
  from (
    select * from public.anunciantes x
    where x.proxima_coleta_em <= now() and exists (select 1 from public.concorrente_paginas cp where cp.anunciante_id = x.id)
    order by x.proxima_coleta_em limit least(greatest(coalesce(p_limite, 20), 1), 200)
  ) a
$$;

/**
 * Grava uma coleta de um anunciante: cada anúncio [{idExterno, formato, ativo, plataformas[], titulo, texto, chamada,
 * link, midiaUrl, inicio, fim, bruto}] entra ou é atualizado (última vez visto = agora). Com `p_completa` (a coleta
 * leu todos os ativos), o ativo que não veio sai (`saiu_em`). Devolve os anúncios cuja mídia falta copiar.
 */
create function public.mercado_gravar_anuncios(p_anunciante uuid, p_anuncios jsonb, p_completa boolean, p_falha text default null)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_vistos text[];
begin
  if p_falha is not null then
    update public.anunciantes set falha = left(p_falha, 300), proxima_coleta_em = now() + interval '6 hours' where id = p_anunciante;
    return '[]'::jsonb;
  end if;
  insert into public.anuncios_do_mercado (anunciante_id, id_externo, formato, ativo, plataformas, titulo, texto, chamada, link,
                                          midia_url, inicio, fim, bruto)
  select p_anunciante, x ->> 'idExterno',
         case when x ->> 'formato' in ('imagem', 'video', 'carrossel', 'texto') then x ->> 'formato' else 'outro' end,
         coalesce((x ->> 'ativo')::boolean, true),
         coalesce(array(select jsonb_array_elements_text(coalesce(x -> 'plataformas', '[]'::jsonb))), '{}'),
         left(x ->> 'titulo', 500), left(x ->> 'texto', 4000), left(x ->> 'chamada', 100), left(x ->> 'link', 1000),
         left(x ->> 'midiaUrl', 2000),
         case when x ->> 'inicio' ~ '^\d{4}-\d{2}-\d{2}' then left(x ->> 'inicio', 10)::date end,
         case when x ->> 'fim' ~ '^\d{4}-\d{2}-\d{2}' then left(x ->> 'fim', 10)::date end,
         x -> 'bruto'
  from jsonb_array_elements(coalesce(p_anuncios, '[]'::jsonb)) x
  where length(coalesce(x ->> 'idExterno', '')) between 1 and 200
  on conflict (anunciante_id, id_externo) do update set
    formato = excluded.formato, ativo = excluded.ativo, plataformas = excluded.plataformas,
    titulo = coalesce(excluded.titulo, public.anuncios_do_mercado.titulo), texto = coalesce(excluded.texto, public.anuncios_do_mercado.texto),
    chamada = coalesce(excluded.chamada, public.anuncios_do_mercado.chamada), link = coalesce(excluded.link, public.anuncios_do_mercado.link),
    midia_url = coalesce(excluded.midia_url, public.anuncios_do_mercado.midia_url),
    inicio = coalesce(excluded.inicio, public.anuncios_do_mercado.inicio), fim = coalesce(excluded.fim, public.anuncios_do_mercado.fim),
    bruto = coalesce(excluded.bruto, public.anuncios_do_mercado.bruto),
    ultima_vez = now(), saiu_em = case when excluded.ativo then null else coalesce(public.anuncios_do_mercado.saiu_em, now()) end;
  v_vistos := array(select x ->> 'idExterno' from jsonb_array_elements(coalesce(p_anuncios, '[]'::jsonb)) x);
  if p_completa then
    update public.anuncios_do_mercado set ativo = false, saiu_em = coalesce(saiu_em, now())
      where anunciante_id = p_anunciante and ativo and not (id_externo = any (v_vistos));
  end if;
  update public.anunciantes set coletado_em = now(), falha = null, proxima_coleta_em = now() + interval '20 hours' where id = p_anunciante;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', a.id, 'midiaUrl', a.midia_url))
    from public.anuncios_do_mercado a
    where a.anunciante_id = p_anunciante and a.midia_caminho is null and a.midia_url is not null
  ), '[]'::jsonb);
end;
$$;

create function public.mercado_midia_copiada(p_anuncio uuid, p_caminho text) returns void
language sql volatile security definer set search_path = ''
as $$ update public.anuncios_do_mercado set midia_caminho = left(p_caminho, 500) where id = p_anuncio $$;

/** Acompanhamentos vencidos (blog, site, perfil, notícia), os mais atrasados primeiro. */
create function public.mercado_acompanhamentos_a_verificar(p_limite integer default 30) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'empresa', m.empresa_id, 'tipo', m.tipo, 'alvo', m.alvo, 'assinatura', m.assinatura) order by m.proxima_em), '[]'::jsonb)
  from (select * from public.mercado_acompanhamentos where proxima_em <= now() order by proxima_em limit least(greatest(coalesce(p_limite, 30), 1), 200)) m
$$;

create function public.mercado_gravar_acompanhamento(p_id uuid, p_itens jsonb, p_assinatura text, p_falha text default null)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if p_falha is not null then
    update public.mercado_acompanhamentos set estado = 'erro', falha = left(p_falha, 300), verificado_em = now(), proxima_em = now() + interval '1 day'
      where id = p_id;
    return;
  end if;
  update public.mercado_acompanhamentos set
    itens = case when jsonb_typeof(p_itens) = 'array' then (select coalesce(jsonb_agg(e), '[]'::jsonb) from (select e from jsonb_array_elements(p_itens) e limit 10) z) else itens end,
    mudou_em = case when p_assinatura is not null and assinatura is not null and assinatura <> p_assinatura then now() else mudou_em end,
    assinatura = coalesce(p_assinatura, assinatura),
    estado = 'ok', falha = null, verificado_em = now(), proxima_em = now() + interval '1 day'
  where id = p_id;
end;
$$;

/** Palavras cuja posição venceu (7 dias), com o site da empresa: o job confere no Google. */
create function public.mercado_palavras_a_verificar(p_limite integer default 50, p_empresa uuid default null) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'empresa', p.empresa_id, 'palavra', p.palavra, 'dominio', pr.dominio) order by p.verificada_em nulls first), '[]'::jsonb)
  from (
    select * from public.mercado_palavras x
    where (p_empresa is null or x.empresa_id = p_empresa)
      and (x.verificada_em is null or x.verificada_em < now() - case when p_empresa is null then interval '7 days' else interval '20 hours' end)
    order by x.verificada_em nulls first limit least(greatest(coalesce(p_limite, 50), 1), 500)
  ) p
  join public.mercado_projetos pr on pr.empresa_id = p.empresa_id
$$;

create function public.mercado_gravar_posicao(p_palavra uuid, p_posicao integer, p_url text, p_volume integer)
returns void
language sql volatile security definer set search_path = ''
as $$
  update public.mercado_palavras set
    posicao_anterior = case when verificada_em is not null then posicao else posicao_anterior end,
    posicao = case when p_posicao between 1 and 100 then p_posicao end,
    url = case when p_posicao between 1 and 100 then left(p_url, 1000) end,
    volume = coalesce(p_volume, volume),
    historico = (
      select coalesce(jsonb_agg(h order by h ->> 'dia'), '[]'::jsonb) from (
        select h from jsonb_array_elements(historico) h
        where h ->> 'dia' <> to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD')
          and (h ->> 'dia')::date > (now() at time zone 'America/Sao_Paulo')::date - 90
        union all
        select jsonb_build_object('dia', to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD'),
                                  'posicao', case when p_posicao between 1 and 100 then p_posicao end)
      ) z
    ),
    verificada_em = now()
  where id = p_palavra;
$$;

/** Auditoria nova (uma rodando por vez e uma por dia por empresa). Devolve o id. */
create function public.mercado_auditoria_comecar(p_empresa uuid, p_dominio text, p_tarefa text, p_pessoa uuid)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare v_id uuid;
begin
  if exists (select 1 from public.mercado_auditorias where empresa_id = p_empresa and estado = 'rodando') then
    raise exception 'ja_aberto';
  end if;
  if exists (select 1 from public.mercado_auditorias where empresa_id = p_empresa and iniciada_em > now() - interval '20 hours' and estado <> 'erro') then
    raise exception 'limite_de_envios';
  end if;
  insert into public.mercado_auditorias (empresa_id, dominio, tarefa, pedida_por) values (p_empresa, p_dominio, p_tarefa, p_pessoa) returning id into v_id;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'mercado.auditoria_pedida', jsonb_build_object('dominio', p_dominio));
  return v_id;
end;
$$;

create function public.mercado_auditorias_rodando(p_empresa uuid default null) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'empresa', a.empresa_id, 'tarefa', a.tarefa, 'dominio', a.dominio, 'iniciadaEm', a.iniciada_em)), '[]'::jsonb)
  from public.mercado_auditorias a where a.estado = 'rodando' and (p_empresa is null or a.empresa_id = p_empresa)
$$;

create function public.mercado_gravar_auditoria(p_auditoria uuid, p_estado text, p_resumo jsonb, p_paginas jsonb, p_falha text default null)
returns void
language sql volatile security definer set search_path = ''
as $$
  update public.mercado_auditorias set
    estado = case when p_estado in ('rodando', 'ok', 'erro') then p_estado else estado end,
    resumo = coalesce(p_resumo, resumo),
    paginas = case when jsonb_typeof(p_paginas) = 'array' then p_paginas else paginas end,
    falha = left(p_falha, 300),
    concluida_em = case when p_estado in ('ok', 'erro') then now() end
  where id = p_auditoria;
$$;

create function public.mercado_gravar_dossie(p_concorrente uuid, p_dossie jsonb) returns void
language sql volatile security definer set search_path = ''
as $$ update public.concorrentes set dossie = p_dossie, dossie_em = now() where id = p_concorrente and jsonb_typeof(p_dossie) = 'object' $$;

/** Limpeza do job: o cache vencido há mais de 7 dias sai. */
create function public.mercado_limpar_cache() returns integer
language plpgsql volatile security definer set search_path = ''
as $$
declare v integer;
begin
  delete from interno.mercado_cache where expira_em < now() - interval '7 days';
  get diagnostics v = row_count;
  return v;
end;
$$;

-- ─── Quem chama o quê ────────────────────────────────────────────────────────────────────────────────────────

revoke all on function
  interno.mercado_membro(uuid), interno.dominio_limpo(text), interno.nome_do_dominio(text), interno.indicadores_de_anuncios(uuid[]),
  public.mercado_da_empresa(uuid), public.concorrente(uuid),
  public.anuncios_dos_concorrentes(uuid, uuid, text, text, boolean, integer, timestamptz),
  public.palavras_do_mercado(uuid), public.tendencias_da_empresa(uuid), public.auditoria_do_mercado(uuid),
  public.salvar_projeto_de_mercado(uuid, text, integer), public.adicionar_concorrentes(uuid, text[], text, text[]),
  public.renomear_concorrente(uuid, text), public.remover_concorrente(uuid),
  public.confirmar_pagina(uuid, text, text, text, jsonb), public.remover_pagina(uuid),
  public.salvar_palavras(uuid, text[]), public.remover_palavra(uuid),
  public.salvar_termo(uuid, text), public.remover_termo(uuid),
  public.salvar_acompanhamento(uuid, text, text, uuid, text), public.remover_acompanhamento(uuid),
  public.concorrente_do_mercado(uuid), public.acompanhamento_do_mercado(uuid),
  public.mercado_cache_ler(text), public.mercado_cache_gravar(text, text, text, jsonb, numeric, interval),
  public.mercado_registrar_uso(uuid, text, text, numeric, boolean, uuid, uuid), public.mercado_pode_gastar(uuid),
  public.mercado_contexto(uuid), public.mercado_acesso(uuid), public.mercado_anunciantes_a_coletar(integer),
  public.mercado_gravar_anuncios(uuid, jsonb, boolean, text), public.mercado_midia_copiada(uuid, text),
  public.mercado_acompanhamentos_a_verificar(integer), public.mercado_gravar_acompanhamento(uuid, jsonb, text, text),
  public.mercado_palavras_a_verificar(integer, uuid), public.mercado_gravar_posicao(uuid, integer, text, integer),
  public.mercado_auditoria_comecar(uuid, text, text, uuid), public.mercado_auditorias_rodando(uuid),
  public.mercado_gravar_auditoria(uuid, text, jsonb, jsonb, text), public.mercado_gravar_dossie(uuid, jsonb),
  public.mercado_limpar_cache()
from public, anon, authenticated;

grant execute on function
  interno.dominio_limpo(text)
to authenticated, service_role;

grant execute on function
  public.mercado_da_empresa(uuid), public.concorrente(uuid),
  public.anuncios_dos_concorrentes(uuid, uuid, text, text, boolean, integer, timestamptz),
  public.palavras_do_mercado(uuid), public.tendencias_da_empresa(uuid), public.auditoria_do_mercado(uuid),
  public.salvar_projeto_de_mercado(uuid, text, integer), public.adicionar_concorrentes(uuid, text[], text, text[]),
  public.renomear_concorrente(uuid, text), public.remover_concorrente(uuid),
  public.confirmar_pagina(uuid, text, text, text, jsonb), public.remover_pagina(uuid),
  public.salvar_palavras(uuid, text[]), public.remover_palavra(uuid),
  public.salvar_termo(uuid, text), public.remover_termo(uuid),
  public.salvar_acompanhamento(uuid, text, text, uuid, text), public.remover_acompanhamento(uuid),
  public.mercado_acesso(uuid), public.concorrente_do_mercado(uuid), public.acompanhamento_do_mercado(uuid)
to authenticated;

grant execute on function
  public.mercado_cache_ler(text), public.mercado_cache_gravar(text, text, text, jsonb, numeric, interval),
  public.mercado_registrar_uso(uuid, text, text, numeric, boolean, uuid, uuid), public.mercado_pode_gastar(uuid),
  public.mercado_contexto(uuid), public.mercado_anunciantes_a_coletar(integer),
  public.mercado_gravar_anuncios(uuid, jsonb, boolean, text), public.mercado_midia_copiada(uuid, text),
  public.mercado_acompanhamentos_a_verificar(integer), public.mercado_gravar_acompanhamento(uuid, jsonb, text, text),
  public.mercado_palavras_a_verificar(integer, uuid), public.mercado_gravar_posicao(uuid, integer, text, integer),
  public.mercado_auditoria_comecar(uuid, text, text, uuid), public.mercado_auditorias_rodando(uuid),
  public.mercado_gravar_auditoria(uuid, text, jsonb, jsonb, text), public.mercado_gravar_dossie(uuid, jsonb),
  public.mercado_limpar_cache()
to service_role;

-- ─── Storage: os criativos dos anúncios dos concorrentes ─────────────────────────────────────────────────────
-- Público: são anúncios que já estão abertos nas bibliotecas; o caminho é o hash do anúncio, sem nome de empresa.

do $storage$
begin
  if not exists (select 1 from information_schema.tables where table_schema = 'storage' and table_name = 'buckets') then
    raise notice 'mercado: sem o Storage do Supabase neste banco, o bucket fica de fora';
    return;
  end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('mercado-criativos', 'mercado-criativos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
    on conflict (id) do nothing;
end;
$storage$;

-- ─── Agenda: a coleta diária (anúncios, acompanhamentos, posições e auditorias) ──────────────────────────────
-- 05:30 UTC = 02:30 em Brasília, fora do horário de uso. Mesmos segredos do Vault das outras agendas.

do $agenda$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') or not exists (select 1 from pg_extension where extname = 'pg_net') then
    raise notice 'agenda: sem pg_cron e pg_net neste banco, a agenda do mercado fica de fora';
    return;
  end if;

  perform cron.schedule('mercado', '30 5 * * *', $job$
    select net.http_get(
      url := s.url || '/api/tarefas/mercado',
      headers := jsonb_strip_nulls(jsonb_build_object('Authorization', 'Bearer ' || s.segredo, 'x-vercel-protection-bypass', s.protecao)),
      timeout_milliseconds := 30000
    )
    from (
      select (select decrypted_secret from vault.decrypted_secrets where name = 'app_url') as url,
             (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret') as segredo,
             (select decrypted_secret from vault.decrypted_secrets where name = 'vercel_bypass') as protecao
    ) s
    where s.url is not null and s.segredo is not null;
  $job$);
end;
$agenda$;
