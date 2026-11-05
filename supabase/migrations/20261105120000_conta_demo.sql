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

-- ─── A agenda dos relatórios não roda os da demonstração (o resto igual a 20261016150000_relatorios.sql) ────
-- A semente mostra a próxima vez de verdade; sem isto, o job geraria e mandaria o relatório.

create or replace function public.relatorios_a_rodar(p_limite integer default 1)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  v record;
  v_rel public.relatorios;
  v_ids uuid[];
  v_id uuid;
  v_ctx jsonb;
  v_out jsonb := '[]'::jsonb;
  v_de date;
  v_ate date;
  v_exec uuid;
  v_erro text;
begin
  for v in
    update public.relatorios r set ativo = false, atualizado_em = now()
    from public.empresas e
    where e.id = r.empresa_id and r.ativo and r.agenda is not null and r.proxima_em <= now()
      and (e.arquivada_em is not null
           or r.criado_por is null
           or not exists (select 1 from public.membros m where m.empresa_id = r.empresa_id and m.pessoa_id = r.criado_por))
    returning r.id, r.empresa_id, r.tipo, r.nome, r.criado_por, e.espaco_id, e.arquivada_em is not null as arquivada
  loop
    insert into public.eventos (espaco_id, empresa_id, pessoa_id, tipo, dados)
    values (v.espaco_id, v.empresa_id, null, 'relatorio.pausado',
            jsonb_build_object('relatorio', v.id, 'nome', v.nome, 'motivo', case when v.arquivada then 'empresa_arquivada' else 'criador_saiu' end,
                               'donoAnterior', v.criado_por));
    if not v.arquivada then
      perform interno.notificar_empresa(v.empresa_id, case when v.tipo = 'resumo_ia' then 'resumo' else 'relatorio' end,
        'Agenda pausada: ' || v.nome,
        'Quem criou saiu da empresa. Um Administrador pode retomar a agenda, que passa a ser dele.',
        '/reports?aba=' || case when v.tipo = 'resumo_ia' then 'resumos' else 'agendados' end,
        'pausa:' || v.id || ':' || (now() at time zone 'America/Sao_Paulo')::date, true);
    end if;
  end loop;

  perform interno.encerrar_paradas(null);

  with prontos as (
    select r.id from public.relatorios r
    where r.ativo and r.agenda is not null and r.proxima_em <= now()
      and not exists (select 1 from public.empresas e where e.id = r.empresa_id and e.demonstracao)
    order by r.proxima_em
    limit greatest(1, least(coalesce(p_limite, 1), 50))
    for update skip locked
  ), marcados as (
    update public.relatorios r set proxima_em = interno.proxima_execucao(r.agenda, now())
    from prontos where r.id = prontos.id
    returning r.id
  )
  select coalesce(array_agg(m.id), '{}') into v_ids from marcados m;

  foreach v_id in array v_ids loop
    begin
      v_ctx := public.relatorio_iniciar(v_id, null, false, true);
    exception when others then
      -- Não abriu: a vez desta agenda fica no histórico com erro, com o motivo no evento, e quem criou é avisado.
      v_erro := left(sqlerrm, 200);
      v_ctx := null;
      v_de := null;
      v_ate := null;
      select * into v_rel from public.relatorios where id = v_id;
      begin
        select least(p.de, p.ate), greatest(p.de, p.ate) into v_de, v_ate
        from interno.periodo_do_relatorio(v_rel.periodo, (now() at time zone 'America/Sao_Paulo')::date) p;
      exception when others then
        null;
      end;
      insert into public.relatorio_execucoes (relatorio_id, empresa_id, tipo, nome, por, estado, periodo_de, periodo_ate, nota, concluida_em)
      values (v_rel.id, v_rel.empresa_id, v_rel.tipo, v_rel.nome, 'agenda', 'erro',
              coalesce(v_de, (now() at time zone 'America/Sao_Paulo')::date - 1), coalesce(v_ate, (now() at time zone 'America/Sao_Paulo')::date - 1),
              'Não deu para abrir a execução.', now())
      returning id into v_exec;
      insert into public.eventos (espaco_id, empresa_id, pessoa_id, tipo, dados)
      values ((select espaco_id from public.empresas where id = v_rel.empresa_id), v_rel.empresa_id, null, 'relatorio.falhou',
              jsonb_build_object('relatorio', v_rel.id, 'execucao', v_exec, 'nome', v_rel.nome, 'erro', v_erro));
      if v_rel.criado_por is not null then
        perform interno.notificar_pessoa(v_rel.criado_por, v_rel.empresa_id, case when v_rel.tipo = 'resumo_ia' then 'resumo' else 'relatorio' end,
          'Não deu para gerar ' || v_rel.nome, 'Não deu para abrir a execução. A próxima segue a agenda.', '/reports?execucao=' || v_exec,
          'execucao:' || v_exec);
      end if;
      v_out := v_out || jsonb_build_array(jsonb_build_object('falhou', v_id, 'execucao', v_exec));
    end;
    if v_ctx is not null then
      v_out := v_out || jsonb_build_array(v_ctx);
    end if;
  end loop;
  return v_out;
