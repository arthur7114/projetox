-- Testes da conta e do ciclo de vida da empresa (supabase/migrations/*_conta_e_empresa.sql · PD-099 · PD-102):
-- sair de uma empresa, arquivar e desarquivar, apagar passados 30 dias, e excluir a conta.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

insert into auth.users (email, raw_user_meta_data, email_confirmed_at) values
  ('ana@conta9i.com', '{"nome": "Ana", "termos_versao": "2026-09"}', now()),
  ('beto@conta9i.com', '{"nome": "Beto", "termos_versao": "2026-09"}', now()),
  ('cris@conta9i.com', '{"nome": "Cris", "termos_versao": "2026-09"}', now()),
  ('dani@sozinha9i.com', '{"nome": "Dani", "termos_versao": "2026-09"}', now()),
  ('ed9i@outro9i.com', '{"nome": "Edu", "termos_versao": "2026-09"}', now());

-- O que sobra de FK para a pessoa tem de apagar ou perder o autor: nenhuma trava a exclusão da conta.
do $$
begin
  perform teste.igual((
    select count(*)::int from pg_constraint c
    where c.contype = 'f' and c.confrelid in ('public.pessoas'::regclass, 'auth.users'::regclass) and c.confdeltype not in ('c', 'n')
  ), 0, 'toda chave para a pessoa apaga em cascata ou zera o autor');
end $$;

-- Espaço da Ana: E1 com a Ana, o Beto e a Cris; E2 só a Ana; E3 só a Ana.
select teste.como('ana');
set role authenticated;
do $$
declare
  v_e1 uuid := public.criar_espaco('Conta 9i', null, 'venda');
  v_espaco uuid := (select espaco_id from public.empresas where id = v_e1);
begin
  perform teste.guarda('c9i:espaco', v_espaco::text);
  perform teste.guarda('c9i:e1', v_e1::text);
  perform teste.guarda('c9i:e2', public.criar_empresa(v_espaco, 'E2', null, 'venda')::text);
  perform teste.guarda('c9i:e3', public.criar_empresa(v_espaco, 'E3', null, 'venda')::text);
  perform teste.guarda('c9i:t_beto', public.convidar(v_e1, 'beto@conta9i.com', 'membro'));
  perform teste.guarda('c9i:t_cris', public.convidar(v_e1, 'cris@conta9i.com', 'administrador'));
end $$;
reset role;

select teste.como('beto');
set role authenticated;
select public.aceitar_convite(teste.valor('c9i:t_beto'));
reset role;
select teste.como('cris');
set role authenticated;
select public.aceitar_convite(teste.valor('c9i:t_cris'));
reset role;

-- Sair: qualquer pessoa, menos o último Administrador.
select teste.como('beto');
set role authenticated;
do $$
begin
  perform public.sair_da_empresa(teste.valor('c9i:e1')::uuid);
  perform teste.igual((select count(*)::int from public.membros where empresa_id = teste.valor('c9i:e1')::uuid and pessoa_id = teste.id('beto')), 0,
    'o Membro sai da empresa');
  perform teste.espera_erro(format($q$ select public.sair_da_empresa(%L) $q$, teste.valor('c9i:e1')), 'nao_e_membro');
  perform teste.espera_erro(format($q$ select public.arquivar_empresa(%L) $q$, teste.valor('c9i:e1')), 'sem_permissao');
end $$;
reset role;

select teste.como('ana');
set role authenticated;
do $$
begin
  perform teste.espera_erro(format($q$ select public.sair_da_empresa(%L) $q$, teste.valor('c9i:e2')), 'ultimo_administrador');
  -- Com outro Administrador na empresa, o Administrador sai.
  perform public.sair_da_empresa(teste.valor('c9i:e1')::uuid);
end $$;
reset role;
do $$
begin
  perform teste.igual((select count(*)::int from public.eventos where empresa_id = teste.valor('c9i:e1')::uuid and tipo = 'membro.saiu'), 2,
    'cada saída vira evento');
end $$;

select teste.como('cris');
set role authenticated;
do $$
begin
  perform teste.espera_erro(format($q$ select public.sair_da_empresa(%L) $q$, teste.valor('c9i:e1')), 'ultimo_administrador');
end $$;
reset role;

-- A Ana saiu da E1 mas segue gerenciando o espaço: arquiva, vê as arquivadas e desarquiva.
select teste.como('ana');
set role authenticated;
do $$
declare v jsonb;
begin
  perform public.arquivar_empresa(teste.valor('c9i:e3')::uuid);
  perform teste.espera_erro(format($q$ select public.arquivar_empresa(%L) $q$, teste.valor('c9i:e3')), 'nao_encontrado');
  perform public.arquivar_empresa(teste.valor('c9i:e2')::uuid);
  perform teste.espera_erro(format($q$ select public.arquivar_empresa(%L) $q$, teste.valor('c9i:e1')), 'ultima_empresa');

  v := (select jsonb_path_query_first(public.eu(), '$.espacos[*] ? (@.id == $id)', jsonb_build_object('id', teste.valor('c9i:espaco'))));
  perform teste.igual(jsonb_array_length(v -> 'empresas'), 0, 'arquivada some do seletor (a Ana só estava nas arquivadas)');
  perform teste.igual(jsonb_array_length(v -> 'arquivadas'), 2, 'quem gerencia vê as arquivadas');
  perform teste.igual((v -> 'arquivadas' -> 0 ->> 'apagaEm') is not null, true, 'com a data em que são apagadas');

  -- Vaga: arquivadas não contam no plano (3 empresas).
  perform teste.guarda('c9i:e4', public.criar_empresa(teste.valor('c9i:espaco')::uuid, 'E4', null, 'venda')::text);
  perform teste.guarda('c9i:e5', public.criar_empresa(teste.valor('c9i:espaco')::uuid, 'E5', null, 'venda')::text);
  perform teste.espera_erro(format($q$ select public.desarquivar_empresa(%L) $q$, teste.valor('c9i:e3')), 'limite_empresas');
  perform public.arquivar_empresa(teste.valor('c9i:e4')::uuid);
  perform public.desarquivar_empresa(teste.valor('c9i:e3')::uuid);
  perform public.arquivar_empresa(teste.valor('c9i:e5')::uuid);
  perform teste.igual((select arquivada_em is null from public.empresas where id = teste.valor('c9i:e3')::uuid), true, 'desarquivar devolve a empresa');
  perform teste.espera_erro(format($q$ select public.desarquivar_empresa(%L) $q$, teste.valor('c9i:e3')), 'nao_encontrado');
end $$;
reset role;

-- Só quem gerencia o espaço arquiva e desarquiva.
select teste.como('cris');
set role authenticated;
do $$
begin
  perform teste.espera_erro(format($q$ select public.arquivar_empresa(%L) $q$, teste.valor('c9i:e1')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.desarquivar_empresa(%L) $q$, teste.valor('c9i:e2')), 'sem_permissao');
  perform teste.igual((select jsonb_path_query_first(public.eu(), '$.espacos[*] ? (@.id == $id).arquivadas', jsonb_build_object('id', teste.valor('c9i:espaco')))), '[]'::jsonb,
    'quem não gerencia não vê as arquivadas');
end $$;
reset role;

-- A sincronização para na arquivada e volta ao desarquivar.
do $$
begin
  insert into public.conexoes (empresa_id, fonte, estado, conta_id, conta_nome, moeda, fuso, sincronizada_ate, ultima_sincronizacao_em, proxima_sincronizacao_em)
  values (teste.valor('c9i:e2')::uuid, 'meta_ads', 'ativa', 'act_9i', 'Conta 9i', 'BRL', 'America/Sao_Paulo', current_date - 1, now(), now() - interval '1 minute');
  perform teste.igual((select count(*)::int from public.fontes_a_sincronizar(10, interval '1 hour', teste.valor('c9i:e2')::uuid)), 0,
    'empresa arquivada não entra na fila de sincronização');
end $$;
select teste.como('ana');
set role authenticated;
select public.desarquivar_empresa(teste.valor('c9i:e2')::uuid);
reset role;
do $$
begin
  perform teste.igual((select count(*)::int from public.fontes_a_sincronizar(10, interval '1 hour', teste.valor('c9i:e2')::uuid)), 1,
    'desarquivada, a sincronização volta');
end $$;

-- Passados 30 dias, apaga empresa e dados; antes disso o desarquivar não funciona.
do $$
begin
  update public.empresas set arquivada_em = now() - interval '31 days' where id = teste.valor('c9i:e5')::uuid;
  update public.empresas set arquivada_em = now() - interval '10 days' where id = teste.valor('c9i:e2')::uuid;
  perform teste.igual(interno.apagar_empresas_arquivadas(), 1, 'só a de mais de 30 dias é apagada');
  perform teste.igual((select count(*)::int from public.empresas where id = teste.valor('c9i:e5')::uuid), 0, 'a empresa saiu');
  perform teste.igual((select count(*)::int from public.empresas where id = teste.valor('c9i:e2')::uuid), 1, 'a de 10 dias fica');
  perform teste.igual((select count(*)::int from public.eventos where tipo = 'empresa.apagada' and dados ->> 'nome' = 'E5'), 1, 'e fica o registro, só com o nome');
  update public.empresas set arquivada_em = now() - interval '31 days' where id = teste.valor('c9i:e2')::uuid;
  perform teste.espera_erro(format($q$ select public.desarquivar_empresa(%L) $q$, teste.valor('c9i:e2')), 'prazo_encerrado');
  perform teste.igual(interno.apagar_empresas_arquivadas(), 1, 'passou dos 30 dias, a de antes (E2) também sai');
end $$;

-- ─── Excluir a conta ──────────────────────────────────────────────────────────────────────────────────────────

-- A Dani sozinha: a conta, o espaço e a empresa saem sem aviso; o e-mail precisa bater.
select teste.como('dani');
set role authenticated;
do $$
begin
  perform public.criar_espaco('Solo', null, 'lead');
  perform teste.igual(public.conta_previa_exclusao(), '[]'::jsonb, 'sozinha, nada cai com ela além do que é dela');
  perform teste.espera_erro($q$ select public.excluir_conta('outra@pessoa.com') $q$, 'email_diferente');
  perform teste.espera_erro($q$ select public.excluir_conta('') $q$, 'email_diferente');
end $$;
reset role;
do $$ begin
  perform teste.guarda('c9i:dani', teste.id('dani')::text);
  insert into public.anexos (empresa_id, pessoa_id, tipo, dados)
    select e.id, teste.id('dani'), 'image/png', '\x89504e47'::bytea from public.empresas e join public.membros m on m.empresa_id = e.id where m.pessoa_id = teste.id('dani');
end $$;
select teste.como('dani');
set role authenticated;
select public.excluir_conta('  DANI@sozinha9i.com ');
reset role;
do $$
begin
  perform teste.igual((select count(*)::int from auth.users where email = 'dani@sozinha9i.com'), 0, 'a conta do Auth saiu');
  perform teste.igual((select count(*)::int from public.pessoas where email = 'dani@sozinha9i.com'), 0, 'a pessoa saiu');
  perform teste.igual((select count(*)::int from public.espacos where nome = 'Solo'), 0, 'o espaço em que só ela estava saiu');
  perform teste.igual((select count(*)::int from public.empresas where nome = 'Solo'), 0, 'a empresa também');
  perform teste.igual((select count(*)::int from public.anexos where pessoa_id is null and dados = '\x89504e47'::bytea), 0, 'e as imagens que ela anexou');
end $$;

-- A Cris é a única Administradora da E1, que só tem ela: nada cai com a conta dela (não gerencia o espaço).
select teste.como('cris');
set role authenticated;
do $$
begin
  perform teste.igual(public.conta_previa_exclusao(), '[]'::jsonb, 'a Cris está sozinha na E1: nada cai com ela');
end $$;
reset role;

-- O Edu entra na E3 como Administrador (a Ana também administra lá).
select teste.como('ana');
set role authenticated;
do $$
begin
  perform teste.guarda('c9i:t_edu', public.convidar(teste.valor('c9i:e3')::uuid, 'ed9i@outro9i.com', 'administrador'));
end $$;
reset role;
select teste.como('ed9i');
set role authenticated;
select public.aceitar_convite(teste.valor('c9i:t_edu'));
reset role;

-- Ana gerencia um espaço com a Cris e o Edu: excluir sem confirmar a queda do espaço falha; a prévia mostra o aviso.
select teste.como('ana');
set role authenticated;
do $$
declare v jsonb := public.conta_previa_exclusao();
begin
  perform teste.igual(jsonb_array_length(v), 1, 'a prévia lista o espaço que cairia');
  perform teste.igual((v -> 0 ->> 'pessoas')::int, 2, 'com as pessoas que perdem acesso (Cris e Edu)');
  perform teste.espera_erro($q$ select public.excluir_conta('ana@conta9i.com') $q$, 'espaco_com_pessoas');
  perform teste.igual((select count(*)::int from public.pessoas where email = 'ana@conta9i.com'), 1, 'sem confirmar, nada é apagado');
  perform public.excluir_conta('ana@conta9i.com', true);
end $$;
reset role;
do $$
begin
  perform teste.igual((select count(*)::int from auth.users where email = 'ana@conta9i.com'), 0, 'com a confirmação, a conta sai');
  perform teste.igual((select count(*)::int from public.espacos where id = teste.valor('c9i:espaco')::uuid), 0, 'e o espaço que ela gerenciava');
  perform teste.igual((select count(*)::int from public.empresas where espaco_id = teste.valor('c9i:espaco')::uuid), 0, 'com as empresas');
  perform teste.igual((select count(*)::int from auth.users where email in ('cris@conta9i.com', 'ed9i@outro9i.com')), 2, 'as outras pessoas seguem com a conta');
end $$;

-- Quem é Membro de uma empresa que segue existindo: a conta sai, a empresa fica e o registro não leva o id dela.
select teste.como('ed9i');
set role authenticated;
do $$
declare v_e uuid := public.criar_espaco('Do Edu', null, 'venda');
begin
  perform teste.guarda('c9i:edu_espaco', (select espaco_id from public.empresas where id = v_e)::text);
  perform teste.guarda('c9i:edu_empresa', v_e::text);
  perform teste.guarda('c9i:t_cris2', public.convidar(v_e, 'cris@conta9i.com', 'membro'));
end $$;
reset role;
select teste.como('cris');
set role authenticated;
select public.aceitar_convite(teste.valor('c9i:t_cris2'));
do $$
begin
  perform teste.igual(public.conta_previa_exclusao(), '[]'::jsonb, 'Membro não derruba o espaço de outra pessoa');
  perform public.excluir_conta('cris@conta9i.com');
end $$;
reset role;
do $$
begin
  perform teste.igual((select count(*)::int from public.empresas where id = teste.valor('c9i:edu_empresa')::uuid), 1, 'a empresa do Edu fica');
  perform teste.igual((select count(*)::int from public.eventos where empresa_id = teste.valor('c9i:edu_empresa')::uuid
    and tipo = 'membro.saiu' and dados ->> 'motivo' = 'conta_excluida' and pessoa_id is null), 1, 'e o registro diz que a pessoa saiu, sem o id');
end $$;

\echo 'conta e empresa: todos os testes passaram'
