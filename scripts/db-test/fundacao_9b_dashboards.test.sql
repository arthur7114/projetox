-- Testes dos dashboards reais (supabase/migrations/*_dashboards.sql · PD-091). Continua o estado das suítes anteriores
-- (Arthur e Helena são da Norte; Carla Dias só da Aurora; "fora" não é do espaço) e não conta linhas de tabela
-- compartilhada: os dashboards, os links e as campanhas "9b" daqui são criados aqui (e as campanhas saem no fim), e a
-- mídia do link é comparada com a leitura das telas.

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
  -- As janelas de hoje, para comparar o que o link lê com o que as telas leem.
  select * into j from interno.janela_do_link('30d');
  perform teste.guarda('dash_de', j.de::text);
  perform teste.guarda('dash_ate', j.ate::text);
  perform teste.guarda('dash_ant_de', j.anterior_de::text);
  perform teste.guarda('dash_ant_ate', j.anterior_ate::text);
  select * into j from interno.janela_do_link('7d');
  perform teste.guarda('dash7_de', j.de::text);
  perform teste.guarda('dash7_ate', j.ate::text);
end $$;

-- ─── Leituras e filtro ───────────────────────────────────────────────────────────────────────────────────────

do $$
begin
  perform teste.igual(interno.leituras_validas('[{"nivel": "dia", "nome": null, "ativas": false}]'), true, 'leitura por dia sem filtro');
  perform teste.igual(interno.leituras_validas('[{"nivel": "anuncio", "nome": "implante", "ativas": true}]'), true, 'leitura com filtro');
  perform teste.igual(interno.leituras_validas('[]'), false, 'lista vazia não vale');
  perform teste.igual(interno.leituras_validas('{"nivel": "dia"}'), false, 'objeto solto não vale');
  perform teste.igual(interno.leituras_validas('[{"nivel": "total", "nome": null, "ativas": false}]'), false, 'nível fora da lista não vale');
  perform teste.igual(interno.leituras_validas('[{"nivel": "dia", "nome": "", "ativas": false}]'), false, 'nome vazio não vale');
  perform teste.igual(interno.leituras_validas('[{"nivel": "dia", "nome": null}]'), false, 'sem ativas não vale');
  perform teste.igual(interno.leituras_validas('["dia"]'), false, 'texto no lugar da leitura não vale');
  perform teste.igual(interno.leituras_validas(null), false, 'nula não vale');
  perform teste.igual(interno.sem_acento('IMPLÂNTES Dentários'), 'implantes dentarios', 'sem acento e em minúsculas');
end $$;

-- Campanhas próprias desta suíte, na conta atual da Norte: duas com "implantes 9b" no nome (uma pausada) e uma sem.
-- Na janela de 30 dias: implantes ativa 100 + 50, pausada 30, clareamento 70; na de comparação, implantes ativa 40.
do $$
declare
  v_cx uuid := teste.valor('conexao_norte')::uuid;
  v_conta text := (select conta_id from public.conexoes where id = teste.valor('conexao_norte')::uuid);
  v_ate date := teste.valor('dash_ate')::date;
begin
  insert into public.midia_entidades (conexao_id, conta_id, nivel, id_externo, pai_externo, nome, status) values
    (v_cx, v_conta, 'campanha', 'c9b-1', null, 'Implantes 9B Dentários', 'ACTIVE'),
    (v_cx, v_conta, 'campanha', 'c9b-2', null, 'IMPLÂNTES 9b Express', 'PAUSED'),
    (v_cx, v_conta, 'campanha', 'c9b-3', null, 'Clareamento 9b', 'ACTIVE'),
    (v_cx, v_conta, 'conjunto', 's9b-1', 'c9b-1', 'Público 9b 1', 'ACTIVE'),
    (v_cx, v_conta, 'conjunto', 's9b-2', 'c9b-2', 'Público 9b 2', 'PAUSED'),
    (v_cx, v_conta, 'conjunto', 's9b-3', 'c9b-3', 'Público 9b 3', 'ACTIVE'),
    (v_cx, v_conta, 'anuncio', 'a9b-1', 's9b-1', 'Vídeo 9b 1', 'ACTIVE'),
    (v_cx, v_conta, 'anuncio', 'a9b-2', 's9b-2', 'Vídeo 9b 2', 'PAUSED'),
    (v_cx, v_conta, 'anuncio', 'a9b-3', 's9b-3', 'Vídeo 9b 3', 'ACTIVE');
  insert into public.midia_dias (conexao_id, conta_id, campanha_id, conjunto_id, anuncio_id, dia, investimento, impressoes, cliques, cliques_no_link, acoes, valores)
  values
    (v_cx, v_conta, 'c9b-1', 's9b-1', 'a9b-1', v_ate, 100, 1000, 10, 8, '{"omni_purchase": 2, "lead": 2}', '{"omni_purchase": 500}'),
    (v_cx, v_conta, 'c9b-1', 's9b-1', 'a9b-1', v_ate - 1, 50, 500, 5, 4, '{"omni_purchase": 1, "lead": 1}', '{"omni_purchase": 250}'),
    (v_cx, v_conta, 'c9b-2', 's9b-2', 'a9b-2', v_ate, 30, 300, 3, 2, '{}', '{}'),
    (v_cx, v_conta, 'c9b-3', 's9b-3', 'a9b-3', v_ate, 70, 700, 7, 6, '{}', '{}'),
    (v_cx, v_conta, 'c9b-1', 's9b-1', 'a9b-1', teste.valor('dash_ant_ate')::date - 5, 40, 400, 4, 3, '{}', '{}');
end $$;

-- A pessoa logada lê a mesma soma das telas, e o filtro mora no banco.
set role authenticated;
select teste.como('arthur');
do $$
declare
  j record;
  v_norte uuid := teste.valor('norte')::uuid;
begin
  select teste.valor('dash_de')::date as de, teste.valor('dash_ate')::date as ate, teste.valor('dash_ant_de')::date as anterior_de,
         teste.valor('dash_ant_ate')::date as anterior_ate into j;
  -- Sem filtro: igual a Desempenho (midia_por_entidade · midia_dias_da_empresa).
  perform teste.igual((select count(*) || ' ' || coalesce(sum(impressoes), 0) from public.midia_do_dashboard(v_norte, 'campanha', j.de, j.ate)),
    (select count(*) || ' ' || coalesce(sum(impressoes), 0) from public.midia_por_entidade(v_norte, j.de, j.ate, 'campanha')), 'por campanha, a soma das telas');
  perform teste.igual((select count(*) || ' ' || coalesce(sum(investimento), 0) from public.midia_do_dashboard(v_norte, 'dia', j.de, j.ate)),
    (select count(*) || ' ' || coalesce(sum(investimento), 0) from public.midia_dias_da_empresa(v_norte, j.de, j.ate)), 'por dia, a soma das telas');
  perform teste.igual((select count(*) || ' ' || coalesce(sum(cliques), 0) from public.midia_do_dashboard(v_norte, 'anuncio', j.de, j.ate)),
    (select count(*) || ' ' || coalesce(sum(cliques), 0) from public.midia_por_entidade(v_norte, j.de, j.ate, 'anuncio')), 'por anúncio, a soma das telas');

  -- Filtro por nome: contém, sem acento nem caixa; "ativas" lê o status de agora.
  perform teste.igual((select string_agg(id, ',' order by id) from public.midia_do_dashboard(v_norte, 'campanha', j.de, j.ate, 'implantes 9b')), 'c9b-1,c9b-2',
    'nome contém, sem acento nem caixa');
  perform teste.igual((select string_agg(id, ',' order by id) from public.midia_do_dashboard(v_norte, 'campanha', j.de, j.ate, 'IMPLÂNTES 9B', true)), 'c9b-1',
    'e só as ativas');
  perform teste.igual((select nome from public.midia_do_dashboard(v_norte, 'campanha', j.de, j.ate, 'implantes 9b', true)), 'Implantes 9B Dentários', 'com o nome da campanha');
  perform teste.igual((select count(*) from public.midia_do_dashboard(v_norte, 'campanha', j.de, j.ate, '9%') where id like 'c9b-%')::integer, 0,
    '"%" no nome é texto, não curinga');
  -- Por dia, o filtro lê a campanha: números e série somam as mesmas campanhas da leitura por campanha.
  perform teste.igual((select sum(investimento) from public.midia_do_dashboard(v_norte, 'dia', j.de, j.ate, 'implantes 9b')), 180::numeric,
    'por dia, só as campanhas do filtro');
  perform teste.igual((select sum(investimento) from public.midia_do_dashboard(v_norte, 'dia', j.de, j.ate, 'implantes 9b')),
    (select sum(investimento) from public.midia_do_dashboard(v_norte, 'campanha', j.de, j.ate, 'implantes 9b')), 'dia e campanha somam o mesmo');
  perform teste.igual((select count(*) from public.midia_do_dashboard(v_norte, 'dia', j.de, j.ate, 'implantes 9b'))::integer, 2, 'um ponto por dia com dado');
  perform teste.igual((select sum(investimento) from public.midia_do_dashboard(v_norte, 'dia', j.anterior_de, j.anterior_ate, 'implantes 9b')), 40::numeric,
    'na janela de comparação, as mesmas campanhas');
  -- Nos outros níveis, o filtro lê a própria linha.
  perform teste.igual((select string_agg(id, ',' order by id) from public.midia_do_dashboard(v_norte, 'anuncio', j.de, j.ate, 'vídeo 9b', true)), 'a9b-1,a9b-3',
    'por anúncio, o nome e o status do anúncio');
  perform teste.igual((select sum(resultado) from public.midia_do_dashboard(v_norte, 'conjunto', j.de, j.ate, 'público 9b 1')), 3::numeric,
    'o resultado no vocabulário da empresa');

  perform teste.espera_erro(format($q$ select * from public.midia_do_dashboard(%L, 'total', current_date - 7, current_date) $q$, v_norte), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select * from public.midia_do_dashboard(%L, 'dia', current_date, current_date - 7) $q$, v_norte), 'dados_invalidos');
  perform teste.espera_erro($q$ select * from interno.midia_do_dashboard(gen_random_uuid(), current_date - 7, current_date, 'dia', null, false) $q$,
    'permission denied');
end $$;
select teste.como('carla.dias');
do $$
begin
  perform teste.espera_erro(format($q$ select * from public.midia_do_dashboard(%L, 'dia', current_date - 7, current_date) $q$, teste.valor('norte')), 'sem_permissao');
end $$;
reset role;

-- ─── Salvar, ler, renomear (sessão da pessoa) ────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('helena');
do $$
declare
  v_spec jsonb := '{"versao": 1, "pecas": [{"id": "p1", "tipo": "numeros", "titulo": "Meta Ads", "largura": 12, "metricas": ["investimento", "resultados"], "dimensao": null, "ordem": null, "limite": null}]}';
  v_leituras jsonb := '[{"nivel": "dia", "nome": null, "ativas": false}]';
  -- A nova versão: números só das campanhas de implantes e a tabela por anúncio.
  v_spec2 jsonb := '{"versao": 2, "pecas": [
    {"id": "p1", "tipo": "numeros", "titulo": "Implantes", "largura": 12, "metricas": ["investimento"], "dimensao": null, "ordem": null, "limite": null, "filtro": {"nomeContem": "implantes 9b"}},
    {"id": "p2", "tipo": "tabela", "titulo": "Anúncios", "largura": 12, "metricas": ["ctr"], "dimensao": "anuncio", "ordem": "desc", "limite": 10}]}';
  v_leituras2 jsonb := '[{"nivel": "dia", "nome": "implantes 9b", "ativas": false}, {"nivel": "anuncio", "nome": null, "ativas": false}]';
  v_id uuid;
  v jsonb;
begin
  v_id := public.salvar_dashboard(teste.valor('norte')::uuid, '  Criativos da Meta  ', 'CTR e CPA por anúncio.', 'criativos da meta com ctr e cpa', v_spec, v_leituras);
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
  perform teste.igual((select leituras from public.dashboards where id = v_id), v_leituras, 'grava as leituras das peças');

  perform teste.espera_erro(format($q$ select public.salvar_dashboard(%L, ' ', null, null, %L, %L) $q$, teste.valor('norte'), v_spec, v_leituras), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_dashboard(%L, 'Sem peças', null, null, '{"pecas": []}', %L) $q$, teste.valor('norte'), v_leituras), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_dashboard(%L, 'Sem lista', null, null, '{"pecas": 3}', %L) $q$, teste.valor('norte'), v_leituras), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_dashboard(%L, 'Sem leitura', null, null, %L, '[]') $q$, teste.valor('norte'), v_spec), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_dashboard(%L, 'Leitura nula', null, null, %L, null) $q$, teste.valor('norte'), v_spec), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.dashboards_da_empresa(%L, gen_random_uuid()) $q$, teste.valor('norte')), 'nao_encontrado');

  -- Pedir mudança: a nova versão substitui a anterior (peças e leituras) e mantém o pedido que o criou.
  perform public.salvar_dashboard(teste.valor('norte')::uuid, 'Criativos da Meta Ads', null, 'troca para CTR', v_spec2, v_leituras2, v_id);
  v := public.dashboards_da_empresa(teste.valor('norte')::uuid, v_id);
  perform teste.igual(v -> 'dashboards' -> 0 ->> 'titulo', 'Criativos da Meta Ads', 'a nova versão troca título e peças');
  perform teste.igual(v -> 'dashboards' -> 0 -> 'spec' ->> 'versao', '2', 'com as peças novas');
  perform teste.igual(v -> 'dashboards' -> 0 ->> 'pedido', 'criativos da meta com ctr e cpa', 'e o pedido que o criou');
  perform teste.igual((select leituras from public.dashboards where id = v_id), v_leituras2, 'e as leituras novas');
  perform teste.espera_erro(format($q$ select public.salvar_dashboard(%L, 'X', null, null, %L, %L, gen_random_uuid()) $q$, teste.valor('norte'), v_spec, v_leituras),
    'nao_encontrado');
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
  perform teste.espera_erro(format($q$ insert into public.dashboards (empresa_id, titulo, spec, leituras) values (%L, 'x', '{"pecas": [{}]}', '[]') $q$,
    teste.valor('norte')), 'permission denied');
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
  perform teste.espera_erro(format($q$ select public.salvar_dashboard(%L, 'X', null, null, '{"pecas": [{}]}', '[{"nivel": "dia", "nome": null, "ativas": false}]') $q$,
    teste.valor('norte')), 'sem_permissao');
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
declare
  v_leituras_criativos jsonb := '[{"nivel": "dia", "nome": null, "ativas": false}, {"nivel": "anuncio", "nome": null, "ativas": false}]';
  v_link uuid;
begin
  v_link := public.criar_link(teste.valor('norte')::uuid, teste.valor('dash_norte')::uuid, null, '30d', sha256('dash-9b-personalizado'::bytea));
  perform teste.igual(v_link is not null, true, 'devolve o id do link');
  perform public.criar_link(teste.valor('norte')::uuid, null, 'criativos', '7d', sha256('dash-9b-predefinido'::bytea), v_leituras_criativos);
  perform teste.igual(jsonb_array_length(public.links_do_dashboard(teste.valor('norte')::uuid, teste.valor('dash_norte')::uuid, null)), 1, 'o link do personalizado');
  perform teste.igual(public.links_do_dashboard(teste.valor('norte')::uuid, teste.valor('dash_norte')::uuid, null) -> 0 ->> 'id', v_link::text,
    'com o id que a criação devolveu');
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
  perform teste.espera_erro(format($q$ select public.criar_link(%L, %L, 'criativos', '30d', sha256('b'::bytea), %L) $q$, teste.valor('norte'), teste.valor('dash_norte'),
    v_leituras_criativos), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.criar_link(%L, null, 'Não É Id', '30d', sha256('c'::bytea), %L) $q$, teste.valor('norte'), v_leituras_criativos),
    'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.criar_link(%L, gen_random_uuid(), null, '30d', sha256('d'::bytea)) $q$, teste.valor('norte')), 'nao_encontrado');
  -- O predefinido mora no código: sem as leituras das peças, o link não sai.
  perform teste.espera_erro(format($q$ select public.criar_link(%L, null, 'midia', '30d', sha256('e'::bytea)) $q$, teste.valor('norte')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.criar_link(%L, null, 'midia', '30d', sha256('f'::bytea), '[{"nivel": "conta"}]') $q$, teste.valor('norte')),
    'dados_invalidos');
  -- O mesmo token duas vezes não vira dois links.
  perform teste.espera_erro(format($q$ select public.criar_link(%L, null, 'criativos', '30d', sha256('dash-9b-predefinido'::bytea), %L) $q$, teste.valor('norte'),
    v_leituras_criativos), 'duplicate key');
end $$;

-- O que o link lê, como as telas leem (guardado aqui para comparar com o anônimo).
select teste.como('arthur');
do $$
declare j record;
begin
  select teste.valor('dash_de')::date as de, teste.valor('dash_ate')::date as ate into j;
  perform teste.guarda('dash_implantes', (select count(*) || ' ' || coalesce(sum(investimento), 0)
                                           from public.midia_do_dashboard(teste.valor('norte')::uuid, 'dia', j.de, j.ate, 'implantes 9b')));
  perform teste.guarda('dash_anuncios', (select count(*) || ' ' || coalesce(sum(cliques), 0) from public.midia_do_dashboard(teste.valor('norte')::uuid, 'anuncio', j.de, j.ate)));
  perform teste.guarda('dash_helena', (select nome from public.pessoas where id = teste.id('helena')));
  perform teste.guarda('dash_nome_norte', (select nome from public.empresas where id = teste.valor('norte')::uuid));
  perform teste.guarda('dash_leituras', (select leituras::text from public.dashboards where id = teste.valor('dash_norte')::uuid));
end $$;
reset role;

-- ─── Quem tem o link (anônimo) ───────────────────────────────────────────────────────────────────────────────

select set_config('request.jwt.claims', '{"role": "anon"}', false);
set role anon;
do $$
declare
  v jsonb;
  j record;
  h bytea := sha256('dash-9b-personalizado'::bytea);
  p bytea := sha256('dash-9b-predefinido'::bytea);
begin
  select teste.valor('dash_de')::date as de, teste.valor('dash_ate')::date as ate, teste.valor('dash_ant_de')::date as anterior_de,
         teste.valor('dash_ant_ate')::date as anterior_ate into j;
  v := public.dashboard_publico(h);
  perform teste.igual(v -> 'dashboard' ->> 'titulo', 'Criativos', 'o link mostra o dashboard vivo (com o nome de agora)');
  perform teste.igual(v -> 'dashboard' -> 'spec' ->> 'versao', '2', 'com as peças de agora');
  perform teste.igual(v -> 'empresa' ->> 'nome', teste.valor('dash_nome_norte'), 'a empresa do link');
  perform teste.igual(v ->> 'compartilhadoPor', teste.valor('dash_helena'), 'quem compartilhou');
  perform teste.igual(v -> 'periodo' ->> 'de', j.de::text, 'o período móvel resolvido hoje');
  perform teste.igual(v -> 'comparacao' ->> 'ate', j.anterior_ate::text, 'com a janela de comparação');
  perform teste.igual(v -> 'predefinido', 'null'::jsonb, 'personalizado não é predefinido');
  perform teste.igual((v -> 'meta' ->> 'estado') is not null, true, 'com o estado da Meta Ads ("dados até")');
  perform teste.igual(coalesce((v -> 'meta') ? 'contaNome', false), false, 'sem o nome da conta de anúncios');
  perform teste.igual(v -> 'leituras', teste.valor('dash_leituras')::jsonb, 'as leituras que o link pode fazer são as do dashboard de agora');

  -- Só as leituras das peças de agora: números de implantes (por dia, com o filtro) e a tabela por anúncio.
  perform teste.igual((select count(*) || ' ' || coalesce(sum(investimento), 0) from public.dashboard_publico_midia(h, 'dia', j.de, j.ate, 'implantes 9b')),
    teste.valor('dash_implantes'), 'por dia com o filtro da peça, a mesma soma das telas');
  perform teste.igual((select count(*) || ' ' || coalesce(sum(cliques), 0) from public.dashboard_publico_midia(h, 'anuncio', j.de, j.ate)),
    teste.valor('dash_anuncios'), 'por anúncio, a mesma soma das telas');
  perform teste.igual((select sum(investimento) from public.dashboard_publico_midia(h, 'dia', j.anterior_de, j.anterior_ate, 'implantes 9b')), 40::numeric,
    'e a janela de comparação também abre');
  perform teste.espera_erro(format($q$ select * from public.dashboard_publico_midia(%L, 'dia', %L, %L) $q$, h, j.de, j.ate), 'sem_permissao');
  perform teste.espera_erro(format($q$ select * from public.dashboard_publico_midia(%L, 'campanha', %L, %L) $q$, h, j.de, j.ate), 'sem_permissao');
  perform teste.espera_erro(format($q$ select * from public.dashboard_publico_midia(%L, 'campanha', %L, %L, 'implantes 9b') $q$, h, j.de, j.ate), 'sem_permissao');
  perform teste.espera_erro(format($q$ select * from public.dashboard_publico_midia(%L, 'dia', %L, %L, 'implantes 9b', true) $q$, h, j.de, j.ate), 'sem_permissao');
  perform teste.espera_erro(format($q$ select * from public.dashboard_publico_midia(%L, 'dia', %L, %L, 'clareamento') $q$, h, j.de, j.ate), 'sem_permissao');
  perform teste.espera_erro(format($q$ select * from public.dashboard_publico_midia(%L, 'anuncio', %L, %L, 'vídeo') $q$, h, j.de, j.ate), 'sem_permissao');
  perform teste.espera_erro(format($q$ select * from public.dashboard_publico_midia(%L, 'anuncio', %L, %L) $q$, h, j.anterior_de - 1, j.ate), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select * from public.dashboard_publico_midia(%L, 'anuncio', %L, %L) $q$, h, j.de, j.ate + 1), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select * from public.dashboard_publico_midia(%L, 'total', %L, %L) $q$, h, j.de, j.ate), 'dados_invalidos');

  -- O predefinido lê as leituras guardadas no link, na janela de 7 dias dele.
  v := public.dashboard_publico(p);
  perform teste.igual(v ->> 'predefinido', 'criativos', 'o link do predefinido diz qual é');
  perform teste.igual(v -> 'periodo' ->> 'id', '7d', 'com o período dele');
  perform teste.igual(v -> 'dashboard', 'null'::jsonb, 'sem dashboard salvo');
  perform teste.igual(jsonb_array_length(v -> 'leituras'), 2, 'com as leituras guardadas no link (a API mostra só as peças delas)');
  perform teste.igual((select count(*) >= 1 from public.dashboard_publico_midia(p, 'dia', teste.valor('dash7_de')::date, teste.valor('dash7_ate')::date)), true,
    'o predefinido lê por dia');
  perform teste.igual((select count(*) >= 1 from public.dashboard_publico_midia(p, 'anuncio', teste.valor('dash7_de')::date, teste.valor('dash7_ate')::date)), true,
    'e por anúncio');
  perform teste.espera_erro(format($q$ select * from public.dashboard_publico_midia(%L, 'campanha', %L, %L) $q$, p, teste.valor('dash7_de'), teste.valor('dash7_ate')),
    'sem_permissao');

  perform teste.espera_erro($q$ select public.dashboard_publico(sha256('token que não existe'::bytea)) $q$, 'nao_encontrado');
  perform teste.espera_erro($q$ select * from public.dashboard_publico_midia(sha256('token que não existe'::bytea), 'dia', current_date - 3, current_date - 1) $q$, 'nao_encontrado');
  -- Sem o link, nada: nem a central, nem as tabelas, nem a leitura das telas.
  perform teste.espera_erro(format($q$ select public.dashboards_da_empresa(%L) $q$, teste.valor('norte')), 'permission denied');
  perform teste.espera_erro(format($q$ select public.links_do_dashboard(%L, null, 'criativos') $q$, teste.valor('norte')), 'permission denied');
  perform teste.espera_erro(format($q$ select * from public.midia_do_dashboard(%L, 'dia', current_date - 7, current_date) $q$, teste.valor('norte')), 'permission denied');
  perform teste.espera_erro('select * from public.dashboards', 'permission denied');
  perform teste.espera_erro('select * from public.links_de_dashboard', 'permission denied');
  perform teste.espera_erro(format($q$ select * from public.midia_por_entidade(%L, current_date - 7, current_date, 'campanha') $q$, teste.valor('norte')), 'permission denied');
  perform teste.espera_erro($q$ select * from interno.janela_do_link('30d') $q$, 'permission denied');
end $$;
reset role;

-- Pedir mudança troca as leituras: o link do personalizado passa a ler as da versão nova na hora.
set role authenticated;
select teste.como('helena');
do $$
begin
  perform public.salvar_dashboard(teste.valor('norte')::uuid, 'Criativos', null, null,
    '{"versao": 3, "pecas": [{"id": "p1", "tipo": "barras", "titulo": "Campanhas", "largura": 12, "metricas": ["investimento"], "dimensao": "campanha", "ordem": "desc", "limite": 8}]}',
    '[{"nivel": "campanha", "nome": null, "ativas": false}]', teste.valor('dash_norte')::uuid);
end $$;
reset role;
select set_config('request.jwt.claims', '{"role": "anon"}', false);
set role anon;
do $$
declare h bytea := sha256('dash-9b-personalizado'::bytea);
begin
  perform teste.igual((select count(*) >= 1 from public.dashboard_publico_midia(h, 'campanha', teste.valor('dash_de')::date, teste.valor('dash_ate')::date)), true,
    'a leitura da versão nova abre');
  perform teste.espera_erro(format($q$ select * from public.dashboard_publico_midia(%L, 'anuncio', %L, %L) $q$, h, teste.valor('dash_de'), teste.valor('dash_ate')),
    'sem_permissao');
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

-- As campanhas desta suíte saem: as próximas leem a Norte como estava.
delete from public.midia_dias where conexao_id = teste.valor('conexao_norte')::uuid and campanha_id like 'c9b-%';
delete from public.midia_entidades where conexao_id = teste.valor('conexao_norte')::uuid and id_externo ~ '^[csa]9b-';

\echo 'dashboards: todos os testes passaram'
