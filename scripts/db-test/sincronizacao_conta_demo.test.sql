-- Testes da conta de demonstração (supabase/migrations/20261105120000_conta_demo.sql · PD-231). Continua o estado dos
-- testes da fundação: o espaço da Norte e da Aurora, criado pelo Arthur. Aqui nasce a "Demo" no mesmo espaço, com a
-- marca de demonstração, o Arthur Administrador, e uma conexão Meta Ads ativa com a fila vencida (como a Norte).

\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- ─── Montagem (como a chave secreta) ─────────────────────────────────────────────────────────────────────────

do $$
declare
  v_demo uuid;
begin
  insert into public.empresas (espaco_id, nome, segmento, vocabulario, vocabulario_automatico, demonstracao)
  values (teste.valor('espaco')::uuid, 'Demo', 'Casa e decoração', 'venda', false, true)
  returning id into v_demo;
  insert into public.membros (empresa_id, pessoa_id, perfil) values (v_demo, teste.id('arthur'), 'administrador');
  insert into public.conexoes (empresa_id, fonte, estado, conta_id, conta_nome, moeda, fuso, historico_desde,
    sincronizada_ate, ultima_sincronizacao_em, proxima_sincronizacao_em)
  values (v_demo, 'meta_ads', 'ativa', 'act_900000000000001', 'Demo', 'BRL', 'America/Sao_Paulo', current_date - 395,
    current_date, now() - interval '20 minutes', now() - interval '1 minute');
  perform teste.guarda('demo', v_demo::text);
  -- A Norte com a fila vencida também, para provar que a comum continua sendo pega.
  update public.conexoes set proxima_sincronizacao_em = now() - interval '1 minute'
  where empresa_id = teste.valor('norte')::uuid and fonte = 'meta_ads';
end $$;

-- ─── As fontes novas no CHECK ────────────────────────────────────────────────────────────────────────────────

do $$
declare
  v_demo uuid := teste.valor('demo')::uuid;
begin
  insert into public.conexoes (empresa_id, fonte, estado, conta_id) values (v_demo, 'google_ads', 'ativa', 'g:1');
  insert into public.conexoes (empresa_id, fonte, estado, conta_id) values (v_demo, 'shopify', 'ativa', 's:1');
  perform teste.igual((select count(*)::integer from public.conexoes where empresa_id = v_demo), 3, 'google_ads e shopify entram');
  perform teste.espera_erro(format($q$ insert into public.conexoes (empresa_id, fonte, estado) values (%L, 'tiktok', 'ativa') $q$, v_demo),
    'conexoes_fonte_check');
end $$;

-- ─── A fila não pega a demonstração ──────────────────────────────────────────────────────────────────────────

set role service_role;
select teste.como_job();
do $$
declare
  v_demo uuid := teste.valor('demo')::uuid;
begin
  perform teste.igual((select count(*)::integer from public.fontes_a_sincronizar(50, interval '10 minutes') f where f.empresa_id = v_demo), 0,
    'a fila ignora a empresa de demonstração');
  perform teste.igual((select count(*)::integer from public.conexoes c
    where c.empresa_id = teste.valor('norte')::uuid and c.fonte = 'meta_ads' and c.proxima_sincronizacao_em > now()), 1,
    'a fila continua pegando a empresa comum');
end $$;
reset role;

-- ─── "Tentar agora" não mexe na demonstração ─────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
declare
  v_demo uuid := teste.valor('demo')::uuid;
  v_antes timestamptz := (select proxima_sincronizacao_em from public.conexoes where empresa_id = v_demo and fonte = 'meta_ads');
begin
  perform public.pedir_sincronizacao(v_demo, 'meta_ads');
  perform teste.igual((select estado::text from public.conexoes where empresa_id = v_demo and fonte = 'meta_ads'), 'ativa',
    'pedir sincronização na demonstração deixa a conexão ativa');
  perform teste.igual((select proxima_sincronizacao_em from public.conexoes where empresa_id = v_demo and fonte = 'meta_ads'), v_antes,
    'pedir sincronização na demonstração não mexe na fila');
  -- Na empresa comum, continua como antes.
  perform public.pedir_sincronizacao(teste.valor('norte')::uuid, 'meta_ads');
  perform teste.igual((select proxima_sincronizacao_em <= now() from public.conexoes
    where empresa_id = teste.valor('norte')::uuid and fonte = 'meta_ads'), true, 'pedir sincronização na comum entra na fila');
end $$;

-- ─── eu() conta a marca; a pessoa não a muda ─────────────────────────────────────────────────────────────────

do $$
declare
  v_demo uuid := teste.valor('demo')::uuid;
  v jsonb := public.eu();
begin
  perform teste.igual((select (e ->> 'demonstracao')::boolean from jsonb_array_elements(v -> 'espacos') s, jsonb_array_elements(s -> 'empresas') e
    where e ->> 'id' = v_demo::text), true, 'eu() diz que a empresa é de demonstração');
  perform teste.igual((select (e ->> 'demonstracao')::boolean from jsonb_array_elements(v -> 'espacos') s, jsonb_array_elements(s -> 'empresas') e
    where e ->> 'id' = teste.valor('norte')), false, 'eu() diz que a comum não é');
  perform teste.espera_erro(format($q$ update public.empresas set demonstracao = true where id = %L $q$, teste.valor('norte')), 'permission denied');
