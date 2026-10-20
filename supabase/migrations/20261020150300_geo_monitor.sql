-- PD-117 a PD-121: Monitor de GEO/AEO de verdade. Onde a marca aparece quando alguém pergunta a uma IA (ChatGPT,
-- Gemini e o Google com IA), frente aos concorrentes, com as respostas reais dos apps compradas da DataForSEO.
--
--   geo_monitores      um por empresa: ligado, as IAs, a próxima coleta da agenda semanal
--   geo_marcas         a marca da empresa (uma) e os concorrentes, com apelidos e domínios (a extração acha por eles)
--   geo_temas          os temas das perguntas
--   geo_perguntas      o que se pergunta às IAs (sugerida pela IA, própria ou do CSV), ativa ou não
--   geo_rodadas        cada coleta (agenda ou "Rodar agora"): estado, custo e as recomendações
--   geo_respostas      uma pergunta numa IA numa rodada: a tarefa da DataForSEO, o texto, o caminho do bruto no Storage
--   geo_mencoes        quem a resposta cita (marca acompanhada ou outra), recomendada ou não, e o tom
--   geo_citacoes       as fontes da resposta (página e domínio) e de quem é o domínio
--
-- A tela lê pela sessão da pessoa (RLS por membro e funções que conferem quem ela é); mudar perguntas, marcas e a
-- agenda e pedir "Rodar agora" também, por funções que gravam evento. Coletar e extrair são do servidor, com a chave
-- secreta (`geo_*` de service_role). Sem posição média (PD-121): a menção não guarda a ordem em que a marca aparece.
-- Migration só aditiva (plano da reunião de 19/10, regra 4): tabelas, uma coluna com default e funções novas.

-- ─── Limite por espaço ───────────────────────────────────────────────────────────────────────────────────────

-- Perguntas ativas por espaço de trabalho, somando as empresas dele (PD-118). 25 perguntas × 4 IAs × 1 coleta por
-- semana ≈ US$ 1 por espaço por mês na DataForSEO (pesquisa de 2026-10-20).
alter table public.planos add column geo_perguntas integer not null default 25 check (geo_perguntas >= 0);

-- ─── Tabelas ─────────────────────────────────────────────────────────────────────────────────────────────────

create table public.geo_monitores (
  empresa_id uuid primary key references public.empresas (id) on delete cascade,
  -- Desligado: a agenda não coleta (o "Rodar agora" segue valendo).
  ativo boolean not null default true,
  -- chatgpt · gemini · google_resumo (visão geral de IA) · google_modo_ia
  motores text[] not null default array['chatgpt', 'gemini', 'google_resumo', 'google_modo_ia'],
  proxima_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check (cardinality(motores) between 1 and 4 and motores <@ array['chatgpt', 'gemini', 'google_resumo', 'google_modo_ia'])
);
create index geo_monitores_vencidos on public.geo_monitores (proxima_em) where ativo;

create table public.geo_marcas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  tipo text not null check (tipo in ('propria', 'concorrente')),
  nome text not null check (length(btrim(nome)) between 1 and 80),
  -- Outros jeitos de escrever o nome ("Escale", "Escale Biz"); a extração procura por todos.
  apelidos text[] not null default '{}' check (cardinality(apelidos) <= 10),
  -- Domínios sem www e sem caminho ("escale.biz"): citar uma página deles é a marca ser a fonte.
  dominios text[] not null default '{}' check (cardinality(dominios) <= 5),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create unique index geo_marcas_uma_propria on public.geo_marcas (empresa_id) where tipo = 'propria';
create unique index geo_marcas_nome on public.geo_marcas (empresa_id, lower(nome));

create table public.geo_temas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  nome text not null check (length(btrim(nome)) between 1 and 80),
  criado_em timestamptz not null default now()
);
create unique index geo_temas_nome on public.geo_temas (empresa_id, lower(nome));

create table public.geo_perguntas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  tema_id uuid references public.geo_temas (id) on delete set null,
  texto text not null check (length(btrim(texto)) between 5 and 300),
  origem text not null check (origem in ('sugerida', 'propria', 'csv')),
  ativa boolean not null default true,
  criado_por uuid references public.pessoas (id) on delete set null,
  criado_em timestamptz not null default now()
);
create unique index geo_perguntas_texto on public.geo_perguntas (empresa_id, lower(btrim(texto)));
create index geo_perguntas_ativas on public.geo_perguntas (empresa_id) where ativa;

create table public.geo_rodadas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  por text not null check (por in ('agenda', 'pessoa')),
  pessoa_id uuid references public.pessoas (id) on delete set null,
  -- pedida → coletando (tarefas na fila da DataForSEO) → analisando (falta a recomendação) → pronta · erro
  estado text not null default 'pedida' check (estado in ('pedida', 'coletando', 'analisando', 'pronta', 'erro')),
  erro text check (erro is null or length(erro) <= 200),
  -- Quanto a coleta e a IA custaram por dentro (US$; PD-119 · plano, regra 7). A tela não mostra.
  custo_coleta_usd numeric(12, 6) not null default 0,
  custo_ia_usd numeric(12, 6) not null default 0,
  -- [{titulo, porque, acao}] da IA, quando ela escreve (PD-121); sem IA, a API deriva das métricas.
  recomendacoes jsonb,
  criada_em timestamptz not null default now(),
  coleta_em timestamptz,
  concluida_em timestamptz
);
create index geo_rodadas_da_empresa on public.geo_rodadas (empresa_id, criada_em desc);
create index geo_rodadas_abertas on public.geo_rodadas (estado) where estado in ('pedida', 'coletando', 'analisando');

