-- Monitor de GEO/AEO, onda 0 (PD-221 · PD-222 · PD-223 · contratos 17G e 17G.1, Decision log de 2026-10-22).
--
--   fonte parada   a DataForSEO recusou a conta, o login ou o saldo (401xx · 402xx): é falha da plataforma. O job grava
--                  a parada aqui, deixa as respostas na fila e tenta uma só por hora; a primeira que passa tira a parada.
--                  A tela mostra "parada do nosso lado" e o "Rodar agora" recusa com `coleta_parada`.
--   marcas         a marca da empresa segue o nome da empresa e ganha o domínio do site (ou do projeto do Mercado); os
--                  concorrentes do Mercado entram no monitor sozinhos, até 10; tirar do monitor não tira do Mercado.
--   sino           tipo "geo": a coleta pronta avisa os membros da empresa, uma vez por coleta.
--
-- Só aditiva: tabelas e coluna novas, gatilho novo e `create or replace` com as mesmas assinaturas.

-- ─── Fontes da plataforma ────────────────────────────────────────────────────────────────────────────────────

create table interno.fontes_da_plataforma (
  fonte text primary key check (fonte ~ '^[a-z_]{3,30}$'),
  -- Nulo: a fonte está funcionando.
  parada_desde timestamptz,
  -- O código da fonte ("40104"), sem texto: a tela escolhe o que dizer.
  motivo text check (motivo is null or length(motivo) <= 60),
  -- Quando o time recebeu o e-mail desta parada.
  avisada_em timestamptz,
  voltou_em timestamptz
);
alter table interno.fontes_da_plataforma enable row level security;
revoke all on interno.fontes_da_plataforma from public, anon, authenticated;

-- A coleta de 21/10 da produção falhou inteira com 40104 (conta não verificada): a parada já nasce marcada quando a
-- última falha de conta da DataForSEO é mais nova que a última resposta recebida.
insert into interno.fontes_da_plataforma (fonte, parada_desde, motivo, avisada_em)
select 'dataforseo', f.preparada_em, f.motivo, now()
from (
  select a.preparada_em,
         case when a.erro like 'envio\_%' then substr(a.erro, 7) else a.erro end as motivo
  from public.geo_respostas a
  where a.estado = 'erro'
    and (a.erro ~ '^envio_40[12][0-9]{2}$' or a.erro in ('dataforseo_sem_saldo', 'dataforseo_nao_verificada', 'dataforseo_recusada'))
  order by a.preparada_em desc
  limit 1
) f
where f.preparada_em > coalesce((select max(r.recebida_em) from public.geo_respostas r where r.recebida_em is not null), '-infinity'::timestamptz);

