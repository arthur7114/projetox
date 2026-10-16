-- PD-093: as notificações reais (o sino do header) e o contexto da empresa editável em Configurações.
--
--   preferências  por pessoa e tipo: no aplicativo (padrão ligado) e por e-mail (padrão desligado; o envio vem depois)
--   leitura       as notificações da pessoa na empresa aberta e as sem empresa, sem os tipos que ela desligou no app;
--                 contar as não lidas; marcar como lidas (algumas ou todas)
--   gatilhos      quem sabe do fato avisa, pela fundação (interno.notificar_pessoa · interno.notificar_empresa), com uma
--                 chave para não repetir:
--                   achado novo de Precisa de ação           quem é da empresa            achado:<id>
--                   conexão que passa a erro ou a expirada   os Administradores           conexao:<id>:<estado>:<dia>
--                   saldo do espaço ≤ 60 ou zerado           quem gerencia o espaço        creditos:<espaço>:<mês>:<nível>
--                   convite aceito                           quem convidou e Administradores   convite:<id>
--   empresa       salvar_empresa: nome e vocabulário, além do contexto da fase 4b, numa chamada só (Administrador)

-- ─── Preferências ────────────────────────────────────────────────────────────────────────────────────────────

-- Só os tipos que a pessoa pode desligar: o aviso de sistema chega sempre.
create table public.preferencias_de_notificacao (
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  tipo text not null check (tipo in ('achado', 'conexao', 'creditos', 'convite', 'relatorio', 'resumo')),
  no_app boolean not null default true,
  por_email boolean not null default false,
  atualizada_em timestamptz not null default now(),
  primary key (pessoa_id, tipo)
);
alter table public.preferencias_de_notificacao enable row level security;
revoke all on public.preferencias_de_notificacao from public, anon, authenticated;

-- ─── Leitura ─────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * O que a pessoa vê no sino: as dela sem empresa e as das empresas de que ainda é membro (com `p_empresa`, só a
 * aberta), menos os tipos que ela desligou no aplicativo.
 */
create function interno.notificacoes_visiveis(p_pessoa uuid, p_empresa uuid)
returns setof public.notificacoes
language sql stable security definer set search_path = ''
as $$
  select n.*
  from public.notificacoes n
  where n.pessoa_id = p_pessoa
    and (n.empresa_id is null
         or ((p_empresa is null or n.empresa_id = p_empresa)
             and exists (select 1 from public.membros m where m.empresa_id = n.empresa_id and m.pessoa_id = p_pessoa)))
    and not exists (select 1 from public.preferencias_de_notificacao p
                    where p.pessoa_id = p_pessoa and p.tipo = n.tipo and not p.no_app);
$$;

/** As notificações do sino, da mais nova para a mais antiga (até `p_limite`, no máximo 100). */
create function public.notificacoes_da_pessoa(p_empresa uuid default null, p_limite integer default 30)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_pessoa uuid := (select auth.uid());
begin
  if v_pessoa is null then
    raise exception 'sem_sessao' using errcode = '42501';
  end if;
  if p_empresa is not null and not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', n.id, 'tipo', n.tipo, 'titulo', n.titulo, 'texto', n.texto, 'link', n.link,
                                        'empresa', n.empresa_id, 'criadaEm', n.criada_em, 'lida', n.lida_em is not null)
                     order by n.criada_em desc, n.id desc)
    from (select v.* from interno.notificacoes_visiveis(v_pessoa, p_empresa) v
          order by v.criada_em desc, v.id desc
          limit greatest(1, least(coalesce(p_limite, 30), 100))) n
  ), '[]'::jsonb);
end;
$$;

create function public.contar_nao_lidas(p_empresa uuid default null)
returns integer
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_pessoa uuid := (select auth.uid());
begin
  if v_pessoa is null then
    raise exception 'sem_sessao' using errcode = '42501';
  end if;
  if p_empresa is not null and not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return (select count(*)::integer from interno.notificacoes_visiveis(v_pessoa, p_empresa) v where v.lida_em is null);
