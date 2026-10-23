-- Testes da onda 0 do Monitor de GEO/AEO (supabase/migrations/*_geo_onda_0.sql · PD-221 a PD-223): a fonte da
-- plataforma parada e de volta, o "Rodar agora" recusado com ela parada, a marca da empresa com o domínio do site e o
-- nome que segue a empresa, os concorrentes do Mercado no monitor (até 10, e o tirado não volta), e o aviso "geo" da
-- coleta pronta. Continua o estado das suítes da fundação (Arthur administra a Norte). Apaga o que gravou no fim.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- ─── Fonte parada ────────────────────────────────────────────────────────────────────────────────────────────

set role service_role;
do $$
begin
  perform teste.igual(public.geo_fonte_parada('dataforseo'), null::jsonb, 'sem parada no começo');
  perform teste.igual(public.geo_fonte_parou('dataforseo', '40104'), true, 'acabou de parar: avisa o time');
  perform teste.igual(public.geo_fonte_parou('dataforseo', '40104'), false, 'já parada: não avisa de novo');
  perform teste.igual(public.geo_fonte_parada('dataforseo') ->> 'motivo', '40104', 'com o motivo');
end $$;
reset role;

update public.empresas set site = null where id = teste.valor('norte')::uuid;
insert into public.geo_perguntas (empresa_id, texto, origem) values (teste.valor('norte')::uuid, 'Qual a melhor loja de roupas do sul?', 'propria');

set role authenticated;
select teste.como('arthur');
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
  v jsonb;
begin
  v := public.geo_da_empresa(v_norte);
  perform teste.igual(v -> 'fonteParada' ->> 'motivo', '40104', 'a tela lê a parada');
  perform teste.espera_erro(format($q$ select public.geo_pedir_rodada(%L) $q$, v_norte), 'coleta_parada');
end $$;
reset role;

set role service_role;
do $$
begin
  perform public.geo_fonte_voltou('dataforseo');
  perform teste.igual(public.geo_fonte_parada('dataforseo'), null::jsonb, 'voltou');
  perform teste.igual(public.geo_fonte_parou('dataforseo', '40200'), true, 'parar de novo avisa de novo');
  perform public.geo_fonte_voltou('dataforseo');
end $$;
reset role;

-- ─── Marcas do dossiê e do Mercado ───────────────────────────────────────────────────────────────────────────

-- A marca da empresa nasce sem domínio (site vazio); com o site, a leitura preenche.
set role authenticated;
select teste.como('arthur');
select public.geo_da_empresa(teste.valor('norte')::uuid);
reset role;
update public.empresas set site = 'https://loja.norte.com.br/' where id = teste.valor('norte')::uuid;
insert into public.concorrentes (empresa_id, dominio, nome, origem) values
  (teste.valor('norte')::uuid, 'rival.com.br', 'Rival', 'manual'),
  (teste.valor('norte')::uuid, 'outra.com.br', 'Outra Loja', 'sugerido');

set role authenticated;
select teste.como('arthur');
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
  v jsonb;
  v_rival uuid;
begin
  v := public.geo_da_empresa(v_norte);
  perform teste.igual((select dominios from public.geo_marcas where empresa_id = v_norte and tipo = 'propria'), array['loja.norte.com.br'],
    'domínio do site da empresa');
  perform teste.igual((select count(*) from jsonb_array_elements(v -> 'marcas') m where (m ->> 'doMercado')::boolean)::int, 2,
    'os dois concorrentes do Mercado entram');
  v_rival := (select id from public.geo_marcas where empresa_id = v_norte and nome = 'Rival');
  perform public.geo_excluir_marca(v_rival);
  perform public.geo_da_empresa(v_norte);
  perform teste.igual((select count(*) from public.geo_marcas where empresa_id = v_norte and tipo = 'concorrente')::int, 1,
    'tirado do monitor não volta');
  perform teste.igual((select count(*) from public.concorrentes where empresa_id = v_norte)::int, 2, 'no Mercado continua');
end $$;
reset role;

-- Excluir no Mercado tira do monitor.
delete from public.concorrentes where empresa_id = teste.valor('norte')::uuid and dominio = 'outra.com.br';
do $$
begin
  perform teste.igual((select count(*) from public.geo_marcas where empresa_id = teste.valor('norte')::uuid and tipo = 'concorrente')::int, 0,
    'excluído no Mercado sai do monitor');
end $$;

-- Com 10 concorrentes no monitor, o do Mercado não entra.
insert into public.geo_marcas (empresa_id, tipo, nome)
  select teste.valor('norte')::uuid, 'concorrente', 'Marca ' || i from generate_series(1, 10) i;
insert into public.concorrentes (empresa_id, dominio, nome, origem) values (teste.valor('norte')::uuid, 'decima.com.br', 'Décima Primeira', 'manual');
set role authenticated;
select teste.como('arthur');
select public.geo_da_empresa(teste.valor('norte')::uuid);
reset role;
do $$
begin
  perform teste.igual((select count(*) from public.geo_marcas where empresa_id = teste.valor('norte')::uuid and tipo = 'concorrente')::int, 10,
    'o limite de 10 vale para o Mercado');
end $$;
delete from public.geo_marcas where empresa_id = teste.valor('norte')::uuid and tipo = 'concorrente';

-- Renomear a empresa renomeia a marca que tinha o nome antigo; a marca editada fica como está.
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
  v_antigo text := (select nome from public.empresas where id = teste.valor('norte')::uuid);
begin
  update public.geo_marcas set nome = v_antigo where empresa_id = v_norte and tipo = 'propria';
  update public.empresas set nome = 'Norte Moda' where id = v_norte;
  perform teste.igual((select nome from public.geo_marcas where empresa_id = v_norte and tipo = 'propria'), 'Norte Moda', 'segue a empresa');
  update public.geo_marcas set nome = 'Norte Oficial' where empresa_id = v_norte and tipo = 'propria';
  update public.empresas set nome = 'Norte Loja' where id = v_norte;
  perform teste.igual((select nome from public.geo_marcas where empresa_id = v_norte and tipo = 'propria'), 'Norte Oficial', 'editada fica');
  update public.empresas set nome = v_antigo where id = v_norte;
end $$;

-- ─── Sino: a coleta pronta ───────────────────────────────────────────────────────────────────────────────────

do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
  v_rodada uuid;
  v_pergunta uuid := (select id from public.geo_perguntas where empresa_id = teste.valor('norte')::uuid limit 1);
  v_membros integer := (select count(*) from public.membros where empresa_id = teste.valor('norte')::uuid);
begin
  insert into public.geo_rodadas (empresa_id, por, estado) values (v_norte, 'agenda', 'analisando') returning id into v_rodada;
  insert into public.geo_respostas (rodada_id, empresa_id, pergunta_id, pergunta, motor, estado)
    values (v_rodada, v_norte, v_pergunta, 'Qual a melhor loja de roupas do sul?', 'chatgpt', 'extraida'),
           (v_rodada, v_norte, v_pergunta, 'Qual a melhor loja de roupas do sul?', 'gemini', 'erro');
  perform teste.guarda('geo_rodada_0', v_rodada::text);
end $$;
set role service_role;
select public.geo_concluir_rodada(teste.valor('geo_rodada_0')::uuid, null, 0);
reset role;
do $$
declare
  v_membros integer := (select count(*) from public.membros where empresa_id = teste.valor('norte')::uuid);
begin
  perform teste.igual((select count(*) from public.notificacoes where tipo = 'geo' and chave = 'geo:' || teste.valor('geo_rodada_0'))::int, v_membros,
    'um aviso por membro');
  perform teste.igual((select texto from public.notificacoes where chave = 'geo:' || teste.valor('geo_rodada_0') limit 1), '1 resposta de 1 IA.', 'o texto do aviso');
  perform teste.igual((select estado from public.geo_rodadas where id = teste.valor('geo_rodada_0')::uuid), 'pronta', 'rodada pronta');
end $$;
-- Concluir de novo não duplica (a rodada já não está analisando).
set role service_role;
select public.geo_concluir_rodada(teste.valor('geo_rodada_0')::uuid, null, 0);
reset role;

-- Rodada que termina sem resposta não avisa no sino.
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
  v_rodada uuid;
begin
  insert into public.geo_rodadas (empresa_id, por, estado) values (v_norte, 'agenda', 'analisando') returning id into v_rodada;
  perform teste.guarda('geo_rodada_1', v_rodada::text);
end $$;
set role service_role;
select public.geo_concluir_rodada(teste.valor('geo_rodada_1')::uuid, null, 0);
reset role;
do $$
declare
  v_membros integer := (select count(*) from public.membros where empresa_id = teste.valor('norte')::uuid);
begin
  perform teste.igual((select count(*) from public.notificacoes where chave = 'geo:' || teste.valor('geo_rodada_1'))::int, 0, 'coleta sem resposta não avisa');
  perform teste.igual((select count(*) from public.notificacoes where chave = 'geo:' || teste.valor('geo_rodada_0'))::int, v_membros, 'concluir de novo não duplica');
end $$;

-- A leitura conta as respostas que falharam em cada rodada; o tipo "geo" entra nas preferências.
set role authenticated;
select teste.como('arthur');
do $$
declare
  v jsonb := public.geo_da_empresa(teste.valor('norte')::uuid);
begin
  perform teste.igual((select (r ->> 'falhas')::int from jsonb_array_elements(v -> 'rodadas') r where r ->> 'id' = teste.valor('geo_rodada_0')), 1,
    'uma resposta falhou na rodada');
  perform teste.igual((public.preferencias_de_notificacao() -> -1 ->> 'tipo'), 'geo', 'geo por último nas preferências');
  perform public.salvar_preferencia('geo', false);
  perform teste.igual((public.preferencias_de_notificacao() -> -1 ->> 'noApp')::boolean, false, 'desliga o aviso do GEO');
  perform public.salvar_preferencia('geo', true);
end $$;
reset role;

-- ─── Limpeza ─────────────────────────────────────────────────────────────────────────────────────────────────

delete from public.notificacoes where tipo = 'geo';
delete from public.geo_rodadas where empresa_id = teste.valor('norte')::uuid;
delete from public.geo_perguntas where empresa_id = teste.valor('norte')::uuid;
delete from public.geo_marcas_dispensadas where empresa_id = teste.valor('norte')::uuid;
delete from public.geo_marcas where empresa_id = teste.valor('norte')::uuid;
delete from public.geo_monitores where empresa_id = teste.valor('norte')::uuid;
delete from public.concorrentes where empresa_id = teste.valor('norte')::uuid;
delete from public.preferencias_de_notificacao where tipo = 'geo';
delete from interno.fontes_da_plataforma;

\echo 'monitor de GEO, onda 0: todos os testes passaram'
