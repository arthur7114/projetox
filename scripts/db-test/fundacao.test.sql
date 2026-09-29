-- Testes da fundação (supabase/migrations/*_fundacao.sql): isolamento entre empresas, perfis, convites e
-- limites do plano. Roda em scripts/db-test/run.sh; cada bloco falha com a regra que quebrou.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- ─── Ferramentas do teste ─────────────────────────────────────────────────────────────────────────────────────

create schema teste;
create table teste.valores (chave text primary key, valor text not null);

-- Entra como a pessoa (pela parte antes do @), do jeito que a API do Supabase faz: claims na sessão.
create function teste.como(p_quem text) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_id uuid;
begin
  select id into v_id from auth.users where email ilike p_quem || '@%';
  if v_id is null then raise exception 'pessoa de teste inexistente: %', p_quem; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_id, 'role', 'authenticated')::text, false);
end;
$$;

create function teste.id(p_quem text) returns uuid
language sql stable security definer set search_path = ''
as $$ select id from auth.users where email ilike p_quem || '@%' $$;

create function teste.guarda(p_chave text, p_valor text) returns void
language sql security definer set search_path = ''
as $$ insert into teste.valores values (p_chave, p_valor) on conflict (chave) do update set valor = excluded.valor $$;

create function teste.valor(p_chave text) returns text
language sql stable security definer set search_path = ''
as $$ select valor from teste.valores where chave = p_chave $$;

create function teste.espera_erro(p_sql text, p_erro text) returns void
language plpgsql
as $$
declare v_ok boolean := false;
begin
  begin
    execute p_sql;
  exception when others then
    if position(p_erro in sqlerrm) > 0 then
      v_ok := true;
    else
      raise exception 'esperava "%", veio "%" em: %', p_erro, sqlerrm, p_sql;
    end if;
  end;
  if not v_ok then
    raise exception 'esperava o erro "%" e passou: %', p_erro, p_sql;
  end if;
end;
$$;

create function teste.igual(p_atual anyelement, p_esperado anyelement, p_regra text) returns void
language plpgsql
as $$
begin
  if p_atual is distinct from p_esperado then
    raise exception 'FALHOU: % (veio %, esperava %)', p_regra, p_atual, p_esperado;
  end if;
end;
$$;

grant usage on schema teste to anon, authenticated;
grant execute on all functions in schema teste to anon, authenticated;

-- ─── Pessoas ──────────────────────────────────────────────────────────────────────────────────────────────────

insert into auth.users (email, raw_user_meta_data, email_confirmed_at) values
  ('arthur@norte.com', '{"nome": "Arthur Brito", "termos_versao": "2026-09"}', now()),
  ('Helena@Norte.com', '{"nome": "Helena Prado", "termos_versao": "2026-09"}', now()),
  ('bruno@aurora.com', '{"nome": "Bruno Lima", "termos_versao": "2026-09"}', now()),
  ('carla@aurora.com', '{"nome": "Carla Dias", "termos_versao": "2026-09"}', now()),
  ('diego@aurora.com', '{"nome": "Diego Reis", "termos_versao": "2026-09"}', now()),
  ('edu@aurora.com', '{"nome": "Edu Mota", "termos_versao": "2026-09"}', now()),
  ('fora@outra.com', '{"nome": "Fora do Espaço", "termos_versao": "2026-09"}', now()),
  ('semconfirmar@aurora.com', '{"nome": "Sem Confirmar"}', null);

do $$
begin
  perform teste.igual((select count(*) from public.pessoas)::int, 8, 'toda conta nova vira pessoa');
  perform teste.igual((select email from public.pessoas where nome = 'Helena Prado'), 'helena@norte.com', 'e-mail minúsculo');
  perform teste.igual((select termos_aceitos_em is not null from public.pessoas where nome = 'Arthur Brito'), true,
    'aceite dos termos gravado no cadastro');
  perform teste.igual((select termos_aceitos_em is null from public.pessoas where nome = 'Sem Confirmar'), true,
    'sem versão dos termos, sem aceite');
end $$;

-- ─── Anônimo não lê nada ──────────────────────────────────────────────────────────────────────────────────────

set role anon;
do $$
begin
  perform teste.espera_erro('select * from public.empresas', 'permission denied');
  perform teste.espera_erro('select * from public.pessoas', 'permission denied');
  perform teste.espera_erro($q$ select public.criar_espaco('X') $q$, 'permission denied');
  perform teste.espera_erro('select public.eu()', 'permission denied');
end $$;
reset role;

-- ─── Primeiro acesso: espaço, empresas e limite de empresas ───────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
declare v_norte uuid; v_espaco uuid;
begin
  v_norte := public.criar_espaco('Norte', 'Vestuário · loja própria', 'venda');
  select espaco_id into v_espaco from public.empresas where id = v_norte;
  perform teste.guarda('norte', v_norte::text);
  perform teste.guarda('espaco', v_espaco::text);

  perform teste.guarda('aurora', public.criar_empresa(v_espaco, 'Clínica Aurora', 'Odontologia', 'lead')::text);
  perform teste.guarda('terceira', public.criar_empresa(v_espaco, 'Terceira', null, 'venda')::text);
  perform teste.espera_erro(format($q$ select public.criar_empresa(%L, 'Quarta') $q$, v_espaco), 'limite_empresas');
  perform teste.espera_erro($q$ select public.criar_espaco('Outro espaço') $q$, 'ja_tem_espaco');
  perform teste.espera_erro(format($q$ select public.criar_empresa(%L, '  ') $q$, v_espaco), 'nome_obrigatorio');

  perform teste.igual(jsonb_array_length(public.eu() -> 'espacos'), 1, 'eu: um espaço');
  perform teste.igual(jsonb_array_length(public.eu() -> 'espacos' -> 0 -> 'empresas'), 3, 'eu: três empresas');
  perform teste.igual((public.eu() -> 'espacos' -> 0 ->> 'gerencia')::boolean, true, 'quem criou gerencia o espaço');
  perform teste.igual(public.eu() -> 'espacos' -> 0 -> 'empresas' -> 1 ->> 'perfil', 'administrador',
    'quem cria a empresa é Administrador');
  perform teste.igual(public.eu() -> 'espacos' -> 0 -> 'plano' ->> 'pessoas', '5', 'plano Performance: 5 pessoas');
end $$;

-- Escrita direta nas tabelas: só o que as colunas permitem.
do $$
begin
  perform teste.espera_erro(format($q$ insert into public.membros (empresa_id, pessoa_id, perfil)
    values (%L, %L, 'administrador') $q$, teste.valor('norte'), teste.id('fora')), 'permission denied');
  perform teste.espera_erro(format($q$ update public.empresas set espaco_id = gen_random_uuid() where id = %L $q$,
    teste.valor('norte')), 'permission denied');
  perform teste.espera_erro(format($q$ update public.espacos set plano_id = 'performance' where id = %L $q$,
    teste.valor('espaco')), 'permission denied');
  perform teste.espera_erro('select token_hash from public.convites', 'permission denied');
  update public.empresas set segmento = 'Vestuário' where id = teste.valor('norte')::uuid;
  perform teste.igual((select segmento from public.empresas where id = teste.valor('norte')::uuid), 'Vestuário',
    'Administrador edita a empresa');
end $$;

-- ─── Quem é de fora não vê nada ───────────────────────────────────────────────────────────────────────────────

select teste.como('fora');
do $$
begin
  perform teste.igual((select count(*) from public.empresas)::int, 0, 'de fora: nenhuma empresa');
  perform teste.igual((select count(*) from public.espacos)::int, 0, 'de fora: nenhum espaço');
  perform teste.igual((select count(*) from public.membros)::int, 0, 'de fora: nenhum membro');
  perform teste.igual((select count(*) from public.pessoas)::int, 1, 'de fora: só a própria pessoa');
  perform teste.igual((select count(*) from public.eventos)::int, 0, 'de fora: nenhum evento');
  perform teste.igual(jsonb_array_length(public.eu() -> 'espacos'), 0, 'de fora: eu sem espaço');
  perform teste.espera_erro(format($q$ select public.criar_empresa(%L, 'Invasora') $q$, teste.valor('espaco')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.convidar(%L, 'fora@outra.com') $q$, teste.valor('norte')), 'sem_permissao');
  update public.empresas set nome = 'Invadida' where id = teste.valor('norte')::uuid;
end $$;
reset role;
do $$
begin
  perform teste.igual((select nome from public.empresas where id = teste.valor('norte')::uuid), 'Norte',
    'de fora não altera a empresa');
end $$;

-- ─── Convite: enviar, ver, aceitar ────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
begin
  perform teste.guarda('t_helena', public.convidar(teste.valor('norte')::uuid, '  Helena@NORTE.com ', 'administrador'));
  perform teste.espera_erro(format($q$ select public.convidar(%L, 'helena@norte.com') $q$, teste.valor('norte')), 'ja_convidado');
  perform teste.espera_erro(format($q$ select public.convidar(%L, 'arthur@norte.com') $q$, teste.valor('norte')), 'ja_e_membro');
  perform teste.espera_erro(format($q$ select public.convidar(%L, 'sem-arroba') $q$, teste.valor('norte')), 'email_invalido');
  perform teste.igual((select email from public.convites where empresa_id = teste.valor('norte')::uuid), 'helena@norte.com',
    'convite guarda o e-mail normalizado');
end $$;
reset role;

set role anon;
do $$
declare v record;
begin
  select * into v from public.ver_convite(teste.valor('t_helena'));
  perform teste.igual(v.empresa, 'Norte', 'ver convite: empresa');
  perform teste.igual(v.convidado_por, 'Arthur Brito', 'ver convite: quem convidou');
  perform teste.igual(v.perfil::text, 'administrador', 'ver convite: perfil');
  perform teste.igual(v.estado, 'pendente', 'ver convite: pendente');
  perform teste.igual((select count(*) from public.ver_convite('token-errado'))::int, 0, 'token errado não mostra nada');
  perform teste.espera_erro(format($q$ select public.aceitar_convite(%L) $q$, teste.valor('t_helena')), 'permission denied');
end $$;
reset role;

set role authenticated;
select teste.como('bruno');
do $$
begin
  perform teste.espera_erro(format($q$ select public.aceitar_convite(%L) $q$, teste.valor('t_helena')), 'outro_email');
  perform teste.espera_erro($q$ select public.aceitar_convite('token-errado') $q$, 'convite_invalido');
end $$;

select teste.como('helena');
do $$
begin
  perform teste.igual(public.aceitar_convite(teste.valor('t_helena')), teste.valor('norte')::uuid, 'aceitar entra na empresa');
  perform teste.igual(public.aceitar_convite(teste.valor('t_helena')), teste.valor('norte')::uuid,
    'segundo clique no link segue para a empresa');
  -- Isolamento: Helena está na Norte e não na Aurora, do mesmo espaço.
  perform teste.igual((select count(*) from public.empresas)::int, 1, 'Helena vê só a Norte');
  perform teste.igual((select count(*) from public.membros where empresa_id = teste.valor('aurora')::uuid)::int, 0,
    'Helena não vê a equipe da Aurora');
  perform teste.igual((select count(*) from public.eventos where empresa_id = teste.valor('aurora')::uuid)::int, 0,
    'Helena não vê eventos da Aurora');
  perform teste.igual((select count(*) from public.eventos where empresa_id = teste.valor('norte')::uuid) > 0, true,
    'Administradora vê os eventos da Norte');
  perform teste.igual((public.eu() -> 'espacos' -> 0 ->> 'gerencia')::boolean, false, 'Administradora não gerencia o espaço');
  perform teste.espera_erro(format($q$ select public.criar_empresa(%L, 'Quarta') $q$, teste.valor('espaco')), 'sem_permissao');
  perform teste.igual((select count(*) from public.pessoas)::int, 2, 'Helena vê quem está na Norte com ela');
end $$;
reset role;

-- ─── Limite de pessoas (5 no Performance, e-mails únicos no espaço, convite pendente ocupa vaga) ─────────────

set role authenticated;
select teste.como('arthur');
do $$
declare v_aurora uuid := teste.valor('aurora')::uuid;
begin
  -- Arthur e Helena = 2. Helena na Aurora não ocupa vaga nova.
  perform public.convidar(v_aurora, 'helena@norte.com', 'membro');
  perform teste.guarda('t_bruno', public.convidar(v_aurora, 'bruno@aurora.com', 'membro'));     -- 3
  perform teste.guarda('t_carla', public.convidar(v_aurora, 'carla@aurora.com', 'membro'));     -- 4
  perform teste.guarda('t_diego', public.convidar(v_aurora, 'diego@aurora.com', 'membro'));     -- 5
  perform teste.espera_erro(format($q$ select public.convidar(%L, 'edu@aurora.com') $q$, v_aurora), 'limite_pessoas');
  -- Quem já ocupa vaga pode ser convidado para outra empresa do espaço.
  perform public.convidar(teste.valor('terceira')::uuid, 'diego@aurora.com', 'membro');

  perform public.cancelar_convite((select id from public.convites where email = 'diego@aurora.com' and empresa_id = v_aurora));
  perform teste.espera_erro(format($q$ select public.convidar(%L, 'edu@aurora.com') $q$, v_aurora), 'limite_pessoas');
  perform public.cancelar_convite((select id from public.convites where email = 'diego@aurora.com' and aceito_em is null
    and cancelado_em is null));
  perform teste.guarda('t_edu', public.convidar(v_aurora, 'edu@aurora.com', 'membro'));        -- vaga do Diego
  perform teste.espera_erro(format($q$ select public.cancelar_convite(%L) $q$,
    (select id from public.convites where email = 'diego@aurora.com' and empresa_id = v_aurora)), 'convite_encerrado');
end $$;
reset role;

-- ─── Convite vencido e reenviar ───────────────────────────────────────────────────────────────────────────────

update public.convites set enviado_em = now() - interval '8 days', expira_em = now() - interval '1 day' where email = 'carla@aurora.com';

set role authenticated;
select teste.como('carla');
do $$
begin
  perform teste.igual((select estado from public.ver_convite(teste.valor('t_carla'))), 'vencido', 'convite vencido');
  perform teste.espera_erro(format($q$ select public.aceitar_convite(%L) $q$, teste.valor('t_carla')), 'convite_vencido');
end $$;

select teste.como('arthur');
do $$
begin
  perform teste.guarda('t_carla2', public.reenviar_convite((select id from public.convites where email = 'carla@aurora.com')));
  perform teste.espera_erro(format($q$ select public.reenviar_convite(%L) $q$,
    (select id from public.convites where email = 'carla@aurora.com')), 'reenvio_recente');
end $$;

select teste.como('carla');
do $$
begin
  perform teste.igual((select count(*) from public.ver_convite(teste.valor('t_carla')))::int, 0, 'reenviar anula o link antigo');
  perform teste.igual(public.aceitar_convite(teste.valor('t_carla2')), teste.valor('aurora')::uuid, 'link novo vale');
end $$;
reset role;

-- ─── Membro × Administrador ───────────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('bruno');
do $$
declare v_aurora uuid := teste.valor('aurora')::uuid;
begin
  perform public.aceitar_convite(teste.valor('t_bruno'));
  perform teste.igual((select count(*) from public.membros where empresa_id = v_aurora)::int, 3, 'Membro vê a equipe');
  perform teste.igual((select count(*) from public.convites)::int, 0, 'Membro não vê convites');
  perform teste.igual((select count(*) from public.eventos)::int, 0, 'Membro não vê eventos');
  perform teste.espera_erro(format($q$ select public.convidar(%L, 'x@y.com') $q$, v_aurora), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.trocar_perfil(%L, %L, 'administrador') $q$, v_aurora, teste.id('bruno')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.remover_membro(%L, %L) $q$, v_aurora, teste.id('carla')), 'sem_permissao');
  update public.empresas set nome = 'Aurora do Bruno' where id = v_aurora;
end $$;

select teste.como('arthur');
do $$
declare v_aurora uuid := teste.valor('aurora')::uuid;
begin
  perform teste.igual((select nome from public.empresas where id = v_aurora), 'Clínica Aurora', 'Membro não edita a empresa');
  perform teste.espera_erro(format($q$ select public.trocar_perfil(%L, %L, 'membro') $q$, v_aurora, teste.id('arthur')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.remover_membro(%L, %L) $q$, v_aurora, teste.id('arthur')), 'sem_permissao');
  perform public.trocar_perfil(v_aurora, teste.id('bruno'), 'administrador');
  perform teste.igual((select perfil::text from public.membros where empresa_id = v_aurora and pessoa_id = teste.id('bruno')),
    'administrador', 'trocar perfil');
  perform public.remover_membro(v_aurora, teste.id('bruno'));
  perform teste.espera_erro(format($q$ select public.remover_membro(%L, %L) $q$, v_aurora, teste.id('bruno')), 'nao_e_membro');
  perform teste.igual((select count(*) from public.eventos where tipo = 'membro.removido')::int, 1, 'remoção registrada');
end $$;

select teste.como('bruno');
do $$
begin
  perform teste.igual((select count(*) from public.empresas)::int, 0, 'removido não vê mais a empresa');
end $$;
reset role;

-- ─── E-mail não confirmado não aceita convite ─────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
select teste.guarda('t_sem', public.convidar(teste.valor('norte')::uuid, 'semconfirmar@aurora.com', 'membro'));
select teste.como('semconfirmar');
do $$
begin
  perform teste.espera_erro(format($q$ select public.aceitar_convite(%L) $q$, teste.valor('t_sem')), 'outro_email');
end $$;
reset role;

-- ─── Troca de e-mail na conta acompanha a pessoa ──────────────────────────────────────────────────────────────

update auth.users set email = 'Carla.Dias@Aurora.com' where email = 'carla@aurora.com';
do $$
begin
  perform teste.igual((select email from public.pessoas where nome = 'Carla Dias'), 'carla.dias@aurora.com',
    'e-mail novo da conta chega à pessoa');
  perform teste.igual((select count(*) from interno.pessoas_no_plano(teste.valor('espaco')::uuid))::int, 5,
    'vagas: Arthur, Helena, Carla, Edu (pendente) e Sem Confirmar (pendente)');
end $$;

-- ─── Equipe (Configurações › Usuários e perfis) ──────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
declare v jsonb := public.equipe(teste.valor('aurora')::uuid);
begin
  perform teste.igual(jsonb_array_length(v -> 'membros'), 2, 'equipe da Aurora: Arthur e Carla');
  perform teste.igual((v -> 'membros' -> 0 ->> 'voce')::boolean, true, 'a própria linha vem marcada');
  perform teste.igual((v -> 'membros' -> 0 ->> 'emOutraEmpresa')::boolean, true, 'Arthur segue em outra empresa do espaço');
  perform teste.igual(jsonb_array_length(v -> 'convites'), 2, 'Administrador vê os convites pendentes (Helena e Edu)');
  perform teste.igual((v -> 'vagas' ->> 'pessoas')::int, 5, 'vagas: 5 pessoas no plano');
  perform teste.igual((v -> 'vagas' ->> 'limitePessoas')::int, 5, 'limite do Performance');
  perform teste.igual((v -> 'vagas' ->> 'empresas')::int, 3, 'vagas: 3 empresas');
end $$;

-- O e-mail da Carla mudou no teste anterior (carla.dias@aurora.com).
select teste.como('carla.dias');
do $$
declare v jsonb := public.equipe(teste.valor('aurora')::uuid);
begin
  perform teste.igual(jsonb_array_length(v -> 'membros'), 2, 'Membro vê a equipe');
  perform teste.igual(jsonb_array_length(v -> 'convites'), 0, 'Membro não vê convites');
  perform teste.espera_erro(format($q$ select public.equipe(%L) $q$, teste.valor('norte')), 'sem_permissao');
end $$;
reset role;

\echo 'fundação: todos os testes passaram'