create table public.geo_respostas (
  id uuid primary key default gen_random_uuid(),
  rodada_id uuid not null references public.geo_rodadas (id) on delete cascade,
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  -- O histórico sobrevive à pergunta excluída, com o texto daquele dia.
  pergunta_id uuid references public.geo_perguntas (id) on delete set null,
  pergunta text not null,
  tema text,
  motor text not null check (motor in ('chatgpt', 'gemini', 'google_resumo', 'google_modo_ia')),
  -- preparada (vai à fila) → aguardando (na fila da DataForSEO) → recebida (texto e fontes) → extraida · sem_resposta
  -- (o Google não mostrou IA para a pergunta) · erro
  estado text not null default 'preparada'
    check (estado in ('preparada', 'aguardando', 'recebida', 'extraida', 'sem_resposta', 'erro')),
  tarefa text,
  -- Quando foi pedida à fila e a última vez que a API perguntou por ela (o retorno pode não chegar).
  preparada_em timestamptz not null default now(),
  enviada_em timestamptz,
  consultada_em timestamptz,
  recebida_em timestamptz,
  -- A resposta em markdown, para a tela mostrar; o JSON inteiro da DataForSEO fica no Storage (`bruto`).
  texto text check (texto is null or length(texto) <= 40000),
  bruto text,
  modelo text,
  custo_usd numeric(12, 6) not null default 0,
  -- A versão do extrator que leu (reprocessar = voltar a 'recebida' as de versão antiga · PD-120).
  extrator text,
  extraida_em timestamptz,
  erro text check (erro is null or length(erro) <= 200)
);
create unique index geo_respostas_tarefa on public.geo_respostas (tarefa) where tarefa is not null;
create unique index geo_respostas_uma_por_rodada on public.geo_respostas (rodada_id, pergunta_id, motor) where pergunta_id is not null;
create index geo_respostas_da_empresa on public.geo_respostas (empresa_id, preparada_em desc);
create index geo_respostas_abertas on public.geo_respostas (estado, preparada_em) where estado in ('preparada', 'aguardando', 'recebida');

create table public.geo_mencoes (
  id bigint generated always as identity primary key,
  resposta_id uuid not null references public.geo_respostas (id) on delete cascade,
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  -- Nulo: uma marca que a empresa não acompanha (a tela sugere acompanhar).
  marca_id uuid references public.geo_marcas (id) on delete set null,
  nome text not null check (length(nome) between 1 and 120),
  recomendada boolean not null default false,
  tom text not null default 'neutro' check (tom in ('positivo', 'neutro', 'negativo')),
  trecho text check (trecho is null or length(trecho) <= 400)
);
create index geo_mencoes_da_resposta on public.geo_mencoes (resposta_id);
create index geo_mencoes_da_empresa on public.geo_mencoes (empresa_id, marca_id);

create table public.geo_citacoes (
  id bigint generated always as identity primary key,
  resposta_id uuid not null references public.geo_respostas (id) on delete cascade,
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  url text not null check (length(url) <= 2000),
  dominio text not null check (length(dominio) <= 255),
  titulo text check (titulo is null or length(titulo) <= 300),
  -- O domínio é de uma marca acompanhada (a da empresa: "você é a fonte").
  marca_id uuid references public.geo_marcas (id) on delete set null
);
create index geo_citacoes_da_resposta on public.geo_citacoes (resposta_id);
create index geo_citacoes_da_empresa on public.geo_citacoes (empresa_id, dominio);

alter table public.geo_monitores enable row level security;
alter table public.geo_marcas enable row level security;
alter table public.geo_temas enable row level security;
alter table public.geo_perguntas enable row level security;
alter table public.geo_rodadas enable row level security;
alter table public.geo_respostas enable row level security;
alter table public.geo_mencoes enable row level security;
alter table public.geo_citacoes enable row level security;
revoke all on public.geo_monitores, public.geo_marcas, public.geo_temas, public.geo_perguntas, public.geo_rodadas,
  public.geo_respostas, public.geo_mencoes, public.geo_citacoes from public, anon, authenticated;
grant select on public.geo_monitores, public.geo_marcas, public.geo_temas, public.geo_perguntas, public.geo_rodadas,
  public.geo_respostas, public.geo_mencoes, public.geo_citacoes to authenticated;
create policy geo_monitores_leitura on public.geo_monitores for select to authenticated using (interno.e_membro(empresa_id));
create policy geo_marcas_leitura on public.geo_marcas for select to authenticated using (interno.e_membro(empresa_id));
create policy geo_temas_leitura on public.geo_temas for select to authenticated using (interno.e_membro(empresa_id));
create policy geo_perguntas_leitura on public.geo_perguntas for select to authenticated using (interno.e_membro(empresa_id));
create policy geo_rodadas_leitura on public.geo_rodadas for select to authenticated using (interno.e_membro(empresa_id));
create policy geo_respostas_leitura on public.geo_respostas for select to authenticated using (interno.e_membro(empresa_id));
create policy geo_mencoes_leitura on public.geo_mencoes for select to authenticated using (interno.e_membro(empresa_id));
create policy geo_citacoes_leitura on public.geo_citacoes for select to authenticated using (interno.e_membro(empresa_id));

-- ─── Regras ──────────────────────────────────────────────────────────────────────────────────────────────────

/** A próxima segunda às 8h de Brasília depois de `p_de` (a agenda semanal · PD-119). */
create function interno.geo_proxima_coleta(p_de timestamptz) returns timestamptz
language sql immutable set search_path = ''
as $$
  select ((date_trunc('week', p_de at time zone 'America/Sao_Paulo') + interval '7 days 8 hours') at time zone 'America/Sao_Paulo')
$$;

/** Domínio limpo: minúsculo, sem protocolo, www, caminho ou porta. Nulo quando não parece domínio. */
create function interno.geo_dominio(p_texto text) returns text
language sql immutable set search_path = ''
as $$
  select case when d ~ '^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$' then d end
  from (select regexp_replace(regexp_replace(lower(btrim(coalesce(p_texto, ''))), '^[a-z]+://', ''), '^www\.|[/:?#].*$', '', 'g') as d) x
$$;

/** Perguntas ativas no espaço da empresa (todas as empresas dele, menos as arquivadas) e o limite do plano. */
create function interno.geo_uso_do_espaco(p_empresa uuid) returns table (usadas integer, limite integer)
language sql stable security definer set search_path = ''
as $$
  select (select count(*)::integer from public.geo_perguntas q join public.empresas e2 on e2.id = q.empresa_id
          where e2.espaco_id = e.espaco_id and e2.arquivada_em is null and q.ativa),
         pl.geo_perguntas
  from public.empresas e join public.espacos s on s.id = e.espaco_id join public.planos pl on pl.id = s.plano_id
  where e.id = p_empresa
$$;