/** A fonte parada ({desde, motivo}) ou nulo. */
create function interno.geo_parada(p_fonte text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('desde', f.parada_desde, 'motivo', f.motivo)
  from interno.fontes_da_plataforma f
  where f.fonte = p_fonte and f.parada_desde is not null
$$;
revoke all on function interno.geo_parada(text) from public;

/** O job lê se a fonte está parada antes de mandar à fila. */
create function public.geo_fonte_parada(p_fonte text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select interno.geo_parada(p_fonte)
$$;

/** Marca a fonte parada. Devolve true só quando ela acabou de parar (o servidor manda o e-mail ao time). */
create function public.geo_fonte_parou(p_fonte text, p_motivo text) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_antes timestamptz;
begin
  select parada_desde into v_antes from interno.fontes_da_plataforma where fonte = p_fonte for update;
  insert into interno.fontes_da_plataforma (fonte, parada_desde, motivo, avisada_em)
    values (p_fonte, now(), left(p_motivo, 60), now())
  on conflict (fonte) do update
    set parada_desde = coalesce(interno.fontes_da_plataforma.parada_desde, now()),
        motivo = left(p_motivo, 60),
        avisada_em = case when interno.fontes_da_plataforma.parada_desde is null then now() else interno.fontes_da_plataforma.avisada_em end;
  return v_antes is null;
end;
$$;

/** A fonte voltou: o primeiro envio aceito depois da parada. */
create function public.geo_fonte_voltou(p_fonte text) returns void
language sql volatile security definer set search_path = ''
as $$
  update interno.fontes_da_plataforma set parada_desde = null, motivo = null, voltou_em = now()
  where fonte = p_fonte and parada_desde is not null
$$;

-- ─── Marcas do dossiê e do Mercado ───────────────────────────────────────────────────────────────────────────

alter table public.geo_marcas add column concorrente_id uuid references public.concorrentes (id) on delete cascade;
create unique index geo_marcas_do_mercado on public.geo_marcas (empresa_id, concorrente_id) where concorrente_id is not null;

-- O concorrente do Mercado que a pessoa tirou do monitor: não volta a entrar.
create table public.geo_marcas_dispensadas (
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  concorrente_id uuid not null references public.concorrentes (id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (empresa_id, concorrente_id)
);
alter table public.geo_marcas_dispensadas enable row level security;
revoke all on public.geo_marcas_dispensadas from public, anon, authenticated;

/** A marca da empresa sem domínio ganha o do site (ou o do projeto do Mercado); os concorrentes do Mercado entram, até 10. */
create function interno.geo_sincronizar_marcas(p_empresa uuid) returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_dominio text;
  v_vagas integer;
begin
  perform interno.geo_marca_propria(p_empresa);
  select coalesce(interno.geo_dominio(e.site), (select p.dominio from public.mercado_projetos p where p.empresa_id = e.id))
    into v_dominio from public.empresas e where e.id = p_empresa;
  if v_dominio is not null then
    update public.geo_marcas set dominios = array[v_dominio], atualizado_em = now()
      where empresa_id = p_empresa and tipo = 'propria' and cardinality(dominios) = 0;
  end if;

  v_vagas := 10 - (select count(*) from public.geo_marcas where empresa_id = p_empresa and tipo = 'concorrente');
  if v_vagas <= 0 then
    return;
  end if;
  insert into public.geo_marcas (empresa_id, tipo, nome, dominios, concorrente_id)
  select p_empresa, 'concorrente', left(btrim(c.nome), 80), array[c.dominio], c.id
  from public.concorrentes c
  where c.empresa_id = p_empresa
    and not exists (select 1 from public.geo_marcas_dispensadas d where d.empresa_id = p_empresa and d.concorrente_id = c.id)
    and not exists (select 1 from public.geo_marcas m
                    where m.empresa_id = p_empresa
                      and (m.concorrente_id = c.id or lower(m.nome) = lower(btrim(c.nome)) or c.dominio = any (m.dominios)))
  order by c.criado_em
  limit v_vagas
  on conflict do nothing;
end;
$$;
revoke all on function interno.geo_sincronizar_marcas(uuid) from public;

/** Renomear a empresa renomeia a marca do monitor que ainda tinha o nome antigo. */
create function interno.geo_marca_segue_a_empresa() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.nome is distinct from old.nome then
    update public.geo_marcas set nome = left(btrim(new.nome), 80), atualizado_em = now()
      where empresa_id = new.id and tipo = 'propria' and nome = old.nome
        and not exists (select 1 from public.geo_marcas o where o.empresa_id = new.id and o.tipo = 'concorrente' and lower(o.nome) = lower(btrim(new.nome)));
  end if;
  return new;
end;
$$;
revoke all on function interno.geo_marca_segue_a_empresa() from public;
create trigger geo_marca_segue_a_empresa after update of nome on public.empresas
  for each row execute function interno.geo_marca_segue_a_empresa();

-- ─── Leitura: a fonte parada, as falhas por rodada e a marca do Mercado ─────────────────────────────────────

create or replace function public.geo_da_empresa(p_empresa uuid)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_monitor public.geo_monitores;
  v_uso record;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  v_monitor := interno.geo_monitor(p_empresa);
  perform interno.geo_sincronizar_marcas(p_empresa);
  select * into v_uso from interno.geo_uso_do_espaco(p_empresa);
  return jsonb_build_object(
    'monitor', jsonb_build_object('ativo', v_monitor.ativo, 'motores', to_jsonb(v_monitor.motores), 'proximaEm', v_monitor.proxima_em),
    'limite', jsonb_build_object('usadas', v_uso.usadas, 'limite', v_uso.limite),
    'podeRodarEm', interno.geo_pode_rodar_em(p_empresa),
    'fonteParada', interno.geo_parada('dataforseo'),
    'marcas', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'tipo', m.tipo, 'nome', m.nome, 'apelidos', to_jsonb(m.apelidos),
                                                            'dominios', to_jsonb(m.dominios), 'doMercado', m.concorrente_id is not null)
                                         order by m.tipo desc, m.criado_em)
                        from public.geo_marcas m where m.empresa_id = p_empresa), '[]'::jsonb),
    'temas', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'nome', t.nome) order by t.criado_em)
                       from public.geo_temas t where t.empresa_id = p_empresa), '[]'::jsonb),
    'perguntas', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'tema', q.tema_id, 'texto', q.texto, 'origem', q.origem,
                                                               'ativa', q.ativa, 'criadaEm', q.criado_em) order by q.criado_em)
                           from public.geo_perguntas q where q.empresa_id = p_empresa), '[]'::jsonb),
    'rodadas', coalesce((select jsonb_agg(x.r order by x.criada_em desc) from (
                           select r.criada_em, jsonb_build_object(
                             'id', r.id, 'por', r.por, 'estado', r.estado, 'erro', r.erro, 'criadaEm', r.criada_em,
                             'concluidaEm', r.concluida_em,
                             'respostas', (select count(*) from public.geo_respostas a where a.rodada_id = r.id),
                             'prontas', (select count(*) from public.geo_respostas a where a.rodada_id = r.id
                                         and a.estado in ('extraida', 'sem_resposta', 'erro')),
                             'falhas', (select count(*) from public.geo_respostas a where a.rodada_id = r.id and a.estado = 'erro')) as r
                           from public.geo_rodadas r where r.empresa_id = p_empresa order by r.criada_em desc limit 12) x), '[]'::jsonb)
  );
