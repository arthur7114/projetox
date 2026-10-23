-- O relatório em blocos (PD-211 · F4, primeira fatia): o documento é uma lista de blocos na ordem que a pessoa escolhe:
-- título, texto fixo, texto que a IA escreve a cada envio (com a instrução à vista), as seções de sempre (resumo, metas,
-- o que mudou, campanhas…) e peças de dado da biblioteca dos dashboards. Fica à parte de `public.relatorios` para não
-- mexer no que roda na agenda: relatório sem blocos continua pelas seções (`relatorios.secoes`), como antes.
--
--   relatorio_blocos                    os blocos de um relatório (1 a 20), validados na API (`server/relatorios/blocos.ts`)
--   blocos_do_relatorio(relatorio)      os blocos, ou nulo (quem é da empresa; e o job da agenda)
--   blocos_dos_relatorios(empresa)      por relatório: quantos blocos e, no modelo Resumo da IA (um texto da IA só), a
--                                       instrução ({id: {blocos, resumo}}, para a lista)
--   salvar_blocos_do_relatorio(…)       grava ou tira (nulo); quem pode mudar o relatório (o criador ou o Administrador)
--   ia_midia_do_dashboard_com_acoes(…)  a leitura das peças em nome de quem criou o relatório, para a agenda (como as
--                                       outras `ia_*` de *_relatorios.sql)

create table public.relatorio_blocos (
  relatorio_id uuid primary key references public.relatorios (id) on delete cascade,
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  blocos jsonb not null check (jsonb_typeof(blocos) = 'array' and jsonb_array_length(blocos) between 1 and 20 and octet_length(blocos::text) <= 60000),
  atualizado_por uuid references public.pessoas (id) on delete set null,
  atualizado_em timestamptz not null default now()
);

alter table public.relatorio_blocos enable row level security;
revoke all on public.relatorio_blocos from public, anon, authenticated;
grant select on public.relatorio_blocos to authenticated;
create policy relatorio_blocos_leitura on public.relatorio_blocos for select to authenticated using (interno.e_membro(empresa_id));

create function public.blocos_do_relatorio(p_relatorio uuid)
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
  -- O job da agenda (sem sessão) lê com a chave secreta; a pessoa, só da empresa dela.
  if (select auth.uid()) is not null and not interno.e_membro(v_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return (select b.blocos from public.relatorio_blocos b where b.relatorio_id = p_relatorio);
end;
$$;

create function public.blocos_dos_relatorios(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  -- Por relatório: quantos blocos e, quando o documento é um texto da IA só (o modelo Resumo da IA), a instrução dele.
  return coalesce((
    select jsonb_object_agg(b.relatorio_id, jsonb_build_object(
             'blocos', jsonb_array_length(b.blocos),
             'resumo', case when jsonb_array_length(b.blocos) = 1 and b.blocos -> 0 ->> 'tipo' = 'texto' and b.blocos -> 0 ->> 'modo' = 'ia'
                            then b.blocos -> 0 ->> 'instrucao' end))
    from public.relatorio_blocos b where b.empresa_id = p_empresa), '{}'::jsonb);
end;
$$;

create function public.salvar_blocos_do_relatorio(p_relatorio uuid, p_blocos jsonb)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r public.relatorios;
begin
  select * into r from public.relatorios where id = p_relatorio;
  if r.id is null then
    raise exception 'nao_encontrado';
  end if;
  if not interno.e_membro(r.empresa_id) or not interno.pode_mudar_relatorio(r) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if r.tipo <> 'relatorio' then
    raise exception 'dados_invalidos';
  end if;
  if p_blocos is null or jsonb_typeof(p_blocos) = 'null' then
    delete from public.relatorio_blocos where relatorio_id = p_relatorio;
  else
    insert into public.relatorio_blocos (relatorio_id, empresa_id, blocos, atualizado_por)
      values (p_relatorio, r.empresa_id, p_blocos, (select auth.uid()))
      on conflict (relatorio_id) do update set blocos = excluded.blocos, atualizado_por = excluded.atualizado_por, atualizado_em = now();
  end if;
  update public.relatorios set atualizado_em = now() where id = p_relatorio;
  perform interno.registrar((select espaco_id from public.empresas where id = r.empresa_id), r.empresa_id, 'relatorio.blocos',
    jsonb_build_object('relatorio', p_relatorio, 'blocos', coalesce(jsonb_array_length(p_blocos), 0)));
  return public.blocos_do_relatorio(p_relatorio);
exception
  when check_violation then raise exception 'dados_invalidos';
end;
$$;

/** As peças do relatório na agenda: a leitura dos dashboards em nome de quem criou o relatório. */
create function public.ia_midia_do_dashboard_com_acoes(p_pessoa uuid, p_empresa uuid, p_nivel text, p_de date, p_ate date,
                                                       p_nome text default null, p_ativas boolean default false, p_tipo text default null)
returns table (
  id text, nome text, status text, tipo text, investimento numeric, impressoes bigint, cliques bigint, cliques_no_link bigint,
  resultado numeric, valor numeric, acoes jsonb
)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_antes text := coalesce(current_setting('request.jwt.claims', true), '');
begin
  perform set_config('request.jwt.claims', jsonb_build_object('sub', p_pessoa, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', coalesce(p_pessoa::text, ''), true);
  return query select * from public.midia_do_dashboard_com_acoes(p_empresa, p_nivel, p_de, p_ate, p_nome, p_ativas, p_tipo);
  perform set_config('request.jwt.claims', v_antes, true);
  perform set_config('request.jwt.claim.sub', '', true);
end;
$$;

revoke all on function public.blocos_do_relatorio(uuid), public.blocos_dos_relatorios(uuid), public.salvar_blocos_do_relatorio(uuid, jsonb),
  public.ia_midia_do_dashboard_com_acoes(uuid, uuid, text, date, date, text, boolean, text) from public, anon;
grant execute on function public.blocos_do_relatorio(uuid), public.blocos_dos_relatorios(uuid), public.salvar_blocos_do_relatorio(uuid, jsonb) to authenticated;
grant execute on function public.blocos_do_relatorio(uuid), public.ia_midia_do_dashboard_com_acoes(uuid, uuid, text, date, date, text, boolean, text) to service_role;
revoke execute on function public.ia_midia_do_dashboard_com_acoes(uuid, uuid, text, date, date, text, boolean, text) from authenticated;
