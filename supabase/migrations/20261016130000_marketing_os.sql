-- PD-090 · PD-085: o Marketing OS de verdade. Os agentes rodam no servidor (server/rotas/agentes.ts) e as conversas
-- com eles ganham a barra lateral de conversas (padrão ChatGPT e Claude): renomear, fixar, excluir e buscar.
--
--   contexto     tudo o que a API precisa para rodar um agente numa chamada: pessoa, empresa e o contexto dela, a conta
--                da Meta Ads, as outras fontes conectadas, o saldo do espaço e a conversa pedida (nova, minha ou de outro),
--                com o histórico gravado (a API conversa a partir dele, não do que o navegador manda)
--   conversas    `fixada` (fica no topo da barra); a lista ganha busca e o fixar; renomear, fixar e excluir só pela dona;
--                o título da IA entra só no lugar do provisório
--   mensagens    o que a tela muda sem o modelo (Útil, a resposta à proposta, anexar a entrega ao achado) muda só aquela
--                parte da mensagem, com a conversa travada: a gravação de um turno novo não se perde e dois cliques não
--                registram duas vezes
--   achado       a proposta do agente de mover verba entre campanhas não muda o total do mês: no achado de orçamento ela
--                entra só no histórico (PD-062), por `anotar_achado`; nos outros achados é decisão (`triar_achado`)

-- ─── Contexto do agente ──────────────────────────────────────────────────────────────────────────────────────

/**
 * O contexto de uma conversa com um agente. `conversa`: estado 'nova' (o id está livre), 'minha' (desta pessoa e desta
 * empresa, com o agente, o título, as mensagens gravadas e o tamanho delas) ou 'outra' (o id é de outra conversa: a API
 * recusa sem dizer de quem).
 */
create function public.contexto_do_marketing_os(p_empresa uuid, p_conversa text default null)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_espaco uuid;
  c public.conversas;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  select espaco_id into v_espaco from public.empresas where id = p_empresa;
  if p_conversa is not null then
    select * into c from public.conversas where id = p_conversa;
  end if;
  return jsonb_build_object(
    'pessoa', (select jsonb_build_object('id', p.id, 'nome', p.nome) from public.pessoas p where p.id = (select auth.uid())),
    'espaco', v_espaco,
    'empresa', (select jsonb_build_object('nome', e.nome, 'segmento', e.segmento, 'site', e.site, 'descricao', e.descricao,
                                          'publico', e.publico, 'ofertas', e.ofertas, 'canais', e.canais, 'objetivos', e.objetivos,
                                          'vocabulario', e.vocabulario)
                from public.empresas e where e.id = p_empresa),
    'conta', (select jsonb_build_object('nome', x.conta_nome, 'moeda', x.moeda, 'estado', x.estado, 'sincronizadaAte', x.sincronizada_ate,
                                        'atualizadaEm', x.ultima_sincronizacao_em)
              from public.conexoes x where x.empresa_id = p_empresa and x.fonte = 'meta_ads'),
    -- As fontes ligadas além da Meta Ads (GA4, loja, CRM quando existirem): o agente que depende delas confere aqui.
    'fontes', coalesce((select jsonb_agg(jsonb_build_object('fonte', x.fonte, 'estado', x.estado) order by x.fonte)
                        from public.conexoes x where x.empresa_id = p_empresa), '[]'::jsonb),
    'saldo', (select s.total from interno.saldo_do_espaco(v_espaco) s),
    'conversa', case
      when p_conversa is null or c.id is null then jsonb_build_object('estado', 'nova')
      when c.pessoa_id = (select auth.uid()) and c.empresa_id = p_empresa
        then jsonb_build_object('estado', 'minha', 'agente', c.agente, 'titulo', c.titulo, 'mensagens', c.mensagens,
                                'quantas', jsonb_array_length(c.mensagens), 'tamanho', octet_length(c.mensagens::text))
      else jsonb_build_object('estado', 'outra')
    end
  );
