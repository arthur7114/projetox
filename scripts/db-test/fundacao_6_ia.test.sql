-- Testes da IA na empresa real (supabase/migrations/*_ia.sql · PD-084). Continua o estado de fundacao_5_achados.test.sql:
-- o espaço do Arthur (plano Performance, 300 créditos por mês) com a Norte (Arthur e Helena) e a Aurora (Carla Dias),
-- a conexão da Norte ativa com 20 dias da campanha c1 e os achados D da c1 abertos.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- ─── Créditos: franquia do mês, consumo, sem saldo ────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
declare v jsonb := public.creditos_do_espaco(teste.valor('espaco')::uuid);
begin
  perform teste.igual((v #>> '{saldo,total}')::int, 300, 'espaço novo: a franquia inteira do plano');
  perform teste.igual((v #>> '{saldo,comprado}')::int, 0, 'nada comprado');
  perform teste.igual((v ->> 'gerencia')::boolean, true, 'quem criou gerencia');
  perform teste.igual((select count(*) from jsonb_array_elements(v -> 'historico') x where x ->> 'tipo' = 'franquia')::int, 1,
    'histórico: a franquia do mês');
  perform teste.igual(public.cobrar_resposta(teste.valor('norte')::uuid, 'Por que o CPA subiu?'), 299, 'a resposta com dado gasta 1');
  perform teste.igual((public.contexto_da_pergunta(teste.valor('norte')::uuid) ->> 'saldo')::int, 299, 'a pergunta lê o saldo');
  perform teste.igual(public.contexto_da_pergunta(teste.valor('norte')::uuid) #>> '{conta,nome}', (select conta_nome from public.conexoes where id = teste.valor('conexao_norte')::uuid),
    'a pergunta lê a conta da Meta Ads');
end $$;
select teste.como('carla.dias');
do $$
declare v jsonb;
begin
  -- Membro da Aurora gasta do mesmo saldo (é do espaço) e lê os créditos, sem gerenciar.
  perform public.cobrar_resposta(teste.valor('aurora')::uuid, 'Quantos leads?');
  v := public.creditos_do_espaco(teste.valor('espaco')::uuid);
  perform teste.igual((v #>> '{saldo,total}')::int, 298, 'um saldo para as empresas do espaço');
  perform teste.igual((v #>> '{saldo,usadosNoMes}')::int, 2, 'usados no mês');
  perform teste.igual((v -> 'porEmpresa' -> 0 ->> 'creditos')::int, 1, 'consumo por empresa');
  perform teste.igual(jsonb_array_length(v -> 'porPessoa'), 2, 'consumo por pessoa');
  perform teste.igual((v ->> 'gerencia')::boolean, false, 'Membro não gerencia');
  perform teste.espera_erro(format($q$ select public.pedir_creditos(%L, 100) $q$, teste.valor('espaco')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.cobrar_resposta(%L, 'x') $q$, teste.valor('norte')), 'sem_permissao');
  perform teste.espera_erro('select * from public.creditos', 'permission denied');
end $$;
select teste.como('fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.creditos_do_espaco(%L) $q$, teste.valor('espaco')), 'sem_permissao');
end $$;
reset role;

-- Franquia que sobra não passa de mês; o que um mês gasta além dela sai do comprado.
insert into public.creditos (espaco_id, tipo, quantidade, funcionalidade, titulo, em)
  values (teste.valor('espaco')::uuid, 'consumo', -320, 'perguntar', 'mês passado', now() - interval '1 month'),
         (teste.valor('espaco')::uuid, 'recarga', 100, null, 'Pacote de 100 créditos', now() - interval '1 month');
do $$
declare s record;
begin
  select * into s from interno.saldo_do_espaco(teste.valor('espaco')::uuid);
  perform teste.igual(s.comprado, 80, 'mês passado gastou 20 além da franquia: sobram 80 dos 100 comprados');
  perform teste.igual(s.franquia_restante, 298, 'a franquia deste mês é nova');
  perform teste.igual(s.total, 378, 'total: franquia restante + comprado');
end $$;

-- Sem saldo, a resposta não é cobrada e nada é gravado.
insert into public.creditos (espaco_id, tipo, quantidade, titulo) values (teste.valor('espaco')::uuid, 'ajuste', -378, 'Ajuste de saldo');
set role authenticated;
select teste.como('helena');
do $$
begin
  perform teste.espera_erro(format($q$ select public.cobrar_resposta(%L, 'x') $q$, teste.valor('norte')), 'sem_saldo');
  perform teste.igual((public.contexto_da_pergunta(teste.valor('norte')::uuid) ->> 'saldo')::int, 0, 'saldo zero');
end $$;
reset role;
delete from public.creditos where titulo = 'Ajuste de saldo';

-- Comprar créditos: pedido de quem gerencia, um pendente por vez; o time lança a recarga.
set role authenticated;
select teste.como('arthur');
do $$
begin
  perform teste.espera_erro(format($q$ select public.pedir_creditos(%L, 250) $q$, teste.valor('espaco')), 'dados_invalidos');
  perform teste.guarda('pedido', public.pedir_creditos(teste.valor('espaco')::uuid, 300)::text);
  perform teste.espera_erro(format($q$ select public.pedir_creditos(%L, 100) $q$, teste.valor('espaco')), 'pedido_pendente');
  perform teste.igual((public.creditos_do_espaco(teste.valor('espaco')::uuid) #>> '{pedido,valor}')::numeric, 135::numeric, 'o pedido com o preço do pacote');
end $$;
reset role;
select interno.lancar_recarga(teste.valor('pedido')::uuid);
set role authenticated;
select teste.como('arthur');
do $$
declare v jsonb := public.creditos_do_espaco(teste.valor('espaco')::uuid);
begin
  perform teste.igual(v -> 'pedido', 'null'::jsonb, 'lançado: sem pedido pendente');
  perform teste.igual((v #>> '{saldo,total}')::int, 678, 'a recarga entra no saldo');
  perform teste.igual((select (x ->> 'valor')::numeric from jsonb_array_elements(v -> 'historico') x where x ->> 'tipo' = 'recarga' and x ->> 'titulo' = 'Pacote de 300 créditos'),
    135::numeric, 'histórico: a recarga com o valor pago');
end $$;
reset role;

-- ─── Conversas: de quem perguntou ─────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
begin
  perform public.gravar_conversa('conversa-teste-1', teste.valor('norte')::uuid, 'Por que o CPA subiu?', '{"scope": "Desempenho"}', 'Últimos 7 dias',
    '[{"id": "m1", "role": "user", "parts": [{"type": "text", "text": "Por que o CPA subiu?"}]}, {"id": "m2", "role": "assistant", "parts": []}]');
  perform teste.igual(jsonb_array_length(public.conversas_da_empresa(teste.valor('norte')::uuid)), 1, 'a conversa aparece na lista');
  perform teste.igual(jsonb_array_length(public.conversa('conversa-teste-1') -> 'mensagens'), 2, 'e abre com as mensagens');
  perform public.gravar_conversa('conversa-teste-1', teste.valor('norte')::uuid, 'Por que o CPA subiu?', '{"scope": "Desempenho"}', 'Últimos 7 dias',
    '[{"id": "m1", "role": "user", "parts": []}, {"id": "m2", "role": "assistant", "parts": [], "metadata": {"feedback": "util"}}]');
  perform teste.igual(public.conversa('conversa-teste-1') #>> '{mensagens,1,metadata,feedback}', 'util', 'a tela grava o Útil na conversa');
  perform teste.espera_erro(format($q$ select public.gravar_conversa('conversa-teste-1', %L, 'x', '{}', 'x', '[]') $q$, teste.valor('aurora')),
    'nao_encontrado');
  perform teste.espera_erro('select * from public.conversas', 'permission denied');
end $$;
select teste.como('helena');
do $$
begin
  -- Helena é da Norte, mas a conversa é do Arthur (Q88 A).
  perform teste.igual(jsonb_array_length(public.conversas_da_empresa(teste.valor('norte')::uuid)), 0, 'outra pessoa não vê a conversa');
  perform teste.igual(public.conversa('conversa-teste-1'), null::jsonb, 'nem abre');
  perform teste.espera_erro(format($q$ select public.gravar_conversa('conversa-teste-1', %L, 'x', '{}', 'x', '[]') $q$, teste.valor('norte')),
    'nao_encontrado');
end $$;
reset role;

-- ─── Job: leitura do achado e Insights (só a chave secreta) ───────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
begin
  perform teste.espera_erro('select * from public.ia_achados_para_ler(10)', 'permission denied');
  perform teste.espera_erro(format($q$ select public.ia_gravar_leitura(%L, '{"interpretacao": "x"}') $q$, (teste.achado('D2', 'c1', 'cpl')).id),
    'permission denied');
  perform teste.espera_erro(format($q$ select public.ia_registrar_uso(%L, null, 'perguntar', 'x', 1, 1, 0, 0, 1, 0, 0) $q$, teste.valor('norte')),
    'permission denied');
  perform teste.igual(public.insights_da_empresa(teste.valor('norte')::uuid), null::jsonb, 'sem Insights antes do primeiro');
end $$;
reset role;

set role service_role;
select teste.como_job();
do $$
declare v jsonb;
begin
  perform teste.igual((select count(*) from public.ia_achados_para_ler(50) x where x.achado = (teste.achado('D2', 'c1', 'cpl')).id)::int, 1,
    'o achado de Precisa de ação aguarda a leitura');
  v := public.ia_contexto_do_achado((teste.achado('D2', 'c1', 'cpl')).id);
  perform teste.igual(v #>> '{achado,titulo}', 'CPA +100% na Prospecção BR', 'o contexto traz o achado');
  perform teste.igual(jsonb_array_length(v -> 'serie'), 14, 'a série dos 14 dias que a regra leu');
  perform teste.igual(v #>> '{detalhe,nivel}', 'conjunto', 'achado de campanha: o detalhe é por conjunto');
  perform teste.igual((v #>> '{detalhe,atual,0,investimento}')::numeric, 1400::numeric, 'o conjunto nos últimos 7 dias');
  perform public.ia_gravar_leitura((teste.achado('D2', 'c1', 'cpl')).id,
    '{"interpretacao": "O CPM dobrou com o mesmo CTR.", "hipotese": "Leilão mais caro.", "recomendacao": "Segurar o orçamento."}');
  perform teste.igual((select count(*) from public.ia_achados_para_ler(50) x where x.achado = (teste.achado('D2', 'c1', 'cpl')).id)::int, 0,
    'com leitura, sai da fila');

  perform teste.igual((select count(*) from public.ia_empresas_para_insights(10) x where x.empresa = teste.valor('norte')::uuid)::int, 1,
    'a Norte aguarda os Insights');
  v := public.ia_contexto_da_empresa(teste.valor('norte')::uuid);
  perform teste.igual((v #>> '{semana,total,investimento}')::numeric, 1400::numeric, 'Insights leem a semana');
  perform teste.igual((v #>> '{semanaAnterior,total,investimento}')::numeric, 700::numeric, 'e a semana anterior');
  perform public.ia_gravar_insights(teste.valor('norte')::uuid,
    '[{"grupo": "bem", "titulo": "CTR estável", "dado": "CTR 1,5% nas duas semanas", "nivel": "conta"}]', teste.hoje() - 1);
  perform teste.igual((select count(*) from public.ia_empresas_para_insights(10) x where x.empresa = teste.valor('norte')::uuid)::int, 0,
    'escritos: só depois da próxima revisão');
  perform public.ia_registrar_uso(teste.valor('norte')::uuid, null, 'leitura', 'claude-opus-5-5', 1, 1200, 0, 0, 300, 0.0108, 0);
end $$;
reset role;
do $$
begin
  perform teste.igual((select count(*) from interno.uso_da_ia)::int, 1, 'uso registrado');
  perform teste.igual((select custo_usd from interno.custo_da_ia where funcionalidade = 'leitura'), 0.0108::numeric, 'o resumo do custo');
end $$;

set role authenticated;
select teste.como('helena');
do $$
declare v jsonb := public.achados_da_empresa(teste.valor('norte')::uuid);
begin
  perform teste.igual((select x #>> '{leitura,hipotese}' from jsonb_array_elements(v) x where x ->> 'regra' = 'D2' and x ->> 'entidadeId' = 'c1' and x ->> 'metrica' = 'cpl' and x ->> 'estado' <> 'resolvido'),
    'Leilão mais caro.', 'a tela lê a leitura do achado');
  perform teste.igual(public.insights_da_empresa(teste.valor('norte')::uuid) #>> '{itens,0,titulo}', 'CTR estável', 'e os Insights');
end $$;
select teste.como('carla.dias');
do $$
begin
  perform teste.espera_erro(format($q$ select public.insights_da_empresa(%L) $q$, teste.valor('norte')), 'sem_permissao');
end $$;
reset role;

\echo 'ia: todos os testes passaram'
