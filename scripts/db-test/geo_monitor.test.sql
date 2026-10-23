-- Testes do Monitor de GEO/AEO (supabase/migrations/*_geo_monitor.sql): perguntas por tema com o limite do espaço,
-- marcas e domínios, "Rodar agora", a fila da coleta, a extração, o fechamento da rodada, a agenda semanal e o
-- isolamento entre empresas. Continua o estado das suítes da fundação: Arthur administra a Norte e a Aurora (mesmo
-- espaço); Carla Dias é só da Aurora. Apaga o que gravou no fim.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- ─── Regras puras ────────────────────────────────────────────────────────────────────────────────────────────

do $$
begin
  perform teste.igual(interno.geo_proxima_coleta('2026-10-20 12:00-03'), '2026-10-26 08:00-03'::timestamptz, 'terça → segunda seguinte às 8h');
  perform teste.igual(interno.geo_proxima_coleta('2026-10-26 09:00-03'), '2026-11-02 08:00-03'::timestamptz, 'segunda depois das 8h → a outra');
  perform teste.igual(interno.geo_dominio('https://www.Norte.com.br/sobre?x=1'), 'norte.com.br', 'domínio sem protocolo, www e caminho');
  perform teste.igual(interno.geo_dominio('blog.norte.com:8080'), 'blog.norte.com', 'sem porta');
  perform teste.igual(interno.geo_dominio('não é domínio'), null::text, 'texto solto não vira domínio');
end $$;

-- ─── Configuração e perguntas ────────────────────────────────────────────────────────────────────────────────

update public.empresas set site = 'https://www.norte.com.br' where id = teste.valor('norte')::uuid;

set role authenticated;
select teste.como('arthur');
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
  v jsonb;
begin
  v := public.geo_da_empresa(v_norte);
  perform teste.igual((v -> 'monitor' ->> 'ativo')::boolean, true, 'monitor nasce ligado');
  perform teste.igual(jsonb_array_length(v -> 'monitor' -> 'motores'), 4, 'as quatro IAs');
  perform teste.igual((v -> 'limite' ->> 'limite')::int, 25, 'limite do plano: 25 perguntas por espaço');
  perform teste.igual(jsonb_array_length(v -> 'marcas'), 1, 'a marca da empresa nasce na primeira leitura');
  perform teste.igual(v -> 'marcas' -> 0 -> 'dominios' ->> 0, 'norte.com.br', 'com o domínio do site');
  perform teste.igual((v -> 'monitor' ->> 'proximaEm')::timestamptz > now(), true, 'agenda na próxima segunda');

  v := public.geo_adicionar_perguntas(v_norte, '[
    {"texto": "Qual a melhor loja de roupas em Porto Alegre?", "tema": "Lojas", "origem": "sugerida"},
    {"texto": "Onde comprar casaco de inverno com frete grátis?", "tema": "lojas", "origem": "propria"},
    {"texto": "  qual a melhor   loja de roupas em porto alegre?  ", "tema": "Lojas", "origem": "csv"}
  ]');
  perform teste.igual((v ->> 'adicionadas')::int, 2, 'duas novas');
  perform teste.igual((v ->> 'repetidas')::int, 1, 'a repetida (caixa e espaços) não entra');
  perform teste.igual((select count(*) from public.geo_temas where empresa_id = v_norte)::int, 1, 'tema pelo nome, sem caixa');
  perform teste.espera_erro(format($q$ select public.geo_adicionar_perguntas(%L, '[{"texto": "Oi"}]') $q$, v_norte), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.geo_adicionar_perguntas(%L, '[{"texto": "Pergunta boa o bastante", "origem": "robo"}]') $q$, v_norte), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.geo_adicionar_perguntas(%L, '[]') $q$, v_norte), 'dados_invalidos');
end $$;
reset role;

-- O limite é do espaço: a Aurora (mesmo espaço) não passa do que sobra, e o lote que passa é recusado inteiro.
update public.planos set geo_perguntas = 3 where id = 'performance';
set role authenticated;
select teste.como('arthur');
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
  v_aurora uuid := teste.valor('aurora')::uuid;
  v_q uuid;
begin
  perform teste.espera_erro(format($q$ select public.geo_adicionar_perguntas(%L, '[{"texto": "Melhor clínica de estética?"}, {"texto": "Clareamento dental vale a pena?"}]') $q$, v_aurora),
    'limite_perguntas');
  perform teste.igual((select count(*) from public.geo_perguntas where empresa_id = v_aurora)::int, 0, 'nada do lote recusado fica');
  perform public.geo_adicionar_perguntas(v_aurora, '[{"texto": "Melhor clínica de estética?"}]');
  perform teste.igual((public.geo_da_empresa(v_norte) -> 'limite' ->> 'usadas')::int, 3, 'conta as empresas do espaço');
  -- Desligar libera a vaga; religar acima do limite não passa.
  v_q := (select id from public.geo_perguntas where empresa_id = v_aurora);
  perform public.geo_mudar_pergunta(v_q, false, null);
  perform public.geo_adicionar_perguntas(v_norte, '[{"texto": "Loja de roupa que troca sem nota fiscal?", "tema": "Troca"}]');
  perform teste.espera_erro(format($q$ select public.geo_mudar_pergunta(%L, true, null) $q$, v_q), 'limite_perguntas');
  perform teste.igual((select ativa from public.geo_perguntas where id = v_q), false, 'segue desligada');
  perform public.geo_excluir_pergunta(v_q);
end $$;
reset role;
update public.planos set geo_perguntas = 25 where id = 'performance';

-- Temas: renomear, repetir nome, excluir com as perguntas.
set role authenticated;
select teste.como('arthur');
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
  v_troca uuid := (select id from public.geo_temas where empresa_id = teste.valor('norte')::uuid and nome = 'Troca');
begin
  perform public.geo_mudar_tema(v_troca, 'Trocas e devoluções');
  perform teste.igual((select nome from public.geo_temas where id = v_troca), 'Trocas e devoluções', 'tema renomeado');
  perform teste.espera_erro(format($q$ select public.geo_mudar_tema(%L, 'LOJAS') $q$, v_troca), 'ja_registrada');
  perform public.geo_mudar_tema(v_troca, null);
  perform teste.igual((select count(*) from public.geo_perguntas where empresa_id = v_norte)::int, 2, 'excluir o tema leva as perguntas dele');
end $$;

-- Marcas: a da empresa muda e não sai; concorrente com domínio limpo; nome repetido e domínio inválido recusam.
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
  v_propria uuid := (select id from public.geo_marcas where empresa_id = teste.valor('norte')::uuid and tipo = 'propria');
  v_rival uuid;
begin
  perform public.geo_salvar_marca(v_norte, v_propria, 'Norte', array['Norte Roupas', 'norte'], array['norte.com.br']);
  perform teste.igual((select apelidos from public.geo_marcas where id = v_propria), array['Norte Roupas'], 'apelido igual ao nome sai');
  v_rival := public.geo_salvar_marca(v_norte, null, 'Rival', array['Rival Moda'], array['https://www.Rival.com.br/loja']);
  perform teste.guarda('geo_rival', v_rival::text);
  perform teste.igual((select dominios from public.geo_marcas where id = v_rival), array['rival.com.br'], 'domínio limpo');
  perform teste.espera_erro(format($q$ select public.geo_salvar_marca(%L, null, 'rival', '{}', '{}') $q$, v_norte), 'ja_registrada');
  perform teste.espera_erro(format($q$ select public.geo_salvar_marca(%L, null, 'Outra', '{}', array['isso não']) $q$, v_norte), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.geo_excluir_marca(%L) $q$, v_propria), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.geo_configurar(%L, true, array['chatgpt', 'bing']) $q$, v_norte), 'dados_invalidos');
end $$;

-- Isolamento: quem é só da Aurora não lê nem muda nada da Norte.
select teste.como('carla.dias');
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
begin
  perform teste.espera_erro(format($q$ select public.geo_da_empresa(%L) $q$, v_norte), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.geo_resultados(%L, 12) $q$, v_norte), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.geo_adicionar_perguntas(%L, '[{"texto": "Pergunta de fora aqui"}]') $q$, v_norte), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.geo_pedir_rodada(%L) $q$, v_norte), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.geo_excluir_marca(%L) $q$, teste.valor('geo_rival')), 'nao_encontrado');
  perform teste.igual((select count(*) from public.geo_perguntas where empresa_id = v_norte)::int, 0, 'RLS: não vê as perguntas');
  perform teste.igual((select count(*) from public.geo_marcas where empresa_id = v_norte)::int, 0, 'RLS: não vê as marcas');
  -- A coleta é só do servidor.
  perform teste.espera_erro('select public.geo_rodadas_para_enviar(10)', 'permission denied');
  perform teste.espera_erro(format($q$ select public.geo_gravar_resposta(%L, 'x', null, null, 0, '[]') $q$, gen_random_uuid()), 'permission denied');
end $$;

-- ─── Rodar agora e a coleta ──────────────────────────────────────────────────────────────────────────────────

select teste.como('arthur');
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
begin
  perform public.geo_configurar(v_norte, true, array['chatgpt', 'google_resumo']);
  perform teste.guarda('geo_rodada', public.geo_pedir_rodada(v_norte)::text);
  perform teste.espera_erro(format($q$ select public.geo_pedir_rodada(%L) $q$, v_norte), 'ja_aberto');
  perform teste.espera_erro(format($q$ select public.geo_pedir_rodada(%L) $q$, teste.valor('terceira')), 'sem_perguntas');
end $$;
reset role;

set role service_role;
do $$
declare
  v jsonb;
  v_rodada uuid := teste.valor('geo_rodada')::uuid;
begin
  v := public.geo_rodadas_para_enviar(100);
  perform teste.igual(jsonb_array_length(v), 4, 'duas perguntas × duas IAs');
  perform teste.igual((select estado from public.geo_rodadas where id = v_rodada), 'coletando', 'a rodada coleta');
  perform teste.igual(jsonb_array_length(public.geo_rodadas_para_enviar(100)), 0, 'a mesma resposta não vai duas vezes à fila');
end $$;
-- A função caiu antes de registrar o envio: 15 minutos depois a resposta volta à fila.
update public.geo_respostas set consultada_em = now() - interval '20 minutes' where rodada_id = teste.valor('geo_rodada')::uuid and motor = 'google_resumo';
do $$
declare
  v_rodada uuid := teste.valor('geo_rodada')::uuid;
  v_itens jsonb;
begin
  perform teste.igual(jsonb_array_length(public.geo_rodadas_para_enviar(100)), 2, 'as presas há 15 minutos voltam');
  select jsonb_agg(jsonb_build_object('resposta', a.id, 'tarefa', case when a.motor = 'chatgpt' or a.pergunta like 'Qual%' then 'tarefa-' || a.id end,
                                      'custo', 0.0012, 'erro', 'recusada'))
    into v_itens from public.geo_respostas a where a.rodada_id = v_rodada;
  perform public.geo_registrar_envio(v_itens);
  perform teste.igual((select count(*) from public.geo_respostas where rodada_id = v_rodada and estado = 'aguardando')::int, 3, 'três na fila');
  perform teste.igual((select count(*) from public.geo_respostas where rodada_id = v_rodada and estado = 'erro')::int, 1, 'uma recusada');
  perform teste.igual((select custo_coleta_usd from public.geo_rodadas where id = v_rodada), 0.0036::numeric, 'custo da coleta somado');
end $$;

-- A resposta chega: texto, fontes (com a marca dona do domínio, inclusive subdomínio) e a resposta sem IA do Google.
do $$
declare
  v_rodada uuid := teste.valor('geo_rodada')::uuid;
  v_chat uuid := (select id from public.geo_respostas where rodada_id = teste.valor('geo_rodada')::uuid and motor = 'chatgpt' and pergunta like 'Qual%');
  v_google uuid := (select id from public.geo_respostas where rodada_id = teste.valor('geo_rodada')::uuid and motor = 'google_resumo' and pergunta like 'Qual%');
  v_propria uuid := (select id from public.geo_marcas where empresa_id = teste.valor('norte')::uuid and tipo = 'propria');
  v jsonb;
begin
  perform teste.guarda('geo_chat', v_chat::text);
  perform teste.igual(public.geo_gravar_resposta(v_chat, 'A Norte e a Rival Moda são as mais lembradas.', 'norte/x.json', 'gpt-x', 0.0012,
    '[{"url": "https://blog.norte.com.br/guia", "titulo": "Guia"}, {"url": "https://rival.com.br/", "titulo": "Rival"},
      {"url": "https://guia.exemplo.com/lojas"}, {"url": "não é url"}]'), true, 'gravou');
  perform teste.igual((select estado from public.geo_respostas where id = v_chat), 'recebida', 'recebida');
  perform teste.igual((select count(*) from public.geo_citacoes where resposta_id = v_chat)::int, 3, 'fonte sem domínio não entra');
  perform teste.igual((select marca_id from public.geo_citacoes where resposta_id = v_chat and dominio = 'blog.norte.com.br'), v_propria,
    'subdomínio da empresa: ela é a fonte');
  perform teste.igual((select marca_id from public.geo_citacoes where resposta_id = v_chat and dominio = 'rival.com.br'), teste.valor('geo_rival')::uuid,
    'domínio do concorrente');
  perform teste.igual(public.geo_gravar_resposta(v_chat, 'de novo', null, null, 0, '[]'), false, 'o retorno repetido não muda nada');
  perform public.geo_gravar_resposta(v_google, '  ', null, null, 0, '[]');
  perform teste.igual((select estado from public.geo_respostas where id = v_google), 'sem_resposta', 'o Google não mostrou IA');

  v := public.geo_respostas_para_extrair(10);
  perform teste.igual(jsonb_array_length(v), 1, 'só a recebida vai para a extração');
  perform teste.igual(jsonb_array_length(v -> 0 -> 'marcas'), 2, 'com as marcas acompanhadas');
  perform teste.igual(v -> 0 -> 'negocio' ->> 'nome', (select nome from public.empresas where id = teste.valor('norte')::uuid),
    'com a empresa, para separar concorrente de canal');

  perform public.geo_gravar_extracao(v_chat, 'geo-1', jsonb_build_array(
    jsonb_build_object('marca', v_propria, 'nome', 'Norte', 'recomendada', true, 'tom', 'positivo', 'trecho', 'A Norte e a Rival'),
    jsonb_build_object('marca', (select id from public.geo_marcas where empresa_id <> teste.valor('norte')::uuid limit 1), 'nome', 'De fora'),
    jsonb_build_object('nome', 'Loja Sem Nome', 'tom', 'bravo'),
    jsonb_build_object('nome', 'WhatsApp', 'tipo', 'canal'),
    jsonb_build_object('marca', v_propria, 'nome', 'Norte de novo', 'tipo', 'canal')), 0.0004);
  perform teste.igual((select count(*) from public.geo_mencoes where resposta_id = v_chat)::int, 5, 'cinco menções');
  perform teste.igual((select tipo from public.geo_mencoes where resposta_id = v_chat and nome = 'WhatsApp'), 'canal', 'o canal fica guardado como canal');
  perform teste.igual((select count(*) from public.geo_mencoes where resposta_id = v_chat and marca_id = v_propria and tipo = 'canal')::int, 0,
    'a marca acompanhada nunca é canal');
  perform teste.igual((select tipo from public.geo_mencoes where resposta_id = v_chat and nome = 'Loja Sem Nome'), 'marca', 'sem tipo: marca');
  perform teste.igual((select count(*) from public.geo_mencoes where resposta_id = v_chat and marca_id is null)::int, 3,
    'marca de outra empresa não liga; a descoberta fica sem marca');
  perform teste.igual((select tom from public.geo_mencoes where resposta_id = v_chat and nome = 'Loja Sem Nome'), 'neutro', 'tom inválido vira neutro');
  perform teste.igual((select estado from public.geo_rodadas where id = v_rodada), 'coletando', 'ainda há resposta na fila');
end $$;

-- A que atrasou: consultada pela varredura; a que passou de 24 horas vira erro e a rodada segue para a análise.
update public.geo_respostas set enviada_em = now() - interval '2 hours', consultada_em = null
  where rodada_id = teste.valor('geo_rodada')::uuid and estado = 'aguardando';
do $$
declare
  v_rodada uuid := teste.valor('geo_rodada')::uuid;
begin
  perform teste.igual(jsonb_array_length(public.geo_respostas_atrasadas(10)), 1, 'a que demorou é consultada');
  perform teste.igual(jsonb_array_length(public.geo_respostas_atrasadas(10)), 0, 'não de novo na mesma meia hora');
end $$;
update public.geo_respostas set enviada_em = now() - interval '25 hours' where rodada_id = teste.valor('geo_rodada')::uuid and estado = 'aguardando';
do $$
declare
  v_rodada uuid := teste.valor('geo_rodada')::uuid;
  v jsonb;
begin
  perform public.geo_rodadas_para_enviar(10);
  perform teste.igual((select erro from public.geo_respostas where rodada_id = v_rodada and estado = 'erro' and erro = 'sem_retorno'), 'sem_retorno',
    'sem retorno em 24 horas');
  perform teste.igual((select estado from public.geo_rodadas where id = v_rodada), 'analisando', 'coleta fechada');
  v := public.geo_rodadas_para_recomendar(5);
  perform teste.igual(v -> 0 ->> 'rodada', v_rodada::text, 'vai para a recomendação');
  perform teste.espera_erro(format($q$ select public.geo_concluir_rodada(%L, '{"x": 1}', 0) $q$, v_rodada), 'dados_invalidos');
  perform public.geo_concluir_rodada(v_rodada, '[{"titulo": "Apareça no guia", "porque": "É a fonte mais citada", "acao": "Peça a inclusão"}]', 0.002);
  perform teste.igual((select estado from public.geo_rodadas where id = v_rodada), 'pronta', 'pronta');
  perform teste.igual((select custo_ia_usd from public.geo_rodadas where id = v_rodada), 0.0024::numeric, 'custo da IA: extração e recomendação');
  perform teste.igual((select count(*) from public.eventos where tipo = 'geo.rodada_concluida' and dados ->> 'rodada' = v_rodada::text)::int, 1, 'evento');
end $$;
reset role;

-- A rodada que fecha sem nenhuma resposta diz por quê: a DataForSEO recusou pela conta da plataforma (40104 em 21/10).
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
  v_rodada uuid;
begin
  insert into public.geo_rodadas (empresa_id, por, estado) values (v_norte, 'agenda', 'analisando') returning id into v_rodada;
  insert into public.geo_respostas (rodada_id, empresa_id, pergunta, motor, estado, erro) values
    (v_rodada, v_norte, 'Qual a melhor loja?', 'chatgpt', 'erro', 'dataforseo_nao_verificada'),
    (v_rodada, v_norte, 'Qual a melhor loja?', 'gemini', 'erro', 'dataforseo_nao_verificada');
  perform public.geo_concluir_rodada(v_rodada, null, 0);
  perform teste.igual((select estado || ' ' || erro from public.geo_rodadas where id = v_rodada), 'erro dataforseo_nao_verificada', 'a rodada sem resposta diz o motivo da DataForSEO');
  update public.geo_rodadas set estado = 'analisando', erro = null where id = v_rodada;
  update public.geo_respostas set erro = 'sem_retorno' where rodada_id = v_rodada;
  perform public.geo_concluir_rodada(v_rodada, null, 0);
  perform teste.igual((select erro from public.geo_rodadas where id = v_rodada), 'sem_respostas', 'sem motivo da conta: o de sempre');
  delete from public.geo_rodadas where id = v_rodada;
end $$;

-- ─── Leitura do resultado ────────────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
declare
  v jsonb := public.geo_resultados(teste.valor('norte')::uuid, 12);
  r jsonb;
begin
  perform teste.igual(jsonb_array_length(v), 1, 'uma rodada com resultado');
  perform teste.igual(jsonb_array_length(v -> 0 -> 'respostas'), 4, 'as quatro respostas');
  perform teste.igual(v -> 0 -> 'recomendacoes' -> 0 ->> 'titulo', 'Apareça no guia', 'com as recomendações');
  r := public.geo_resposta(teste.valor('geo_chat')::uuid);
  perform teste.igual(r ->> 'texto', 'A Norte e a Rival Moda são as mais lembradas.', 'o texto da resposta');
  perform teste.igual(jsonb_array_length(r -> 'citacoes'), 3, 'as fontes');
  perform teste.igual((public.geo_da_empresa(teste.valor('norte')::uuid) -> 'rodadas' -> 0 ->> 'prontas')::int, 4, 'rodada com as quatro fechadas');
  -- "Rodar agora" de novo, antes de 24 horas: espera.
  perform teste.espera_erro(format($q$ select public.geo_pedir_rodada(%L) $q$, teste.valor('norte')), 'rodada_recente');
end $$;
select teste.como('carla.dias');
do $$
begin
  perform teste.espera_erro(format($q$ select public.geo_resposta(%L) $q$, teste.valor('geo_chat')), 'nao_encontrado');
end $$;
reset role;

-- ─── Reprocessar e a agenda semanal ──────────────────────────────────────────────────────────────────────────

set role service_role;
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
begin
  perform teste.igual(jsonb_array_length(public.geo_resultados_do_job(v_norte) -> 'rodadas'), 1, 'o servidor lê o resultado');
  perform teste.igual(jsonb_array_length(public.geo_resultados_do_job(v_norte) -> 'marcas'), 2, 'com as marcas');
  perform teste.igual(public.geo_reprocessar(v_norte, 'geo-1'), 0, 'mesma versão: nada volta');
  perform teste.igual(public.geo_reprocessar(v_norte, 'geo-2'), 1, 'versão nova: a extraída volta');
  perform teste.igual((select estado from public.geo_respostas where id = teste.valor('geo_chat')::uuid), 'recebida', 'pronta para extrair de novo');
end $$;
reset role;

update public.geo_monitores set proxima_em = now() - interval '1 minute' where empresa_id = teste.valor('norte')::uuid;
set role service_role;
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
begin
  perform teste.igual(jsonb_array_length(public.geo_rodadas_para_enviar(100)), 4, 'a agenda abre a rodada da semana');
  perform teste.igual((select count(*) from public.geo_rodadas where empresa_id = v_norte and por = 'agenda')::int, 1, 'uma rodada da agenda');
  perform teste.igual((select proxima_em > now() from public.geo_monitores where empresa_id = v_norte), true, 'próxima coleta marcada');
end $$;
reset role;
update public.geo_monitores set proxima_em = now() - interval '1 minute' where empresa_id = teste.valor('norte')::uuid;
set role service_role;
do $$
begin
  perform public.geo_rodadas_para_enviar(100);
  perform teste.igual((select count(*) from public.geo_rodadas where empresa_id = teste.valor('norte')::uuid and por = 'agenda')::int, 1,
    'com uma rodada coletando, a agenda não abre outra');
end $$;
reset role;

-- Desligado, a agenda não coleta.
set role authenticated;
select teste.como('arthur');
select public.geo_configurar(teste.valor('norte')::uuid, false, array['chatgpt']);
reset role;
update public.geo_rodadas set estado = 'pronta' where empresa_id = teste.valor('norte')::uuid;
update public.geo_monitores set proxima_em = now() - interval '1 minute' where empresa_id = teste.valor('norte')::uuid;
set role service_role;
do $$
begin
  perform public.geo_rodadas_para_enviar(100);
  perform teste.igual((select count(*) from public.geo_rodadas where empresa_id = teste.valor('norte')::uuid and por = 'agenda')::int, 1,
    'monitor desligado: nenhuma rodada nova');
end $$;
reset role;

-- ─── Limpeza ─────────────────────────────────────────────────────────────────────────────────────────────────

delete from public.geo_rodadas where empresa_id in (teste.valor('norte')::uuid, teste.valor('aurora')::uuid);
delete from public.geo_perguntas where empresa_id in (teste.valor('norte')::uuid, teste.valor('aurora')::uuid);
delete from public.geo_temas where empresa_id in (teste.valor('norte')::uuid, teste.valor('aurora')::uuid);
delete from public.geo_marcas where empresa_id in (teste.valor('norte')::uuid, teste.valor('aurora')::uuid);
delete from public.geo_monitores where empresa_id in (teste.valor('norte')::uuid, teste.valor('aurora')::uuid);

\echo 'monitor de GEO: todos os testes passaram'
