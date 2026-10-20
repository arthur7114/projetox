-- Criativos (reunião de 19/10 › Desempenho e requisitos do William de 20/10 › Dashboards de Criativos · PD-152 a
-- PD-156). Só aditiva: tabelas novas e funções novas; nada que já existe muda.
--
--   leitura   criativos_da_empresa (os anúncios do período com as somas, as ações cruas somadas, o objetivo do conjunto,
--             a vigência e os 14 dias até o fim do período: o servidor escolhe o resultado pelo objetivo e calcula os
--             números, a avaliação e a saturação) · criativo_da_empresa (o detalhe, dia a dia, com a análise guardada)
--             · publico_dos_criativos (idade e gênero do investimento e das ações, da campanha ou de um anúncio)
--   idade     public.midia_publico_dias: idade × gênero por anúncio e dia, dos últimos 30 dias de cada rodada da Meta
--             (fonte_gravar_publico, com a chave secreta)
--   públicos  midia_entidades.publico (nível conjunto): o público de cada conjunto, do `targeting` da Meta
--             (fonte_gravar_publicos_dos_conjuntos) · publicos_da_empresa (em quantos conjuntos cada público está, do
--             total com investimento, e quanto do investimento ele leva: os Dashboards de Públicos da Inteligência)
--   análise   public.analises_de_criativos (uma por anúncio, pela IA da pessoa, sob demanda) · public.leituras_de_criativos
--             (as sugestões da IA para os criativos de uma campanha: o que parar, o que testar, os cruzamentos)
--
-- O alcance e as retenções de vídeo (25, 50, 75 e 100% e ThruPlay) entram nas ações cruas de midia_dias (`acoes`, com
-- as chaves reach, video_p25, video_p50, video_p75, video_p100 e video_thruplay), sem coluna nova: a gravação dos dias
-- segue a mesma.

-- ─── Idade e gênero por anúncio e dia (PD-154) ────────────────────────────────────────────────────────────────

create table public.midia_publico_dias (
  conexao_id uuid not null references public.conexoes (id) on delete cascade,
  conta_id text not null,
  campanha_id text not null,
  conjunto_id text not null,
  anuncio_id text not null,
  dia date not null,
  idade text not null check (length(idade) between 1 and 20),
  genero text not null check (genero in ('female', 'male', 'unknown')),
  investimento numeric not null default 0,
  impressoes bigint not null default 0,
  cliques bigint not null default 0,
  acoes jsonb not null default '{}'::jsonb,
  primary key (conexao_id, anuncio_id, dia, idade, genero)
);
create index midia_publico_dias_campanha on public.midia_publico_dias (conexao_id, campanha_id, dia);
alter table public.midia_publico_dias enable row level security;
revoke all on public.midia_publico_dias from public, anon, authenticated;

/** Grava o recorte de idade e gênero de uma janela (a sincronização da Meta, com a chave secreta). */
create function public.fonte_gravar_publico(p_conexao uuid, p_conta text, p_linhas jsonb)
returns integer
language sql volatile security definer set search_path = ''
as $$
  with linhas as (
    insert into public.midia_publico_dias (conexao_id, conta_id, campanha_id, conjunto_id, anuncio_id, dia, idade, genero,
                                           investimento, impressoes, cliques, acoes)
    select p_conexao, p_conta, l ->> 'campanha', l ->> 'conjunto', l ->> 'anuncio', (l ->> 'dia')::date, left(l ->> 'idade', 20),
           case when l ->> 'genero' in ('female', 'male') then l ->> 'genero' else 'unknown' end,
           coalesce((l ->> 'investimento')::numeric, 0), coalesce((l ->> 'impressoes')::bigint, 0),
           coalesce((l ->> 'cliques')::bigint, 0), coalesce(l -> 'acoes', '{}'::jsonb)
    from jsonb_array_elements(p_linhas) l
    where l ->> 'anuncio' is not null and l ->> 'dia' is not null and coalesce(l ->> 'idade', '') <> ''
    on conflict (conexao_id, anuncio_id, dia, idade, genero) do update set
      conta_id = excluded.conta_id, campanha_id = excluded.campanha_id, conjunto_id = excluded.conjunto_id,
      investimento = excluded.investimento, impressoes = excluded.impressoes, cliques = excluded.cliques, acoes = excluded.acoes
    returning 1
  )
  select count(*)::integer from linhas;
