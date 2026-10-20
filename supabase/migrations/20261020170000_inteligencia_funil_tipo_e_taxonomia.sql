-- Inteligência, requisitos do William de 20/10 (PD-151 · requisitos-william-midia.md, páginas 4 a 8): só acréscimos.
--
--   campanhas_taxonomia                 o nome normalizado (a taxonomia que a IA sugere e a pessoa aceita) e a tag com o
--                                       tipo de cada campanha; sem tag, o tipo sai do objetivo da Meta Ads
--   interno.tipo_do_objetivo(objetivo)  OUTCOME_LEADS → leads, OUTCOME_SALES → vendas, mensagens, tráfego…
--   taxonomia_das_campanhas(empresa)    as campanhas da conta atual com o objetivo, o tipo e o nome normalizado
--   salvar_taxonomia(empresa, itens)    grava o nome e o tipo aceitos (nome nulo volta ao da Meta; tipo nulo, ao do objetivo)
--   midia_do_dashboard_com_acoes(…)            a leitura dos dashboards com o filtro por tipo de campanha, a soma de cada ação
--                                       da Meta (page view, carrinho, pagamento, compra, lead, conversa: o funil por
--                                       etapa) e o nome normalizado; a `midia_do_dashboard` segue igual
--   dashboard_publico_midia_com_acoes(…)       a mesma para quem tem o link (anon): só a empresa do link, só na janela, e só
--                                       nas leituras das peças, agora também pelo tipo
--
-- Erros: códigos que a API traduz (sem_permissao · dados_invalidos · nao_encontrado · link_encerrado).

-- ─── Tipo e taxonomia ─────────────────────────────────────────────────────────────────────────────────────────

create table public.campanhas_taxonomia (
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  campanha_id text not null check (length(campanha_id) between 1 and 40),
  nome text check (nome is null or length(btrim(nome)) between 1 and 120),
  tipo text check (tipo is null or tipo in ('leads', 'vendas', 'mensagens', 'trafego', 'engajamento', 'reconhecimento', 'app', 'outro')),
  atualizado_por uuid references public.pessoas (id) on delete set null,
  atualizado_em timestamptz not null default now(),
  primary key (empresa_id, campanha_id)
);

alter table public.campanhas_taxonomia enable row level security;
revoke all on public.campanhas_taxonomia from public, anon, authenticated;
grant select on public.campanhas_taxonomia to authenticated;
create policy campanhas_taxonomia_leitura on public.campanhas_taxonomia for select to authenticated using (interno.e_membro(empresa_id));

/** O tipo da campanha pelo objetivo da Meta Ads (os novos OUTCOME_* e os antigos). */
create function interno.tipo_do_objetivo(p_objetivo text) returns text
language sql immutable set search_path = ''
as $$
  select case upper(coalesce(p_objetivo, ''))
    when 'OUTCOME_LEADS' then 'leads' when 'LEAD_GENERATION' then 'leads'
    when 'OUTCOME_SALES' then 'vendas' when 'CONVERSIONS' then 'vendas' when 'PRODUCT_CATALOG_SALES' then 'vendas'
    when 'MESSAGES' then 'mensagens'
    when 'OUTCOME_TRAFFIC' then 'trafego' when 'LINK_CLICKS' then 'trafego'
    when 'OUTCOME_ENGAGEMENT' then 'engajamento' when 'POST_ENGAGEMENT' then 'engajamento' when 'PAGE_LIKES' then 'engajamento'
    when 'VIDEO_VIEWS' then 'engajamento' when 'EVENT_RESPONSES' then 'engajamento'
    when 'OUTCOME_AWARENESS' then 'reconhecimento' when 'REACH' then 'reconhecimento' when 'BRAND_AWARENESS' then 'reconhecimento'
    when 'OUTCOME_APP_PROMOTION' then 'app' when 'APP_INSTALLS' then 'app'
    when '' then null
    else 'outro' end
$$;

/** As campanhas da conta atual da empresa, com o objetivo, o tipo (a tag ou o do objetivo) e o nome normalizado. */
create function public.taxonomia_das_campanhas(p_empresa uuid)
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
             'tipoDoObjetivo', interno.tipo_do_objetivo(e.objetivo), 'tipo', coalesce(t.tipo, interno.tipo_do_objetivo(e.objetivo)),
             'nome', t.nome, 'tag', t.tipo is not null)
           order by (e.status = 'ACTIVE') desc, e.nome)
    from public.midia_entidades e
    left join public.campanhas_taxonomia t on t.empresa_id = p_empresa and t.campanha_id = e.id_externo
    where e.conexao_id = v_conexao and e.conta_id = v_conta and e.nivel = 'campanha'), '[]'::jsonb);
end;
$$;

/**
 * Grava a taxonomia aceita: até 200 itens `{id, nome, tipo}`. Nome nulo volta ao da Meta; tipo nulo volta ao do
 * objetivo; os dois nulos tiram a linha. Quem é da empresa grava (como as metas, é uso do produto · Q81 A).
 */
