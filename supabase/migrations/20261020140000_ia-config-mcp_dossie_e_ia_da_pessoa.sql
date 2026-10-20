-- The Growth OS, frente IA, Configurações e MCP (reunião de 19/10 · PD-128 a PD-133). Só aditiva: tabelas, colunas com
-- default e funções novas; as funções de antes seguem como estavam (a API deixa de chamar as que cobram crédito).
--
--   dossiê     public.dossies: marca, domínio, tipo de negócio, idioma, local, tópicos e vantagem da empresa; o resto do
--              dossiê segue nas colunas do Contexto da empresa em public.empresas (PD-129)
--   chaves     interno.chaves_diretas_da_ia: a chave da Anthropic e a da OpenAI do espaço, cifradas pela API, ao lado da
--              do OpenRouter (interno.chaves_da_ia · PD-130)
--   medição    interno.uso_da_ia ganha `origem` (de quem é a chave que pagou) e aceita funcionalidades novas; a reserva
--              da plataforma tem limite por espaço, medido aqui (PD-131)
--   relatório  `relatorio_abrir`: o "Gerar agora" sem reserva de crédito (PD-131: créditos saem do produto)

-- ─── Dossiê da empresa (PD-129) ───────────────────────────────────────────────────────────────────────────────

create table public.dossies (
  empresa_id uuid primary key references public.empresas (id) on delete cascade,
  marca text check (marca is null or length(marca) <= 80),
  dominio text check (dominio is null or (length(dominio) <= 120 and dominio ~ '^[a-z0-9.-]+\.[a-z]{2,}$')),
  tipo_de_negocio text check (tipo_de_negocio is null or tipo_de_negocio in ('ecommerce', 'servicos', 'saas', 'negocio_local', 'infoproduto', 'industria', 'outro')),
  idioma text not null default 'pt-BR' check (idioma ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  local text default 'Brasil' check (local is null or length(local) <= 120),
  topicos text[] not null default '{}' check (cardinality(topicos) <= 15),
  vantagem text check (vantagem is null or length(vantagem) <= 1000),
  -- site: gerado pela IA a partir do site · conversa: a IA perguntou · manual: o formulário
  origem text check (origem is null or origem in ('site', 'conversa', 'manual')),
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid references public.pessoas (id) on delete set null
);
alter table public.dossies enable row level security;
revoke all on public.dossies from public, anon, authenticated;

/**
 * O dossiê da empresa (contrato entre frentes): quem é da empresa lê com a própria sessão; o job (Monitor de GEO,
 * Mercado, leitura) lê com a chave secreta. Sem linha em public.dossies, a marca começa pelo nome da empresa.
 */
create function public.dossie_da_empresa(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if (select auth.jwt() ->> 'role') is distinct from 'service_role' and not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return (
    select jsonb_build_object(
      'empresa', e.nome,
      'marca', coalesce(d.marca, e.nome),
      'dominio', d.dominio,
      'site', e.site,
      'tipoDeNegocio', d.tipo_de_negocio,
      'segmento', e.segmento,
      'idioma', coalesce(d.idioma, 'pt-BR'),
      'local', case when d.empresa_id is null then 'Brasil' else d.local end,
      'sobre', e.descricao,
      'produtos', e.ofertas,
      'topicos', to_jsonb(coalesce(d.topicos, '{}'::text[])),
      'vantagem', d.vantagem,
      'clientesAlvo', e.publico,
      'objetivos', e.objetivos,
      'origem', d.origem,
      'atualizadoEm', d.atualizado_em,
      'administrador', interno.e_admin(p_empresa)
    )
    from public.empresas e left join public.dossies d on d.empresa_id = e.id
    where e.id = p_empresa
  );
end;
$$;

/**
 * Só o Administrador grava o dossiê. Chave ausente mantém o valor; nulo ou texto vazio apaga. Os campos que já eram do
 * Contexto da empresa vão para public.empresas (sobre → descricao, produtos → ofertas, clientesAlvo → publico, segmento,
 * site, objetivos) pelo `salvar_contexto_da_empresa`; o resto, para public.dossies. Devolve o dossiê salvo.
 */
create function public.salvar_dossie(p_empresa uuid, p_dados jsonb)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_espaco uuid;
  v_contexto jsonb := '{}'::jsonb;
  v_topicos text[];
  campo text;
  par text[];
begin
  if not interno.e_admin(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_dados is null or jsonb_typeof(p_dados) <> 'object' then
    raise exception 'dados_invalidos';
  end if;
  foreach campo in array array['marca', 'dominio', 'tipoDeNegocio', 'idioma', 'local', 'vantagem', 'origem',
                               'sobre', 'produtos', 'clientesAlvo', 'segmento', 'site', 'objetivos'] loop
    if p_dados ? campo and jsonb_typeof(p_dados -> campo) not in ('string', 'null') then
      raise exception 'dados_invalidos';
    end if;
  end loop;
  if p_dados ? 'topicos' then
    if jsonb_typeof(p_dados -> 'topicos') = 'null' then
      v_topicos := '{}';
    elsif jsonb_typeof(p_dados -> 'topicos') <> 'array'
          or exists (select 1 from jsonb_array_elements(p_dados -> 'topicos') t where jsonb_typeof(t) <> 'string' or length(t #>> '{}') > 60) then
      raise exception 'dados_invalidos';
    else
      select coalesce(array_agg(distinct btrim(t)), '{}') into v_topicos
      from jsonb_array_elements_text(p_dados -> 'topicos') t where btrim(t) <> '';
    end if;
  end if;

  select espaco_id into v_espaco from public.empresas where id = p_empresa;

  -- Os campos do Contexto da empresa, pelo caminho de sempre (confere tamanho e grava o evento).
  foreach par slice 1 in array array[['sobre', 'descricao'], ['produtos', 'ofertas'], ['clientesAlvo', 'publico'],
                                     ['segmento', 'segmento'], ['site', 'site'], ['objetivos', 'objetivos']] loop
    if p_dados ? par[1] then
      v_contexto := v_contexto || jsonb_build_object(par[2], p_dados -> par[1]);
    end if;
  end loop;
  if v_contexto <> '{}'::jsonb then
    perform public.salvar_contexto_da_empresa(p_empresa, v_contexto);
  end if;

  insert into public.dossies (empresa_id, atualizado_por) values (p_empresa, (select auth.uid()))
  on conflict (empresa_id) do nothing;
  update public.dossies set
    marca = case when p_dados ? 'marca' then nullif(btrim(p_dados ->> 'marca'), '') else marca end,
    dominio = case when p_dados ? 'dominio' then nullif(lower(btrim(p_dados ->> 'dominio')), '') else dominio end,
    tipo_de_negocio = case when p_dados ? 'tipoDeNegocio' then nullif(p_dados ->> 'tipoDeNegocio', '') else tipo_de_negocio end,
    idioma = case when p_dados ? 'idioma' then coalesce(nullif(btrim(p_dados ->> 'idioma'), ''), 'pt-BR') else idioma end,
    local = case when p_dados ? 'local' then nullif(btrim(p_dados ->> 'local'), '') else local end,
    vantagem = case when p_dados ? 'vantagem' then nullif(btrim(p_dados ->> 'vantagem'), '') else vantagem end,
    topicos = coalesce(v_topicos, topicos),
    origem = case when p_dados ? 'origem' then nullif(p_dados ->> 'origem', '') else coalesce(origem, 'manual') end,
    atualizado_em = now(),
    atualizado_por = (select auth.uid())
  where empresa_id = p_empresa;

  perform interno.registrar(v_espaco, p_empresa, 'dossie.salvo', jsonb_build_object('origem', p_dados ->> 'origem'));
  return public.dossie_da_empresa(p_empresa);
exception
  when check_violation then raise exception 'dados_invalidos';
end;
$$;

-- ─── Medição: de quem é a chave que pagou (PD-131) ────────────────────────────────────────────────────────────

-- espaco: a chave do OpenRouter do espaço · anthropic · openai: a chave direta · plataforma: a reserva da The Growth.
-- Nulo nas linhas de antes desta migration.
alter table interno.uso_da_ia
  add column origem text check (origem is null or origem in ('espaco', 'anthropic', 'openai', 'plataforma'));
create index uso_da_reserva on interno.uso_da_ia (espaco_id, em) where origem = 'plataforma';

-- Cada frente que liga a IA numa área nova mede com um nome próprio (dossie, geo, mercado, criativos...): a lista fechada
-- vira um formato. As linhas de antes seguem válidas.
alter table interno.uso_da_ia drop constraint uso_da_ia_funcionalidade_check;
alter table interno.uso_da_ia add constraint uso_da_ia_funcionalidade_check check (funcionalidade ~ '^[a-z][a-z-]{2,30}$');

/** Quanto a reserva da plataforma pagou para o espaço no mês corrente (horário de Brasília), em dólar. */
create function interno.uso_da_reserva(p_espaco uuid)
returns numeric
language sql stable security definer set search_path = ''
as $$
  select coalesce(sum(u.custo_usd), 0)
  from interno.uso_da_ia u
  where u.espaco_id = p_espaco and u.origem = 'plataforma'
    and u.em >= (date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo');
$$;

/** Como `ia_registrar_uso`, com a origem da chave. Créditos ficam em zero: saíram do produto. Só a chave secreta. */
create function public.ia_medir_uso(
  p_empresa uuid, p_pessoa uuid, p_funcionalidade text, p_modelo text, p_origem text, p_chamadas integer, p_entrada integer,
  p_cache_leitura integer, p_cache_escrita integer, p_saida integer, p_custo_usd numeric
)
returns void
language sql volatile security definer set search_path = ''
as $$
  insert into interno.uso_da_ia (espaco_id, empresa_id, pessoa_id, funcionalidade, modelo, origem, chamadas, entrada, cache_leitura,
                                 cache_escrita, saida, custo_usd, creditos)
  values ((select espaco_id from public.empresas where id = p_empresa), p_empresa, p_pessoa, p_funcionalidade, left(p_modelo, 80), p_origem,
          greatest(0, p_chamadas), greatest(0, p_entrada), greatest(0, p_cache_leitura), greatest(0, p_cache_escrita),
          greatest(0, p_saida), greatest(0, p_custo_usd), 0);
$$;

-- ─── Chaves diretas da Anthropic e da OpenAI (PD-130) ─────────────────────────────────────────────────────────

-- Como interno.chaves_da_ia (a do OpenRouter): cifrada pela API com CHAVE_DOS_TOKENS e presa ao espaço; o banco só guarda
-- e entrega o texto cifrado. Uma por provedor e espaço.
create table interno.chaves_diretas_da_ia (
  espaco_id uuid not null references public.espacos (id) on delete cascade,
  provedor text not null check (provedor in ('anthropic', 'openai')),
  cifrado text not null check (length(cifrado) between 16 and 4000),
  -- Os 4 últimos caracteres, para a pessoa reconhecer qual chave está guardada.
  final text check (final is null or final ~ '^[A-Za-z0-9_-]{4}$'),
  conectada_por uuid references public.pessoas (id) on delete set null,
  conectada_em timestamptz not null default now(),
  primary key (espaco_id, provedor)
);
alter table interno.chaves_diretas_da_ia enable row level security;
revoke all on interno.chaves_diretas_da_ia from public, anon, authenticated;

/** Quem gerencia o espaço guarda a chave (já cifrada e conferida pela API) com a própria sessão. */
create function public.guardar_chave_direta_da_ia(p_espaco uuid, p_provedor text, p_cifrado text, p_final text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not interno.gere_espaco(p_espaco) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_provedor not in ('anthropic', 'openai') or coalesce(length(p_cifrado), 0) not between 16 and 4000
     or (p_final is not null and p_final !~ '^[A-Za-z0-9_-]{4}$') then
    raise exception 'dados_invalidos';
  end if;
  insert into interno.chaves_diretas_da_ia (espaco_id, provedor, cifrado, final, conectada_por, conectada_em)
    values (p_espaco, p_provedor, p_cifrado, p_final, (select auth.uid()), now())
  on conflict (espaco_id, provedor) do update set cifrado = excluded.cifrado, final = excluded.final,
    conectada_por = excluded.conectada_por, conectada_em = now();
  perform interno.registrar(p_espaco, null, 'ia.chave_conectada', jsonb_build_object('origem', p_provedor));
end;
$$;

create function public.remover_chave_direta_da_ia(p_espaco uuid, p_provedor text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not interno.gere_espaco(p_espaco) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  delete from interno.chaves_diretas_da_ia where espaco_id = p_espaco and provedor = p_provedor;
  perform interno.registrar(p_espaco, null, 'ia.chave_removida', jsonb_build_object('origem', p_provedor));
end;
$$;

/** O que a tela mostra das chaves diretas (nunca a chave): provedor, final, quando e por quem. */
create function public.chaves_diretas_do_espaco(p_espaco uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (select 1 from interno.espacos_da_pessoa() as s(id) where s.id = p_espaco) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('provedor', k.provedor, 'final', k.final, 'em', k.conectada_em, 'por', p.nome) order by k.provedor)
    from interno.chaves_diretas_da_ia k left join public.pessoas p on p.id = k.conectada_por
    where k.espaco_id = p_espaco
  ), '[]'::jsonb);
end;
$$;

/**
 * Tudo o que a API precisa para escolher a IA de uma empresa: espaço, modelo, os textos cifrados das três chaves e o
 * custo da reserva da plataforma no mês (para o limite). Quem é da empresa, com a sessão, ou o job.
 */
create function public.ia_chaves_da_empresa(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if (select auth.jwt() ->> 'role') is distinct from 'service_role' and not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return (select interno.ia_chaves(e.espaco_id) from public.empresas e where e.id = p_empresa);
end;
$$;

/** O mesmo, pelo espaço (quem é do espaço, ou o job). */
create function public.ia_chaves_do_espaco(p_espaco uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if (select auth.jwt() ->> 'role') is distinct from 'service_role'
     and not exists (select 1 from interno.espacos_da_pessoa() as x(id) where x.id = p_espaco) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return interno.ia_chaves(p_espaco);
end;
$$;

create function interno.ia_chaves(p_espaco uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'espaco', s.id,
    'modelo', s.modelo_ia,
    'openrouter', (select k.cifrado from interno.chaves_da_ia k where k.espaco_id = s.id),
    'anthropic', (select k.cifrado from interno.chaves_diretas_da_ia k where k.espaco_id = s.id and k.provedor = 'anthropic'),
    'openai', (select k.cifrado from interno.chaves_diretas_da_ia k where k.espaco_id = s.id and k.provedor = 'openai'),
    'reservaUsd', interno.uso_da_reserva(s.id)
  )
  from public.espacos s where s.id = p_espaco;
$$;

-- ─── Relatórios sem reserva de crédito (PD-131) ───────────────────────────────────────────────────────────────

/**
 * O "Gerar agora", o "Enviar agora" e o teste de quem clica, sem crédito: abre a execução como `relatorio_iniciar` (as
 * mesmas conferências de perfil, clique duplo e limite de envios) e não reserva nada. Só a chave secreta, como
 * `relatorio_iniciar`: a API chama depois de a sessão dizer quem é a pessoa (`p_pessoa`). A agenda segue em `relatorio_iniciar`
 * pelo `relatorios_a_rodar`; lá a reserva, quando há saldo, volta na conclusão (a API conclui sem cobrar).
 */
create function public.relatorio_abrir(p_relatorio uuid, p_pessoa uuid, p_teste boolean default false, p_enviar boolean default false)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r public.relatorios;
  v_quem uuid := p_pessoa;
  v_de date;
  v_ate date;
  v_execucao uuid;
  v_espaco uuid;
  v_teste boolean := coalesce(p_teste, false);
  v_para text[];
  v_enviados integer;
  v_limite boolean := false;
begin
  select * into r from public.relatorios where id = p_relatorio for update;
  if r.id is null then
    raise exception 'nao_encontrado';
  end if;
  if v_quem is null or not exists (select 1 from public.membros m where m.empresa_id = r.empresa_id and m.pessoa_id = v_quem) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if v_teste and coalesce(p_enviar, false) then
    raise exception 'dados_invalidos';
  end if;
  if coalesce(p_enviar, false) and r.criado_por is distinct from v_quem and not interno.e_admin_de(r.empresa_id, v_quem) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if exists (select 1 from public.relatorio_execucoes x where x.relatorio_id = r.id and x.por = 'pessoa'
               and x.iniciada_em > now() - interval '1 minute'
               and (case when x.teste then 'teste' when cardinality(x.para) > 0 then 'enviar' else 'gerar' end)
                 = (case when v_teste then 'teste' when coalesce(p_enviar, false) then 'enviar' else 'gerar' end)) then
    raise exception 'reenvio_recente';
  end if;
  select espaco_id into v_espaco from public.empresas where id = r.empresa_id;

  v_para := case
    when v_teste then array(select p.email from public.pessoas p where p.id = v_quem and p.email is not null)
    when coalesce(p_enviar, false) then r.emails
    else '{}'::text[]
  end;
  if cardinality(v_para) > 0 then
    select coalesce(sum(cardinality(x.para)), 0) into v_enviados
    from public.relatorio_execucoes x join public.empresas e on e.id = x.empresa_id
    where e.espaco_id = v_espaco and x.iniciada_em > now() - interval '1 day';
    if v_enviados + cardinality(v_para) > interno.limite_de_envios() - interno.reserva_da_agenda() then
      raise exception 'limite_de_envios';
    end if;
  end if;

  perform interno.encerrar_paradas(r.id);

  select p.de, p.ate into v_de, v_ate from interno.periodo_do_relatorio(r.periodo, (now() at time zone 'America/Sao_Paulo')::date) p;
  insert into public.relatorio_execucoes (relatorio_id, empresa_id, tipo, nome, por, pessoa_id, teste, para, periodo_de, periodo_ate,
                                          creditos, credito_id)
  values (r.id, r.empresa_id, r.tipo, r.nome, 'pessoa', v_quem, v_teste, v_para, v_de, v_ate, 0, null)
  returning id into v_execucao;

  insert into public.eventos (espaco_id, empresa_id, pessoa_id, tipo, dados)
  values (v_espaco, r.empresa_id, v_quem, case when v_teste then 'relatorio.teste' else 'relatorio.gerado' end,
          jsonb_build_object('relatorio', r.id, 'execucao', v_execucao, 'nome', r.nome, 'por', 'pessoa', 'para', to_jsonb(v_para)));

  return jsonb_build_object(
    'execucao', v_execucao,
    'porAgenda', false,
    'teste', v_teste,
    'para', to_jsonb(v_para),
    'limite', v_limite,
    'relatorio', jsonb_build_object('id', r.id, 'tipo', r.tipo, 'nome', r.nome, 'escopo', r.escopo, 'secoes', to_jsonb(r.secoes),
                                    'entidade', r.entidade, 'periodo', r.periodo, 'instrucao', r.instrucao, 'emails', to_jsonb(r.emails)),
    'pessoa', (select jsonb_build_object('id', p.id, 'nome', p.nome, 'email', p.email) from public.pessoas p where p.id = v_quem),
    'criador', (select jsonb_build_object('nome', p.nome, 'email', p.email) from public.pessoas p where p.id = r.criado_por),
    'empresa', (select jsonb_build_object('id', e.id, 'nome', e.nome, 'segmento', e.segmento, 'vocabulario', e.vocabulario, 'espaco', e.espaco_id)
                from public.empresas e where e.id = r.empresa_id),
    'conta', (select jsonb_build_object('nome', c.conta_nome, 'moeda', c.moeda, 'estado', c.estado, 'sincronizadaAte', c.sincronizada_ate,
                                        'atualizadaEm', c.ultima_sincronizacao_em)
              from public.conexoes c where c.empresa_id = r.empresa_id and c.fonte = 'meta_ads'),
    'periodo', jsonb_build_object('de', v_de, 'ate', v_ate),
    'custo', 0,
    'reservado', false
  );
end;
$$;

-- ─── Quem chama o quê ─────────────────────────────────────────────────────────────────────────────────────────

revoke all on function
  public.dossie_da_empresa(uuid), public.salvar_dossie(uuid, jsonb),
  public.guardar_chave_direta_da_ia(uuid, text, text, text), public.remover_chave_direta_da_ia(uuid, text),
  public.chaves_diretas_do_espaco(uuid), public.ia_chaves_da_empresa(uuid), public.ia_chaves_do_espaco(uuid),
  public.ia_medir_uso(uuid, uuid, text, text, text, integer, integer, integer, integer, integer, numeric),
  public.relatorio_abrir(uuid, uuid, boolean, boolean)
from public, anon, authenticated;
revoke all on function interno.ia_chaves(uuid), interno.uso_da_reserva(uuid) from public, anon, authenticated;

grant execute on function
  public.dossie_da_empresa(uuid), public.salvar_dossie(uuid, jsonb),
  public.guardar_chave_direta_da_ia(uuid, text, text, text), public.remover_chave_direta_da_ia(uuid, text),
  public.chaves_diretas_do_espaco(uuid), public.ia_chaves_da_empresa(uuid), public.ia_chaves_do_espaco(uuid)
to authenticated;

grant execute on function
  public.dossie_da_empresa(uuid), public.ia_chaves_da_empresa(uuid), public.ia_chaves_do_espaco(uuid),
  public.ia_medir_uso(uuid, uuid, text, text, text, integer, integer, integer, integer, integer, numeric),
  public.relatorio_abrir(uuid, uuid, boolean, boolean)
to service_role;
