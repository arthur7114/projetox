-- Desempenho com o filtro de status (PD-087 · contrato 02): a série por dia só das campanhas ativas, ou só das
-- pausadas e encerradas, para o gráfico seguir o filtro da tabela. "Ativa" é o `effective_status` ACTIVE da Meta Ads,
-- como a tela lê (`statusDaMeta`); campanha sem status gravado (arquivada, excluída) conta como encerrada.
--
--   midia_dias_por_status    uma linha por dia, como midia_dias_da_empresa, só das campanhas do status pedido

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
