-- Testes dos criativos (supabase/migrations/*_criativos.sql · PD-152 a PD-156). Usa o estado da Fundação: a conexão da
-- Norte com o anúncio a1 (campanha c1, conjunto s1) nos últimos dias (fundacao_7_agentes) e Helena, da Norte; a Carla
-- Dias é Membro só da Aurora. O nome do arquivo o põe depois dos testes da Fundação.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- O recorte de idade e gênero, pela sincronização (chave secreta), e as ações com alcance e vídeo.
set role service_role;
select teste.como_job();
do $$
declare
  v_cx uuid := teste.valor('conexao_norte')::uuid;
  v_dia date := teste.hoje() - 2;
begin
  perform teste.igual(public.fonte_gravar_publico(v_cx, 'act_1', jsonb_build_array(
      jsonb_build_object('campanha', 'c1', 'conjunto', 's1', 'anuncio', 'a1', 'dia', v_dia, 'idade', '25-34', 'genero', 'female',
                         'investimento', '30.5', 'impressoes', '1000', 'cliques', '20', 'acoes', '{"omni_purchase": 2}'::jsonb),
      jsonb_build_object('campanha', 'c1', 'conjunto', 's1', 'anuncio', 'a1', 'dia', v_dia, 'idade', '25-34', 'genero', 'male',
                         'investimento', '10', 'impressoes', '500', 'cliques', '5', 'acoes', '{}'::jsonb),
      jsonb_build_object('campanha', 'c1', 'conjunto', 's1', 'anuncio', 'a1', 'dia', v_dia, 'idade', '35-44', 'genero', 'qualquer',
                         'investimento', '1')
    )), 3, 'grava o recorte, com gênero fora da lista como desconhecido');
  perform public.fonte_gravar_publico(v_cx, 'act_1', jsonb_build_array(
      jsonb_build_object('campanha', 'c1', 'conjunto', 's1', 'anuncio', 'a1', 'dia', v_dia, 'idade', '25-34', 'genero', 'female',
                         'investimento', '31', 'acoes', '{"omni_purchase": 3}'::jsonb)));
  perform teste.igual((select count(*) from public.midia_publico_dias where conexao_id = v_cx)::int, 3, 'o mesmo recorte atualiza');
  perform teste.igual(public.fonte_gravar_publicos_dos_conjuntos(v_cx, 'act_1', jsonb_build_array(
      jsonb_build_object('id', 's1', 'publico', '{"idadeMin": 25, "audiencias": [{"id": "a9", "nome": "Visitantes 30d"}], "interesses": [{"id": "i1", "nome": "Moda"}], "advantage": false}'::jsonb),
      jsonb_build_object('id', 'nao-existe', 'publico', '{}'::jsonb),
      jsonb_build_object('id', 's1', 'publico', '"texto"'::jsonb)
    )), 1, 'grava o público do conjunto que existe');
end $$;
reset role;
update public.midia_dias set acoes = acoes || '{"reach": 900, "video_p25": 400}'::jsonb
  where conexao_id = teste.valor('conexao_norte')::uuid and anuncio_id = 'a1' and dia = teste.hoje() - 2;

set role authenticated;
select teste.como('helena');
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
  v_cx uuid := teste.valor('conexao_norte')::uuid;
  v_ate date := teste.hoje() - 1;
  v_inicio date;
  v_inv numeric;
  v_n int;
  v jsonb;
  d jsonb;
  p jsonb;
begin
  select min(dia) filter (where investimento > 0) into v_inicio from public.midia_dias where conexao_id = v_cx and anuncio_id = 'a1';
  select sum(investimento), count(*) into v_inv, v_n from public.midia_dias where conexao_id = v_cx and anuncio_id = 'a1' and dia between v_ate - 6 and v_ate;
  perform teste.igual(v_inicio is not null, true, 'o estado da Fundação tem dias do a1');

  v := public.criativos_da_empresa(v_norte, v_ate - 6, v_ate, 'c1');
  perform teste.igual(jsonb_array_length(v), 1, 'os criativos da campanha');
  perform teste.igual(v -> 0 ->> 'id', 'a1', 'o anúncio');
  perform teste.igual(v -> 0 ->> 'nome', 'Vídeo 1', 'com o nome');
  perform teste.igual(v -> 0 -> 'criativo' ->> 'titulo', 'Coleção nova', 'o texto do criativo');
  perform teste.igual(v -> 0 ->> 'conjunto', 's1', 'o conjunto');
  perform teste.igual((v -> 0 ->> 'investimento')::numeric, round(v_inv, 2), 'o investimento do período');
  perform teste.igual((v -> 0 ->> 'investimentoDoConjunto')::numeric, round(v_inv, 2), 'e o do conjunto');
  perform teste.igual((v -> 0 ->> 'inicio')::date, v_inicio, 'no ar desde');
  perform teste.igual((v -> 0 -> 'acoes' ->> 'reach')::numeric, 900::numeric, 'as ações somadas, com o alcance');
  perform teste.igual(jsonb_array_length(v -> 0 -> 'dias') >= v_n, true, 'os 14 dias até o fim do período');
  perform teste.igual(jsonb_array_length(public.criativos_da_empresa(v_norte, v_ate - 6, v_ate, 'outra')), 0, 'outra campanha: vazio');
  perform teste.igual(jsonb_array_length(public.criativos_da_empresa(v_norte, v_ate - 6, v_ate)), 1, 'a conta inteira');
  perform teste.espera_erro(format($q$ select public.criativos_da_empresa(%L, %L, %L) $q$, v_norte, v_ate, v_ate - 1), 'dados_invalidos');

  d := public.criativo_da_empresa(v_norte, 'a1', v_ate - 6, v_ate);
  perform teste.igual(d ->> 'nome', 'Vídeo 1', 'detalhe: o nome');
  perform teste.igual(d ->> 'campanha', 'c1', 'a campanha');
  perform teste.igual(jsonb_array_length(d -> 'dias'), v_n, 'os dias do período');
  perform teste.igual(d -> 'analise', 'null'::jsonb, 'sem análise ainda');
  perform teste.igual(public.criativo_da_empresa(v_norte, 'nao-existe', v_ate - 6, v_ate), null::jsonb, 'anúncio fora da conta: nulo');

  p := public.publico_dos_criativos(v_norte, v_ate - 6, v_ate, 'c1');
  perform teste.igual(jsonb_array_length(p), 3, 'idade e gênero da campanha');
  perform teste.igual((select (x ->> 'investimento')::numeric from jsonb_array_elements(p) x where x ->> 'idade' = '25-34' and x ->> 'genero' = 'female'),
    31::numeric, 'com o investimento');
  perform teste.igual((select (x -> 'acoes' ->> 'omni_purchase')::numeric from jsonb_array_elements(p) x where x ->> 'idade' = '25-34' and x ->> 'genero' = 'female'),
    3::numeric, 'e as ações');
  perform teste.igual(jsonb_array_length(public.publico_dos_criativos(v_norte, v_ate - 6, v_ate, null, 'a1')), 3, 'de um anúncio');
  p := public.publicos_da_empresa(v_norte, v_ate - 6, v_ate);
  perform teste.igual((p ->> 'totalDeConjuntos')::int, 1, 'públicos: o total de conjuntos com investimento');
  perform teste.igual(jsonb_array_length(p -> 'publicos'), 2, 'o público personalizado e o interesse');
  perform teste.igual((select (x ->> 'conjuntos')::int from jsonb_array_elements(p -> 'publicos') x where x ->> 'id' = 'a9'), 1, 'em quantos conjuntos está');
  perform teste.igual((select (x ->> 'participacao')::numeric from jsonb_array_elements(p -> 'publicos') x where x ->> 'id' = 'i1'), 100.0::numeric, 'e a participação no investimento');
  perform teste.igual(p -> 'conjuntos' -> 0 -> 'publico' ->> 'idadeMin', '25', 'o público de cada conjunto');
  perform teste.espera_erro(format($q$ select public.publico_dos_criativos(%L, %L, %L) $q$, v_norte, v_ate - 6, v_ate), 'dados_invalidos');

  perform public.salvar_analise_do_criativo(v_norte, 'a1', '{"formato": "Talking head", "angulos": ["Frete grátis"]}', 'openai/gpt-6.1-sol', 'espaco');
  d := public.criativo_da_empresa(v_norte, 'a1', v_ate - 6, v_ate);
  perform teste.igual(d -> 'analise' -> 'analise' ->> 'formato', 'Talking head', 'a análise guardada volta no detalhe');
  perform teste.igual(d -> 'analise' ->> 'modelo', 'openai/gpt-6.1-sol', 'com o modelo');
  perform teste.igual((d -> 'analise' ->> 'desatualizada')::boolean, false, 'do criativo atual');
  perform public.salvar_analise_do_criativo(v_norte, 'a1', '{"formato": "Carrossel"}', 'anthropic/claude-sonnet-5.5', 'anthropic');
  perform teste.igual(public.criativo_da_empresa(v_norte, 'a1', v_ate - 6, v_ate) -> 'analise' -> 'analise' ->> 'formato', 'Carrossel', 'refazer substitui');

  perform teste.espera_erro(format($q$ select public.salvar_analise_do_criativo(%L, 'nao-existe', '{}', 'x', null) $q$, v_norte), 'nao_encontrado');
  perform teste.espera_erro(format($q$ select public.salvar_analise_do_criativo(%L, 'a1', '[]', 'x', null) $q$, v_norte), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_analise_do_criativo(%L, 'a1', '{}', 'x', 'outra') $q$, v_norte), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_analise_do_criativo(%L, 'a1', %L, 'x', null) $q$, v_norte,
    jsonb_build_object('texto', repeat('a', 20001))), 'dados_invalidos');

  perform teste.igual(public.leitura_dos_criativos(v_norte, 'c1'), null::jsonb, 'sem leitura dos criativos ainda');
  perform public.salvar_leitura_dos_criativos(v_norte, 'c1', v_ate - 6, v_ate, '{"parar": []}', 'openai/gpt-6.1-sol', 'espaco');
  perform teste.igual(public.leitura_dos_criativos(v_norte, 'c1') -> 'leitura', '{"parar": []}'::jsonb, 'a leitura guardada');
  perform teste.igual((public.leitura_dos_criativos(v_norte, 'c1') ->> 'de')::date, v_ate - 6, 'com o período lido');
  perform teste.espera_erro(format($q$ select public.salvar_leitura_dos_criativos(%L, 'nao-existe', %L, %L, '{}', 'x', null) $q$, v_norte, v_ate, v_ate), 'nao_encontrado');
  perform teste.espera_erro(format($q$ select public.salvar_leitura_dos_criativos(%L, 'c1', %L, %L, '{}', 'x', null) $q$, v_norte, v_ate, v_ate - 1), 'dados_invalidos');

  perform teste.espera_erro('select * from public.analises_de_criativos', 'permission denied');
  perform teste.espera_erro('select * from public.midia_publico_dias', 'permission denied');
  perform teste.espera_erro(format($q$ select public.fonte_gravar_publico(%L, 'act_1', '[]') $q$, v_cx), 'permission denied');
  perform teste.espera_erro(format($q$ select public.fonte_gravar_publicos_dos_conjuntos(%L, 'act_1', '[]') $q$, v_cx), 'permission denied');
end $$;
reset role;

do $$
begin
  perform teste.igual((select count(*) from public.analises_de_criativos where anuncio_id = 'a1')::int, 1, 'uma análise por anúncio');
  perform teste.igual((select count(*) from public.eventos where tipo = 'criativo.analisado' and empresa_id = teste.valor('norte')::uuid)::int, 2,
    'cada análise grava o evento');
  perform teste.igual((select count(*) from public.eventos where tipo = 'criativos.lidos' and empresa_id = teste.valor('norte')::uuid)::int, 1,
    'a leitura também');
end $$;

-- O criativo do anúncio trocou depois da análise: a tela avisa.
update public.midia_entidades set criativo_meta_id = 'cr-novo' where conexao_id = teste.valor('conexao_norte')::uuid and nivel = 'anuncio' and id_externo = 'a1';
set role authenticated;
select teste.como('helena');
do $$
begin
  perform teste.igual((public.criativo_da_empresa(teste.valor('norte')::uuid, 'a1', teste.hoje() - 7, teste.hoje() - 1) -> 'analise' ->> 'desatualizada')::boolean,
    true, 'criativo trocado: análise desatualizada');
end $$;
select teste.como('carla.dias');
do $$
begin
  perform teste.espera_erro(format($q$ select public.criativos_da_empresa(%L, current_date - 7, current_date) $q$, teste.valor('norte')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.criativo_da_empresa(%L, 'a1', current_date - 7, current_date) $q$, teste.valor('norte')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.publico_dos_criativos(%L, current_date - 7, current_date, 'c1') $q$, teste.valor('norte')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.salvar_analise_do_criativo(%L, 'a1', '{}', 'x', null) $q$, teste.valor('norte')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.leitura_dos_criativos(%L, 'c1') $q$, teste.valor('norte')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.publicos_da_empresa(%L, current_date - 7, current_date) $q$, teste.valor('norte')), 'sem_permissao');
end $$;
reset role;

set role anon;
do $$
begin
  perform teste.espera_erro(format($q$ select public.criativos_da_empresa(%L, current_date - 7, current_date) $q$, teste.valor('norte')), 'permission denied');
end $$;
reset role;

update public.midia_entidades set criativo_meta_id = null where conexao_id = teste.valor('conexao_norte')::uuid and nivel = 'anuncio' and id_externo = 'a1';
update public.midia_dias set acoes = acoes - 'reach' - 'video_p25' where conexao_id = teste.valor('conexao_norte')::uuid and anuncio_id = 'a1';
delete from public.midia_publico_dias;
update public.midia_entidades set publico = null where conexao_id = teste.valor('conexao_norte')::uuid;
delete from public.analises_de_criativos;
delete from public.leituras_de_criativos;
delete from public.eventos where tipo in ('criativo.analisado', 'criativos.lidos');

\echo 'criativos: todos os testes passaram'
