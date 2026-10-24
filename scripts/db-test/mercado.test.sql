-- Testes do Mercado (supabase/migrations/*_mercado_concorrentes_e_tendencias.sql · PD-110 a PD-116): projeto pelo site,
-- concorrentes, páginas que anunciam (anunciante global, uma coleta para todos os espaços), anúncios com primeira e
-- última vez vistos, palavras com posição, termos, acompanhamentos, cache e limite do mês. Usa a Norte e a Aurora da
-- fundação (Arthur é Administrador das duas; "fora" não é de nenhuma).

\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- ─── Domínio ─────────────────────────────────────────────────────────────────────────────────────────────────

do $$
begin
  perform teste.igual(interno.dominio_limpo('https://www.Escale.biz/blog?x=1'), 'escale.biz', 'domínio sem protocolo, www e caminho');
  perform teste.igual(interno.dominio_limpo('loja.exemplo.com.br:8080'), 'loja.exemplo.com.br', 'subdomínio fica, porta sai');
  perform teste.igual(interno.dominio_limpo('teste'), null::text, 'sem ponto não é domínio');
  perform teste.igual(interno.dominio_limpo('a b.com'), null::text, 'espaço não é domínio');
  perform teste.igual(interno.nome_do_dominio('vk-metrics.com.br'), 'Vk Metrics', 'nome a partir do domínio');
end $$;

-- ─── Projeto e concorrentes ──────────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('arthur');
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
  v jsonb;
begin
  perform teste.espera_erro(format($q$ select public.salvar_projeto_de_mercado(%L, null, 2) $q$, v_norte), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_projeto_de_mercado(%L, 'não é site') $q$, v_norte), 'dados_invalidos');
  v := public.salvar_projeto_de_mercado(v_norte, 'https://www.Norte.com.br/loja');
  perform teste.igual(v ->> 'dominio', 'norte.com.br', 'o projeto guarda o domínio limpo');
  perform teste.igual((v ->> 'etapa')::int, 1, 'começa na etapa 1');
  v := public.salvar_projeto_de_mercado(v_norte, null, 3);
  perform teste.igual((v ->> 'etapa')::int || ' ' || (v ->> 'dominio'), '3 norte.com.br', 'andar a etapa mantém o site');
  perform teste.igual((select count(*) from public.eventos where empresa_id = v_norte and tipo = 'mercado.projeto_criado')::int, 1, 'evento do projeto');

  v := public.adicionar_concorrentes(v_norte, array['concorrente-a.com.br', 'https://www.B.com/', 'norte.com.br', 'lixo', 'concorrente-a.com.br'], 'sugerido');
  perform teste.igual(jsonb_array_length(v), 2, 'entram só os domínios novos, sem o próprio site nem o inválido');
  perform teste.igual((select nome from public.concorrentes where empresa_id = v_norte and dominio = 'concorrente-a.com.br'), 'Concorrente A', 'nome pelo domínio');
  v := public.adicionar_concorrentes(v_norte, array['c.com.br'], 'csv', array['Marca C']);
  perform teste.igual((select nome || ' ' || origem from public.concorrentes where dominio = 'c.com.br'), 'Marca C csv', 'nome do CSV');
  perform teste.espera_erro(format($q$ select public.adicionar_concorrentes(%L, array['x.com'], 'chute') $q$, v_norte), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.adicionar_concorrentes(%L,
    array['d1.com','d2.com','d3.com','d4.com','d5.com','d6.com','d7.com','d8.com'], 'manual') $q$, v_norte), 'limite_concorrentes');
  perform teste.igual((select count(*) from public.concorrentes where empresa_id = v_norte)::int, 3, 'o limite desfaz o lote inteiro');

  v := public.mercado_da_empresa(v_norte);
  perform teste.igual(jsonb_array_length(v -> 'concorrentes'), 3, 'a tela lê os concorrentes');
  perform teste.igual(v -> 'projeto' ->> 'dominio', 'norte.com.br', 'e o projeto');
  perform teste.igual((v ->> 'limiteAtingido')::boolean, false, 'o limite do mês não foi atingido');
  perform teste.igual((v -> 'concorrentes' -> 0 -> 'anuncios' ->> 'ativos')::int, 0, 'sem anúncio ainda');

  perform public.renomear_concorrente((select id from public.concorrentes where dominio = 'b.com'), 'Marca B');
  perform teste.igual(public.concorrente_do_mercado((select id from public.concorrentes where dominio = 'b.com')) ->> 'empresaNome', 'Norte', 'o concorrente para a API, com a empresa');
  perform teste.espera_erro(format($q$ select public.renomear_concorrente(%L, ' ') $q$, (select id from public.concorrentes where dominio = 'b.com')), 'nome_obrigatorio');

  -- Trocar o site: o novo site sai da lista de concorrentes.
  perform public.salvar_projeto_de_mercado(v_norte, 'c.com.br');
  perform teste.igual((select count(*) from public.concorrentes where empresa_id = v_norte and dominio = 'c.com.br')::int, 0, 'o próprio site não é concorrente');
  perform public.salvar_projeto_de_mercado(v_norte, 'norte.com.br');

  -- Escrita direta: nunca.
  perform teste.espera_erro(format($q$ insert into public.concorrentes (empresa_id, dominio, nome, origem) values (%L, 'z.com', 'Z', 'manual') $q$, v_norte), 'permission denied');
  perform teste.espera_erro($q$ select count(*) from public.anunciantes $q$, 'permission denied');
  perform teste.espera_erro($q$ select count(*) from public.anuncios_do_mercado $q$, 'permission denied');
  perform teste.espera_erro($q$ select public.mercado_cache_ler('x') $q$, 'permission denied');
end $$;

select teste.como('fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.mercado_da_empresa(%L) $q$, teste.valor('norte')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.mercado_acesso(%L) $q$, teste.valor('norte')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.adicionar_concorrentes(%L, array['x.com'], 'manual') $q$, teste.valor('norte')), 'sem_permissao');
  perform teste.igual((select count(*) from public.concorrentes)::int, 0, 'de fora não vê concorrente nenhum');
  perform teste.igual((select count(*) from public.mercado_projetos)::int, 0, 'nem o projeto');
end $$;

-- ─── Páginas que anunciam ────────────────────────────────────────────────────────────────────────────────────

select teste.como('arthur');
do $$
declare
  v_a uuid := (select id from public.concorrentes where dominio = 'concorrente-a.com.br');
  v jsonb;
begin
  v := public.confirmar_pagina(v_a, 'meta', '1001', 'Página A', '{"instagram": "concorrentea"}');
  perform teste.igual((v ->> 'novo')::boolean, true, 'a página nova liga ao concorrente');
  perform teste.guarda('anunciante_a', v ->> 'anunciante');
  v := public.confirmar_pagina(v_a, 'meta', '1001', 'Página A', '{}');
  perform teste.igual((v ->> 'novo')::boolean, false, 'confirmar de novo não duplica');
  perform public.confirmar_pagina(v_a, 'meta', '1002', 'Fundador da A');
  perform public.confirmar_pagina(v_a, 'meta', '1003', 'Outra');
  perform teste.espera_erro(format($q$ select public.confirmar_pagina(%L, 'meta', '1004', 'Quarta') $q$, v_a), 'limite_paginas');
  perform teste.espera_erro(format($q$ select public.confirmar_pagina(%L, 'tiktok', '1', 'X') $q$, v_a), 'dados_invalidos');
  perform public.remover_pagina((select (x ->> 'id')::uuid from jsonb_array_elements(public.concorrente(v_a) -> 'paginas') x where x ->> 'idExterno' = '1003'));
  perform teste.igual(jsonb_array_length(public.concorrente(v_a) -> 'paginas'), 2, 'remover a página');
  perform public.confirmar_pagina(v_a, 'google', 'AR123', 'Concorrente A Ltda');

  -- A Aurora acompanha o mesmo concorrente: a página é a mesma (uma coleta só).
  perform public.adicionar_concorrentes(teste.valor('aurora')::uuid, array['concorrente-a.com.br'], 'manual');
  perform public.confirmar_pagina((select id from public.concorrentes where empresa_id = teste.valor('aurora')::uuid), 'meta', '1001', 'Página A');
end $$;

-- ─── Coleta (chave secreta) ──────────────────────────────────────────────────────────────────────────────────

reset role;
do $$
begin
  perform teste.igual((select count(*) from public.anunciantes where plataforma = 'meta' and id_externo = '1001')::int, 1, 'um anunciante para os dois espaços');
end $$;
set role service_role;
select teste.como_job();
do $$
declare
  v_anunciante uuid := teste.valor('anunciante_a')::uuid;
  v jsonb;
begin
  v := public.mercado_anunciantes_a_coletar(50);
  perform teste.igual(jsonb_array_length(v), 3, 'as páginas confirmadas entram na coleta (a removida, sem concorrente, não)');

  v := public.mercado_gravar_anuncios(v_anunciante, $j$[
    {"idExterno": "ad1", "formato": "video", "ativo": true, "plataformas": ["facebook", "instagram"], "texto": "Promo", "midiaUrl": "https://cdn.exemplo/1.jpg", "inicio": "2026-10-15T07:00:00Z"},
    {"idExterno": "ad2", "formato": "imagem", "ativo": true, "plataformas": ["instagram"], "titulo": "Novo", "midiaUrl": "https://cdn.exemplo/2.jpg", "inicio": "2026-08-01"},
    {"idExterno": "", "formato": "imagem"}
  ]$j$, true);
  perform teste.igual(jsonb_array_length(v), 2, 'os dois anúncios pedem a cópia da mídia');
  perform public.mercado_midia_copiada((select id from public.anuncios_do_mercado where id_externo = 'ad1'), 'meta/x/ad1.jpg');
  perform teste.igual((select coletado_em is not null and proxima_coleta_em > now() + interval '19 hours' from public.anunciantes where id = v_anunciante), true,
    'a coleta marca a próxima para o dia seguinte');

  -- Na coleta seguinte, completa, o ad2 não veio: sai.
  v := public.mercado_gravar_anuncios(v_anunciante, '[{"idExterno": "ad1", "formato": "video", "ativo": true, "plataformas": ["facebook"]}]', true);
  perform teste.igual((select ativo from public.anuncios_do_mercado where id_externo = 'ad2'), false, 'o que não veio na coleta completa saiu');
  perform teste.igual((select saiu_em is not null from public.anuncios_do_mercado where id_externo = 'ad2'), true, 'com a data de saída');
  perform teste.igual((select texto from public.anuncios_do_mercado where id_externo = 'ad1'), 'Promo', 'o texto que não veio fica');
  perform teste.igual((select inicio from public.anuncios_do_mercado where id_externo = 'ad1'), date '2026-10-15', 'o início vem da biblioteca');
  perform teste.igual(jsonb_array_length(v), 1, 'só o ad2 segue sem mídia copiada');

  -- Coleta incompleta não tira ninguém; a falha marca e adia.
  perform public.mercado_gravar_anuncios(v_anunciante, '[]', false);
  perform teste.igual((select ativo from public.anuncios_do_mercado where id_externo = 'ad1'), true, 'coleta incompleta não tira o ativo');
  perform public.mercado_gravar_anuncios(v_anunciante, null, false, 'HTTP 500');
  perform teste.igual((select falha from public.anunciantes where id = v_anunciante), 'HTTP 500', 'a falha fica no anunciante');
end $$;
reset role;

set role authenticated;
select teste.como('arthur');
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
  v jsonb;
begin
  v := public.anuncios_dos_concorrentes(v_norte);
  perform teste.igual(jsonb_array_length(v), 1, 'a biblioteca mostra os ativos');
  perform teste.igual(v -> 0 -> 'concorrente' ->> 'nome', 'Concorrente A', 'com o concorrente');
  perform teste.igual(v -> 0 ->> 'midiaCaminho', 'meta/x/ad1.jpg', 'e o criativo copiado');
  perform teste.igual(jsonb_array_length(public.anuncios_dos_concorrentes(v_norte, null, null, null, false)), 2, 'com os encerrados');
  perform teste.igual(jsonb_array_length(public.anuncios_dos_concorrentes(v_norte, null, 'google')), 0, 'filtro de plataforma');
  perform teste.igual(jsonb_array_length(public.anuncios_dos_concorrentes(v_norte, null, null, 'video')), 1, 'filtro de formato');
  v := public.concorrente((select id from public.concorrentes where empresa_id = v_norte and dominio = 'concorrente-a.com.br'));
  perform teste.igual((v -> 'anuncios' ->> 'ativos')::int, 1, 'indicador: ativos');
  perform teste.igual(v -> 'anuncios' ->> 'formatoMaisUsado', 'video', 'indicador: formato que mais usa');
  perform teste.igual(jsonb_array_length(v -> 'paginas'), 3, 'as páginas do concorrente');
  -- A Aurora vê o mesmo anúncio pela página dela.
  perform teste.igual(jsonb_array_length(public.anuncios_dos_concorrentes(teste.valor('aurora')::uuid)), 1, 'outro espaço lê a mesma coleta');
end $$;

select teste.como('fora');
do $$
begin
  perform teste.espera_erro(format($q$ select public.anuncios_dos_concorrentes(%L) $q$, teste.valor('norte')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.concorrente_do_mercado(%L) $q$, (select id from public.concorrentes limit 1)), 'nao_encontrado');
end $$;

-- ─── Palavras, termos e acompanhamentos ──────────────────────────────────────────────────────────────────────

select teste.como('arthur');
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
  v_a uuid := (select id from public.concorrentes where empresa_id = teste.valor('norte')::uuid and dominio = 'concorrente-a.com.br');
  v jsonb;
begin
  perform teste.igual(public.salvar_palavras(v_norte, array['Camiseta  Básica', 'camiseta básica', ' ', 'jaqueta jeans']), 2, 'palavras em minúsculas, sem repetir');
  perform teste.espera_erro(format($q$ select public.salvar_palavras(%L, array[]::text[]) $q$, v_norte), 'dados_invalidos');
  perform teste.igual(jsonb_array_length(public.palavras_do_mercado(v_norte)), 2, 'a tela lê as palavras');

  v := public.salvar_termo(v_norte, '  Moda   Praia ');
  perform teste.igual(v ->> 'termo', 'moda praia', 'termo limpo');
  perform teste.igual((public.salvar_termo(v_norte, 'moda praia') ->> 'id'), v ->> 'id', 'o mesmo termo não duplica');
  perform teste.espera_erro(format($q$ select public.salvar_termo(%L, '') $q$, v_norte), 'dados_invalidos');

  v := public.salvar_acompanhamento(v_norte, 'blog', 'concorrente-a.com.br/blog', v_a);
  perform teste.igual(v ->> 'alvo', 'https://concorrente-a.com.br/blog', 'o blog ganha https');
  perform teste.espera_erro(format($q$ select public.salvar_acompanhamento(%L, 'blog', 'x.com') $q$, v_norte), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.salvar_acompanhamento(%L, 'site', 'sem-dominio') $q$, v_norte), 'dados_invalidos');
  perform public.salvar_acompanhamento(v_norte, 'noticia', 'Moda  Sustentável');
  perform public.salvar_acompanhamento(v_norte, 'perfil', 'https://instagram.com/concorrentea', null, 'Instagram da A');
  v := public.tendencias_da_empresa(v_norte);
  perform teste.igual(jsonb_array_length(v -> 'termos'), 1, 'Tendências: os termos');
  perform teste.igual(jsonb_array_length(v -> 'monitorados'), 2, 'Tendências: notícia e perfil (o blog fica no concorrente)');
  perform teste.igual(jsonb_array_length(public.concorrente(v_a) -> 'acompanhamentos'), 1, 'o blog aparece no concorrente');
end $$;
reset role;

set role service_role;
select teste.como_job();
do $$
declare
  v jsonb;
  v_palavra uuid := (select id from public.mercado_palavras where palavra = 'camiseta básica');
  v_blog uuid := (select id from public.mercado_acompanhamentos where tipo = 'blog');
  v_perfil uuid := (select id from public.mercado_acompanhamentos where tipo = 'perfil');
begin
  v := public.mercado_palavras_a_verificar(100);
  perform teste.igual(jsonb_array_length(v), 2, 'as palavras novas entram na conferência');
  perform teste.igual(v -> 0 ->> 'dominio', 'norte.com.br', 'com o site da empresa');
  perform public.mercado_gravar_posicao(v_palavra, 5, 'https://norte.com.br/camisetas', 1900);
  perform public.mercado_gravar_posicao(v_palavra, 3, 'https://norte.com.br/camisetas', null);
  perform teste.igual((select posicao || ' ' || posicao_anterior || ' ' || volume from public.mercado_palavras where id = v_palavra), '3 5 1900', 'posição, a anterior e o volume');
  perform teste.igual((select jsonb_array_length(historico) from public.mercado_palavras where id = v_palavra), 1, 'um ponto por dia no histórico');
  perform public.mercado_gravar_posicao((select id from public.mercado_palavras where palavra = 'jaqueta jeans'), null, null, 10);
  perform teste.igual((select posicao is null and verificada_em is not null from public.mercado_palavras where palavra = 'jaqueta jeans'), true, 'fora dos 100: sem posição');
  perform teste.igual(jsonb_array_length(public.mercado_palavras_a_verificar(100)), 0, 'conferidas não voltam antes de 7 dias');

  v := public.mercado_acompanhamentos_a_verificar(50);
  perform teste.igual(jsonb_array_length(v), 3, 'os acompanhamentos novos entram na verificação');
  perform public.mercado_gravar_acompanhamento(v_blog, '[{"titulo": "Post 1", "url": "https://a.com/1"}]', null);
  perform teste.igual((select estado || ' ' || jsonb_array_length(itens) from public.mercado_acompanhamentos where id = v_blog), 'ok 1', 'os temas do blog');
  perform public.mercado_gravar_acompanhamento(v_perfil, '[]', 'sig1');
  perform public.mercado_gravar_acompanhamento(v_perfil, '[]', 'sig2');
  perform teste.igual((select mudou_em is not null from public.mercado_acompanhamentos where id = v_perfil), true, 'mudou a página: mudou_em anda');
  perform public.mercado_gravar_acompanhamento(v_blog, null, null, 'fora do ar');
  perform teste.igual((select estado || ' ' || jsonb_array_length(itens) from public.mercado_acompanhamentos where id = v_blog), 'erro 1', 'a falha guarda os itens de antes');
end $$;

-- ─── Cache, medição e limite ─────────────────────────────────────────────────────────────────────────────────

do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
  v_chave text := repeat('a', 64);
begin
  perform public.mercado_cache_gravar(v_chave, 'dataforseo', 'x/live', '{"dado": [1]}', 0.02, interval '7 days');
  perform teste.igual(public.mercado_cache_ler(v_chave), '{"dado": [1]}'::jsonb, 'o cache devolve a resposta');
  perform public.mercado_cache_gravar(repeat('b', 64), 'dataforseo', 'x/live', '{"dado": [2]}', 0.02, interval '-1 day');
  perform teste.igual(public.mercado_cache_ler(repeat('b', 64)), null::jsonb, 'cache vencido não vale');

  perform teste.igual(public.mercado_pode_gastar(v_norte), true, 'cabe no limite');
  perform public.mercado_registrar_uso(v_norte, 'dataforseo', 'x/live', 19.99, false);
  perform public.mercado_registrar_uso(v_norte, 'dataforseo', 'x/live', 50, true);
  perform teste.igual(public.mercado_pode_gastar(v_norte), true, 'o que veio do cache não conta');
  perform public.mercado_registrar_uso(v_norte, 'searchapi', 'meta_ad_library', 0.01, false);
  perform teste.igual(public.mercado_pode_gastar(v_norte), false, 'passou de US$ 20 no mês: para');
  perform teste.igual(public.mercado_pode_gastar(teste.valor('aurora')::uuid), false, 'o limite é do espaço (a Aurora é do mesmo)');
end $$;
reset role;

do $$
begin
  perform teste.igual((select custo_usd from interno.custo_do_mercado where fornecedor = 'dataforseo' and endpoint = 'x/live'), 19.99::numeric, 'a medição soma o custo');
  perform teste.igual((select poupado_usd from interno.custo_do_mercado where fornecedor = 'dataforseo' and endpoint = 'x/live'), 50::numeric, 'e o que o cache poupou');
end $$;

set role authenticated;
select teste.como('arthur');
do $$
begin
  perform teste.igual((public.mercado_da_empresa(teste.valor('norte')::uuid) ->> 'limiteAtingido')::boolean, true, 'a tela sabe que o limite acabou');
  perform public.remover_concorrente((select id from public.concorrentes where empresa_id = teste.valor('norte')::uuid and dominio = 'concorrente-a.com.br'));
  perform teste.igual((select count(*) from public.concorrente_paginas where empresa_id = teste.valor('norte')::uuid)::int, 0, 'remover o concorrente tira as páginas dele');
  perform teste.igual((select count(*) from public.mercado_acompanhamentos where tipo = 'blog')::int, 0, 'e o blog dele');
  perform teste.igual(jsonb_array_length(public.anuncios_dos_concorrentes(teste.valor('aurora')::uuid)), 1, 'a Aurora segue com os anúncios');
end $$;
reset role;

-- Anúncio sem data de início (o LinkedIn não diz): não é novo, não entra na mediana e vem depois dos que têm data (L-028).
do $$
declare
  v_anunciante uuid := teste.valor('anunciante_a')::uuid;
  v_antes jsonb := interno.indicadores_de_anuncios(array[v_anunciante]);
  v jsonb;
begin
  insert into public.anuncios_do_mercado (anunciante_id, id_externo, formato, ativo, plataformas, primeira_vez, ultima_vez)
    values (v_anunciante, 'sem-data', 'imagem', true, array['linkedin'], now(), now());
  insert into public.anuncios_do_mercado (anunciante_id, id_externo, formato, ativo, plataformas, inicio, primeira_vez, ultima_vez)
    values (v_anunciante, 'com-data', 'imagem', true, array['facebook'], (now() at time zone 'America/Sao_Paulo')::date - 2, now() - interval '1 day', now());
  v := interno.indicadores_de_anuncios(array[v_anunciante]);
  perform teste.igual((v ->> 'ativos')::int, (v_antes ->> 'ativos')::int + 2, 'os dois contam como ativos');
  perform teste.igual((v ->> 'novos7d')::int, (v_antes ->> 'novos7d')::int + 1, 'só o com data conta como novo');
end $$;
set role authenticated;
select teste.como('arthur');
do $$
declare
  v jsonb := public.anuncios_dos_concorrentes(teste.valor('aurora')::uuid);
begin
  perform teste.igual(v -> 0 ->> 'idExterno', 'com-data', 'o mais novo é o de início mais recente, não o visto por último');
  perform teste.igual(v -> -1 ->> 'idExterno', 'sem-data', 'o sem data vem por último');
end $$;
reset role;
delete from public.anuncios_do_mercado where id_externo in ('sem-data', 'com-data');

-- Limpeza: o resto dos testes não vê o Mercado.
delete from interno.uso_do_mercado;
delete from interno.mercado_cache;

\echo 'mercado: todos os testes passaram'