/** O monitor da empresa, criado na primeira vez, com a primeira coleta da agenda na segunda seguinte. */
create function interno.geo_monitor(p_empresa uuid) returns public.geo_monitores
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v public.geo_monitores;
begin
  insert into public.geo_monitores (empresa_id, proxima_em) values (p_empresa, interno.geo_proxima_coleta(now()))
    on conflict (empresa_id) do nothing;
  select * into v from public.geo_monitores where empresa_id = p_empresa;
  return v;
end;
$$;

/** A marca da empresa, criada com o nome e o site dela na primeira leitura. */
create function interno.geo_marca_propria(p_empresa uuid) returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_id uuid;
  v_empresa public.empresas;
begin
  select id into v_id from public.geo_marcas where empresa_id = p_empresa and tipo = 'propria';
  if v_id is not null then
    return v_id;
  end if;
  select * into v_empresa from public.empresas where id = p_empresa;
  insert into public.geo_marcas (empresa_id, tipo, nome, dominios)
    values (p_empresa, 'propria', left(btrim(v_empresa.nome), 80),
            coalesce(array_remove(array[interno.geo_dominio(v_empresa.site)], null), '{}'))
    on conflict do nothing
    returning id into v_id;
  if v_id is null then
    select id into v_id from public.geo_marcas where empresa_id = p_empresa and tipo = 'propria';
  end if;
  return v_id;
end;
$$;

/** Rodada aberta, ou pedida nas últimas 24 horas, impede outro "Rodar agora". Devolve quando pode de novo. */
create function interno.geo_pode_rodar_em(p_empresa uuid) returns timestamptz
language sql stable security definer set search_path = ''
as $$
  select case
    when exists (select 1 from public.geo_rodadas r where r.empresa_id = p_empresa and r.estado in ('pedida', 'coletando')) then null
    else greatest(now(), coalesce((select max(r.criada_em) + interval '24 hours' from public.geo_rodadas r
                                   where r.empresa_id = p_empresa and r.por = 'pessoa'), now()))
  end
$$;

revoke all on function interno.geo_proxima_coleta(timestamptz), interno.geo_dominio(text), interno.geo_uso_do_espaco(uuid),
  interno.geo_monitor(uuid), interno.geo_marca_propria(uuid), interno.geo_pode_rodar_em(uuid) from public;

-- ─── Leitura (sessão da pessoa) ──────────────────────────────────────────────────────────────────────────────

-- A configuração do monitor: IAs e agenda, marcas, temas, perguntas, o limite do espaço e as últimas rodadas.
create function public.geo_da_empresa(p_empresa uuid)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_monitor public.geo_monitores;
  v_uso record;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  v_monitor := interno.geo_monitor(p_empresa);
  perform interno.geo_marca_propria(p_empresa);
  select * into v_uso from interno.geo_uso_do_espaco(p_empresa);
  return jsonb_build_object(
    'monitor', jsonb_build_object('ativo', v_monitor.ativo, 'motores', to_jsonb(v_monitor.motores), 'proximaEm', v_monitor.proxima_em),
    'limite', jsonb_build_object('usadas', v_uso.usadas, 'limite', v_uso.limite),
    'podeRodarEm', interno.geo_pode_rodar_em(p_empresa),
    'marcas', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'tipo', m.tipo, 'nome', m.nome, 'apelidos', to_jsonb(m.apelidos),
                                                            'dominios', to_jsonb(m.dominios)) order by m.tipo desc, m.criado_em)
                        from public.geo_marcas m where m.empresa_id = p_empresa), '[]'::jsonb),
    'temas', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'nome', t.nome) order by t.criado_em)
                       from public.geo_temas t where t.empresa_id = p_empresa), '[]'::jsonb),
    'perguntas', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'tema', q.tema_id, 'texto', q.texto, 'origem', q.origem,
                                                               'ativa', q.ativa, 'criadaEm', q.criado_em) order by q.criado_em)
                           from public.geo_perguntas q where q.empresa_id = p_empresa), '[]'::jsonb),
    'rodadas', coalesce((select jsonb_agg(x.r order by x.criada_em desc) from (
                           select r.criada_em, jsonb_build_object(
                             'id', r.id, 'por', r.por, 'estado', r.estado, 'erro', r.erro, 'criadaEm', r.criada_em,
                             'concluidaEm', r.concluida_em,
                             'respostas', (select count(*) from public.geo_respostas a where a.rodada_id = r.id),
                             'prontas', (select count(*) from public.geo_respostas a where a.rodada_id = r.id
                                         and a.estado in ('extraida', 'sem_resposta', 'erro'))) as r
                           from public.geo_rodadas r where r.empresa_id = p_empresa order by r.criada_em desc limit 12) x), '[]'::jsonb)
  );
end;
$$;

-- As respostas das últimas rodadas com resultado (sem o texto): quem aparece em cada uma e as fontes. A API calcula as
-- métricas daqui (server/geo/metricas.ts).
create function interno.geo_resultados(p_empresa uuid, p_rodadas integer)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', r.id, 'por', r.por, 'estado', r.estado, 'criadaEm', r.criada_em, 'concluidaEm', r.concluida_em,
      'recomendacoes', r.recomendacoes,
      'respostas', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', a.id, 'pergunta', a.pergunta_id, 'texto', a.pergunta, 'tema', a.tema, 'motor', a.motor, 'estado', a.estado,
          'mencoes', coalesce((select jsonb_agg(jsonb_build_object('marca', m.marca_id, 'nome', m.nome, 'recomendada', m.recomendada,
                                                                   'tom', m.tom) order by m.id)
                               from public.geo_mencoes m where m.resposta_id = a.id), '[]'::jsonb),
          'citacoes', coalesce((select jsonb_agg(jsonb_build_object('url', c.url, 'dominio', c.dominio, 'titulo', c.titulo,
                                                                    'marca', c.marca_id) order by c.id)
                                from public.geo_citacoes c where c.resposta_id = a.id), '[]'::jsonb)
        ) order by a.pergunta, a.motor)
        from public.geo_respostas a where a.rodada_id = r.id), '[]'::jsonb)
    ) order by r.criada_em)
    from (select * from public.geo_rodadas r0
          where r0.empresa_id = p_empresa and r0.estado in ('coletando', 'analisando', 'pronta')
          order by r0.criada_em desc limit greatest(1, least(coalesce(p_rodadas, 12), 26))) r
  ), '[]'::jsonb)
$$;
revoke all on function interno.geo_resultados(uuid, integer) from public;

