-- Testes da IA pelo OpenRouter, dos anexos e dos créditos novos (supabase/migrations/*_openrouter_e_anexos.sql ·
-- PD-088 · PD-089 · ADR-003). Continua o estado de fundacao_7_agentes.test.sql: o espaço da Norte e da Aurora, criado
-- pelo Arthur (quem gerencia); Helena é Administradora da Norte sem gerenciar o espaço; Carla Dias é Membro da Aurora.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- ─── Modelo e chave da IA do espaço ──────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
begin
  perform teste.igual(public.ia_do_espaco(teste.valor('espaco')::uuid) -> 'modelo', 'null'::jsonb, 'sem escolha, o modelo é o padrão');
  perform teste.igual((public.ia_do_espaco(teste.valor('espaco')::uuid) ->> 'gerencia')::boolean, true, 'quem criou o espaço gerencia a IA');
  perform public.escolher_modelo_da_ia(teste.valor('espaco')::uuid, 'anthropic/claude-opus-5.5');
  perform teste.igual(public.ia_do_espaco(teste.valor('espaco')::uuid) ->> 'modelo', 'anthropic/claude-opus-5.5', 'quem gerencia escolhe o modelo');
  perform teste.espera_erro(format($q$ select public.escolher_modelo_da_ia(%L, 'nao é um modelo') $q$, teste.valor('espaco')), 'dados_invalidos');
  -- Só o catálogo (revisão de 2026-10-16): um modelo do OpenRouter fora dele, caro, não passa pela função direto.
  perform teste.espera_erro(format($q$ select public.escolher_modelo_da_ia(%L, 'openai/o1-pro') $q$, teste.valor('espaco')), 'dados_invalidos');
  perform teste.igual(public.ia_do_espaco(teste.valor('espaco')::uuid) ->> 'modelo', 'anthropic/claude-opus-5.5', 'modelo fora do catálogo não muda a escolha');
  perform public.escolher_modelo_da_ia(teste.valor('espaco')::uuid, null);
  perform teste.igual(public.ia_do_espaco(teste.valor('espaco')::uuid) -> 'modelo', 'null'::jsonb, 'nulo volta ao padrão');
  perform public.escolher_modelo_da_ia(teste.valor('espaco')::uuid, 'openai/gpt-6.1-sol');
end $$;
select teste.como('helena');
do $$
begin
  perform teste.igual((public.ia_do_espaco(teste.valor('espaco')::uuid) ->> 'gerencia')::boolean, false, 'Administradora de empresa não gerencia o espaço');
  perform teste.espera_erro(format($q$ select public.escolher_modelo_da_ia(%L, 'openai/gpt-6.1-sol') $q$, teste.valor('espaco')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.remover_chave_da_ia(%L) $q$, teste.valor('espaco')), 'sem_permissao');
end $$;
select teste.como('fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.ia_do_espaco(%L) $q$, teste.valor('espaco')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.ia_config_da_empresa(%L) $q$, teste.valor('norte')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.ia_config_do_espaco(%L) $q$, teste.valor('espaco')), 'sem_permissao');
end $$;
-- A chave só se grava com a chave secreta.
select teste.como('arthur');
do $$
begin
  perform teste.espera_erro(format($q$ select public.ia_guardar_chave(%L, %L, 'v1.aaaa.bbbb.cccccccccccc', 'colada') $q$, teste.valor('espaco'), teste.id('arthur')),
    'permission denied');
  perform teste.igual(public.ia_config_da_empresa(teste.valor('norte')::uuid) ->> 'modelo', 'openai/gpt-6.1-sol', 'quem é da empresa lê a configuração da IA');
end $$;
reset role;

set role service_role;
select teste.como_job();
do $$
begin
  perform teste.espera_erro(format($q$ select public.ia_guardar_chave(%L, %L, 'v1.aaaa.bbbb.cccccccccccc', 'colada') $q$, teste.valor('espaco'), teste.id('helena')),
    'sem_permissao');
  perform teste.espera_erro(format($q$ select public.ia_guardar_chave(%L, %L, 'curta', 'colada') $q$, teste.valor('espaco'), teste.id('arthur')),
    'dados_invalidos');
  perform public.ia_guardar_chave(teste.valor('espaco')::uuid, teste.id('arthur'), 'v1.aaaa.bbbb.cccccccccccc', 'oauth');
  perform teste.igual(public.ia_config_da_empresa(teste.valor('norte')::uuid) ->> 'cifrado', 'v1.aaaa.bbbb.cccccccccccc', 'a API lê a chave cifrada');
  perform teste.igual(public.ia_config_da_empresa(teste.valor('aurora')::uuid) ->> 'modelo', 'openai/gpt-6.1-sol', 'o modelo vale para as empresas do espaço');
  perform teste.igual(public.ia_config_do_espaco(teste.valor('espaco')::uuid) ->> 'espaco', teste.valor('espaco'), 'pelo espaço também');
end $$;
reset role;

set role authenticated;
select teste.como('carla.dias');
do $$
begin
  perform teste.igual(public.ia_do_espaco(teste.valor('espaco')::uuid) -> 'chave' ->> 'origem', 'oauth', 'quem é do espaço vê que há chave');
  perform teste.igual(public.ia_do_espaco(teste.valor('espaco')::uuid) -> 'chave' ? 'cifrado', false, 'mas nunca a chave');
end $$;
select teste.como('helena');
do $$
begin
  perform teste.espera_erro(format($q$ select public.guardar_chave_da_ia(%L, 'v1.aaaa.bbbb.cccccccccccc', 'colada') $q$, teste.valor('espaco')), 'sem_permissao');
end $$;
select teste.como('arthur');
select public.guardar_chave_da_ia(teste.valor('espaco')::uuid, 'v1.dddd.eeee.ffffffffffff', 'colada');
do $$
begin
  perform teste.igual(public.ia_config_do_espaco(teste.valor('espaco')::uuid) ->> 'cifrado', 'v1.dddd.eeee.ffffffffffff', 'quem gerencia guarda a chave com a própria sessão');
end $$;
select public.remover_chave_da_ia(teste.valor('espaco')::uuid);
do $$
begin
  perform teste.igual(public.ia_do_espaco(teste.valor('espaco')::uuid) -> 'chave', 'null'::jsonb, 'desconectar apaga a chave');
end $$;
reset role;

-- ─── Créditos de dashboards e resumos ────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('helena');
do $$
declare v_antes integer := (public.contexto_da_pergunta(teste.valor('norte')::uuid) ->> 'saldo')::integer;
begin
  perform teste.igual(public.cobrar(teste.valor('norte')::uuid, 'dashboards', 5, 'Dashboard: CPL por campanha'), v_antes - 5, 'o dashboard por prompt custa 5');
  perform teste.igual((select x ->> 'funcionalidade' from jsonb_array_elements(public.creditos_do_espaco(teste.valor('espaco')::uuid) -> 'porFuncionalidade') x
                       where x ->> 'funcionalidade' = 'dashboards'), 'dashboards', 'o consumo aparece como Dashboards');
  perform teste.espera_erro(format($q$ select public.cobrar(%L, 'outra', 1, 'x') $q$, teste.valor('norte')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.cobrar(%L, 'resumos', 0, 'x') $q$, teste.valor('norte')), 'dados_invalidos');
end $$;
select teste.como('fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.cobrar(%L, 'dashboards', 5, 'x') $q$, teste.valor('norte')), 'sem_permissao');
end $$;
reset role;

set role authenticated;
select teste.como('carla.dias');
select teste.guarda('saldo', public.contexto_da_pergunta(teste.valor('aurora')::uuid) ->> 'saldo');
reset role;
set role service_role;
select teste.como_job();
do $$
begin
  perform teste.igual(public.ia_cobrar(teste.valor('aurora')::uuid, teste.id('carla.dias'), 'resumos', 1, 'Resumo: leads de ontem'), teste.valor('saldo')::integer - 1,
    'a agenda cobra o resumo de quem o criou');
  perform public.ia_registrar_uso(teste.valor('norte')::uuid, null, 'dashboards', 'openai/gpt-6.1-sol', 1, 1000, 0, 0, 200, 0.004, 5);
  perform public.ia_registrar_uso(teste.valor('aurora')::uuid, null, 'resumos', 'openai/gpt-6.1-sol', 1, 1000, 0, 0, 200, 0.004, 1);
end $$;
reset role;

-- ─── Anexos ──────────────────────────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('helena');
do $$
declare v_id uuid;
begin
  v_id := public.guardar_anexo(teste.valor('norte')::uuid, 'image/png', 'print.png', encode('png de teste'::bytea, 'base64'));
  perform teste.guarda('anexo', v_id::text);
  perform teste.igual(convert_from(decode(public.anexo(v_id) ->> 'base64', 'base64'), 'UTF8'), 'png de teste', 'quem enviou lê o anexo');
  perform teste.igual(public.anexo(v_id) ->> 'tipo', 'image/png', 'com o tipo');
  perform teste.espera_erro(format($q$ select public.guardar_anexo(%L, 'application/pdf', 'x.pdf', 'AAAA') $q$, teste.valor('norte')), 'dados_invalidos');
end $$;
select teste.como('arthur');
do $$
begin
  perform teste.igual(public.anexo(teste.valor('anexo')::uuid), null::jsonb, 'outra pessoa da empresa não lê o anexo de uma conversa');
end $$;
select teste.como('carla.dias');
do $$
begin
  perform teste.espera_erro(format($q$ select public.guardar_anexo(%L, 'image/png', 'x.png', 'AAAA') $q$, teste.valor('norte')), 'sem_permissao');
end $$;
reset role;

set role service_role;
select teste.como_job();
do $$
begin
  perform teste.igual(public.ia_anexo(teste.valor('anexo')::uuid) ->> 'tipo', 'image/png', 'o job lê o anexo com a chave secreta');
end $$;
reset role;

-- Teto de abuso (ADR-003 › Anexos): até 100 imagens por pessoa em 24 horas, em qualquer empresa.
insert into public.anexos (empresa_id, pessoa_id, nome, tipo, dados)
select teste.valor('norte')::uuid, teste.id('helena'), 'teto.png', 'image/png', '\x00'::bytea
from generate_series(1, 100 - (select count(*) from public.anexos where pessoa_id = teste.id('helena') and criado_em > now() - interval '24 hours'));
set role authenticated;
select teste.como('helena');
do $$
begin
  perform teste.espera_erro(format($q$ select public.guardar_anexo(%L, 'image/png', 'x.png', 'AAAA') $q$, teste.valor('norte')), 'limite_de_anexos');
end $$;
reset role;
update public.anexos set criado_em = now() - interval '25 hours' where id = (select id from public.anexos where nome = 'teto.png' limit 1);
set role authenticated;
select teste.como('helena');
do $$
begin
  perform teste.igual(public.guardar_anexo(teste.valor('norte')::uuid, 'image/png', 'teto.png', 'AAAA') is not null, true,
    'o que passou de 24 horas não conta');
  perform teste.espera_erro(format($q$ select public.guardar_anexo(%L, 'image/png', 'x.png', 'AAAA') $q$, teste.valor('norte')), 'limite_de_anexos');
end $$;
reset role;
delete from public.anexos where nome = 'teto.png';

-- E até 500 MB guardados por empresa (125 imagens de 4 MB, de ninguém, para não contar no teto da Carla).
insert into public.anexos (empresa_id, pessoa_id, nome, tipo, dados)
select teste.valor('aurora')::uuid, null, 'teto.png', 'image/png', b.dados
from (select decode(repeat('00', 4194304), 'hex') as dados) b, generate_series(1, 125);
set role authenticated;
select teste.como('carla.dias');
do $$
begin
  perform teste.espera_erro(format($q$ select public.guardar_anexo(%L, 'image/png', 'x.png', 'AAAA') $q$, teste.valor('aurora')), 'limite_de_anexos');
end $$;
reset role;
delete from public.anexos where id = (select id from public.anexos where nome = 'teto.png' limit 1);
set role authenticated;
select teste.como('carla.dias');
do $$
begin
  perform teste.igual(public.guardar_anexo(teste.valor('aurora')::uuid, 'image/png', 'teto.png', 'AAAA') is not null, true,
    'abaixo de 500 MB a empresa volta a receber');
end $$;
reset role;
delete from public.anexos where nome = 'teto.png';

-- ─── Notificações: emitir ────────────────────────────────────────────────────────────────────────────────────

do $$
begin
  perform interno.notificar_empresa(teste.valor('norte')::uuid, 'sistema', 'Teste para a Norte', null, '/', 'teste:1');
  perform interno.notificar_empresa(teste.valor('norte')::uuid, 'sistema', 'Teste para a Norte', null, '/', 'teste:1');
  perform teste.igual((select count(*) from public.notificacoes where chave = 'teste:1')::integer,
    (select count(*) from public.membros where empresa_id = teste.valor('norte')::uuid)::integer, 'um aviso por pessoa, sem repetir pela chave');
  perform interno.notificar_empresa(teste.valor('norte')::uuid, 'sistema', 'Só Administradores', null, '/', 'teste:2', true);
  perform teste.igual((select count(*) from public.notificacoes where chave = 'teste:2')::integer,
    (select count(*) from public.membros where empresa_id = teste.valor('norte')::uuid and perfil = 'administrador')::integer, 'só Administradores');
  perform teste.espera_erro($q$ select interno.notificar_pessoa(gen_random_uuid(), null, 'sistema', 'x', null, '//fora.com') $q$, 'violates');
  delete from public.notificacoes where chave like 'teste:%';
end $$;
set role authenticated;
select teste.como('arthur');
do $$
begin
  perform teste.espera_erro($q$ select count(*) from public.notificacoes $q$, 'permission denied');
end $$;
reset role;

\echo 'openrouter e anexos: todos os testes passaram'
