-- Leitura das métricas da Meta Ads pelas telas da empresa real (fase 3 do ADR-002 · PD-081).
--
--   midia_dias_da_empresa     uma linha por dia: investimento, impressões, cliques, cliques no link, resultado, valor
--   midia_por_entidade        o mesmo somado por campanha, conjunto ou anúncio, com nome, status e orçamento
--
-- O resultado segue o vocabulário da empresa (PD-048 · PD-081): compras de todos os canais (`omni_purchase`) para quem
-- vende, `lead` para quem capta. O valor é o das compras (a receita atribuída à Meta). Só a conta atual da conexão
-- entra: depois de trocar a conta, as linhas da anterior ficam até a primeira sincronização da nova terminar, e não
-- se misturam aqui.
--
-- As funções conferem uma vez se quem chama é da empresa e somam direto (security definer): a RLS linha a linha de
-- `midia_dias` faria a mesma conferência para cada dia de cada anúncio.

create index midia_dias_por_dia on public.midia_dias (conexao_id, dia);

create function interno.acao_do_resultado(p_vocabulario text) returns text
language sql immutable set search_path = ''
as $$ select case p_vocabulario when 'lead' then 'lead' else 'omni_purchase' end $$;

create function public.midia_dias_da_empresa(p_empresa uuid, p_de date, p_ate date, p_campanha text default null)
returns table (
  dia date, investimento numeric, impressoes bigint, cliques bigint, cliques_no_link bigint, resultado numeric, valor numeric
)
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
  return query
    select d.dia, sum(d.investimento), sum(d.impressoes)::bigint, sum(d.cliques)::bigint, sum(d.cliques_no_link)::bigint,
           coalesce(sum((d.acoes ->> v_acao)::numeric), 0), coalesce(sum((d.valores ->> 'omni_purchase')::numeric), 0)
    from public.midia_dias d
    where d.conexao_id = v_conexao and d.conta_id = v_conta and d.dia between p_de and p_ate
      and (p_campanha is null or d.campanha_id = p_campanha)
    group by d.dia
    order by d.dia;
end;
$$;

-- `p_nivel`: campanha · conjunto · anuncio. `p_pai`: só os filhos dele (conjuntos de uma campanha, anúncios de um
-- conjunto). `p_id`: uma entidade só (o cabeçalho da campanha). Entidade sem dia no período não aparece, salvo com `p_id`.
create function public.midia_por_entidade(
  p_empresa uuid, p_de date, p_ate date, p_nivel text, p_pai text default null, p_id text default null
)
returns table (
  id text, nome text, pai text, status text, objetivo text, orcamento_diario numeric,
  investimento numeric, impressoes bigint, cliques bigint, cliques_no_link bigint, resultado numeric, valor numeric
)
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
  if p_nivel not in ('campanha', 'conjunto', 'anuncio') then
    raise exception 'dados_invalidos';
  end if;
  select interno.acao_do_resultado(e.vocabulario) into v_acao from public.empresas e where e.id = p_empresa;
  select c.id, c.conta_id into v_conexao, v_conta from public.conexoes c where c.empresa_id = p_empresa and c.fonte = 'meta_ads';
  return query
    with somas as (
      select case p_nivel when 'campanha' then d.campanha_id when 'conjunto' then d.conjunto_id else d.anuncio_id end as id,
             case p_nivel when 'campanha' then null when 'conjunto' then d.campanha_id else d.conjunto_id end as pai,
             sum(d.investimento) as investimento, sum(d.impressoes)::bigint as impressoes, sum(d.cliques)::bigint as cliques,
             sum(d.cliques_no_link)::bigint as cliques_no_link,
             coalesce(sum((d.acoes ->> v_acao)::numeric), 0) as resultado,
             coalesce(sum((d.valores ->> 'omni_purchase')::numeric), 0) as valor
      from public.midia_dias d
      where d.conexao_id = v_conexao and d.conta_id = v_conta and d.dia between p_de and p_ate
      group by 1, 2
    ), alvo as (
      select s.* from somas s
      where (p_pai is null or s.pai = p_pai) and (p_id is null or s.id = p_id)
      union all
      -- A entidade pedida por id, mesmo sem dia no período (campanha pausada desde antes).
      select e.id_externo, e.pai_externo, 0, 0, 0, 0, 0, 0
      from public.midia_entidades e
      where p_id is not null and e.conexao_id = v_conexao and e.conta_id = v_conta and e.nivel = p_nivel
        and e.id_externo = p_id and not exists (select 1 from somas s where s.id = p_id)
    )
    select a.id, coalesce(e.nome, a.id), coalesce(a.pai, e.pai_externo), e.status, e.objetivo, e.orcamento_diario,
           a.investimento, a.impressoes, a.cliques, a.cliques_no_link, a.resultado, a.valor
    from alvo a
    left join public.midia_entidades e
      on e.conexao_id = v_conexao and e.nivel = p_nivel and e.id_externo = a.id
    order by a.investimento desc, a.id;
end;
$$;

revoke all on function interno.acao_do_resultado(text) from public, anon, authenticated;
revoke all on function public.midia_dias_da_empresa(uuid, date, date, text), public.midia_por_entidade(uuid, date, date, text, text, text)
  from public, anon;
grant execute on function public.midia_dias_da_empresa(uuid, date, date, text), public.midia_por_entidade(uuid, date, date, text, text, text)
  to authenticated;
