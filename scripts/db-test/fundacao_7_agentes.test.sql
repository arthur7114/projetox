-- Testes dos agentes do Marketing OS com dado real (supabase/migrations/*_agentes.sql · PD-085). Continua o estado de
-- fundacao_6_ia.test.sql: a Norte (Arthur e Helena, Administradores) com a conexão ativa e a campanha c1 (conjunto s1,
-- anúncio a1) nos últimos 20 dias; a Aurora com a Carla Dias como Membro.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- ─── Texto dos anúncios ───────────────────────────────────────────────────────────────────────────────────────

set role service_role;
select teste.como_job();
do $$
begin
  perform public.fonte_gravar_entidades(teste.valor('conexao_norte')::uuid, 'act_1', '[
    {"nivel": "anuncio", "id": "a1", "pai": "s1", "nome": "Vídeo 1", "status": "ACTIVE",
     "criativo": {"titulo": "Coleção nova", "texto": "Frete grátis acima de R$ 199", "chamada": "Comprar agora"}}
  ]');
  perform teste.igual((select criativo ->> 'titulo' from public.midia_entidades where id_externo = 'a1' and nivel = 'anuncio'), 'Coleção nova',
    'a sincronização grava o texto do anúncio');
end $$;
reset role;

set role authenticated;
select teste.como('helena');
do $$
declare v jsonb := public.anuncios_da_empresa(teste.valor('norte')::uuid, teste.hoje() - 7, teste.hoje() - 1);
begin
  perform teste.igual(v -> 0 ->> 'id', 'a1', 'o anúncio do período');
  perform teste.igual(v -> 0 -> 'criativo' ->> 'texto', 'Frete grátis acima de R$ 199', 'com o texto do criativo');
  perform teste.igual((v -> 0 ->> 'investimento')::numeric, 1400::numeric, 'e as métricas');
end $$;
select teste.como('carla.dias');
do $$
begin
  perform teste.espera_erro(format($q$ select public.anuncios_da_empresa(%L, current_date - 7, current_date) $q$, teste.valor('norte')), 'sem_permissao');
end $$;
reset role;

-- ─── Contexto da empresa ──────────────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('helena');
do $$
declare v_segmento text := public.contexto_da_empresa(teste.valor('norte')::uuid) ->> 'segmento';
begin
  perform public.salvar_contexto_da_empresa(teste.valor('norte')::uuid,
    '{"publico": "Mulheres de 25 a 45 anos", "ofertas": "Frete grátis acima de R$ 199", "canais": "  ", "objetivos": "Receita de R$ 400 mil no trimestre"}');
  perform teste.igual(public.contexto_da_empresa(teste.valor('norte')::uuid) ->> 'publico', 'Mulheres de 25 a 45 anos', 'o Administrador salva o contexto');
  perform teste.igual(public.contexto_da_empresa(teste.valor('norte')::uuid) -> 'canais', 'null'::jsonb, 'campo vazio vira nulo');
  perform teste.igual(public.contexto_da_empresa(teste.valor('norte')::uuid) ->> 'segmento', v_segmento, 'o que não veio fica');
  perform teste.espera_erro(format($q$ select public.salvar_contexto_da_empresa(%L, '{"publico": 3}') $q$, teste.valor('norte')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_contexto_da_empresa(%L, jsonb_build_object('publico', repeat('x', 1001))) $q$, teste.valor('norte')),
    'dados_invalidos');
end $$;
select teste.como('carla.dias');
do $$
begin
  perform teste.igual((public.contexto_da_empresa(teste.valor('aurora')::uuid) ->> 'administrador')::boolean, false, 'o Membro lê o contexto');
  perform teste.espera_erro(format($q$ select public.salvar_contexto_da_empresa(%L, '{"publico": "x"}') $q$, teste.valor('aurora')), 'sem_permissao');
end $$;
reset role;

-- ─── Conversas com os agentes ─────────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
begin
  perform public.gravar_conversa('agente-teste-1', teste.valor('norte')::uuid, 'Onde estou desperdiçando orçamento?', '{}', '', '[]', 'media-plan');
  perform public.gravar_conversa('agente-teste-1', teste.valor('norte')::uuid, 'x', '{}', '', '[{"id": "m1", "role": "user", "parts": []}]', 'media-plan', true);
  perform teste.igual(jsonb_array_length(public.conversas_com_agentes(teste.valor('norte')::uuid)), 1, 'a conversa com o agente aparece no Marketing OS');
  perform teste.igual(public.conversas_com_agentes(teste.valor('norte')::uuid) -> 0 ->> 'agente', 'media-plan', 'com o agente');
  perform teste.igual((public.conversa('agente-teste-1') ->> 'salva')::boolean, true, 'Salvar fica na conversa');
  perform public.gravar_conversa('agente-teste-1', teste.valor('norte')::uuid, 'x', '{}', '', '[]', 'media-plan');
  perform teste.igual((public.conversa('agente-teste-1') ->> 'salva')::boolean, true, 'gravar de novo sem dizer não tira o Salvar');
  perform teste.igual((select count(*) from jsonb_array_elements(public.conversas_da_empresa(teste.valor('norte')::uuid)) x where x ->> 'id' = 'agente-teste-1')::int, 0,
    'e não entra nas do Perguntar à IA');
  perform teste.espera_erro(format($q$ select public.gravar_conversa('agente-teste-1', %L, 'x', '{}', '', '[]', 'creative') $q$, teste.valor('norte')), 'nao_encontrado');
  perform teste.espera_erro(format($q$ select public.gravar_conversa('agente-teste-2', %L, 'x', '{}', '', '[]', 'Mídia') $q$, teste.valor('norte')), 'dados_invalidos');
end $$;
select teste.como('helena');
do $$
begin
  perform teste.igual(jsonb_array_length(public.conversas_com_agentes(teste.valor('norte')::uuid)), 0, 'outra pessoa não vê a conversa com o agente');
end $$;
reset role;

-- ─── Créditos do Marketing OS ─────────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
declare v_antes integer := (public.contexto_da_pergunta(teste.valor('norte')::uuid) ->> 'saldo')::integer;
begin
  perform teste.igual(public.cobrar_entrega(teste.valor('norte')::uuid, 8, 'Analista de mídia paga · Análise de mídia'), v_antes - 8, 'a entrega custa o do agente');
  perform teste.igual((select x ->> 'funcionalidade' from jsonb_array_elements(public.creditos_do_espaco(teste.valor('espaco')::uuid) -> 'porFuncionalidade') x
                       where x ->> 'funcionalidade' = 'marketing-os'), 'marketing-os', 'o consumo aparece como Marketing OS');
  perform teste.espera_erro(format($q$ select public.cobrar_entrega(%L, 0, 'x') $q$, teste.valor('norte')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.cobrar_entrega(%L, -5, 'x') $q$, teste.valor('norte')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.cobrar_entrega(%L, 21, 'x') $q$, teste.valor('norte')), 'dados_invalidos');
end $$;
select teste.como('fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.cobrar_entrega(%L, 5, 'x') $q$, teste.valor('norte')), 'sem_permissao');
end $$;
reset role;

set role service_role;
select teste.como_job();
select public.ia_registrar_uso(teste.valor('norte')::uuid, null, 'marketing-os', 'claude-opus-5-5', 2, 1000, 0, 0, 200, 0.008, 8);
reset role;

\echo 'agentes: todos os testes passaram'
