-- Monitor de GEO/AEO, onda 1 (PD-223 · PD-224 · contratos 17G, 17G.4; plano docs/superpowers/plans/2026-10-22-geo-onda-1.md).
--
--   ações     `geo_acoes`: o que fazer para aparecer mais, com estado (a fazer, em andamento, feita, descartada). A coleta
--             que fecha grava as ações dela (da IA ou da regra); a mesma chave não entra de novo, em qualquer estado.
--   achados   o GEO registra os achados dele (GEO1 presença caiu, GEO2 concorrente entrou) pelo `registrar_achado` de
--             sempre e resolve os que deixaram de valer. A detecção da mídia (`interno.detectar`) não é tocada: um
--             gatilho impede que ela resolva um achado GEO, e a leitura da IA dos achados, que é da mídia, pula os GEO.
--
-- Só aditiva: tabela nova, funções novas, um gatilho e `create or replace` com a mesma assinatura.

-- ─── Ações ───────────────────────────────────────────────────────────────────────────────────────────────────

create table public.geo_acoes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  -- A coleta que propôs a ação.
  rodada_id uuid references public.geo_rodadas (id) on delete set null,
  -- "pergunta:<id>" · "fonte:<dominio>" · "ia:<titulo>": a mesma chave não volta a entrar.
  chave text not null check (length(chave) between 3 and 200),
  grupo text not null check (grupo in ('conteudo', 'fontes', 'tecnico', 'fato')),
  oportunidade text not null check (oportunidade in ('alta', 'media', 'baixa')),
  titulo text not null check (length(titulo) between 1 and 120),
  porque text not null check (length(porque) <= 300),
  acao text not null check (length(acao) <= 300),
  perguntas uuid[] not null default '{}',
  dominio text check (dominio is null or length(dominio) <= 255),
  origem text not null check (origem in ('ia', 'regra')),
  estado text not null default 'a_fazer' check (estado in ('a_fazer', 'andamento', 'feita', 'descartada')),
  mudada_por uuid references public.pessoas (id) on delete set null,
  mudada_em timestamptz,
  criada_em timestamptz not null default now(),
  unique (empresa_id, chave)
);
create index geo_acoes_da_empresa on public.geo_acoes (empresa_id, estado);
alter table public.geo_acoes enable row level security;
revoke all on public.geo_acoes from public, anon, authenticated;

/** As ações da coleta que fechou. Devolve quantas entraram (a chave que já existe fica como está). */
create function public.geo_gravar_acoes(p_rodada uuid, p_acoes jsonb)
returns integer
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_empresa uuid;
  v_n integer;
begin
  select empresa_id into v_empresa from public.geo_rodadas where id = p_rodada;
  if v_empresa is null then
    raise exception 'nao_encontrado';
  end if;
  if p_acoes is null or jsonb_typeof(p_acoes) <> 'array' then
    raise exception 'dados_invalidos';
  end if;
  with novas as (
    insert into public.geo_acoes (empresa_id, rodada_id, chave, grupo, oportunidade, titulo, porque, acao, perguntas, dominio, origem)
    select v_empresa, p_rodada, left(x ->> 'chave', 200), x ->> 'grupo', x ->> 'oportunidade', left(x ->> 'titulo', 120),
           left(coalesce(x ->> 'porque', ''), 300), left(coalesce(x ->> 'acao', ''), 300),
           coalesce((select array_agg(p::uuid) from jsonb_array_elements_text(coalesce(x -> 'perguntas', '[]'::jsonb)) p
                     where p ~ '^[0-9a-f-]{36}$'), '{}'),
           nullif(left(x ->> 'dominio', 255), ''), coalesce(x ->> 'origem', 'regra')
    from jsonb_array_elements(p_acoes) x
    where coalesce(x ->> 'chave', '') <> '' and coalesce(x ->> 'titulo', '') <> ''
    on conflict (empresa_id, chave) do nothing
    returning 1
  )
  select count(*) into v_n from novas;
  return v_n;
end;
$$;

/** As ações da empresa: abertas primeiro, por oportunidade, as mais novas antes. */
create function public.geo_acoes_da_empresa(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', a.id, 'rodada', a.rodada_id, 'grupo', a.grupo, 'oportunidade', a.oportunidade, 'titulo', a.titulo,
      'porque', a.porque, 'acao', a.acao, 'perguntas', to_jsonb(a.perguntas), 'dominio', a.dominio, 'origem', a.origem,
      'estado', a.estado, 'criadaEm', a.criada_em, 'mudadaEm', a.mudada_em,
      'mudadaPor', (select p.nome from public.pessoas p where p.id = a.mudada_por)
    ) order by case a.estado when 'andamento' then 0 when 'a_fazer' then 1 when 'feita' then 2 else 3 end,
               case a.oportunidade when 'alta' then 0 when 'media' then 1 else 2 end, a.criada_em desc)
    from public.geo_acoes a where a.empresa_id = p_empresa
  ), '[]'::jsonb);