$$;

-- ─── O público de cada conjunto (PD-154) ──────────────────────────────────────────────────────────────────────

alter table public.midia_entidades
  add column publico jsonb check (publico is null or (jsonb_typeof(publico) = 'object' and length(publico::text) <= 20000));

/** Grava o público dos conjuntos ([{ id, publico }]); conjunto que ainda não existe na tabela é ignorado. */
create function public.fonte_gravar_publicos_dos_conjuntos(p_conexao uuid, p_conta text, p_linhas jsonb)
returns integer
language sql volatile security definer set search_path = ''
as $$
  with feitas as (
    update public.midia_entidades e set publico = l -> 'publico'
    from jsonb_array_elements(p_linhas) l
    where e.conexao_id = p_conexao and e.conta_id = p_conta and e.nivel = 'conjunto' and e.id_externo = l ->> 'id'
      and jsonb_typeof(l -> 'publico') = 'object' and length((l -> 'publico')::text) <= 20000
    returning 1
  )
  select count(*)::integer from feitas;
$$;

/**
 * Os públicos dos conjuntos com investimento no período: cada público personalizado e cada interesse (e "Advantage+" e
 * "Amplo" quando o conjunto não tem nenhum), em quantos conjuntos está, do total, o investimento e o resultado (pelo
 * vocabulário da empresa) dos conjuntos em que está e a participação no investimento; e os conjuntos com o público.
 */
create function public.publicos_da_empresa(p_empresa uuid, p_de date, p_ate date)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_conexao uuid;
  v_conta text;
  v_acao text;
begin
  select conexao, conta into v_conexao, v_conta from interno.conexao_da_meta(p_empresa);
  if p_de is null or p_ate is null or p_ate < p_de or p_ate - p_de > 400 then
    raise exception 'dados_invalidos';
  end if;
  select interno.acao_do_resultado(e.vocabulario) into v_acao from public.empresas e where e.id = p_empresa;
  return (
    with somas as (
      select d.conjunto_id as id, sum(d.investimento) as investimento, sum(d.impressoes) as impressoes, sum(d.cliques) as cliques,
             coalesce(sum((d.acoes ->> v_acao)::numeric), 0) as resultado
      from public.midia_dias d
      where d.conexao_id = v_conexao and d.conta_id = v_conta and d.dia between p_de and p_ate
      group by d.conjunto_id
      having sum(d.investimento) > 0
    ), conjuntos as (
      select s.*, e.nome, e.publico
      from somas s left join public.midia_entidades e on e.conexao_id = v_conexao and e.nivel = 'conjunto' and e.id_externo = s.id
    ), itens as (
      select c.id as conjunto, a ->> 'id' as id, a ->> 'nome' as nome, 'audiencia' as tipo
      from conjuntos c, jsonb_array_elements(coalesce(c.publico -> 'audiencias', '[]'::jsonb)) a
      union all
      select c.id, i ->> 'id', i ->> 'nome', 'interesse'
      from conjuntos c, jsonb_array_elements(coalesce(c.publico -> 'interesses', '[]'::jsonb)) i
      union all
      select c.id, case when (c.publico ->> 'advantage')::boolean then 'advantage' else 'amplo' end,
             case when (c.publico ->> 'advantage')::boolean then 'Advantage+' else 'Amplo' end, 'automatico'
      from conjuntos c
      where c.publico is not null and jsonb_array_length(coalesce(c.publico -> 'audiencias', '[]'::jsonb)) = 0
        and jsonb_array_length(coalesce(c.publico -> 'interesses', '[]'::jsonb)) = 0
    ), total as (
      select count(*) as n, coalesce(sum(investimento), 0) as investimento from conjuntos
    ), publicos as (
      select i.id, max(i.nome) as nome, max(i.tipo) as tipo, count(distinct i.conjunto) as conjuntos,
             sum(c.investimento) as investimento, sum(c.resultado) as resultado, sum(c.impressoes) as impressoes, sum(c.cliques) as cliques
      from itens i join conjuntos c on c.id = i.conjunto
      group by i.id
    )
    select jsonb_build_object(
      'totalDeConjuntos', (select n from total),
      'comPublico', (select count(*) from conjuntos where publico is not null),
      'publicos', coalesce((select jsonb_agg(jsonb_build_object(
          'id', p.id, 'nome', p.nome, 'tipo', p.tipo, 'conjuntos', p.conjuntos, 'investimento', round(p.investimento, 2),
          'resultado', p.resultado, 'impressoes', p.impressoes, 'cliques', p.cliques,
          'participacao', case when (select investimento from total) > 0 then round(100 * p.investimento / (select investimento from total), 1) end
        ) order by p.investimento desc, p.id) from publicos p), '[]'::jsonb),
      'conjuntos', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'nome', coalesce(c.nome, c.id), 'investimento', round(c.investimento, 2),
          'resultado', c.resultado, 'publico', c.publico) order by c.investimento desc) from conjuntos c), '[]'::jsonb)
    )
  );