end;
$$;

/** Marca como lidas as `p_ids` da pessoa; sem ids, todas as que ela vê (na empresa aberta, com `p_empresa`). */
create function public.marcar_notificacoes_lidas(p_ids bigint[] default null, p_empresa uuid default null)
returns integer
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_pessoa uuid := (select auth.uid());
  v_marcadas integer;
begin
  if v_pessoa is null then
    raise exception 'sem_sessao' using errcode = '42501';
  end if;
  if p_empresa is not null and not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_ids is not null and cardinality(p_ids) > 200 then
    raise exception 'dados_invalidos';
  end if;
  if p_ids is not null then
    update public.notificacoes set lida_em = now()
    where pessoa_id = v_pessoa and id = any (p_ids) and lida_em is null;
  else
    update public.notificacoes set lida_em = now()
    where id in (select v.id from interno.notificacoes_visiveis(v_pessoa, p_empresa) v where v.lida_em is null);
  end if;
  get diagnostics v_marcadas = row_count;
  return v_marcadas;
end;
$$;

/** As preferências da pessoa, uma por tipo, com o padrão onde ela não mexeu. */
create function public.preferencias_de_notificacao()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_pessoa uuid := (select auth.uid());
begin
  if v_pessoa is null then
    raise exception 'sem_sessao' using errcode = '42501';
  end if;
  return (
    select jsonb_agg(jsonb_build_object('tipo', t.tipo, 'noApp', coalesce(p.no_app, true), 'porEmail', coalesce(p.por_email, false))
                     order by t.ordem)
    from unnest(array['achado', 'conexao', 'creditos', 'convite', 'relatorio', 'resumo']) with ordinality as t(tipo, ordem)
    left join public.preferencias_de_notificacao p on p.pessoa_id = v_pessoa and p.tipo = t.tipo
  );
end;
$$;

/** Liga ou desliga um tipo em um canal (nulo mantém o que estava). É da pessoa: não vale para o resto da equipe. */
create function public.salvar_preferencia(p_tipo text, p_no_app boolean default null, p_por_email boolean default null)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_pessoa uuid := (select auth.uid());
begin
  if v_pessoa is null then
    raise exception 'sem_sessao' using errcode = '42501';
  end if;
  if p_tipo is null or p_tipo not in ('achado', 'conexao', 'creditos', 'convite', 'relatorio', 'resumo') then
    raise exception 'dados_invalidos';
  end if;
  insert into public.preferencias_de_notificacao (pessoa_id, tipo, no_app, por_email)
    values (v_pessoa, p_tipo, coalesce(p_no_app, true), coalesce(p_por_email, false))
  on conflict (pessoa_id, tipo) do update set
    no_app = coalesce(p_no_app, public.preferencias_de_notificacao.no_app),
    por_email = coalesce(p_por_email, public.preferencias_de_notificacao.por_email),
    atualizada_em = now();
end;
$$;

-- ─── Quem avisa ──────────────────────────────────────────────────────────────────────────────────────────────

/** "Meta Ads" (a marca da fonte, para o texto do aviso). */
create function interno.nome_da_fonte(p_fonte text) returns text
language sql immutable set search_path = ''
as $$ select case p_fonte when 'meta_ads' then 'Meta Ads' when 'google_ads' then 'Google Ads' when 'ga4' then 'GA4'
                          else initcap(replace(p_fonte, '_', ' ')) end $$;

/**
 * Achado novo de Precisa de ação (ou que passou a ser): avisa quem é da empresa, uma vez por achado. A falha da fonte
 * (Q2) fica de fora: o aviso de conexão já chega a quem pode reconectar.
 */
