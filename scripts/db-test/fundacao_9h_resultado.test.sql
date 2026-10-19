-- Testes do resultado relevante para a conta (supabase/migrations/*_resultado_da_conta.sql · PD-097). Usa a conexão da
-- Norte (fundacao_2_fontes.test.sql) com uma campanha de mensagens que gasta mais que o resto nos últimos 30 dias.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

do $$
declare
  v_cx uuid := teste.valor('conexao_norte')::uuid;
  v_conta text := (select conta_id from public.conexoes where id = teste.valor('conexao_norte')::uuid);
begin
  perform teste.guarda('estado_norte', (select estado::text from public.conexoes where id = v_cx));
  update public.conexoes set estado = 'ativa' where id = v_cx;
  insert into public.midia_entidades (conexao_id, conta_id, nivel, id_externo, pai_externo, nome, status, objetivo) values
    (v_cx, v_conta, 'campanha', 'c9h', null, 'WhatsApp', 'ACTIVE', 'OUTCOME_ENGAGEMENT'),
    (v_cx, v_conta, 'conjunto', 's9h', 'c9h', 'Fortaleza', 'ACTIVE', 'CONVERSATIONS');
  insert into public.midia_dias (conexao_id, conta_id, campanha_id, conjunto_id, anuncio_id, dia, investimento, impressoes, cliques, cliques_no_link, acoes, valores)
  values (v_cx, v_conta, 'c9h', 's9h', 'a9h', current_date - 1, 1000000, 100000, 2000, 1500,
          '{"onsite_conversion.messaging_conversation_started_7d": 50, "omni_purchase": 1}', '{}');

  perform teste.igual(interno.acao_do_resultado('conversa'), 'onsite_conversion.messaging_conversation_started_7d', 'conversa conta conversas iniciadas');
  perform teste.igual(interno.vocabulario_da_conta(v_cx), 'conversa', 'a conta otimiza conversas (pelo investimento)');
  update public.conexoes set revisada_em = now() - interval '2 days' where id = v_cx;
  perform teste.igual(interno.ajustar_vocabulario(teste.valor('norte')::uuid), true, 'no automático, ajusta');
  perform teste.igual((select revisada_em > now() - interval '1 minute' from public.conexoes where id = v_cx), true,
    'e pede Insights novos (a conexão conta como revisada agora)');
  perform teste.igual((select vocabulario from public.empresas where id = teste.valor('norte')::uuid), 'conversa', 'e a empresa passa a contar conversas');
  perform teste.igual((select count(*) from public.eventos where empresa_id = teste.valor('norte')::uuid and tipo = 'empresa.resultado_automatico')::int, 1,
    'com o evento');
  perform teste.igual(interno.ajustar_vocabulario(teste.valor('norte')::uuid), false, 'de novo, nada muda');
end $$;

set role authenticated;
select teste.como('arthur');
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
  v jsonb;
begin
  perform teste.igual((select resultado from public.midia_dias_da_empresa(v_norte, current_date - 1, current_date - 1, 'c9h')), 50::numeric,
    'o resultado lido pela tela são as conversas');
  v := public.contexto_da_empresa(v_norte);
  perform teste.igual(v ->> 'vocabularioAutomatico', 'true', 'o contexto diz que é automático');

  v := public.salvar_empresa(v_norte, '{"vocabulario": "venda"}');
  perform teste.igual(v ->> 'vocabulario' || ' ' || (v ->> 'vocabularioAutomatico'), 'venda false', 'escolher à mão desliga o automático');
  perform teste.igual((select resultado from public.midia_dias_da_empresa(v_norte, current_date - 1, current_date - 1, 'c9h')), 1::numeric, 'e conta compras');

  v := public.salvar_empresa(v_norte, '{"vocabulario": "automatico"}');
  perform teste.igual(v ->> 'vocabulario' || ' ' || (v ->> 'vocabularioAutomatico'), 'conversa true', 'voltar ao automático aplica o que a conta otimiza');
  perform teste.espera_erro(format($q$ select public.salvar_empresa(%L, '{"vocabulario": "outro"}') $q$, v_norte), 'dados_invalidos');
end $$;
reset role;

-- A meta de otimização do conjunto vale mais que o objetivo da campanha: conversão de compra no pixel é venda.
do $$
declare v_cx uuid := teste.valor('conexao_norte')::uuid;
begin
  update public.midia_entidades set objetivo = 'OFFSITE_CONVERSIONS:PURCHASE' where conexao_id = v_cx and id_externo = 's9h';
  perform teste.igual(interno.vocabulario_da_conta(v_cx), 'venda', 'pixel de compra no conjunto: venda');
  update public.midia_entidades set objetivo = 'LEAD_GENERATION' where conexao_id = v_cx and id_externo = 's9h';
  perform teste.igual(interno.vocabulario_da_conta(v_cx), 'lead', 'formulário de cadastro: lead');
  -- Sem meta no conjunto, campanha de leads que só gera conversa é de conversa.
  update public.midia_entidades set objetivo = null where conexao_id = v_cx and id_externo = 's9h';
  update public.midia_entidades set objetivo = 'OUTCOME_LEADS' where conexao_id = v_cx and id_externo = 'c9h';
  perform teste.igual(interno.vocabulario_da_conta(v_cx), 'conversa', 'campanha de leads pelo WhatsApp: conversa');
  -- Campanha de tráfego não decide nada; sobra a de vendas da Norte.
  update public.midia_entidades set objetivo = 'OUTCOME_TRAFFIC' where conexao_id = v_cx and id_externo = 'c9h';
  perform teste.igual(coalesce(interno.vocabulario_da_conta(v_cx), 'nenhum') <> 'conversa', true, 'tráfego não decide');
end $$;

delete from public.midia_dias where conexao_id = teste.valor('conexao_norte')::uuid and campanha_id = 'c9h';
delete from public.midia_entidades where conexao_id = teste.valor('conexao_norte')::uuid and id_externo in ('c9h', 's9h');
update public.empresas set vocabulario = 'venda', vocabulario_automatico = true where id = teste.valor('norte')::uuid;
update public.conexoes set estado = teste.valor('estado_norte')::public.estado_da_conexao where id = teste.valor('conexao_norte')::uuid;

\echo 'resultado da conta: todos os testes passaram'