create function public.geo_resultados(p_empresa uuid, p_rodadas integer default 12)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return interno.geo_resultados(p_empresa, p_rodadas);
end;
$$;

-- Uma resposta com o texto, para a pessoa ler o que a IA disse.
create function public.geo_resposta(p_resposta uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  a public.geo_respostas;
begin
  select * into a from public.geo_respostas where id = p_resposta;
  if a.id is null or not interno.e_membro(a.empresa_id) then
    raise exception 'nao_encontrado';
  end if;
  return jsonb_build_object(
    'id', a.id, 'rodada', a.rodada_id, 'pergunta', a.pergunta, 'tema', a.tema, 'motor', a.motor, 'estado', a.estado,
    'texto', a.texto, 'modelo', a.modelo, 'recebidaEm', a.recebida_em,
    'mencoes', coalesce((select jsonb_agg(jsonb_build_object('marca', m.marca_id, 'nome', m.nome, 'recomendada', m.recomendada,
                                                             'tom', m.tom, 'trecho', m.trecho) order by m.id)
                         from public.geo_mencoes m where m.resposta_id = a.id), '[]'::jsonb),
    'citacoes', coalesce((select jsonb_agg(jsonb_build_object('url', c.url, 'dominio', c.dominio, 'titulo', c.titulo, 'marca', c.marca_id)
                                           order by c.id)
                          from public.geo_citacoes c where c.resposta_id = a.id), '[]'::jsonb)
  );
end;
$$;

-- ─── Escrita (sessão da pessoa, qualquer membro) ─────────────────────────────────────────────────────────────

-- Adiciona perguntas (sugeridas, próprias ou do CSV), com o tema pelo nome (criado se não existe). Tudo ou nada: passar
-- do limite do espaço recusa o lote inteiro. Repetida (mesmo texto) não entra e não conta.
create function public.geo_adicionar_perguntas(p_empresa uuid, p_itens jsonb)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_espaco uuid;
  v_item jsonb;
  v_texto text;
  v_tema text;
  v_tema_id uuid;
  v_origem text;
  v_novas integer := 0;
  v_repetidas integer := 0;
  v_uso record;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if jsonb_typeof(p_itens) is distinct from 'array' or jsonb_array_length(p_itens) = 0 or jsonb_array_length(p_itens) > 200 then
    raise exception 'dados_invalidos';
  end if;
  select espaco_id into v_espaco from public.empresas where id = p_empresa;
  -- Trava o espaço: duas abas adicionando ao mesmo tempo não passam juntas do limite.
  perform 1 from public.espacos where id = v_espaco for update;

  for v_item in select * from jsonb_array_elements(p_itens) loop
    v_texto := regexp_replace(btrim(coalesce(v_item ->> 'texto', '')), '\s+', ' ', 'g');
    v_tema := nullif(regexp_replace(btrim(coalesce(v_item ->> 'tema', '')), '\s+', ' ', 'g'), '');
    v_origem := coalesce(v_item ->> 'origem', 'propria');
    if length(v_texto) not between 5 and 300 or v_origem not in ('sugerida', 'propria', 'csv') or length(coalesce(v_tema, '')) > 80 then
      raise exception 'dados_invalidos';
    end if;
    if exists (select 1 from public.geo_perguntas where empresa_id = p_empresa and lower(btrim(texto)) = lower(v_texto)) then
      v_repetidas := v_repetidas + 1;
      continue;
    end if;
    v_tema_id := null;
    if v_tema is not null then
      select id into v_tema_id from public.geo_temas where empresa_id = p_empresa and lower(nome) = lower(v_tema);
      if v_tema_id is null then
        if (select count(*) from public.geo_temas where empresa_id = p_empresa) >= 20 then
          raise exception 'limite_temas';
        end if;
        insert into public.geo_temas (empresa_id, nome) values (p_empresa, v_tema) returning id into v_tema_id;
      end if;
    end if;
    insert into public.geo_perguntas (empresa_id, tema_id, texto, origem, criado_por)
      values (p_empresa, v_tema_id, v_texto, v_origem, (select auth.uid()));
    v_novas := v_novas + 1;
  end loop;

  select * into v_uso from interno.geo_uso_do_espaco(p_empresa);
  if v_uso.usadas > v_uso.limite then
    raise exception 'limite_perguntas';
  end if;
  perform interno.geo_monitor(p_empresa);
  perform interno.geo_marca_propria(p_empresa);
  if v_novas > 0 then
    perform interno.registrar(v_espaco, p_empresa, 'geo.perguntas', jsonb_build_object('adicionadas', v_novas));
  end if;
  return jsonb_build_object('adicionadas', v_novas, 'repetidas', v_repetidas);
end;
$$;

-- Liga ou desliga uma pergunta e troca o tema dela (`p_tema` nulo tira do tema). Ligar confere o limite.
create function public.geo_mudar_pergunta(p_pergunta uuid, p_ativa boolean, p_tema uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  q public.geo_perguntas;
  v_uso record;
begin
  select * into q from public.geo_perguntas where id = p_pergunta;
  if q.id is null or not interno.e_membro(q.empresa_id) then
    raise exception 'nao_encontrado';
  end if;
  if p_ativa is null or (p_tema is not null and not exists (select 1 from public.geo_temas where id = p_tema and empresa_id = q.empresa_id)) then
    raise exception 'dados_invalidos';
  end if;
  perform 1 from public.espacos s join public.empresas e on e.espaco_id = s.id where e.id = q.empresa_id for update of s;
  update public.geo_perguntas set ativa = p_ativa, tema_id = p_tema where id = p_pergunta;
  select * into v_uso from interno.geo_uso_do_espaco(q.empresa_id);
  if p_ativa and not q.ativa and v_uso.usadas > v_uso.limite then
    raise exception 'limite_perguntas';
  end if;
end;
$$;

create function public.geo_excluir_pergunta(p_pergunta uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  q public.geo_perguntas;
begin
  select * into q from public.geo_perguntas where id = p_pergunta;
  if q.id is null or not interno.e_membro(q.empresa_id) then
    raise exception 'nao_encontrado';
  end if;
  delete from public.geo_perguntas where id = p_pergunta;
  perform interno.registrar((select espaco_id from public.empresas where id = q.empresa_id), q.empresa_id, 'geo.pergunta_excluida',
    jsonb_build_object('texto', q.texto));
end;
$$;

-- Renomeia um tema (ou, com `p_nome` nulo, exclui o tema e as perguntas dele, como no Ubersuggest).
create function public.geo_mudar_tema(p_tema uuid, p_nome text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  t public.geo_temas;
  v_nome text := nullif(regexp_replace(btrim(coalesce(p_nome, '')), '\s+', ' ', 'g'), '');
begin
  select * into t from public.geo_temas where id = p_tema;
  if t.id is null or not interno.e_membro(t.empresa_id) then
    raise exception 'nao_encontrado';
  end if;
  if v_nome is null then
    delete from public.geo_perguntas where tema_id = p_tema;
    delete from public.geo_temas where id = p_tema;
    return;
  end if;
  if length(v_nome) > 80 then
    raise exception 'dados_invalidos';
  end if;
  if exists (select 1 from public.geo_temas where empresa_id = t.empresa_id and lower(nome) = lower(v_nome) and id <> p_tema) then
    raise exception 'ja_registrada';
  end if;
  update public.geo_temas set nome = v_nome where id = p_tema;
end;
$$;

-- Cria ou muda uma marca acompanhada (`p_marca` nulo cria um concorrente). A da empresa muda, mas não sai nem vira
-- concorrente; até 10 concorrentes.
create function public.geo_salvar_marca(p_empresa uuid, p_marca uuid, p_nome text, p_apelidos text[], p_dominios text[])
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_nome text := regexp_replace(btrim(coalesce(p_nome, '')), '\s+', ' ', 'g');
  v_apelidos text[];
  v_dominios text[];
  v_id uuid;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  select coalesce(array_agg(distinct a) filter (where a <> '' and lower(a) <> lower(v_nome)), '{}') into v_apelidos
    from unnest(coalesce(p_apelidos, '{}')) x, lateral (select left(regexp_replace(btrim(x), '\s+', ' ', 'g'), 80) as a) y;
  select coalesce(array_agg(distinct d) filter (where d is not null), '{}') into v_dominios
    from unnest(coalesce(p_dominios, '{}')) x, lateral (select interno.geo_dominio(x) as d) y;
  if length(v_nome) not between 1 and 80 or cardinality(v_apelidos) > 10 or cardinality(v_dominios) > 5
     or cardinality(v_dominios) <> (select count(*) from unnest(coalesce(p_dominios, '{}')) x where btrim(x) <> '') then
    raise exception 'dados_invalidos';
  end if;
  if exists (select 1 from public.geo_marcas where empresa_id = p_empresa and lower(nome) = lower(v_nome) and id is distinct from p_marca) then
    raise exception 'ja_registrada';
  end if;
  if p_marca is null then
    perform interno.geo_marca_propria(p_empresa);
    if (select count(*) from public.geo_marcas where empresa_id = p_empresa and tipo = 'concorrente') >= 10 then
      raise exception 'limite_concorrentes';
    end if;
    insert into public.geo_marcas (empresa_id, tipo, nome, apelidos, dominios)
      values (p_empresa, 'concorrente', v_nome, v_apelidos, v_dominios) returning id into v_id;
  else
    update public.geo_marcas set nome = v_nome, apelidos = v_apelidos, dominios = v_dominios, atualizado_em = now()
      where id = p_marca and empresa_id = p_empresa returning id into v_id;
    if v_id is null then
      raise exception 'nao_encontrado';
    end if;
  end if;
  -- As menções e citações que a marca acompanhada passa a reconhecer: a próxima extração liga pelo nome e domínio.
  return v_id;
end;
$$;

create function public.geo_excluir_marca(p_marca uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  m public.geo_marcas;
begin
  select * into m from public.geo_marcas where id = p_marca;
  if m.id is null or not interno.e_membro(m.empresa_id) then
    raise exception 'nao_encontrado';
  end if;
  if m.tipo = 'propria' then
    raise exception 'dados_invalidos';
  end if;
  delete from public.geo_marcas where id = p_marca;
end;
$$;

-- Liga ou desliga a agenda semanal e escolhe as IAs.
create function public.geo_configurar(p_empresa uuid, p_ativo boolean, p_motores text[])
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v public.geo_monitores;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_ativo is null or p_motores is null or cardinality(p_motores) not between 1 and 4
     or not (p_motores <@ array['chatgpt', 'gemini', 'google_resumo', 'google_modo_ia']) then
    raise exception 'dados_invalidos';
  end if;
  v := interno.geo_monitor(p_empresa);
  update public.geo_monitores
    set ativo = p_ativo, motores = (select array_agg(distinct x order by x) from unnest(p_motores) x),
        proxima_em = case when p_ativo and (not v.ativo or v.proxima_em is null) then interno.geo_proxima_coleta(now()) else proxima_em end,
        atualizado_em = now()
    where empresa_id = p_empresa;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'geo.configurado',
    jsonb_build_object('ativo', p_ativo, 'motores', to_jsonb(p_motores)));
end;
$$;

-- "Rodar agora": uma rodada pedida pela pessoa, uma vez a cada 24 horas por empresa e nunca com outra coletando. O
-- servidor manda as tarefas logo depois (`geo_rodadas_para_enviar`).
create function public.geo_pedir_rodada(p_empresa uuid)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_pode timestamptz;
  v_id uuid;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  perform 1 from public.empresas where id = p_empresa for update;
  if not exists (select 1 from public.geo_perguntas where empresa_id = p_empresa and ativa) then
    raise exception 'sem_perguntas';
  end if;
  v_pode := interno.geo_pode_rodar_em(p_empresa);
  if v_pode is null then
    raise exception 'ja_aberto';
  end if;
  if v_pode > now() then
    raise exception 'rodada_recente';
  end if;
  perform interno.geo_monitor(p_empresa);
  insert into public.geo_rodadas (empresa_id, por, pessoa_id) values (p_empresa, 'pessoa', (select auth.uid())) returning id into v_id;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'geo.rodada_pedida',
    jsonb_build_object('rodada', v_id));
  return v_id;
end;
$$;

-- ─── Coleta e extração (servidor, chave secreta) ─────────────────────────────────────────────────────────────

-- O que mandar à fila: abre as rodadas da agenda que venceram (e marca a próxima segunda), prepara uma resposta por
-- pergunta ativa × IA das rodadas pedidas e devolve as respostas a enviar, inclusive as preparadas há mais de 15
-- minutos que não chegaram à fila (a função caiu no meio). Fecha também o que passou do prazo: resposta na fila há mais
-- de 24 horas vira erro, e a rodada sem resposta aberta segue para a análise.
create function public.geo_rodadas_para_enviar(p_limite integer default 200)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v record;
  v_out jsonb;
begin
  update public.geo_respostas set estado = 'erro', erro = 'sem_retorno'
    where estado = 'aguardando' and enviada_em < now() - interval '24 hours';
  perform interno.geo_fechar_coletas();

  -- Agenda: monitor ligado, vencido, de empresa ativa e com pergunta ativa; nunca duas rodadas abertas.
  for v in
    update public.geo_monitores g set proxima_em = interno.geo_proxima_coleta(now()), atualizado_em = now()
    from public.empresas e
    where e.id = g.empresa_id and g.ativo and g.proxima_em <= now() and e.arquivada_em is null
    returning g.empresa_id
  loop
    if exists (select 1 from public.geo_perguntas where empresa_id = v.empresa_id and ativa)
       and not exists (select 1 from public.geo_rodadas where empresa_id = v.empresa_id and estado in ('pedida', 'coletando')) then
      insert into public.geo_rodadas (empresa_id, por) values (v.empresa_id, 'agenda');
    end if;
  end loop;

  for v in
    select r.id, r.empresa_id from public.geo_rodadas r where r.estado = 'pedida' order by r.criada_em for update skip locked
  loop
    insert into public.geo_respostas (rodada_id, empresa_id, pergunta_id, pergunta, tema, motor)
      select v.id, v.empresa_id, q.id, q.texto, t.nome, m.motor
      from public.geo_perguntas q
      left join public.geo_temas t on t.id = q.tema_id
      cross join lateral unnest((select g.motores from public.geo_monitores g where g.empresa_id = v.empresa_id)) as m(motor)
      where q.empresa_id = v.empresa_id and q.ativa
      on conflict do nothing;
    update public.geo_rodadas set estado = case when exists (select 1 from public.geo_respostas where rodada_id = v.id) then 'coletando' else 'erro' end,
                                  erro = case when exists (select 1 from public.geo_respostas where rodada_id = v.id) then null else 'sem_perguntas' end,
                                  coleta_em = now()
      where id = v.id;
  end loop;

  with fila as (
    select a.id from public.geo_respostas a
    where a.estado = 'preparada' and (a.consultada_em is null or a.consultada_em < now() - interval '15 minutes')
    order by a.preparada_em
    limit greatest(1, least(coalesce(p_limite, 200), 1000))
    for update skip locked
  ), marcadas as (
    -- `consultada_em` marca a entrega ao servidor: a mesma resposta só volta se ele não registrou o envio em 15 minutos.
    update public.geo_respostas a set consultada_em = now() from fila where a.id = fila.id
    returning a.id, a.empresa_id, a.rodada_id, a.motor, a.pergunta
  )
  select coalesce(jsonb_agg(jsonb_build_object('resposta', id, 'empresa', empresa_id, 'rodada', rodada_id, 'motor', motor, 'pergunta', pergunta)), '[]'::jsonb)
    into v_out from marcadas;
  return v_out;
end;
$$;

-- Rodada sem resposta preparada, na fila ou por extrair segue para a análise (a recomendação).
create function interno.geo_fechar_coletas() returns void
language sql volatile security definer set search_path = ''
as $$
  update public.geo_rodadas r set estado = 'analisando'
  where r.estado = 'coletando'
    and not exists (select 1 from public.geo_respostas a where a.rodada_id = r.id and a.estado in ('preparada', 'aguardando', 'recebida'));
$$;
revoke all on function interno.geo_fechar_coletas() from public;

-- O resultado do envio de cada resposta: a tarefa e o custo, ou o erro (`p_itens`: [{resposta, tarefa, custo, erro}]).
create function public.geo_registrar_envio(p_itens jsonb)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v jsonb;
begin
  for v in select * from jsonb_array_elements(coalesce(p_itens, '[]'::jsonb)) loop
    if v ->> 'tarefa' is not null then
      update public.geo_respostas
        set estado = 'aguardando', tarefa = v ->> 'tarefa', enviada_em = now(), custo_usd = coalesce((v ->> 'custo')::numeric, 0)
        where id = (v ->> 'resposta')::uuid and estado = 'preparada';
    else
      update public.geo_respostas set estado = 'erro', erro = left(coalesce(v ->> 'erro', 'envio'), 200)
        where id = (v ->> 'resposta')::uuid and estado = 'preparada';
    end if;
  end loop;
  update public.geo_rodadas r set custo_coleta_usd = (select coalesce(sum(a.custo_usd), 0) from public.geo_respostas a where a.rodada_id = r.id)
    where r.id in (select a.rodada_id from public.geo_respostas a where a.id in (select (x ->> 'resposta')::uuid from jsonb_array_elements(coalesce(p_itens, '[]'::jsonb)) x));
  perform interno.geo_fechar_coletas();
end;
$$;

-- Uma resposta para buscar na DataForSEO (o retorno chegou, ou a varredura das que demoram).
create function public.geo_resposta_na_fila(p_resposta uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('resposta', a.id, 'empresa', a.empresa_id, 'rodada', a.rodada_id, 'motor', a.motor, 'tarefa', a.tarefa, 'estado', a.estado)
  from public.geo_respostas a where a.id = p_resposta
$$;

-- As que estão na fila há mais de 50 minutos (a fila padrão devolve em até 45) e não foram consultadas na última meia
-- hora: o retorno pode ter se perdido.
create function public.geo_respostas_atrasadas(p_limite integer default 50)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_out jsonb;
begin
  with x as (
    select a.id from public.geo_respostas a
    where a.estado = 'aguardando' and a.enviada_em < now() - interval '50 minutes'
      and (a.consultada_em is null or a.consultada_em < now() - interval '30 minutes')
    order by a.enviada_em limit greatest(1, least(coalesce(p_limite, 50), 200))
    for update skip locked
  ), m as (
    update public.geo_respostas a set consultada_em = now() from x where a.id = x.id
    returning a.id, a.empresa_id, a.rodada_id, a.motor, a.tarefa
  )
  select coalesce(jsonb_agg(jsonb_build_object('resposta', id, 'empresa', empresa_id, 'rodada', rodada_id, 'motor', motor, 'tarefa', tarefa)), '[]'::jsonb)
    into v_out from m;
  return v_out;
end;
$$;

-- Grava a resposta que chegou: o texto, o caminho do bruto no Storage, o modelo e as fontes (com a marca do domínio).
-- Sem texto (o Google não mostrou IA para a pergunta), vira 'sem_resposta'. Só muda resposta que ainda está na fila.
create function public.geo_gravar_resposta(p_resposta uuid, p_texto text, p_bruto text, p_modelo text, p_custo numeric, p_citacoes jsonb)
returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  a public.geo_respostas;
  v jsonb;
  v_dominio text;
begin
  select * into a from public.geo_respostas where id = p_resposta for update;
  if a.id is null or a.estado not in ('aguardando', 'preparada') then
    return false;
  end if;
  update public.geo_respostas
    set estado = case when nullif(btrim(coalesce(p_texto, '')), '') is null then 'sem_resposta' else 'recebida' end,
        texto = left(nullif(btrim(coalesce(p_texto, '')), ''), 40000), bruto = p_bruto, modelo = left(p_modelo, 80),
        custo_usd = case when coalesce(p_custo, 0) > 0 then p_custo else custo_usd end, recebida_em = now()
    where id = p_resposta;
  delete from public.geo_citacoes where resposta_id = p_resposta;
  for v in select * from jsonb_array_elements(coalesce(p_citacoes, '[]'::jsonb)) limit 60 loop
    v_dominio := interno.geo_dominio(v ->> 'url');
    continue when v_dominio is null or length(v ->> 'url') > 2000;
    insert into public.geo_citacoes (resposta_id, empresa_id, url, dominio, titulo, marca_id)
      values (p_resposta, a.empresa_id, v ->> 'url', v_dominio, left(nullif(btrim(v ->> 'titulo'), ''), 300),
              (select m.id from public.geo_marcas m where m.empresa_id = a.empresa_id
                 and exists (select 1 from unnest(m.dominios) d where v_dominio = d or v_dominio like '%.' || d)
               order by (m.tipo = 'propria') desc limit 1));
  end loop;
  perform interno.geo_fechar_coletas();
  return true;
end;
$$;

-- A tarefa falhou na DataForSEO (ou o retorno veio com erro).
create function public.geo_falhar_resposta(p_resposta uuid, p_erro text)
returns void
language sql volatile security definer set search_path = ''
as $$
  update public.geo_respostas set estado = 'erro', erro = left(coalesce(p_erro, 'erro'), 200)
    where id = p_resposta and estado in ('preparada', 'aguardando');
  select interno.geo_fechar_coletas();
$$;

-- As respostas recebidas, para extrair: a pergunta, o texto, as fontes e as marcas acompanhadas da empresa.
create function public.geo_respostas_para_extrair(p_limite integer default 20)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(x.j), '[]'::jsonb) from (
    select jsonb_build_object(
      'resposta', a.id, 'empresa', a.empresa_id, 'rodada', a.rodada_id, 'motor', a.motor, 'pergunta', a.pergunta, 'texto', a.texto,
      'citacoes', coalesce((select jsonb_agg(jsonb_build_object('url', c.url, 'dominio', c.dominio, 'marca', c.marca_id)) from public.geo_citacoes c
                            where c.resposta_id = a.id), '[]'::jsonb),
      'marcas', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'tipo', m.tipo, 'nome', m.nome, 'apelidos', to_jsonb(m.apelidos),
                                                              'dominios', to_jsonb(m.dominios)))
                          from public.geo_marcas m where m.empresa_id = a.empresa_id), '[]'::jsonb)
    ) as j
    from public.geo_respostas a
    where a.estado = 'recebida'
    order by a.recebida_em
    limit greatest(1, least(coalesce(p_limite, 20), 100))
  ) x
