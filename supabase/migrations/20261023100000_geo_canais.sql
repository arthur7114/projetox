-- Monitor de GEO/AEO: canais separados das marcas (PD-228). A extração passa a dizer se cada citação é uma marca (quem
-- disputa o cliente com a empresa) ou um canal (rede social, app de mensagem, buscador, assistente de IA de uso geral,
-- ferramenta citada como meio: WhatsApp, Instagram, YouTube, Google, ChatGPT). Os canais continuam guardados, mas saem
-- de "quem aparece" e de "no seu lugar". A extração recebe a empresa (nome e segmento) para decidir; o reprocessamento
-- (`geo_reprocessar`) lê de novo do texto guardado, sem pagar a coleta.
--
-- Só aditiva: coluna com padrão e `create or replace` com as mesmas assinaturas.

alter table public.geo_mencoes add column tipo text not null default 'marca' check (tipo in ('marca', 'canal'));

-- Grava a extração: troca as menções da resposta (`p_mencoes`: [{marca?, nome, recomendada, tom, trecho, tipo?}]), marca a
-- versão do extrator e soma o custo da IA à rodada. Marca de outra empresa não entra; a acompanhada é sempre marca.
create or replace function public.geo_gravar_extracao(p_resposta uuid, p_extrator text, p_mencoes jsonb, p_custo_ia numeric)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  a public.geo_respostas;
  v jsonb;
  v_marca uuid;
begin
  select * into a from public.geo_respostas where id = p_resposta for update;
  if a.id is null or a.estado not in ('recebida', 'extraida') or nullif(btrim(coalesce(p_extrator, '')), '') is null then
    raise exception 'dados_invalidos';
  end if;
  delete from public.geo_mencoes where resposta_id = p_resposta;
  for v in select * from jsonb_array_elements(coalesce(p_mencoes, '[]'::jsonb)) limit 40 loop
    continue when nullif(btrim(coalesce(v ->> 'nome', '')), '') is null;
    v_marca := (select m.id from public.geo_marcas m where m.empresa_id = a.empresa_id and m.id::text = v ->> 'marca');
    insert into public.geo_mencoes (resposta_id, empresa_id, marca_id, nome, recomendada, tom, trecho, tipo)
      values (p_resposta, a.empresa_id, v_marca,
              left(btrim(v ->> 'nome'), 120), coalesce((v ->> 'recomendada')::boolean, false),
              case when v ->> 'tom' in ('positivo', 'neutro', 'negativo') then v ->> 'tom' else 'neutro' end,
              left(nullif(btrim(v ->> 'trecho'), ''), 400),
              case when v_marca is null and v ->> 'tipo' = 'canal' then 'canal' else 'marca' end);
  end loop;
  update public.geo_respostas set estado = 'extraida', extrator = left(p_extrator, 40), extraida_em = now() where id = p_resposta;
  update public.geo_rodadas set custo_ia_usd = custo_ia_usd + greatest(coalesce(p_custo_ia, 0), 0) where id = a.rodada_id;
  perform interno.geo_fechar_coletas();
end;
$$;

-- As respostas recebidas, para extrair: a pergunta, o texto, as fontes, as marcas acompanhadas e a empresa (nome e
-- segmento, para a IA separar o concorrente do canal).
create or replace function public.geo_respostas_para_extrair(p_limite integer default 20)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(x.j), '[]'::jsonb) from (
    select jsonb_build_object(
      'resposta', a.id, 'empresa', a.empresa_id, 'rodada', a.rodada_id, 'motor', a.motor, 'pergunta', a.pergunta, 'texto', a.texto,
      'negocio', (select jsonb_build_object('nome', e.nome, 'segmento', e.segmento, 'descricao', e.descricao) from public.empresas e where e.id = a.empresa_id),
      'citacoes', coalesce((select jsonb_agg(jsonb_build_object('url', c.url, 'dominio', c.dominio, 'marca', c.marca_id)) from public.geo_citacoes c
                            where c.resposta_id = a.id), '[]'::jsonb),
      'marcas', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'tipo', m.tipo, 'nome', m.nome, 'apelidos', to_jsonb(m.apelidos),
                                                              'dominios', to_jsonb(m.dominios)))
                          from public.geo_marcas m where m.empresa_id = a.empresa_id), '[]'::jsonb)
    ) as j
    from public.geo_respostas a
    where a.estado = 'recebida'
    order by a.recebida_em
    limit greatest(1, least(coalesce(p_limite, 20), 100))
  ) x
$$;

-- As respostas das últimas rodadas com resultado (sem o texto): quem aparece em cada uma (marca ou canal) e as fontes.
create or replace function interno.geo_resultados(p_empresa uuid, p_rodadas integer)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', r.id, 'por', r.por, 'estado', r.estado, 'criadaEm', r.criada_em, 'concluidaEm', r.concluida_em,
      'recomendacoes', r.recomendacoes,
      'respostas', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', a.id, 'pergunta', a.pergunta_id, 'texto', a.pergunta, 'tema', a.tema, 'motor', a.motor, 'estado', a.estado,
          'mencoes', coalesce((select jsonb_agg(jsonb_build_object('marca', m.marca_id, 'nome', m.nome, 'recomendada', m.recomendada,
                                                                   'tom', m.tom, 'tipo', m.tipo) order by m.id)
                               from public.geo_mencoes m where m.resposta_id = a.id), '[]'::jsonb),
          'citacoes', coalesce((select jsonb_agg(jsonb_build_object('url', c.url, 'dominio', c.dominio, 'titulo', c.titulo,
                                                                    'marca', c.marca_id) order by c.id)
                                from public.geo_citacoes c where c.resposta_id = a.id), '[]'::jsonb)
        ) order by a.pergunta, a.motor)
        from public.geo_respostas a where a.rodada_id = r.id), '[]'::jsonb)
    ) order by r.criada_em)
    from (select * from public.geo_rodadas r0
          where r0.empresa_id = p_empresa and r0.estado in ('coletando', 'analisando', 'pronta')
          order by r0.criada_em desc limit greatest(1, least(coalesce(p_rodadas, 12), 26))) r
  ), '[]'::jsonb)
$$;

-- Uma resposta com o texto, para a pessoa ler o que a IA disse (as menções com o tipo).
create or replace function public.geo_resposta(p_resposta uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  a public.geo_respostas;
begin
  select * into a from public.geo_respostas where id = p_resposta;
  if a.id is null or not interno.e_membro(a.empresa_id) then
    raise exception 'nao_encontrado';
  end if;
  return jsonb_build_object(
    'id', a.id, 'rodada', a.rodada_id, 'pergunta', a.pergunta, 'tema', a.tema, 'motor', a.motor, 'estado', a.estado,
    'texto', a.texto, 'modelo', a.modelo, 'recebidaEm', a.recebida_em,
    'mencoes', coalesce((select jsonb_agg(jsonb_build_object('marca', m.marca_id, 'nome', m.nome, 'recomendada', m.recomendada,
                                                             'tom', m.tom, 'trecho', m.trecho, 'tipo', m.tipo) order by m.id)
                         from public.geo_mencoes m where m.resposta_id = a.id), '[]'::jsonb),
    'citacoes', coalesce((select jsonb_agg(jsonb_build_object('url', c.url, 'dominio', c.dominio, 'titulo', c.titulo, 'marca', c.marca_id)
                                           order by c.id)
                          from public.geo_citacoes c where c.resposta_id = a.id), '[]'::jsonb)
  );
end;
$$;