end;
$$;

-- ─── Análises e leituras da IA (PD-155 · PD-156) ──────────────────────────────────────────────────────────────

create table public.analises_de_criativos (
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  -- O id do anúncio na Meta Ads (midia_entidades.id_externo, nível anuncio).
  anuncio_id text not null check (length(anuncio_id) between 1 and 40),
  -- O criativo analisado: trocou o criativo do anúncio, a tela avisa que a análise é do anterior.
  criativo_meta_id text check (criativo_meta_id is null or length(criativo_meta_id) <= 40),
  analise jsonb not null check (jsonb_typeof(analise) = 'object' and length(analise::text) <= 20000),
  modelo text not null check (length(modelo) between 1 and 80),
  origem text check (origem is null or origem in ('espaco', 'anthropic', 'openai', 'plataforma')),
  criada_em timestamptz not null default now(),
  criada_por uuid references public.pessoas (id) on delete set null,
  primary key (empresa_id, anuncio_id)
);
alter table public.analises_de_criativos enable row level security;
revoke all on public.analises_de_criativos from public, anon, authenticated;

create table public.leituras_de_criativos (
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  campanha_id text not null check (length(campanha_id) between 1 and 40),
  -- O período que a IA leu.
  de date not null,
  ate date not null check (ate >= de),
  leitura jsonb not null check (jsonb_typeof(leitura) = 'object' and length(leitura::text) <= 30000),
  modelo text not null check (length(modelo) between 1 and 80),
  origem text check (origem is null or origem in ('espaco', 'anthropic', 'openai', 'plataforma')),
  criada_em timestamptz not null default now(),
  criada_por uuid references public.pessoas (id) on delete set null,
  primary key (empresa_id, campanha_id)
);
alter table public.leituras_de_criativos enable row level security;
revoke all on public.leituras_de_criativos from public, anon, authenticated;

-- ─── Leituras (PD-152 a PD-154) ───────────────────────────────────────────────────────────────────────────────