$$;

-- Grava a extração: troca as menções da resposta (`p_mencoes`: [{marca?, nome, recomendada, tom, trecho}]), marca a
-- versão do extrator e soma o custo da IA à rodada. Marca de outra empresa não entra.
create function public.geo_gravar_extracao(p_resposta uuid, p_extrator text, p_mencoes jsonb, p_custo_ia numeric)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  a public.geo_respostas;
  v jsonb;
begin
  select * into a from public.geo_respostas where id = p_resposta for update;
  if a.id is null or a.estado not in ('recebida', 'extraida') or nullif(btrim(coalesce(p_extrator, '')), '') is null then
    raise exception 'dados_invalidos';
  end if;
  delete from public.geo_mencoes where resposta_id = p_resposta;
  for v in select * from jsonb_array_elements(coalesce(p_mencoes, '[]'::jsonb)) limit 40 loop
    continue when nullif(btrim(coalesce(v ->> 'nome', '')), '') is null;
    insert into public.geo_mencoes (resposta_id, empresa_id, marca_id, nome, recomendada, tom, trecho)
      values (p_resposta, a.empresa_id,
              (select m.id from public.geo_marcas m where m.empresa_id = a.empresa_id and m.id::text = v ->> 'marca'),
              left(btrim(v ->> 'nome'), 120), coalesce((v ->> 'recomendada')::boolean, false),
              case when v ->> 'tom' in ('positivo', 'neutro', 'negativo') then v ->> 'tom' else 'neutro' end,
              left(nullif(btrim(v ->> 'trecho'), ''), 400));
  end loop;
  update public.geo_respostas set estado = 'extraida', extrator = left(p_extrator, 40), extraida_em = now() where id = p_resposta;
  update public.geo_rodadas set custo_ia_usd = custo_ia_usd + greatest(coalesce(p_custo_ia, 0), 0) where id = a.rodada_id;
  perform interno.geo_fechar_coletas();
