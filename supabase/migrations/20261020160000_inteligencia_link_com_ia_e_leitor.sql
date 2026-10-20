-- Inteligência (frente de 20/10 · PD-146 · PD-147): só acréscimos, nada do que existe muda.
--
--   links_de_dashboard + com_ia         "Compartilhar com acesso à IA" (PD-146): o link pode abrir um chat para quem
--                     + limite_de_perguntas      recebe, com a IA do dono do link (a do espaço), e um limite de perguntas
--                     + perguntas_feitas         por link. O banco conta cada pergunta antes de a API chamar a IA.
--   link_com_ia(…)                       liga (ou desliga, com limite 0) a IA de um link ativo da empresa
--   links_ativos_do_dashboard(…)         os links ativos com o estado da IA (o `links_do_dashboard` segue igual)
--   dashboard_publico_ia(token)          anon: o link tem IA? quantas perguntas restam?
--   dashboard_publico_perguntar(token)   anon: gasta uma pergunta e devolve a empresa (a API lê a IA dela com a chave
--                                        secreta, como no job); sem IA no link, `sem_permissao`; acabou, `limite_do_link`
--
--   relatorios_leitor                    para quem é o relatório e o que ele transmite (PD-147): o público, o objetivo
--                                        e o foco (geral, diretoria, mídia, criativos). A execução dirige a leitura da IA
--                                        e os blocos a quem lê. Um por relatório; some com ele.
--   salvar_leitor_do_relatorio(…)        quem pode mudar o relatório grava (quem criou ou um Administrador)
--   leitor_do_relatorio(relatorio)       quem é da empresa, ou o job (a agenda roda sem sessão)
--   leitores_dos_relatorios(empresa)     os de todos os relatórios da empresa, pelo id (a lista da tela)
--
-- Erros: códigos que a API traduz (sem_permissao · nao_encontrado · dados_invalidos · link_encerrado · limite_do_link).

-- ─── Link com IA ──────────────────────────────────────────────────────────────────────────────────────────────

alter table public.links_de_dashboard add column com_ia boolean not null default false;
alter table public.links_de_dashboard add column limite_de_perguntas integer not null default 0
  check (limite_de_perguntas between 0 and 500);
alter table public.links_de_dashboard add column perguntas_feitas integer not null default 0
  check (perguntas_feitas >= 0);

/**
 * Liga a IA de um link ativo da empresa, com o limite de perguntas (1 a 200); limite 0 desliga. Quem é da empresa
 * compartilha (PD-096), então quem é da empresa liga. Religar com outro limite não zera o que já foi perguntado.
 */
create function public.link_com_ia(p_empresa uuid, p_link uuid, p_limite integer)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_link is null or p_limite is null or p_limite not between 0 and 200 then
    raise exception 'dados_invalidos';
  end if;
  update public.links_de_dashboard l
    set com_ia = p_limite > 0, limite_de_perguntas = p_limite
    where l.id = p_link and l.empresa_id = p_empresa and l.revogado_em is null
    returning l.id into v_id;
  if v_id is null then
    raise exception 'nao_encontrado';
  end if;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'dashboard.link_ia',
                            jsonb_build_object('link', p_link, 'limite', p_limite));
end;
$$;

/** Os links ativos de um dashboard, como `links_do_dashboard`, com a IA: ligada, o limite e quantas já foram feitas. */
create function public.links_ativos_do_dashboard(p_empresa uuid, p_dashboard uuid, p_predefinido text)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', l.id, 'periodo', l.periodo, 'por', p.nome, 'em', l.criado_em, 'comIa', l.com_ia,
                                        'limite', l.limite_de_perguntas, 'feitas', l.perguntas_feitas) order by l.criado_em desc)
    from public.links_de_dashboard l left join public.pessoas p on p.id = l.criado_por
    where l.empresa_id = p_empresa and l.revogado_em is null
      and l.dashboard_id is not distinct from p_dashboard and l.predefinido is not distinct from p_predefinido), '[]'::jsonb);
end;
$$;

/** Para quem tem o link (anon): a IA está ligada nele e quantas perguntas restam. Link que não vale: o erro de sempre. */
create function public.dashboard_publico_ia(p_token_hash bytea)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v public.links_de_dashboard;
begin
  v := interno.link_valido(p_token_hash);
  return jsonb_build_object('comIa', v.com_ia, 'restantes', case when v.com_ia then greatest(v.limite_de_perguntas - v.perguntas_feitas, 0) else 0 end);
end;
$$;

/**
 * Uma pergunta de quem tem o link (anon), contada antes de a IA responder: só no link com a IA ligada e dentro do limite.
 * Devolve a empresa do link (a API lê a IA do espaço dela com a chave secreta) e quantas restam depois desta.
 */
create function public.dashboard_publico_perguntar(p_token_hash bytea)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v public.links_de_dashboard;
  v_feitas integer;
begin
  v := interno.link_valido(p_token_hash);
  if not v.com_ia then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  update public.links_de_dashboard l set perguntas_feitas = l.perguntas_feitas + 1
    where l.token_hash = p_token_hash and l.perguntas_feitas < l.limite_de_perguntas
    returning l.perguntas_feitas into v_feitas;
  if v_feitas is null then
    raise exception 'limite_do_link';
  end if;
  return jsonb_build_object('empresa', v.empresa_id, 'restantes', greatest(v.limite_de_perguntas - v_feitas, 0));