/** A conexão da Meta Ads de uma empresa e a conta atual, depois de conferir que quem chama é da empresa. */
create function interno.conexao_da_meta(p_empresa uuid, out conexao uuid, out conta text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  select c.id, c.conta_id into conexao, conta from public.conexoes c where c.empresa_id = p_empresa and c.fonte = 'meta_ads';
end;
$$;

/** Soma as ações cruas (tipo → quantidade) de várias linhas num objeto só. */
create function interno.somar_acoes(p_lista jsonb[])
returns jsonb
language sql immutable set search_path = ''
as $$
  select coalesce(jsonb_object_agg(k, round(s, 4)), '{}'::jsonb)
  from (
    select e.key as k, sum(case when jsonb_typeof(e.value) = 'number' then (e.value)::text::numeric else 0 end) as s
    from unnest(p_lista) a, jsonb_each(a) e
    group by e.key
  ) x;
$$;

/**
 * Os anúncios do período (até `p_limite`, do maior investimento ao menor), de uma campanha ou da conta inteira, com:
 * nome, status, campanha, conjunto (id, nome, objetivo de otimização e o investimento do conjunto no período), texto,
 * miniatura e formato do criativo, vigência (primeiro e último dia com investimento em todo o histórico), as somas do
 * período (investimento, impressões, cliques, cliques no link, ações e valores crus) e os 14 dias até `p_ate`.
 */
create function public.criativos_da_empresa(p_empresa uuid, p_de date, p_ate date, p_campanha text default null, p_limite integer default 50)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_conexao uuid;
  v_conta text;
begin
  select conexao, conta into v_conexao, v_conta from interno.conexao_da_meta(p_empresa);
  if p_de is null or p_ate is null or p_ate < p_de or p_ate - p_de > 800 then
    raise exception 'dados_invalidos';
  end if;
  if v_conexao is null then
    return '[]'::jsonb;
  end if;
  return coalesce((
    with periodo as (
      select d.anuncio_id, (array_agg(d.campanha_id order by d.dia desc))[1] as campanha, (array_agg(d.conjunto_id order by d.dia desc))[1] as conjunto,
             sum(d.investimento) as investimento, sum(d.impressoes) as impressoes, sum(d.cliques) as cliques, sum(d.cliques_no_link) as cliques_no_link,
             interno.somar_acoes(array_agg(d.acoes)) as acoes, interno.somar_acoes(array_agg(d.valores)) as valores
      from public.midia_dias d
      where d.conexao_id = v_conexao and d.conta_id = v_conta and d.dia between p_de and p_ate
        and (p_campanha is null or d.campanha_id = p_campanha)
      group by d.anuncio_id
    ), escolhidos as (
      select * from periodo where investimento > 0 or impressoes > 0
      order by investimento desc, anuncio_id
      limit greatest(1, least(coalesce(p_limite, 50), 100))
    ), conjuntos as (
      select d.conjunto_id, sum(d.investimento) as investimento
      from public.midia_dias d
      where d.conexao_id = v_conexao and d.conta_id = v_conta and d.dia between p_de and p_ate
        and d.conjunto_id in (select conjunto from escolhidos)
      group by d.conjunto_id
    ), vigencia as (
      select d.anuncio_id, min(d.dia) filter (where d.investimento > 0) as inicio, max(d.dia) filter (where d.investimento > 0) as ultimo
      from public.midia_dias d
      where d.conexao_id = v_conexao and d.conta_id = v_conta and d.anuncio_id in (select anuncio_id from escolhidos)
      group by d.anuncio_id
    ), quinzena as (
      select d.anuncio_id, jsonb_agg(jsonb_build_object('dia', d.dia, 'investimento', round(d.investimento, 2), 'impressoes', d.impressoes,
                                                        'cliques', d.cliques, 'cliquesNoLink', d.cliques_no_link, 'acoes', d.acoes) order by d.dia) as dias
      from public.midia_dias d
      where d.conexao_id = v_conexao and d.conta_id = v_conta and d.dia between p_ate - 13 and p_ate
        and d.anuncio_id in (select anuncio_id from escolhidos)
      group by d.anuncio_id
    )
    select jsonb_agg(jsonb_build_object(
             'id', x.anuncio_id,
             'nome', coalesce(e.nome, x.anuncio_id),
             'status', e.status,
             'campanha', x.campanha,
             'conjunto', x.conjunto,
             'conjuntoNome', cj.nome,
             'objetivo', cj.objetivo,
             'investimentoDoConjunto', round(coalesce(sc.investimento, 0), 2),
             'criativo', e.criativo,
             'miniatura', e.miniatura_url,
             'formato', e.miniatura_formato,
             'inicio', v.inicio,
             'ultimo', v.ultimo,
             'investimento', round(x.investimento, 2),
             'impressoes', x.impressoes,
             'cliques', x.cliques,
             'cliquesNoLink', x.cliques_no_link,
             'acoes', x.acoes,
             'valores', x.valores,
             'dias', coalesce(q.dias, '[]'::jsonb)
           ) order by x.investimento desc, x.anuncio_id)
    from escolhidos x
    left join public.midia_entidades e on e.conexao_id = v_conexao and e.nivel = 'anuncio' and e.id_externo = x.anuncio_id
    left join public.midia_entidades cj on cj.conexao_id = v_conexao and cj.nivel = 'conjunto' and cj.id_externo = x.conjunto
    left join conjuntos sc on sc.conjunto_id = x.conjunto
    left join vigencia v on v.anuncio_id = x.anuncio_id
    left join quinzena q on q.anuncio_id = x.anuncio_id
  ), '[]'::jsonb);
end;
$$;

/**
 * O detalhe de um anúncio da conta atual: nome, status, conjunto (id, nome e objetivo), campanha, o texto do criativo,
 * a miniatura (e o id do criativo na Meta, para buscar o vídeo), a vigência, os dias do período com as ações cruas e a
 * análise guardada (com `desatualizada` quando o criativo do anúncio mudou depois dela). Nulo quando o anúncio não é
 * da conta.
 */
create function public.criativo_da_empresa(p_empresa uuid, p_anuncio text, p_de date, p_ate date)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_conexao uuid;
  v_conta text;
  v_out jsonb;
begin
  select conexao, conta into v_conexao, v_conta from interno.conexao_da_meta(p_empresa);
  if p_de is null or p_ate is null or p_ate < p_de or p_ate - p_de > 400 then
    raise exception 'dados_invalidos';
  end if;
  if v_conexao is null then
    return null;
  end if;

  with ent as (
    select e.* from public.midia_entidades e
    where e.conexao_id = v_conexao and e.conta_id = v_conta and e.nivel = 'anuncio' and e.id_externo = p_anuncio
  ), vig as (
    select min(d.dia) filter (where d.investimento > 0) as inicio, max(d.dia) filter (where d.investimento > 0) as ultimo,
           (array_agg(d.campanha_id order by d.dia desc))[1] as campanha, (array_agg(d.conjunto_id order by d.dia desc))[1] as conjunto,
           count(*) as n
    from public.midia_dias d
    where d.conexao_id = v_conexao and d.conta_id = v_conta and d.anuncio_id = p_anuncio
  ), dias as (
    select coalesce(jsonb_agg(jsonb_build_object(
             'dia', d.dia, 'investimento', round(d.investimento, 2), 'impressoes', d.impressoes, 'cliques', d.cliques,
             'cliquesNoLink', d.cliques_no_link, 'acoes', d.acoes, 'valores', d.valores) order by d.dia), '[]'::jsonb) as dias
    from public.midia_dias d
    where d.conexao_id = v_conexao and d.conta_id = v_conta and d.anuncio_id = p_anuncio and d.dia between p_de and p_ate
  ), cj as (
    select c.nome, c.objetivo from public.midia_entidades c
    where c.conexao_id = v_conexao and c.nivel = 'conjunto' and c.id_externo = coalesce((select pai_externo from ent), (select conjunto from vig))
  )
  select case when not exists (select 1 from ent) and vig.n = 0 then null else jsonb_build_object(
      'id', p_anuncio,
      'nome', coalesce((select nome from ent), p_anuncio),
      'status', (select status from ent),
      'conjunto', coalesce((select pai_externo from ent), vig.conjunto),
      'conjuntoNome', (select nome from cj),
      'objetivo', (select objetivo from cj),
      'campanha', vig.campanha,
      'criativo', (select criativo from ent),
      'miniatura', (select miniatura_url from ent),
      'formato', (select miniatura_formato from ent),
      'criativoMeta', (select criativo_meta_id from ent),
      'inicio', vig.inicio,
      'ultimo', vig.ultimo,
      'dias', dias.dias,
      'analise', (select jsonb_build_object('analise', a.analise, 'modelo', a.modelo, 'criadaEm', a.criada_em,
                                            'desatualizada', a.criativo_meta_id is distinct from (select criativo_meta_id from ent))
                  from public.analises_de_criativos a where a.empresa_id = p_empresa and a.anuncio_id = p_anuncio)
    ) end
  into v_out
  from vig, dias;
  return v_out;
end;
$$;

/**
 * Idade e gênero do período, de uma campanha (ou de um anúncio): investimento, impressões, cliques e as ações cruas por
 * faixa de idade e gênero. Vazio quando a sincronização ainda não trouxe o recorte (últimos 30 dias de cada rodada).
 */
create function public.publico_dos_criativos(p_empresa uuid, p_de date, p_ate date, p_campanha text default null, p_anuncio text default null)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_conexao uuid;
  v_conta text;
begin
  select conexao, conta into v_conexao, v_conta from interno.conexao_da_meta(p_empresa);
  if p_de is null or p_ate is null or p_ate < p_de or p_ate - p_de > 400 or (p_campanha is null and p_anuncio is null) then
    raise exception 'dados_invalidos';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('idade', x.idade, 'genero', x.genero, 'investimento', round(x.investimento, 2),
                                        'impressoes', x.impressoes, 'cliques', x.cliques, 'acoes', x.acoes) order by x.idade, x.genero)
    from (
      select p.idade, p.genero, sum(p.investimento) as investimento, sum(p.impressoes) as impressoes, sum(p.cliques) as cliques,
             interno.somar_acoes(array_agg(p.acoes)) as acoes
      from public.midia_publico_dias p
      where p.conexao_id = v_conexao and p.conta_id = v_conta and p.dia between p_de and p_ate
        and (p_campanha is null or p.campanha_id = p_campanha) and (p_anuncio is null or p.anuncio_id = p_anuncio)
      group by p.idade, p.genero
    ) x
  ), '[]'::jsonb);