end;
$$;

-- Reprocessar com um extrator novo (PD-120): as respostas da empresa (ou de todas) lidas por outra versão voltam a
-- 'recebida' e a varredura extrai de novo do texto guardado, sem pagar a coleta. Devolve quantas voltaram.
create function public.geo_reprocessar(p_empresa uuid, p_extrator text)
returns integer
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_n integer;
begin
  update public.geo_respostas set estado = 'recebida'
    where estado = 'extraida' and extrator is distinct from p_extrator and (p_empresa is null or empresa_id = p_empresa);
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

-- As rodadas que terminaram a coleta, com o resumo para a IA escrever as recomendações.
create function public.geo_rodadas_para_recomendar(p_limite integer default 5)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('rodada', r.id, 'empresa', r.empresa_id)), '[]'::jsonb)
  from (select id, empresa_id from public.geo_rodadas where estado = 'analisando' order by criada_em limit greatest(1, least(coalesce(p_limite, 5), 50))) r
$$;

-- O mesmo resultado para o servidor escrever as recomendações: as rodadas, as marcas, as perguntas e a empresa.
create function public.geo_resultados_do_job(p_empresa uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'empresa', (select jsonb_build_object('nome', e.nome, 'segmento', e.segmento) from public.empresas e where e.id = p_empresa),
    'rodadas', interno.geo_resultados(p_empresa, 2),
    'marcas', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'tipo', m.tipo, 'nome', m.nome, 'apelidos', to_jsonb(m.apelidos),
                                                            'dominios', to_jsonb(m.dominios)))
                        from public.geo_marcas m where m.empresa_id = p_empresa), '[]'::jsonb),
    'perguntas', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'tema', q.tema_id, 'texto', q.texto, 'ativa', q.ativa))
                           from public.geo_perguntas q where q.empresa_id = p_empresa), '[]'::jsonb)
  )