end;
$$;

-- "Rodar agora" com a fonte parada não abre rodada: as perguntas esperariam na fila do mesmo jeito.
create or replace function public.geo_pedir_rodada(p_empresa uuid)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_pode timestamptz;
  v_id uuid;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  perform 1 from public.empresas where id = p_empresa for update;
  if not exists (select 1 from public.geo_perguntas where empresa_id = p_empresa and ativa) then
    raise exception 'sem_perguntas';
  end if;
  if interno.geo_parada('dataforseo') is not null then
    raise exception 'coleta_parada';
  end if;
  v_pode := interno.geo_pode_rodar_em(p_empresa);
  if v_pode is null then
    raise exception 'ja_aberto';
  end if;
  if v_pode > now() then
    raise exception 'rodada_recente';
  end if;
  perform interno.geo_monitor(p_empresa);
  insert into public.geo_rodadas (empresa_id, por, pessoa_id) values (p_empresa, 'pessoa', (select auth.uid())) returning id into v_id;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'geo.rodada_pedida',
    jsonb_build_object('rodada', v_id));
  return v_id;
end;
$$;

-- Tirar um concorrente que veio do Mercado: sai do monitor e não volta na próxima leitura (no Mercado, continua).
create or replace function public.geo_excluir_marca(p_marca uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  m public.geo_marcas;
begin
  select * into m from public.geo_marcas where id = p_marca;
  if m.id is null or not interno.e_membro(m.empresa_id) then
    raise exception 'nao_encontrado';
  end if;
  if m.tipo = 'propria' then
    raise exception 'dados_invalidos';
  end if;
  if m.concorrente_id is not null then
    insert into public.geo_marcas_dispensadas (empresa_id, concorrente_id) values (m.empresa_id, m.concorrente_id)
      on conflict do nothing;
  end if;
  delete from public.geo_marcas where id = p_marca;
end;
$$;

-- ─── Sino: a coleta pronta ───────────────────────────────────────────────────────────────────────────────────

create or replace function public.geo_concluir_rodada(p_rodada uuid, p_recomendacoes jsonb, p_custo_ia numeric)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r public.geo_rodadas;
  v_pronta boolean;
  v_respostas integer;
  v_ias integer;
begin
  select * into r from public.geo_rodadas where id = p_rodada for update;
  if r.id is null or r.estado <> 'analisando' then
    return;
  end if;
  if p_recomendacoes is not null and jsonb_typeof(p_recomendacoes) <> 'array' then
    raise exception 'dados_invalidos';
  end if;
  v_pronta := exists (select 1 from public.geo_respostas a where a.rodada_id = r.id and a.estado in ('extraida', 'sem_resposta'));
  -- O motivo da falha pela conta da plataforma (20261022121000_geo_motivo_da_falha) segue valendo para as respostas
  -- que falharam assim antes da parada (PD-221), que agora deixa as novas na fila.
  update public.geo_rodadas
    set estado = case when v_pronta then 'pronta' else 'erro' end,
        erro = case when v_pronta then null
                    else coalesce((select a.erro from public.geo_respostas a
                                   where a.rodada_id = r.id and a.erro in ('dataforseo_sem_saldo', 'dataforseo_nao_verificada', 'dataforseo_recusada')
                                   order by a.erro limit 1), 'sem_respostas') end,
        recomendacoes = p_recomendacoes, custo_ia_usd = custo_ia_usd + greatest(coalesce(p_custo_ia, 0), 0), concluida_em = now()
    where id = p_rodada;
  insert into public.eventos (espaco_id, empresa_id, pessoa_id, tipo, dados)
    values ((select espaco_id from public.empresas where id = r.empresa_id), r.empresa_id, null, 'geo.rodada_concluida',
            jsonb_build_object('rodada', r.id, 'custoColetaUsd', r.custo_coleta_usd, 'custoIaUsd', r.custo_ia_usd + greatest(coalesce(p_custo_ia, 0), 0)));
  if v_pronta then
    select count(*) filter (where a.estado = 'extraida'), count(distinct a.motor) filter (where a.estado = 'extraida')
      into v_respostas, v_ias
      from public.geo_respostas a where a.rodada_id = r.id;
    perform interno.notificar_empresa(r.empresa_id, 'geo', 'Coleta do Monitor de GEO/AEO pronta',
      format('%s %s de %s %s.', v_respostas, case when v_respostas = 1 then 'resposta' else 'respostas' end,
             v_ias, case when v_ias = 1 then 'IA' else 'IAs' end),
      '/geo', 'geo:' || r.id);
  end if;
end;
$$;

-- O tipo "geo" nas preferências (Configurações › Notificações), por último na lista.
alter table public.preferencias_de_notificacao drop constraint preferencias_de_notificacao_tipo_check;
alter table public.preferencias_de_notificacao add constraint preferencias_de_notificacao_tipo_check
  check (tipo in ('achado', 'conexao', 'creditos', 'convite', 'relatorio', 'resumo', 'geo'));

create or replace function public.preferencias_de_notificacao()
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
    from unnest(array['achado', 'conexao', 'creditos', 'convite', 'relatorio', 'resumo', 'geo']) with ordinality as t(tipo, ordem)
    left join public.preferencias_de_notificacao p on p.pessoa_id = v_pessoa and p.tipo = t.tipo
  );
end;
$$;

create or replace function public.salvar_preferencia(p_tipo text, p_no_app boolean default null, p_por_email boolean default null)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_pessoa uuid := (select auth.uid());
begin
  if v_pessoa is null then
    raise exception 'sem_sessao' using errcode = '42501';
  end if;
  if p_tipo is null or p_tipo not in ('achado', 'conexao', 'creditos', 'convite', 'relatorio', 'resumo', 'geo') then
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

-- ─── Quem chama ──────────────────────────────────────────────────────────────────────────────────────────────

revoke all on function public.geo_fonte_parada(text), public.geo_fonte_parou(text, text), public.geo_fonte_voltou(text)
  from public, anon, authenticated;
grant execute on function public.geo_fonte_parada(text), public.geo_fonte_parou(text, text), public.geo_fonte_voltou(text)
  to service_role;
