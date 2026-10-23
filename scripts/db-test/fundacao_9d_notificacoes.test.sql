-- Testes das notificações e do contexto da empresa (supabase/migrations/*_notificacoes_e_contexto.sql · PD-093).
-- Não depende do estado das outras suítes: cria o próprio espaço (Sino), com a Dona (gerencia o espaço), a Admin
-- (Administradora da Sino A, convidada), o Membro (convidado) e alguém de fora; as asserções olham só as notificações
-- dessas pessoas e das chaves desta suíte.

\set ON_ERROR_STOP 1
set client_min_messages = warning;
reset role;

insert into auth.users (email, raw_user_meta_data, email_confirmed_at) values
  ('n9d.dona@sino.test', '{"nome": "Dona do Sino", "termos_versao": "2026-09"}', now()),
  ('n9d.admin@sino.test', '{"nome": "Admin do Sino", "termos_versao": "2026-09"}', now()),
  ('n9d.membro@sino.test', '{"nome": "Membro do Sino", "termos_versao": "2026-09"}', now()),
  ('n9d.fora@sino.test', '{"nome": "Fora do Sino", "termos_versao": "2026-09"}', now());

-- Quantas notificações a pessoa tem, por tipo (todas, lidas ou não; o filtro de preferência não entra).
create function teste.n9d_avisos(p_quem text, p_tipo text) returns integer
language sql stable security definer set search_path = ''
as $$ select count(*)::integer from public.notificacoes where pessoa_id = teste.id(p_quem) and tipo = p_tipo $$;
grant execute on function teste.n9d_avisos(text, text) to authenticated, service_role;

-- ─── Espaço, empresas e convites ─────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('n9d.dona');
do $$
declare v_a uuid; v_espaco uuid;
begin
  v_a := public.criar_espaco('Sino A', null, 'venda');
  select espaco_id into v_espaco from public.empresas where id = v_a;
  perform teste.guarda('n9d:a', v_a::text);
  perform teste.guarda('n9d:espaco', v_espaco::text);
  perform teste.guarda('n9d:b', public.criar_empresa(v_espaco, 'Sino B', null, 'lead')::text);
  perform teste.guarda('n9d:convite_admin', public.convidar(v_a, 'n9d.admin@sino.test', 'administrador'));
  perform teste.guarda('n9d:convite_membro', public.convidar(v_a, 'n9d.membro@sino.test', 'membro'));
end $$;

select teste.como('n9d.admin');
select public.aceitar_convite(teste.valor('n9d:convite_admin'));
reset role;
do $$
begin
  perform teste.igual(teste.n9d_avisos('n9d.dona', 'convite'), 1, 'quem convidou fica sabendo do convite aceito');
  perform teste.igual((select titulo from public.notificacoes where pessoa_id = teste.id('n9d.dona') and tipo = 'convite'),
    'Admin do Sino aceitou o convite', 'com o nome de quem entrou');
  perform teste.igual((select texto from public.notificacoes where pessoa_id = teste.id('n9d.dona') and tipo = 'convite'),
    'Agora é Administrador da Sino A.', 'e o perfil na empresa');
  perform teste.igual(teste.n9d_avisos('n9d.admin', 'convite'), 0, 'quem acabou de entrar não é avisado do próprio aceite');
end $$;

set role authenticated;
select teste.como('n9d.membro');
select public.aceitar_convite(teste.valor('n9d:convite_membro'));
select public.aceitar_convite(teste.valor('n9d:convite_membro'));
reset role;
do $$
begin
  perform teste.igual(teste.n9d_avisos('n9d.dona', 'convite'), 2, 'quem convidou e é Administrador recebe um aviso por convite');
  perform teste.igual(teste.n9d_avisos('n9d.admin', 'convite'), 1, 'os Administradores da empresa também ficam sabendo');
  perform teste.igual(teste.n9d_avisos('n9d.membro', 'convite'), 0, 'o Membro que entrou não');
end $$;

-- ─── Achados de Precisa de ação ──────────────────────────────────────────────────────────────────────────────

do $$
declare v_a uuid := teste.valor('n9d:a')::uuid;
begin
  perform interno.registrar_achado(v_a, 'D1', 'campanha', 'n9d-c1', 'Campanha Sino', 'cpl', 'action', 'high',
    'CPA 40% acima da meta', '{}'::jsonb, current_date);
  perform teste.guarda('n9d:achado', (select id::text from public.achados where empresa_id = v_a and entidade_id = 'n9d-c1'));
  perform teste.igual(teste.n9d_avisos('n9d.membro', 'achado'), 1, 'achado novo de Precisa de ação avisa quem é da empresa');
  perform teste.igual(teste.n9d_avisos('n9d.dona', 'achado'), 1, 'todos, Administrador ou Membro');
  perform teste.igual((select link from public.notificacoes where pessoa_id = teste.id('n9d.membro') and tipo = 'achado'),
    '/intelligence/' || teste.valor('n9d:achado'), 'o aviso leva ao achado');

  -- O mesmo achado detectado de novo não repete o aviso.
  perform interno.registrar_achado(v_a, 'D1', 'campanha', 'n9d-c1', 'Campanha Sino', 'cpl', 'action', 'high',
    'CPA 42% acima da meta', '{}'::jsonb, current_date);
  perform teste.igual(teste.n9d_avisos('n9d.membro', 'achado'), 1, 'a nova detecção do mesmo achado não repete');

  -- Para saber não avisa; quando passa a Precisa de ação, avisa uma vez.
  perform interno.registrar_achado(v_a, 'D2', 'campanha', 'n9d-c2', 'Campanha Dois', 'ctr', 'know', 'medium',
    'CTR caiu 20%', '{}'::jsonb, current_date);
  perform teste.igual(teste.n9d_avisos('n9d.membro', 'achado'), 1, 'achado de Para saber não avisa');
  perform interno.registrar_achado(v_a, 'D2', 'campanha', 'n9d-c2', 'Campanha Dois', 'ctr', 'action', 'high',
    'CTR caiu 45%', '{}'::jsonb, current_date);
  perform teste.igual(teste.n9d_avisos('n9d.membro', 'achado'), 2, 'achado que passa a Precisa de ação avisa');

  -- A falha da fonte (Q2) chega pelo aviso de conexão, não pelo de achado.
  perform interno.registrar_achado(v_a, 'Q2', 'fonte', 'meta_ads', 'Meta Ads', 'sincronizacao', 'action', 'high',
    'Sincronização da Meta Ads falhando', '{}'::jsonb, current_date);
  perform teste.igual(teste.n9d_avisos('n9d.membro', 'achado'), 2, 'Q2 não vira aviso de achado');
end $$;

-- ─── Conexão com falha ───────────────────────────────────────────────────────────────────────────────────────

do $$
declare v_conexao uuid;
begin
  insert into public.conexoes (empresa_id, fonte, estado, conta_id, conta_nome, fuso, sincronizada_ate, ultima_sincronizacao_em)
    values (teste.valor('n9d:a')::uuid, 'meta_ads', 'ativa', 'act_n9d', 'Conta Sino', 'America/Sao_Paulo', current_date - 1, now())
    returning id into v_conexao;
  perform teste.guarda('n9d:conexao', v_conexao::text);
end $$;

set role service_role;
select teste.como_job();
select public.fonte_falhou(teste.valor('n9d:conexao')::uuid, 'diaria', false, 'Erro da Meta', now() + interval '1 hour');
select public.fonte_falhou(teste.valor('n9d:conexao')::uuid, 'diaria', false, 'Erro da Meta de novo', now() + interval '1 hour');
reset role;
do $$
begin
  perform teste.igual(teste.n9d_avisos('n9d.dona', 'conexao'), 1, 'a conexão que passa a erro avisa os Administradores');
  perform teste.igual(teste.n9d_avisos('n9d.admin', 'conexao'), 1, 'todos os Administradores');
  perform teste.igual(teste.n9d_avisos('n9d.membro', 'conexao'), 0, 'o Membro não (não pode reconectar)');
  perform teste.igual((select titulo from public.notificacoes where pessoa_id = teste.id('n9d.admin') and tipo = 'conexao'),
    'Meta Ads com falha na sincronização', 'com o nome da fonte');
  perform teste.igual(teste.n9d_avisos('n9d.membro', 'achado'), 2, 'o achado Q2 que a falha abriu não avisa de novo');
end $$;

set role service_role;
select teste.como_job();
select public.fonte_falhou(teste.valor('n9d:conexao')::uuid, 'diaria', true, 'Token expirado', null);
reset role;
do $$
begin
  perform teste.igual(teste.n9d_avisos('n9d.admin', 'conexao'), 2, 'autorização expirada é outro aviso');
  perform teste.igual((select link from public.notificacoes where pessoa_id = teste.id('n9d.admin') and tipo = 'conexao'
                       and titulo = 'Meta Ads pede nova autorização'), '/integrations', 'que leva a Integrações');
end $$;

-- ─── Saldo baixo e esgotado ──────────────────────────────────────────────────────────────────────────────────

-- Gasta até sobrar 61 (relativo ao saldo que o espaço tiver), sem aviso; o próximo crédito deixa 60.
do $$
declare
  v_espaco uuid := teste.valor('n9d:espaco')::uuid;
  v_total integer := (select t.total from interno.saldo_do_espaco(v_espaco) t);
begin
  insert into public.creditos (espaco_id, tipo, quantidade, funcionalidade, titulo, empresa_id, pessoa_id)
    values (v_espaco, 'consumo', -(v_total - 61), 'perguntar', 'Teste do sino', teste.valor('n9d:a')::uuid, teste.id('n9d.dona'));
  perform teste.igual(teste.n9d_avisos('n9d.dona', 'creditos'), 0, 'acima de 60, sem aviso');
end $$;

set role authenticated;
select teste.como('n9d.admin');
select public.cobrar(teste.valor('n9d:a')::uuid, 'perguntar', 1, 'Pergunta');
reset role;
do $$
declare v_espaco uuid := teste.valor('n9d:espaco')::uuid;
begin
  perform teste.igual(teste.n9d_avisos('n9d.dona', 'creditos'), 1, 'saldo em 60 avisa quem gerencia o espaço');
  perform teste.igual(teste.n9d_avisos('n9d.admin', 'creditos'), 0, 'quem gastou e não gerencia o espaço não');
  perform teste.igual((select texto from public.notificacoes where pessoa_id = teste.id('n9d.dona') and tipo = 'creditos'),
    'Restam 60 créditos de IA no espaço Sino A.', 'com o saldo');
  perform teste.igual((select empresa_id from public.notificacoes where pessoa_id = teste.id('n9d.dona') and tipo = 'creditos'),
    null::uuid, 'o saldo é do espaço: aviso sem empresa');
  insert into public.creditos (espaco_id, tipo, quantidade, funcionalidade, titulo, empresa_id, pessoa_id)
    values (v_espaco, 'consumo', -59, 'perguntar', 'Teste do sino', teste.valor('n9d:a')::uuid, teste.id('n9d.dona'));
  perform teste.igual(teste.n9d_avisos('n9d.dona', 'creditos'), 1, 'o mesmo nível no mesmo mês não repete');
end $$;

set role authenticated;
select teste.como('n9d.admin');
select public.cobrar(teste.valor('n9d:a')::uuid, 'perguntar', 1, 'Pergunta');
reset role;
do $$
begin
  perform teste.igual(teste.n9d_avisos('n9d.dona', 'creditos'), 2, 'o saldo zerado avisa de novo');
  perform teste.igual((select count(*)::integer from public.notificacoes where pessoa_id = teste.id('n9d.dona')
                       and titulo = 'Créditos de IA esgotados'), 1, 'como esgotado');
end $$;

-- ─── Ler, contar e marcar como lidas ─────────────────────────────────────────────────────────────────────────

do $$
begin
  perform interno.notificar_pessoa(teste.id('n9d.dona'), teste.valor('n9d:b')::uuid, 'sistema', 'Só na Sino B', null, '/', 'n9d:b:1');
  perform teste.guarda('n9d:aviso_da_admin', (select min(id)::text from public.notificacoes where pessoa_id = teste.id('n9d.admin')));
end $$;

set role authenticated;
select teste.como('n9d.dona');
do $$
declare
  v_a uuid := teste.valor('n9d:a')::uuid;
  v_b uuid := teste.valor('n9d:b')::uuid;
  v_lista jsonb := public.notificacoes_da_pessoa(v_a, 50);
  v_n integer;
begin
  perform teste.igual(exists (select 1 from jsonb_array_elements(v_lista) x where x ->> 'titulo' = 'Só na Sino B'), false,
    'na empresa aberta, sem os avisos das outras');
  perform teste.igual(exists (select 1 from jsonb_array_elements(v_lista) x where x ->> 'tipo' = 'creditos'), true,
    'com os avisos sem empresa');
  perform teste.igual(exists (select 1 from jsonb_array_elements(public.notificacoes_da_pessoa(v_b, 50)) x where x ->> 'tipo' = 'creditos'), true,
    'que aparecem em qualquer empresa');
  perform teste.igual(exists (select 1 from jsonb_array_elements(public.notificacoes_da_pessoa(v_b, 50)) x where x ->> 'titulo' = 'Só na Sino B'), true,
    'e a outra empresa mostra os dela');
  perform teste.igual(jsonb_array_length(public.notificacoes_da_pessoa(null, 100)) > jsonb_array_length(v_lista), true,
    'sem empresa, todas as da pessoa');
  perform teste.igual(jsonb_array_length(public.notificacoes_da_pessoa(v_a, 2)), 2, 'o limite vale');
  perform teste.igual((v_lista -> 0 ->> 'lida')::boolean, false, 'nova chega como não lida');
  perform teste.igual((select bool_and((x ->> 'criadaEm')::timestamptz >= coalesce((y ->> 'criadaEm')::timestamptz, '-infinity'))
                       from jsonb_array_elements(v_lista) with ordinality a(x, i)
                       left join jsonb_array_elements(v_lista) with ordinality b(y, j) on j = i + 1), true, 'da mais nova para a mais antiga');

  v_n := public.contar_nao_lidas(v_a);
  perform teste.igual(v_n, jsonb_array_length(v_lista), 'conta as não lidas da empresa aberta');
  perform teste.igual(public.marcar_notificacoes_lidas(array[(v_lista -> 0 ->> 'id')::bigint], null), 1, 'marca uma');
  perform teste.igual(public.contar_nao_lidas(v_a), v_n - 1, 'e ela sai da contagem');
  perform teste.igual((public.notificacoes_da_pessoa(v_a, 50) -> 0 ->> 'lida')::boolean, true, 'e aparece como lida');
  perform teste.igual(public.marcar_notificacoes_lidas(array[teste.valor('n9d:aviso_da_admin')::bigint], null), 0,
    'não marca a de outra pessoa');
  perform teste.igual(public.marcar_notificacoes_lidas(null, v_a), v_n - 1, 'marca todas as da empresa aberta');
  perform teste.igual(public.contar_nao_lidas(v_a), 0, 'nenhuma não lida na Sino A');
  perform teste.igual(public.contar_nao_lidas(v_b), 1, 'a da Sino B continua não lida');
  perform teste.espera_erro('select public.marcar_notificacoes_lidas(array(select generate_series(1, 201)::bigint))', 'dados_invalidos');
end $$;

-- ─── Preferências ────────────────────────────────────────────────────────────────────────────────────────────

select teste.como('n9d.membro');
do $$
declare
  v_a uuid := teste.valor('n9d:a')::uuid;
  v_prefs jsonb := public.preferencias_de_notificacao();
  v_antes integer := public.contar_nao_lidas(v_a);
begin
  perform teste.igual(jsonb_array_length(v_prefs), 7, 'uma preferência por tipo que se pode desligar (com o geo da PD-223)');
  perform teste.igual((select bool_and((x ->> 'noApp')::boolean) and not bool_or((x ->> 'porEmail')::boolean) from jsonb_array_elements(v_prefs) x), true,
    'padrão: ligado no aplicativo, desligado por e-mail');
  perform teste.igual(v_antes >= 2, true, 'o Membro tem os avisos de achado');

  perform public.salvar_preferencia('achado', false, null);
  perform teste.igual(exists (select 1 from jsonb_array_elements(public.notificacoes_da_pessoa(v_a, 50)) x where x ->> 'tipo' = 'achado'), false,
    'tipo desligado no aplicativo não aparece no sino');
  perform teste.igual(public.contar_nao_lidas(v_a), v_antes - 2, 'nem na contagem');
  perform public.salvar_preferencia('achado', null, true);
  perform teste.igual((select x from jsonb_array_elements(public.preferencias_de_notificacao()) x where x ->> 'tipo' = 'achado'),
    '{"tipo": "achado", "noApp": false, "porEmail": true}'::jsonb, 'nulo mantém o outro canal');
  perform public.salvar_preferencia('achado', true, false);
  perform teste.igual(public.contar_nao_lidas(v_a), v_antes, 'religado, volta ao sino');
  perform teste.espera_erro($q$ select public.salvar_preferencia('sistema', false, false) $q$, 'dados_invalidos');
  perform teste.espera_erro($q$ select public.salvar_preferencia(null, false, false) $q$, 'dados_invalidos');
  perform teste.espera_erro('select * from public.preferencias_de_notificacao', 'permission denied');
end $$;
select teste.como('n9d.admin');
do $$
begin
  perform teste.igual((select x ->> 'noApp' from jsonb_array_elements(public.preferencias_de_notificacao()) x where x ->> 'tipo' = 'achado'), 'true',
    'a preferência é de cada pessoa');
end $$;

-- ─── Quem não é da empresa ───────────────────────────────────────────────────────────────────────────────────

select teste.como('n9d.fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.notificacoes_da_pessoa(%L) $q$, teste.valor('n9d:a')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.contar_nao_lidas(%L) $q$, teste.valor('n9d:a')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.marcar_notificacoes_lidas(null, %L) $q$, teste.valor('n9d:a')), 'sem_permissao');
  perform teste.igual(public.notificacoes_da_pessoa(null, 30), '[]'::jsonb, 'quem não recebeu nada não vê nada');
  perform teste.igual(public.contar_nao_lidas(null), 0, 'e não tem não lidas');
end $$;
reset role;

set role anon;
do $$
begin
  perform teste.espera_erro('select public.notificacoes_da_pessoa(null, 30)', 'permission denied');
  perform teste.espera_erro($q$ select public.salvar_preferencia('achado', false, false) $q$, 'permission denied');
end $$;
reset role;

-- ─── Contexto e dados da empresa ─────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('n9d.membro');
do $$
begin
  perform teste.espera_erro(format($q$ select public.salvar_empresa(%L, '{"nome": "Outro"}') $q$, teste.valor('n9d:a')), 'sem_permissao');
  perform teste.igual((public.contexto_da_empresa(teste.valor('n9d:a')::uuid) ->> 'administrador')::boolean, false, 'o Membro lê o contexto, sem editar');
end $$;

select teste.como('n9d.admin');
do $$
declare
  v_a uuid := teste.valor('n9d:a')::uuid;
  v jsonb;
begin
  v := public.salvar_empresa(v_a, '{"nome": "  Sino Alfa ", "segmento": "Varejo", "site": "sino.test", "descricao": "Sinos de vento",
                                     "publico": "Quem decora a varanda", "vocabulario": "lead", "outra": "ignorada"}');
  perform teste.igual(v ->> 'nome', 'Sino Alfa', 'o Administrador renomeia a empresa');
  perform teste.igual(v ->> 'vocabulario', 'lead', 'e troca o vocabulário');
  perform teste.igual(v ->> 'publico', 'Quem decora a varanda', 'o contexto vai junto');
  perform teste.igual(v ->> 'segmento', 'Varejo', 'com o segmento');
  perform teste.igual((select count(*)::integer from public.eventos where empresa_id = v_a and tipo = 'empresa.editada'), 1, 'grava o evento');

  v := public.salvar_empresa(v_a, '{"descricao": ""}');
  perform teste.igual(v ->> 'nome', 'Sino Alfa', 'chave ausente mantém o valor');
  perform teste.igual(v -> 'descricao', 'null'::jsonb, 'campo vazio vira nulo');
  perform teste.igual((select count(*)::integer from public.eventos where empresa_id = v_a and tipo = 'empresa.editada'), 1,
    'sem mudar nome nem vocabulário, nenhum evento de empresa editada');

  perform teste.espera_erro(format($q$ select public.salvar_empresa(%L, '{"nome": "  "}') $q$, v_a), 'nome_obrigatorio');
  perform teste.espera_erro(format($q$ select public.salvar_empresa(%L, %L) $q$, v_a, jsonb_build_object('nome', repeat('x', 81))), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_empresa(%L, '{"vocabulario": "outro"}') $q$, v_a), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_empresa(%L, '{"vocabulario": null}') $q$, v_a), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_empresa(%L, '{"nome": 1}') $q$, v_a), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_empresa(%L, '{"site": 1}') $q$, v_a), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_empresa(%L, '[]') $q$, v_a), 'dados_invalidos');
  perform teste.igual((public.eu() -> 'espacos' -> 0 -> 'empresas' -> 0 ->> 'nome'), 'Sino Alfa', 'a conta já mostra o nome novo');
end $$;
select teste.como('n9d.fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.salvar_empresa(%L, '{"nome": "Minha"}') $q$, teste.valor('n9d:a')), 'sem_permissao');
end $$;
reset role;

-- ─── Quem sai da empresa deixa de ver os avisos dela ─────────────────────────────────────────────────────────

set role authenticated;
select teste.como('n9d.dona');
select public.remover_membro(teste.valor('n9d:a')::uuid, teste.id('n9d.membro'));
select teste.como('n9d.membro');
do $$
begin
  perform teste.igual(public.notificacoes_da_pessoa(null, 100), '[]'::jsonb, 'fora da empresa, os avisos dela somem do sino');
  perform teste.espera_erro(format($q$ select public.notificacoes_da_pessoa(%L) $q$, teste.valor('n9d:a')), 'sem_permissao');
end $$;
reset role;

\echo 'notificações e contexto: todos os testes passaram'
