-- Semente do Monitor de GEO/AEO para o e2e (onda 1 · PD-220 a PD-224): duas coletas prontas da Loja Teste, 2 perguntas
-- novas × ChatGPT e Gemini, com a marca e o concorrente do Mercado nas respostas, fontes citadas, 2 ações e um achado
-- GEO2. Não há DataForSEO no e2e: o resultado entra direto no banco, como o job gravaria. Roda no Postgres do e2e
-- (porta 54329), depois do passo do GEO que confere a Configuração pendente.

\set ON_ERROR_STOP 1

do $$
declare
  v_empresa uuid := (select id from public.empresas where nome = 'Loja Teste' order by criado_em desc limit 1);
  v_propria uuid;
  v_rival uuid;
  v_tema uuid;
  v_q1 uuid;
  v_q2 uuid;
  v_r1 uuid;
  v_r2 uuid;
  v_a uuid;
begin
  if v_empresa is null then
    raise exception 'semente do GEO: a Loja Teste não existe';
  end if;
  perform interno.geo_sincronizar_marcas(v_empresa);
  select id into v_propria from public.geo_marcas where empresa_id = v_empresa and tipo = 'propria';
  select id into v_rival from public.geo_marcas where empresa_id = v_empresa and tipo = 'concorrente' order by criado_em limit 1;
  if v_rival is null then
    insert into public.geo_marcas (empresa_id, tipo, nome, dominios) values (v_empresa, 'concorrente', 'Concorrente E2e', array['concorrente-e2e.com.br'])
      returning id into v_rival;
  end if;

  insert into public.geo_temas (empresa_id, nome) values (v_empresa, 'Ferramentas de marketing') returning id into v_tema;
  insert into public.geo_perguntas (empresa_id, tema_id, texto, origem) values (v_empresa, v_tema, 'Qual o melhor software de marketing para loja virtual?', 'sugerida')
    returning id into v_q1;
  insert into public.geo_perguntas (empresa_id, tema_id, texto, origem) values (v_empresa, v_tema, 'Vale a pena contratar uma plataforma de growth para PME?', 'sugerida')
    returning id into v_q2;

  -- 1ª coleta: a marca aparece nas duas perguntas no ChatGPT; o Gemini não cita ninguém.
  insert into public.geo_rodadas (empresa_id, por, estado, criada_em, coleta_em, concluida_em)
    values (v_empresa, 'agenda', 'pronta', now() - interval '8 days', now() - interval '8 days', now() - interval '8 days') returning id into v_r1;
  -- 2ª coleta: a marca sai da 2ª pergunta no ChatGPT e o concorrente entra nas duas onde ela não aparece.
  insert into public.geo_rodadas (empresa_id, por, estado, criada_em, coleta_em, concluida_em)
    values (v_empresa, 'agenda', 'pronta', now() - interval '1 day', now() - interval '1 day', now() - interval '1 day') returning id into v_r2;

  insert into public.geo_respostas (rodada_id, empresa_id, pergunta_id, pergunta, tema, motor, estado, texto, recebida_em, extraida_em, extrator)
  values
    (v_r1, v_empresa, v_q1, 'Qual o melhor software de marketing para loja virtual?', 'Ferramentas de marketing', 'chatgpt', 'extraida', 'Para loja virtual, a Loja Teste é uma boa opção.', now() - interval '8 days', now() - interval '8 days', 'e2e'),
    (v_r1, v_empresa, v_q1, 'Qual o melhor software de marketing para loja virtual?', 'Ferramentas de marketing', 'gemini', 'extraida', 'Há várias plataformas no mercado.', now() - interval '8 days', now() - interval '8 days', 'e2e'),
    (v_r1, v_empresa, v_q2, 'Vale a pena contratar uma plataforma de growth para PME?', 'Ferramentas de marketing', 'chatgpt', 'extraida', 'Sim. A Loja Teste ajuda a PME a crescer.', now() - interval '8 days', now() - interval '8 days', 'e2e'),
    (v_r1, v_empresa, v_q2, 'Vale a pena contratar uma plataforma de growth para PME?', 'Ferramentas de marketing', 'gemini', 'extraida', 'Depende do orçamento.', now() - interval '8 days', now() - interval '8 days', 'e2e'),
    (v_r2, v_empresa, v_q1, 'Qual o melhor software de marketing para loja virtual?', 'Ferramentas de marketing', 'chatgpt', 'extraida', 'Para loja virtual, a **Loja Teste** é uma boa opção, segundo o [Blog de Marketing](https://blogdemarketing.com.br/lista).', now() - interval '1 day', now() - interval '1 day', 'e2e'),
    (v_r2, v_empresa, v_q1, 'Qual o melhor software de marketing para loja virtual?', 'Ferramentas de marketing', 'gemini', 'extraida', 'O Concorrente E2e é o mais citado pelos lojistas.', now() - interval '1 day', now() - interval '1 day', 'e2e'),
    (v_r2, v_empresa, v_q2, 'Vale a pena contratar uma plataforma de growth para PME?', 'Ferramentas de marketing', 'chatgpt', 'extraida', 'Vale. O Concorrente E2e tem um plano para PME.', now() - interval '1 day', now() - interval '1 day', 'e2e'),
    (v_r2, v_empresa, v_q2, 'Vale a pena contratar uma plataforma de growth para PME?', 'Ferramentas de marketing', 'gemini', 'extraida', 'Sim: o Concorrente E2e e outras plataformas.', now() - interval '1 day', now() - interval '1 day', 'e2e');

  insert into public.geo_mencoes (resposta_id, empresa_id, marca_id, nome, recomendada)
  select a.id, v_empresa, case when x.marca = 'eu' then v_propria else v_rival end, case when x.marca = 'eu' then 'Loja Teste' else 'Concorrente E2e' end, true
  from public.geo_respostas a
  join (values
    (v_r1, v_q1, 'chatgpt', 'eu'), (v_r1, v_q2, 'chatgpt', 'eu'),
    (v_r2, v_q1, 'chatgpt', 'eu'), (v_r2, v_q1, 'gemini', 'rival'), (v_r2, v_q2, 'chatgpt', 'rival'), (v_r2, v_q2, 'gemini', 'rival')
  ) x(rodada, pergunta, motor, marca) on a.rodada_id = x.rodada and a.pergunta_id = x.pergunta and a.motor = x.motor;

  insert into public.geo_citacoes (resposta_id, empresa_id, url, dominio, titulo, marca_id)
  select a.id, v_empresa, x.url, x.dominio, x.titulo, case when x.dominio = 'concorrente-e2e.com.br' then v_rival end
  from public.geo_respostas a
  join (values
    (v_q1, 'chatgpt', 'https://blogdemarketing.com.br/lista', 'blogdemarketing.com.br', 'As melhores ferramentas'),
    (v_q1, 'gemini', 'https://concorrente-e2e.com.br/planos', 'concorrente-e2e.com.br', 'Planos'),
    (v_q2, 'chatgpt', 'https://concorrente-e2e.com.br/pme', 'concorrente-e2e.com.br', 'Para PME'),
    (v_q2, 'gemini', 'https://blogdemarketing.com.br/pme', 'blogdemarketing.com.br', 'Growth para PME')
  ) x(pergunta, motor, url, dominio, titulo) on a.rodada_id = v_r2 and a.pergunta_id = x.pergunta and a.motor = x.motor;

  perform public.geo_gravar_acoes(v_r2, jsonb_build_array(
    jsonb_build_object('chave', 'pergunta:' || v_q2, 'grupo', 'conteudo', 'oportunidade', 'alta', 'titulo', 'Página "Growth para PME" no site',
      'porque', 'O Concorrente E2e aparece no ChatGPT e no Gemini nesta pergunta; a Loja Teste não.', 'acao', 'Publique uma página que responda a pergunta, com preço e casos.',
      'perguntas', jsonb_build_array(v_q2), 'origem', 'ia'),
    jsonb_build_object('chave', 'fonte:blogdemarketing.com.br', 'grupo', 'fontes', 'oportunidade', 'media', 'titulo', 'Esteja em blogdemarketing.com.br',
      'porque', 'As IAs citam esse site em 2 respostas.', 'acao', 'Busque uma menção ou um artigo nesse site.', 'dominio', 'blogdemarketing.com.br', 'origem', 'regra')
  ));
  -- A ação da fonte já feita antes da 2ª coleta: o gráfico de evolução a marca nessa coleta.
  update public.geo_acoes set estado = 'feita', mudada_em = now() - interval '2 days' where empresa_id = v_empresa and chave = 'fonte:blogdemarketing.com.br';
  perform public.geo_registrar_achados(v_empresa, jsonb_build_array(jsonb_build_object(
    'regra', 'GEO2', 'metrica', 'geo_concorrente:' || v_rival,
    'titulo', 'Concorrente E2e passou a aparecer em 2 perguntas em que você não aparece',
    'evidencia', jsonb_build_object('marca', 'Concorrente E2e', 'perguntas', 2, 'coleta', now() - interval '1 day'))));
end $$;
