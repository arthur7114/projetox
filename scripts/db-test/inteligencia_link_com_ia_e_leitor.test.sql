-- Testes da frente Inteligência (supabase/migrations/*_inteligencia_link_com_ia_e_leitor.sql · PD-146 · PD-147): o link
-- do dashboard com acesso à IA (ligar, contar e o limite por link) e para quem é o relatório. Usa só entidades próprias:
-- Dona cria o espaço (Administradora), Membro é Membro e Fora não é da empresa.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

insert into auth.users (email, raw_user_meta_data, email_confirmed_at) values
  ('int.dona@inteligencia.test', '{"nome": "Dona da Inteligência", "termos_versao": "2026-09"}', now()),
  ('int.membro@inteligencia.test', '{"nome": "Membro da Inteligência", "termos_versao": "2026-09"}', now()),
  ('int.fora@inteligencia.test', '{"nome": "Fora da Inteligência", "termos_versao": "2026-09"}', now());

set role authenticated;
select teste.como('int.dona');
select teste.guarda('int_empresa', public.criar_espaco('Agência da Inteligência', 'Serviços', 'lead')::text);
reset role;
insert into public.membros (empresa_id, pessoa_id, perfil) values (teste.valor('int_empresa')::uuid, teste.id('int.membro'), 'membro');

-- ─── Link com IA ──────────────────────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('int.membro');
do $$
declare
  v_empresa uuid := teste.valor('int_empresa')::uuid;
  v_leituras jsonb := '[{"nivel": "dia", "nome": null, "ativas": false}]';
  v_link uuid;
  v jsonb;
begin
  v_link := public.criar_link(v_empresa, null, 'marketing', '30d', sha256('int-link-com-ia'::bytea), v_leituras);
  perform teste.guarda('int_link', v_link::text);
  perform public.criar_link(v_empresa, null, 'marketing', '7d', sha256('int-link-sem-ia'::bytea), v_leituras);

  v := public.links_ativos_do_dashboard(v_empresa, null, 'marketing');
  perform teste.igual(jsonb_array_length(v), 2, 'os dois links ativos');
  perform teste.igual((select count(*) from jsonb_array_elements(v) x where (x ->> 'comIa')::boolean)::integer, 0, 'link nasce sem IA');
  perform teste.igual((select (x ->> 'limite')::integer from jsonb_array_elements(v) x where x ->> 'id' = v_link::text), 0, 'sem IA, limite zero');

  -- Quem é da empresa liga a IA, com o limite.
  perform public.link_com_ia(v_empresa, v_link, 3);
  v := public.links_ativos_do_dashboard(v_empresa, null, 'marketing');
  perform teste.igual((select (x ->> 'comIa')::boolean from jsonb_array_elements(v) x where x ->> 'id' = v_link::text), true, 'ligar a IA do link');
  perform teste.igual((select (x ->> 'limite')::integer || '/' || (x ->> 'feitas') from jsonb_array_elements(v) x where x ->> 'id' = v_link::text), '3/0',
    'com o limite e nenhuma feita');

  perform teste.espera_erro(format($q$ select public.link_com_ia(%L, %L, 201) $q$, v_empresa, v_link), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.link_com_ia(%L, %L, -1) $q$, v_empresa, v_link), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.link_com_ia(%L, null, 5) $q$, v_empresa), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.link_com_ia(%L, gen_random_uuid(), 5) $q$, v_empresa), 'nao_encontrado');
end $$;

-- Quem não é da empresa não liga nem lista.
select teste.como('int.fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.link_com_ia(%L, %L, 5) $q$, teste.valor('int_empresa'), teste.valor('int_link')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.links_ativos_do_dashboard(%L, null, 'marketing') $q$, teste.valor('int_empresa')), 'sem_permissao');
end $$;
reset role;

-- Quem tem o link (anon): vê se há IA, gasta uma pergunta por vez e para no limite.
select set_config('request.jwt.claims', '{"role": "anon"}', false);
set role anon;
do $$
declare v jsonb;
begin
  v := public.dashboard_publico_ia(sha256('int-link-com-ia'::bytea));
  perform teste.igual(v ->> 'comIa' || ' ' || (v ->> 'restantes'), 'true 3', 'o link diz que tem IA e quantas restam');
  v := public.dashboard_publico_ia(sha256('int-link-sem-ia'::bytea));
  perform teste.igual(v ->> 'comIa' || ' ' || (v ->> 'restantes'), 'false 0', 'link sem IA');

  v := public.dashboard_publico_perguntar(sha256('int-link-com-ia'::bytea));
  perform teste.igual(v ->> 'empresa', teste.valor('int_empresa'), 'a pergunta devolve a empresa do link (a IA do dono)');
  perform teste.igual((v ->> 'restantes')::integer, 2, 'e quantas restam');
  perform public.dashboard_publico_perguntar(sha256('int-link-com-ia'::bytea));
  v := public.dashboard_publico_perguntar(sha256('int-link-com-ia'::bytea));
  perform teste.igual((v ->> 'restantes')::integer, 0, 'a última dentro do limite');
  perform teste.espera_erro($q$ select public.dashboard_publico_perguntar(sha256('int-link-com-ia'::bytea)) $q$, 'limite_do_link');
  perform teste.igual((public.dashboard_publico_ia(sha256('int-link-com-ia'::bytea)) ->> 'restantes')::integer, 0, 'nenhuma restante');

  perform teste.espera_erro($q$ select public.dashboard_publico_perguntar(sha256('int-link-sem-ia'::bytea)) $q$, 'sem_permissao');
  perform teste.espera_erro($q$ select public.dashboard_publico_perguntar(sha256('nao-existe'::bytea)) $q$, 'nao_encontrado');
  perform teste.espera_erro($q$ select public.link_com_ia(gen_random_uuid(), gen_random_uuid(), 3) $q$, 'permission denied');
  perform teste.espera_erro($q$ select public.links_ativos_do_dashboard(gen_random_uuid(), null, 'marketing') $q$, 'permission denied');
  perform teste.espera_erro($q$ select public.ia_devolver_pergunta_do_link(sha256('int-link-com-ia'::bytea)) $q$, 'permission denied');
end $$;
reset role;
select set_config('request.jwt.claims', '', false);

-- A pergunta que a IA não respondeu volta ao saldo do link; só a API (a chave secreta) devolve.
set role service_role;
do $$
begin
  perform teste.igual(public.ia_devolver_pergunta_do_link(sha256('int-link-com-ia'::bytea)), 1, 'a pergunta sem resposta volta ao saldo');
  perform teste.igual(public.ia_devolver_pergunta_do_link(sha256('nao-existe'::bytea)), null::integer, 'link que não existe: nada a devolver');
end $$;
reset role;
select set_config('request.jwt.claims', '{"role": "anon"}', false);
set role anon;
do $$
begin
  perform teste.igual((public.dashboard_publico_perguntar(sha256('int-link-com-ia'::bytea)) ->> 'restantes')::integer, 0, 'e quem tem o link pode perguntar de novo');
end $$;
reset role;
select set_config('request.jwt.claims', '', false);

-- Mais limite não zera o que já foi perguntado; revogar encerra a IA junto.
set role authenticated;
select teste.como('int.dona');
do $$
begin
  perform public.link_com_ia(teste.valor('int_empresa')::uuid, teste.valor('int_link')::uuid, 5);
  perform public.revogar_link(teste.valor('int_empresa')::uuid, null, 'marketing', null);
end $$;
reset role;
select set_config('request.jwt.claims', '{"role": "anon"}', false);
set role anon;
do $$
begin
  perform teste.espera_erro($q$ select public.dashboard_publico_ia(sha256('int-link-com-ia'::bytea)) $q$, 'link_encerrado');
  perform teste.espera_erro($q$ select public.dashboard_publico_perguntar(sha256('int-link-com-ia'::bytea)) $q$, 'link_encerrado');
end $$;
reset role;
select set_config('request.jwt.claims', '', false);
do $$
begin
  perform teste.igual((select perguntas_feitas || '/' || limite_de_perguntas from public.links_de_dashboard where id = teste.valor('int_link')::uuid), '3/5',
    'mais limite segue contando o que já foi perguntado');
end $$;

-- ─── Para quem é o relatório ──────────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('int.dona');
do $$
declare
  v_empresa uuid := teste.valor('int_empresa')::uuid;
  v_rel uuid;
  v_resumo uuid;
  v jsonb;
begin
  v_rel := public.salvar_relatorio(v_empresa, null, 'relatorio', 'Para a diretoria', 'empresa', array['resumo_executivo'], null,
                                   '{"tipo": "7d"}', null, null, '{}');
  v_resumo := public.salvar_relatorio(v_empresa, null, 'resumo_ia', 'Resumo', null, '{}', null, '{"tipo": "7d"}', 'Compare a semana', null, '{}');
  perform teste.guarda('int_rel', v_rel::text);
  perform teste.igual(public.leitor_do_relatorio(v_rel), null::jsonb, 'relatório sem leitor');

  perform public.salvar_leitor_do_relatorio(v_rel, '  Diretoria  ', 'Mostrar se o mês fecha na meta.', 'diretoria');
  v := public.leitor_do_relatorio(v_rel);
  perform teste.igual(v ->> 'publico' || ' · ' || (v ->> 'objetivo') || ' · ' || (v ->> 'foco'), 'Diretoria · Mostrar se o mês fecha na meta. · diretoria',
    'grava o público sem espaço nas pontas, o objetivo e o foco');
  perform public.salvar_leitor_do_relatorio(v_rel, 'Analista de criativos', null, null);
  v := public.leitor_do_relatorio(v_rel);
  perform teste.igual(v ->> 'publico' || ' · ' || coalesce(v ->> 'objetivo', '-') || ' · ' || (v ->> 'foco'), 'Analista de criativos · - · geral',
    'trocar o leitor: sem foco, o geral');
  perform teste.igual(public.leitores_dos_relatorios(v_empresa) -> v_rel::text ->> 'publico', 'Analista de criativos', 'a lista traz o leitor pelo id');

  perform teste.espera_erro(format($q$ select public.salvar_leitor_do_relatorio(%L, 'Diretoria', null, 'outro') $q$, v_rel), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_leitor_do_relatorio(%L, %L, null, null) $q$, v_rel, repeat('x', 81)), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_leitor_do_relatorio(%L, 'Diretoria', %L, null) $q$, v_rel, repeat('x', 401)), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_leitor_do_relatorio(%L, 'Diretoria', null, null) $q$, v_resumo), 'dados_invalidos');
  perform teste.espera_erro($q$ select public.salvar_leitor_do_relatorio(gen_random_uuid(), 'Diretoria', null, null) $q$, 'nao_encontrado');
end $$;

reset role;
do $$
begin
  perform teste.igual((select count(*) from public.eventos e where e.tipo = 'dashboard.link_ia' and e.dados ->> 'link' = teste.valor('int_link'))::integer, 2,
    'ligar a IA do link grava o evento');
  perform teste.igual((select count(*) from public.eventos e where e.tipo = 'relatorio.leitor' and e.dados ->> 'relatorio' = teste.valor('int_rel'))::integer, 2,
    'cada gravação do leitor registra o evento');
end $$;

-- O Membro lê, mas não muda o relatório de outra pessoa; quem não é da empresa não lê.
set role authenticated;
select teste.como('int.membro');
do $$
begin
  perform teste.igual(public.leitor_do_relatorio(teste.valor('int_rel')::uuid) ->> 'publico', 'Analista de criativos', 'quem é da empresa lê o leitor');
  perform teste.igual((select count(*) from public.relatorios_leitor where relatorio_id = teste.valor('int_rel')::uuid)::integer, 1, 'e a linha, pela RLS');
  perform teste.espera_erro(format($q$ select public.salvar_leitor_do_relatorio(%L, 'Cliente', null, null) $q$, teste.valor('int_rel')), 'sem_permissao');
end $$;
select teste.como('int.fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.leitor_do_relatorio(%L) $q$, teste.valor('int_rel')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.leitores_dos_relatorios(%L) $q$, teste.valor('int_empresa')), 'sem_permissao');
  perform teste.igual((select count(*) from public.relatorios_leitor where relatorio_id = teste.valor('int_rel')::uuid)::integer, 0, 'a RLS esconde a linha');
end $$;
reset role;

-- O job (agenda) lê sem sessão.
set role service_role;
select teste.como_job();
do $$
begin
  perform teste.igual(public.leitor_do_relatorio(teste.valor('int_rel')::uuid) ->> 'publico', 'Analista de criativos', 'o job lê o leitor');
end $$;
reset role;
select set_config('request.jwt.claims', '', false);

-- Público vazio tira o leitor; excluir o relatório leva o leitor junto.
set role authenticated;
select teste.como('int.dona');
do $$
begin
  perform public.salvar_leitor_do_relatorio(teste.valor('int_rel')::uuid, 'Diretoria', null, 'diretoria');
  perform public.salvar_leitor_do_relatorio(teste.valor('int_rel')::uuid, '', null, null);
  perform teste.igual(public.leitor_do_relatorio(teste.valor('int_rel')::uuid), null::jsonb, 'público vazio tira o leitor');
  perform public.salvar_leitor_do_relatorio(teste.valor('int_rel')::uuid, 'Diretoria', null, 'diretoria');
  perform public.excluir_relatorio(teste.valor('int_empresa')::uuid, teste.valor('int_rel')::uuid);
end $$;
reset role;
do $$
begin
  perform teste.igual((select count(*) from public.relatorios_leitor where relatorio_id = teste.valor('int_rel')::uuid)::integer, 0, 'o leitor sai com o relatório');
end $$;

\echo 'inteligência, link com IA e leitor do relatório: todos os testes passaram'
