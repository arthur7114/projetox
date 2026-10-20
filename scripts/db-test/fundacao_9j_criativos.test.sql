-- Testes dos criativos (supabase/migrations/*_criativos_vigencia_e_analise.sql · PD-152 a PD-156). Usa o estado da
-- Fundação: a conexão da Norte com o anúncio a1 (campanha c1, conjunto s1) nos últimos dias (fundacao_7_agentes) e
-- Helena, da Norte; a Carla Dias é Membro só da Aurora. O nome do arquivo o põe depois dos testes da Fundação.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

set role authenticated;
select teste.como('helena');
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
  v_cx uuid := teste.valor('conexao_norte')::uuid;
  v_ate date := teste.hoje() - 1;
  v_inicio date;
  v_ultimo date;
  v_n7 int;
  v jsonb;
  d jsonb;
begin
  select min(dia) filter (where investimento > 0), max(dia) filter (where investimento > 0) into v_inicio, v_ultimo
    from public.midia_dias where conexao_id = v_cx and anuncio_id = 'a1';
  select count(*) into v_n7 from public.midia_dias where conexao_id = v_cx and anuncio_id = 'a1' and dia between v_ate - 6 and v_ate;
  perform teste.igual(v_inicio is not null, true, 'o estado da Fundação tem dias do a1');

  v := public.criativos_vigencia(v_norte, array['a1', 'nao-existe'], v_ate);
  perform teste.igual((v -> 'a1' ->> 'inicio')::date, v_inicio, 'vigência: o primeiro dia com investimento');
  perform teste.igual((v -> 'a1' ->> 'ultimo')::date, v_ultimo, 'e o último');
  perform teste.igual(v -> 'a1' ->> 'campanha', 'c1', 'com a campanha');
  perform teste.igual(v -> 'a1' ->> 'conjunto', 's1', 'e o conjunto');
  perform teste.igual(jsonb_array_length(v -> 'a1' -> 'dias'), v_n7, 'os dias com dado da última semana');
  perform teste.igual(v ? 'nao-existe', false, 'anúncio sem dia não vem');

  d := public.criativo_da_empresa(v_norte, 'a1', v_ate - 6, v_ate);
  perform teste.igual(d ->> 'nome', 'Vídeo 1', 'detalhe: o nome');
  perform teste.igual(d -> 'criativo' ->> 'titulo', 'Coleção nova', 'o texto do criativo');
  perform teste.igual(d ->> 'campanha', 'c1', 'a campanha');
  perform teste.igual(jsonb_array_length(d -> 'dias'), v_n7, 'os dias do período');
  perform teste.igual((d ->> 'inicio')::date, v_inicio, 'no ar desde');
  perform teste.igual(d -> 'analise', 'null'::jsonb, 'sem análise ainda');
  perform teste.igual(public.criativo_da_empresa(v_norte, 'nao-existe', v_ate - 6, v_ate), null::jsonb, 'anúncio fora da conta: nulo');
  perform teste.espera_erro(format($q$ select public.criativo_da_empresa(%L, 'a1', %L, %L) $q$, v_norte, v_ate, v_ate - 1), 'dados_invalidos');

  perform public.salvar_analise_do_criativo(v_norte, 'a1', '{"formato": "Talking head", "angulos": ["Frete grátis"]}', 'openai/gpt-6.1-sol', 'espaco');
  d := public.criativo_da_empresa(v_norte, 'a1', v_ate - 6, v_ate);
  perform teste.igual(d -> 'analise' -> 'analise' ->> 'formato', 'Talking head', 'a análise guardada volta no detalhe');
  perform teste.igual(d -> 'analise' ->> 'modelo', 'openai/gpt-6.1-sol', 'com o modelo');
  perform teste.igual((d -> 'analise' ->> 'desatualizada')::boolean, false, 'do criativo atual');
  perform public.salvar_analise_do_criativo(v_norte, 'a1', '{"formato": "Carrossel"}', 'anthropic/claude-sonnet-5.5', 'anthropic');
  perform teste.igual(public.criativo_da_empresa(v_norte, 'a1', v_ate - 6, v_ate) -> 'analise' -> 'analise' ->> 'formato', 'Carrossel', 'com a nova');

  perform teste.espera_erro(format($q$ select public.salvar_analise_do_criativo(%L, 'nao-existe', '{}', 'x', null) $q$, v_norte), 'nao_encontrado');
  perform teste.espera_erro(format($q$ select public.salvar_analise_do_criativo(%L, 'a1', '[]', 'x', null) $q$, v_norte), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_analise_do_criativo(%L, 'a1', '{}', 'x', 'outra') $q$, v_norte), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_analise_do_criativo(%L, 'a1', %L, 'x', null) $q$, v_norte,
    jsonb_build_object('texto', repeat('a', 20001))), 'dados_invalidos');
  perform teste.espera_erro('select * from public.analises_de_criativos', 'permission denied');
end $$;
reset role;

do $$
begin
  perform teste.igual((select count(*) from public.analises_de_criativos where anuncio_id = 'a1')::int, 1, 'refazer substitui');
  perform teste.igual((select count(*) from public.eventos where tipo = 'criativo.analisado' and empresa_id = teste.valor('norte')::uuid)::int, 2,
    'cada análise grava o evento');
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
  perform teste.espera_erro(format($q$ select public.criativos_vigencia(%L, array['a1'], current_date) $q$, teste.valor('norte')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.criativo_da_empresa(%L, 'a1', current_date - 7, current_date) $q$, teste.valor('norte')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.salvar_analise_do_criativo(%L, 'a1', '{}', 'x', null) $q$, teste.valor('norte')), 'sem_permissao');
end $$;
reset role;

set role anon;
do $$
begin
  perform teste.espera_erro(format($q$ select public.criativos_vigencia(%L, array['a1'], current_date) $q$, teste.valor('norte')), 'permission denied');
end $$;
reset role;

update public.midia_entidades set criativo_meta_id = null where conexao_id = teste.valor('conexao_norte')::uuid and nivel = 'anuncio' and id_externo = 'a1';
delete from public.analises_de_criativos;
delete from public.eventos where tipo = 'criativo.analisado';

\echo 'criativos: todos os testes passaram'
