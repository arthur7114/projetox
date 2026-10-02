-- Fase 4b (PD-085): os agentes do Marketing OS com dado real.
--
--   anúncios      o texto de cada anúncio (título, texto e chamada) vem na sincronização e os agentes leem
--   contexto      o contexto da empresa (público, ofertas, canais, objetivos), editado pelo Administrador
--   conversas     as conversas com os agentes ficam com as do Perguntar à IA, marcadas com o agente
--   créditos      a entrega do agente e a resposta com dado depois dela gastam como "Marketing OS"

-- ─── Texto dos anúncios ───────────────────────────────────────────────────────────────────────────────────────

-- { titulo, texto, chamada } do criativo do anúncio (nível anuncio); nulo nos outros níveis e no anúncio sem texto.
alter table public.midia_entidades add column criativo jsonb;

create or replace function public.fonte_gravar_entidades(p_conexao uuid, p_conta text, p_linhas jsonb)
returns integer
language sql volatile security definer set search_path = ''
as $$
  with linhas as (
    insert into public.midia_entidades (conexao_id, conta_id, nivel, id_externo, pai_externo, nome, status, objetivo, orcamento_diario, criativo, atualizada_em)
    select p_conexao, p_conta, l ->> 'nivel', l ->> 'id', l ->> 'pai', coalesce(l ->> 'nome', ''), l ->> 'status', l ->> 'objetivo',
           (l ->> 'orcamentoDiario')::numeric, case when jsonb_typeof(l -> 'criativo') = 'object' then l -> 'criativo' end, now()
    from jsonb_array_elements(p_linhas) l
    on conflict (conexao_id, nivel, id_externo) do update set
      conta_id = excluded.conta_id, pai_externo = excluded.pai_externo, nome = excluded.nome, status = excluded.status,
      objetivo = excluded.objetivo, orcamento_diario = excluded.orcamento_diario, criativo = excluded.criativo, atualizada_em = now()
    returning 1
  )
  select count(*)::integer from linhas;
$$;

/** Os anúncios do período com o texto do criativo, do maior investimento para o menor (até 20). */
create function public.anuncios_da_empresa(p_empresa uuid, p_de date, p_ate date, p_campanha text default null)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_conexao uuid;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  select c.id into v_conexao from public.conexoes c where c.empresa_id = p_empresa and c.fonte = 'meta_ads';
  return coalesce((
    select jsonb_agg(x.a || jsonb_build_object('criativo', e.criativo, 'conjunto', e.pai_externo) order by x.n)
    from jsonb_array_elements(interno.midia_agrupada(p_empresa, p_de, p_ate, 'anuncio', null, p_campanha, 20)) with ordinality as x(a, n)
    left join public.midia_entidades e on e.conexao_id = v_conexao and e.nivel = 'anuncio' and e.id_externo = x.a ->> 'id'
  ), '[]'::jsonb);
end;
$$;

-- ─── Contexto da empresa (Q92 A) ──────────────────────────────────────────────────────────────────────────────

alter table public.empresas
  add column publico text check (publico is null or length(publico) <= 1000),
  add column ofertas text check (ofertas is null or length(ofertas) <= 2000),
  add column canais text check (canais is null or length(canais) <= 500),
  add column objetivos text check (objetivos is null or length(objetivos) <= 1000);

create function public.contexto_da_empresa(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return (select jsonb_build_object('nome', e.nome, 'segmento', e.segmento, 'site', e.site, 'descricao', e.descricao, 'publico', e.publico,
                                    'ofertas', e.ofertas, 'canais', e.canais, 'objetivos', e.objetivos, 'vocabulario', e.vocabulario,
                                    'administrador', interno.e_admin(p_empresa))
          from public.empresas e where e.id = p_empresa);
end;
$$;

/** Só o Administrador edita (é configuração da empresa); campo vazio vira nulo. */
create function public.salvar_contexto_da_empresa(p_empresa uuid, p_contexto jsonb)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_espaco uuid;
  campo text;
begin
  if not interno.e_admin(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if jsonb_typeof(p_contexto) <> 'object' then
    raise exception 'dados_invalidos';
  end if;
  foreach campo in array array['segmento', 'site', 'descricao', 'publico', 'ofertas', 'canais', 'objetivos'] loop
    if p_contexto ? campo and jsonb_typeof(p_contexto -> campo) not in ('string', 'null') then
      raise exception 'dados_invalidos';
    end if;
  end loop;
  update public.empresas set
    segmento = case when p_contexto ? 'segmento' then nullif(btrim(p_contexto ->> 'segmento'), '') else segmento end,
    site = case when p_contexto ? 'site' then nullif(btrim(p_contexto ->> 'site'), '') else site end,
    descricao = case when p_contexto ? 'descricao' then nullif(btrim(p_contexto ->> 'descricao'), '') else descricao end,
    publico = case when p_contexto ? 'publico' then nullif(btrim(p_contexto ->> 'publico'), '') else publico end,
    ofertas = case when p_contexto ? 'ofertas' then nullif(btrim(p_contexto ->> 'ofertas'), '') else ofertas end,
    canais = case when p_contexto ? 'canais' then nullif(btrim(p_contexto ->> 'canais'), '') else canais end,
    objetivos = case when p_contexto ? 'objetivos' then nullif(btrim(p_contexto ->> 'objetivos'), '') else objetivos end
  where id = p_empresa
  returning espaco_id into v_espaco;
  perform interno.registrar(v_espaco, p_empresa, 'contexto_da_empresa', '{}'::jsonb);
exception
  when check_violation then raise exception 'dados_invalidos';
end;
$$;

-- ─── Conversas com os agentes (Q91 A) ─────────────────────────────────────────────────────────────────────────

-- `agente` nulo: conversa do Perguntar à IA. `salva`: a entrega guardada (PRD § 21 "resultado salvo").
alter table public.conversas
  add column agente text check (agente is null or agente ~ '^[a-z][a-z-]{1,39}$'),
  add column salva boolean not null default false;
create index conversas_de_agente on public.conversas (pessoa_id, empresa_id, atualizada_em desc) where agente is not null;

-- O Perguntar à IA lista só as dele.
create or replace function public.conversas_da_empresa(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', c.id, 'titulo', c.titulo, 'contexto', c.contexto, 'periodo', c.periodo,
                                        'criadaEm', c.criada_em, 'atualizadaEm', c.atualizada_em) order by c.atualizada_em desc)
    from (select * from public.conversas where empresa_id = p_empresa and pessoa_id = (select auth.uid()) and agente is null
          order by atualizada_em desc limit 30) c
  ), '[]'::jsonb);
