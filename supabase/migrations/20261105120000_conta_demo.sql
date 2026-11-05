-- Conta de demonstração (PD-231): uma empresa marcada, que nenhum cliente vê, com dado montado por
-- scripts/demo/semente.sql para o vídeo dos investidores. A marca só a chave secreta escreve; ela tira a empresa da
-- fila de sincronização e faz o "Tentar agora" não mexer em nada (sem token, a rodada viraria "pediu nova
-- autorização"). Google Ads e Shopify entram no CHECK das fontes: sem conector, só a semente cria essas conexões, e
-- para quem não tem conexão as duas seguem "Em breve".

alter table public.empresas add column demonstracao boolean not null default false;

alter table public.conexoes drop constraint conexoes_fonte_check;
alter table public.conexoes add constraint conexoes_fonte_check
  check (fonte in ('meta_ads', 'ga4', 'search_console', 'nuvemshop', 'rd_station_crm', 'hubspot', 'google_ads', 'shopify'));

-- ─── A fila não pega a demonstração (nem empresa arquivada) ──────────────────────────────────────────────────

create or replace function public.fontes_a_sincronizar(p_limite integer, p_prazo interval, p_empresa uuid default null)
returns table (
  id uuid, empresa_id uuid, fonte text, estado public.estado_da_conexao, conta_id text, moeda text, fuso text,
  historico_desde date, sincronizada_ate date, ultima_sincronizacao_em timestamptz, revisada_em timestamptz,
  cifrado text, expira_em timestamptz
)
language plpgsql volatile security definer set search_path = ''
as $$
begin
  return query
  with prontas as (
    select c.id from public.conexoes c
    join public.empresas emp on emp.id = c.empresa_id and emp.arquivada_em is null and not emp.demonstracao
    where c.estado in ('primeira_sincronizacao', 'ativa', 'erro') and c.conta_id is not null
      and c.proxima_sincronizacao_em <= now() and (p_empresa is null or c.empresa_id = p_empresa)
    order by c.proxima_sincronizacao_em
    limit p_limite
    for update of c skip locked
  ), marcadas as (
    update public.conexoes c set proxima_sincronizacao_em = now() + p_prazo
    from prontas where c.id = prontas.id
    returning c.*
  )
  select m.id, m.empresa_id, m.fonte, m.estado, m.conta_id, m.moeda, m.fuso, m.historico_desde, m.sincronizada_ate,
         m.ultima_sincronizacao_em, m.revisada_em, t.cifrado, t.expira_em
  from marcadas m left join interno.tokens_das_fontes t on t.conexao_id = m.id;
end;
$$;

-- ─── "Tentar agora" (PD-055): na demonstração, não faz nada ──────────────────────────────────────────────────

create or replace function public.pedir_sincronizacao(p_empresa uuid, p_fonte text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not interno.e_admin(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if exists (select 1 from public.empresas where id = p_empresa and demonstracao) then
    return;
  end if;
  update public.conexoes set proxima_sincronizacao_em = now(), atualizada_em = now()
  where empresa_id = p_empresa and fonte = p_fonte and estado in ('primeira_sincronizacao', 'ativa', 'erro');
  if not found then
    raise exception 'nao_conectada';
  end if;
end;
$$;

-- ─── eu(): a marca em cada empresa ───────────────────────────────────────────────────────────────────────────

create or replace function public.eu()
returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select jsonb_build_object(
    'pessoa', (
      select jsonb_build_object('id', p.id, 'nome', p.nome, 'email', p.email)
      from public.pessoas p where p.id = (select auth.uid())
    ),
    'espacos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id,
        'nome', s.nome,
        'gerencia', interno.gere_espaco(s.id),
        'plano', jsonb_build_object(
          'id', pl.id, 'nome', pl.nome, 'empresas', pl.empresas, 'pessoas', pl.pessoas, 'creditosMes', pl.creditos_mes),
        'empresas', (
          select coalesce(jsonb_agg(jsonb_build_object(
            'id', e.id, 'nome', e.nome, 'segmento', e.segmento, 'vocabulario', e.vocabulario, 'perfil', m.perfil,
            'demonstracao', e.demonstracao)
            order by e.criado_em), '[]'::jsonb)
          from public.empresas e
          join public.membros m on m.empresa_id = e.id and m.pessoa_id = (select auth.uid())
          where e.espaco_id = s.id and e.arquivada_em is null
        ),
        'arquivadas', interno.arquivadas_do_espaco(s.id)
      ) order by s.criado_em)
      from public.espacos s join public.planos pl on pl.id = s.plano_id
    ), '[]'::jsonb)
  );
$$;
