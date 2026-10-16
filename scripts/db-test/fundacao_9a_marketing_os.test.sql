-- Testes do Marketing OS de verdade (supabase/migrations/*_marketing_os.sql · PD-090 · PD-085 · PD-062): o contexto do
-- agente, a barra lateral de conversas (lista, busca, renomear, fixar, excluir) e a proposta anotada no achado.
-- Usa o estado das suítes da fundação (a Norte com Arthur e Helena, Administradores; a Carla Dias fora da Norte; a pessoa
-- "fora" sem espaço) e só entidades próprias (conversas "mos-*", achados "mos-*"): as asserções são relativas, para
-- valer com outras suítes rodando antes desta.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- Posição de uma conversa na lista da barra (0 = topo); nula quando não está.
create function teste.posicao(p_lista jsonb, p_id text) returns integer
language sql immutable as $$
  select (x.n - 1)::integer from jsonb_array_elements(p_lista) with ordinality as x(c, n) where x.c ->> 'id' = p_id
$$;
grant execute on function teste.posicao(jsonb, text) to authenticated, service_role;

-- ─── Contexto do agente ──────────────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
declare v jsonb := public.contexto_do_marketing_os(teste.valor('norte')::uuid, 'mos-conversa-1');
begin
  perform teste.igual((v -> 'pessoa' ->> 'id')::uuid, teste.id('arthur'), 'o contexto traz quem conversa');
  perform teste.igual(v -> 'empresa' ->> 'vocabulario' is not null, true, 'e o vocabulário da empresa');
  perform teste.igual(v -> 'empresa' ? 'publico', true, 'com o contexto da empresa (público, ofertas, canais, objetivos)');
  perform teste.igual(jsonb_typeof(v -> 'saldo'), 'number', 'o saldo do espaço');
  perform teste.igual(jsonb_typeof(v -> 'fontes'), 'array', 'as fontes ligadas');
  perform teste.igual(v -> 'conversa' ->> 'estado', 'nova', 'id livre: conversa nova');
  perform teste.igual(public.contexto_do_marketing_os(teste.valor('norte')::uuid) -> 'conversa' ->> 'estado', 'nova', 'sem id, também nova');
end $$;
select teste.como('fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.contexto_do_marketing_os(%L) $q$, teste.valor('norte')), 'sem_permissao');
end $$;
reset role;

-- ─── Conversas: gravar e listar ──────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
select public.gravar_conversa('mos-conversa-1', teste.valor('norte')::uuid, 'Onde estou desperdiçando orçamento?', '{}', '',
  '[{"id": "u1", "role": "user", "parts": [{"type": "text", "text": "Onde estou desperdiçando Orçamento na Black Friday?"}]}]', 'media-plan');
select public.gravar_conversa('mos-conversa-2', teste.valor('norte')::uuid, 'Plano do mês', '{}', '',
  '[{"id": "a1", "role": "assistant", "parts": [{"type": "data-deliverable", "data": {"agente": "media-plan", "custo": 8, "entrega": {"titulo": "Plano de mídia de outubro"}}}]}]',
  'media-plan');
do $$
declare
  v jsonb := public.conversas_com_agentes(teste.valor('norte')::uuid);
begin
  perform teste.igual(teste.posicao(v, 'mos-conversa-2') < teste.posicao(v, 'mos-conversa-1'), true, 'a mais recente vem antes');
  perform teste.igual((v -> teste.posicao(v, 'mos-conversa-1') ->> 'fixada')::boolean, false, 'nova conversa não está fixada');
  perform teste.igual(public.contexto_do_marketing_os(teste.valor('norte')::uuid, 'mos-conversa-1') -> 'conversa' ->> 'estado', 'minha', 'a conversa é dela');
  perform teste.igual(public.contexto_do_marketing_os(teste.valor('norte')::uuid, 'mos-conversa-1') -> 'conversa' ->> 'agente', 'media-plan', 'com o agente');
end $$;
select teste.como('helena');
do $$
begin
  perform teste.igual(teste.posicao(public.conversas_com_agentes(teste.valor('norte')::uuid), 'mos-conversa-1'), null::integer, 'outra pessoa não vê a conversa');
  perform teste.igual(public.contexto_do_marketing_os(teste.valor('norte')::uuid, 'mos-conversa-1') -> 'conversa' ->> 'estado', 'outra',
    'nem o agente nem o título: só que o id é de outra conversa');
  perform teste.igual(public.contexto_do_marketing_os(teste.valor('norte')::uuid, 'mos-conversa-1') -> 'conversa' ? 'titulo', false, 'sem vazar o título');
end $$;
reset role;

-- ─── Busca ───────────────────────────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
declare v jsonb;
begin
  v := public.conversas_com_agentes(teste.valor('norte')::uuid, 'orcamento na black');
  perform teste.igual(teste.posicao(v, 'mos-conversa-1') is not null, true, 'acha pelo texto da mensagem, sem acento e sem maiúscula');
  perform teste.igual(teste.posicao(v, 'mos-conversa-2'), null::integer, 'e só ela');
  v := public.conversas_com_agentes(teste.valor('norte')::uuid, 'Plano de mídia de outubro');
  perform teste.igual(teste.posicao(v, 'mos-conversa-2') is not null, true, 'acha pelo título da entrega');
  v := public.conversas_com_agentes(teste.valor('norte')::uuid, 'plano do');
  perform teste.igual(teste.posicao(v, 'mos-conversa-2') is not null, true, 'acha pelo título da conversa');
  v := public.conversas_com_agentes(teste.valor('norte')::uuid, '%');
  perform teste.igual(teste.posicao(v, 'mos-conversa-1'), null::integer, '% digitado vale como letra, não como curinga');
  v := public.conversas_com_agentes(teste.valor('norte')::uuid, '   ');
  perform teste.igual(teste.posicao(v, 'mos-conversa-1') is not null and teste.posicao(v, 'mos-conversa-2') is not null, true, 'busca vazia lista tudo');
  perform teste.igual(jsonb_array_length(public.conversas_com_agentes(teste.valor('norte')::uuid, null, 1)), 1, 'com limite');
end $$;
reset role;

-- ─── Renomear e fixar ────────────────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
declare v_antes timestamptz := (public.conversa('mos-conversa-1') ->> 'atualizadaEm')::timestamptz;
begin
  perform public.renomear_conversa('mos-conversa-1', '  Desperdício   na Black Friday ');
  perform teste.igual(public.conversa('mos-conversa-1') ->> 'titulo', 'Desperdício na Black Friday', 'a dona renomeia (espaços aparados)');
  perform teste.igual((public.conversa('mos-conversa-1') ->> 'atualizadaEm')::timestamptz, v_antes, 'renomear não mexe na ordem da barra');
  perform teste.espera_erro($q$ select public.renomear_conversa('mos-conversa-1', '   ') $q$, 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.renomear_conversa('mos-conversa-1', %L) $q$, repeat('x', 121)), 'dados_invalidos');
  perform teste.espera_erro($q$ select public.renomear_conversa('mos-nao-existe', 'x') $q$, 'nao_encontrado');

  perform public.fixar_conversa('mos-conversa-1', true);
  perform teste.igual((public.conversa('mos-conversa-1') ->> 'fixada')::boolean, true, 'a dona fixa');
  perform teste.igual(teste.posicao(public.conversas_com_agentes(teste.valor('norte')::uuid), 'mos-conversa-1')
                      < teste.posicao(public.conversas_com_agentes(teste.valor('norte')::uuid), 'mos-conversa-2'), true, 'a fixada vai para o topo');
  perform teste.espera_erro($q$ select public.fixar_conversa('mos-conversa-1', null) $q$, 'dados_invalidos');
end $$;
-- Uma resposta nova (gravar de novo) não solta a fixada nem troca o título que a pessoa deu.
select public.gravar_conversa('mos-conversa-1', teste.valor('norte')::uuid, 'Título gerado depois', '{}', '',
  '[{"id": "u1", "role": "user", "parts": [{"type": "text", "text": "Onde estou desperdiçando Orçamento na Black Friday?"}]}, {"id": "a1", "role": "assistant", "parts": [{"type": "text", "text": "Vou analisar."}]}]',
  'media-plan');
do $$
begin
  perform teste.igual((public.conversa('mos-conversa-1') ->> 'fixada')::boolean, true, 'gravar de novo mantém fixada');
  perform teste.igual(public.conversa('mos-conversa-1') ->> 'titulo', 'Desperdício na Black Friday', 'e o título da pessoa');
end $$;
select teste.como('helena');
do $$
begin
  perform teste.espera_erro($q$ select public.renomear_conversa('mos-conversa-1', 'Minha agora') $q$, 'nao_encontrado');
  perform teste.espera_erro($q$ select public.fixar_conversa('mos-conversa-1', false) $q$, 'nao_encontrado');
  perform teste.espera_erro($q$ select public.excluir_conversa('mos-conversa-1') $q$, 'nao_encontrado');
end $$;
select teste.como('arthur');
do $$
begin
  perform teste.igual(public.conversa('mos-conversa-1') ->> 'titulo', 'Desperdício na Black Friday', 'outra pessoa não renomeou');
  perform public.fixar_conversa('mos-conversa-1', false);
  perform teste.igual((public.conversa('mos-conversa-1') ->> 'fixada')::boolean, false, 'soltar');
end $$;
reset role;

-- ─── Excluir ─────────────────────────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
declare
  v_anexo uuid := public.guardar_anexo(teste.valor('norte')::uuid, 'image/png', 'print.png', encode('print da conversa'::bytea, 'base64'));
  v_outro uuid := public.guardar_anexo(teste.valor('norte')::uuid, 'image/png', 'outro.png', encode('outro print'::bytea, 'base64'));
begin
  perform teste.guarda('mos_anexo', v_anexo::text);
  perform teste.guarda('mos_outro', v_outro::text);
  perform public.gravar_conversa('mos-conversa-3', teste.valor('norte')::uuid, 'Com print', '{}', '',
    jsonb_build_array(jsonb_build_object('id', 'u1', 'role', 'user', 'parts', jsonb_build_array(
      jsonb_build_object('type', 'file', 'mediaType', 'image/png', 'url', 'anexo:' || v_anexo),
      jsonb_build_object('type', 'text', 'text', 'O que esse print mostra?')))), 'creative');
end $$;
reset role;
select teste.guarda('mos_eventos', (select count(*)::text from public.eventos where tipo = 'conversa.excluida'));
set role authenticated;
select teste.como('arthur');
do $$
begin
  perform public.excluir_conversa('mos-conversa-3');
  perform teste.igual(public.conversa('mos-conversa-3'), null::jsonb, 'a dona exclui');
  perform teste.igual(public.anexo(teste.valor('mos_anexo')::uuid), null::jsonb, 'o print da conversa sai junto');
  perform teste.igual(public.anexo(teste.valor('mos_outro')::uuid) ->> 'nome', 'outro.png', 'o anexo de fora da conversa fica');
  perform teste.espera_erro($q$ select public.excluir_conversa('mos-conversa-3') $q$, 'nao_encontrado');
end $$;
reset role;
do $$
begin
  perform teste.igual((select count(*) from public.eventos where tipo = 'conversa.excluida'), teste.valor('mos_eventos')::bigint + 1, 'a exclusão vira evento');
  perform teste.igual((select dados ? 'titulo' from public.eventos where tipo = 'conversa.excluida' order by criado_em desc, id desc limit 1), false,
    'sem o título da conversa');
end $$;

-- ─── Proposta anotada no achado ──────────────────────────────────────────────────────────────────────────────

insert into public.achados (empresa_id, regra, entidade_nivel, entidade_id, entidade_nome, metrica, grupo, severidade, titulo, evidencia)
values (teste.valor('norte')::uuid, 'B1', 'conta', 'mos-conta', 'Conta de teste', 'spend', 'action', 'high', 'Gasto do mês acima do orçamento', '{}'),
       (teste.valor('norte')::uuid, 'D2', 'campanha', 'mos-campanha', 'Campanha de teste', 'cpl', 'action', 'high', 'CPA +40% na Campanha de teste', '{}');
select teste.guarda('mos_b1', (select id::text from public.achados where entidade_id = 'mos-conta' and estado <> 'resolvido'));
select teste.guarda('mos_d2', (select id::text from public.achados where entidade_id = 'mos-campanha' and estado <> 'resolvido'));

set role authenticated;
select teste.como('helena');
do $$
begin
  perform public.anotar_achado(teste.valor('mos_b1')::uuid, 'Proposta do Analista de mídia paga: mover R$ 300 por dia de Remarketing para Prospecção.');
  perform teste.igual((select estado from public.achados where id = teste.valor('mos_b1')::uuid), 'aberto', 'anotar não muda o estado (PD-062)');
  perform teste.igual((select historico -> -1 ->> 'texto' from public.achados where id = teste.valor('mos_b1')::uuid),
    'Proposta do Analista de mídia paga: mover R$ 300 por dia de Remarketing para Prospecção.', 'a proposta entra no histórico');
  perform teste.igual((select historico -> -1 ->> 'pessoa' from public.achados where id = teste.valor('mos_b1')::uuid), 'Helena Prado', 'com quem registrou');
  perform teste.espera_erro(format($q$ select public.anotar_achado(%L, '  ') $q$, teste.valor('mos_b1')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.anotar_achado(%L, %L) $q$, teste.valor('mos_b1'), repeat('x', 401)), 'dados_invalidos');
  perform teste.espera_erro($q$ select public.anotar_achado(gen_random_uuid(), 'x') $q$, 'nao_encontrado');
  -- Nos outros achados, a proposta é decisão, pela triagem de sempre.
  perform public.triar_achado(teste.valor('mos_d2')::uuid, 'decidir', 'Mover R$ 300 por dia da Campanha de teste para Prospecção.');
  perform teste.igual((select estado from public.achados where id = teste.valor('mos_d2')::uuid), 'decidido', 'no achado de campanha, decidido');
end $$;
select teste.como('carla.dias');
do $$
begin
  perform teste.espera_erro(format($q$ select public.anotar_achado(%L, 'x') $q$, teste.valor('mos_b1')), 'nao_encontrado');
end $$;
reset role;

-- Limpa o que esta suíte criou (as próximas não dependem disso).
delete from public.achados where entidade_id in ('mos-conta', 'mos-campanha');
delete from public.conversas where id like 'mos-conversa-%';
delete from public.anexos where id = teste.valor('mos_outro')::uuid;

\echo 'marketing os: todos os testes passaram'
