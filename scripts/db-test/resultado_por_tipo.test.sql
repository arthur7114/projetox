-- Testes do resultado por tipo de campanha (supabase/migrations/*_resultado_por_tipo.sql · PD-213 · L-022). Usa só
-- entidades próprias: Dona cria o espaço (Administradora), Fora não é da empresa.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

insert into auth.users (email, raw_user_meta_data, email_confirmed_at) values
  ('rpt.dona@resultado.test', '{"nome": "Dona do Resultado", "termos_versao": "2026-09"}', now()),
  ('rpt.fora@resultado.test', '{"nome": "Fora do Resultado", "termos_versao": "2026-09"}', now());

set role authenticated;
select teste.como('rpt.dona');
select teste.guarda('rpt_empresa', public.criar_espaco('Loja do Resultado', 'Varejo', 'venda')::text);
do $$
declare
  v_empresa uuid := teste.valor('rpt_empresa')::uuid;
  v jsonb;
begin
  v := public.resultados_por_tipo(v_empresa);
  perform teste.igual(v ->> 'conta', 'compra', 'quem vende conta a compra');
  perform teste.igual((v -> 'tipos' ->> 'leads') || ' ' || (v -> 'tipos' ->> 'trafego') || ' ' || (v -> 'tipos' ->> 'outro'), 'lead nenhum conta', 'o padrão de cada tipo');
  perform teste.igual(jsonb_array_length(v -> 'escolhidos'), 0, 'nada escolhido à mão');

  v := public.salvar_resultados_por_tipo(v_empresa, '{"trafego": "conta", "leads": "lead"}');
  perform teste.igual(v -> 'tipos' ->> 'trafego', 'conta', 'a escolha vale');
  perform teste.igual(v -> 'escolhidos', '["trafego"]'::jsonb, 'o igual ao padrão não grava');
  v := public.salvar_resultados_por_tipo(v_empresa, '{"trafego": "nenhum"}');
  perform teste.igual(jsonb_array_length(v -> 'escolhidos'), 0, 'voltar ao padrão tira a linha');

  perform teste.espera_erro(format($q$ select public.salvar_resultados_por_tipo(%L, '{"banana": "lead"}') $q$, v_empresa), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_resultados_por_tipo(%L, '{"leads": "clique"}') $q$, v_empresa), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_resultados_por_tipo(%L, '[]') $q$, v_empresa), 'dados_invalidos');
end $$;
reset role;

set role authenticated;
select teste.como('rpt.fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.resultados_por_tipo(%L) $q$, teste.valor('rpt_empresa')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.salvar_resultados_por_tipo(%L, '{"leads": "lead"}') $q$, teste.valor('rpt_empresa')), 'sem_permissao');
end $$;
reset role;

\echo 'resultado por tipo: todos os testes passaram'
