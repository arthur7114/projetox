-- Fontes novas (PD-123 a PD-126): GA4 e Search Console (um OAuth do Google), Nuvemshop (app de parceiro), RD Station
-- CRM (token da conta) e HubSpot (OAuth). Só aditiva: a conexão, o token cifrado, a fila, a rodada e a falha são os da
-- Meta Ads (20260930120000_fontes.sql e seguintes); o que muda é o que cada fonte grava.
--
--   conexoes.fonte   passa a aceitar as cinco fontes novas (a lista só cresce)
--   fonte_dias       métricas por dia de cada fonte, num recorte (total · canal · campanha · consulta · página ·
--                    produto · etapa) e numa chave (o canal, a consulta, o produto…); os valores são somáveis
--                    (a posição média vem ponderada pelas impressões), para a leitura somar qualquer período
--
-- A Meta Ads segue em midia_dias e midia_entidades, sem mudança. Quem é da empresa lê; o job grava por funções que só
-- o papel `service_role` executa, como nas outras fontes.

do $$
declare
  v_nome text;
begin
  select conname into v_nome from pg_constraint
  where conrelid = 'public.conexoes'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%fonte%';
  if v_nome is not null then
    execute format('alter table public.conexoes drop constraint %I', v_nome);
  end if;
end $$;

alter table public.conexoes add constraint conexoes_fonte_check
  check (fonte in ('meta_ads', 'ga4', 'search_console', 'nuvemshop', 'rd_station_crm', 'hubspot'));

create table public.fonte_dias (
  conexao_id uuid not null references public.conexoes (id) on delete cascade,
  conta_id text not null,
  recorte text not null check (recorte in ('total', 'canal', 'campanha', 'consulta', 'pagina', 'produto', 'etapa')),
  -- '' no total; o nome do canal, da consulta, da página, do produto ou da etapa nos outros.
  chave text not null default '',
  dia date not null,
  valores jsonb not null default '{}'::jsonb,
  primary key (conexao_id, recorte, chave, dia)
);

create index fonte_dias_conta on public.fonte_dias (conexao_id, conta_id, recorte, dia);

alter table public.fonte_dias enable row level security;
revoke all on public.fonte_dias from anon, authenticated;
grant select on public.fonte_dias to authenticated;
create policy fonte_dias_leitura on public.fonte_dias for select to authenticated using (interno.e_membro_da_conexao(conexao_id));

-- O nome da fonte no aviso de conexão (PD-093): as novas pelo nome da marca (sem isso, "Rd Station Crm").
create or replace function interno.nome_da_fonte(p_fonte text) returns text
language sql immutable set search_path = ''
as $$ select case p_fonte when 'meta_ads' then 'Meta Ads' when 'google_ads' then 'Google Ads' when 'ga4' then 'GA4'
                          when 'search_console' then 'Search Console' when 'nuvemshop' then 'Nuvemshop'
                          when 'rd_station_crm' then 'RD Station CRM' when 'hubspot' then 'HubSpot'
                          else initcap(replace(p_fonte, '_', ' ')) end $$;

-- ─── Funções do job e do retorno do login (só service_role) ───────────────────────────────────────────────────

