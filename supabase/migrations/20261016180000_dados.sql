-- Desempenho com o filtro de status (PD-087 · contrato 02): a série por dia só das campanhas ativas, ou só das não
-- ativas (pausadas, em análise, com problema, encerradas), para o gráfico seguir o filtro da tabela. "Ativa" é o
-- `effective_status` ACTIVE da Meta Ads, como a tela lê (`statusDaMeta`); campanha sem status gravado (arquivada,
-- excluída) conta como não ativa. E o "visto" da triagem só muda achado aberto.
--
--   midia_dias_por_status    uma linha por dia, como midia_dias_da_empresa, só das campanhas do status pedido
--   triar_achado             (substitui a de 20261001150000) "visto" em achado que não está aberto não faz nada

create function public.midia_dias_por_status(p_empresa uuid, p_de date, p_ate date, p_ativas boolean)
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
  if p_ativas is null then
    raise exception 'dados_invalidos';
  end if;
  select interno.acao_do_resultado(e.vocabulario) into v_acao from public.empresas e where e.id = p_empresa;
  select c.id, c.conta_id into v_conexao, v_conta from public.conexoes c where c.empresa_id = p_empresa and c.fonte = 'meta_ads';
  return query
    select d.dia, sum(d.investimento), sum(d.impressoes)::bigint, sum(d.cliques)::bigint, sum(d.cliques_no_link)::bigint,
           coalesce(sum((d.acoes ->> v_acao)::numeric), 0), coalesce(sum((d.valores ->> 'omni_purchase')::numeric), 0)
    from public.midia_dias d
    left join public.midia_entidades e
      on e.conexao_id = v_conexao and e.nivel = 'campanha' and e.id_externo = d.campanha_id
    where d.conexao_id = v_conexao and d.conta_id = v_conta and d.dia between p_de and p_ate
      and (coalesce(e.status, '') = 'ACTIVE') = p_ativas
    group by d.dia
    order by d.dia;
end;
$$;

revoke all on function public.midia_dias_por_status(uuid, date, date, boolean) from public, anon;
grant execute on function public.midia_dias_por_status(uuid, date, date, boolean) to authenticated;

-- Triagem (PD-031 · contrato 04), igual à de 20261001150000_metas_e_achados.sql, menos uma coisa: abrir o achado o marca
-- como visto (a tela manda "visto" ao abrir), e esse pedido pode chegar depois de um "Adiar" ou "Resolver" feito logo em
-- seguida. Por isso "visto" só vale para achado aberto; nos outros estados não muda nada nem entra no histórico.
create or replace function public.triar_achado(p_achado uuid, p_acao text, p_texto text default null, p_criterio text default null)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  a public.achados;
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_texto text;
begin
  select * into a from public.achados where id = p_achado;
  if a.id is null or not interno.e_membro(a.empresa_id) then
    raise exception 'nao_encontrado';
  end if;
  if p_acao not in ('visto', 'adiar', 'resolver', 'reabrir', 'decidir') then
    raise exception 'dados_invalidos';
  end if;
  if p_acao = 'visto' and a.estado <> 'aberto' then
    return;
  end if;
  if p_acao = 'reabrir' and a.estado = 'resolvido'
     and exists (select 1 from public.achados o where o.empresa_id = a.empresa_id and o.regra = a.regra
                   and o.entidade_id = a.entidade_id and o.metrica = a.metrica and o.estado <> 'resolvido') then
    raise exception 'ja_aberto';
  end if;
  v_texto := case p_acao
    when 'visto' then 'Marcado como visto'
    when 'adiar' then 'Adiado até ' || to_char(v_hoje + 7, 'DD/MM')
    when 'resolver' then 'Resolvido'
    when 'reabrir' then 'Reaberto'
    else 'Decisão: ' || left(coalesce(nullif(btrim(p_texto), ''), 'sem texto'), 300)
  end;
  update public.achados set
    estado = case p_acao when 'visto' then 'visto' when 'adiar' then 'adiado' when 'resolver' then 'resolvido'
                         when 'reabrir' then 'aberto' else 'decidido' end,
    adiado_ate = case when p_acao = 'adiar' then v_hoje + 7 end,
    resolvido_em = case when p_acao = 'resolver' then now() end,
    decisao = case when p_acao = 'decidir'
                   then jsonb_build_object('texto', left(coalesce(nullif(btrim(p_texto), ''), ''), 300), 'criterio', left(p_criterio, 300),
                                           'verificarEm', v_hoje + 7, 'em', now())
                   when p_acao = 'reabrir' then null else decisao end,
    historico = historico || jsonb_build_array(jsonb_build_object('em', now(), 'texto', v_texto,
                  'pessoa', (select p.nome from public.pessoas p where p.id = (select auth.uid()))))
  where id = p_achado;
end;
$$;

revoke all on function public.triar_achado(uuid, text, text, text) from public, anon;
grant execute on function public.triar_achado(uuid, text, text, text) to authenticated;
