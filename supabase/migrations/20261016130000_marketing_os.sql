-- PD-090 · PD-085: o Marketing OS de verdade. Os agentes rodam no servidor (server/rotas/agentes.ts) e as conversas
-- com eles ganham a barra lateral de conversas (padrão ChatGPT e Claude): renomear, fixar, excluir e buscar.
--
--   contexto     tudo o que a API precisa para rodar um agente numa chamada: pessoa, empresa e o contexto dela, a conta
--                da Meta Ads, as outras fontes conectadas, o saldo do espaço e a conversa pedida (nova, minha ou de outro)
--   conversas    `fixada` (fica no topo da barra); a lista ganha busca e o fixar; renomear, fixar e excluir só pela dona
--   achado       a proposta do agente de mover verba entre campanhas não muda o total do mês: no achado de orçamento ela
--                entra só no histórico (PD-062), por `anotar_achado`; nos outros achados é decisão (`triar_achado`)

-- ─── Contexto do agente ──────────────────────────────────────────────────────────────────────────────────────

/**
 * O contexto de uma conversa com um agente. `conversa`: estado 'nova' (o id está livre), 'minha' (desta pessoa e desta
 * empresa, com o agente e o título) ou 'outra' (o id é de outra conversa: a API recusa sem dizer de quem).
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
        then jsonb_build_object('estado', 'minha', 'agente', c.agente, 'titulo', c.titulo)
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

/** Renomear: só a dona. Não mexe na ordem da barra (a data é a da última mensagem). */
create function public.renomear_conversa(p_conversa text, p_titulo text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_titulo text := btrim(regexp_replace(coalesce(p_titulo, ''), '\s+', ' ', 'g'));
begin
  if length(v_titulo) not between 1 and 120 then
    raise exception 'dados_invalidos';
  end if;
  update public.conversas set titulo = v_titulo
  where id = p_conversa and pessoa_id = (select auth.uid()) and interno.e_membro(empresa_id);
  if not found then
    raise exception 'nao_encontrado';
  end if;
end;
$$;

/** Fixar no topo da barra (ou soltar): só a dona. */
create function public.fixar_conversa(p_conversa text, p_fixada boolean)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if p_fixada is null then
    raise exception 'dados_invalidos';
  end if;
  update public.conversas set fixada = p_fixada
  where id = p_conversa and pessoa_id = (select auth.uid()) and interno.e_membro(empresa_id);
  if not found then
    raise exception 'nao_encontrado';
  end if;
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
end;
$$;

-- ─── Quem chama o quê ────────────────────────────────────────────────────────────────────────────────────────

revoke all on function interno.para_busca(text) from public, anon, authenticated;

revoke all on function
  public.contexto_do_marketing_os(uuid, text), public.conversas_com_agentes(uuid, text, integer), public.renomear_conversa(text, text),
  public.fixar_conversa(text, boolean), public.excluir_conversa(text), public.anotar_achado(uuid, text)
from public, anon, authenticated;

grant execute on function
  public.contexto_do_marketing_os(uuid, text), public.conversas_com_agentes(uuid, text, integer), public.renomear_conversa(text, text),
  public.fixar_conversa(text, boolean), public.excluir_conversa(text), public.anotar_achado(uuid, text)
to authenticated;
