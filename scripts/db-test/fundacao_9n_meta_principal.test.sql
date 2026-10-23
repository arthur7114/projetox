-- Testes da meta Principal (supabase/migrations/*_meta_principal.sql · PD-213). Usa a Norte e a Helena,
-- Administradora dela (fundacao); a Carla Dias é só da Aurora.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- O mês de teste fica longe do corrente: as metas da Norte que outros testes usam não mudam.
set role authenticated;
select teste.como('helena');
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
  v_mes date := (date_trunc('month', now() at time zone 'America/Sao_Paulo') + interval '1 month')::date;
  v jsonb;
begin
  perform public.salvar_meta(v_norte, 'leads', v_mes, 100);
  perform public.salvar_meta(v_norte, 'cpl', v_mes, 40);
  v := public.metas_da_empresa(v_norte, v_mes) -> 'metas';
  perform teste.igual((select count(*) from jsonb_array_elements(v) x where (x ->> 'principal')::boolean)::integer, 0, 'sem escolha, nenhuma marcada');

  perform public.marcar_meta_principal(v_norte, 'cpl', v_mes);
  v := public.metas_da_empresa(v_norte, v_mes) -> 'metas';
  perform teste.igual((select x ->> 'metrica' from jsonb_array_elements(v) x where (x ->> 'principal')::boolean), 'cpl', 'a escolhida fica marcada');

  perform public.marcar_meta_principal(v_norte, 'leads', v_mes);
  v := public.metas_da_empresa(v_norte, v_mes) -> 'metas';
  perform teste.igual((select string_agg(x ->> 'metrica', ',') from jsonb_array_elements(v) x where (x ->> 'principal')::boolean), 'leads', 'trocar tira a marca da outra');

  perform public.salvar_meta(v_norte, 'leads', v_mes, 120);
  perform teste.igual((select principal from public.metas where empresa_id = v_norte and metrica = 'leads' and mes = v_mes), true, 'mudar o alvo mantém a marca');

  perform teste.espera_erro(format($q$ select public.marcar_meta_principal(%L, 'roas', %L) $q$, v_norte, v_mes), 'nao_encontrado');

  perform public.excluir_meta(v_norte, 'leads', v_mes);
  v := public.metas_da_empresa(v_norte, v_mes) -> 'metas';
  perform teste.igual((select count(*) from jsonb_array_elements(v) x where (x ->> 'principal')::boolean)::integer, 0, 'excluir a principal leva a marca junto');
end $$;
reset role;

-- Quem não é da empresa não escolhe a principal.
set role authenticated;
select teste.como('carla.dias');
do $$
begin
  perform teste.espera_erro(format($q$ select public.marcar_meta_principal(%L, 'cpl', %L) $q$, teste.valor('norte'),
    (date_trunc('month', now() at time zone 'America/Sao_Paulo') + interval '1 month')::date), 'sem_permissao');
end $$;
reset role;

-- O índice garante uma só por mês, mesmo por fora da função.
do $$
declare
  v_mes date := (date_trunc('month', now() at time zone 'America/Sao_Paulo') + interval '1 month')::date;
begin
  insert into public.metas (empresa_id, metrica, mes, alvo, principal) values (teste.valor('norte')::uuid, 'roas', v_mes, 3, true);
  perform teste.espera_erro(format($q$ update public.metas set principal = true where empresa_id = %L and mes = %L and metrica = 'cpl' $q$, teste.valor('norte'), v_mes), 'metas_uma_principal_por_mes');
  delete from public.metas where empresa_id = teste.valor('norte')::uuid and mes = v_mes;
end $$;

\echo 'meta principal: todos os testes passaram'
