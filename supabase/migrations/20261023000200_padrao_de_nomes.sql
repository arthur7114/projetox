-- O padrão de nomes (PD-212 · PD-213 · F3, quarta fatia): a agência diz como nomeia as campanhas e a The Growth lê o tipo
-- pelo nome, inclusive nas campanhas novas da sincronização, sem ninguém classificar uma a uma.
--
--   padroes_de_nomes                 um por empresa: o separador ("_", "|", " - "), o pedaço que tem o tipo (1º, 2º…) e
--                                    os termos daquele pedaço com o tipo de cada um ({"vd": "vendas", "cap": "leads"})
--   interno.tipo_pelo_nome(…)        o tipo que o nome da campanha diz pelo padrão; nulo se não há padrão ou o termo não
--                                    está nele (nunca um tipo inventado)
--   padrao_de_nomes(empresa)         o padrão, ou nulo
--   salvar_padrao_de_nomes(…)        grava ou tira (dados nulos); só o Administrador, como o resto de Dados da empresa
--
-- A ordem do tipo de uma campanha passa a ser: a tag da Taxonomia, depois o nome pelo padrão, depois o objetivo da Meta
-- Ads. Ela vale nas duas leituras que dão o tipo: `taxonomia_das_campanhas` (que agora diz também o `tipoDoNome`) e a
-- leitura dos dashboards (`interno.midia_do_dashboard_com_acoes`), que as metas por recorte e as métricas suas usam.

create table public.padroes_de_nomes (
  empresa_id uuid primary key references public.empresas (id) on delete cascade,
  separador text not null check (length(separador) between 1 and 3),
  posicao integer not null check (posicao between 1 and 8),
  termos jsonb not null default '{}'::jsonb check (jsonb_typeof(termos) = 'object'),
  atualizado_por uuid references public.pessoas (id) on delete set null,
  atualizado_em timestamptz not null default now()
);

alter table public.padroes_de_nomes enable row level security;
revoke all on public.padroes_de_nomes from public, anon, authenticated;
grant select on public.padroes_de_nomes to authenticated;
create policy padroes_de_nomes_leitura on public.padroes_de_nomes for select to authenticated using (interno.e_membro(empresa_id));

/** O tipo pelo nome: o pedaço da posição, sem espaço nas pontas e em minúscula, procurado nos termos do padrão. */
create function interno.tipo_pelo_nome(p_empresa uuid, p_nome text) returns text
language sql stable security definer set search_path = ''
as $$
  select p.termos ->> lower(btrim(split_part(coalesce(p_nome, ''), p.separador, p.posicao)))
  from public.padroes_de_nomes p
  where p.empresa_id = p_empresa
$$;
revoke all on function interno.tipo_pelo_nome(uuid, text) from public, anon, authenticated;