end;
$$;

/** Muda o estado de uma ação (qualquer membro da empresa). */
create function public.geo_mudar_acao(p_acao uuid, p_estado text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  a public.geo_acoes;
begin
  select * into a from public.geo_acoes where id = p_acao;
  if a.id is null or not interno.e_membro(a.empresa_id) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_estado is null or p_estado not in ('a_fazer', 'andamento', 'feita', 'descartada') then
    raise exception 'dados_invalidos';
  end if;
  update public.geo_acoes set estado = p_estado, mudada_por = (select auth.uid()), mudada_em = now() where id = p_acao;
  perform interno.registrar((select espaco_id from public.empresas where id = a.empresa_id), a.empresa_id, 'geo.acao_mudou',
    jsonb_build_object('acao', a.id, 'de', a.estado, 'para', p_estado));
end;
$$;

-- ─── Achados do GEO ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * Os achados da coleta que fechou (`[{regra, metrica, titulo, evidencia}]`, regra GEO1 ou GEO2). Os GEO abertos que não
 * vieram nesta lista deixaram de valer e são resolvidos. Devolve quantos estão vivos.
 */
create function public.geo_registrar_achados(p_empresa uuid, p_itens jsonb)
returns integer
language plpgsql volatile security definer set search_path = ''
as $$
declare
  x jsonb;
  v_chaves text[] := '{}';
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if p_itens is null or jsonb_typeof(p_itens) <> 'array' then
    raise exception 'dados_invalidos';
  end if;
  for x in select * from jsonb_array_elements(p_itens) loop
    if coalesce(x ->> 'regra', '') !~ '^GEO[0-9]$' or coalesce(x ->> 'metrica', '') = '' or coalesce(x ->> 'titulo', '') = '' then
      continue;
    end if;
    v_chaves := v_chaves || interno.registrar_achado(p_empresa, x ->> 'regra', 'conta', 'geo', 'Monitor de GEO/AEO',
      left(x ->> 'metrica', 120), 'action', 'medium', left(x ->> 'titulo', 200), coalesce(x -> 'evidencia', '{}'::jsonb), v_hoje);
  end loop;
  update public.achados a set estado = 'resolvido', resolvido_em = now(),
    historico = a.historico || jsonb_build_array(jsonb_build_object('em', now(), 'texto', 'Resolvido na coleta do GEO'))
  where a.empresa_id = p_empresa and a.estado <> 'resolvido' and a.regra like 'GEO%'
    and not ((a.regra || '|' || a.entidade_id || '|' || a.metrica) = any (v_chaves));
  return cardinality(v_chaves);
end;
$$;

/** A detecção da mídia resolve o que ela não viu; o achado do GEO só se resolve na coleta do GEO ou pela pessoa. */
create function interno.geo_achado_fica() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.regra like 'GEO%' and new.estado = 'resolvido' and old.estado <> 'resolvido'
     and new.historico -> -1 ->> 'texto' = 'Resolvido sozinho: a regra deixou de valer' then
    return old;
  end if;
  return new;
end;
$$;
revoke all on function interno.geo_achado_fica() from public;
create trigger geo_achado_fica before update on public.achados
  for each row execute function interno.geo_achado_fica();

-- A leitura da IA dos achados é a da mídia (série de 14 dias da conta): o achado do GEO traz a evidência dele.
create or replace function public.ia_achados_para_ler(p_limite integer default 10)
returns table (achado uuid, empresa uuid)
language sql stable security definer set search_path = ''
as $$
  select a.id, a.empresa_id
  from public.achados a
  join public.conexoes c on c.empresa_id = a.empresa_id and c.fonte = 'meta_ads'
  where a.grupo = 'action' and a.estado in ('aberto', 'visto') and a.leitura is null and a.regra not like 'Q%'
    and a.regra not like 'GEO%'
    and c.estado in ('ativa', 'erro') and c.sincronizada_ate is not null
    and not exists (select 1 from public.regras_desligadas r where r.empresa_id = a.empresa_id and r.regra = a.regra)
  order by a.aberto_em
  limit p_limite;
$$;

-- ─── Quem chama ──────────────────────────────────────────────────────────────────────────────────────────────

revoke all on function public.geo_gravar_acoes(uuid, jsonb), public.geo_acoes_da_empresa(uuid), public.geo_mudar_acao(uuid, text),
  public.geo_registrar_achados(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.geo_acoes_da_empresa(uuid), public.geo_mudar_acao(uuid, text) to authenticated;
grant execute on function public.geo_gravar_acoes(uuid, jsonb), public.geo_registrar_achados(uuid, jsonb) to service_role;
