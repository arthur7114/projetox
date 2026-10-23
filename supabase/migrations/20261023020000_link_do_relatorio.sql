-- O link público do relatório (PD-211 · F4, terceira fatia): quem recebe abre sem login e vê a última versão gerada do
-- relatório (o retrato mais recente da agenda ou do "Gerar agora"). O link não recalcula nada: quem abre não roda IA
-- nem lê a Meta Ads; a cada envio, ele já mostra o novo. Como o do dashboard (PD-091 · PD-096), o banco guarda só o
-- sha256 do token, e parar de compartilhar vale na hora.
--
--   links_de_relatorio                  os links (o hash, o relatório, quem criou, quando, revogado)
--   criar_link_do_relatorio(r, hash)    quem é da empresa compartilha (como o dashboard · Q81 A)
--   parar_links_do_relatorio(r)         revoga todos os links do relatório; devolve quantos
--   links_do_relatorio(r)               os links ativos (quando e por quem)
--   relatorio_publico(hash)             para quem tem o link (anon): o nome, a empresa e a última versão gerada

create table public.links_de_relatorio (
  id uuid primary key default gen_random_uuid(),
  token_hash bytea not null unique check (octet_length(token_hash) = 32),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  relatorio_id uuid not null references public.relatorios (id) on delete cascade,
  criado_por uuid references public.pessoas (id) on delete set null,
  criado_em timestamptz not null default now(),
  revogado_em timestamptz,
  aberturas integer not null default 0
);
create index links_de_relatorio_do_relatorio on public.links_de_relatorio (relatorio_id) where revogado_em is null;

alter table public.links_de_relatorio enable row level security;
revoke all on public.links_de_relatorio from public, anon, authenticated;

create function public.criar_link_do_relatorio(p_relatorio uuid, p_token_hash bytea)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r public.relatorios;
  v_id uuid;
begin
  select * into r from public.relatorios where id = p_relatorio;
  if r.id is null then
    raise exception 'nao_encontrado';
  end if;
  if not interno.e_membro(r.empresa_id) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if r.tipo <> 'relatorio' or coalesce(octet_length(p_token_hash), 0) <> 32 then
    raise exception 'dados_invalidos';
  end if;
  if (select count(*) from public.links_de_relatorio l where l.empresa_id = r.empresa_id and l.revogado_em is null) >= 200 then
    raise exception 'limite_links';
  end if;
  insert into public.links_de_relatorio (token_hash, empresa_id, relatorio_id, criado_por)
    values (p_token_hash, r.empresa_id, p_relatorio, (select auth.uid()))
    returning id into v_id;
  perform interno.registrar((select espaco_id from public.empresas where id = r.empresa_id), r.empresa_id, 'relatorio.link_criado',
    jsonb_build_object('relatorio', p_relatorio, 'link', v_id));
  return v_id;
end;
$$;

create function public.parar_links_do_relatorio(p_relatorio uuid)
returns integer
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_empresa uuid;
  v_n integer;
begin
  select empresa_id into v_empresa from public.relatorios where id = p_relatorio;
  if v_empresa is null then
    raise exception 'nao_encontrado';
  end if;
  if not interno.e_membro(v_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  update public.links_de_relatorio set revogado_em = now() where relatorio_id = p_relatorio and revogado_em is null;
  get diagnostics v_n = row_count;
  perform interno.registrar((select espaco_id from public.empresas where id = v_empresa), v_empresa, 'relatorio.link_parado',
    jsonb_build_object('relatorio', p_relatorio, 'links', v_n));
  return v_n;
end;
$$;

create function public.links_do_relatorio(p_relatorio uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_empresa uuid;
begin
  select empresa_id into v_empresa from public.relatorios where id = p_relatorio;
  if v_empresa is null then
    raise exception 'nao_encontrado';
  end if;
  if not interno.e_membro(v_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', l.id, 'criadoEm', l.criado_em, 'criadoPor', p.nome, 'aberturas', l.aberturas) order by l.criado_em desc)
    from public.links_de_relatorio l left join public.pessoas p on p.id = l.criado_por
    where l.relatorio_id = p_relatorio and l.revogado_em is null), '[]'::jsonb);
end;
$$;

/** Para quem tem o link: o relatório e a última versão gerada com sucesso (nula se ainda não houve). */
create function public.relatorio_publico(p_token_hash bytea)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  l public.links_de_relatorio;
  r public.relatorios;
  x public.relatorio_execucoes;
begin
  select * into l from public.links_de_relatorio where token_hash = p_token_hash;
  if l.id is null then
    raise exception 'nao_encontrado';
  end if;
  select * into r from public.relatorios where id = l.relatorio_id;
  if l.revogado_em is not null or r.id is null or exists (select 1 from public.empresas e where e.id = l.empresa_id and e.arquivada_em is not null) then
    raise exception 'link_encerrado';
  end if;
  update public.links_de_relatorio set aberturas = aberturas + 1 where id = l.id;
  select * into x from public.relatorio_execucoes
    where relatorio_id = r.id and estado = 'ok' and not teste and corpo is not null
    order by concluida_em desc nulls last limit 1;
  return jsonb_build_object(
    'nome', r.nome,
    'empresa', (select nome from public.empresas where id = r.empresa_id),
    'compartilhadoPor', (select nome from public.pessoas where id = l.criado_por),
    'execucao', case when x.id is null then null else jsonb_build_object(
      'id', x.id, 'concluidaEm', x.concluida_em, 'periodo', jsonb_build_object('de', x.periodo_de, 'ate', x.periodo_ate),
      'dadoAte', x.dado_ate, 'corpo', x.corpo) end);
end;
$$;

revoke all on function public.criar_link_do_relatorio(uuid, bytea), public.parar_links_do_relatorio(uuid), public.links_do_relatorio(uuid),
  public.relatorio_publico(bytea) from public, anon;
grant execute on function public.criar_link_do_relatorio(uuid, bytea), public.parar_links_do_relatorio(uuid), public.links_do_relatorio(uuid) to authenticated;
grant execute on function public.relatorio_publico(bytea) to anon, authenticated;
