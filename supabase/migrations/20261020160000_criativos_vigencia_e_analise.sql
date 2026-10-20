-- Criativos (reunião de 19/10 › Desempenho · PD-152 a PD-156): a vigência e os dias de cada anúncio, o detalhe do
-- criativo e a análise do criativo pela IA da pessoa, guardada. Só aditiva: uma tabela nova e funções novas; nada que
-- já existe muda.
--
--   leitura   criativos_vigencia (no ar desde, último dia e os últimos 7 dias de cada anúncio, para o selo e a
--             minilinha dos cartões) · criativo_da_empresa (o detalhe: texto, miniatura, dias do período e a análise)
--   análise   public.analises_de_criativos (uma por anúncio da empresa, refeita sob demanda) · salvar_analise_do_criativo
--             (a API grava o que a IA devolveu, com o modelo e a origem da chave; a medição do uso é a de sempre,
--             `ia_medir_uso`)

-- ─── Análise do criativo pela IA (PD-155) ─────────────────────────────────────────────────────────────────────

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

-- ─── Vigência e dias dos anúncios (PD-153 · PD-154) ───────────────────────────────────────────────────────────

/**
 * Dos anúncios pedidos (até 50), da conta atual da Meta Ads da empresa: o primeiro e o último dia com investimento
 * (em todo o histórico importado), a campanha e o conjunto, e os dias com dado entre `p_ate - 6` e `p_ate`
 * ({ dia, investimento, resultado }; o resultado segue o vocabulário da empresa). Anúncio sem dia nenhum não vem.
 */
create function public.criativos_vigencia(p_empresa uuid, p_anuncios text[], p_ate date)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_acao text;
  v_conexao uuid;
  v_conta text;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  select interno.acao_do_resultado(e.vocabulario) into v_acao from public.empresas e where e.id = p_empresa;
  select c.id, c.conta_id into v_conexao, v_conta from public.conexoes c where c.empresa_id = p_empresa and c.fonte = 'meta_ads';
  return coalesce((
    with pedidos as (
      select distinct unnest(p_anuncios[1:50]) as id
    ), vigencia as (
      select d.anuncio_id as id, min(d.dia) filter (where d.investimento > 0) as inicio, max(d.dia) filter (where d.investimento > 0) as ultimo,
             (array_agg(d.campanha_id order by d.dia desc))[1] as campanha, (array_agg(d.conjunto_id order by d.dia desc))[1] as conjunto
      from public.midia_dias d join pedidos p on p.id = d.anuncio_id
      where d.conexao_id = v_conexao and d.conta_id = v_conta
      group by d.anuncio_id
    ), semana as (
      select d.anuncio_id as id,
             jsonb_agg(jsonb_build_object('dia', d.dia, 'investimento', round(d.investimento, 2),
                                          'resultado', coalesce((d.acoes ->> v_acao)::numeric, 0)) order by d.dia) as dias
      from public.midia_dias d join pedidos p on p.id = d.anuncio_id
      where d.conexao_id = v_conexao and d.conta_id = v_conta and d.dia between p_ate - 6 and p_ate
      group by d.anuncio_id
    )
    select jsonb_object_agg(v.id, jsonb_build_object('inicio', v.inicio, 'ultimo', v.ultimo, 'campanha', v.campanha,
                                                     'conjunto', v.conjunto, 'dias', coalesce(s.dias, '[]'::jsonb)))
    from vigencia v left join semana s on s.id = v.id
  ), '{}'::jsonb);
end;
$$;

/**
 * O detalhe de um anúncio da conta atual: nome, status, conjunto (id e nome), campanha, o texto do criativo, a
 * miniatura, a vigência, os dias do período (somas por dia, só os dias com dado) e a análise guardada (com
 * `desatualizada` quando o criativo do anúncio mudou depois dela). Nulo quando o anúncio não é da conta.
 */
create function public.criativo_da_empresa(p_empresa uuid, p_anuncio text, p_de date, p_ate date)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_acao text;
  v_conexao uuid;
  v_conta text;
  v_out jsonb;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_de is null or p_ate is null or p_ate < p_de or p_ate - p_de > 400 then
    raise exception 'dados_invalidos';
  end if;
  select interno.acao_do_resultado(e.vocabulario) into v_acao from public.empresas e where e.id = p_empresa;
  select c.id, c.conta_id into v_conexao, v_conta from public.conexoes c where c.empresa_id = p_empresa and c.fonte = 'meta_ads';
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
             'cliquesNoLink', d.cliques_no_link, 'resultado', coalesce((d.acoes ->> v_acao)::numeric, 0),
             'valor', round(coalesce((d.valores ->> 'omni_purchase')::numeric, 0), 2)) order by d.dia), '[]'::jsonb) as dias
    from public.midia_dias d
    where d.conexao_id = v_conexao and d.conta_id = v_conta and d.anuncio_id = p_anuncio and d.dia between p_de and p_ate
  )
  select case when not exists (select 1 from ent) and vig.n = 0 then null else jsonb_build_object(
      'id', p_anuncio,
      'nome', coalesce((select nome from ent), p_anuncio),
      'status', (select status from ent),
      'conjunto', coalesce((select pai_externo from ent), vig.conjunto),
      'conjuntoNome', (select cj.nome from public.midia_entidades cj
                       where cj.conexao_id = v_conexao and cj.nivel = 'conjunto' and cj.id_externo = coalesce((select pai_externo from ent), vig.conjunto)),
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

revoke all on function
  public.criativos_vigencia(uuid, text[], date), public.criativo_da_empresa(uuid, text, date, date),
  public.salvar_analise_do_criativo(uuid, text, jsonb, text, text)
from public, anon, authenticated;
grant execute on function
  public.criativos_vigencia(uuid, text[], date), public.criativo_da_empresa(uuid, text, date, date),
  public.salvar_analise_do_criativo(uuid, text, jsonb, text, text)
to authenticated;
