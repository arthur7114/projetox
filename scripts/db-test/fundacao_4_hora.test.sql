-- Testes da sincronização de hora em hora (supabase/migrations/*_hora_em_hora.sql · PD-082). Continua o estado de
-- fundacao_3_leitura.test.sql: a conexão da Norte está desconectada, com os dados de act_1.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- Rodada que termina ou falha depois de desconectar não volta a conexão para ativa.
set role service_role;
select teste.como_job();
do $$
declare v_norte uuid := teste.valor('conexao_norte')::uuid;
begin
  perform public.fonte_concluir_rodada(v_norte, 'hora', '2026-09-28', '2026-09-30', 0, true, now());
  perform teste.igual((select estado::text from public.conexoes where id = v_norte), 'desconectada', 'rodada concluída depois de desconectar não reativa');
  perform public.fonte_falhou(v_norte, 'hora', false, 'Service temporarily unavailable', now());
  perform teste.igual((select estado::text from public.conexoes where id = v_norte), 'desconectada', 'falha depois de desconectar não muda o estado');
end $$;
reset role;

-- Reconectada (como o retorno do login faria) para testar a revisão.
update public.conexoes set estado = 'ativa', revisada_em = null, proxima_sincronizacao_em = now() - interval '1 minute'
  where id = teste.valor('conexao_norte')::uuid;

set role service_role;
select teste.como_job();
do $$
declare v_norte uuid := teste.valor('conexao_norte')::uuid;
begin
  perform teste.igual((select revisada_em from public.fontes_a_sincronizar(10, interval '5 minutes') where id = v_norte), null::timestamptz,
    'a fila diz que nunca houve revisão');
  perform public.fonte_concluir_rodada(v_norte, 'hora', '2026-09-28', '2026-09-30', 3, true, now() + interval '50 minutes');
  perform teste.igual((select revisada_em from public.conexoes where id = v_norte), null::timestamptz, 'rodada de hora não conta como revisão');
  perform teste.igual((select sincronizada_ate from public.conexoes where id = v_norte), '2026-09-30'::date, 'a de hora avança até hoje');
  perform public.fonte_concluir_rodada(v_norte, 'revisao', '2026-09-03', '2026-09-30', 28, true, now() + interval '50 minutes');
  perform teste.igual((select revisada_em is not null from public.conexoes where id = v_norte), true, 'revisão concluída fica registrada');
  -- As duas de depois de desconectar também ficam no histórico (o que rodou, mesmo sem mudar a conexão).
  perform teste.igual((select count(*) from public.sincronizacoes where conexao_id = v_norte and tipo in ('hora', 'revisao'))::int, 4,
    'histórico das rodadas de hora e da revisão');
end $$;
reset role;

\echo 'hora em hora: todos os testes passaram'
