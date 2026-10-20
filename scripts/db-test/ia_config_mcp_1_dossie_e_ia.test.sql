-- Testes da frente IA, Configurações e MCP (supabase/migrations/*_ia-config-mcp_dossie_e_ia_da_pessoa.sql · PD-129 a
-- PD-131). Continua o estado dos testes da fundação: o espaço da Norte e da Aurora, criado pelo Arthur (quem gerencia);
-- Helena é Administradora da Norte sem gerenciar o espaço; Carla Dias é Membro da Aurora.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- ─── Dossiê ───────────────────────────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('helena');
do $$
declare d jsonb;
begin
  d := public.dossie_da_empresa(teste.valor('norte')::uuid);
  perform teste.igual(d ->> 'marca', d ->> 'empresa', 'sem dossiê, a marca começa pelo nome da empresa');
  perform teste.igual(d ->> 'idioma', 'pt-BR', 'idioma padrão');
  perform teste.igual(d ->> 'local', 'Brasil', 'local padrão');
  perform teste.igual(d -> 'topicos', '[]'::jsonb, 'sem tópicos');
  perform teste.igual((d ->> 'administrador')::boolean, true, 'Administradora edita');
  perform teste.igual(d ? 'canais', false, 'Canais saiu do dossiê');

  d := public.salvar_dossie(teste.valor('norte')::uuid, jsonb_build_object(
    'marca', 'Norte', 'dominio', 'Norte.com.br', 'tipoDeNegocio', 'ecommerce', 'local', 'Fortaleza, CE',
    'sobre', 'Moda praia feita no Ceará.', 'produtos', 'Biquínis e saídas de praia', 'topicos', jsonb_build_array('moda praia', 'biquíni', 'moda praia', ' '),
    'vantagem', 'Tecido com proteção UV', 'clientesAlvo', 'Mulheres de 25 a 45 anos', 'origem', 'site'));
  perform teste.igual(d ->> 'dominio', 'norte.com.br', 'domínio em minúsculas');
  perform teste.igual(d ->> 'sobre', 'Moda praia feita no Ceará.', 'sobre vai para a descrição da empresa');
  perform teste.igual(d ->> 'clientesAlvo', 'Mulheres de 25 a 45 anos', 'clientes-alvo vão para o público');
  perform teste.igual(jsonb_array_length(d -> 'topicos'), 2, 'tópicos sem repetição nem vazio');
  perform teste.igual(d ->> 'origem', 'site', 'origem gravada');
  perform teste.igual((select descricao from public.empresas where id = teste.valor('norte')::uuid), 'Moda praia feita no Ceará.', 'o contexto que os agentes já liam também muda');

  -- Chave ausente mantém; nulo apaga.
  d := public.salvar_dossie(teste.valor('norte')::uuid, jsonb_build_object('vantagem', null, 'origem', 'manual'));
  perform teste.igual(d -> 'vantagem', 'null'::jsonb, 'nulo apaga');
  perform teste.igual(d ->> 'marca', 'Norte', 'ausente mantém');

  perform teste.espera_erro(format($q$ select public.salvar_dossie(%L, '{"tipoDeNegocio": "padaria"}') $q$, teste.valor('norte')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_dossie(%L, '{"dominio": "não é domínio"}') $q$, teste.valor('norte')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_dossie(%L, '{"topicos": [1, 2]}') $q$, teste.valor('norte')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_dossie(%L, '{"marca": 3}') $q$, teste.valor('norte')), 'dados_invalidos');
end $$;

select teste.como('carla.dias');
do $$
begin
  perform teste.igual((public.dossie_da_empresa(teste.valor('aurora')::uuid) ->> 'administrador')::boolean, false, 'Membro lê sem editar');
  perform teste.espera_erro(format($q$ select public.salvar_dossie(%L, '{"marca": "Outra"}') $q$, teste.valor('aurora')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.dossie_da_empresa(%L) $q$, teste.valor('norte')), 'sem_permissao');
end $$;
select teste.como('fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.dossie_da_empresa(%L) $q$, teste.valor('norte')), 'sem_permissao');
end $$;
reset role;

set role service_role;
select teste.como_job();
do $$
begin
  perform teste.igual(public.dossie_da_empresa(teste.valor('norte')::uuid) ->> 'tipoDeNegocio', 'ecommerce', 'o job lê o dossiê (GEO, Mercado)');
end $$;
reset role;

-- ─── Chaves diretas da IA ─────────────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('helena');
do $$
begin
  perform teste.espera_erro(format($q$ select public.guardar_chave_direta_da_ia(%L, 'anthropic', 'v2.aaaa.bbbb.cccccccccccc', 'abcd') $q$, teste.valor('espaco')), 'sem_permissao');
end $$;
select teste.como('arthur');
do $$
declare k jsonb;
begin
  perform public.guardar_chave_direta_da_ia(teste.valor('espaco')::uuid, 'anthropic', 'v2.aaaa.bbbb.cccccccccccc', 'wXyZ');
  perform teste.espera_erro(format($q$ select public.guardar_chave_direta_da_ia(%L, 'gemini', 'v2.aaaa.bbbb.cccccccccccc', null) $q$, teste.valor('espaco')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.guardar_chave_direta_da_ia(%L, 'openai', 'curta', null) $q$, teste.valor('espaco')), 'dados_invalidos');
  k := public.ia_chaves_da_empresa(teste.valor('norte')::uuid);
  perform teste.igual(k ->> 'anthropic', 'v2.aaaa.bbbb.cccccccccccc', 'a API lê o cifrado da Anthropic');
  perform teste.igual(k -> 'openai', 'null'::jsonb, 'sem chave da OpenAI');
  perform teste.igual((k ->> 'reservaUsd')::numeric, 0::numeric, 'reserva sem uso');
  perform teste.igual(public.ia_chaves_do_espaco(teste.valor('espaco')::uuid) ->> 'espaco', teste.valor('espaco'), 'pelo espaço também');
end $$;
select teste.como('carla.dias');
do $$
declare l jsonb;
begin
  l := public.chaves_diretas_do_espaco(teste.valor('espaco')::uuid);
  perform teste.igual(l -> 0 ->> 'provedor', 'anthropic', 'quem é do espaço vê que há chave');
  perform teste.igual(l -> 0 ->> 'final', 'wXyZ', 'e o final dela');
  perform teste.igual(l -> 0 ? 'cifrado', false, 'mas nunca a chave');
  perform teste.espera_erro(format($q$ select public.remover_chave_direta_da_ia(%L, 'anthropic') $q$, teste.valor('espaco')), 'sem_permissao');
end $$;
select teste.como('fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.chaves_diretas_do_espaco(%L) $q$, teste.valor('espaco')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.ia_chaves_da_empresa(%L) $q$, teste.valor('norte')), 'sem_permissao');
end $$;
reset role;

-- ─── Medição com a origem e a reserva da plataforma ───────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
begin
  perform teste.espera_erro(format($q$ select public.ia_medir_uso(%L, null, 'perguntar', 'openai/gpt-6.1-sol', 'plataforma', 1, 10, 0, 0, 10, 1.5) $q$, teste.valor('norte')),
    'permission denied');
end $$;
reset role;

set role service_role;
select teste.como_job();
do $$
begin
  perform public.ia_medir_uso(teste.valor('norte')::uuid, null, 'dossie', 'openai/gpt-6.1-sol', 'plataforma', 1, 1000, 0, 0, 200, 0.5);
  perform public.ia_medir_uso(teste.valor('aurora')::uuid, null, 'geo', 'openai/gpt-6.1-sol', 'plataforma', 1, 1000, 0, 0, 200, 0.25);
  perform public.ia_medir_uso(teste.valor('norte')::uuid, null, 'perguntar', 'anthropic/claude-sonnet-5.5', 'anthropic', 1, 1000, 0, 0, 200, 9);
  perform teste.igual((public.ia_chaves_da_empresa(teste.valor('norte')::uuid) ->> 'reservaUsd')::numeric, 0.75::numeric,
    'a reserva soma só o que a plataforma pagou, de todas as empresas do espaço');
  perform teste.espera_erro(format($q$ select public.ia_medir_uso(%L, null, 'Não Vale', 'x/y', 'plataforma', 1, 0, 0, 0, 0, 0) $q$, teste.valor('norte')), 'uso_da_ia_funcionalidade_check');
  perform teste.espera_erro(format($q$ select public.ia_medir_uso(%L, null, 'geo', 'x/y', 'cartao', 1, 0, 0, 0, 0, 0) $q$, teste.valor('norte')), 'uso_da_ia_origem_check');
end $$;
reset role;

\echo 'ia, configurações e mcp: todos os testes passaram'
