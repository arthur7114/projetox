-- Testes das versões do dashboard (supabase/migrations/*_versoes_do_dashboard.sql · PD-210): salvar guarda a anterior,
-- ficam as 10 últimas, restaurar volta e a de agora vira versão. Usa a Norte e a Helena (fundacao_9b); a Carla Dias é
-- só da Aurora.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

set role authenticated;
select teste.como('helena');
do $$
declare
  v_leituras jsonb := '[{"nivel": "dia", "nome": null, "ativas": false}]';
  v_id uuid;
  v jsonb;
  i integer;
begin
  v_id := public.salvar_dashboard(teste.valor('norte')::uuid, 'Versões 9l', null, 'versões', '{"versao": 1, "pecas": [{"id": "p1", "tipo": "numeros", "titulo": "v0", "largura": 12, "metricas": ["investimento"], "dimensao": null, "ordem": null, "limite": null}]}', v_leituras);
  perform teste.guarda('dash_9l', v_id::text);
  perform teste.igual(jsonb_array_length(public.versoes_do_dashboard(teste.valor('norte')::uuid, v_id)), 0, 'dashboard novo, sem versão');

  -- Doze salvamentos: ficam as 10 versões mais novas.
  for i in 1..12 loop
    perform public.salvar_dashboard(teste.valor('norte')::uuid, 'Versões 9l', null, null,
      jsonb_build_object('versao', 1, 'pecas', jsonb_build_array(jsonb_build_object('id', 'p1', 'tipo', 'numeros', 'titulo', 'v' || i, 'largura', 12,
        'metricas', '["investimento"]'::jsonb, 'dimensao', null, 'ordem', null, 'limite', null))), v_leituras, v_id);
  end loop;
  v := public.versoes_do_dashboard(teste.valor('norte')::uuid, v_id);
  perform teste.igual(jsonb_array_length(v), 10, 'ficam as 10 versões mais novas');
  perform teste.guarda('versao_9l', v -> 0 ->> 'id');
  perform teste.igual((v -> 0 ->> 'pecas')::integer, 1, 'com quantas peças');


  perform teste.espera_erro(format($q$ select public.restaurar_versao_do_dashboard(%L, gen_random_uuid()) $q$, teste.valor('norte')), 'nao_encontrado');
  perform teste.espera_erro(format($q$ select public.versoes_do_dashboard(%L, gen_random_uuid()) $q$, teste.valor('norte')), 'nao_encontrado');
  perform teste.espera_erro($q$ select count(*) from public.dashboards_versoes $q$, 'permission denied');
end $$;
reset role;

-- A mais nova é a de antes do último salvar; restaurar volta a ela e a de agora vira versão.
do $$
declare
  v_id uuid := teste.valor('dash_9l')::uuid;
begin
  perform teste.igual((select spec -> 'pecas' -> 0 ->> 'titulo' from public.dashboards_versoes where id = teste.valor('versao_9l')::uuid), 'v11', 'a mais nova é a de antes do último salvar');
end $$;
set role authenticated;
select teste.como('helena');
do $$
begin
  perform public.restaurar_versao_do_dashboard(teste.valor('norte')::uuid, teste.valor('versao_9l')::uuid);
  perform teste.igual((select spec -> 'pecas' -> 0 ->> 'titulo' from public.dashboards where id = teste.valor('dash_9l')::uuid), 'v11', 'restaurar volta àquela versão');
  perform teste.igual(jsonb_array_length(public.versoes_do_dashboard(teste.valor('norte')::uuid, teste.valor('dash_9l')::uuid)), 10, 'continuam 10');
end $$;
reset role;
do $$
begin
  perform teste.igual((select spec -> 'pecas' -> 0 ->> 'titulo' from public.dashboards_versoes where dashboard_id = teste.valor('dash_9l')::uuid order by substituida_em desc, id limit 1), 'v12',
    'e a de agora vira versão');
end $$;

-- Quem não é da empresa não lê nem restaura.
set role authenticated;
select teste.como('carla.dias');
do $$
begin
  perform teste.espera_erro(format($q$ select public.versoes_do_dashboard(%L, %L) $q$, teste.valor('norte'), teste.valor('dash_9l')), 'sem_permissao');
end $$;
reset role;

delete from public.dashboards where id = teste.valor('dash_9l')::uuid;

\echo 'versões do dashboard: todos os testes passaram'
