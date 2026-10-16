-- Testes do Marketing OS de verdade (supabase/migrations/*_marketing_os.sql · PD-090 · PD-085 · PD-062): o contexto do
-- agente com o histórico gravado, o turno acrescentado à conversa, a barra lateral de conversas (lista, busca, renomear,
-- fixar, título da IA, excluir), o que a tela muda numa mensagem (Útil, a proposta, a entrega no achado) e os eventos.
-- Usa o estado das suítes da fundação (a Norte com Arthur e Helena, Administradores; a Carla Dias fora da Norte; a pessoa
-- "fora" sem espaço) e só entidades próprias (conversas "mos-*", achados "mos-*", funções "teste.mos_*"): as asserções
-- são relativas, para valer com outras suítes rodando antes desta.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- Posição de uma conversa na lista da barra (0 = topo); nula quando não está.
create function teste.mos_posicao(p_lista jsonb, p_id text) returns integer
language sql immutable as $$
  select (x.n - 1)::integer from jsonb_array_elements(p_lista) with ordinality as x(c, n) where x.c ->> 'id' = p_id
$$;
-- Quantos eventos deste tipo existem (as asserções comparam com o número de antes).
create function teste.mos_eventos(p_tipo text) returns bigint
language sql stable security definer set search_path = '' as $$ select count(*) from public.eventos where tipo = p_tipo $$;
-- Uma mensagem no formato do AI SDK.
create function teste.mos_msg(p_id text, p_papel text, p_partes jsonb) returns jsonb
language sql immutable as $$ select jsonb_build_object('id', p_id, 'role', p_papel, 'parts', p_partes) $$;
grant execute on function teste.mos_posicao(jsonb, text), teste.mos_eventos(text), teste.mos_msg(text, text, jsonb) to authenticated, service_role;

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
  perform teste.igual(v -> 'conversa' ? 'mensagens', false, 'conversa nova não tem histórico');
  perform teste.igual(public.contexto_do_marketing_os(teste.valor('norte')::uuid) -> 'conversa' ->> 'estado', 'nova', 'sem id, também nova');
end $$;
select teste.como('fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.contexto_do_marketing_os(%L) $q$, teste.valor('norte')), 'sem_permissao');
end $$;
reset role;

-- ─── O turno gravado ─────────────────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
select public.gravar_turno('mos-conversa-1', teste.valor('norte')::uuid, 'media-plan', 'Onde estou desperdiçando orçamento', '{"agente": "media-plan"}',
  jsonb_build_array(teste.mos_msg('u1', 'user', '[{"type": "text", "text": "Onde estou desperdiçando Orçamento na Black Friday?"}]'),
                    teste.mos_msg('a1', 'assistant', '[{"type": "text", "text": "Qual período?"}]')));
select public.gravar_turno('mos-conversa-2', teste.valor('norte')::uuid, 'media-plan', 'Plano do mês', '{"agente": "media-plan"}',
  jsonb_build_array(teste.mos_msg('u1', 'user', '[{"type": "text", "text": "Gerar plano"}]'),
                    teste.mos_msg('a1', 'assistant', '[{"type": "data-deliverable", "data": {"agente": "media-plan", "custo": 8, "entrega": {"titulo": "Plano de mídia de outubro"}}}]')));
do $$
declare
  v jsonb := public.conversas_com_agentes(teste.valor('norte')::uuid);
  c jsonb;
begin
  perform teste.igual(teste.mos_posicao(v, 'mos-conversa-2') < teste.mos_posicao(v, 'mos-conversa-1'), true, 'a mais recente vem antes');
  perform teste.igual((v -> teste.mos_posicao(v, 'mos-conversa-1') ->> 'fixada')::boolean, false, 'nova conversa não está fixada');
  c := public.contexto_do_marketing_os(teste.valor('norte')::uuid, 'mos-conversa-1') -> 'conversa';
  perform teste.igual(c ->> 'estado', 'minha', 'a conversa é dela');
  perform teste.igual(c ->> 'agente', 'media-plan', 'com o agente');
  perform teste.igual(jsonb_array_length(c -> 'mensagens'), 2, 'e o histórico gravado, que a API usa no lugar do que o navegador manda');
  perform teste.igual((c ->> 'quantas')::integer, 2, 'quantas mensagens');
  perform teste.igual((c ->> 'tamanho')::integer > 0, true, 'e o tamanho delas (a API recusa a conversa longa antes de cobrar)');
  perform teste.igual(public.conversa('mos-conversa-1') ->> 'titulo', 'Onde estou desperdiçando orçamento', 'o primeiro turno cria com o título provisório');
  perform teste.igual(public.conversa('mos-conversa-1') -> 'contexto' ->> 'agente', 'media-plan', 'e o contexto da abertura');
end $$;

-- O turno seguinte acrescenta; tentar de novo (a mesma mensagem da pessoa) troca o fim, sem duplicar.
select public.gravar_turno('mos-conversa-1', teste.valor('norte')::uuid, 'media-plan', 'ignorado', '{}',
  jsonb_build_array(teste.mos_msg('u2', 'user', '[{"type": "text", "text": "Últimos 30 dias"}]'),
                    teste.mos_msg('a2', 'assistant', '[{"type": "text", "text": "Resposta que se perdeu"}]')));
select public.gravar_turno('mos-conversa-1', teste.valor('norte')::uuid, 'media-plan', 'ignorado', '{}',
  jsonb_build_array(teste.mos_msg('u2', 'user', '[{"type": "text", "text": "Últimos 30 dias"}]'),
                    teste.mos_msg('a3', 'assistant', '[{"type": "text", "text": "Vou analisar."}]')));
do $$
declare v jsonb := public.conversa('mos-conversa-1') -> 'mensagens';
begin
  perform teste.igual(jsonb_array_length(v), 4, 'o turno acrescenta e a nova tentativa troca o fim');
  perform teste.igual(v -> 3 ->> 'id', 'a3', 'com a resposta nova');
  perform teste.igual(v -> 0 ->> 'id', 'u1', 'o começo fica');
  perform teste.igual(public.conversa('mos-conversa-1') ->> 'titulo', 'Onde estou desperdiçando orçamento', 'o turno não troca o título');
  perform teste.espera_erro(format($q$ select public.gravar_turno('mos-conversa-1', %L, 'creative', 'x', '{}', '[{"id": "u9", "role": "user", "parts": []}]') $q$,
                                   teste.valor('norte')), 'nao_encontrado');
  perform teste.espera_erro(format($q$ select public.gravar_turno('mos-conversa-1', %L, 'media-plan', 'x', '{}', '[]') $q$, teste.valor('norte')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.gravar_turno('mos-conversa-1', %L, 'media-plan', 'x', '{}', '{}') $q$, teste.valor('norte')), 'dados_invalidos');
end $$;
reset role;
-- Conversa que passaria de 200 mensagens: a API avisa em vez de perder o turno.
insert into public.conversas (id, empresa_id, pessoa_id, agente, titulo, contexto, periodo, mensagens)
values ('mos-conversa-longa', teste.valor('norte')::uuid, teste.id('arthur'), 'media-plan', 'Longa', '{}', '',
        (select jsonb_agg(teste.mos_msg('m' || i, 'user', '[]')) from generate_series(1, 199) i));
set role authenticated;
select teste.como('arthur');
do $$
begin
  perform teste.espera_erro(format($q$ select public.gravar_turno('mos-conversa-longa', %L, 'media-plan', 'x', '{}', '[{"id": "n1", "role": "user", "parts": []}, {"id": "n2", "role": "assistant", "parts": []}]') $q$,
                                   teste.valor('norte')), 'conversa_longa');
  perform teste.igual((public.contexto_do_marketing_os(teste.valor('norte')::uuid, 'mos-conversa-longa') -> 'conversa' ->> 'quantas')::integer, 199,
    'o turno recusado não grava nada');
end $$;
select teste.como('helena');
do $$
begin
  perform teste.igual(teste.mos_posicao(public.conversas_com_agentes(teste.valor('norte')::uuid), 'mos-conversa-1'), null::integer, 'outra pessoa não vê a conversa');
  perform teste.igual(public.contexto_do_marketing_os(teste.valor('norte')::uuid, 'mos-conversa-1') -> 'conversa' ->> 'estado', 'outra',
    'nem o agente nem o título: só que o id é de outra conversa');
  perform teste.igual(public.contexto_do_marketing_os(teste.valor('norte')::uuid, 'mos-conversa-1') -> 'conversa' ? 'titulo', false, 'sem vazar o título');
  perform teste.igual(public.contexto_do_marketing_os(teste.valor('norte')::uuid, 'mos-conversa-1') -> 'conversa' ? 'mensagens', false, 'nem as mensagens');
  perform teste.espera_erro(format($q$ select public.gravar_turno('mos-conversa-1', %L, 'media-plan', 'x', '{}', '[{"id": "u9", "role": "user", "parts": []}]') $q$,
                                   teste.valor('norte')), 'nao_encontrado');
end $$;
select teste.como('fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.gravar_turno('mos-conversa-9', %L, 'media-plan', 'x', '{}', '[{"id": "u9", "role": "user", "parts": []}]') $q$,
                                   teste.valor('norte')), 'sem_permissao');
end $$;
reset role;

-- ─── Busca ───────────────────────────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
declare v jsonb;
begin
  v := public.conversas_com_agentes(teste.valor('norte')::uuid, 'orcamento na black');
  perform teste.igual(teste.mos_posicao(v, 'mos-conversa-1') is not null, true, 'acha pelo texto da mensagem, sem acento e sem maiúscula');
  perform teste.igual(teste.mos_posicao(v, 'mos-conversa-2'), null::integer, 'e só ela');
  v := public.conversas_com_agentes(teste.valor('norte')::uuid, 'Plano de mídia de outubro');
  perform teste.igual(teste.mos_posicao(v, 'mos-conversa-2') is not null, true, 'acha pelo título da entrega');
  v := public.conversas_com_agentes(teste.valor('norte')::uuid, 'plano do');
  perform teste.igual(teste.mos_posicao(v, 'mos-conversa-2') is not null, true, 'acha pelo título da conversa');
  v := public.conversas_com_agentes(teste.valor('norte')::uuid, '%');
  perform teste.igual(teste.mos_posicao(v, 'mos-conversa-1'), null::integer, '% digitado vale como letra, não como curinga');
  v := public.conversas_com_agentes(teste.valor('norte')::uuid, '   ');
  perform teste.igual(teste.mos_posicao(v, 'mos-conversa-1') is not null and teste.mos_posicao(v, 'mos-conversa-2') is not null, true, 'busca vazia lista tudo');
  perform teste.igual(jsonb_array_length(public.conversas_com_agentes(teste.valor('norte')::uuid, null, 1)), 1, 'com limite');
end $$;
reset role;

-- ─── Título da IA, renomear e fixar ──────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
begin
  perform teste.igual(public.titular_conversa('mos-conversa-1', 'Desperdício na campanha de Black Friday', 'Onde estou desperdiçando orçamento'), true,
    'o título da IA entra no lugar do provisório');
  perform teste.igual(public.conversa('mos-conversa-1') ->> 'titulo', 'Desperdício na campanha de Black Friday', 'gravado');
  perform teste.igual(public.titular_conversa('mos-conversa-1', 'Outro título', 'Onde estou desperdiçando orçamento'), false,
    'sem o provisório, nada muda');
  perform teste.espera_erro($q$ select public.titular_conversa('mos-conversa-1', '  ', 'x') $q$, 'dados_invalidos');
end $$;
reset role;
select teste.guarda('mos_renomeadas', teste.mos_eventos('conversa.renomeada')::text);
select teste.guarda('mos_fixadas', teste.mos_eventos('conversa.fixada')::text);
set role authenticated;
select teste.como('arthur');
do $$
declare v_antes timestamptz := (public.conversa('mos-conversa-1') ->> 'atualizadaEm')::timestamptz;
begin
  perform public.renomear_conversa('mos-conversa-1', '  Desperdício   na Black Friday ');
  perform teste.igual(public.conversa('mos-conversa-1') ->> 'titulo', 'Desperdício na Black Friday', 'a dona renomeia (espaços aparados)');
  perform teste.igual((public.conversa('mos-conversa-1') ->> 'atualizadaEm')::timestamptz, v_antes, 'renomear não mexe na ordem da barra');
  perform teste.igual(public.titular_conversa('mos-conversa-1', 'Título da IA atrasado', 'Desperdício na campanha de Black Friday'), false,
    'o título da IA que chega depois não troca o nome que a pessoa deu');
  perform teste.espera_erro($q$ select public.renomear_conversa('mos-conversa-1', '   ') $q$, 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.renomear_conversa('mos-conversa-1', %L) $q$, repeat('x', 121)), 'dados_invalidos');
  perform teste.espera_erro($q$ select public.renomear_conversa('mos-nao-existe', 'x') $q$, 'nao_encontrado');

  perform public.fixar_conversa('mos-conversa-1', true);
  perform teste.igual((public.conversa('mos-conversa-1') ->> 'fixada')::boolean, true, 'a dona fixa');
  perform teste.igual(teste.mos_posicao(public.conversas_com_agentes(teste.valor('norte')::uuid), 'mos-conversa-1')
                      < teste.mos_posicao(public.conversas_com_agentes(teste.valor('norte')::uuid), 'mos-conversa-2'), true, 'a fixada vai para o topo');
  perform teste.espera_erro($q$ select public.fixar_conversa('mos-conversa-1', null) $q$, 'dados_invalidos');
end $$;
-- Um turno novo não solta a fixada nem troca o título que a pessoa deu.
select public.gravar_turno('mos-conversa-1', teste.valor('norte')::uuid, 'media-plan', 'Título gerado depois', '{}',
  jsonb_build_array(teste.mos_msg('u4', 'user', '[{"type": "text", "text": "E no Instagram?"}]'),
                    teste.mos_msg('a4', 'assistant', '[{"type": "text", "text": "Vou ver."}]')));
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
  perform teste.igual(public.titular_conversa('mos-conversa-1', 'Minha agora', 'Desperdício na Black Friday'), false, 'nem dá título');
end $$;
select teste.como('arthur');
do $$
begin
  perform teste.igual(public.conversa('mos-conversa-1') ->> 'titulo', 'Desperdício na Black Friday', 'outra pessoa não renomeou');
  perform public.fixar_conversa('mos-conversa-1', false);
  perform teste.igual((public.conversa('mos-conversa-1') ->> 'fixada')::boolean, false, 'soltar');
end $$;
reset role;
do $$
begin
  perform teste.igual(teste.mos_eventos('conversa.renomeada'), teste.valor('mos_renomeadas')::bigint + 1, 'renomear vira evento');
  perform teste.igual(teste.mos_eventos('conversa.fixada'), teste.valor('mos_fixadas')::bigint + 1, 'fixar vira evento');
  perform teste.igual((select dados ? 'titulo' from public.eventos where tipo = 'conversa.renomeada' order by criado_em desc, id desc limit 1), false,
    'sem o título da conversa');
end $$;

-- ─── Útil na mensagem ────────────────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
begin
  perform public.avaliar_mensagem('mos-conversa-1', 'a3', 'util');
  perform teste.igual(public.conversa('mos-conversa-1') -> 'mensagens' -> 3 -> 'metadata' ->> 'feedback', 'util', 'a avaliação fica na mensagem');
  perform teste.igual(jsonb_array_length(public.conversa('mos-conversa-1') -> 'mensagens'), 6, 'sem mexer nas outras');
  perform public.avaliar_mensagem('mos-conversa-1', 'a3', null);
  perform teste.igual(public.conversa('mos-conversa-1') -> 'mensagens' -> 3 -> 'metadata' ? 'feedback', false, 'nulo tira a avaliação');
  perform teste.espera_erro($q$ select public.avaliar_mensagem('mos-conversa-1', 'a3', 'otimo') $q$, 'dados_invalidos');
  perform teste.espera_erro($q$ select public.avaliar_mensagem('mos-conversa-1', 'u1', 'util') $q$, 'nao_encontrado');
  perform teste.espera_erro($q$ select public.avaliar_mensagem('mos-conversa-1', 'nao-existe', 'util') $q$, 'nao_encontrado');
end $$;
select teste.como('helena');
do $$
begin
  perform teste.espera_erro($q$ select public.avaliar_mensagem('mos-conversa-1', 'a3', 'util') $q$, 'nao_encontrado');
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
  perform public.gravar_turno('mos-conversa-3', teste.valor('norte')::uuid, 'creative', 'Com print', '{}',
    jsonb_build_array(teste.mos_msg('u1', 'user', jsonb_build_array(
      jsonb_build_object('type', 'file', 'mediaType', 'image/png', 'url', 'anexo:' || v_anexo),
      jsonb_build_object('type', 'text', 'text', 'O que esse print mostra?')))));
end $$;
reset role;
select teste.guarda('mos_excluidas', teste.mos_eventos('conversa.excluida')::text);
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
  perform teste.igual(teste.mos_eventos('conversa.excluida'), teste.valor('mos_excluidas')::bigint + 1, 'a exclusão vira evento');
  perform teste.igual((select dados ? 'titulo' from public.eventos where tipo = 'conversa.excluida' order by criado_em desc, id desc limit 1), false,
    'sem o título da conversa');
end $$;

-- ─── Proposta e entrega no achado ────────────────────────────────────────────────────────────────────────────

insert into public.achados (empresa_id, regra, entidade_nivel, entidade_id, entidade_nome, metrica, grupo, severidade, titulo, evidencia)
values (teste.valor('norte')::uuid, 'B1', 'conta', 'mos-conta', 'Conta de teste', 'spend', 'action', 'high', 'Gasto do mês acima do orçamento', '{}'),
       (teste.valor('norte')::uuid, 'D2', 'campanha', 'mos-campanha', 'Campanha de teste', 'cpl', 'action', 'high', 'CPA +40% na Campanha de teste', '{}');
select teste.guarda('mos_b1', (select id::text from public.achados where entidade_id = 'mos-conta' and estado <> 'resolvido'));
select teste.guarda('mos_d2', (select id::text from public.achados where entidade_id = 'mos-campanha' and estado <> 'resolvido'));
select teste.guarda('mos_anotados', teste.mos_eventos('achado.anotado')::text);
select teste.guarda('mos_registradas', teste.mos_eventos('proposta.registrada')::text);

-- A conversa da Helena aberta do achado de campanha, com uma entrega e três propostas: uma para o achado de orçamento,
-- uma sem achado no cartão (vale o de origem) e uma que ela recusa.
set role authenticated;
select teste.como('helena');
select public.gravar_turno('mos-conversa-4', teste.valor('norte')::uuid, 'media-plan', 'Verba',
  jsonb_build_object('agente', 'media-plan', 'achado', jsonb_build_object('id', teste.valor('mos_d2'))),
  jsonb_build_array(
    teste.mos_msg('u1', 'user', '[{"type": "text", "text": "Gerar"}]'),
    teste.mos_msg('a1', 'assistant', jsonb_build_array(
      jsonb_build_object('type', 'data-deliverable', 'data', jsonb_build_object('agente', 'media-plan', 'custo', 8, 'entrega', jsonb_build_object('titulo', 'Plano'))),
      jsonb_build_object('type', 'data-proposta', 'data', jsonb_build_object('id', 'p-b1', 'estado', 'pendente', 'valorPorDia', 300,
        'destino', jsonb_build_object('tipo', 'achado', 'id', teste.valor('mos_b1'), 'titulo', 'Gasto do mês acima do orçamento'))),
      jsonb_build_object('type', 'data-proposta', 'data', jsonb_build_object('id', 'p-d2', 'estado', 'pendente', 'valorPorDia', 300,
        'destino', jsonb_build_object('tipo', 'conversa'))),
      jsonb_build_object('type', 'data-proposta', 'data', jsonb_build_object('id', 'p-recusa', 'estado', 'pendente', 'valorPorDia', 100,
        'destino', jsonb_build_object('tipo', 'conversa')))))));
do $$
declare
  r jsonb;
  v jsonb;
begin
  r := public.decidir_proposta('mos-conversa-4', 'a1', 'p-b1', true, 'Proposta do Analista de mídia paga: mover R$ 300 por dia de Remarketing para Prospecção.', 'Em 7 dias');
  perform teste.igual(r ->> 'anotada', 'true', 'no achado de orçamento, a proposta é anotada');
  perform teste.igual((select estado from public.achados where id = teste.valor('mos_b1')::uuid), 'aberto', 'e o achado segue aberto (PD-062)');
  perform teste.igual((select historico -> -1 ->> 'texto' from public.achados where id = teste.valor('mos_b1')::uuid),
    'Proposta do Analista de mídia paga: mover R$ 300 por dia de Remarketing para Prospecção.', 'a proposta entra no histórico');
  perform teste.igual((select historico -> -1 ->> 'pessoa' from public.achados where id = teste.valor('mos_b1')::uuid), 'Helena Prado', 'com quem registrou');
  v := public.conversa('mos-conversa-4') -> 'mensagens' -> 1 -> 'parts' -> 1 -> 'data';
  perform teste.igual(v ->> 'estado', 'registrada', 'o cartão fica registrado na conversa');
  perform teste.igual((v ->> 'anotada')::boolean, true, 'como anotação');
  perform teste.igual((v ->> 'valorPorDia')::integer, 300, 'sem perder o resto da proposta');
  perform teste.espera_erro($q$ select public.decidir_proposta('mos-conversa-4', 'a1', 'p-b1', true, 'De novo', null) $q$, 'ja_registrada');
  perform teste.igual((select count(*) from public.achados a, jsonb_array_elements(a.historico) h
                       where a.id = teste.valor('mos_b1')::uuid and h ->> 'texto' like 'Proposta do Analista%'), 1::bigint, 'dois cliques registram uma vez');

  -- Sem achado no cartão, vale o achado de origem da conversa: no de campanha, decisão.
  r := public.decidir_proposta('mos-conversa-4', 'a1', 'p-d2', true, 'Mover R$ 300 por dia da Campanha de teste para Prospecção.', 'Em 7 dias, o CPA');
  perform teste.igual(r ->> 'decidido', 'true', 'no achado de campanha, decisão');
  perform teste.igual((select estado from public.achados where id = teste.valor('mos_d2')::uuid), 'decidido', 'o achado fica decidido');
  perform teste.igual(r -> 'destino' ->> 'id', teste.valor('mos_d2'), 'e o cartão aponta para ele');

  r := public.decidir_proposta('mos-conversa-4', 'a1', 'p-recusa', false, 'x', null);
  perform teste.igual(public.conversa('mos-conversa-4') -> 'mensagens' -> 1 -> 'parts' -> 3 -> 'data' ->> 'estado', 'recusada', 'recusar fica no cartão');
  perform teste.espera_erro($q$ select public.decidir_proposta('mos-conversa-4', 'a1', 'nao-existe', true, 'x', null) $q$, 'nao_encontrado');
  perform teste.espera_erro($q$ select public.decidir_proposta('mos-conversa-4', 'a1', 'p-recusa', null, 'x', null) $q$, 'dados_invalidos');

  -- A entrega vai para o histórico do achado de origem, uma vez.
  r := public.anexar_entrega_ao_achado('mos-conversa-4', 'a1', 0, 'Entrega do Analista de mídia paga: Plano.');
  perform teste.igual(r ->> 'achado', teste.valor('mos_d2'), 'a entrega vai para o achado de origem');
  perform teste.igual((select historico -> -1 ->> 'texto' from public.achados where id = teste.valor('mos_d2')::uuid), 'Entrega do Analista de mídia paga: Plano.', 'como nota');
  perform teste.igual((public.conversa('mos-conversa-4') -> 'mensagens' -> 1 -> 'parts' -> 0 -> 'data' ->> 'anexada')::boolean, true, 'marcada como anexada');
  perform teste.espera_erro($q$ select public.anexar_entrega_ao_achado('mos-conversa-4', 'a1', 0, 'De novo') $q$, 'ja_registrada');
  perform teste.espera_erro($q$ select public.anexar_entrega_ao_achado('mos-conversa-4', 'a1', 1, 'x') $q$, 'nao_encontrado');
  perform teste.espera_erro($q$ select public.anexar_entrega_ao_achado('mos-conversa-4', 'a1', -1, 'x') $q$, 'nao_encontrado');

  perform teste.espera_erro(format($q$ select public.anotar_achado(%L, '  ') $q$, teste.valor('mos_b1')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.anotar_achado(%L, %L) $q$, teste.valor('mos_b1'), repeat('x', 401)), 'dados_invalidos');
  perform teste.espera_erro($q$ select public.anotar_achado(gen_random_uuid(), 'x') $q$, 'nao_encontrado');
end $$;
-- Sem achado aberto, a decisão fica na conversa.
select public.gravar_turno('mos-conversa-5', teste.valor('norte')::uuid, 'media-plan', 'Sem achado', '{"agente": "media-plan"}',
  jsonb_build_array(teste.mos_msg('a1', 'assistant', '[{"type": "data-deliverable", "data": {"entrega": {"titulo": "X"}}}, {"type": "data-proposta", "data": {"id": "p1", "estado": "pendente", "destino": {"tipo": "conversa"}}}]')));
do $$
begin
  perform teste.igual(public.decidir_proposta('mos-conversa-5', 'a1', 'p1', true, 'x', null) -> 'destino' ->> 'tipo', 'conversa', 'sem achado, fica na conversa');
  perform teste.espera_erro($q$ select public.anexar_entrega_ao_achado('mos-conversa-5', 'a1', 0, 'x') $q$, 'nao_encontrado');
end $$;
select teste.como('arthur');
do $$
begin
  perform teste.espera_erro($q$ select public.decidir_proposta('mos-conversa-4', 'a1', 'p-recusa', true, 'x', null) $q$, 'nao_encontrado');
  perform teste.espera_erro($q$ select public.anexar_entrega_ao_achado('mos-conversa-4', 'a1', 0, 'x') $q$, 'nao_encontrado');
end $$;
select teste.como('carla.dias');
do $$
begin
  perform teste.espera_erro(format($q$ select public.anotar_achado(%L, 'x') $q$, teste.valor('mos_b1')), 'nao_encontrado');
end $$;
reset role;
do $$
begin
  perform teste.igual(teste.mos_eventos('achado.anotado'), teste.valor('mos_anotados')::bigint + 2, 'anotar no achado vira evento (proposta e entrega)');
  perform teste.igual(teste.mos_eventos('proposta.registrada'), teste.valor('mos_registradas')::bigint + 3, 'cada proposta registrada vira evento');
end $$;

-- Limpa o que esta suíte criou (as próximas não dependem disso).
delete from public.achados where entidade_id in ('mos-conta', 'mos-campanha');
delete from public.conversas where id like 'mos-conversa-%';
delete from public.anexos where id = teste.valor('mos_outro')::uuid;

\echo 'marketing os: todos os testes passaram'