create function public.salvar_taxonomia(p_empresa uuid, p_itens jsonb)
returns integer
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_n integer := 0;
  i jsonb;
  v_nome text;
  v_tipo text;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if jsonb_typeof(p_itens) is distinct from 'array' or jsonb_array_length(p_itens) not between 1 and 200 then
    raise exception 'dados_invalidos';
  end if;
  for i in select * from jsonb_array_elements(p_itens) loop
    v_nome := nullif(btrim(coalesce(i ->> 'nome', '')), '');
    v_tipo := nullif(btrim(coalesce(i ->> 'tipo', '')), '');
    if coalesce(length(i ->> 'id'), 0) not between 1 and 40 or coalesce(length(v_nome), 0) > 120
       or (v_tipo is not null and v_tipo not in ('leads', 'vendas', 'mensagens', 'trafego', 'engajamento', 'reconhecimento', 'app', 'outro')) then
      raise exception 'dados_invalidos';
    end if;
    if v_nome is null and v_tipo is null then
      delete from public.campanhas_taxonomia where empresa_id = p_empresa and campanha_id = i ->> 'id';
    else
      insert into public.campanhas_taxonomia (empresa_id, campanha_id, nome, tipo, atualizado_por)
        values (p_empresa, i ->> 'id', v_nome, v_tipo, (select auth.uid()))
        on conflict (empresa_id, campanha_id) do update
          set nome = excluded.nome, tipo = excluded.tipo, atualizado_por = excluded.atualizado_por, atualizado_em = now();
    end if;
    v_n := v_n + 1;
  end loop;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'campanhas.taxonomia', jsonb_build_object('itens', v_n));
  return v_n;
end;
$$;

-- ─── A leitura dos dashboards com o tipo e as ações ───────────────────────────────────────────────────────────

/**
 * A mídia de uma leitura, como `interno.midia_do_dashboard`, com três acréscimos: o filtro pelo tipo da campanha
 * (`p_tipo`), a soma de cada ação da Meta Ads no grupo (`acoes`, para o funil por etapa) e o nome normalizado da campanha
 * (a taxonomia aceita). O tipo de cada linha é o da campanha dela. Sem conferir a sessão: só para as funções abaixo.
 */
create function interno.midia_do_dashboard_com_acoes(p_empresa uuid, p_de date, p_ate date, p_nivel text, p_nome text, p_ativas boolean, p_tipo text)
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
      select e.id_externo as campanha, coalesce(t.tipo, interno.tipo_do_objetivo(e.objetivo)) as tipo, t.nome as normalizado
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

/** A leitura nova para a pessoa logada (a tela do dashboard e a prévia): quem é da empresa lê qualquer uma. */
create function public.midia_do_dashboard_com_acoes(p_empresa uuid, p_nivel text, p_de date, p_ate date, p_nome text default null, p_ativas boolean default false, p_tipo text default null)
returns table (
  id text, nome text, status text, tipo text, investimento numeric, impressoes bigint, cliques bigint, cliques_no_link bigint,
  resultado numeric, valor numeric, acoes jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_nivel is null or p_nivel not in ('dia', 'campanha', 'conjunto', 'anuncio') or p_de is null or p_ate is null or p_de > p_ate
     or p_ate - p_de > 800 or coalesce(length(p_nome), 0) > 60 or coalesce(length(p_tipo), 0) > 20 then
    raise exception 'dados_invalidos';
  end if;
  return query select * from interno.midia_do_dashboard_com_acoes(p_empresa, p_de, p_ate, p_nivel, p_nome, p_ativas, p_tipo);
end;
$$;

/**
 * A leitura nova para quem tem o link (anon), com as regras da `dashboard_publico_midia`: só a empresa do link, só na
 * janela do período e da comparação, e só numa leitura das peças (o mesmo nível, filtro, ativas e tipo).
 */
create function public.dashboard_publico_midia_com_acoes(p_token_hash bytea, p_nivel text, p_de date, p_ate date, p_nome text default null, p_ativas boolean default false, p_tipo text default null)
returns table (
  id text, nome text, status text, tipo text, investimento numeric, impressoes bigint, cliques bigint, cliques_no_link bigint,
  resultado numeric, valor numeric, acoes jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v public.links_de_dashboard;
  j record;
  v_leituras jsonb;
begin
  v := interno.link_valido(p_token_hash);
  select * into j from interno.janela_do_link(v.periodo);
  if p_nivel is null or p_nivel not in ('dia', 'campanha', 'conjunto', 'anuncio') or p_de is null or p_ate is null
     or p_de > p_ate or p_de < j.anterior_de or p_ate > j.ate then
    raise exception 'dados_invalidos';
  end if;
  v_leituras := coalesce((select d.leituras from public.dashboards d where d.id = v.dashboard_id), v.leituras);
  if not exists (
    select 1 from jsonb_array_elements(coalesce(v_leituras, '[]'::jsonb)) l
    where l ->> 'nivel' = p_nivel and nullif(btrim(l ->> 'nome'), '') is not distinct from nullif(btrim(p_nome), '')
      and (l ->> 'ativas')::boolean = coalesce(p_ativas, false)
      and nullif(btrim(coalesce(l ->> 'tipo', '')), '') is not distinct from nullif(btrim(coalesce(p_tipo, '')), '')
  ) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return query select * from interno.midia_do_dashboard_com_acoes(v.empresa_id, p_de, p_ate, p_nivel, p_nome, p_ativas, p_tipo);
end;
$$;

-- ─── Quem chama o quê ─────────────────────────────────────────────────────────────────────────────────────────

revoke all on function interno.tipo_do_objetivo(text), interno.midia_do_dashboard_com_acoes(uuid, date, date, text, text, boolean, text)
from public, anon, authenticated;
revoke all on function
  public.taxonomia_das_campanhas(uuid), public.salvar_taxonomia(uuid, jsonb),
  public.midia_do_dashboard_com_acoes(uuid, text, date, date, text, boolean, text),
  public.dashboard_publico_midia_com_acoes(bytea, text, date, date, text, boolean, text)
from public, anon, authenticated;

grant execute on function
  public.taxonomia_das_campanhas(uuid), public.salvar_taxonomia(uuid, jsonb), public.midia_do_dashboard_com_acoes(uuid, text, date, date, text, boolean, text)
to authenticated;
grant execute on function public.dashboard_publico_midia_com_acoes(bytea, text, date, date, text, boolean, text) to anon, authenticated;