create function interno.avisar_achado() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.grupo = 'action' and new.estado <> 'resolvido' and new.regra <> 'Q2'
     and (tg_op = 'INSERT' or old.grupo is distinct from 'action') then
    perform interno.notificar_empresa(new.empresa_id, 'achado', new.titulo, new.entidade_nome, '/intelligence/' || new.id,
                                      'achado:' || new.id);
  end if;
  return null;
end;
$$;

create trigger aviso_de_achado after insert or update of grupo on public.achados
  for each row execute function interno.avisar_achado();

/** Conexão que passa a erro ou a autorização expirada: avisa os Administradores, uma vez por estado e dia. */
create function interno.avisar_conexao() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_fonte text := interno.nome_da_fonte(new.fonte);
begin
  if new.estado in ('erro', 'autorizacao_expirada') and old.estado is distinct from new.estado then
    perform interno.notificar_empresa(
      new.empresa_id, 'conexao',
      case when new.estado = 'erro' then v_fonte || ' com falha na sincronização' else v_fonte || ' pede nova autorização' end,
      case when new.estado = 'erro' then 'A próxima tentativa é automática. Se a falha continuar, confira em Integrações.'
           else 'Reconecte a conta em Integrações para voltar a sincronizar.' end,
      '/integrations',
      'conexao:' || new.id || ':' || new.estado || ':' || to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD'),
      true);
  end if;
  return null;
end;
$$;

create trigger aviso_de_conexao after update of estado on public.conexoes
  for each row execute function interno.avisar_conexao();

/**
 * Depois de um consumo: saldo do espaço em 60 ou menos (PD-057, o mesmo limite do alerta da tela) ou zerado avisa quem
 * gerencia o espaço, uma vez por mês e nível. O saldo é do espaço, então o aviso não tem empresa (aparece em todas).
 */
create function interno.avisar_saldo() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_total integer;
  v_dono uuid;
  v_nome text;
  v_mes text := to_char(interno.mes_de(now()), 'YYYY-MM');
begin
  select s.criado_por, s.nome into v_dono, v_nome from public.espacos s where s.id = new.espaco_id;
  if v_dono is null then
    return null;
  end if;
  select t.total into v_total from interno.saldo_do_espaco(new.espaco_id) t;
  if v_total <= 0 then
    perform interno.notificar_pessoa(v_dono, null, 'creditos', 'Créditos de IA esgotados',
      format('O espaço %s ficou sem créditos. Peça mais em Configurações para a IA voltar a responder.', v_nome),
      '/settings?secao=creditos', 'creditos:' || new.espaco_id || ':' || v_mes || ':esgotado');
  elsif v_total <= 60 then
    perform interno.notificar_pessoa(v_dono, null, 'creditos', 'Saldo de créditos baixo',
      format('Restam %s créditos de IA no espaço %s.', v_total, v_nome),
      '/settings?secao=creditos', 'creditos:' || new.espaco_id || ':' || v_mes || ':baixo');
  end if;
  return null;
end;
$$;

create trigger aviso_de_saldo after insert on public.creditos
  for each row when (new.tipo = 'consumo') execute function interno.avisar_saldo();

/** Convite aceito: avisa quem convidou e os Administradores da empresa (nunca quem acabou de entrar). */
create function interno.avisar_convite_aceito() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_quem text;
  v_empresa text;
  v_pessoa uuid;
begin
  if new.aceito_em is null or old.aceito_em is not null then
    return null;
  end if;
  select coalesce(nullif(btrim(p.nome), ''), p.email) into v_quem from public.pessoas p where p.id = new.aceito_por;
  select e.nome into v_empresa from public.empresas e where e.id = new.empresa_id;
  for v_pessoa in
    select new.convidado_por where new.convidado_por is not null
    union
    select m.pessoa_id from public.membros m where m.empresa_id = new.empresa_id and m.perfil = 'administrador'
  loop
    if v_pessoa is distinct from new.aceito_por then
      perform interno.notificar_pessoa(v_pessoa, new.empresa_id, 'convite',
        format('%s aceitou o convite', coalesce(v_quem, new.email)),
        format('Agora é %s da %s.', case when new.perfil = 'administrador' then 'Administrador' else 'Membro' end, v_empresa),
        '/settings?secao=users', 'convite:' || new.id);
    end if;
  end loop;
  return null;
