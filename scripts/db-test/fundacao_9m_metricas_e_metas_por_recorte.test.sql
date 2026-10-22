-- Testes da métrica personalizada e da meta por recorte (supabase/migrations/*_metricas_e_metas_por_recorte.sql ·
-- PD-213). Usa a Norte e a Helena, Administradora dela (fundacao); a Carla Dias é só da Aurora.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

set role authenticated;
select teste.como('helena');
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
  v_mes date := date_trunc('month', now() at time zone 'America/Sao_Paulo')::date;
  v jsonb;
  v_meta uuid;
begin
  -- A métrica: leads das campanhas de captação com "implante", e um custo por fórmula.
  v := public.salvar_metrica_da_empresa(v_norte, null, '{"nome": " Leads de implante ", "a": "resultados", "unidade": "int", "maiorMelhor": true, "filtroTipo": "leads", "filtroNome": "implante"}');
  perform teste.guarda('metrica_9m', v ->> 'id');
  perform teste.igual(v ->> 'nome', 'Leads de implante', 'salva com o nome sem espaço nas pontas');
  perform teste.igual(v ->> 'filtroTipo' || ' ' || (v ->> 'filtroNome'), 'leads implante', 'com o filtro por tipo e por nome');
  v := public.salvar_metrica_da_empresa(v_norte, null, '{"nome": "Custo por clique no link", "a": "investimento", "operacao": "dividir", "b": "cliques_no_link", "unidade": "brl", "maiorMelhor": false}');
  perform teste.igual(v ->> 'operacao' || ' ' || (v ->> 'b'), 'dividir cliques_no_link', 'a fórmula A ÷ B');
  perform teste.igual(jsonb_array_length(public.metricas_da_empresa(v_norte)), 2, 'as duas na lista');

  perform teste.espera_erro(format($q$ select public.salvar_metrica_da_empresa(%L, null, '{"nome": "leads de implante", "a": "resultados", "unidade": "int"}') $q$, v_norte), 'ja_registrada');
  perform teste.espera_erro(format($q$ select public.salvar_metrica_da_empresa(%L, null, '{"nome": "Sem B", "a": "resultados", "operacao": "dividir", "unidade": "int"}') $q$, v_norte), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_metrica_da_empresa(%L, null, '{"nome": "Fora", "a": "frequencia", "unidade": "int"}') $q$, v_norte), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_metrica_da_empresa(%L, null, '{"nome": "", "a": "resultados", "unidade": "int"}') $q$, v_norte), 'dados_invalidos');

  -- A meta por recorte: a métrica padrão num tipo de campanha, e a meta de uma métrica personalizada.
  v_meta := public.salvar_meta_por_recorte(v_norte, v_mes, 'leads', null, 'vendas', 50);
  perform teste.guarda('meta_9m', v_meta::text);
  perform teste.igual(public.salvar_meta_por_recorte(v_norte, v_mes, 'leads', null, 'vendas', 60), v_meta, 'a mesma métrica, recorte e mês é a mesma meta');
  perform public.salvar_meta_por_recorte(v_norte, v_mes, null, teste.valor('metrica_9m')::uuid, null, 30);
  v := public.metas_por_recorte_da_empresa(v_norte, v_mes);
  perform teste.igual(jsonb_array_length(v), 2, 'as duas metas do mês');
  perform teste.igual((v -> 0 ->> 'alvo')::numeric, 60::numeric, 'com o alvo trocado');
  perform teste.igual(v -> 1 -> 'personalizada' ->> 'nome', 'Leads de implante', 'a da métrica personalizada traz a fórmula');
  perform teste.igual((public.metricas_da_empresa(v_norte) -> 0 ->> 'metas')::integer, 1, 'a métrica diz em quantas metas é usada');

  perform teste.espera_erro(format($q$ select public.salvar_meta_por_recorte(%L, %L, 'leads', null, null, 10) $q$, v_norte, v_mes), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_meta_por_recorte(%L, %L, 'leads', %L, 'vendas', 10) $q$, v_norte, v_mes, teste.valor('metrica_9m')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_meta_por_recorte(%L, %L, 'leads', null, 'vendas', 0) $q$, v_norte, v_mes), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_meta_por_recorte(%L, %L, null, gen_random_uuid(), null, 10) $q$, v_norte, v_mes), 'nao_encontrado');

  -- Arquivar a métrica: some da lista, a meta que a usa continua lendo a fórmula.
  perform public.arquivar_metrica_da_empresa(v_norte, teste.valor('metrica_9m')::uuid);
  perform teste.igual(jsonb_array_length(public.metricas_da_empresa(v_norte)), 1, 'arquivada, sai das escolhas');
  perform teste.igual((public.metas_por_recorte_da_empresa(v_norte, v_mes) -> 1 -> 'personalizada' ->> 'arquivada')::boolean, true, 'e a meta segue com a fórmula');
  perform teste.espera_erro(format($q$ select public.salvar_meta_por_recorte(%L, %L, null, %L, null, 10) $q$, v_norte, v_mes, teste.valor('metrica_9m')), 'nao_encontrado');

  perform public.excluir_meta_por_recorte(v_norte, v_meta);
  perform teste.igual(jsonb_array_length(public.metas_por_recorte_da_empresa(v_norte, v_mes)), 1, 'excluir tira a meta');
  perform teste.espera_erro(format($q$ select public.excluir_meta_por_recorte(%L, %L) $q$, v_norte, v_meta), 'nao_encontrado');
  perform teste.espera_erro($q$ select count(*) from public.metas_por_recorte $q$, 'permission denied');
end $$;
reset role;

-- Quem não é da empresa não lê, não cria métrica nem meta.
set role authenticated;
select teste.como('carla.dias');
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
begin
  perform teste.espera_erro(format($q$ select public.metricas_da_empresa(%L) $q$, v_norte), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.salvar_metrica_da_empresa(%L, null, '{"nome": "x", "a": "resultados", "unidade": "int"}') $q$, v_norte), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.salvar_meta_por_recorte(%L, current_date - extract(day from current_date)::int + 1, 'leads', null, 'vendas', 1) $q$, v_norte), 'sem_permissao');
end $$;
reset role;

-- A detecção continua só com as metas da conta toda: as por recorte não viram achado.
do $$
begin
  perform teste.igual((select count(*) from public.achados where empresa_id = teste.valor('norte')::uuid and metrica = 'meta_9m')::integer, 0, 'meta por recorte não vira achado');
end $$;

delete from public.metas_por_recorte where empresa_id = teste.valor('norte')::uuid;
delete from public.metricas_da_empresa where empresa_id = teste.valor('norte')::uuid;

\echo 'métricas e metas por recorte: todos os testes passaram'