$$;

-- Fecha a rodada: as recomendações da IA (ou nulo, sem IA) e o custo dela.
create function public.geo_concluir_rodada(p_rodada uuid, p_recomendacoes jsonb, p_custo_ia numeric)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r public.geo_rodadas;
begin
  select * into r from public.geo_rodadas where id = p_rodada for update;
  if r.id is null or r.estado <> 'analisando' then
    return;
  end if;
  if p_recomendacoes is not null and jsonb_typeof(p_recomendacoes) <> 'array' then
    raise exception 'dados_invalidos';
  end if;
  update public.geo_rodadas
    set estado = case when exists (select 1 from public.geo_respostas a where a.rodada_id = r.id and a.estado in ('extraida', 'sem_resposta'))
                      then 'pronta' else 'erro' end,
        erro = case when exists (select 1 from public.geo_respostas a where a.rodada_id = r.id and a.estado in ('extraida', 'sem_resposta'))
                    then null else 'sem_respostas' end,
        recomendacoes = p_recomendacoes, custo_ia_usd = custo_ia_usd + greatest(coalesce(p_custo_ia, 0), 0), concluida_em = now()
    where id = p_rodada;
  insert into public.eventos (espaco_id, empresa_id, pessoa_id, tipo, dados)
    values ((select espaco_id from public.empresas where id = r.empresa_id), r.empresa_id, null, 'geo.rodada_concluida',
            jsonb_build_object('rodada', r.id, 'custoColetaUsd', r.custo_coleta_usd, 'custoIaUsd', r.custo_ia_usd + greatest(coalesce(p_custo_ia, 0), 0)));