end;
$$;

-- ─── Gravar o que a IA fez (PD-155 · PD-156) ──────────────────────────────────────────────────────────────────

/**
 * Grava a análise do criativo que a IA da pessoa fez (a API chama com a sessão de quem pediu). Quem é da empresa grava;
 * o anúncio precisa ser da conta atual da Meta Ads; a análise é um objeto de até 20 mil caracteres. Refazer substitui a
 * anterior. Devolve a hora da gravação.
 */
create function public.salvar_analise_do_criativo(p_empresa uuid, p_anuncio text, p_analise jsonb, p_modelo text, p_origem text)
returns timestamptz
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_criativo text;
  v_existe boolean;
  v_em timestamptz := now();
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_analise is null or jsonb_typeof(p_analise) <> 'object' or length(p_analise::text) > 20000
     or coalesce(length(p_modelo), 0) not between 1 and 80
     or (p_origem is not null and p_origem not in ('espaco', 'anthropic', 'openai', 'plataforma'))
     or coalesce(length(p_anuncio), 0) not between 1 and 40 then
    raise exception 'dados_invalidos';
  end if;
  select true, e.criativo_meta_id into v_existe, v_criativo
  from public.conexoes c
  join public.midia_entidades e on e.conexao_id = c.id and e.conta_id = c.conta_id and e.nivel = 'anuncio'
  where c.empresa_id = p_empresa and c.fonte = 'meta_ads' and e.id_externo = p_anuncio;
  if v_existe is null then
    raise exception 'nao_encontrado';
  end if;
  insert into public.analises_de_criativos (empresa_id, anuncio_id, criativo_meta_id, analise, modelo, origem, criada_em, criada_por)
    values (p_empresa, p_anuncio, v_criativo, p_analise, p_modelo, p_origem, v_em, (select auth.uid()))
  on conflict (empresa_id, anuncio_id) do update set criativo_meta_id = excluded.criativo_meta_id, analise = excluded.analise,
    modelo = excluded.modelo, origem = excluded.origem, criada_em = excluded.criada_em, criada_por = excluded.criada_por;
  insert into public.eventos (espaco_id, empresa_id, pessoa_id, tipo, dados)
    values ((select espaco_id from public.empresas where id = p_empresa), p_empresa, (select auth.uid()), 'criativo.analisado',
      jsonb_build_object('anuncio', p_anuncio, 'modelo', p_modelo));
  return v_em;