end $$;
reset role;

-- ─── Google Ads e Shopify somam como as outras fontes ────────────────────────────────────────────────────────

do $$
declare
  v_demo uuid := teste.valor('demo')::uuid;
begin
  update public.conexoes set sincronizada_ate = current_date where empresa_id = v_demo and fonte in ('google_ads', 'shopify');
  insert into public.fonte_dias (conexao_id, conta_id, recorte, chave, dia, valores)
  select c.id, c.conta_id, 'total', '', current_date - g, case c.fonte
    when 'google_ads' then jsonb_build_object('investimento', 100, 'conversoes', 2, 'receita', 500)
    else jsonb_build_object('pedidos', 3, 'pedidosPagos', 3, 'receita', 900) end
  from public.conexoes c cross join generate_series(1, 3) g
  where c.empresa_id = v_demo and c.fonte in ('google_ads', 'shopify');
end $$;

set role authenticated;
select teste.como('arthur');
do $$
declare
  v_demo uuid := teste.valor('demo')::uuid;
  v jsonb;
begin
  v := public.fonte_somas(v_demo, array['google_ads'], 'total', current_date - 10, current_date, 'dia');
  perform teste.igual(jsonb_array_length(v -> 'linhas'), 3, 'o Google Ads soma por dia');
  v := public.fonte_somas(v_demo, array['nuvemshop', 'shopify'], 'total', current_date - 10, current_date, 'dia');
  perform teste.igual(v ->> 'fonte', 'shopify', 'a loja lê a Shopify quando é ela que tem dado');
end $$;
reset role;

-- ─── A agenda dos relatórios não roda os da demonstração ─────────────────────────────────────────────────────

do $$
declare
  v_demo uuid := teste.valor('demo')::uuid;
  v_rel uuid;
begin
  insert into public.relatorios (empresa_id, tipo, nome, escopo, secoes, agenda, ativo, proxima_em, criado_por)
  values (v_demo, 'relatorio', 'Semanal', 'midia', array['resumo_executivo'], '{"freq": "diaria", "hora": "07:00"}'::jsonb, true,
    now() - interval '1 hour', teste.id('arthur'))
  returning id into v_rel;
  perform teste.guarda('rel_demo', v_rel::text);
end $$;

set role service_role;
do $$
declare
  v_rel uuid := teste.valor('rel_demo')::uuid;
begin
  perform public.relatorios_a_rodar(50);
  perform teste.igual((select proxima_em < now() from public.relatorios where id = v_rel), true, 'a agenda não pega o relatório da demonstração');
  perform teste.igual((select count(*)::integer from public.relatorio_execucoes where relatorio_id = v_rel), 0, 'nenhuma execução da demonstração');
end $$;
reset role;

-- ─── A agenda do GEO não coleta para a demonstração ──────────────────────────────────────────────────────────

do $$
declare
  v_demo uuid := teste.valor('demo')::uuid;
begin
  insert into public.geo_monitores (empresa_id, ativo, proxima_em) values (v_demo, true, now() - interval '1 hour');
  insert into public.geo_perguntas (empresa_id, texto, origem) values (v_demo, 'Onde comprar sofá retrátil?', 'sugerida');
end $$;

set role service_role;
do $$
declare
  v_demo uuid := teste.valor('demo')::uuid;
begin
  perform public.geo_rodadas_para_enviar(50);
  perform teste.igual((select count(*)::integer from public.geo_rodadas where empresa_id = v_demo), 0, 'a agenda do GEO não abre coleta na demonstração');
  insert into public.geo_rodadas (empresa_id, por) values (v_demo, 'pessoa');
  perform public.geo_rodadas_para_enviar(50);
  perform teste.igual((select count(*)::integer from public.geo_respostas where empresa_id = v_demo), 0, 'nem a coleta pedida na tela vira pergunta paga');
end $$;
reset role;

-- ─── O Mercado não reconfere as palavras da marca inventada ──────────────────────────────────────────────────

do $$
declare
  v_demo uuid := teste.valor('demo')::uuid;
begin
  insert into public.mercado_projetos (empresa_id, dominio, etapa) values (v_demo, 'brisahome.com.br', 5);
  insert into public.mercado_palavras (empresa_id, palavra, posicao, verificada_em) values (v_demo, 'sofá retrátil', 6, now() - interval '30 days');
end $$;

set role service_role;
do $$
declare
  v_demo uuid := teste.valor('demo')::uuid;
begin
  perform teste.igual((select count(*)::integer from jsonb_array_elements(public.mercado_palavras_a_verificar(500)) x where x ->> 'empresa' = v_demo::text), 0,
    'a fila diária de palavras ignora a demonstração');
  perform teste.igual(jsonb_array_length(public.mercado_palavras_a_verificar(50, v_demo)), 0, 'nem o conferir da tela pega as palavras dela');
end $$;
reset role;

-- ─── Arruma para os testes seguintes ─────────────────────────────────────────────────────────────────────────

delete from public.empresas where id = teste.valor('demo')::uuid;

\echo 'conta de demonstração: todos os testes passaram'
