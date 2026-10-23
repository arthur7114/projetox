-- Testes do link público do relatório (supabase/migrations/*_link_do_relatorio.sql · PD-211). Usa só entidades
-- próprias: Dona cria o espaço, Fora não é da empresa; o anônimo abre pelo hash do token.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

insert into auth.users (email, raw_user_meta_data, email_confirmed_at) values
  ('lnk.dona@link.test', '{"nome": "Dona do Link", "termos_versao": "2026-09"}', now()),
  ('lnk.fora@link.test', '{"nome": "Fora do Link", "termos_versao": "2026-09"}', now());

set role authenticated;
select teste.como('lnk.dona');
select teste.guarda('lnk_empresa', public.criar_espaco('Loja do Link', 'Varejo', 'venda')::text);
do $$
declare
  v_empresa uuid := teste.valor('lnk_empresa')::uuid;
  v_rel uuid;
begin
  v_rel := public.salvar_relatorio(v_empresa, null, 'relatorio', 'Semanal do cliente', 'empresa', array['resumo_executivo'], null, '{"tipo": "7d"}', null, null, null);
  perform teste.guarda('lnk_rel', v_rel::text);
  perform public.criar_link_do_relatorio(v_rel, sha256('lnk-token'::bytea));
  perform teste.igual(jsonb_array_length(public.links_do_relatorio(v_rel)), 1, 'o link ativo na lista');
  perform teste.igual(public.links_do_relatorio(v_rel) -> 0 ->> 'criadoPor', 'Dona do Link', 'com quem criou');
  perform teste.espera_erro(format($q$ select public.criar_link_do_relatorio(%L, '\x00'::bytea) $q$, v_rel), 'dados_invalidos');
end $$;
reset role;

-- Sem versão gerada ainda: o link abre com o nome e sem execução.
select set_config('request.jwt.claims', '{"role": "anon"}', false);
set role anon;
do $$
begin
  perform teste.igual(public.relatorio_publico(sha256('lnk-token'::bytea)) ->> 'nome', 'Semanal do cliente', 'quem tem o link vê o nome');
  perform teste.igual(public.relatorio_publico(sha256('lnk-token'::bytea)) -> 'execucao', 'null'::jsonb, 'sem versão gerada, sem retrato');
  perform teste.espera_erro($q$ select public.relatorio_publico(sha256('outro'::bytea)) $q$, 'nao_encontrado');
  perform teste.espera_erro(format($q$ select public.links_do_relatorio(%L) $q$, teste.valor('lnk_rel')), 'permission denied');
end $$;
reset role;
select set_config('request.jwt.claims', '', false);

-- Com versões: a última que deu certo (o teste por e-mail não conta).
insert into public.relatorio_execucoes (relatorio_id, empresa_id, tipo, nome, por, estado, periodo_de, periodo_ate, corpo, concluida_em, teste)
values
  (teste.valor('lnk_rel')::uuid, teste.valor('lnk_empresa')::uuid, 'relatorio', 'Semanal do cliente', 'pessoa', 'ok', current_date - 14, current_date - 8, '{"versao": 1, "titulo": "antiga"}', now() - interval '7 days', false),
  (teste.valor('lnk_rel')::uuid, teste.valor('lnk_empresa')::uuid, 'relatorio', 'Semanal do cliente', 'pessoa', 'ok', current_date - 7, current_date - 1, '{"versao": 1, "titulo": "nova"}', now() - interval '1 hour', false),
  (teste.valor('lnk_rel')::uuid, teste.valor('lnk_empresa')::uuid, 'relatorio', 'Semanal do cliente', 'pessoa', 'ok', current_date - 7, current_date - 1, '{"versao": 1, "titulo": "teste"}', now(), true);

select set_config('request.jwt.claims', '{"role": "anon"}', false);
set role anon;
do $$
begin
  perform teste.igual(public.relatorio_publico(sha256('lnk-token'::bytea)) -> 'execucao' -> 'corpo' ->> 'titulo', 'nova', 'o link mostra a última versão (sem o envio de teste)');
end $$;
reset role;
select set_config('request.jwt.claims', '', false);

-- Quem não é da empresa não compartilha; parar de compartilhar vale na hora.
set role authenticated;
select teste.como('lnk.fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.criar_link_do_relatorio(%L, sha256('x'::bytea)) $q$, teste.valor('lnk_rel')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.parar_links_do_relatorio(%L) $q$, teste.valor('lnk_rel')), 'sem_permissao');
end $$;
select teste.como('lnk.dona');
do $$
begin
  perform teste.igual(public.parar_links_do_relatorio(teste.valor('lnk_rel')::uuid), 1, 'parar revoga o link');
  perform teste.espera_erro($q$ select public.relatorio_publico(sha256('lnk-token'::bytea)) $q$, 'link_encerrado');
end $$;
reset role;

\echo 'link do relatório: todos os testes passaram'
