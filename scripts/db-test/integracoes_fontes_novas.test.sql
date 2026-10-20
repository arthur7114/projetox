-- Testes das fontes novas (supabase/migrations/*_integracoes_fontes_novas.sql). Roda depois dos fundacao_* (ordem do
-- nome): Norte e Aurora no mesmo espaço, Arthur Administrador das duas, Carla Membro da Aurora; a Norte já tem a Meta
-- Ads conectada (fundacao_2_fontes.test.sql).

\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- ─── Autorizar e definir a conta (retorno do login, pelo job) ─────────────────────────────────────────────────

set role service_role;
select teste.como_job();
do $$
declare
  v_aurora uuid := teste.valor('aurora')::uuid;
  v_norte uuid := teste.valor('norte')::uuid;
begin
  perform teste.igual(public.fonte_guardar_autorizacao(v_norte, teste.id('arthur'), 'ga4', 'cifrado-google', null), 'autorizada', 'GA4 autorizado espera a propriedade');
  perform teste.igual(public.fonte_guardar_autorizacao(v_aurora, teste.id('arthur'), 'rd_station_crm', 'cifrado-rd', null), 'autorizada', 'RD Station CRM autorizado');
  perform teste.espera_erro(format($q$ select public.fonte_guardar_autorizacao(%L, %L, 'pipedrive', 'x', null) $q$, v_norte, teste.id('arthur')), 'conexoes_fonte_check');

  perform public.fonte_definir_conta(v_aurora, teste.id('arthur'), 'rd_station_crm', 'rd:abc', 'Funil padrão', 'BRL', 'America/Sao_Paulo', current_date - 395);
  perform teste.igual((select estado::text from public.conexoes where empresa_id = v_aurora and fonte = 'rd_station_crm'), 'primeira_sincronizacao',
    'definir a conta começa a primeira sincronização');
  perform teste.igual((select conectada_por from public.conexoes where empresa_id = v_aurora and fonte = 'rd_station_crm'), teste.id('arthur'), 'quem conectou é a pessoa do estado');
  perform teste.espera_erro(format($q$ select public.fonte_definir_conta(%L, %L, 'rd_station_crm', 'rd:x', 'x', 'BRL', 'x', current_date) $q$,
    v_aurora, teste.id('carla.dias')), 'sem_permissao');
  -- Sem autorização na fonte: não define.
  perform teste.espera_erro(format($q$ select public.fonte_definir_conta(%L, %L, 'hubspot', '1', 'x', 'BRL', 'x', current_date) $q$,
    v_norte, teste.id('arthur')), 'sem_autorizacao');
  -- A mesma conta em outra empresa do espaço: não.
  perform public.fonte_guardar_autorizacao(v_norte, teste.id('arthur'), 'rd_station_crm', 'cifrado-rd-2', null);
  perform teste.espera_erro(format($q$ select public.fonte_definir_conta(%L, %L, 'rd_station_crm', 'rd:abc', 'x', 'BRL', 'x', current_date) $q$,
    v_norte, teste.id('arthur')), 'conta_em_uso');
  perform teste.guarda('conexao_rd', (select id::text from public.conexoes where empresa_id = v_aurora and fonte = 'rd_station_crm'));
end $$;

-- ─── Gravar as métricas de uma janela ─────────────────────────────────────────────────────────────────────────

do $$
declare
  v_c uuid := teste.valor('conexao_rd')::uuid;
  v_n integer;
begin
  v_n := public.fonte_gravar_metricas(v_c, 'rd:abc', current_date - 2, current_date, array['total', 'etapa'], true, jsonb_build_array(
    jsonb_build_object('recorte', 'total', 'dia', current_date - 2, 'valores', jsonb_build_object('negocios', 3, 'ganhos', 1, 'valorGanho', 1000)),
    jsonb_build_object('recorte', 'total', 'dia', current_date - 1, 'valores', jsonb_build_object('negocios', 2, 'ganhos', 2, 'valorGanho', 500.5)),
    jsonb_build_object('recorte', 'etapa', 'chave', 'Proposta', 'dia', current_date, 'valores', jsonb_build_object('abertos', 4, 'valorAberto', 8000)),
    jsonb_build_object('recorte', 'etapa', 'chave', 'Contato', 'dia', current_date, 'valores', jsonb_build_object('abertos', 9, 'valorAberto', 3000)),
    -- Fora da janela: não entra.
    jsonb_build_object('recorte', 'total', 'dia', current_date - 30, 'valores', jsonb_build_object('negocios', 99))
  ));
  perform teste.igual(v_n, 4, 'grava só os dias da janela');
  -- A mesma janela de novo, sem um dos dias: o que sumiu sai.
  v_n := public.fonte_gravar_metricas(v_c, 'rd:abc', current_date - 2, current_date - 1, array['total'], true, jsonb_build_array(
    jsonb_build_object('recorte', 'total', 'dia', current_date - 2, 'valores', jsonb_build_object('negocios', 3, 'ganhos', 1, 'valorGanho', 1000))
  ));
  perform teste.igual((select count(*)::integer from public.fonte_dias where conexao_id = v_c and recorte = 'total'), 1, 'limpar a janela tira o dia que a fonte deixou de mandar');
  perform teste.igual((select count(*)::integer from public.fonte_dias where conexao_id = v_c and recorte = 'etapa'), 2, 'limpar só toca os recortes da janela');
  perform public.fonte_gravar_metricas(v_c, 'rd:abc', current_date - 1, current_date - 1, array['total'], false, jsonb_build_array(
    jsonb_build_object('recorte', 'total', 'dia', current_date - 1, 'valores', jsonb_build_object('negocios', 2, 'ganhos', 2, 'valorGanho', 500.5))
  ));
  perform public.fonte_concluir_rodada(v_c, 'primeira', current_date - 2, current_date, 3, true, now() + interval '50 minutes');
  perform teste.igual((select estado::text from public.conexoes where id = v_c), 'ativa', 'a rodada concluída deixa a fonte ativa');
end $$;
reset role;

-- ─── Leitura de quem é da empresa ─────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('carla.dias');
do $$
declare
  v_aurora uuid := teste.valor('aurora')::uuid;
  v jsonb;
begin
  v := public.fonte_somas(v_aurora, array['hubspot', 'rd_station_crm'], 'total', current_date - 10, current_date, 'dia');
  perform teste.igual(v ->> 'fonte', 'rd_station_crm', 'a primeira fonte da lista com dado');
  perform teste.igual(jsonb_array_length(v -> 'linhas'), 2, 'um item por dia com dado');
  perform teste.igual((v -> 'linhas' -> 1 -> 'valores' ->> 'valorGanho')::numeric, 500.5, 'valores somados por dia');

  v := public.fonte_somas(v_aurora, array['rd_station_crm'], 'total', current_date - 10, current_date, 'chave', 'negocios');
  perform teste.igual((v -> 'linhas' -> 0 -> 'valores' ->> 'negocios')::numeric, 5::numeric, 'no período, a soma dos dias');

  v := public.fonte_somas(v_aurora, array['rd_station_crm'], 'etapa', current_date - 10, current_date, 'retrato', 'abertos');
  perform teste.igual(v -> 'linhas' -> 0 ->> 'chave', 'Contato', 'retrato do último dia, do maior ao menor');
  perform teste.igual((v ->> 'dia')::date, current_date, 'o dia do retrato');

  v := public.fonte_somas(v_aurora, array['rd_station_crm'], 'etapa', current_date - 10, current_date, 'dia_chave', 'abertos', 1);
  perform teste.igual(jsonb_array_length(v -> 'linhas'), 1, 'dia_chave respeita o limite de chaves');

  v := public.fonte_somas(v_aurora, array['ga4'], 'total', current_date - 10, current_date, 'dia');
  perform teste.igual(jsonb_array_length(v -> 'linhas'), 0, 'fonte sem conexão: lista vazia');

  perform teste.espera_erro(format($q$ select public.fonte_somas(%L, array['rd_station_crm'], 'total', current_date, current_date, 'tudo') $q$, v_aurora), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.fonte_somas(%L, array['rd_station_crm'], 'total', current_date, current_date, 'dia') $q$, teste.valor('norte')), 'sem_permissao');
  perform teste.igual((select count(*)::integer from public.fonte_dias), 4, 'a RLS mostra as métricas da empresa dela');
  perform teste.espera_erro(format($q$ select public.fonte_gravar_metricas(%L, 'x', current_date, current_date, array['total'], true, '[]') $q$, teste.valor('conexao_rd')), 'permission denied');
  perform teste.espera_erro(format($q$ select public.fonte_definir_conta(%L, %L, 'rd_station_crm', 'x', 'x', 'BRL', 'x', current_date) $q$, v_aurora, teste.id('arthur')), 'permission denied');
end $$;

select teste.como('arthur');
do $$
begin
  perform teste.igual((select count(*)::integer from public.fonte_dias where conexao_id = teste.valor('conexao_rd')::uuid), 4, 'Administrador lê as métricas');
end $$;
reset role;

-- ─── Trocar a conta: a anterior sai quando a primeira sincronização termina ───────────────────────────────────

set role service_role;
select teste.como_job();
do $$
declare
  v_c uuid := teste.valor('conexao_rd')::uuid;
begin
  perform public.fonte_definir_conta(teste.valor('aurora')::uuid, teste.id('arthur'), 'rd_station_crm', 'rd:novo', 'Outro funil', 'BRL', 'America/Sao_Paulo', current_date - 395);
  perform public.fonte_gravar_metricas(v_c, 'rd:novo', current_date, current_date, array['total'], true,
    jsonb_build_array(jsonb_build_object('recorte', 'total', 'dia', current_date, 'valores', jsonb_build_object('negocios', 1))));
  perform teste.igual((select count(*)::integer from public.fonte_dias where conexao_id = v_c), 5, 'até terminar, a conta anterior fica');
  perform public.fonte_limpar_conta_anterior(v_c);
  perform teste.igual((select count(*)::integer from public.fonte_dias where conexao_id = v_c), 1, 'terminada, só a conta nova');
end $$;
reset role;

do $$
begin
  perform teste.igual(interno.nome_da_fonte('rd_station_crm'), 'RD Station CRM', 'nome da marca no aviso');
  perform teste.igual(interno.nome_da_fonte('hubspot'), 'HubSpot', 'nome da marca no aviso');
  perform teste.igual(interno.nome_da_fonte('meta_ads'), 'Meta Ads', 'a Meta segue igual');
end $$;

\echo 'integrações, fontes novas: todos os testes passaram'