end;
$$;

-- ─── Quem chama ──────────────────────────────────────────────────────────────────────────────────────────────

revoke all on function
  public.geo_da_empresa(uuid), public.geo_resultados(uuid, integer), public.geo_resposta(uuid),
  public.geo_adicionar_perguntas(uuid, jsonb), public.geo_mudar_pergunta(uuid, boolean, uuid), public.geo_excluir_pergunta(uuid),
  public.geo_mudar_tema(uuid, text), public.geo_salvar_marca(uuid, uuid, text, text[], text[]), public.geo_excluir_marca(uuid),
  public.geo_configurar(uuid, boolean, text[]), public.geo_pedir_rodada(uuid),
  public.geo_rodadas_para_enviar(integer), public.geo_registrar_envio(jsonb), public.geo_resposta_na_fila(uuid),
  public.geo_respostas_atrasadas(integer), public.geo_gravar_resposta(uuid, text, text, text, numeric, jsonb),
  public.geo_falhar_resposta(uuid, text), public.geo_respostas_para_extrair(integer),
  public.geo_gravar_extracao(uuid, text, jsonb, numeric), public.geo_reprocessar(uuid, text),
  public.geo_rodadas_para_recomendar(integer), public.geo_resultados_do_job(uuid), public.geo_concluir_rodada(uuid, jsonb, numeric)
from public, anon, authenticated;

grant execute on function
  public.geo_da_empresa(uuid), public.geo_resultados(uuid, integer), public.geo_resposta(uuid),
  public.geo_adicionar_perguntas(uuid, jsonb), public.geo_mudar_pergunta(uuid, boolean, uuid), public.geo_excluir_pergunta(uuid),
  public.geo_mudar_tema(uuid, text), public.geo_salvar_marca(uuid, uuid, text, text[], text[]), public.geo_excluir_marca(uuid),
  public.geo_configurar(uuid, boolean, text[]), public.geo_pedir_rodada(uuid)
to authenticated;

grant execute on function
  public.geo_rodadas_para_enviar(integer), public.geo_registrar_envio(jsonb), public.geo_resposta_na_fila(uuid),
  public.geo_respostas_atrasadas(integer), public.geo_gravar_resposta(uuid, text, text, text, numeric, jsonb),
  public.geo_falhar_resposta(uuid, text), public.geo_respostas_para_extrair(integer),
  public.geo_gravar_extracao(uuid, text, jsonb, numeric), public.geo_reprocessar(uuid, text),
  public.geo_rodadas_para_recomendar(integer), public.geo_resultados_do_job(uuid), public.geo_concluir_rodada(uuid, jsonb, numeric)
to service_role;

-- ─── Agenda (Supabase Cron) ──────────────────────────────────────────────────────────────────────────────────

-- De hora em hora, aos 35 minutos, o pg_cron chama o job do GEO: abre as coletas da semana, manda as tarefas à fila,
-- busca o que atrasou e extrai. Mesmos segredos do Vault das outras agendas (20261016190000_agenda_com_protecao.sql).
do $agenda$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') or not exists (select 1 from pg_extension where extname = 'pg_net') then
    raise notice 'geo: sem pg_cron e pg_net neste banco, a agenda do GEO fica de fora';
    return;
  end if;

  perform cron.schedule('geo', '35 * * * *', $job$
    select net.http_get(
      url := s.url || '/api/tarefas/geo',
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