create function public.padrao_de_nomes(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return (select jsonb_build_object('separador', p.separador, 'posicao', p.posicao, 'termos', p.termos, 'atualizadoEm', p.atualizado_em)
          from public.padroes_de_nomes p where p.empresa_id = p_empresa);
end;
$$;

/**
 * Grava o padrão `{separador, posicao, termos}` (até 100 termos de 1 a 40 letras, cada um com um tipo da taxonomia), ou
 * tira o padrão com dados nulos. Os termos ficam sem espaço nas pontas e em minúscula: "VD" e "vd" são o mesmo.
 */
create function public.salvar_padrao_de_nomes(p_empresa uuid, p_dados jsonb)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_separador text;
  v_posicao integer;
  v_termos jsonb := '{}'::jsonb;
  t record;
begin
  if not interno.e_admin(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_dados is null or jsonb_typeof(p_dados) = 'null' then
    delete from public.padroes_de_nomes where empresa_id = p_empresa;
    perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'campanhas.padrao_de_nomes', jsonb_build_object('tirado', true));
    return null;
  end if;
  v_separador := p_dados ->> 'separador';
  v_posicao := case when jsonb_typeof(p_dados -> 'posicao') = 'number' and (p_dados ->> 'posicao') ~ '^[0-9]$' then (p_dados ->> 'posicao')::integer end;
  if coalesce(length(v_separador), 0) not between 1 and 3 or v_posicao is null or v_posicao not between 1 and 8
     or jsonb_typeof(p_dados -> 'termos') is distinct from 'object' or (select count(*) from jsonb_object_keys(p_dados -> 'termos')) > 100 then
    raise exception 'dados_invalidos';
  end if;
  for t in select lower(btrim(e.key)) as termo, case when jsonb_typeof(e.value) = 'string' then e.value #>> '{}' end as tipo
           from jsonb_each(p_dados -> 'termos') e loop
    if coalesce(length(t.termo), 0) not between 1 and 40
       or t.tipo is null or t.tipo not in ('leads', 'vendas', 'mensagens', 'trafego', 'engajamento', 'reconhecimento', 'app', 'outro') then
      raise exception 'dados_invalidos';
    end if;
    v_termos := v_termos || jsonb_build_object(t.termo, t.tipo);
  end loop;
  insert into public.padroes_de_nomes (empresa_id, separador, posicao, termos, atualizado_por)
    values (p_empresa, v_separador, v_posicao, v_termos, (select auth.uid()))
    on conflict (empresa_id) do update
      set separador = excluded.separador, posicao = excluded.posicao, termos = excluded.termos,
          atualizado_por = excluded.atualizado_por, atualizado_em = now();
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'campanhas.padrao_de_nomes',
    jsonb_build_object('posicao', v_posicao, 'termos', (select count(*) from jsonb_object_keys(v_termos))));
  return public.padrao_de_nomes(p_empresa);
end;
$$;

revoke all on function public.padrao_de_nomes(uuid), public.salvar_padrao_de_nomes(uuid, jsonb) from public, anon;
grant execute on function public.padrao_de_nomes(uuid), public.salvar_padrao_de_nomes(uuid, jsonb) to authenticated;

-- ─── As duas leituras do tipo passam a ler o nome ───────────────────────────────────────────────────────────────

create or replace function public.taxonomia_das_campanhas(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_conexao uuid;
  v_conta text;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  select c.id, c.conta_id into v_conexao, v_conta from public.conexoes c where c.empresa_id = p_empresa and c.fonte = 'meta_ads';
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', e.id_externo, 'nomeDaMeta', e.nome, 'status', e.status, 'objetivo', e.objetivo,
             'tipoDoObjetivo', interno.tipo_do_objetivo(e.objetivo), 'tipoDoNome', interno.tipo_pelo_nome(p_empresa, e.nome),
             'tipo', coalesce(t.tipo, interno.tipo_pelo_nome(p_empresa, e.nome), interno.tipo_do_objetivo(e.objetivo)),
             'nome', t.nome, 'tag', t.tipo is not null)
           order by (e.status = 'ACTIVE') desc, e.nome)
    from public.midia_entidades e
    left join public.campanhas_taxonomia t on t.empresa_id = p_empresa and t.campanha_id = e.id_externo
    where e.conexao_id = v_conexao and e.conta_id = v_conta and e.nivel = 'campanha'), '[]'::jsonb);
end;
$$;

