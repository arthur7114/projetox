-- Testes dos dashboards reais (supabase/migrations/*_dashboards.sql · PD-091). Continua o estado das suítes anteriores
-- (Arthur e Helena são da Norte; Carla Dias só da Aurora; "fora" não é do espaço) e não conta linhas de tabela
-- compartilhada: os dashboards e links daqui são criados aqui, e a mídia do link é comparada com a leitura das telas.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- ─── Período móvel do link ───────────────────────────────────────────────────────────────────────────────────

do $$
declare j record;
begin
  select * into j from interno.janela_do_link('30d', '2026-10-16');
  perform teste.igual(j.de || ' ' || j.ate || ' ' || j.anterior_de || ' ' || j.anterior_ate, '2026-09-16 2026-10-15 2026-08-17 2026-09-15',
    'últimos 30 dias: até ontem, com os 30 anteriores');
  select * into j from interno.janela_do_link('7d', '2026-10-16');
  perform teste.igual(j.de || ' ' || j.ate || ' ' || j.anterior_de || ' ' || j.anterior_ate, '2026-10-09 2026-10-15 2026-10-02 2026-10-08', 'últimos 7 dias');
  select * into j from interno.janela_do_link('mes', '2026-10-16');
  perform teste.igual(j.de || ' ' || j.ate || ' ' || j.anterior_de || ' ' || j.anterior_ate, '2026-10-01 2026-10-16 2026-09-15 2026-09-30',
    'este mês: do dia 1 até hoje, com o período anterior do mesmo tamanho');
  select * into j from interno.janela_do_link('mes_anterior', '2026-10-16');
  perform teste.igual(j.de || ' ' || j.ate || ' ' || j.anterior_de || ' ' || j.anterior_ate, '2026-09-01 2026-09-30 2026-08-02 2026-08-31', 'mês passado inteiro');
  perform teste.igual((select count(*) from interno.janela_do_link('ano'))::integer, 0, 'período fora da lista não tem janela');
  -- A janela de hoje, para comparar o que o link lê com o que as telas leem.
  select * into j from interno.janela_do_link('30d');
  perform teste.guarda('dash_de', j.de::text);
  perform teste.guarda('dash_ate', j.ate::text);
  perform teste.guarda('dash_ant_de', j.anterior_de::text);
  perform teste.guarda('dash_ant_ate', j.anterior_ate::text);
end $$;

-- ─── Salvar, ler, renomear (sessão da pessoa) ────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('helena');
do $$
declare
  v_spec jsonb := '{"versao": 1, "pecas": [{"id": "p1", "tipo": "numeros", "titulo": "Meta Ads", "largura": 12, "metricas": ["investimento", "resultados"], "dimensao": null, "ordem": null, "limite": null}]}';
  v_id uuid;
  v jsonb;
begin
  v_id := public.salvar_dashboard(teste.valor('norte')::uuid, '  Criativos da Meta  ', 'CTR e CPA por anúncio.', 'criativos da meta com ctr e cpa', v_spec);
  perform teste.guarda('dash_norte', v_id::text);
  v := public.dashboards_da_empresa(teste.valor('norte')::uuid, v_id);
  perform teste.igual(v -> 'dashboards' -> 0 ->> 'titulo', 'Criativos da Meta', 'salva com o título sem espaço nas pontas');
  perform teste.igual(v -> 'dashboards' -> 0 ->> 'autor', (select nome from public.pessoas where id = teste.id('helena')), 'com quem criou');
  perform teste.igual(v -> 'dashboards' -> 0 ->> 'pedido', 'criativos da meta com ctr e cpa', 'com o pedido que o criou');
  perform teste.igual(v -> 'dashboards' -> 0 -> 'spec', v_spec, 'só o pedido de um dashboard traz as peças');
  perform teste.igual(v -> 'empresa' ->> 'vocabulario', (select vocabulario from public.empresas where id = teste.valor('norte')::uuid), 'com o vocabulário da empresa');
  perform teste.igual((select x ? 'spec' from jsonb_array_elements(public.dashboards_da_empresa(teste.valor('norte')::uuid) -> 'dashboards') x
                       where x ->> 'id' = v_id::text), false, 'a lista não traz as peças');
  perform teste.igual((select (x ->> 'pecas')::integer from jsonb_array_elements(public.dashboards_da_empresa(teste.valor('norte')::uuid) -> 'dashboards') x
                       where x ->> 'id' = v_id::text), 1, 'a lista conta as peças');

  perform teste.espera_erro(format($q$ select public.salvar_dashboard(%L, ' ', null, null, %L) $q$, teste.valor('norte'), v_spec), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_dashboard(%L, 'Sem peças', null, null, '{"pecas": []}') $q$, teste.valor('norte')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_dashboard(%L, 'Sem lista', null, null, '{"pecas": 3}') $q$, teste.valor('norte')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.dashboards_da_empresa(%L, gen_random_uuid()) $q$, teste.valor('norte')), 'nao_encontrado');

  -- Pedir mudança: a nova versão substitui a anterior e mantém o pedido que o criou.
  perform public.salvar_dashboard(teste.valor('norte')::uuid, 'Criativos da Meta Ads', null, 'troca para CTR', v_spec || '{"versao": 2}', v_id);
  v := public.dashboards_da_empresa(teste.valor('norte')::uuid, v_id);
  perform teste.igual(v -> 'dashboards' -> 0 ->> 'titulo', 'Criativos da Meta Ads', 'a nova versão troca título e peças');
  perform teste.igual(v -> 'dashboards' -> 0 -> 'spec' ->> 'versao', '2', 'com as peças novas');
  perform teste.igual(v -> 'dashboards' -> 0 ->> 'pedido', 'criativos da meta com ctr e cpa', 'e o pedido que o criou');
  perform teste.espera_erro(format($q$ select public.salvar_dashboard(%L, 'X', null, null, %L, gen_random_uuid()) $q$, teste.valor('norte'), v_spec), 'nao_encontrado');
end $$;

-- Quem é da empresa lê pela tabela (RLS) e renomeia; escrita direta, nunca.
select teste.como('arthur');
do $$
begin
  perform teste.igual((select count(*) from public.dashboards where id = teste.valor('dash_norte')::uuid)::integer, 1, 'quem é da empresa lê o dashboard');
  perform public.renomear_dashboard(teste.valor('dash_norte')::uuid, 'Criativos');
  perform teste.igual((select titulo from public.dashboards where id = teste.valor('dash_norte')::uuid), 'Criativos', 'quem é da empresa renomeia');
  perform teste.espera_erro(format($q$ select public.renomear_dashboard(%L, '') $q$, teste.valor('dash_norte')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ update public.dashboards set titulo = 'x' where id = %L $q$, teste.valor('dash_norte')), 'permission denied');
  perform teste.espera_erro(format($q$ insert into public.dashboards (empresa_id, titulo, spec) values (%L, 'x', '{"pecas": [{}]}') $q$, teste.valor('norte')),
    'permission denied');
  perform teste.espera_erro(format($q$ delete from public.dashboards where id = %L $q$, teste.valor('dash_norte')), 'permission denied');
  perform teste.espera_erro('select * from public.links_de_dashboard', 'permission denied');
end $$;

-- Quem não é da empresa não vê nem mexe.
select teste.como('carla.dias');
do $$
begin
  perform teste.igual((select count(*) from public.dashboards where id = teste.valor('dash_norte')::uuid)::integer, 0, 'outra empresa não lê o dashboard');
  perform teste.espera_erro(format($q$ select public.dashboards_da_empresa(%L) $q$, teste.valor('norte')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.renomear_dashboard(%L, 'Meu') $q$, teste.valor('dash_norte')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.excluir_dashboard(%L) $q$, teste.valor('dash_norte')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.salvar_dashboard(%L, 'X', null, null, '{"pecas": [{}]}') $q$, teste.valor('norte')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.criar_link(%L, %L, null, '30d', sha256('x'::bytea)) $q$, teste.valor('norte'), teste.valor('dash_norte')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.links_do_dashboard(%L, %L, null) $q$, teste.valor('norte'), teste.valor('dash_norte')), 'sem_permissao');
  -- Nem com a própria empresa: o dashboard da Norte não vira link da Aurora.
  perform teste.espera_erro(format($q$ select public.criar_link(%L, %L, null, '30d', sha256('x'::bytea)) $q$, teste.valor('aurora'), teste.valor('dash_norte')), 'nao_encontrado');
end $$;
select teste.como('fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.dashboards_da_empresa(%L) $q$, teste.valor('norte')), 'sem_permissao');
end $$;
reset role;

-- ─── Links ───────────────────────────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('helena');
do $$
begin
  perform public.criar_link(teste.valor('norte')::uuid, teste.valor('dash_norte')::uuid, null, '30d', sha256('dash-9b-personalizado'::bytea));
  perform public.criar_link(teste.valor('norte')::uuid, null, 'criativos', '7d', sha256('dash-9b-predefinido'::bytea));
  perform teste.igual(jsonb_array_length(public.links_do_dashboard(teste.valor('norte')::uuid, teste.valor('dash_norte')::uuid, null)), 1, 'o link do personalizado');
  perform teste.igual(public.links_do_dashboard(teste.valor('norte')::uuid, teste.valor('dash_norte')::uuid, null) -> 0 ->> 'periodo', '30d', 'com o período');
  perform teste.igual(public.links_do_dashboard(teste.valor('norte')::uuid, teste.valor('dash_norte')::uuid, null) -> 0 ->> 'por',
    (select nome from public.pessoas where id = teste.id('helena')), 'e quem compartilhou');
  perform teste.igual(public.links_do_dashboard(teste.valor('norte')::uuid, teste.valor('dash_norte')::uuid, null) -> 0 ? 'token_hash', false, 'nunca o hash');
  perform teste.igual(jsonb_array_length(public.links_do_dashboard(teste.valor('norte')::uuid, null, 'criativos')), 1, 'o link do predefinido');
  perform teste.igual((public.dashboards_da_empresa(teste.valor('norte')::uuid) -> 'linksDosPredefinidos' ->> 'criativos')::integer, 1,
    'a central conta os links dos predefinidos');
  perform teste.igual((select (x ->> 'links')::integer from jsonb_array_elements(public.dashboards_da_empresa(teste.valor('norte')::uuid) -> 'dashboards') x
                       where x ->> 'id' = teste.valor('dash_norte')), 1, 'e os dos personalizados');

  perform teste.espera_erro(format($q$ select public.criar_link(%L, %L, null, 'ano', sha256('a'::bytea)) $q$, teste.valor('norte'), teste.valor('dash_norte')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.criar_link(%L, %L, null, '30d', 'curto'::bytea) $q$, teste.valor('norte'), teste.valor('dash_norte')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.criar_link(%L, %L, 'criativos', '30d', sha256('b'::bytea)) $q$, teste.valor('norte'), teste.valor('dash_norte')),
    'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.criar_link(%L, null, 'Não É Id', '30d', sha256('c'::bytea)) $q$, teste.valor('norte')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.criar_link(%L, gen_random_uuid(), null, '30d', sha256('d'::bytea)) $q$, teste.valor('norte')), 'nao_encontrado');
  -- O mesmo token duas vezes não vira dois links.
  perform teste.espera_erro(format($q$ select public.criar_link(%L, null, 'criativos', '30d', sha256('dash-9b-predefinido'::bytea)) $q$, teste.valor('norte')),
    'duplicate key');
end $$;

-- O que o link lê, como as telas leem (guardado aqui para comparar com o anônimo).
select teste.como('arthur');
do $$
declare j record;
begin
  select teste.valor('dash_de')::date as de, teste.valor('dash_ate')::date as ate, teste.valor('dash_ant_de')::date as anterior_de,
         teste.valor('dash_ant_ate')::date as anterior_ate into j;
  perform teste.guarda('dash_campanhas', (select count(*) || ' ' || coalesce(sum(impressoes), 0) from public.midia_por_entidade(teste.valor('norte')::uuid, j.de, j.ate, 'campanha')));
  perform teste.guarda('dash_dias', (select count(*) || ' ' || coalesce(sum(impressoes), 0) from public.midia_dias_da_empresa(teste.valor('norte')::uuid, j.de, j.ate)));
  perform teste.guarda('dash_anuncios', (select count(*) || ' ' || coalesce(sum(cliques), 0) from public.midia_por_entidade(teste.valor('norte')::uuid, j.de, j.ate, 'anuncio')));
  perform teste.guarda('dash_helena', (select nome from public.pessoas where id = teste.id('helena')));
  perform teste.guarda('dash_nome_norte', (select nome from public.empresas where id = teste.valor('norte')::uuid));
end $$;
reset role;

-- ─── Quem tem o link (anônimo) ───────────────────────────────────────────────────────────────────────────────

select set_config('request.jwt.claims', '{"role": "anon"}', false);
set role anon;
do $$
declare
  v jsonb;
  j record;
begin
  select teste.valor('dash_de')::date as de, teste.valor('dash_ate')::date as ate, teste.valor('dash_ant_de')::date as anterior_de,
         teste.valor('dash_ant_ate')::date as anterior_ate into j;
  v := public.dashboard_publico(sha256('dash-9b-personalizado'::bytea));
  perform teste.igual(v -> 'dashboard' ->> 'titulo', 'Criativos', 'o link mostra o dashboard vivo (com o nome de agora)');
  perform teste.igual(v -> 'dashboard' -> 'spec' ->> 'versao', '2', 'com as peças de agora');
  perform teste.igual(v -> 'empresa' ->> 'nome', teste.valor('dash_nome_norte'), 'a empresa do link');
  perform teste.igual(v ->> 'compartilhadoPor', teste.valor('dash_helena'), 'quem compartilhou');
  perform teste.igual(v -> 'periodo' ->> 'de', j.de::text, 'o período móvel resolvido hoje');
  perform teste.igual(v -> 'comparacao' ->> 'ate', j.anterior_ate::text, 'com a janela de comparação');
  perform teste.igual(v -> 'predefinido', 'null'::jsonb, 'personalizado não é predefinido');

  perform teste.igual((select count(*) || ' ' || coalesce(sum(impressoes), 0) from public.dashboard_publico_midia(sha256('dash-9b-personalizado'::bytea), 'campanha', j.de, j.ate)),
    teste.valor('dash_campanhas'), 'por campanha, a mesma soma das telas');
  perform teste.igual((select count(*) || ' ' || coalesce(sum(impressoes), 0) from public.dashboard_publico_midia(sha256('dash-9b-personalizado'::bytea), 'dia', j.de, j.ate)),
    teste.valor('dash_dias'), 'por dia');
  perform teste.igual((select count(*) >= 0 from public.dashboard_publico_midia(sha256('dash-9b-personalizado'::bytea), 'dia', j.anterior_de, j.anterior_ate)), true,
    'e a janela de comparação também abre');
  perform teste.igual((select count(*) || ' ' || coalesce(sum(cliques), 0) from public.dashboard_publico_midia(sha256('dash-9b-personalizado'::bytea), 'anuncio', j.de, j.ate)),
    teste.valor('dash_anuncios'), 'por anúncio');
  perform teste.espera_erro(format($q$ select * from public.dashboard_publico_midia(sha256('dash-9b-personalizado'::bytea), 'campanha', %L, %L) $q$, j.anterior_de - 1, j.ate),
    'dados_invalidos');
  perform teste.espera_erro(format($q$ select * from public.dashboard_publico_midia(sha256('dash-9b-personalizado'::bytea), 'campanha', %L, %L) $q$, j.de, j.ate + 1),
    'dados_invalidos');
  perform teste.espera_erro(format($q$ select * from public.dashboard_publico_midia(sha256('dash-9b-personalizado'::bytea), 'total', %L, %L) $q$, j.de, j.ate),
    'dados_invalidos');

  v := public.dashboard_publico(sha256('dash-9b-predefinido'::bytea));
  perform teste.igual(v ->> 'predefinido', 'criativos', 'o link do predefinido diz qual é');
  perform teste.igual(v -> 'periodo' ->> 'id', '7d', 'com o período dele');
  perform teste.igual(v -> 'dashboard', 'null'::jsonb, 'sem dashboard salvo');

  perform teste.espera_erro($q$ select public.dashboard_publico(sha256('token que não existe'::bytea)) $q$, 'nao_encontrado');
  perform teste.espera_erro($q$ select * from public.dashboard_publico_midia(sha256('token que não existe'::bytea), 'dia', current_date - 3, current_date - 1) $q$, 'nao_encontrado');
  -- Sem o link, nada: nem a central, nem as tabelas, nem a leitura das telas.
  perform teste.espera_erro(format($q$ select public.dashboards_da_empresa(%L) $q$, teste.valor('norte')), 'permission denied');
  perform teste.espera_erro(format($q$ select public.links_do_dashboard(%L, null, 'criativos') $q$, teste.valor('norte')), 'permission denied');
  perform teste.espera_erro('select * from public.dashboards', 'permission denied');
  perform teste.espera_erro('select * from public.links_de_dashboard', 'permission denied');
  perform teste.espera_erro(format($q$ select * from public.midia_por_entidade(%L, current_date - 7, current_date, 'campanha') $q$, teste.valor('norte')), 'permission denied');
  perform teste.espera_erro($q$ select * from interno.janela_do_link('30d') $q$, 'permission denied');
end $$;
reset role;

-- ─── Parar de compartilhar e excluir ─────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
declare v_link uuid;
begin
  v_link := (public.links_do_dashboard(teste.valor('norte')::uuid, null, 'criativos') -> 0 ->> 'id')::uuid;
  perform teste.igual(public.revogar_link(teste.valor('norte')::uuid, null, 'criativos', v_link), 1, 'revoga o link pedido');
  perform teste.espera_erro(format($q$ select public.revogar_link(%L, null, 'criativos', %L) $q$, teste.valor('norte'), v_link), 'nao_encontrado');
  perform teste.igual(jsonb_array_length(public.links_do_dashboard(teste.valor('norte')::uuid, null, 'criativos')), 0, 'o revogado sai da lista');
end $$;
reset role;

select set_config('request.jwt.claims', '{"role": "anon"}', false);
set role anon;
do $$
begin
  perform teste.espera_erro($q$ select public.dashboard_publico(sha256('dash-9b-predefinido'::bytea)) $q$, 'link_encerrado');
  perform teste.espera_erro($q$ select * from public.dashboard_publico_midia(sha256('dash-9b-predefinido'::bytea), 'dia', current_date - 3, current_date - 1) $q$,
    'link_encerrado');
  perform teste.igual(public.dashboard_publico(sha256('dash-9b-personalizado'::bytea)) -> 'dashboard' ->> 'titulo', 'Criativos', 'os outros links seguem');
end $$;
reset role;

set role authenticated;
select teste.como('helena');
do $$
begin
  perform public.excluir_dashboard(teste.valor('dash_norte')::uuid);
  perform teste.igual((select count(*) from public.dashboards where id = teste.valor('dash_norte')::uuid)::integer, 0, 'excluído');
  perform teste.espera_erro(format($q$ select public.excluir_dashboard(%L) $q$, teste.valor('dash_norte')), 'nao_encontrado');
  perform teste.igual((select count(*) from public.eventos where empresa_id = teste.valor('norte')::uuid and tipo like 'dashboard.%'
                       and (dados ->> 'dashboard' = teste.valor('dash_norte') or dados ->> 'predefinido' = 'criativos'))::integer >= 6, true,
    'cada mudança grava evento');
end $$;
reset role;

select set_config('request.jwt.claims', '{"role": "anon"}', false);
set role anon;
do $$
begin
  perform teste.espera_erro($q$ select public.dashboard_publico(sha256('dash-9b-personalizado'::bytea)) $q$, 'nao_encontrado');
end $$;
reset role;

\echo 'dashboards: todos os testes passaram'