end;
$$;

-- ─── Para quem é o relatório ──────────────────────────────────────────────────────────────────────────────────

create table public.relatorios_leitor (
  relatorio_id uuid primary key references public.relatorios (id) on delete cascade,
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  -- Quem lê ("Diretoria", "Analista de criativos", "Cliente").
  publico text not null check (length(btrim(publico)) between 1 and 80),
  -- O que o relatório quer transmitir, numa ou duas frases.
  objetivo text check (objetivo is null or length(objetivo) <= 400),
  -- Para onde a leitura olha: o geral, o resultado do negócio, a mídia ou os criativos.
  foco text not null default 'geral' check (foco in ('geral', 'diretoria', 'midia', 'criativos')),
  atualizado_por uuid references public.pessoas (id) on delete set null,
  atualizado_em timestamptz not null default now()
);
create index relatorios_leitor_empresa on public.relatorios_leitor (empresa_id);

alter table public.relatorios_leitor enable row level security;
revoke all on public.relatorios_leitor from public, anon, authenticated;
grant select on public.relatorios_leitor to authenticated;
create policy relatorios_leitor_leitura on public.relatorios_leitor for select to authenticated using (interno.e_membro(empresa_id));

/**
 * Grava (ou troca) para quem é o relatório. Quem pode mudar o relatório (quem criou ou um Administrador) grava; público
 * vazio tira o leitor (o relatório volta ao geral).
 */
create function public.salvar_leitor_do_relatorio(p_relatorio uuid, p_publico text, p_objetivo text, p_foco text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r public.relatorios;
  v_publico text := btrim(coalesce(p_publico, ''));
  v_objetivo text := nullif(btrim(coalesce(p_objetivo, '')), '');
  v_foco text := coalesce(nullif(btrim(coalesce(p_foco, '')), ''), 'geral');
begin
  select * into r from public.relatorios where id = p_relatorio;
  if r.id is null then
    raise exception 'nao_encontrado';
  end if;
  if not interno.e_membro(r.empresa_id) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if not interno.pode_mudar_relatorio(r) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if r.tipo <> 'relatorio' or length(v_publico) > 80 or coalesce(length(v_objetivo), 0) > 400
     or v_foco not in ('geral', 'diretoria', 'midia', 'criativos') then
    raise exception 'dados_invalidos';
  end if;
  if v_publico = '' then
    delete from public.relatorios_leitor where relatorio_id = r.id;
  else
    insert into public.relatorios_leitor (relatorio_id, empresa_id, publico, objetivo, foco, atualizado_por)
      values (r.id, r.empresa_id, v_publico, v_objetivo, v_foco, (select auth.uid()))
      on conflict (relatorio_id) do update
        set publico = excluded.publico, objetivo = excluded.objetivo, foco = excluded.foco,
            atualizado_por = excluded.atualizado_por, atualizado_em = now();
  end if;
  perform interno.registrar((select espaco_id from public.empresas where id = r.empresa_id), r.empresa_id, 'relatorio.leitor',
                            jsonb_build_object('relatorio', r.id, 'publico', nullif(v_publico, ''), 'foco', v_foco));
end;
$$;

/** Para quem é um relatório: quem é da empresa lê; o job (a agenda roda sem sessão) também. Sem leitor: null. */
create function public.leitor_do_relatorio(p_relatorio uuid)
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
  if (select auth.jwt() ->> 'role') is distinct from 'service_role' and not interno.e_membro(v_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return (select jsonb_build_object('publico', l.publico, 'objetivo', l.objetivo, 'foco', l.foco, 'atualizadoEm', l.atualizado_em)
          from public.relatorios_leitor l where l.relatorio_id = p_relatorio);
end;
$$;

/** Os leitores dos relatórios da empresa, pelo id do relatório (a lista de Relatórios mostra para quem é cada um). */
create function public.leitores_dos_relatorios(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_object_agg(l.relatorio_id, jsonb_build_object('publico', l.publico, 'objetivo', l.objetivo, 'foco', l.foco))
    from public.relatorios_leitor l where l.empresa_id = p_empresa), '{}'::jsonb);
end;
$$;

-- ─── Quem chama o quê ─────────────────────────────────────────────────────────────────────────────────────────

revoke all on function
  public.link_com_ia(uuid, uuid, integer), public.links_ativos_do_dashboard(uuid, uuid, text),
  public.dashboard_publico_ia(bytea), public.dashboard_publico_perguntar(bytea),
  public.salvar_leitor_do_relatorio(uuid, text, text, text), public.leitor_do_relatorio(uuid), public.leitores_dos_relatorios(uuid)
from public, anon, authenticated;

grant execute on function
  public.link_com_ia(uuid, uuid, integer), public.links_ativos_do_dashboard(uuid, uuid, text),
  public.salvar_leitor_do_relatorio(uuid, text, text, text), public.leitor_do_relatorio(uuid), public.leitores_dos_relatorios(uuid)
to authenticated;

grant execute on function public.dashboard_publico_ia(bytea), public.dashboard_publico_perguntar(bytea) to anon, authenticated;
grant execute on function public.leitor_do_relatorio(uuid) to service_role;
