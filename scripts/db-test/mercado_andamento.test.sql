-- Testes do andamento do projeto do Mercado (supabase/migrations/*_mercado_andamento_do_projeto.sql · PD-159): o estado
-- de cada etapa (feita ou pulada), a configuração rápida e o polegar dos cartões do resumo. Usa a Terceira da fundação
-- (do espaço do Arthur, sem projeto ainda); "fora" não é de nenhuma.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

set role authenticated;
select teste.como('arthur');
do $$
declare
  v_emp uuid := teste.valor('terceira')::uuid;
  v jsonb;
begin
  perform teste.igual(public.andamento_do_projeto(v_emp), null::jsonb, 'sem projeto, sem andamento');
  perform teste.espera_erro(format($q$ select public.salvar_andamento_do_projeto(%L, '{"resumo":"feita"}') $q$, v_emp), 'nao_encontrado');

  perform public.salvar_projeto_de_mercado(v_emp, 'terceira.com.br');
  v := public.andamento_do_projeto(v_emp);
  perform teste.igual(v::text, '{"etapas": {}, "avaliacoes": {}, "segmentacao": {}}', 'o projeto nasce sem andamento');

  v := public.salvar_andamento_do_projeto(v_emp, p_segmentacao => '{"para":"clientes"}');
  v := public.salvar_andamento_do_projeto(v_emp, p_segmentacao => '{"foco":"anuncios"}');
  perform teste.igual(v -> 'segmentacao', '{"foco": "anuncios", "para": "clientes"}'::jsonb, 'as respostas se juntam');

  v := public.salvar_andamento_do_projeto(v_emp, p_etapas => '{"resumo":"feita","concorrentes":"pulada"}');
  perform teste.igual(v -> 'etapas', '{"resumo": "feita", "concorrentes": "pulada"}'::jsonb, 'feita e pulada ficam por etapa');
  v := public.salvar_andamento_do_projeto(v_emp, p_etapas => '{"concorrentes":"feita"}');
  perform teste.igual(v -> 'etapas' ->> 'concorrentes', 'feita', 'voltar à etapa pulada e fazer');

  v := public.salvar_andamento_do_projeto(v_emp, p_avaliacoes => '{"sobre":"util","vantagem":"nao_util"}');
  v := public.salvar_andamento_do_projeto(v_emp, p_avaliacoes => '{"vantagem":null}');
  perform teste.igual(v -> 'avaliacoes', '{"sobre": "util"}'::jsonb, 'nulo tira o polegar');

  perform teste.espera_erro(format($q$ select public.salvar_andamento_do_projeto(%L, '{"resumo":"talvez"}') $q$, v_emp), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_andamento_do_projeto(%L, '{"outra":"feita"}') $q$, v_emp), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_andamento_do_projeto(%L, '["resumo"]') $q$, v_emp), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_andamento_do_projeto(%L, null, '{"para":"anuncios"}') $q$, v_emp), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_andamento_do_projeto(%L, null, '{"foco":"marca"}') $q$, v_emp), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_andamento_do_projeto(%L, null, null, '{"sobre":1}') $q$, v_emp), 'dados_invalidos');

  perform teste.igual((select count(*) from public.eventos where empresa_id = v_emp and tipo = 'mercado.projeto_pronto')::int, 0, 'pronto só com as 4 etapas');
  perform public.salvar_andamento_do_projeto(v_emp, p_etapas => '{"prompts":"pulada","palavras":"feita"}');
  perform teste.igual((select count(*) from public.eventos where empresa_id = v_emp and tipo = 'mercado.projeto_pronto')::int, 1, 'as 4 resolvidas: projeto pronto');
  perform public.salvar_andamento_do_projeto(v_emp, p_etapas => '{"prompts":"feita"}');
  perform teste.igual((select count(*) from public.eventos where empresa_id = v_emp and tipo = 'mercado.projeto_pronto')::int, 1, 'e o evento não se repete');

  -- Escrita direta: nunca.
  perform teste.espera_erro(format($q$ update public.mercado_projetos set etapas = '{}' where empresa_id = %L $q$, v_emp), 'permission denied');
end $$;

select teste.como('fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.andamento_do_projeto(%L) $q$, teste.valor('terceira')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.salvar_andamento_do_projeto(%L, '{"resumo":"feita"}') $q$, teste.valor('terceira')), 'sem_permissao');
end $$;
reset role;

-- Limpeza: o resto dos testes não vê este projeto.
delete from public.mercado_projetos where empresa_id = teste.valor('terceira')::uuid;

\echo 'mercado_andamento: todos os testes passaram'
