-- Testes do funil, do tipo de campanha e da taxonomia (supabase/migrations/*_inteligencia_funil_tipo_e_taxonomia.sql ·
-- PD-151). Usa só entidades próprias: Dona cria o espaço, Fora não é da empresa.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

insert into auth.users (email, raw_user_meta_data, email_confirmed_at) values
  ('fun.dona@funil.test', '{"nome": "Dona do Funil", "termos_versao": "2026-09"}', now()),
  ('fun.fora@funil.test', '{"nome": "Fora do Funil", "termos_versao": "2026-09"}', now());

set role authenticated;
select teste.como('fun.dona');
select teste.guarda('fun_empresa', public.criar_espaco('Loja do Funil', 'Varejo', 'venda')::text);
reset role;

-- Duas campanhas: vendas (com page view, carrinho e compra) e leads; ontem e anteontem.
insert into public.conexoes (empresa_id, fonte, estado, conta_id, conta_nome, moeda, fuso, sincronizada_ate, ultima_sincronizacao_em, proxima_sincronizacao_em)
values (teste.valor('fun_empresa')::uuid, 'meta_ads', 'ativa', 'act_fun', 'Conta Funil', 'BRL', 'America/Sao_Paulo',
        (now() at time zone 'America/Sao_Paulo')::date - 1, now(), now() + interval '1 hour');
select teste.guarda('fun_conexao', (select id::text from public.conexoes where empresa_id = teste.valor('fun_empresa')::uuid));
insert into public.midia_entidades (conexao_id, conta_id, nivel, id_externo, pai_externo, nome, status, objetivo) values
  (teste.valor('fun_conexao')::uuid, 'act_fun', 'campanha', 'cf1', null, 'BF | Vendas | Catálogo', 'ACTIVE', 'OUTCOME_SALES'),
  (teste.valor('fun_conexao')::uuid, 'act_fun', 'campanha', 'cf2', null, 'Captação Leads Q4', 'ACTIVE', 'OUTCOME_LEADS'),
  (teste.valor('fun_conexao')::uuid, 'act_fun', 'conjunto', 'sf1', 'cf1', 'Público quente', 'ACTIVE', null);
insert into public.midia_dias (conexao_id, conta_id, campanha_id, conjunto_id, anuncio_id, dia, investimento, impressoes, cliques, cliques_no_link, acoes, valores)
select teste.valor('fun_conexao')::uuid, 'act_fun', x.c, x.s, x.a, (now() at time zone 'America/Sao_Paulo')::date - x.d, x.inv, 1000, 50, 40, x.acoes::jsonb, x.valores::jsonb
from (values
  ('cf1', 'sf1', 'af1', 1, 100, '{"landing_page_view": 30, "omni_add_to_cart": 10, "omni_purchase": 2}', '{"omni_purchase": 400}'),
  ('cf1', 'sf1', 'af1', 2, 80, '{"landing_page_view": 20, "omni_add_to_cart": 6, "omni_purchase": 1}', '{"omni_purchase": 200}'),
  ('cf2', 'sf2', 'af2', 1, 50, '{"landing_page_view": 25, "lead": 5}', '{}')
) as x(c, s, a, d, inv, acoes, valores);

do $$
begin
  perform teste.igual(interno.tipo_do_objetivo('OUTCOME_SALES') || interno.tipo_do_objetivo('LEAD_GENERATION') || interno.tipo_do_objetivo('MESSAGES'), 'vendasleadsmensagens',
    'o tipo pelo objetivo da Meta');
  perform teste.igual(interno.tipo_do_objetivo(null), null::text, 'sem objetivo, sem tipo');
end $$;

set role authenticated;
select teste.como('fun.dona');
do $$
declare
  v_empresa uuid := teste.valor('fun_empresa')::uuid;
  v_ontem date := (now() at time zone 'America/Sao_Paulo')::date - 1;
  v jsonb;
begin

  -- A soma de cada ação, por campanha, com o tipo.
  perform teste.igual((select (acoes ->> 'landing_page_view')::numeric || '/' || (acoes ->> 'omni_add_to_cart') || '/' || tipo
                       from public.midia_do_dashboard_com_acoes(v_empresa, 'campanha', v_ontem - 6, v_ontem) where id = 'cf1'), '50/16/vendas',
    'as ações somadas no período e o tipo da campanha');
  perform teste.igual((select sum(investimento) from public.midia_do_dashboard_com_acoes(v_empresa, 'dia', v_ontem - 6, v_ontem)), 230::numeric, 'por dia, sem filtro, as duas');
  perform teste.igual((select sum(investimento) from public.midia_do_dashboard_com_acoes(v_empresa, 'dia', v_ontem - 6, v_ontem, null, false, 'vendas')), 180::numeric,
    'o filtro pelo tipo de campanha');
  perform teste.igual((select (acoes ->> 'lead')::numeric from public.midia_do_dashboard_com_acoes(v_empresa, 'dia', v_ontem, v_ontem, null, false, 'leads')), 5::numeric,
    'por dia, as ações da campanha do tipo');
  perform teste.igual((select count(*) from public.midia_do_dashboard_com_acoes(v_empresa, 'campanha', v_ontem - 6, v_ontem, null, false, 'mensagens'))::integer, 0,
    'tipo sem campanha: nada');
  perform teste.igual((select resultado from public.midia_do_dashboard_com_acoes(v_empresa, 'campanha', v_ontem - 6, v_ontem) where id = 'cf1'),
                      (select resultado from public.midia_do_dashboard(v_empresa, 'campanha', v_ontem - 6, v_ontem) where id = 'cf1'),
    'o resultado é o mesmo da leitura de antes');
  perform teste.espera_erro(format($q$ select * from public.midia_do_dashboard_com_acoes(%L, 'conta', current_date - 7, current_date) $q$, v_empresa), 'dados_invalidos');

  -- Taxonomia: a lista com o objetivo e o tipo; o nome normalizado e a tag aceitos passam a valer na leitura.
  v := public.taxonomia_das_campanhas(v_empresa);
  perform teste.igual(jsonb_array_length(v), 2, 'as campanhas da conta');
  perform teste.igual((select x ->> 'tipo' from jsonb_array_elements(v) x where x ->> 'id' = 'cf2'), 'leads', 'o tipo vem do objetivo');
  perform teste.igual(public.salvar_taxonomia(v_empresa, '[{"id": "cf1", "nome": "Vendas · Catálogo · Black Friday", "tipo": null}, {"id": "cf2", "nome": null, "tipo": "mensagens"}]'), 2,
    'grava dois itens');
  perform teste.igual((select nome from public.midia_do_dashboard_com_acoes(v_empresa, 'campanha', v_ontem - 6, v_ontem) where id = 'cf1'), 'Vendas · Catálogo · Black Friday',
    'o nome normalizado na leitura por campanha');
  perform teste.igual((select tipo from public.midia_do_dashboard_com_acoes(v_empresa, 'campanha', v_ontem - 6, v_ontem) where id = 'cf2'), 'mensagens', 'a tag troca o tipo');
  perform teste.igual((select tipo from public.midia_do_dashboard_com_acoes(v_empresa, 'conjunto', v_ontem - 6, v_ontem) where id = 'sf1'), 'vendas', 'o conjunto leva o tipo da campanha');
  perform teste.igual((select sum(investimento) from public.midia_do_dashboard_com_acoes(v_empresa, 'dia', v_ontem - 6, v_ontem, null, false, 'mensagens')), 50::numeric,
    'o filtro usa a tag');
  perform teste.igual(public.salvar_taxonomia(v_empresa, '[{"id": "cf2", "nome": "", "tipo": null}]'), 1, 'os dois vazios');
  perform teste.igual((select count(*) from public.campanhas_taxonomia where empresa_id = v_empresa and campanha_id = 'cf2')::integer, 0, 'tiram a linha');
  perform teste.espera_erro(format($q$ select public.salvar_taxonomia(%L, '[{"id": "cf1", "tipo": "banana"}]') $q$, v_empresa), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_taxonomia(%L, '[]') $q$, v_empresa), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_taxonomia(%L, '{"id": "cf1"}') $q$, v_empresa), 'dados_invalidos');
end $$;

select teste.como('fun.fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.taxonomia_das_campanhas(%L) $q$, teste.valor('fun_empresa')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.salvar_taxonomia(%L, '[{"id": "cf1", "tipo": "leads"}]') $q$, teste.valor('fun_empresa')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select * from public.midia_do_dashboard_com_acoes(%L, 'dia', current_date - 7, current_date) $q$, teste.valor('fun_empresa')), 'sem_permissao');
  perform teste.igual((select count(*) from public.campanhas_taxonomia where empresa_id = teste.valor('fun_empresa')::uuid)::integer, 0, 'a RLS esconde a taxonomia');
end $$;

-- O link: só a leitura das peças, agora também pelo tipo.
select teste.como('fun.dona');
select public.criar_link(teste.valor('fun_empresa')::uuid, null, 'funil-leads', '7d', sha256('fun-link'::bytea),
  '[{"nivel": "dia", "nome": null, "ativas": false, "tipo": "vendas"}]');
reset role;
select teste.guarda('fun_de', (select de::text from interno.janela_do_link('7d')));
select teste.guarda('fun_ate', (select ate::text from interno.janela_do_link('7d')));
select set_config('request.jwt.claims', '{"role": "anon"}', false);
set role anon;
do $$
declare j record;
begin
  select teste.valor('fun_de')::date as de, teste.valor('fun_ate')::date as ate into j;
  perform teste.igual((select sum(investimento) from public.dashboard_publico_midia_com_acoes(sha256('fun-link'::bytea), 'dia', j.de, j.ate, null, false, 'vendas')), 180::numeric,
    'o link lê a leitura do tipo que a peça faz');
  perform teste.espera_erro(format($q$ select * from public.dashboard_publico_midia_com_acoes(sha256('fun-link'::bytea), 'dia', %L, %L) $q$, j.de, j.ate), 'sem_permissao');
  perform teste.espera_erro(format($q$ select * from public.dashboard_publico_midia_com_acoes(sha256('fun-link'::bytea), 'dia', %L, %L, null, false, 'leads') $q$, j.de, j.ate), 'sem_permissao');
  perform teste.espera_erro($q$ select public.taxonomia_das_campanhas(gen_random_uuid()) $q$, 'permission denied');
end $$;
reset role;
select set_config('request.jwt.claims', '', false);

\echo 'inteligência, funil, tipo e taxonomia: todos os testes passaram'