end;
$$;

create trigger aviso_de_convite after update of aceito_em on public.convites
  for each row execute function interno.avisar_convite_aceito();

-- ─── Empresa: nome, vocabulário e contexto (Configurações) ───────────────────────────────────────────────────

/**
 * O Administrador edita a empresa numa chamada: nome e vocabulário (PD-048) aqui, e segmento, site, descrição, público,
 * ofertas, canais e objetivos pelo `salvar_contexto_da_empresa` da fase 4b. Chave ausente mantém o valor. Trocar o
 * vocabulário refaz a detecção (os títulos dos achados dizem CPA ou CPL). Devolve o contexto salvo.
 */
create function public.salvar_empresa(p_empresa uuid, p_dados jsonb)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_antes public.empresas;
  v_nome text;
  v_vocabulario text;
  v_contexto jsonb;
begin
  if not interno.e_admin(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_dados is null or jsonb_typeof(p_dados) <> 'object'
     or (p_dados ? 'nome' and jsonb_typeof(p_dados -> 'nome') <> 'string')
     or (p_dados ? 'vocabulario' and coalesce(p_dados ->> 'vocabulario', '') not in ('venda', 'lead')) then
    raise exception 'dados_invalidos';
  end if;

  select * into v_antes from public.empresas where id = p_empresa for update;
  v_nome := case when p_dados ? 'nome' then btrim(p_dados ->> 'nome') else v_antes.nome end;
  if length(v_nome) = 0 then
    raise exception 'nome_obrigatorio';
  end if;
  v_vocabulario := coalesce(p_dados ->> 'vocabulario', v_antes.vocabulario);

  if v_nome is distinct from v_antes.nome or v_vocabulario is distinct from v_antes.vocabulario then
    update public.empresas set nome = v_nome, vocabulario = v_vocabulario where id = p_empresa;
    perform interno.registrar(v_antes.espaco_id, p_empresa, 'empresa.editada',
      jsonb_build_object('nome', v_nome, 'nomeAnterior', v_antes.nome, 'vocabulario', v_vocabulario));
  end if;

  v_contexto := p_dados - 'nome' - 'vocabulario';
  if v_contexto <> '{}'::jsonb then
    perform public.salvar_contexto_da_empresa(p_empresa, v_contexto);
  end if;

  if v_vocabulario is distinct from v_antes.vocabulario then
    perform interno.detectar(p_empresa);
  end if;
  return public.contexto_da_empresa(p_empresa);
exception
  when check_violation then raise exception 'dados_invalidos';
end;
$$;

-- ─── Quem chama o quê ─────────────────────────────────────────────────────────────────────────────────────────

revoke all on function
  interno.notificacoes_visiveis(uuid, uuid), interno.nome_da_fonte(text), interno.avisar_achado(), interno.avisar_conexao(),
  interno.avisar_saldo(), interno.avisar_convite_aceito()
from public, anon, authenticated;

revoke all on function
  public.notificacoes_da_pessoa(uuid, integer), public.contar_nao_lidas(uuid), public.marcar_notificacoes_lidas(bigint[], uuid),
  public.preferencias_de_notificacao(), public.salvar_preferencia(text, boolean, boolean), public.salvar_empresa(uuid, jsonb)
from public, anon, authenticated;

grant execute on function
  public.notificacoes_da_pessoa(uuid, integer), public.contar_nao_lidas(uuid), public.marcar_notificacoes_lidas(bigint[], uuid),
  public.preferencias_de_notificacao(), public.salvar_preferencia(text, boolean, boolean), public.salvar_empresa(uuid, jsonb)
to authenticated;