end;
$$;

-- ─── Conversas na barra lateral ──────────────────────────────────────────────────────────────────────────────

alter table public.conversas add column fixada boolean not null default false;

/** Texto para busca: minúsculo e sem acento ("Orçamento" acha "orcamento"). */
create function interno.para_busca(p_texto text)
returns text
language sql immutable set search_path = ''
as $$
  select translate(lower(coalesce(p_texto, '')), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc');
$$;

/**
 * As conversas de quem pergunta com os agentes da empresa, para a barra lateral: as fixadas primeiro, depois as mais
 * recentes. `p_busca` procura no título, no que a pessoa e o agente escreveram e no título das entregas.
 */
drop function public.conversas_com_agentes(uuid);
create function public.conversas_com_agentes(p_empresa uuid, p_busca text default null, p_limite integer default 100)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_termo text := nullif(btrim(left(p_busca, 80)), '');
  -- O texto da busca vira padrão de LIKE: % e _ digitados valem como letra.
  v_busca text := case when v_termo is not null
                       then '%' || replace(replace(replace(interno.para_busca(v_termo), '\', '\\'), '%', '\%'), '_', '\_') || '%' end;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', c.id, 'agente', c.agente, 'titulo', c.titulo, 'contexto', c.contexto, 'salva', c.salva,
                                        'fixada', c.fixada, 'criadaEm', c.criada_em, 'atualizadaEm', c.atualizada_em)
                     order by c.fixada desc, c.atualizada_em desc)
    from (select * from public.conversas x
          where x.empresa_id = p_empresa and x.pessoa_id = (select auth.uid()) and x.agente is not null
            and (v_busca is null
                 or interno.para_busca(x.titulo) like v_busca
                 or exists (select 1 from jsonb_array_elements(x.mensagens) m, jsonb_array_elements(case when jsonb_typeof(m -> 'parts') = 'array' then m -> 'parts' else '[]'::jsonb end) p
                            where interno.para_busca(case p ->> 'type' when 'text' then p ->> 'text'
                                                                       when 'data-deliverable' then p -> 'data' -> 'entrega' ->> 'titulo' end) like v_busca))
          order by x.fixada desc, x.atualizada_em desc
          limit greatest(1, least(coalesce(p_limite, 100), 300))) c
  ), '[]'::jsonb);
end;
$$;

create or replace function public.conversa(p_conversa text)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  c public.conversas;
begin
  select * into c from public.conversas where id = p_conversa and pessoa_id = (select auth.uid());
  if c.id is null or not interno.e_membro(c.empresa_id) then
    return null;
  end if;
  return jsonb_build_object('id', c.id, 'empresa', c.empresa_id, 'agente', c.agente, 'titulo', c.titulo, 'contexto', c.contexto,
                            'periodo', c.periodo, 'salva', c.salva, 'fixada', c.fixada, 'mensagens', c.mensagens,
                            'criadaEm', c.criada_em, 'atualizadaEm', c.atualizada_em);
end;
$$;

/**
 * Renomear: só a dona. Não mexe na ordem da barra (a data é a da última mensagem). O evento não leva o título (a
 * conversa é de quem conversou; o evento quem lê é o Administrador).
 */
