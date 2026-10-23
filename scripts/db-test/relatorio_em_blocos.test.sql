-- Testes do relatório em blocos (supabase/migrations/*_relatorio_em_blocos.sql · PD-211). Usa só entidades próprias:
-- Dona cria o espaço (Administradora), Fora não é da empresa.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

insert into auth.users (email, raw_user_meta_data, email_confirmed_at) values
  ('blk.dona@blocos.test', '{"nome": "Dona dos Blocos", "termos_versao": "2026-09"}', now()),
  ('blk.fora@blocos.test', '{"nome": "Fora dos Blocos", "termos_versao": "2026-09"}', now());

set role authenticated;
select teste.como('blk.dona');
select teste.guarda('blk_empresa', public.criar_espaco('Loja dos Blocos', 'Varejo', 'venda')::text);
do $$
declare
  v_empresa uuid := teste.valor('blk_empresa')::uuid;
  v_rel uuid;
  v_resumo uuid;
  v jsonb;
begin
  v_rel := public.salvar_relatorio(v_empresa, null, 'relatorio', 'Semanal em blocos', 'empresa', array['resumo_executivo'], null, '{"tipo": "7d"}', null, null, null);
  perform teste.guarda('blk_rel', v_rel::text);
  perform teste.igual(public.blocos_do_relatorio(v_rel), null::jsonb, 'sem blocos, nulo (segue pelas seções)');

  v := public.salvar_blocos_do_relatorio(v_rel, '[{"id": "t1", "tipo": "titulo", "texto": "A semana"}, {"id": "x1", "tipo": "texto", "modo": "ia", "instrucao": "explique o que puxou o resultado"}, {"id": "s1", "tipo": "secao", "secao": "resumo_executivo"}]');
  perform teste.igual(jsonb_array_length(v), 3, 'os blocos gravados');
  perform teste.igual(public.blocos_do_relatorio(v_rel) -> 1 ->> 'modo', 'ia', 'na ordem');
  perform teste.igual(public.blocos_dos_relatorios(v_empresa) -> v_rel::text ->> 'blocos', '3', 'a lista conta os blocos de cada relatório');
  perform teste.igual(public.blocos_dos_relatorios(v_empresa) -> v_rel::text -> 'resumo', 'null'::jsonb, 'com mais de um bloco, não é o modelo Resumo da IA');

  perform public.salvar_blocos_do_relatorio(v_rel, null);
  perform teste.igual(public.blocos_do_relatorio(v_rel), null::jsonb, 'tirar volta às seções');

  perform teste.espera_erro(format($q$ select public.salvar_blocos_do_relatorio(%L, '[]') $q$, v_rel), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_blocos_do_relatorio(%L, '{"id": "t1"}') $q$, v_rel), 'dados_invalidos');
  perform teste.espera_erro($q$ select public.salvar_blocos_do_relatorio(gen_random_uuid(), '[{"id": "t1", "tipo": "titulo", "texto": "x"}]') $q$, 'nao_encontrado');

  -- O resumo da IA não tem blocos (vira um modelo de relatório numa fatia seguinte).
  v_resumo := public.salvar_relatorio(v_empresa, null, 'resumo_ia', 'Resumo', 'midia', array['campanhas'], null, '{"tipo": "ontem"}', 'O que aconteceu ontem?', '{"freq": "diaria", "hora": "07:30"}', null);
  perform teste.espera_erro(format($q$ select public.salvar_blocos_do_relatorio(%L, '[{"id": "t1", "tipo": "titulo", "texto": "x"}]') $q$, v_resumo), 'dados_invalidos');
end $$;
reset role;

-- Quem não é da empresa não lê nem grava; a leitura da agenda não abre para a sessão.
set role authenticated;
select teste.como('blk.fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.blocos_do_relatorio(%L) $q$, teste.valor('blk_rel')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.salvar_blocos_do_relatorio(%L, '[{"id": "t1", "tipo": "titulo", "texto": "x"}]') $q$, teste.valor('blk_rel')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select * from public.ia_midia_do_dashboard_com_acoes(gen_random_uuid(), %L, 'dia', current_date - 7, current_date) $q$, teste.valor('blk_empresa')), 'permission denied');
end $$;
reset role;

\echo 'relatório em blocos: todos os testes passaram'