-- A conta vem da própria autorização (a loja da Nuvemshop, o portal do HubSpot, o token do RD Station CRM): o retorno
-- define a conta sem a escolha da tela. Mesma regra do `escolher_conta_da_fonte`, com a pessoa vinda do estado assinado
-- (o retorno não tem sessão) ou da sessão conferida pela API.
create function public.fonte_definir_conta(
  p_empresa uuid, p_pessoa uuid, p_fonte text, p_conta_id text, p_conta_nome text, p_moeda text, p_fuso text, p_desde date
)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_conexao public.conexoes;
begin
  if not interno.e_admin_de(p_empresa, p_pessoa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  select * into v_conexao from public.conexoes where empresa_id = p_empresa and fonte = p_fonte for update;
  if v_conexao.id is null or v_conexao.estado = 'desconectada'
     or not exists (select 1 from interno.tokens_das_fontes t where t.conexao_id = v_conexao.id) then
    raise exception 'sem_autorizacao';
  end if;
  if exists (
    select 1 from public.conexoes c join public.empresas e on e.id = c.empresa_id
    where c.fonte = p_fonte and c.conta_id = p_conta_id and c.empresa_id <> p_empresa and c.estado <> 'desconectada'
      and e.espaco_id = (select espaco_id from public.empresas where id = p_empresa)
  ) then
    raise exception 'conta_em_uso';
  end if;

  update public.conexoes set
    conta_id = p_conta_id, conta_nome = p_conta_nome, moeda = p_moeda, fuso = p_fuso,
    estado = 'primeira_sincronizacao', historico_desde = p_desde, sincronizada_ate = null,
    proxima_sincronizacao_em = now(), falha = null, conectada_por = p_pessoa, conectada_em = now(),
    atualizada_em = now()
  where id = v_conexao.id;

  insert into public.eventos (espaco_id, empresa_id, pessoa_id, tipo, dados)
    values ((select espaco_id from public.empresas where id = p_empresa), p_empresa, p_pessoa, 'fonte.conta',
      jsonb_build_object('fonte', p_fonte, 'conta', p_conta_id, 'anterior', v_conexao.conta_id));
end;
$$;

-- Métricas de uma janela. `p_limpar` (no primeiro lote da janela) apaga os dias da janela nos recortes dados antes de
-- gravar: o que a fonte deixou de mandar (um canal que sumiu depois da correção) não fica para trás.
create function public.fonte_gravar_metricas(
  p_conexao uuid, p_conta text, p_de date, p_ate date, p_recortes text[], p_limpar boolean, p_linhas jsonb
)
returns integer
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_n integer;
begin
  if p_limpar then
    delete from public.fonte_dias
    where conexao_id = p_conexao and dia between p_de and p_ate and recorte = any (p_recortes);
  end if;
  with linhas as (
    insert into public.fonte_dias (conexao_id, conta_id, recorte, chave, dia, valores)
    select p_conexao, p_conta, l ->> 'recorte', left(coalesce(l ->> 'chave', ''), 300), (l ->> 'dia')::date,
           coalesce(l -> 'valores', '{}'::jsonb)
    from jsonb_array_elements(p_linhas) l
    where (l ->> 'dia')::date between p_de and p_ate
    on conflict (conexao_id, recorte, chave, dia) do update set conta_id = excluded.conta_id, valores = excluded.valores
    returning 1
  )
  select count(*)::integer into v_n from linhas;
  return v_n;
end;
$$;

-- Fim da primeira sincronização de uma conta trocada: as métricas da conta anterior saem (a Meta Ads faz isso no
-- `fonte_concluir_rodada`, nas tabelas dela).
create function public.fonte_limpar_conta_anterior(p_conexao uuid)
returns void
language sql volatile security definer set search_path = ''
as $$
  delete from public.fonte_dias d using public.conexoes c
  where c.id = p_conexao and d.conexao_id = c.id and c.conta_id is not null and d.conta_id <> c.conta_id;
$$;

-- ─── Leitura (sessão da pessoa) ────────────────────────────────────────────────────────────────────────────────

/**
 * As métricas de uma fonte da empresa num período, somadas. `p_fontes`: as fontes que servem (a primeira com conta e
 * dado; o CRM pode ser HubSpot ou RD Station CRM). `p_por`:
 *   dia        [{dia, valores}] por dia
 *   chave      [{chave, valores}] por chave, do maior ao menor em `p_ordem`, até `p_limite`
 *   dia_chave  [{dia, chave, valores}] (as chaves de maior `p_ordem` no período, até `p_limite`)
 *   retrato    [{chave, valores}] do último dia gravado até `p_ate` (as etapas do funil naquele dia)
 * Devolve {fonte, contaNome, dia (do retrato), linhas}; sem conexão com dado, `linhas` vazio.
 */
create function public.fonte_somas(
  p_empresa uuid, p_fontes text[], p_recorte text, p_de date, p_ate date, p_por text,
  p_ordem text default null, p_limite integer default 50
)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  c public.conexoes;
  v_dia date;
  v_linhas jsonb;
  v_limite integer := least(greatest(coalesce(p_limite, 50), 1), 500);
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_por not in ('dia', 'chave', 'dia_chave', 'retrato') or p_de > p_ate or p_ate - p_de > 800 then
    raise exception 'dados_invalidos';
  end if;
  select * into c from public.conexoes x
  where x.empresa_id = p_empresa and x.fonte = any (p_fontes) and x.conta_id is not null and x.sincronizada_ate is not null
  order by array_position(p_fontes, x.fonte)
  limit 1;
  if c.id is null then
    return jsonb_build_object('fonte', null, 'contaNome', null, 'dia', null, 'linhas', '[]'::jsonb);
  end if;

  if p_por = 'retrato' then
    select max(d.dia) into v_dia from public.fonte_dias d
    where d.conexao_id = c.id and d.conta_id = c.conta_id and d.recorte = p_recorte and d.dia <= p_ate;
    select coalesce(jsonb_agg(jsonb_build_object('chave', d.chave, 'valores', d.valores)
                              order by (d.valores ->> coalesce(p_ordem, ''))::numeric desc nulls last, d.chave), '[]'::jsonb)
      into v_linhas
    from public.fonte_dias d
    where d.conexao_id = c.id and d.conta_id = c.conta_id and d.recorte = p_recorte and d.dia = v_dia;
  elsif p_por = 'dia' then
    with somas as (
      select d.dia, e.key, sum(e.value::numeric) as v
      from public.fonte_dias d, jsonb_each_text(d.valores) e
      where d.conexao_id = c.id and d.conta_id = c.conta_id and d.recorte = p_recorte and d.dia between p_de and p_ate
        and e.value ~ '^-?[0-9.eE+-]+$'
      group by d.dia, e.key
    )
    select coalesce(jsonb_agg(jsonb_build_object('dia', s.dia, 'valores', s.valores) order by s.dia), '[]'::jsonb) into v_linhas
    from (select dia, jsonb_object_agg(key, v) as valores from somas group by dia) s;
  else
    with somas as (
      select d.chave, d.dia, e.key, sum(e.value::numeric) as v
      from public.fonte_dias d, jsonb_each_text(d.valores) e
      where d.conexao_id = c.id and d.conta_id = c.conta_id and d.recorte = p_recorte and d.dia between p_de and p_ate
        and e.value ~ '^-?[0-9.eE+-]+$'
      group by d.chave, d.dia, e.key
    ), por_chave as (
      select chave, key, sum(v) as v from somas group by chave, key
    ), chaves as (
      select chave, jsonb_object_agg(key, v) as valores from por_chave group by chave
    ), escolhidas as (
      select chave, valores from chaves
      order by (valores ->> coalesce(p_ordem, ''))::numeric desc nulls last, chave
      limit v_limite
    )
    select case when p_por = 'chave' then
             (select coalesce(jsonb_agg(jsonb_build_object('chave', x.chave, 'valores', x.valores)
                                        order by (x.valores ->> coalesce(p_ordem, ''))::numeric desc nulls last, x.chave), '[]'::jsonb)
              from escolhidas x)
           else
             (select coalesce(jsonb_agg(jsonb_build_object('dia', y.dia, 'chave', y.chave, 'valores', y.valores) order by y.dia, y.chave), '[]'::jsonb)
              from (select s.dia, s.chave, jsonb_object_agg(s.key, s.v) as valores
                    from somas s join escolhidas x on x.chave = s.chave group by s.dia, s.chave) y)
           end
      into v_linhas;
  end if;

  return jsonb_build_object('fonte', c.fonte, 'contaNome', c.conta_nome, 'dia', v_dia, 'linhas', v_linhas);
end;
$$;

-- ─── Quem chama o quê ─────────────────────────────────────────────────────────────────────────────────────────

revoke all on function
  public.fonte_definir_conta(uuid, uuid, text, text, text, text, text, date),
  public.fonte_gravar_metricas(uuid, text, date, date, text[], boolean, jsonb),
  public.fonte_limpar_conta_anterior(uuid),
  public.fonte_somas(uuid, text[], text, date, date, text, text, integer)
from public, anon, authenticated;

grant execute on function public.fonte_somas(uuid, text[], text, date, date, text, text, integer) to authenticated;

grant execute on function
  public.fonte_definir_conta(uuid, uuid, text, text, text, text, text, date),
  public.fonte_gravar_metricas(uuid, text, date, date, text[], boolean, jsonb),
  public.fonte_limpar_conta_anterior(uuid)
to service_role;
