-- Editar dashboard (PD-210): salvar um personalizado guarda a versão anterior, e as 10 últimas voltam com "Restaurar
-- versão". Antes, salvar a mudança sobrescrevia sem histórico.
--
--   dashboards_versoes                    a versão anterior de cada salvar (título, descrição, peças e leituras)
--   salvar_dashboard (substitui)          guarda a versão de agora antes de gravar a nova; ficam as 10 últimas
--   versoes_do_dashboard(empresa, dash)   as versões guardadas, da mais nova à mais velha (sem as peças)
--   restaurar_versao_do_dashboard(empresa, versao)   volta o dashboard àquela versão; a de agora vira versão

create table public.dashboards_versoes (
  id uuid primary key default gen_random_uuid(),
  dashboard_id uuid not null references public.dashboards (id) on delete cascade,
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  titulo text not null,
  descricao text,
  spec jsonb not null,
  leituras jsonb not null,
  -- Quando aquela versão tinha sido gravada (o `atualizado_em` dela) e quando foi substituída, por quem.
  salva_em timestamptz not null,
  substituida_em timestamptz not null default clock_timestamp(),
  substituida_por uuid references public.pessoas (id) on delete set null
);
create index dashboards_versoes_do_dashboard on public.dashboards_versoes (dashboard_id, substituida_em desc);
alter table public.dashboards_versoes enable row level security;
revoke all on public.dashboards_versoes from public, anon, authenticated;

/** Guarda a versão de agora do dashboard e deixa só as 10 mais novas. */
create function interno.guardar_versao_do_dashboard(p_dashboard uuid) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  insert into public.dashboards_versoes (dashboard_id, empresa_id, titulo, descricao, spec, leituras, salva_em, substituida_por)
    select d.id, d.empresa_id, d.titulo, d.descricao, d.spec, d.leituras, d.atualizado_em, (select auth.uid())
    from public.dashboards d where d.id = p_dashboard;
  delete from public.dashboards_versoes v
    where v.dashboard_id = p_dashboard
      and v.id not in (select x.id from public.dashboards_versoes x where x.dashboard_id = p_dashboard order by x.substituida_em desc, x.id limit 10);
end;
$$;
revoke all on function interno.guardar_versao_do_dashboard(uuid) from public, anon, authenticated;

-- O mesmo salvar de 20261016140000_dashboards.sql, guardando a versão de agora antes de substituir.
create or replace function public.salvar_dashboard(
  p_empresa uuid, p_titulo text, p_descricao text, p_pedido text, p_spec jsonb, p_leituras jsonb, p_dashboard uuid default null
)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_id uuid;
  v_espaco uuid;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if coalesce(length(btrim(p_titulo)), 0) not between 1 and 80 or coalesce(length(p_descricao), 0) > 300
     or coalesce(length(p_pedido), 0) > 2000 or not interno.spec_valido(p_spec) or not interno.leituras_validas(p_leituras) then
    raise exception 'dados_invalidos';
  end if;
  select espaco_id into v_espaco from public.empresas where id = p_empresa;
  if p_dashboard is null then
    if (select count(*) from public.dashboards where empresa_id = p_empresa) >= 100 then
      raise exception 'limite_dashboards';
    end if;
    insert into public.dashboards (empresa_id, titulo, descricao, pedido, spec, leituras, criado_por)
      values (p_empresa, btrim(p_titulo), nullif(btrim(p_descricao), ''), nullif(btrim(p_pedido), ''), p_spec, p_leituras, (select auth.uid()))
      returning id into v_id;
    perform interno.registrar(v_espaco, p_empresa, 'dashboard.criado', jsonb_build_object('dashboard', v_id, 'titulo', btrim(p_titulo)));
  else
    if not exists (select 1 from public.dashboards where id = p_dashboard and empresa_id = p_empresa) then
      raise exception 'nao_encontrado';
    end if;
    perform interno.guardar_versao_do_dashboard(p_dashboard);
    update public.dashboards
      set titulo = btrim(p_titulo), descricao = nullif(btrim(p_descricao), ''), spec = p_spec, leituras = p_leituras, atualizado_em = now()
      where id = p_dashboard and empresa_id = p_empresa
      returning id into v_id;
    perform interno.registrar(v_espaco, p_empresa, 'dashboard.alterado', jsonb_build_object('dashboard', v_id, 'titulo', btrim(p_titulo)));
  end if;
  return v_id;
end;
$$;

create function public.versoes_do_dashboard(p_empresa uuid, p_dashboard uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if not exists (select 1 from public.dashboards where id = p_dashboard and empresa_id = p_empresa) then
    raise exception 'nao_encontrado';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', v.id, 'titulo', v.titulo, 'pecas', jsonb_array_length(v.spec -> 'pecas'),
                                        'salvaEm', v.salva_em, 'substituidaEm', v.substituida_em, 'por', p.nome)
                     order by v.substituida_em desc, v.id)
    from public.dashboards_versoes v left join public.pessoas p on p.id = v.substituida_por
    where v.dashboard_id = p_dashboard), '[]'::jsonb);
end;
$$;

create function public.restaurar_versao_do_dashboard(p_empresa uuid, p_versao uuid)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v public.dashboards_versoes;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  select * into v from public.dashboards_versoes x where x.id = p_versao and x.empresa_id = p_empresa;
  if v.id is null then
    raise exception 'nao_encontrado';
  end if;
  -- A restaurada sai da lista antes de a de agora entrar: continuam até 10.
  delete from public.dashboards_versoes where id = v.id;
  perform interno.guardar_versao_do_dashboard(v.dashboard_id);
  update public.dashboards
    set titulo = v.titulo, descricao = v.descricao, spec = v.spec, leituras = v.leituras, atualizado_em = now()
    where id = v.dashboard_id;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'dashboard.restaurado',
    jsonb_build_object('dashboard', v.dashboard_id, 'titulo', v.titulo));
  return v.dashboard_id;
end;
$$;

revoke all on function public.versoes_do_dashboard(uuid, uuid), public.restaurar_versao_do_dashboard(uuid, uuid) from public, anon, authenticated;
grant execute on function public.versoes_do_dashboard(uuid, uuid), public.restaurar_versao_do_dashboard(uuid, uuid) to authenticated;