end;
$$;

/** As conversas de quem pergunta com os agentes da empresa (as 50 mais recentes). */
create function public.conversas_com_agentes(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', c.id, 'agente', c.agente, 'titulo', c.titulo, 'contexto', c.contexto, 'salva', c.salva,
                                        'criadaEm', c.criada_em, 'atualizadaEm', c.atualizada_em) order by c.atualizada_em desc)
    from (select * from public.conversas where empresa_id = p_empresa and pessoa_id = (select auth.uid()) and agente is not null
          order by atualizada_em desc limit 50) c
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
                            'periodo', c.periodo, 'salva', c.salva, 'mensagens', c.mensagens, 'criadaEm', c.criada_em,
                            'atualizadaEm', c.atualizada_em);
end;
$$;

-- A gravação ganha o agente (fixo depois da primeira gravação) e o "salva" (nulo: mantém).
drop function public.gravar_conversa(text, uuid, text, jsonb, text, jsonb);
create function public.gravar_conversa(
  p_conversa text, p_empresa uuid, p_titulo text, p_contexto jsonb, p_periodo text, p_mensagens jsonb,
  p_agente text default null, p_salva boolean default null
)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v public.conversas;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if jsonb_typeof(p_mensagens) <> 'array' or jsonb_array_length(p_mensagens) > 200 or octet_length(p_mensagens::text) > 2000000
     or length(p_conversa) not between 8 and 64 then
    raise exception 'dados_invalidos';
  end if;
  select * into v from public.conversas where id = p_conversa;
  if v.id is not null and (v.pessoa_id <> (select auth.uid()) or v.empresa_id <> p_empresa or v.agente is distinct from p_agente) then
    raise exception 'nao_encontrado';
  end if;
  insert into public.conversas (id, empresa_id, pessoa_id, agente, titulo, contexto, periodo, mensagens, salva)
    values (p_conversa, p_empresa, (select auth.uid()), p_agente, left(coalesce(nullif(btrim(p_titulo), ''), 'Conversa'), 120), p_contexto,
            left(coalesce(p_periodo, ''), 60), p_mensagens, coalesce(p_salva, false))
  on conflict (id) do update set mensagens = excluded.mensagens, salva = coalesce(p_salva, public.conversas.salva), atualizada_em = now();
exception
  when check_violation then raise exception 'dados_invalidos';
end;
$$;

-- ─── Créditos do Marketing OS ─────────────────────────────────────────────────────────────────────────────────

alter table public.creditos drop constraint creditos_funcionalidade_check;
alter table public.creditos add constraint creditos_funcionalidade_check
  check (funcionalidade is null or funcionalidade in ('perguntar', 'marketing-os'));
alter table interno.uso_da_ia drop constraint uso_da_ia_funcionalidade_check;
alter table interno.uso_da_ia add constraint uso_da_ia_funcionalidade_check
  check (funcionalidade in ('perguntar', 'leitura', 'insights', 'marketing-os'));

/**
 * A entrega do agente (o custo dele) ou a resposta com dado depois dela (1), quando chega (PD-061 · PD-063). A API diz
 * quanto, pelo catálogo do servidor; daqui só sai débito, nunca crédito.
 */
create function public.cobrar_entrega(p_empresa uuid, p_creditos integer, p_titulo text)
returns integer
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_creditos is null or p_creditos not between 1 and 20 then
    raise exception 'dados_invalidos';
  end if;
  return interno.gastar((select espaco_id from public.empresas where id = p_empresa), p_empresa, (select auth.uid()), 'marketing-os',
                        p_creditos, left(coalesce(p_titulo, 'Marketing OS'), 200));
end;
$$;

-- ─── Quem chama o quê ─────────────────────────────────────────────────────────────────────────────────────────

revoke all on function
  public.anuncios_da_empresa(uuid, date, date, text), public.contexto_da_empresa(uuid), public.salvar_contexto_da_empresa(uuid, jsonb),
  public.conversas_com_agentes(uuid), public.gravar_conversa(text, uuid, text, jsonb, text, jsonb, text, boolean),
  public.cobrar_entrega(uuid, integer, text)
from public, anon, authenticated;

grant execute on function
  public.anuncios_da_empresa(uuid, date, date, text), public.contexto_da_empresa(uuid), public.salvar_contexto_da_empresa(uuid, jsonb),
  public.conversas_com_agentes(uuid), public.gravar_conversa(text, uuid, text, jsonb, text, jsonb, text, boolean),
  public.cobrar_entrega(uuid, integer, text)
to authenticated;
