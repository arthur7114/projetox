-- Testes da onda 1 do Monitor de GEO/AEO (supabase/migrations/*_geo_onda_1.sql · PD-223 · PD-224): as ações com estado e
-- sem repetir, os achados do GEO que a detecção da mídia não resolve e a leitura da IA que pula os GEO. Continua o estado
-- das suítes da fundação (Arthur administra a Norte; Carla Dias é só da Aurora). Apaga o que gravou no fim.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

do $$
declare
  v_rodada uuid;
begin
  insert into public.geo_rodadas (empresa_id, por, estado) values (teste.valor('norte')::uuid, 'agenda', 'pronta') returning id into v_rodada;
  perform teste.guarda('geo1_rodada', v_rodada::text);
end $$;

-- ─── Ações ───────────────────────────────────────────────────────────────────────────────────────────────────

set role service_role;
do $$
declare
  v_rodada uuid := teste.valor('geo1_rodada')::uuid;
begin
  perform teste.igual(public.geo_gravar_acoes(v_rodada, '[
    {"chave": "pergunta:a", "grupo": "conteudo", "oportunidade": "alta", "titulo": "Página comparativa", "porque": "Rival em 4 perguntas", "acao": "Escreva", "origem": "ia"},
    {"chave": "fonte:g1.globo.com", "grupo": "fontes", "oportunidade": "media", "titulo": "Entrar no g1", "porque": "Cita Rival", "acao": "Contato", "dominio": "g1.globo.com", "origem": "regra"}
  ]'::jsonb), 2, 'duas ações entram');
  perform teste.igual(public.geo_gravar_acoes(v_rodada, '[
    {"chave": "pergunta:a", "grupo": "conteudo", "oportunidade": "baixa", "titulo": "Outra versão", "porque": "", "acao": "", "origem": "ia"},
    {"chave": "fonte:reclameaqui.com.br", "grupo": "fontes", "oportunidade": "alta", "titulo": "Reclame Aqui", "porque": "", "acao": "", "origem": "regra"},
    {"chave": "", "grupo": "fontes", "oportunidade": "alta", "titulo": "sem chave", "porque": "", "acao": "", "origem": "regra"}
  ]'::jsonb), 1, 'a chave repetida e a sem chave não entram');
  perform teste.igual((select titulo from public.geo_acoes where chave = 'pergunta:a'), 'Página comparativa', 'a primeira versão fica');
  perform teste.espera_erro($q$ select public.geo_gravar_acoes(gen_random_uuid(), '[]'::jsonb) $q$, 'nao_encontrado');
end $$;
reset role;

select teste.guarda('geo1_acao', (select id from public.geo_acoes where chave = 'pergunta:a')::text);
select teste.guarda('geo1_acao_g1', (select id from public.geo_acoes where chave = 'fonte:g1.globo.com')::text);
set role authenticated;
select teste.como('arthur');
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
  v_acao uuid := teste.valor('geo1_acao')::uuid;
  v jsonb;
begin
  v := public.geo_acoes_da_empresa(v_norte);
  perform teste.igual(jsonb_array_length(v), 3, 'três ações');
  perform teste.igual(v -> 0 ->> 'oportunidade', 'alta', 'a de maior oportunidade primeiro');
  perform public.geo_mudar_acao(v_acao, 'feita');
  perform teste.igual((public.geo_acoes_da_empresa(v_norte) -> 2 ->> 'estado'), 'feita', 'a feita vai para o fim');
  perform teste.espera_erro(format($q$ select public.geo_mudar_acao(%L, 'pronta') $q$, v_acao), 'dados_invalidos');
end $$;
reset role;

-- A feita não volta: a coleta seguinte propõe a mesma chave e ela continua feita.
set role service_role;
select public.geo_gravar_acoes(teste.valor('geo1_rodada')::uuid, '[{"chave": "pergunta:a", "grupo": "conteudo", "oportunidade": "alta", "titulo": "De novo", "porque": "", "acao": "", "origem": "ia"}]'::jsonb);
reset role;
do $$
begin
  perform teste.igual((select estado from public.geo_acoes where chave = 'pergunta:a'), 'feita', 'continua feita');
end $$;

select teste.como('carla.dias');
set role authenticated;
do $$
begin
  perform teste.espera_erro(format($q$ select public.geo_acoes_da_empresa(%L) $q$, teste.valor('norte')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.geo_mudar_acao(%L, 'feita') $q$, teste.valor('geo1_acao_g1')), 'sem_permissao');
end $$;
reset role;

-- ─── Achados do GEO ──────────────────────────────────────────────────────────────────────────────────────────

set role service_role;
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
begin
  perform teste.igual(public.geo_registrar_achados(v_norte, '[
    {"regra": "GEO2", "metrica": "geo_concorrente:rival", "titulo": "Rival passou a aparecer em 3 perguntas onde você não aparece", "evidencia": {"perguntas": 3}},
    {"regra": "X9", "metrica": "m", "titulo": "regra de fora não entra", "evidencia": {}}
  ]'::jsonb), 1, 'só a regra GEO entra');
end $$;
reset role;

do $$
declare
  v_id uuid := (select id from public.achados where regra = 'GEO2' and estado <> 'resolvido');
begin
  perform teste.igual((select entidade_nivel || '|' || entidade_id || '|' || grupo from public.achados where id = v_id), 'conta|geo|action', 'na conta, em Precisa de ação');
  -- A detecção da mídia resolve o que não viu; o GEO fica.
  update public.achados a set estado = 'resolvido', resolvido_em = now(),
    historico = a.historico || jsonb_build_array(jsonb_build_object('em', now(), 'texto', 'Resolvido sozinho: a regra deixou de valer'))
  where a.id = v_id;
  perform teste.igual((select estado from public.achados where id = v_id), 'aberto', 'a detecção da mídia não resolve o achado do GEO');
  perform interno.detectar(teste.valor('norte')::uuid);
  perform teste.igual((select estado from public.achados where id = v_id), 'aberto', 'nem rodando a detecção inteira');
  perform teste.igual((select count(*) from public.ia_achados_para_ler(100) x where x.achado = v_id)::int, 0, 'a leitura da IA pula o GEO');
end $$;

set role service_role;
do $$
begin
  perform teste.igual(public.geo_registrar_achados(teste.valor('norte')::uuid, '[]'::jsonb), 0, 'a coleta seguinte sem o achado');
end $$;
reset role;
do $$
begin
  perform teste.igual((select estado from public.achados where regra = 'GEO2' order by aberto_em desc limit 1), 'resolvido', 'resolvido na coleta do GEO');
  perform teste.igual((select historico -> -1 ->> 'texto' from public.achados where regra = 'GEO2' order by aberto_em desc limit 1),
    'Resolvido na coleta do GEO', 'com o motivo');
end $$;

-- ─── Limpeza ─────────────────────────────────────────────────────────────────────────────────────────────────

delete from public.achados where regra like 'GEO%';
delete from public.geo_acoes where empresa_id = teste.valor('norte')::uuid;
delete from public.geo_rodadas where id = teste.valor('geo1_rodada')::uuid;

\echo 'monitor de GEO, onda 1: todos os testes passaram'
