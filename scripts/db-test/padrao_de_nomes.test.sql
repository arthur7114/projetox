-- Testes do padrão de nomes (supabase/migrations/*_padrao_de_nomes.sql · PD-213). Usa só entidades próprias: Dona cria
-- o espaço (Administradora), Fora não é da empresa.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

insert into auth.users (email, raw_user_meta_data, email_confirmed_at) values
  ('pad.dona@padrao.test', '{"nome": "Dona do Padrão", "termos_versao": "2026-09"}', now()),
  ('pad.fora@padrao.test', '{"nome": "Fora do Padrão", "termos_versao": "2026-09"}', now());

set role authenticated;
select teste.como('pad.dona');
select teste.guarda('pad_empresa', public.criar_espaco('Agência do Padrão', 'Serviços', 'lead')::text);
reset role;

-- Três campanhas: o nome diz uma coisa e o objetivo outra; a terceira tem um termo fora do padrão.
insert into public.conexoes (empresa_id, fonte, estado, conta_id, conta_nome, moeda, fuso, sincronizada_ate, ultima_sincronizacao_em, proxima_sincronizacao_em)
values (teste.valor('pad_empresa')::uuid, 'meta_ads', 'ativa', 'act_pad', 'Conta Padrão', 'BRL', 'America/Sao_Paulo',
        (now() at time zone 'America/Sao_Paulo')::date - 1, now(), now() + interval '1 hour');
select teste.guarda('pad_conexao', (select id::text from public.conexoes where empresa_id = teste.valor('pad_empresa')::uuid));
insert into public.midia_entidades (conexao_id, conta_id, nivel, id_externo, pai_externo, nome, status, objetivo) values
  (teste.valor('pad_conexao')::uuid, 'act_pad', 'campanha', 'cp1', null, 'VD_TENIS_RMKT', 'ACTIVE', 'OUTCOME_TRAFFIC'),
  (teste.valor('pad_conexao')::uuid, 'act_pad', 'campanha', 'cp2', null, ' cap _IMPLANTE_FRIO', 'ACTIVE', 'OUTCOME_SALES'),
  (teste.valor('pad_conexao')::uuid, 'act_pad', 'campanha', 'cp3', null, 'XX_OUTRA', 'ACTIVE', 'OUTCOME_LEADS');
insert into public.midia_dias (conexao_id, conta_id, campanha_id, conjunto_id, anuncio_id, dia, investimento, impressoes, cliques, cliques_no_link, acoes, valores)
select teste.valor('pad_conexao')::uuid, 'act_pad', x.c, 's' || x.c, 'a' || x.c, (now() at time zone 'America/Sao_Paulo')::date - 1, x.inv, 1000, 50, 40, '{}'::jsonb, '{}'::jsonb
from (values ('cp1', 100), ('cp2', 50), ('cp3', 30)) as x(c, inv);

set role authenticated;
select teste.como('pad.dona');
do $$
declare
  v_empresa uuid := teste.valor('pad_empresa')::uuid;
  v_ontem date := (now() at time zone 'America/Sao_Paulo')::date - 1;
  v jsonb;
begin
  perform teste.igual(public.padrao_de_nomes(v_empresa), null::jsonb, 'sem padrão, nulo');
  perform teste.igual((select string_agg(x ->> 'tipo', ',' order by x ->> 'id') from jsonb_array_elements(public.taxonomia_das_campanhas(v_empresa)) x),
    'trafego,vendas,leads', 'sem padrão, o tipo vem do objetivo');

  v := public.salvar_padrao_de_nomes(v_empresa, '{"separador": "_", "posicao": 1, "termos": {"VD": "vendas", " Cap ": "leads"}}');
  perform teste.igual(v -> 'termos', '{"vd": "vendas", "cap": "leads"}'::jsonb, 'os termos em minúscula e sem espaço');
  perform teste.igual((select string_agg(coalesce(x ->> 'tipoDoNome', '-') || ':' || (x ->> 'tipo'), ',' order by x ->> 'id') from jsonb_array_elements(public.taxonomia_das_campanhas(v_empresa)) x),
    'vendas:vendas,leads:leads,-:leads', 'o nome vale acima do objetivo; o termo fora do padrão fica com o objetivo');
  perform teste.igual((select sum(investimento) from public.midia_do_dashboard_com_acoes(v_empresa, 'dia', v_ontem, v_ontem, null, false, 'vendas')), 100::numeric,
    'o filtro dos dashboards lê o tipo pelo nome');

  -- A tag da Taxonomia vale acima do padrão.
  perform public.salvar_taxonomia(v_empresa, '[{"id": "cp1", "tipo": "trafego"}]');
  perform teste.igual((select x ->> 'tipo' from jsonb_array_elements(public.taxonomia_das_campanhas(v_empresa)) x where x ->> 'id' = 'cp1'), 'trafego', 'a tag vale acima do nome');

  -- Outro separador e outra posição.
  perform public.salvar_padrao_de_nomes(v_empresa, '{"separador": "_", "posicao": 2, "termos": {"tenis": "vendas"}}');
  perform teste.igual((select x ->> 'tipoDoNome' from jsonb_array_elements(public.taxonomia_das_campanhas(v_empresa)) x where x ->> 'id' = 'cp1'), 'vendas', 'o pedaço da posição escolhida');

  perform teste.espera_erro(format($q$ select public.salvar_padrao_de_nomes(%L, '{"separador": "", "posicao": 1, "termos": {}}') $q$, v_empresa), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_padrao_de_nomes(%L, '{"separador": "_", "posicao": 9, "termos": {}}') $q$, v_empresa), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_padrao_de_nomes(%L, '{"separador": "_", "posicao": 1, "termos": {"vd": "banana"}}') $q$, v_empresa), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_padrao_de_nomes(%L, '{"separador": "_", "posicao": 1, "termos": {"vd": 3}}') $q$, v_empresa), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_padrao_de_nomes(%L, '{"separador": "_", "posicao": 1.5, "termos": {}}') $q$, v_empresa), 'dados_invalidos');

  -- Tirar o padrão volta ao objetivo.
  perform public.salvar_padrao_de_nomes(v_empresa, null);
  perform teste.igual(public.padrao_de_nomes(v_empresa), null::jsonb, 'tirado, nulo');
  perform teste.igual((select x ->> 'tipo' from jsonb_array_elements(public.taxonomia_das_campanhas(v_empresa)) x where x ->> 'id' = 'cp2'), 'vendas', 'sem padrão, de novo pelo objetivo');
  perform teste.espera_erro($q$ select count(*) from public.padroes_de_nomes where empresa_id is not null and interno.tipo_pelo_nome(empresa_id, 'x') is null $q$, 'permission denied');
end $$;
reset role;

-- Copiar de outra empresa do espaço: a segunda empresa vê o padrão da primeira; a própria não entra na lista.
set role authenticated;
select teste.como('pad.dona');
do $$
declare
  v_empresa uuid := teste.valor('pad_empresa')::uuid;
  v_outra uuid;
begin
  perform public.salvar_padrao_de_nomes(v_empresa, '{"separador": "|", "posicao": 2, "termos": {"vd": "vendas"}}');
  v_outra := public.criar_empresa((select espaco_id from public.empresas where id = v_empresa), 'Segunda do Padrão', null, 'venda');
  perform teste.guarda('pad_outra', v_outra::text);
  perform teste.igual((select x ->> 'nome' || ' ' || (x ->> 'separador') || (x ->> 'posicao') from jsonb_array_elements(public.padroes_do_espaco(v_outra)) x),
    'Agência do Padrão |2', 'a outra empresa vê o padrão para copiar');
  perform teste.igual(jsonb_array_length(public.padroes_do_espaco(v_empresa)), 0, 'a própria empresa não entra na lista');
end $$;
reset role;

-- Quem não é da empresa não lê nem grava.
set role authenticated;
select teste.como('pad.fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.padroes_do_espaco(%L) $q$, teste.valor('pad_outra')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.padrao_de_nomes(%L) $q$, teste.valor('pad_empresa')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.salvar_padrao_de_nomes(%L, '{"separador": "_", "posicao": 1, "termos": {}}') $q$, teste.valor('pad_empresa')), 'sem_permissao');
end $$;
reset role;

\echo 'padrão de nomes: todos os testes passaram'
