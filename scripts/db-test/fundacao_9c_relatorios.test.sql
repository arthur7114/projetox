-- Testes dos Relatórios e Resumos da IA (supabase/migrations/*_relatorios.sql · PD-092 · PD-066 · contrato 08).
-- Usa só entidades próprias (um espaço, uma empresa e quatro pessoas novas), para não depender do que as outras suítes
-- fizeram antes: Dona cria o espaço (Administradora), Membro e Outro são Membros, Fora não é da empresa.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

insert into auth.users (email, raw_user_meta_data, email_confirmed_at) values
  ('rel9c.dona@relatorios.test', '{"nome": "Dona dos Relatórios", "termos_versao": "2026-09"}', now()),
  ('rel9c.membro@relatorios.test', '{"nome": "Membro dos Relatórios", "termos_versao": "2026-09"}', now()),
  ('rel9c.outro@relatorios.test', '{"nome": "Outro Membro", "termos_versao": "2026-09"}', now()),
  ('rel9c.fora@relatorios.test', '{"nome": "Fora dos Relatórios", "termos_versao": "2026-09"}', now());

set role authenticated;
select teste.como('rel9c.dona');
select teste.guarda('rel_empresa', public.criar_espaco('Clínica dos Relatórios', 'Odontologia', 'lead')::text);
reset role;

insert into public.membros (empresa_id, pessoa_id, perfil) values
  (teste.valor('rel_empresa')::uuid, teste.id('rel9c.membro'), 'membro'),
  (teste.valor('rel_empresa')::uuid, teste.id('rel9c.outro'), 'membro');
select teste.guarda('rel_espaco', (select espaco_id::text from public.empresas where id = teste.valor('rel_empresa')::uuid));

-- Uma conta da Meta Ads com 20 dias de dado: 100 por dia de investimento e 4 leads.
insert into public.conexoes (empresa_id, fonte, estado, conta_id, conta_nome, moeda, fuso, sincronizada_ate, ultima_sincronizacao_em,
                             proxima_sincronizacao_em)
values (teste.valor('rel_empresa')::uuid, 'meta_ads', 'ativa', 'act_9c', 'Conta 9c', 'BRL', 'America/Sao_Paulo',
        (now() at time zone 'America/Sao_Paulo')::date - 1, now(), now() + interval '1 hour');
select teste.guarda('rel_conexao', (select id::text from public.conexoes where empresa_id = teste.valor('rel_empresa')::uuid));
insert into public.midia_entidades (conexao_id, conta_id, nivel, id_externo, pai_externo, nome, status)
values (teste.valor('rel_conexao')::uuid, 'act_9c', 'campanha', 'c9', null, 'Implantes', 'ACTIVE');
insert into public.midia_dias (conexao_id, conta_id, campanha_id, conjunto_id, anuncio_id, dia, investimento, impressoes, cliques,
                               cliques_no_link, acoes, valores)
select teste.valor('rel_conexao')::uuid, 'act_9c', 'c9', 's9', 'a9', (now() at time zone 'America/Sao_Paulo')::date - i,
       100, 5000, 80, 60, '{"lead": 4}', '{}'
from generate_series(1, 20) i;

insert into public.achados (empresa_id, regra, entidade_nivel, entidade_id, entidade_nome, metrica, grupo, severidade, titulo,
                            evidencia, estado, leitura, decisao)
values
  (teste.valor('rel_empresa')::uuid, 'D2', 'campanha', 'c9', 'Implantes', 'cpl', 'action', 'high', 'CPL da Implantes +40%',
   '{"atual": 35, "referencia": 25}', 'aberto', '{"interpretacao": "x", "hipotese": "y", "recomendacao": "Trocar o criativo."}', null),
  (teste.valor('rel_empresa')::uuid, 'D1', 'conta', 'act_9c', 'Conta 9c', 'leads', 'action', 'medium', 'Leads −20%',
   '{"atual": 80, "referencia": 100}', 'decidido', null, '{"texto": "Subir o orçamento", "criterio": "CPL abaixo de R$ 30", "verificarEm": "2026-10-23"}');

-- ─── Regras da agenda e do período ───────────────────────────────────────────────────────────────────────────

do $$
begin
  perform teste.igual(interno.proxima_execucao('{"freq": "diaria", "hora": "08:00"}', '2026-10-16 10:00-03'), '2026-10-17 08:00-03'::timestamptz,
    'diária: a próxima é amanhã no horário');
  perform teste.igual(interno.proxima_execucao('{"freq": "diaria", "hora": "08:00"}', '2026-10-16 07:59-03'), '2026-10-16 08:00-03'::timestamptz,
    'diária: hoje, se ainda não passou');
  perform teste.igual(interno.proxima_execucao('{"freq": "diaria", "hora": "08:00"}', '2026-10-16 08:00-03'), '2026-10-17 08:00-03'::timestamptz,
    'diária: no horário exato, a próxima é a de amanhã');
  perform teste.igual(interno.proxima_execucao('{"freq": "semanal", "dia": 1, "hora": "08:00"}', '2026-10-16 10:00-03'), '2026-10-19 08:00-03'::timestamptz,
    'semanal: a próxima segunda');
  perform teste.igual(interno.proxima_execucao('{"freq": "mensal", "dia": 1, "hora": "09:30"}', '2026-10-16 10:00-03'), '2026-11-01 09:30-03'::timestamptz,
    'mensal: o próximo dia 1');
  perform teste.igual(interno.proxima_execucao(null, now()), null::timestamptz, 'sem agenda, sem próxima');

  perform teste.igual(interno.agenda_valida('{"freq": "semanal", "hora": "08:00"}'), false, 'semanal pede o dia');
  perform teste.igual(interno.agenda_valida('{"freq": "mensal", "dia": 29, "hora": "08:00"}'), false, 'mensal vai até o dia 28');
  perform teste.igual(interno.agenda_valida('{"freq": "diaria", "hora": "24:00"}'), false, 'hora válida');
  perform teste.igual(interno.agenda_valida('{"freq": "hora", "hora": "08:00"}'), false, 'só diária, semanal e mensal');
  perform teste.igual(interno.periodo_valido('{"tipo": "personalizado", "de": "2026-10-10", "ate": "2026-10-01"}'), false, 'de antes de até');
  perform teste.igual(interno.periodo_valido('{"tipo": "personalizado", "de": "2026-10-01", "ate": "2026-10-10"}'), true, 'personalizado com as datas');
  perform teste.igual(interno.periodo_valido('{"tipo": "hoje"}'), false, 'hoje não é período de relatório (dia parcial)');
  perform teste.igual(interno.periodo_valido('{"de": "2026-10-01", "ate": "2026-10-10"}'), false, 'o período diz o tipo');

  perform teste.igual((select p.de from interno.periodo_do_relatorio('{"tipo": "7d"}', '2026-10-16') p), '2026-10-09'::date, '7 dias: de');
  perform teste.igual((select p.ate from interno.periodo_do_relatorio('{"tipo": "7d"}', '2026-10-16') p), '2026-10-15'::date, '7 dias: até ontem');
  perform teste.igual((select p.de from interno.periodo_do_relatorio('{"tipo": "ontem"}', '2026-10-16') p), '2026-10-15'::date, 'ontem');
  perform teste.igual((select p.de from interno.periodo_do_relatorio('{"tipo": "mes_atual"}', '2026-10-16') p), '2026-10-01'::date, 'mês atual: dia 1');
  perform teste.igual((select p.de from interno.periodo_do_relatorio('{"tipo": "mes_atual"}', '2026-10-01') p), '2026-09-01'::date,
    'mês atual no dia 1: o mês que fechou');
  perform teste.igual((select p.ate from interno.periodo_do_relatorio('{"tipo": "mes_anterior"}', '2026-10-16') p), '2026-09-30'::date,
    'mês anterior: até o último dia');
end $$;

-- ─── Criar, editar, pausar (sessão da pessoa) ────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('rel9c.membro');
do $$
declare
  v_id uuid;
  v_resumo uuid;
  v_r jsonb;
begin
  v_id := public.salvar_relatorio(teste.valor('rel_empresa')::uuid, null, 'relatorio', '  Executivo semanal ', 'empresa',
    array['resumo_executivo', 'indicadores_vs_meta', 'precisa_de_acao', 'resumo_executivo'], null, '{"tipo": "7d"}',
    'ignorada no relatório', '{"freq": "semanal", "dia": 1, "hora": "08:00", "extra": true}', array['Helena@Cliente.com', 'helena@cliente.com', ' ']);
  perform teste.guarda('rel_semanal', v_id::text);
  v_r := public.relatorio(v_id);
  perform teste.igual(v_r ->> 'nome', 'Executivo semanal', 'o nome sem espaços');
  perform teste.igual(jsonb_array_length(v_r -> 'secoes'), 3, 'seções sem repetir');
  perform teste.igual(v_r -> 'emails', '["helena@cliente.com"]'::jsonb, 'e-mails minúsculos e sem repetir');
  perform teste.igual(v_r -> 'agenda', '{"freq": "semanal", "dia": 1, "hora": "08:00"}'::jsonb, 'a agenda guardada só com o que vale');
  perform teste.igual(v_r -> 'instrucao', 'null'::jsonb, 'relatório não tem instrução');
  perform teste.igual((v_r ->> 'proximaEm')::timestamptz > now(), true, 'com agenda, a próxima execução');
  perform teste.igual(extract(isodow from ((v_r ->> 'proximaEm')::timestamptz at time zone 'America/Sao_Paulo'))::int, 1, 'numa segunda');
  perform teste.igual((v_r ->> 'podeMudar')::boolean, true, 'quem criou muda');
  perform teste.igual(v_r -> 'criadoPor' ->> 'nome', 'Membro dos Relatórios', 'e aparece como quem criou');

  v_resumo := public.salvar_relatorio(teste.valor('rel_empresa')::uuid, null, 'resumo_ia', 'Leads de ontem', 'midia', array['campanhas'],
    null, '{"tipo": "ontem"}', '  Quantos leads vieram ontem e quanto custaram?  ', '{"freq": "diaria", "hora": "07:30"}', null);
  perform teste.guarda('rel_resumo', v_resumo::text);
  v_r := public.relatorio(v_resumo);
  perform teste.igual(v_r ->> 'instrucao', 'Quantos leads vieram ontem e quanto custaram?', 'o resumo guarda a instrução');
  perform teste.igual(v_r -> 'escopo', 'null'::jsonb, 'resumo não tem escopo');
  perform teste.igual(v_r -> 'secoes', '[]'::jsonb, 'nem seções');

  perform teste.guarda('rel_salvo', public.salvar_relatorio(teste.valor('rel_empresa')::uuid, null, 'relatorio', 'Fechamento da campanha',
    'midia', array['campanhas', 'o_que_mudou'], '{"nivel": "campanha", "id": "c9", "nome": "Implantes"}', '{"tipo": "mes_atual"}', null, null, null)::text);
  perform teste.igual(public.relatorio(teste.valor('rel_salvo')::uuid) -> 'proximaEm', 'null'::jsonb, 'sem agenda é um salvo');
  perform teste.igual(public.relatorio(teste.valor('rel_salvo')::uuid) -> 'entidade' ->> 'id', 'c9', 'com a campanha de origem');

  perform teste.igual((select count(*) from jsonb_array_elements(public.relatorios_da_empresa(teste.valor('rel_empresa')::uuid)) x
                       where x ->> 'id' in (teste.valor('rel_semanal'), teste.valor('rel_resumo'), teste.valor('rel_salvo')))::int, 3,
    'a lista da empresa traz os três');

  -- O que não vale.
  perform teste.espera_erro(format($q$ select public.salvar_relatorio(%L, null, 'relatorio', 'X', 'empresa', array['produtos'], null, '{"tipo": "7d"}', null, null, null) $q$,
    teste.valor('rel_empresa')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_relatorio(%L, null, 'relatorio', 'X', 'ecommerce', array['campanhas'], null, '{"tipo": "7d"}', null, null, null) $q$,
    teste.valor('rel_empresa')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_relatorio(%L, null, 'relatorio', 'X', 'empresa', array[]::text[], null, '{"tipo": "7d"}', null, null, null) $q$,
    teste.valor('rel_empresa')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_relatorio(%L, null, 'relatorio', '  ', 'empresa', array['campanhas'], null, '{"tipo": "7d"}', null, null, null) $q$,
    teste.valor('rel_empresa')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_relatorio(%L, null, 'relatorio', 'X', 'empresa', array['campanhas'], null, '{"tipo": "7d"}', null, null, array['nao-e-email']) $q$,
    teste.valor('rel_empresa')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_relatorio(%L, null, 'relatorio', 'X', 'empresa', array['campanhas'], null, '{"tipo": "7d"}', null, null,
    array(select 'p' || i || '@cliente.com' from generate_series(1, 11) i)) $q$, teste.valor('rel_empresa')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_relatorio(%L, null, 'relatorio', 'X', 'empresa', array['campanhas'], '{"nivel": "produto", "id": "p1"}', '{"tipo": "7d"}', null, null, null) $q$,
    teste.valor('rel_empresa')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_relatorio(%L, null, 'resumo_ia', 'X', null, null, null, '{"tipo": "7d"}', 'oi', null, null) $q$,
    teste.valor('rel_empresa')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_relatorio(%L, null, 'relatorio', 'X', 'empresa', array['campanhas'], null, '{"tipo": "7d"}', null, '{"freq": "mensal", "dia": 31, "hora": "08:00"}', null) $q$,
    teste.valor('rel_empresa')), 'dados_invalidos');
  v_id := public.salvar_relatorio(teste.valor('rel_empresa')::uuid, null, 'relatorio', 'Agenda nula', 'empresa', array['campanhas'],
    'null', '{"tipo": "ontem"}', null, 'null', null);
  perform teste.igual(public.relatorio(v_id) -> 'agenda', 'null'::jsonb, 'o null do JSON vale como sem agenda');
  perform teste.igual(public.relatorio(v_id) -> 'entidade', 'null'::jsonb, 'e na entidade');
  v_id := teste.valor('rel_semanal')::uuid;
  -- Editar não troca o tipo.
  perform teste.espera_erro(format($q$ select public.salvar_relatorio(%L, %L, 'resumo_ia', 'X', null, null, null, '{"tipo": "7d"}', 'Pergunta longa', null, null) $q$,
    teste.valor('rel_empresa'), v_id), 'dados_invalidos');
end $$;

-- Só pelas funções: nada de escrita direta.
do $$
begin
  perform teste.espera_erro(format($q$ insert into public.relatorios (empresa_id, tipo, nome, escopo, secoes) values (%L, 'relatorio', 'X', 'empresa', '{campanhas}') $q$,
    teste.valor('rel_empresa')), 'permission denied');
  perform teste.espera_erro(format($q$ update public.relatorios set nome = 'X' where id = %L $q$, teste.valor('rel_semanal')), 'permission denied');
  perform teste.espera_erro($q$ select public.relatorios_a_rodar(10) $q$, 'permission denied');
  perform teste.espera_erro(format($q$ select public.relatorio_iniciar(%L, null, false) $q$, teste.valor('rel_semanal')), 'permission denied');
  perform teste.espera_erro(format($q$ select public.ia_achados_da_empresa(%L, %L) $q$, teste.id('rel9c.membro'), teste.valor('rel_empresa')), 'permission denied');
  perform teste.igual((select count(*) from public.relatorios where empresa_id = teste.valor('rel_empresa')::uuid)::int, 4, 'quem é da empresa lê pela RLS');
end $$;

-- Outro Membro lê e gera, mas não muda o relatório de outra pessoa.
select teste.como('rel9c.outro');
do $$
begin
  perform teste.igual(public.relatorio(teste.valor('rel_semanal')::uuid) ->> 'nome', 'Executivo semanal', 'quem é da empresa lê');
  perform teste.igual((public.relatorio(teste.valor('rel_semanal')::uuid) ->> 'podeMudar')::boolean, false, 'mas não muda o de outra pessoa');
  perform teste.espera_erro(format($q$ select public.salvar_relatorio(%L, %L, 'relatorio', 'Meu agora', 'empresa', array['campanhas'], null, '{"tipo": "7d"}', null, null, null) $q$,
    teste.valor('rel_empresa'), teste.valor('rel_semanal')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.pausar_relatorio(%L, %L, false) $q$, teste.valor('rel_empresa'), teste.valor('rel_semanal')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.excluir_relatorio(%L, %L) $q$, teste.valor('rel_empresa'), teste.valor('rel_semanal')), 'sem_permissao');
  -- O resumo do Outro, para o teste da agenda de quem saiu da empresa.
  perform teste.guarda('rel_do_outro', public.salvar_relatorio(teste.valor('rel_empresa')::uuid, null, 'resumo_ia', 'Do Outro', null, null, null,
    '{"tipo": "7d"}', 'Como foi a semana?', '{"freq": "diaria", "hora": "06:00"}', null)::text);
end $$;

-- A Administradora muda o de qualquer pessoa da empresa.
select teste.como('rel9c.dona');
do $$
begin
  perform teste.igual((public.relatorio(teste.valor('rel_semanal')::uuid) ->> 'podeMudar')::boolean, true, 'Administradora muda');
  perform public.salvar_relatorio(teste.valor('rel_empresa')::uuid, teste.valor('rel_semanal')::uuid, 'relatorio', 'Executivo semanal',
    'empresa', array['resumo_executivo', 'indicadores_vs_meta', 'precisa_de_acao', 'campanhas', 'recomendacoes', 'proximas_acoes', 'o_que_mudou', 'resumo_do_dia'],
    null, '{"tipo": "7d"}', null, '{"freq": "semanal", "dia": 1, "hora": "08:00"}', array['helena@cliente.com']);
  perform teste.igual(jsonb_array_length(public.relatorio(teste.valor('rel_semanal')::uuid) -> 'secoes'), 8, 'com as oito seções da Meta Ads');
  perform teste.igual(public.relatorio(teste.valor('rel_semanal')::uuid) -> 'criadoPor' ->> 'nome', 'Membro dos Relatórios', 'quem criou não muda');

  perform public.pausar_relatorio(teste.valor('rel_empresa')::uuid, teste.valor('rel_semanal')::uuid, false);
  perform teste.igual(public.relatorio(teste.valor('rel_semanal')::uuid) -> 'proximaEm', 'null'::jsonb, 'pausado não tem próxima');
  perform teste.igual((public.relatorio(teste.valor('rel_semanal')::uuid) ->> 'ativo')::boolean, false, 'pausado');
  perform public.pausar_relatorio(teste.valor('rel_empresa')::uuid, teste.valor('rel_semanal')::uuid, true);
  perform teste.igual((public.relatorio(teste.valor('rel_semanal')::uuid) ->> 'proximaEm')::timestamptz > now(), true, 'religado, a próxima conta de agora');
  perform teste.espera_erro(format($q$ select public.pausar_relatorio(%L, %L, true) $q$, teste.valor('rel_empresa'), gen_random_uuid()), 'nao_encontrado');
end $$;

select teste.como('rel9c.fora');
do $$
begin
  perform teste.igual(public.relatorio(teste.valor('rel_semanal')::uuid), null::jsonb, 'quem é de fora não lê');
  perform teste.espera_erro(format($q$ select public.relatorios_da_empresa(%L) $q$, teste.valor('rel_empresa')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.execucoes_da_empresa(%L, 10) $q$, teste.valor('rel_empresa')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.salvar_relatorio(%L, null, 'relatorio', 'X', 'empresa', array['campanhas'], null, '{"tipo": "7d"}', null, null, null) $q$,
    teste.valor('rel_empresa')), 'sem_permissao');
  perform teste.igual((select count(*) from public.relatorios where empresa_id = teste.valor('rel_empresa')::uuid)::int, 0, 'nem pela RLS');
end $$;
reset role;

do $$
begin
  perform teste.igual((select count(*) from public.eventos where empresa_id = teste.valor('rel_empresa')::uuid and tipo = 'relatorio.criado')::int, 5,
    'criar grava evento');
  perform teste.igual((select count(*) from public.eventos where empresa_id = teste.valor('rel_empresa')::uuid and tipo in ('relatorio.pausado', 'relatorio.retomado'))::int, 2,
    'pausar e religar também');
end $$;

-- ─── A agenda (chave secreta) ────────────────────────────────────────────────────────────────────────────────

-- O semanal e o resumo vencem; o do Outro também, mas ele sai da empresa antes.
update public.relatorios set proxima_em = now() - interval '1 minute'
where id in (teste.valor('rel_semanal')::uuid, teste.valor('rel_resumo')::uuid, teste.valor('rel_do_outro')::uuid);
delete from public.membros where empresa_id = teste.valor('rel_empresa')::uuid and pessoa_id = teste.id('rel9c.outro');
-- Uma execução que ficou no meio há 20 minutos.
insert into public.relatorio_execucoes (relatorio_id, empresa_id, tipo, nome, por, periodo_de, periodo_ate, iniciada_em)
values (teste.valor('rel_semanal')::uuid, teste.valor('rel_empresa')::uuid, 'relatorio', 'Executivo semanal', 'agenda', '2026-10-01', '2026-10-07',
        now() - interval '20 minutes');

set role service_role;
select teste.como_job();
do $$
declare
  v_ids uuid[];
begin
  select array_agg(r.id) into v_ids from public.relatorios_a_rodar(50) r;
  perform teste.igual(teste.valor('rel_semanal')::uuid = any(v_ids), true, 'o semanal venceu e vai rodar');
  perform teste.igual(teste.valor('rel_resumo')::uuid = any(v_ids), true, 'o resumo também');
  perform teste.igual(teste.valor('rel_do_outro')::uuid = any(coalesce(v_ids, '{}')), false, 'o de quem saiu da empresa não roda');
  perform teste.igual((select ativo from public.relatorios where id = teste.valor('rel_do_outro')::uuid), false, 'e fica pausado');
  perform teste.igual((select proxima_em > now() from public.relatorios where id = teste.valor('rel_semanal')::uuid), true,
    'a próxima vez já fica marcada');
  select array_agg(r.id) into v_ids from public.relatorios_a_rodar(50) r;
  perform teste.igual(teste.valor('rel_semanal')::uuid = any(coalesce(v_ids, '{}')), false, 'outra chamada não pega o mesmo');
  perform teste.igual((select count(*) from public.relatorio_execucoes where relatorio_id = teste.valor('rel_semanal')::uuid and estado = 'erro'
                       and nota = 'A execução não terminou.')::int, 1, 'a execução parada há 20 minutos fica com erro');
end $$;

-- Rodar o semanal pela agenda: o contexto, a leitura como quem criou e o fim com o aviso.
do $$
declare
  v_ctx jsonb;
  v_exec uuid;
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  v_ctx := public.relatorio_iniciar(teste.valor('rel_semanal')::uuid, null, false);
  v_exec := (v_ctx ->> 'execucao')::uuid;
  perform teste.guarda('rel_exec_agenda', v_exec::text);
  perform teste.igual((v_ctx ->> 'porAgenda')::boolean, true, 'pela agenda');
  perform teste.igual(v_ctx -> 'pessoa' ->> 'nome', 'Membro dos Relatórios', 'em nome de quem criou');
  perform teste.igual(v_ctx -> 'conta' ->> 'nome', 'Conta 9c', 'com a conta da Meta Ads');
  perform teste.igual(v_ctx -> 'empresa' ->> 'vocabulario', 'lead', 'e o vocabulário da empresa');
  perform teste.igual((v_ctx -> 'periodo' ->> 'de')::date, v_hoje - 7, 'o período de 7 dias');
  perform teste.igual((v_ctx -> 'periodo' ->> 'ate')::date, v_hoje - 1, 'até ontem');
  perform teste.igual((v_ctx ->> 'custo')::int, 0, 'relatório não gasta crédito');
  perform teste.igual(jsonb_array_length(v_ctx -> 'relatorio' -> 'secoes'), 8, 'as seções do relatório');

  -- A leitura como quem criou: as mesmas funções da tela.
  perform teste.igual((select sum(d.resultado) from public.ia_midia_dias_da_empresa(teste.id('rel9c.membro'), teste.valor('rel_empresa')::uuid,
                        v_hoje - 7, v_hoje - 1) d), 28::numeric, 'os leads dos 7 dias');
  perform teste.igual(auth.uid(), null::uuid, 'depois da leitura, a sessão volta a ser a do job');
  perform teste.igual((select d.nome from public.ia_midia_por_entidade(teste.id('rel9c.membro'), teste.valor('rel_empresa')::uuid, v_hoje - 7, v_hoje - 1,
                        'campanha') d), 'Implantes', 'as campanhas');
  perform teste.igual(jsonb_array_length(public.ia_achados_da_empresa(teste.id('rel9c.membro'), teste.valor('rel_empresa')::uuid)), 2, 'os achados');
  perform teste.igual(public.ia_metas_da_empresa(teste.id('rel9c.membro'), teste.valor('rel_empresa')::uuid, date_trunc('month', v_hoje)::date) -> 'metas',
    '[]'::jsonb, 'as metas');
  perform teste.espera_erro(format($q$ select * from public.ia_midia_dias_da_empresa(%L, %L, current_date - 7, current_date) $q$,
    teste.id('rel9c.fora'), teste.valor('rel_empresa')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.ia_achados_da_empresa(%L, %L) $q$, teste.id('rel9c.outro'), teste.valor('rel_empresa')),
    'sem_permissao');

  perform public.relatorio_concluir(v_exec, 'ok', '{"versao": 1, "tipo": "relatorio", "blocos": []}', '9–15 out: R$ 700 investidos, 28 leads',
    v_hoje - 1, 0, '[{"canal": "app", "estado": "ok"}, {"canal": "email", "para": "helena@cliente.com", "estado": "nao_configurado", "erro": "e-mail não configurado"}]');
  perform teste.espera_erro(format($q$ select public.relatorio_concluir(%L, 'ok', null, null, null, 0, null) $q$, v_exec), 'nao_encontrado');
  perform teste.igual((select count(*) from public.notificacoes where pessoa_id = teste.id('rel9c.membro') and chave = 'execucao:' || v_exec
                       and tipo = 'relatorio' and link = '/reports?execucao=' || v_exec and titulo = 'Relatório pronto: Executivo semanal')::int, 1,
    'o aviso no sino para quem criou');
end $$;

-- O resumo da agenda, sem créditos no espaço.
reset role;
insert into public.creditos (espaco_id, tipo, quantidade, titulo)
select teste.valor('rel_espaco')::uuid, 'ajuste', -s.total, 'Teste: zera o saldo' from interno.saldo_do_espaco(teste.valor('rel_espaco')::uuid) s
where s.total > 0;
set role service_role;
select teste.como_job();
do $$
declare
  v_ctx jsonb;
begin
  v_ctx := public.relatorio_iniciar(teste.valor('rel_resumo')::uuid, null, false);
  perform teste.igual((v_ctx ->> 'custo')::int, 1, 'o resumo custa 1 crédito');
  perform teste.igual((v_ctx ->> 'saldo')::int, 0, 'o espaço está sem saldo');
  perform teste.igual(v_ctx -> 'relatorio' ->> 'instrucao', 'Quantos leads vieram ontem e quanto custaram?', 'com a instrução');
  perform teste.espera_erro(format($q$ select public.ia_cobrar(%L, %L, 'resumos', 1, 'Resumo') $q$, teste.valor('rel_empresa'), teste.id('rel9c.membro')),
    'sem_saldo');
  perform public.relatorio_concluir((v_ctx ->> 'execucao')::uuid, 'sem_saldo', null, 'Sem créditos de IA no espaço.', null, 0, '[]');
  perform teste.igual((select titulo from public.notificacoes where chave = 'execucao:' || (v_ctx ->> 'execucao') and tipo = 'resumo'),
    'Resumo da IA sem créditos: Leads de ontem', 'o aviso de sem créditos');
  perform teste.espera_erro(format($q$ select public.relatorio_concluir(%L, 'rodando', null, null, null, 0, null) $q$, gen_random_uuid()), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.relatorio_concluir(%L, 'ok', '[1]', null, null, 0, null) $q$, gen_random_uuid()), 'dados_invalidos');
end $$;

-- "Gerar agora" e envio de teste (a API conferiu a sessão e manda quem é a pessoa).
do $$
declare
  v_ctx jsonb;
begin
  perform teste.espera_erro(format($q$ select public.relatorio_iniciar(%L, %L, false) $q$, teste.valor('rel_salvo'), teste.id('rel9c.fora')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.relatorio_iniciar(%L, null, true) $q$, teste.valor('rel_salvo')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.relatorio_iniciar(%L, %L, false) $q$, gen_random_uuid(), teste.id('rel9c.dona')), 'nao_encontrado');
  v_ctx := public.relatorio_iniciar(teste.valor('rel_salvo')::uuid, teste.id('rel9c.dona'), true);
  perform teste.igual(v_ctx -> 'pessoa' ->> 'email', 'rel9c.dona@relatorios.test', 'o teste vai para quem pediu');
  perform teste.igual((v_ctx ->> 'teste')::boolean, true, 'marcado como teste');
  perform teste.igual(v_ctx -> 'relatorio' -> 'entidade' ->> 'id', 'c9', 'o relatório da campanha');
  perform teste.espera_erro(format($q$ select public.relatorio_iniciar(%L, %L, false) $q$, teste.valor('rel_salvo'), teste.id('rel9c.membro')), 'reenvio_recente');
  perform public.relatorio_concluir((v_ctx ->> 'execucao')::uuid, 'ok', '{"versao": 1}', 'Teste', null, 0, '[]');
  perform teste.igual((select count(*) from public.notificacoes where chave = 'execucao:' || (v_ctx ->> 'execucao'))::int, 0,
    'quem clicou vê na tela: sem aviso no sino');
end $$;
reset role;

-- ─── O histórico (sessão da pessoa) ──────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('rel9c.membro');
do $$
declare
  v_lista jsonb := public.execucoes_da_empresa(teste.valor('rel_empresa')::uuid, 50);
  v_x jsonb;
begin
  perform teste.igual(jsonb_array_length(v_lista), 4, 'o histórico da empresa');
  perform teste.igual((select bool_or(x ? 'corpo') from jsonb_array_elements(v_lista) x), false, 'a lista vem sem o corpo');
  v_x := public.relatorio_execucao(teste.valor('rel_exec_agenda')::uuid);
  perform teste.igual(v_x ->> 'estado', 'ok', 'a execução');
  perform teste.igual(v_x ->> 'por', 'agenda', 'pela agenda');
  perform teste.igual(v_x -> 'corpo' ->> 'tipo', 'relatorio', 'com o retrato do corpo');
  perform teste.igual(v_x -> 'entregas' -> 1 ->> 'estado', 'nao_configurado', 'e as entregas');
  perform teste.igual(public.relatorio(teste.valor('rel_semanal')::uuid) -> 'ultima' ->> 'id', teste.valor('rel_exec_agenda'), 'a última execução na lista');
  perform teste.igual(public.relatorio(teste.valor('rel_salvo')::uuid) -> 'ultima', 'null'::jsonb, 'o envio de teste não conta como a última');

  perform public.excluir_relatorio(teste.valor('rel_empresa')::uuid, teste.valor('rel_semanal')::uuid);
  perform teste.igual(public.relatorio(teste.valor('rel_semanal')::uuid), null::jsonb, 'excluído');
  perform teste.igual(public.relatorio_execucao(teste.valor('rel_exec_agenda')::uuid) ->> 'nome', 'Executivo semanal', 'o histórico fica, com o nome');
  perform teste.igual(public.relatorio_execucao(teste.valor('rel_exec_agenda')::uuid) -> 'relatorio', 'null'::jsonb, 'sem o relatório');
end $$;
select teste.como('rel9c.fora');
do $$
begin
  perform teste.igual(public.relatorio_execucao(teste.valor('rel_exec_agenda')::uuid), null::jsonb, 'quem é de fora não lê a execução');
  perform teste.igual((select count(*) from public.relatorio_execucoes where empresa_id = teste.valor('rel_empresa')::uuid)::int, 0, 'nem pela RLS');
end $$;
reset role;

\echo 'relatórios e resumos da IA: todos os testes passaram'