end;
$$;

/** A leitura guardada dos criativos de uma campanha (as sugestões da IA), ou nulo. */
create function public.leitura_dos_criativos(p_empresa uuid, p_campanha text)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return (select jsonb_build_object('leitura', l.leitura, 'de', l.de, 'ate', l.ate, 'modelo', l.modelo, 'criadaEm', l.criada_em)
          from public.leituras_de_criativos l where l.empresa_id = p_empresa and l.campanha_id = p_campanha);
end;
$$;

/** Grava a leitura dos criativos de uma campanha (quem é da empresa); refazer substitui. Devolve a hora da gravação. */
create function public.salvar_leitura_dos_criativos(p_empresa uuid, p_campanha text, p_de date, p_ate date, p_leitura jsonb, p_modelo text, p_origem text)
returns timestamptz
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_em timestamptz := now();
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_leitura is null or jsonb_typeof(p_leitura) <> 'object' or length(p_leitura::text) > 30000
     or coalesce(length(p_modelo), 0) not between 1 and 80 or coalesce(length(p_campanha), 0) not between 1 and 40
     or p_de is null or p_ate is null or p_ate < p_de
     or (p_origem is not null and p_origem not in ('espaco', 'anthropic', 'openai', 'plataforma')) then
    raise exception 'dados_invalidos';
  end if;
  if not exists (select 1 from public.conexoes c join public.midia_entidades e on e.conexao_id = c.id and e.nivel = 'campanha'
                 where c.empresa_id = p_empresa and c.fonte = 'meta_ads' and e.id_externo = p_campanha)
     and not exists (select 1 from public.conexoes c join public.midia_dias d on d.conexao_id = c.id and d.conta_id = c.conta_id
                     where c.empresa_id = p_empresa and c.fonte = 'meta_ads' and d.campanha_id = p_campanha) then
    raise exception 'nao_encontrado';
  end if;
  insert into public.leituras_de_criativos (empresa_id, campanha_id, de, ate, leitura, modelo, origem, criada_em, criada_por)
    values (p_empresa, p_campanha, p_de, p_ate, p_leitura, p_modelo, p_origem, v_em, (select auth.uid()))
  on conflict (empresa_id, campanha_id) do update set de = excluded.de, ate = excluded.ate, leitura = excluded.leitura,
    modelo = excluded.modelo, origem = excluded.origem, criada_em = excluded.criada_em, criada_por = excluded.criada_por;
  insert into public.eventos (espaco_id, empresa_id, pessoa_id, tipo, dados)
    values ((select espaco_id from public.empresas where id = p_empresa), p_empresa, (select auth.uid()), 'criativos.lidos',
      jsonb_build_object('campanha', p_campanha, 'modelo', p_modelo));
  return v_em;
