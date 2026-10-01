-- Sincronização de hora em hora (PD-082). A rodada de hora reimporta os últimos 3 dias, até hoje; uma vez por dia a
-- rodada vira revisão e reimporta os últimos 28 (a Meta corrige o dado até 28 dias depois). `revisada_em` diz quando
-- foi a última revisão; a primeira sincronização inteira conta como revisão.
--
-- Também: rodada que termina (ou falha) depois de a pessoa desconectar não ressuscita a conexão.

alter table public.conexoes add column revisada_em timestamptz;

alter table public.sincronizacoes drop constraint sincronizacoes_tipo_check;
alter table public.sincronizacoes add constraint sincronizacoes_tipo_check
  check (tipo in ('primeira', 'revisao', 'hora', 'diaria', 'manual'));

create or replace function public.fonte_concluir_rodada(
  p_conexao uuid, p_tipo text, p_de date, p_ate date, p_linhas integer, p_concluiu boolean, p_proxima timestamptz
)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_conta text;
begin
  update public.conexoes set
    sincronizada_ate = greatest(coalesce(sincronizada_ate, p_ate), p_ate),
    estado = case when p_concluiu or estado = 'erro' then 'ativa' else estado end,
    ultima_sincronizacao_em = case when p_concluiu or estado <> 'primeira_sincronizacao' then now() else ultima_sincronizacao_em end,
    revisada_em = case when p_concluiu and p_tipo in ('primeira', 'revisao') then now() else revisada_em end,
    proxima_sincronizacao_em = p_proxima, falha = null, atualizada_em = now()
  where id = p_conexao and estado <> 'desconectada'
  returning conta_id into v_conta;

  if p_concluiu and v_conta is not null then
    delete from public.midia_dias where conexao_id = p_conexao and conta_id <> v_conta;
    delete from public.midia_entidades where conexao_id = p_conexao and conta_id <> v_conta;
  end if;

  insert into public.sincronizacoes (conexao_id, tipo, de, ate, fim, estado, linhas)
    values (p_conexao, p_tipo, p_de, p_ate, now(), 'ok', p_linhas);
end;
$$;

create or replace function public.fonte_falhou(p_conexao uuid, p_tipo text, p_expirada boolean, p_mensagem text, p_proxima timestamptz)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  update public.conexoes set
    estado = case when p_expirada then 'autorizacao_expirada'
                  when estado = 'primeira_sincronizacao' then estado
                  else 'erro' end,
    falha = jsonb_build_object('expirada', p_expirada, 'mensagem', left(p_mensagem, 500), 'em', now(),
                               'novaTentativa', case when p_expirada then null else p_proxima end),
    proxima_sincronizacao_em = case when p_expirada then null else p_proxima end,
    atualizada_em = now()
  where id = p_conexao and estado <> 'desconectada';
  insert into public.sincronizacoes (conexao_id, tipo, fim, estado, erro) values (p_conexao, p_tipo, now(), 'erro', left(p_mensagem, 500));
end;
$$;

-- A fila passa a dizer quando foi a última revisão.
drop function public.fontes_a_sincronizar(integer, interval, uuid);
create function public.fontes_a_sincronizar(p_limite integer, p_prazo interval, p_empresa uuid default null)
returns table (
  id uuid, empresa_id uuid, fonte text, estado public.estado_da_conexao, conta_id text, moeda text, fuso text,
  historico_desde date, sincronizada_ate date, ultima_sincronizacao_em timestamptz, revisada_em timestamptz,
  cifrado text, expira_em timestamptz
)
language plpgsql volatile security definer set search_path = ''
as $$
begin
  return query
  with prontas as (
    select c.id from public.conexoes c
    where c.estado in ('primeira_sincronizacao', 'ativa', 'erro') and c.conta_id is not null
      and c.proxima_sincronizacao_em <= now() and (p_empresa is null or c.empresa_id = p_empresa)
    order by c.proxima_sincronizacao_em
    limit p_limite
    for update skip locked
  ), marcadas as (
    update public.conexoes c set proxima_sincronizacao_em = now() + p_prazo
    from prontas where c.id = prontas.id
    returning c.*
  )
  select m.id, m.empresa_id, m.fonte, m.estado, m.conta_id, m.moeda, m.fuso, m.historico_desde, m.sincronizada_ate,
         m.ultima_sincronizacao_em, m.revisada_em, t.cifrado, t.expira_em
  from marcadas m left join interno.tokens_das_fontes t on t.conexao_id = m.id;
end;
$$;

revoke all on function public.fontes_a_sincronizar(integer, interval, uuid) from public, anon, authenticated;
grant execute on function public.fontes_a_sincronizar(integer, interval, uuid) to service_role;