create or replace function interno.midia_do_dashboard_com_acoes(p_empresa uuid, p_de date, p_ate date, p_nivel text, p_nome text, p_ativas boolean, p_tipo text)
returns table (
  id text, nome text, status text, tipo text, investimento numeric, impressoes bigint, cliques bigint, cliques_no_link bigint,
  resultado numeric, valor numeric, acoes jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_acao text;
  v_conexao uuid;
  v_conta text;
  v_nome text := interno.sem_acento(nullif(btrim(p_nome), ''));
  v_ativas boolean := coalesce(p_ativas, false);
  v_tipo text := nullif(btrim(coalesce(p_tipo, '')), '');
  v_alvo text := case p_nivel when 'dia' then 'campanha' else p_nivel end;
begin
  select interno.acao_do_resultado(e.vocabulario) into v_acao from public.empresas e where e.id = p_empresa;
  select c.id, c.conta_id into v_conexao, v_conta from public.conexoes c where c.empresa_id = p_empresa and c.fonte = 'meta_ads';
  return query
    with tipos as (
      select e.id_externo as campanha, coalesce(t.tipo, interno.tipo_pelo_nome(p_empresa, e.nome), interno.tipo_do_objetivo(e.objetivo)) as tipo, t.nome as normalizado
      from public.midia_entidades e
      left join public.campanhas_taxonomia t on t.empresa_id = p_empresa and t.campanha_id = e.id_externo
      where e.conexao_id = v_conexao and e.nivel = 'campanha'
    ), base as (
      select case p_nivel when 'dia' then d.dia::text when 'campanha' then d.campanha_id when 'conjunto' then d.conjunto_id else d.anuncio_id end as chave,
             case v_alvo when 'campanha' then d.campanha_id when 'conjunto' then d.conjunto_id else d.anuncio_id end as alvo,
             d.campanha_id as campanha, d.investimento as inv, d.impressoes as imp, d.cliques as cli, d.cliques_no_link as lnk,
             coalesce((d.acoes ->> v_acao)::numeric, 0) as res, coalesce((d.valores ->> 'omni_purchase')::numeric, 0) as val, d.acoes
      from public.midia_dias d
      where d.conexao_id = v_conexao and d.conta_id = v_conta and d.dia between p_de and p_ate
        and (v_tipo is null or exists (select 1 from tipos x where x.campanha = d.campanha_id and x.tipo = v_tipo))
    ), aceitos as (
      select a.alvo
      from (select distinct b.alvo from base b) a
      left join public.midia_entidades e on e.conexao_id = v_conexao and e.nivel = v_alvo and e.id_externo = a.alvo
      where (v_nome is null or strpos(interno.sem_acento(coalesce(e.nome, a.alvo)), v_nome) > 0)
        and (not v_ativas or e.status = 'ACTIVE')
    ), filtrada as (
      select b.* from base b where (v_nome is null and not v_ativas) or b.alvo in (select x.alvo from aceitos x)
    ), somas as (
      select f.chave, sum(f.inv) as inv, sum(f.imp)::bigint as imp, sum(f.cli)::bigint as cli, sum(f.lnk)::bigint as lnk,
             sum(f.res) as res, sum(f.val) as val, min(f.campanha) as campanha
      from filtrada f
      group by f.chave
    ), acoes as (
      select y.chave, jsonb_object_agg(y.k, y.v) as acoes
      from (select f.chave, a.key as k, sum(case when a.value ~ '^-?[0-9.]+$' then a.value::numeric else 0 end) as v
            from filtrada f, jsonb_each_text(coalesce(f.acoes, '{}'::jsonb)) a
            group by f.chave, a.key) y
      group by y.chave
    )
    select s.chave,
           coalesce(case when p_nivel = 'campanha' then tx.normalizado end, e.nome, s.chave),
           e.status,
           case when p_nivel = 'dia' then null else tx.tipo end,
           s.inv, s.imp, s.cli, s.lnk, s.res, s.val, coalesce(ac.acoes, '{}'::jsonb)
    from somas s
    left join public.midia_entidades e on p_nivel <> 'dia' and e.conexao_id = v_conexao and e.nivel = p_nivel and e.id_externo = s.chave
    left join tipos tx on p_nivel <> 'dia' and tx.campanha = s.campanha
    left join acoes ac on ac.chave = s.chave
    order by case when p_nivel = 'dia' then s.chave end, s.inv desc, s.chave;
end;
$$;
