-- Verificação da decisão na data (PD-098 · L-010). `triar_achado` grava `decisao.verificarEm`; aqui alguém lê.
-- Roda logo depois de `interno.detectar`, na mesma transação: o que a detecção acabou de reafirmar tem `detectado_em = now()`.
--   regra parou de disparar  → resolvido (a decisão funcionou)
--   regra ainda dispara      → volta a Precisa de ação (aberto), com aviso no sino; a decisão sai do achado e fica no histórico
-- O critério escrito é texto livre, para a pessoa; quem confere na data é a própria regra, com a janela relida.

create function interno.verificar_decisoes(p_empresa uuid) returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  a public.achados;
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_decisao text;
begin
  for a in
    select * from public.achados x
    where x.empresa_id = p_empresa and x.estado = 'decidido'
      and (x.decisao ->> 'verificarEm')::date <= v_hoje
    for update
  loop
    v_decisao := left(coalesce(a.decisao ->> 'texto', ''), 200);
    if a.detectado_em = now() then
      update public.achados set
        estado = 'aberto', decisao = null,
        historico = historico || jsonb_build_array(jsonb_build_object('em', now(),
          'texto', 'Verificação em ' || to_char((a.decisao ->> 'verificarEm')::date, 'DD/MM') || ': a regra ainda dispara, voltou para Precisa de ação. Decisão: ' || v_decisao))
      where id = a.id;
      perform interno.notificar_empresa(a.empresa_id, 'achado', 'A decisão não resolveu: ' || a.titulo,
        coalesce(a.entidade_nome, '') || ' continua fora do critério na verificação.', '/intelligence/' || a.id,
        'verificacao:' || a.id || ':' || (a.decisao ->> 'verificarEm'));
    else
      update public.achados set
        estado = 'resolvido', resolvido_em = now(),
        historico = historico || jsonb_build_array(jsonb_build_object('em', now(),
          'texto', 'Verificação em ' || to_char((a.decisao ->> 'verificarEm')::date, 'DD/MM') || ': a regra parou de disparar, resolvido. Decisão: ' || v_decisao))
      where id = a.id;
    end if;
  end loop;
end;
$$;

revoke all on function interno.verificar_decisoes(uuid) from public, anon, authenticated;

-- A rodada concluída verifica as decisões vencidas depois da detecção (o resto igual a 20261019120000_resultado_da_conta.sql).
create or replace function public.fonte_concluir_rodada(
  p_conexao uuid, p_tipo text, p_de date, p_ate date, p_linhas integer, p_concluiu boolean, p_proxima timestamptz
)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_conta text;
  v_empresa uuid;
begin
  update public.conexoes set
    sincronizada_ate = greatest(coalesce(sincronizada_ate, p_ate), p_ate),
    estado = case when p_concluiu or estado = 'erro' then 'ativa' else estado end,
    ultima_sincronizacao_em = case when p_concluiu or estado <> 'primeira_sincronizacao' then now() else ultima_sincronizacao_em end,
    revisada_em = case when p_concluiu and p_tipo in ('primeira', 'revisao') then now() else revisada_em end,
    proxima_sincronizacao_em = p_proxima, falha = null, atualizada_em = now()
  where id = p_conexao and estado <> 'desconectada'
  returning conta_id, empresa_id into v_conta, v_empresa;

  if p_concluiu and v_conta is not null then
    delete from public.midia_dias where conexao_id = p_conexao and conta_id <> v_conta;
    delete from public.midia_entidades where conexao_id = p_conexao and conta_id <> v_conta;
  end if;

  insert into public.sincronizacoes (conexao_id, tipo, de, ate, fim, estado, linhas)
    values (p_conexao, p_tipo, p_de, p_ate, now(), 'ok', p_linhas);

  if p_concluiu and v_empresa is not null then
    perform interno.ajustar_vocabulario(v_empresa);
    perform interno.detectar(v_empresa);
    perform interno.verificar_decisoes(v_empresa);
  end if;
end;
$$;