end;
$$;

-- ─── O GEO não coleta para a demonstração (o resto igual a 20261020150300_geo_monitor.sql) ──────────────────
-- As coletas da semente são inventadas; uma coleta de verdade para a marca inventada gastaria e mostraria 0%.

create or replace function public.geo_rodadas_para_enviar(p_limite integer default 200)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v record;
  v_out jsonb;
begin
  update public.geo_respostas set estado = 'erro', erro = 'sem_retorno'
    where estado = 'aguardando' and enviada_em < now() - interval '24 hours';
  perform interno.geo_fechar_coletas();

  -- Agenda: monitor ligado, vencido, de empresa ativa e com pergunta ativa; nunca duas rodadas abertas.
  for v in
    update public.geo_monitores g set proxima_em = interno.geo_proxima_coleta(now()), atualizado_em = now()
    from public.empresas e
    where e.id = g.empresa_id and g.ativo and g.proxima_em <= now() and e.arquivada_em is null and not e.demonstracao
    returning g.empresa_id
  loop
    if exists (select 1 from public.geo_perguntas where empresa_id = v.empresa_id and ativa)
       and not exists (select 1 from public.geo_rodadas where empresa_id = v.empresa_id and estado in ('pedida', 'coletando')) then
      insert into public.geo_rodadas (empresa_id, por) values (v.empresa_id, 'agenda');
    end if;
  end loop;

  for v in
    select r.id, r.empresa_id from public.geo_rodadas r where r.estado = 'pedida'
      and not exists (select 1 from public.empresas e where e.id = r.empresa_id and e.demonstracao)
    order by r.criada_em for update of r skip locked
  loop
    insert into public.geo_respostas (rodada_id, empresa_id, pergunta_id, pergunta, tema, motor)
      select v.id, v.empresa_id, q.id, q.texto, t.nome, m.motor
      from public.geo_perguntas q
      left join public.geo_temas t on t.id = q.tema_id
      cross join lateral unnest((select g.motores from public.geo_monitores g where g.empresa_id = v.empresa_id)) as m(motor)
      where q.empresa_id = v.empresa_id and q.ativa
      on conflict do nothing;
    update public.geo_rodadas set estado = case when exists (select 1 from public.geo_respostas where rodada_id = v.id) then 'coletando' else 'erro' end,
                                  erro = case when exists (select 1 from public.geo_respostas where rodada_id = v.id) then null else 'sem_perguntas' end,
                                  coleta_em = now()
      where id = v.id;
  end loop;

  with fila as (
    select a.id from public.geo_respostas a
    where a.estado = 'preparada' and (a.consultada_em is null or a.consultada_em < now() - interval '15 minutes')
    order by a.preparada_em
    limit greatest(1, least(coalesce(p_limite, 200), 1000))
    for update skip locked
  ), marcadas as (
    -- `consultada_em` marca a entrega ao servidor: a mesma resposta só volta se ele não registrou o envio em 15 minutos.
    update public.geo_respostas a set consultada_em = now() from fila where a.id = fila.id
    returning a.id, a.empresa_id, a.rodada_id, a.motor, a.pergunta
  )
  select coalesce(jsonb_agg(jsonb_build_object('resposta', id, 'empresa', empresa_id, 'rodada', rodada_id, 'motor', motor, 'pergunta', pergunta)), '[]'::jsonb)
    into v_out from marcadas;
  return v_out;
end;
$$;

-- ─── O Mercado não reconfere as palavras da demonstração (o resto igual a 20261020141000) ──────────────────
-- A marca é inventada: a DataForSEO cobraria e trocaria as posições por "fora do top 100".

create or replace function public.mercado_palavras_a_verificar(p_limite integer default 50, p_empresa uuid default null) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'empresa', p.empresa_id, 'palavra', p.palavra, 'dominio', pr.dominio) order by p.verificada_em nulls first), '[]'::jsonb)
  from (
    select * from public.mercado_palavras x
    where (p_empresa is null or x.empresa_id = p_empresa)
      and (x.verificada_em is null or x.verificada_em < now() - case when p_empresa is null then interval '7 days' else interval '20 hours' end)
    order by x.verificada_em nulls first limit least(greatest(coalesce(p_limite, 50), 1), 500)
  ) p
  join public.mercado_projetos pr on pr.empresa_id = p.empresa_id
  join public.empresas e on e.id = p.empresa_id and not e.demonstracao
$$;
