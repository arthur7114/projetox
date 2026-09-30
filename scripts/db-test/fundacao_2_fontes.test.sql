-- Testes das fontes (supabase/migrations/*_fontes.sql). Continua o estado de fundacao.test.sql (roda depois dele,
-- pela ordem do nome): Norte com Arthur e Helena (Administradores), Aurora com Arthur (Administrador) e Carla (Membro).

\set ON_ERROR_STOP 1
set client_min_messages = warning;

create function teste.como_job() returns void
language plpgsql security definer set search_path = ''
as $$ begin perform set_config('request.jwt.claims', '{"role": "service_role"}', false); end $$;
grant execute on function teste.como_job() to service_role, authenticated, anon;
grant usage on schema teste to service_role;
grant execute on all functions in schema teste to service_role;

-- ─── Autorizar (retorno do login na fonte, pelo job) ─────────────────────────────────────────────────────────

set role service_role;
select teste.como_job();
do $$
begin
  perform teste.igual(public.fonte_guardar_autorizacao(teste.valor('norte')::uuid, teste.id('arthur'), 'meta_ads', 'cifrado-norte', now() + interval '60 days'),
    'autorizada', 'autorizar sem conta: espera a escolha');
  perform teste.igual(public.fonte_guardar_autorizacao(teste.valor('aurora')::uuid, teste.id('arthur'), 'meta_ads', 'cifrado-aurora', null),
    'autorizada', 'Aurora autorizada');
  perform teste.espera_erro(format($q$ select public.fonte_guardar_autorizacao(%L, %L, 'meta_ads', 'x', null) $q$,
    teste.valor('aurora'), teste.id('carla.dias')), 'sem_permissao');
end $$;
reset role;

-- ─── A sessão da pessoa não chega ao token ────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
declare v jsonb := public.conexoes_da_empresa(teste.valor('norte')::uuid);
begin
  perform teste.igual(jsonb_array_length(v), 1, 'Norte tem a conexão da Meta');
  perform teste.igual(v -> 0 ->> 'estado', 'autorizada', 'estado autorizada');
  perform teste.igual(position('cifrado' in v::text), 0, 'nenhum token na leitura da tela');
  perform teste.espera_erro('select * from interno.tokens_das_fontes', 'permission denied');
  perform teste.espera_erro(format($q$ select * from public.fonte_token(%L) $q$, (v -> 0 ->> 'id')), 'permission denied');
  perform teste.espera_erro(format($q$ select public.fonte_gravar_dias(%L, 'act_1', '[]') $q$, (v -> 0 ->> 'id')), 'permission denied');
  perform teste.espera_erro('select * from public.fontes_a_sincronizar(10, interval ''1 minute'')', 'permission denied');
end $$;

-- ─── Escolher conta ───────────────────────────────────────────────────────────────────────────────────────────

do $$
begin
  perform public.escolher_conta_da_fonte(teste.valor('norte')::uuid, 'meta_ads', 'act_1', 'Norte Meta', 'BRL', 'America/Sao_Paulo', current_date - 395);
  perform teste.igual(public.conexoes_da_empresa(teste.valor('norte')::uuid) -> 0 ->> 'estado', 'primeira_sincronizacao', 'escolher a conta começa a primeira sincronização');
  -- Mesma conta em outra empresa do mesmo espaço: não.
  perform teste.espera_erro(format($q$ select public.escolher_conta_da_fonte(%L, 'meta_ads', 'act_1', 'x', 'BRL', 'America/Sao_Paulo', current_date) $q$,
    teste.valor('aurora')), 'conta_em_uso');
  perform public.escolher_conta_da_fonte(teste.valor('aurora')::uuid, 'meta_ads', 'act_2', 'Aurora Meta', 'BRL', 'America/Sao_Paulo', current_date - 395);
  perform teste.espera_erro(format($q$ select public.escolher_conta_da_fonte(%L, 'meta_ads', 'act_9', 'x', 'BRL', 'x', current_date) $q$,
    teste.valor('terceira')), 'sem_autorizacao');
end $$;

select teste.como('carla.dias');
do $$
begin
  perform teste.igual(jsonb_array_length(public.conexoes_da_empresa(teste.valor('aurora')::uuid)), 1, 'Membro lê a conexão da Aurora');
  perform teste.igual(jsonb_array_length(public.conexoes_da_empresa(teste.valor('norte')::uuid)), 0, 'Membro da Aurora não lê a da Norte');
  perform teste.espera_erro(format($q$ select public.escolher_conta_da_fonte(%L, 'meta_ads', 'act_3', 'x', 'BRL', 'x', current_date) $q$,
    teste.valor('aurora')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.pedir_sincronizacao(%L, 'meta_ads') $q$, teste.valor('aurora')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.desconectar_fonte(%L, 'meta_ads') $q$, teste.valor('aurora')), 'sem_permissao');
end $$;
reset role;

-- ─── Fila do job e gravação ───────────────────────────────────────────────────────────────────────────────────

set role service_role;
select teste.como_job();
do $$
declare
  v_n integer;
  v_norte uuid := (select id from public.conexoes where empresa_id = teste.valor('norte')::uuid);
begin
  perform teste.guarda('conexao_norte', v_norte::text);
  perform teste.igual((select count(*) from public.fontes_a_sincronizar(10, interval '15 minutes'))::int, 2, 'fila: as duas conexões na hora');
  perform teste.igual((select count(*) from public.fontes_a_sincronizar(10, interval '15 minutes'))::int, 0, 'fila: conexão pega não sai de novo');

  perform teste.igual(public.fonte_gravar_entidades(v_norte, 'act_1', '[
    {"nivel":"campanha","id":"c1","nome":"Prospecção","status":"ACTIVE","objetivo":"OUTCOME_SALES","orcamentoDiario":"150.00"},
    {"nivel":"conjunto","id":"s1","pai":"c1","nome":"Interesses","status":"ACTIVE"},
    {"nivel":"anuncio","id":"a1","pai":"s1","nome":"Vídeo 1","status":"ACTIVE"}]'::jsonb), 3, 'grava campanha, conjunto e anúncio');
  -- Nome que só a métrica traz: cria o arquivado sem status e renomeia o existente sem apagar o status dele.
  perform teste.igual(public.fonte_gravar_nomes(v_norte, 'act_1', '[
    {"nivel":"campanha","id":"c1","nome":"Prospecção BR"},
    {"nivel":"campanha","id":"c9","nome":"Black Friday 2025"}]'::jsonb), 2, 'grava nomes das métricas');
  perform teste.igual((select nome || ' ' || status || ' ' || objetivo from public.midia_entidades where conexao_id = v_norte and id_externo = 'c1'),
    'Prospecção BR ACTIVE OUTCOME_SALES', 'nome novo mantém status e objetivo');
  perform teste.igual((select count(*) from public.midia_entidades where conexao_id = v_norte and id_externo = 'c9' and status is null)::int, 1, 'arquivada entra sem status');
  v_n := public.fonte_gravar_dias(v_norte, 'act_1', '[
    {"campanha":"c1","conjunto":"s1","anuncio":"a1","dia":"2026-09-28","investimento":"120.50","impressoes":"10000","cliques":"210","cliquesNoLink":"180","acoes":{"omni_purchase":4},"valores":{"omni_purchase":890.1}},
    {"campanha":"c1","conjunto":"s1","anuncio":"a1","dia":"2026-09-29","investimento":"99","impressoes":"8000","cliques":"150","cliquesNoLink":"120"}]'::jsonb);
  perform teste.igual(v_n, 2, 'grava dois dias');
  -- De novo o mesmo dia (a atribuição mudou): atualiza, não duplica.
  perform public.fonte_gravar_dias(v_norte, 'act_1', '[{"campanha":"c1","conjunto":"s1","anuncio":"a1","dia":"2026-09-29","investimento":"101","impressoes":"8100","cliques":"151","cliquesNoLink":"121"}]'::jsonb);
  perform teste.igual((select count(*) from public.midia_dias where conexao_id = v_norte)::int, 2, 'o mesmo dia atualiza');
  perform teste.igual((select investimento from public.midia_dias where conexao_id = v_norte and dia = '2026-09-29'), 101::numeric, 'investimento atualizado');
  -- Linha de uma conta anterior: sai quando a primeira sincronização da conta nova termina.
  perform public.fonte_gravar_dias(v_norte, 'act_antiga', '[{"campanha":"cx","conjunto":"sx","anuncio":"ax","dia":"2026-09-01","investimento":"10"}]'::jsonb);

  perform public.fonte_concluir_rodada(v_norte, 'primeira', current_date - 395, '2026-09-20', 2, false, now());
  perform teste.igual((select estado::text from public.conexoes where id = v_norte), 'primeira_sincronizacao', 'rodada parcial não encerra');
  perform teste.igual((select sincronizada_ate from public.conexoes where id = v_norte), '2026-09-20'::date, 'progresso guardado');
  perform public.fonte_concluir_rodada(v_norte, 'primeira', '2026-09-21', '2026-09-29', 1, true, now() + interval '1 day');
  perform teste.igual((select estado::text from public.conexoes where id = v_norte), 'ativa', 'primeira sincronização concluída: ativa');
  perform teste.igual((select count(*) from public.midia_dias where conexao_id = v_norte and conta_id = 'act_antiga')::int, 0, 'a conta anterior sai');
  perform teste.igual((select count(*) from public.sincronizacoes where conexao_id = v_norte and estado = 'ok')::int, 2, 'histórico das rodadas');
end $$;
reset role;

-- Isolamento das métricas
set role authenticated;
select teste.como('helena');
do $$
begin
  perform teste.igual((select count(*) from public.midia_dias)::int, 2, 'Administradora da Norte lê as métricas da Norte');
  perform teste.igual((select count(*) from public.midia_entidades)::int, 4, 'e as entidades (com a arquivada)');
end $$;
select teste.como('carla.dias');
do $$
begin
  perform teste.igual((select count(*) from public.midia_dias)::int, 0, 'Membro da Aurora não lê as métricas da Norte');
end $$;
select teste.como('fora');
do $$
begin
  perform teste.igual((select count(*) from public.conexoes)::int, 0, 'de fora: nenhuma conexão');
  perform teste.igual((select count(*) from public.sincronizacoes)::int, 0, 'de fora: nenhum histórico');
end $$;
reset role;

-- ─── Falha, Reconectar, Tentar agora, Desconectar ─────────────────────────────────────────────────────────────

set role service_role;
select teste.como_job();
do $$
declare v_norte uuid := teste.valor('conexao_norte')::uuid;
begin
  perform public.fonte_falhou(v_norte, 'diaria', true, 'Error validating access token', null);
  perform teste.igual((select estado::text from public.conexoes where id = v_norte), 'autorizacao_expirada', 'token vencido: autorização expirada');
  perform teste.igual((select proxima_sincronizacao_em from public.conexoes where id = v_norte), null::timestamptz, 'expirada sai da fila');
  perform teste.igual(public.fonte_guardar_autorizacao(teste.valor('norte')::uuid, teste.id('helena'), 'meta_ads', 'cifrado-novo', now() + interval '60 days'),
    'ativa', 'reconectar volta a sincronizar a mesma conta');
  perform public.fonte_falhou(v_norte, 'diaria', false, 'Service temporarily unavailable', now() + interval '30 minutes');
  perform teste.igual((select estado::text from public.conexoes where id = v_norte), 'erro', 'erro de sincronização');
  perform teste.igual((select (falha ->> 'novaTentativa') is not null from public.conexoes where id = v_norte), true, 'erro tem nova tentativa');
end $$;
reset role;

set role authenticated;
select teste.como('helena');
do $$
declare v_norte uuid := teste.valor('conexao_norte')::uuid;
begin
  perform public.pedir_sincronizacao(teste.valor('norte')::uuid, 'meta_ads');
  perform teste.igual((select proxima_sincronizacao_em <= now() from public.conexoes where id = v_norte), true, 'Tentar agora põe na fila');
  perform public.desconectar_fonte(teste.valor('norte')::uuid, 'meta_ads');
  perform teste.igual(public.conexoes_da_empresa(teste.valor('norte')::uuid) -> 0 ->> 'estado', 'desconectada', 'desconectada');
  perform teste.igual((select count(*) from public.midia_dias)::int, 2, 'desconectar mantém os dados');
  perform teste.espera_erro(format($q$ select public.pedir_sincronizacao(%L, 'meta_ads') $q$, teste.valor('norte')), 'nao_conectada');
end $$;
reset role;

set role service_role;
select teste.como_job();
do $$
begin
  perform teste.igual((select count(*) from public.fonte_token(teste.valor('conexao_norte')::uuid))::int, 0, 'desconectar apaga o token');
  update public.conexoes set proxima_sincronizacao_em = now() - interval '1 minute';
  perform teste.igual((select count(*) from public.fontes_a_sincronizar(10, interval '1 minute') where empresa_id = teste.valor('norte')::uuid)::int, 0,
    'desconectada não entra na fila');
end $$;
reset role;

\echo 'fontes: todos os testes passaram'
