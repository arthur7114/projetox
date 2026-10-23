-- Métrica personalizada e meta por recorte (PD-213 · Dados da empresa › Métricas · Metas).
--
--   metricas_da_empresa        a métrica por fórmula: A (÷ ou −) B sobre as somas da Meta Ads, com o filtro por tipo de
--                              campanha e por "nome contém"; arquivada, some das escolhas e segue nas metas que a usam
--   metas_por_recorte          a meta de uma métrica padrão num tipo de campanha, ou de uma métrica personalizada; à
--                              parte de `public.metas` de propósito (a conta toda segue com as regras G1 a G3); a
--                              detecção lê estas com a G4 e a G5 (`20261023000400_metas_por_recorte_nos_achados.sql`)
--
-- Quem: as métricas, o Administrador da empresa (como o resultado · PD-212); as metas, quem é da empresa (como as de
-- sempre · Q81 A). A API confere o mês (o corrente ou o próximo · PD-205) e calcula o valor no servidor.

create table public.metricas_da_empresa (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  nome text not null check (length(btrim(nome)) between 1 and 60),
  a text not null check (a in ('investimento', 'resultados', 'impressoes', 'cliques', 'cliques_no_link', 'receita')),
  operacao text check (operacao is null or operacao in ('dividir', 'subtrair')),
  b text check (b is null or b in ('investimento', 'resultados', 'impressoes', 'cliques', 'cliques_no_link', 'receita')),
  unidade text not null check (unidade in ('int', 'brl', 'pct', 'x')),
  maior_melhor boolean not null default true,
  filtro_tipo text check (filtro_tipo is null or filtro_tipo in ('leads', 'vendas', 'mensagens', 'trafego', 'engajamento', 'reconhecimento', 'app', 'outro')),
  filtro_nome text check (filtro_nome is null or length(btrim(filtro_nome)) between 1 and 60),
  criada_por uuid references public.pessoas (id) on delete set null,
  criada_em timestamptz not null default clock_timestamp(),
  atualizada_em timestamptz not null default now(),
  arquivada_em timestamptz,
  check ((operacao is null) = (b is null))
);
create unique index metricas_da_empresa_nome on public.metricas_da_empresa (empresa_id, lower(btrim(nome))) where arquivada_em is null;

create table public.metas_por_recorte (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  mes date not null check (extract(day from mes) = 1),
  metrica text check (metrica is null or metrica in ('spend', 'leads', 'cpl', 'roas', 'ctr', 'cpm')),
  metrica_personalizada uuid references public.metricas_da_empresa (id) on delete restrict,
  recorte_tipo text check (recorte_tipo is null or recorte_tipo in ('leads', 'vendas', 'mensagens', 'trafego', 'engajamento', 'reconhecimento', 'app', 'outro')),
  alvo numeric not null check (alvo > 0),
  criada_por uuid references public.pessoas (id) on delete set null,
  criada_em timestamptz not null default clock_timestamp(),
  atualizada_em timestamptz not null default now(),
  -- Ou a métrica padrão, ou a personalizada; a da conta toda sem recorte mora em `public.metas`.
  check ((metrica is null) <> (metrica_personalizada is null)),
  check (metrica_personalizada is not null or recorte_tipo is not null)
);
create unique index metas_por_recorte_uma on public.metas_por_recorte
  (empresa_id, mes, coalesce(metrica, ''), coalesce(metrica_personalizada::text, ''), coalesce(recorte_tipo, ''));

alter table public.metricas_da_empresa enable row level security;
alter table public.metas_por_recorte enable row level security;
revoke all on public.metricas_da_empresa, public.metas_por_recorte from public, anon, authenticated;

/** Uma métrica personalizada como a API e a tela leem. */
create function interno.metrica_em_json(m public.metricas_da_empresa) returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object('id', m.id, 'nome', m.nome, 'a', m.a, 'operacao', m.operacao, 'b', m.b, 'unidade', m.unidade,
    'maiorMelhor', m.maior_melhor, 'filtroTipo', m.filtro_tipo, 'filtroNome', m.filtro_nome, 'arquivada', m.arquivada_em is not null,
    'metas', (select count(*) from public.metas_por_recorte x where x.metrica_personalizada = m.id))
$$;
revoke all on function interno.metrica_em_json(public.metricas_da_empresa) from public, anon, authenticated;