create function public.renomear_conversa(p_conversa text, p_titulo text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_titulo text := btrim(regexp_replace(coalesce(p_titulo, ''), '\s+', ' ', 'g'));
  v_empresa uuid;
  v_agente text;
begin
  if length(v_titulo) not between 1 and 120 then
    raise exception 'dados_invalidos';
  end if;
  update public.conversas set titulo = v_titulo
  where id = p_conversa and pessoa_id = (select auth.uid()) and interno.e_membro(empresa_id)
  returning empresa_id, agente into v_empresa, v_agente;
  if v_empresa is null then
    raise exception 'nao_encontrado';
  end if;
  perform interno.registrar((select espaco_id from public.empresas where id = v_empresa), v_empresa, 'conversa.renomeada',
                            jsonb_build_object('agente', v_agente));
end;
$$;

/**
 * O título que a IA deu à conversa (PD-090), gravado só se ela ainda tem o provisório (a primeira mensagem resumida):
 * não troca o nome que a pessoa deu. Devolve se trocou.
 */
create function public.titular_conversa(p_conversa text, p_titulo text, p_provisorio text)
returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_titulo text := left(btrim(regexp_replace(coalesce(p_titulo, ''), '\s+', ' ', 'g')), 120);
begin
  if v_titulo = '' then
    raise exception 'dados_invalidos';
  end if;
  update public.conversas set titulo = v_titulo
  where id = p_conversa and pessoa_id = (select auth.uid()) and interno.e_membro(empresa_id)
    and titulo = left(coalesce(nullif(btrim(p_provisorio), ''), 'Conversa'), 120);
  return found;
end;
$$;

/** Fixar no topo da barra (ou soltar): só a dona. */
create function public.fixar_conversa(p_conversa text, p_fixada boolean)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_empresa uuid;
  v_agente text;
begin
  if p_fixada is null then
    raise exception 'dados_invalidos';
  end if;
  update public.conversas set fixada = p_fixada
  where id = p_conversa and pessoa_id = (select auth.uid()) and interno.e_membro(empresa_id)
  returning empresa_id, agente into v_empresa, v_agente;
  if v_empresa is null then
    raise exception 'nao_encontrado';
  end if;
  perform interno.registrar((select espaco_id from public.empresas where id = v_empresa), v_empresa,
                            case when p_fixada then 'conversa.fixada' else 'conversa.solta' end, jsonb_build_object('agente', v_agente));
end;
$$;

/**
 * Excluir: só a dona. Os anexos que só ela mandou nesta conversa saem junto (a mensagem guarda `anexo:<id>`). O evento
 * não leva o título: a conversa é de quem conversou, e o evento quem lê é o Administrador.
 */
create function public.excluir_conversa(p_conversa text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  c public.conversas;
begin
  select * into c from public.conversas where id = p_conversa and pessoa_id = (select auth.uid());
  if c.id is null or not interno.e_membro(c.empresa_id) then
    raise exception 'nao_encontrado';
  end if;
  delete from public.anexos a
  where a.pessoa_id = (select auth.uid())
    and a.id in (select m[1]::uuid from regexp_matches(c.mensagens::text, 'anexo:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})', 'g') as m);
  delete from public.conversas where id = c.id;
  perform interno.registrar((select espaco_id from public.empresas where id = c.empresa_id), c.empresa_id, 'conversa.excluida',
                            jsonb_build_object('agente', c.agente));
end;
$$;

-- ─── Proposta do agente no achado (PD-062 · PD-085) ──────────────────────────────────────────────────────────

/**
 * Anota no histórico do achado, sem mudar o estado: a proposta de mover verba entre campanhas registrada no achado de
 * orçamento, que segue aberto até o total caber no orçamento (PD-062). Administrador e Membro, como a triagem.
 */
create function public.anotar_achado(p_achado uuid, p_texto text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  a public.achados;
  v_texto text := btrim(coalesce(p_texto, ''));
begin
  select * into a from public.achados where id = p_achado;
  if a.id is null or not interno.e_membro(a.empresa_id) then
    raise exception 'nao_encontrado';
  end if;
  if length(v_texto) not between 1 and 400 then
    raise exception 'dados_invalidos';
  end if;
  update public.achados set
    historico = historico || jsonb_build_array(jsonb_build_object('em', now(), 'texto', v_texto,
                  'pessoa', (select p.nome from public.pessoas p where p.id = (select auth.uid()))))
  where id = p_achado;
  perform interno.registrar((select espaco_id from public.empresas where id = a.empresa_id), a.empresa_id, 'achado.anotado',
                            jsonb_build_object('achado', a.id, 'regra', a.regra));
end;
$$;

/**
 * Grava um turno da conversa com o agente (a mensagem da pessoa e a resposta), acrescentado ao que está gravado: o que a
 * tela mudou nas mensagens anteriores (Útil, a proposta, a entrega anexada) fica. Quando a pessoa tenta de novo (a
 * mensagem dela já estava gravada), o turno novo entra no lugar daquela mensagem e do que veio depois. Cria a conversa no
 * primeiro turno, com o título provisório e o contexto da abertura. Passou de 200 mensagens ou 2 MB: `conversa_longa`.
 */
create function public.gravar_turno(p_conversa text, p_empresa uuid, p_agente text, p_titulo text, p_contexto jsonb, p_mensagens jsonb)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  c public.conversas;
  v_corte bigint;
  v_todas jsonb;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if jsonb_typeof(p_mensagens) is distinct from 'array' or jsonb_array_length(p_mensagens) not between 1 and 4 or p_agente is null
     or length(p_conversa) not between 8 and 64 then
    raise exception 'dados_invalidos';
  end if;
  select * into c from public.conversas where id = p_conversa for update;
  if c.id is not null and (c.pessoa_id <> (select auth.uid()) or c.empresa_id <> p_empresa or c.agente is distinct from p_agente) then
    raise exception 'nao_encontrado';
  end if;
  select min(m.i) into v_corte
  from jsonb_array_elements(coalesce(c.mensagens, '[]'::jsonb)) with ordinality as m(x, i)
  where exists (select 1 from jsonb_array_elements(p_mensagens) n where n ->> 'id' = m.x ->> 'id');
  v_todas := coalesce((select jsonb_agg(m.x order by m.i)
                       from jsonb_array_elements(coalesce(c.mensagens, '[]'::jsonb)) with ordinality as m(x, i)
                       where v_corte is null or m.i < v_corte), '[]'::jsonb) || p_mensagens;
  if jsonb_array_length(v_todas) > 200 or octet_length(v_todas::text) > 2000000 then
    raise exception 'conversa_longa';
  end if;
  if c.id is null then
    insert into public.conversas (id, empresa_id, pessoa_id, agente, titulo, contexto, periodo, mensagens)
    values (p_conversa, p_empresa, (select auth.uid()), p_agente, left(coalesce(nullif(btrim(p_titulo), ''), 'Conversa'), 120),
            coalesce(p_contexto, '{}'::jsonb), '', v_todas);
  else
    update public.conversas set mensagens = v_todas, atualizada_em = now() where id = c.id;
  end if;
exception
  when unique_violation then raise exception 'nao_encontrado';
  when check_violation then raise exception 'dados_invalidos';
end;
$$;

-- ─── O que a tela muda numa mensagem, sem o modelo ───────────────────────────────────────────────────────────
--
-- Cada função trava a conversa (for update), acha a parte pela mensagem e muda só ela: o turno que o agente grava ao
-- mesmo tempo espera a trava e acrescenta ao que está gravado, e o que já foi registrado não se repete.

/** O índice (base 0) da mensagem com este id na conversa; nulo quando não está. */
create function interno.indice_da_mensagem(p_mensagens jsonb, p_mensagem text)
returns integer
language sql immutable set search_path = ''
as $$
  select (m.i - 1)::integer from jsonb_array_elements(p_mensagens) with ordinality as m(x, i) where m.x ->> 'id' = p_mensagem limit 1;
$$;

/** Útil ou Não útil numa resposta do agente (Q44 A): só a dona; nulo tira a avaliação. */
create function public.avaliar_mensagem(p_conversa text, p_mensagem text, p_feedback text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  c public.conversas;
  v_m integer;
  v_meta jsonb;
begin
  if p_feedback is not null and p_feedback not in ('util', 'nao-util') then
    raise exception 'dados_invalidos';
  end if;
  select * into c from public.conversas where id = p_conversa and pessoa_id = (select auth.uid()) for update;
  if c.id is null or not interno.e_membro(c.empresa_id) then
    raise exception 'nao_encontrado';
  end if;
  v_m := interno.indice_da_mensagem(c.mensagens, p_mensagem);
  if v_m is null or c.mensagens -> v_m ->> 'role' <> 'assistant' then
    raise exception 'nao_encontrado';
  end if;
  v_meta := case when jsonb_typeof(c.mensagens -> v_m -> 'metadata') = 'object' then c.mensagens -> v_m -> 'metadata' else '{}'::jsonb end;
  update public.conversas
  set mensagens = jsonb_set(mensagens, array[v_m::text, 'metadata'],
                            case when p_feedback is null then v_meta - 'feedback' else v_meta || jsonb_build_object('feedback', p_feedback) end)
  where id = c.id;
end;
$$;

/**
 * A resposta da pessoa à proposta de mover verba (PD-058 · PD-062 · PD-085), numa transação: confere que a proposta da
 * conversa ainda está pendente (dois cliques não registram duas vezes), registra no achado do cartão (o de origem, ou o
 * de orçamento aberto quando a proposta chegou) e grava a resposta no cartão. No achado de orçamento a proposta é anotada
 * no histórico e ele segue aberto (PD-062); nos outros, é decisão pela triagem (PD-031). Sem achado aberto, a decisão
 * fica na conversa. O texto e o critério vêm da API, montados da proposta gravada (não do que a tela mandou).
 */
create function public.decidir_proposta(p_conversa text, p_mensagem text, p_proposta text, p_aceita boolean, p_texto text, p_criterio text)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  c public.conversas;
  a public.achados;
  v_m integer;
  v_p integer;
  v_dados jsonb;
  v_alvo text;
  v_destino jsonb;
  v_anotada boolean := false;
  v_decidido boolean := false;
begin
  if p_aceita is null then
    raise exception 'dados_invalidos';
  end if;
  select * into c from public.conversas where id = p_conversa and pessoa_id = (select auth.uid()) for update;
  if c.id is null or not interno.e_membro(c.empresa_id) then
    raise exception 'nao_encontrado';
  end if;
  v_m := interno.indice_da_mensagem(c.mensagens, p_mensagem);
  select (p.j - 1)::integer, p.y -> 'data' into v_p, v_dados
  from jsonb_array_elements(case when jsonb_typeof(c.mensagens -> v_m -> 'parts') = 'array' then c.mensagens -> v_m -> 'parts' else '[]'::jsonb end)
       with ordinality as p(y, j)
  where p.y ->> 'type' = 'data-proposta' and p.y -> 'data' ->> 'id' = p_proposta
  limit 1;
  if v_p is null then
    raise exception 'nao_encontrado';
  end if;
  if coalesce(v_dados ->> 'estado', 'pendente') <> 'pendente' then
    raise exception 'ja_registrada';
  end if;
  v_destino := coalesce(v_dados -> 'destino', jsonb_build_object('tipo', 'conversa'));
  if p_aceita then
    v_alvo := coalesce(case when v_destino ->> 'tipo' = 'achado' then v_destino ->> 'id' end, c.contexto -> 'achado' ->> 'id');
    if v_alvo ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      select * into a from public.achados where id = v_alvo::uuid and empresa_id = c.empresa_id and estado <> 'resolvido';
    end if;
    if a.id is not null then
      if a.regra like 'B%' then
        perform public.anotar_achado(a.id, p_texto);
        v_anotada := true;
      else
        perform public.triar_achado(a.id, 'decidir', p_texto, p_criterio);
        v_decidido := true;
      end if;
      v_destino := jsonb_build_object('tipo', 'achado', 'id', a.id, 'titulo', a.titulo);
    else
      v_destino := jsonb_build_object('tipo', 'conversa');
    end if;
  end if;
  update public.conversas
  set mensagens = jsonb_set(mensagens, array[v_m::text, 'parts', v_p::text, 'data'],
                            v_dados || jsonb_build_object('estado', case when p_aceita then 'registrada' else 'recusada' end, 'destino', v_destino)
                                    || case when v_anotada then jsonb_build_object('anotada', true) else '{}'::jsonb end)
  where id = c.id;
  perform interno.registrar((select espaco_id from public.empresas where id = c.empresa_id), c.empresa_id,
                            case when p_aceita then 'proposta.registrada' else 'proposta.recusada' end,
                            jsonb_build_object('agente', c.agente, 'achado', a.id));
  return jsonb_build_object('destino', v_destino, 'anotada', v_anotada, 'decidido', v_decidido);
end;
$$;

/**
 * Anexa a entrega ao histórico do achado de onde a conversa veio (contrato 06.1 · U6), como nota (o estado do achado não
 * muda), e marca a entrega como anexada: uma vez por entrega. O achado é o do contexto gravado na conversa, aberto.
 */
create function public.anexar_entrega_ao_achado(p_conversa text, p_mensagem text, p_parte integer, p_texto text)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  c public.conversas;
  a public.achados;
  v_m integer;
  v_dados jsonb;
  v_alvo text;
begin
  select * into c from public.conversas where id = p_conversa and pessoa_id = (select auth.uid()) for update;
  if c.id is null or not interno.e_membro(c.empresa_id) then
    raise exception 'nao_encontrado';
  end if;
  v_m := interno.indice_da_mensagem(c.mensagens, p_mensagem);
  v_dados := c.mensagens -> v_m -> 'parts' -> p_parte;
  if v_m is null or p_parte is null or p_parte < 0 or v_dados ->> 'type' is distinct from 'data-deliverable' then
    raise exception 'nao_encontrado';
  end if;
  if coalesce((v_dados -> 'data' ->> 'anexada')::boolean, false) then
    raise exception 'ja_registrada';
  end if;
  v_alvo := c.contexto -> 'achado' ->> 'id';
  if v_alvo ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    select * into a from public.achados where id = v_alvo::uuid and empresa_id = c.empresa_id and estado <> 'resolvido';
  end if;
  if a.id is null then
    raise exception 'nao_encontrado';
  end if;
  perform public.anotar_achado(a.id, p_texto);
  update public.conversas
  set mensagens = jsonb_set(mensagens, array[v_m::text, 'parts', p_parte::text, 'data', 'anexada'], 'true'::jsonb)
  where id = c.id;
  return jsonb_build_object('achado', a.id, 'titulo', a.titulo);
end;
$$;

-- ─── Quem chama o quê ────────────────────────────────────────────────────────────────────────────────────────

revoke all on function interno.para_busca(text), interno.indice_da_mensagem(jsonb, text) from public, anon, authenticated;

revoke all on function
  public.contexto_do_marketing_os(uuid, text), public.conversas_com_agentes(uuid, text, integer), public.renomear_conversa(text, text),
  public.titular_conversa(text, text, text), public.fixar_conversa(text, boolean), public.excluir_conversa(text),
  public.gravar_turno(text, uuid, text, text, jsonb, jsonb), public.anotar_achado(uuid, text), public.avaliar_mensagem(text, text, text),
  public.decidir_proposta(text, text, text, boolean, text, text), public.anexar_entrega_ao_achado(text, text, integer, text)
from public, anon, authenticated;

grant execute on function
  public.contexto_do_marketing_os(uuid, text), public.conversas_com_agentes(uuid, text, integer), public.renomear_conversa(text, text),
  public.titular_conversa(text, text, text), public.fixar_conversa(text, boolean), public.excluir_conversa(text),
  public.gravar_turno(text, uuid, text, text, jsonb, jsonb), public.anotar_achado(uuid, text), public.avaliar_mensagem(text, text, text),
  public.decidir_proposta(text, text, text, boolean, text, text), public.anexar_entrega_ao_achado(text, text, integer, text)
to authenticated;