end;
$$;

revoke all on function
  interno.conexao_da_meta(uuid), interno.somar_acoes(jsonb[]), public.fonte_gravar_publico(uuid, text, jsonb),
  public.fonte_gravar_publicos_dos_conjuntos(uuid, text, jsonb), public.publicos_da_empresa(uuid, date, date),
  public.criativos_da_empresa(uuid, date, date, text, integer), public.criativo_da_empresa(uuid, text, date, date),
  public.publico_dos_criativos(uuid, date, date, text, text), public.salvar_analise_do_criativo(uuid, text, jsonb, text, text),
  public.leitura_dos_criativos(uuid, text), public.salvar_leitura_dos_criativos(uuid, text, date, date, jsonb, text, text)
from public, anon, authenticated;
grant execute on function
  public.publicos_da_empresa(uuid, date, date),
  public.criativos_da_empresa(uuid, date, date, text, integer), public.criativo_da_empresa(uuid, text, date, date),
  public.publico_dos_criativos(uuid, date, date, text, text), public.salvar_analise_do_criativo(uuid, text, jsonb, text, text),
  public.leitura_dos_criativos(uuid, text), public.salvar_leitura_dos_criativos(uuid, text, date, date, jsonb, text, text)
to authenticated;
grant execute on function public.fonte_gravar_publico(uuid, text, jsonb), public.fonte_gravar_publicos_dos_conjuntos(uuid, text, jsonb) to service_role;