create function public.metricas_da_empresa(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return coalesce((select jsonb_agg(interno.metrica_em_json(m) order by m.criada_em)
    from public.metricas_da_empresa m where m.empresa_id = p_empresa and m.arquivada_em is null), '[]'::jsonb);
end;
$$;

/** Cria (`p_metrica` nulo) ou muda uma métrica personalizada. Devolve a métrica gravada. */
create function public.salvar_metrica_da_empresa(p_empresa uuid, p_metrica uuid, p_dados jsonb)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v public.metricas_da_empresa;
begin
  if not interno.e_admin(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_dados is null or jsonb_typeof(p_dados) <> 'object' then
    raise exception 'dados_invalidos';
  end if;
  if p_metrica is null then
    if (select count(*) from public.metricas_da_empresa where empresa_id = p_empresa and arquivada_em is null) >= 30 then
      raise exception 'limite_metricas';
    end if;
    insert into public.metricas_da_empresa (empresa_id, nome, a, operacao, b, unidade, maior_melhor, filtro_tipo, filtro_nome, criada_por)
      values (p_empresa, btrim(p_dados ->> 'nome'), p_dados ->> 'a', p_dados ->> 'operacao', p_dados ->> 'b', p_dados ->> 'unidade',
              coalesce((p_dados ->> 'maiorMelhor')::boolean, true), p_dados ->> 'filtroTipo', nullif(btrim(p_dados ->> 'filtroNome'), ''), (select auth.uid()))
      returning * into v;
  else
    update public.metricas_da_empresa m set nome = btrim(p_dados ->> 'nome'), a = p_dados ->> 'a', operacao = p_dados ->> 'operacao', b = p_dados ->> 'b',
        unidade = p_dados ->> 'unidade', maior_melhor = coalesce((p_dados ->> 'maiorMelhor')::boolean, true), filtro_tipo = p_dados ->> 'filtroTipo',
        filtro_nome = nullif(btrim(p_dados ->> 'filtroNome'), ''), atualizada_em = now()
      where m.id = p_metrica and m.empresa_id = p_empresa and m.arquivada_em is null
      returning * into v;
    if v.id is null then
      raise exception 'nao_encontrado';
    end if;
  end if;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'metrica.salva',
    jsonb_build_object('metrica', v.id, 'nome', v.nome));
  return interno.metrica_em_json(v);
exception
  when check_violation or not_null_violation or invalid_text_representation then raise exception 'dados_invalidos';
  when unique_violation then raise exception 'ja_registrada';
end;
$$;

/** Arquiva: some das escolhas; as metas que a usam continuam lendo a fórmula. */
create function public.arquivar_metrica_da_empresa(p_empresa uuid, p_metrica uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not interno.e_admin(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  update public.metricas_da_empresa set arquivada_em = now() where id = p_metrica and empresa_id = p_empresa and arquivada_em is null;
  if not found then
    raise exception 'nao_encontrado';
  end if;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'metrica.arquivada', jsonb_build_object('metrica', p_metrica));
end;
$$;

create function public.metas_por_recorte_da_empresa(p_empresa uuid, p_mes date)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', x.id, 'mes', x.mes, 'metrica', x.metrica, 'recorteTipo', x.recorte_tipo, 'alvo', x.alvo,
                                        'atualizadaEm', x.atualizada_em, 'personalizada', case when m.id is null then null else interno.metrica_em_json(m) end)
                     order by x.criada_em)
    from public.metas_por_recorte x left join public.metricas_da_empresa m on m.id = x.metrica_personalizada
    where x.empresa_id = p_empresa and x.mes = p_mes), '[]'::jsonb);
end;
$$;

/** Cria ou troca o alvo de uma meta por recorte (a mesma métrica, recorte e mês é a mesma meta). */
create function public.salvar_meta_por_recorte(p_empresa uuid, p_mes date, p_metrica text, p_personalizada uuid, p_recorte text, p_alvo numeric)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_personalizada is not null and not exists (select 1 from public.metricas_da_empresa where id = p_personalizada and empresa_id = p_empresa and arquivada_em is null) then
    raise exception 'nao_encontrado';
  end if;
  select id into v_id from public.metas_por_recorte
    where empresa_id = p_empresa and mes = p_mes and coalesce(metrica, '') = coalesce(p_metrica, '')
      and coalesce(metrica_personalizada::text, '') = coalesce(p_personalizada::text, '') and coalesce(recorte_tipo, '') = coalesce(p_recorte, '')
    for update;
  if v_id is null then
    insert into public.metas_por_recorte (empresa_id, mes, metrica, metrica_personalizada, recorte_tipo, alvo, criada_por)
      values (p_empresa, p_mes, p_metrica, p_personalizada, p_recorte, p_alvo, (select auth.uid()))
      returning id into v_id;
  else
    update public.metas_por_recorte set alvo = p_alvo, atualizada_em = now() where id = v_id;
  end if;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'meta.salva',
    jsonb_build_object('meta', v_id, 'metrica', coalesce(p_metrica, p_personalizada::text), 'recorte', p_recorte, 'mes', p_mes, 'alvo', p_alvo));
  perform interno.detectar(p_empresa);
  return v_id;
exception
  when check_violation or not_null_violation then raise exception 'dados_invalidos';
end;
$$;

create function public.excluir_meta_por_recorte(p_empresa uuid, p_meta uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  delete from public.metas_por_recorte where id = p_meta and empresa_id = p_empresa;
  if not found then
    raise exception 'nao_encontrado';
  end if;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'meta.excluida', jsonb_build_object('meta', p_meta));
  perform interno.detectar(p_empresa);
end;
$$;

revoke all on function
  public.metricas_da_empresa(uuid), public.salvar_metrica_da_empresa(uuid, uuid, jsonb), public.arquivar_metrica_da_empresa(uuid, uuid),
  public.metas_por_recorte_da_empresa(uuid, date), public.salvar_meta_por_recorte(uuid, date, text, uuid, text, numeric),
  public.excluir_meta_por_recorte(uuid, uuid)
from public, anon, authenticated;
grant execute on function
  public.metricas_da_empresa(uuid), public.salvar_metrica_da_empresa(uuid, uuid, jsonb), public.arquivar_metrica_da_empresa(uuid, uuid),
  public.metas_por_recorte_da_empresa(uuid, date), public.salvar_meta_por_recorte(uuid, date, text, uuid, text, numeric),
  public.excluir_meta_por_recorte(uuid, uuid)
to authenticated;
