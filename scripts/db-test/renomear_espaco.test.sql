-- Testes de renomear o espaço de trabalho (supabase/migrations/20261021220000_renomear_espaco.sql · PD-207). Continua o
-- estado dos testes da fundação: o espaço da Norte e da Aurora, criado pelo Arthur (quem gerencia); Helena é
-- Administradora da Norte sem gerenciar o espaço; Carla Dias é Membro da Aurora; "fora" não está no espaço.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

set role anon;
do $$
begin
  perform teste.espera_erro(format($q$ select public.renomear_espaco(%L, 'Anônimo') $q$, teste.valor('espaco')), 'permission denied');
end $$;
reset role;

set role authenticated;

-- Quem não gerencia o espaço não renomeia, nem sendo Administrador de uma empresa dele.
select teste.como('helena');
do $$
begin
  perform teste.espera_erro(format($q$ select public.renomear_espaco(%L, 'Da Helena') $q$, teste.valor('espaco')), 'sem_permissao');
end $$;
select teste.como('carla.dias');
do $$
begin
  perform teste.espera_erro(format($q$ select public.renomear_espaco(%L, 'Da Carla') $q$, teste.valor('espaco')), 'sem_permissao');
end $$;
select teste.como('fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.renomear_espaco(%L, 'De fora') $q$, teste.valor('espaco')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.renomear_espaco(%L, 'Inexistente') $q$, gen_random_uuid()), 'sem_permissao');
end $$;

-- Quem gerencia renomeia: sem espaço nas pontas, com evento, e a conta já mostra o nome novo.
select teste.como('arthur');
do $$
declare
  r jsonb;
  v_espaco uuid := teste.valor('espaco')::uuid;
  v_eventos integer := (select count(*) from public.eventos where espaco_id = teste.valor('espaco')::uuid and tipo = 'espaco.renomeado');
begin
  perform teste.espera_erro(format($q$ select public.renomear_espaco(%L, '   ') $q$, v_espaco), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.renomear_espaco(%L, null) $q$, v_espaco), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.renomear_espaco(%L, %L) $q$, v_espaco, repeat('a', 81)), 'dados_invalidos');

  r := public.renomear_espaco(v_espaco, '  Grupo Norte  ');
  perform teste.igual(r ->> 'id', v_espaco::text, 'devolve o espaço');
  perform teste.igual(r ->> 'nome', 'Grupo Norte', 'nome sem espaço nas pontas');
  perform teste.igual((select nome from public.espacos where id = v_espaco), 'Grupo Norte', 'o nome novo fica no banco');
  perform teste.igual(
    (select e ->> 'nome' from jsonb_array_elements(public.eu() -> 'espacos') e where e ->> 'id' = v_espaco::text),
    'Grupo Norte', 'a conta (/api/eu) já mostra o nome novo');
  perform teste.igual(
    (select count(*)::integer from public.eventos where espaco_id = v_espaco and tipo = 'espaco.renomeado'), v_eventos + 1, 'grava o evento');
  perform teste.igual(
    (select dados ->> 'nomeAnterior' from public.eventos where espaco_id = v_espaco and tipo = 'espaco.renomeado' order by id desc limit 1),
    'Norte', 'o evento guarda o nome anterior');
  perform teste.igual(
    (select pessoa_id from public.eventos where espaco_id = v_espaco and tipo = 'espaco.renomeado' order by id desc limit 1),
    teste.id('arthur'), 'o evento guarda quem renomeou');

  -- O mesmo nome não grava evento de novo; 80 caracteres passam.
  perform public.renomear_espaco(v_espaco, 'Grupo Norte');
  perform teste.igual(
    (select count(*)::integer from public.eventos where espaco_id = v_espaco and tipo = 'espaco.renomeado'), v_eventos + 1, 'o mesmo nome não grava evento');
  perform teste.igual(public.renomear_espaco(v_espaco, repeat('b', 80)) ->> 'nome', repeat('b', 80), '80 caracteres passam');

  -- Volta ao nome de antes: os outros testes leem o espaço como "Norte".
  perform public.renomear_espaco(v_espaco, 'Norte');
end $$;

-- Helena lê o nome novo, sem poder trocar.
select teste.como('helena');
do $$
begin
  perform teste.igual((select nome from public.espacos where id = teste.valor('espaco')::uuid), 'Norte', 'quem não gerencia lê o nome');
end $$;
reset role;

\echo 'renomear o espaço: todos os testes passaram'
