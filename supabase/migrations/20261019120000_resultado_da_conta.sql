-- O resultado relevante para cada conta (PD-097 · L-002): além de compras (venda) e leads (lead), conversas iniciadas
-- por mensagem (conversa: WhatsApp, Direct, Messenger), o resultado de quem anuncia para conversar. E o vocabulário passa
-- a ser automático: segue o que as campanhas otimizam, pesado pelo investimento dos últimos 30 dias, como a coluna
-- "Resultados" do Gerenciador de Anúncios. Quem escolhe à mão em Configurações desliga o automático.
--
--   empresas.vocabulario            venda · lead · conversa
--   empresas.vocabulario_automatico true até o Administrador escolher à mão
--   interno.vocabulario_da_conta    o que a conta otimiza (nulo se não dá para saber)
--   interno.ajustar_vocabulario     aplica, no fim de cada rodada concluída, antes da detecção
--
-- O objetivo do conjunto (`midia_entidades.objetivo`, nível conjunto) passa a guardar a meta de otimização da Meta
-- (`optimization_goal`, e o evento do pixel depois de ":", como "OFFSITE_CONVERSIONS:PURCHASE"); a da campanha segue
-- sendo o `objective`.

alter table public.empresas drop constraint if exists empresas_vocabulario_check;
alter table public.empresas add constraint empresas_vocabulario_check check (vocabulario in ('venda', 'lead', 'conversa'));
alter table public.empresas add column vocabulario_automatico boolean not null default true;

create or replace function interno.acao_do_resultado(p_vocabulario text) returns text
language sql immutable set search_path = ''
as $$
  select case p_vocabulario
    when 'lead' then 'lead'
    when 'conversa' then 'onsite_conversion.messaging_conversation_started_7d'
    else 'omni_purchase' end
$$;

create function interno.vocabulario_da_conta(p_conexao uuid) returns text
language sql stable security definer set search_path = ''
as $$
  with c as (
    select conta_id from public.conexoes where id = p_conexao
  ), d as (
    select d.campanha_id, d.conjunto_id, sum(d.investimento) as inv,
           coalesce(sum((d.acoes ->> 'onsite_conversion.messaging_conversation_started_7d')::numeric), 0) as conversas,
           coalesce(sum((d.acoes ->> 'lead')::numeric), 0) as leads,
           coalesce(sum((d.acoes ->> 'omni_purchase')::numeric), 0) as compras
    from public.midia_dias d join c on d.conta_id = c.conta_id
    where d.conexao_id = p_conexao and d.dia >= current_date - 30
    group by 1, 2
  ), t as (
    select d.inv, case
      when cj.objetivo like 'CONVERSATIONS%' then 'conversa'
      when cj.objetivo like 'LEAD_GENERATION%' or cj.objetivo like 'QUALITY_LEAD%' or cj.objetivo like 'QUALITY_CALL%' then 'lead'
      when cj.objetivo like 'VALUE%' or cj.objetivo = 'OFFSITE_CONVERSIONS:PURCHASE' then 'venda'
      when cj.objetivo in ('OFFSITE_CONVERSIONS:LEAD', 'OFFSITE_CONVERSIONS:COMPLETE_REGISTRATION', 'OFFSITE_CONVERSIONS:CONTACT',
                           'OFFSITE_CONVERSIONS:SUBMIT_APPLICATION', 'OFFSITE_CONVERSIONS:SCHEDULE') then 'lead'
      when cp.objetivo in ('OUTCOME_SALES', 'CONVERSIONS', 'PRODUCT_CATALOG_SALES')
        then case when d.conversas > d.compras then 'conversa' else 'venda' end
      when cp.objetivo in ('OUTCOME_LEADS', 'LEAD_GENERATION')
        then case when d.conversas > d.leads then 'conversa' else 'lead' end
      when cp.objetivo in ('OUTCOME_ENGAGEMENT', 'MESSAGES') and d.conversas > 0 then 'conversa'
    end as vocabulario
    from d
    left join public.midia_entidades cj on cj.conexao_id = p_conexao and cj.nivel = 'conjunto' and cj.id_externo = d.conjunto_id
    left join public.midia_entidades cp on cp.conexao_id = p_conexao and cp.nivel = 'campanha' and cp.id_externo = d.campanha_id
  )
  select vocabulario from t where vocabulario is not null
  group by vocabulario having sum(inv) > 0
  order by sum(inv) desc, vocabulario
  limit 1;
$$;

-- Devolve se trocou. Troca registra o evento; a detecção que vem depois refaz os títulos com o nome novo.
create function interno.ajustar_vocabulario(p_empresa uuid) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  e public.empresas;
  v_conexao uuid;
  v_novo text;
begin
  select * into e from public.empresas where id = p_empresa for update;
  if e.id is null or not e.vocabulario_automatico then
    return false;
  end if;
  select id into v_conexao from public.conexoes
  where empresa_id = p_empresa and fonte = 'meta_ads' and conta_id is not null and estado <> 'desconectada';
  if v_conexao is null then
    return false;
  end if;
  v_novo := interno.vocabulario_da_conta(v_conexao);
  if v_novo is null or v_novo = e.vocabulario then
    return false;
  end if;
  update public.empresas set vocabulario = v_novo where id = p_empresa;
  perform interno.registrar(e.espaco_id, p_empresa, 'empresa.resultado_automatico',
    jsonb_build_object('de', e.vocabulario, 'para', v_novo));
  return true;
end;
$$;

-- A rodada concluída ajusta o vocabulário antes da detecção (o resto igual a 20261001150000_metas_e_achados.sql).
create or replace function public.fonte_concluir_rodada(
  p_conexao uuid, p_tipo text, p_de date, p_ate date, p_linhas integer, p_concluiu boolean, p_proxima timestamptz
)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_conta text;
  v_empresa uuid;
begin
  update public.conexoes set
    sincronizada_ate = greatest(coalesce(sincronizada_ate, p_ate), p_ate),
    estado = case when p_concluiu or estado = 'erro' then 'ativa' else estado end,
    ultima_sincronizacao_em = case when p_concluiu or estado <> 'primeira_sincronizacao' then now() else ultima_sincronizacao_em end,
    revisada_em = case when p_concluiu and p_tipo in ('primeira', 'revisao') then now() else revisada_em end,
    proxima_sincronizacao_em = p_proxima, falha = null, atualizada_em = now()
  where id = p_conexao and estado <> 'desconectada'
  returning conta_id, empresa_id into v_conta, v_empresa;

  if p_concluiu and v_conta is not null then
    delete from public.midia_dias where conexao_id = p_conexao and conta_id <> v_conta;
    delete from public.midia_entidades where conexao_id = p_conexao and conta_id <> v_conta;
  end if;

  insert into public.sincronizacoes (conexao_id, tipo, de, ate, fim, estado, linhas)
    values (p_conexao, p_tipo, p_de, p_ate, now(), 'ok', p_linhas);

  if p_concluiu and v_empresa is not null then
    perform interno.ajustar_vocabulario(v_empresa);
    perform interno.detectar(v_empresa);
  end if;
end;
$$;

-- Contexto com o automático (o resto igual a 20261002120000_agentes.sql).
create or replace function public.contexto_da_empresa(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return (select jsonb_build_object('nome', e.nome, 'segmento', e.segmento, 'site', e.site, 'descricao', e.descricao, 'publico', e.publico,
                                    'ofertas', e.ofertas, 'canais', e.canais, 'objetivos', e.objetivos, 'vocabulario', e.vocabulario,
                                    'vocabularioAutomatico', e.vocabulario_automatico,
                                    'administrador', interno.e_admin(p_empresa))
          from public.empresas e where e.id = p_empresa);
end;
$$;

-- `vocabulario`: venda · lead · conversa escolhe à mão e desliga o automático; "automatico" religa e aplica o que a
-- conta otimiza (o resto igual a 20261016160000_notificacoes_e_contexto.sql).
create or replace function public.salvar_empresa(p_empresa uuid, p_dados jsonb)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_antes public.empresas;
  v_nome text;
  v_vocabulario text;
  v_automatico boolean;
  v_contexto jsonb;
begin
  if not interno.e_admin(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_dados is null or jsonb_typeof(p_dados) <> 'object'
     or (p_dados ? 'nome' and jsonb_typeof(p_dados -> 'nome') <> 'string')
     or (p_dados ? 'vocabulario' and coalesce(p_dados ->> 'vocabulario', '') not in ('venda', 'lead', 'conversa', 'automatico')) then
    raise exception 'dados_invalidos';
  end if;

  select * into v_antes from public.empresas where id = p_empresa for update;
  v_nome := case when p_dados ? 'nome' then btrim(p_dados ->> 'nome') else v_antes.nome end;
  if length(v_nome) = 0 then
    raise exception 'nome_obrigatorio';
  end if;
  v_automatico := case when p_dados ? 'vocabulario' then p_dados ->> 'vocabulario' = 'automatico' else v_antes.vocabulario_automatico end;
  v_vocabulario := case when p_dados ? 'vocabulario' and p_dados ->> 'vocabulario' <> 'automatico' then p_dados ->> 'vocabulario'
                        else v_antes.vocabulario end;

  if v_nome is distinct from v_antes.nome or v_vocabulario is distinct from v_antes.vocabulario
     or v_automatico is distinct from v_antes.vocabulario_automatico then
    update public.empresas set nome = v_nome, vocabulario = v_vocabulario, vocabulario_automatico = v_automatico where id = p_empresa;
    perform interno.registrar(v_antes.espaco_id, p_empresa, 'empresa.editada',
      jsonb_build_object('nome', v_nome, 'nomeAnterior', v_antes.nome, 'vocabulario', v_vocabulario, 'automatico', v_automatico));
  end if;
  if v_automatico and not v_antes.vocabulario_automatico then
    perform interno.ajustar_vocabulario(p_empresa);
  end if;

  v_contexto := p_dados - 'nome' - 'vocabulario';
  if v_contexto <> '{}'::jsonb then
    perform public.salvar_contexto_da_empresa(p_empresa, v_contexto);
  end if;

  if (select vocabulario from public.empresas where id = p_empresa) is distinct from v_antes.vocabulario then
    perform interno.detectar(p_empresa);
  end if;
  return public.contexto_da_empresa(p_empresa);
exception
  when check_violation then raise exception 'dados_invalidos';
end;
$$;

revoke all on function interno.vocabulario_da_conta(uuid), interno.ajustar_vocabulario(uuid) from public, anon, authenticated;

-- A detecção com os nomes de conversa (o resto igual a 20261001150000_metas_e_achados.sql).
create or replace function interno.detectar(p_empresa uuid) returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  c public.conexoes;
  v_venda boolean;
  v_acao text;
  v_res text;   -- "Conversões" · "Leads" · "Conversas"
  v_custo text; -- "CPA" · "CPL" · "Custo por conversa"
  v_hoje date;
  v_ontem date;
  v_ini7 date;
  v_ini14 date;
  v_mes date;
  v_dias_mes integer;
  v_decorridos integer;
  v_frac numeric;
  v_primeiro date;
  v_chaves text[] := '{}';
  r record;
  m record;
  v_onde text;
  v_inv numeric; v_res_mes numeric; v_val numeric; v_imp numeric; v_cli numeric;
  v_inv7 numeric; v_res7 numeric; v_imp7 numeric;
  v_x numeric; v_ref numeric;
  v_ev jsonb;
begin
  select * into c from public.conexoes where empresa_id = p_empresa and fonte = 'meta_ads';
  if c.id is null or c.estado in ('desconectada', 'autorizada') or c.conta_id is null then
    return;
  end if;
  select e.vocabulario = 'venda', interno.acao_do_resultado(e.vocabulario) into v_venda, v_acao
  from public.empresas e where e.id = p_empresa;
  v_res := case when v_venda then 'Conversões' when v_acao = 'lead' then 'Leads' else 'Conversas' end;
  v_custo := case when v_venda then 'CPA' when v_acao = 'lead' then 'CPL' else 'Custo por conversa' end;
  v_hoje := (now() at time zone coalesce(c.fuso, 'America/Sao_Paulo'))::date;
  v_ontem := v_hoje - 1;
  v_ini7 := v_ontem - 6;
  v_ini14 := v_ontem - 13;
  v_mes := date_trunc('month', v_hoje)::date;
  v_dias_mes := extract(day from (v_mes + interval '1 month' - interval '1 day'))::integer;
  v_decorridos := v_ontem - v_mes + 1;  -- dias fechados do mês
  v_frac := greatest(v_decorridos, 0)::numeric / v_dias_mes;

  -- ─── Qualidade do dado (Q1 · Q2 · Q3) ───
  if c.estado = 'autorizacao_expirada' then
    v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'Q2', 'fonte', 'meta_ads', 'Meta Ads', 'sincronizacao', 'action', 'high',
      'Meta Ads sem autorização', jsonb_build_object('estado', c.estado, 'desde', c.falha ->> 'em', 'sincronizadaAte', c.sincronizada_ate), v_hoje);
  elsif c.estado = 'erro' then
    v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'Q2', 'fonte', 'meta_ads', 'Meta Ads', 'sincronizacao', 'action', 'high',
      'Sincronização da Meta Ads falhando', jsonb_build_object('estado', c.estado, 'desde', c.falha ->> 'em', 'sincronizadaAte', c.sincronizada_ate), v_hoje);
  elsif c.ultima_sincronizacao_em < now() - interval '24 hours' then
    v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'Q1', 'fonte', 'meta_ads', 'Meta Ads', 'sincronizacao', 'know', 'medium',
      'Meta Ads sem sincronizar há mais de 24 h', jsonb_build_object('ultima', c.ultima_sincronizacao_em, 'sincronizadaAte', c.sincronizada_ate), v_hoje);
  end if;

  if c.estado = 'primeira_sincronizacao' then
    -- Sem o histórico inteiro não há comparação: só a qualidade do dado.
    update public.achados a set estado = 'resolvido', resolvido_em = now(),
      historico = a.historico || jsonb_build_array(jsonb_build_object('em', now(), 'texto', 'Resolvido sozinho: a regra deixou de valer'))
    where a.empresa_id = p_empresa and a.estado <> 'resolvido' and a.regra like 'Q%'
      and not ((a.regra || '|' || a.entidade_id || '|' || a.metrica) = any (v_chaves));
    return;
  end if;

  select min(d.dia) into v_primeiro from public.midia_dias d where d.conexao_id = c.id and d.conta_id = c.conta_id;
  if v_primeiro is null or v_primeiro > v_ontem - 6 then
    v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'Q3', 'conta', c.conta_id, coalesce(c.conta_nome, c.conta_id), 'historico', 'know', 'info',
      'Menos de 7 dias de dado na conta', jsonb_build_object('primeiroDia', v_primeiro), v_hoje);
  end if;

  -- ─── Variação, 7 dias vs 7 anteriores (D1 · D2 · D3) ───
  -- Precisa de 14 dias fechados de dado; volume mínimo: R$ 500 de investimento nos 7 dias.
  if v_primeiro is not null and v_primeiro <= v_ini14 then
    for r in
      with base as (
        select d.campanha_id, d.dia, d.investimento, d.impressoes,
               coalesce((d.acoes ->> v_acao)::numeric, 0) as resultado,
               coalesce((d.valores ->> 'omni_purchase')::numeric, 0) as valor
        from public.midia_dias d
        where d.conexao_id = c.id and d.conta_id = c.conta_id and d.dia between v_ini14 and v_ontem
      ), por as (
        select 'campanha'::text as nivel, b.campanha_id as ent,
               sum(b.investimento) filter (where b.dia >= v_ini7) as inv, sum(b.investimento) filter (where b.dia < v_ini7) as inv0,
               sum(b.impressoes) filter (where b.dia >= v_ini7) as imp, sum(b.impressoes) filter (where b.dia < v_ini7) as imp0,
               sum(b.resultado) filter (where b.dia >= v_ini7) as res, sum(b.resultado) filter (where b.dia < v_ini7) as res0,
               sum(b.valor) filter (where b.dia >= v_ini7) as val, sum(b.valor) filter (where b.dia < v_ini7) as val0
        from base b group by b.campanha_id
        union all
        select 'conta', c.conta_id,
               sum(b.investimento) filter (where b.dia >= v_ini7), sum(b.investimento) filter (where b.dia < v_ini7),
               sum(b.impressoes) filter (where b.dia >= v_ini7), sum(b.impressoes) filter (where b.dia < v_ini7),
               sum(b.resultado) filter (where b.dia >= v_ini7), sum(b.resultado) filter (where b.dia < v_ini7),
               sum(b.valor) filter (where b.dia >= v_ini7), sum(b.valor) filter (where b.dia < v_ini7)
        from base b
      )
      select p.nivel, p.ent, coalesce(p.inv, 0) as inv, coalesce(p.inv0, 0) as inv0, coalesce(p.imp, 0) as imp,
             coalesce(p.imp0, 0) as imp0, coalesce(p.res, 0) as res, coalesce(p.res0, 0) as res0,
             coalesce(p.val, 0) as val, coalesce(p.val0, 0) as val0,
             case when p.nivel = 'conta' then coalesce(c.conta_nome, c.conta_id) else coalesce(e.nome, p.ent) end as nome
      from por p
      left join public.midia_entidades e on p.nivel = 'campanha' and e.conexao_id = c.id and e.nivel = 'campanha' and e.id_externo = p.ent
    loop
      continue when r.inv < 500;
      v_onde := case when r.nivel = 'conta' then 'na conta' else 'na ' || r.nome end;
      v_ev := jsonb_build_object('janela', jsonb_build_object('de', v_ini7, 'ate', v_ontem),
                                 'anterior', jsonb_build_object('de', v_ini14, 'ate', v_ini7 - 1),
                                 'campanha', case when r.nivel = 'campanha' then r.ent end);
      -- D1 · D3: o resultado (com pelo menos 10 no período anterior, para não alarmar com poucas unidades).
      if r.res0 >= 10 then
        v_x := r.res / r.res0 - 1;
        if v_x <= -0.20 then
          v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'D1', r.nivel, r.ent, r.nome, 'leads', 'action',
            case when v_x <= -0.35 then 'high' else 'medium' end, v_res || ' ' || interno.pct(v_x) || ' ' || v_onde,
            v_ev || jsonb_build_object('metrica', 'leads', 'unidade', 'int', 'atual', r.res, 'referencia', r.res0, 'delta', v_x, 'limite', -0.20), v_hoje);
        elsif v_x >= 0.20 then
          v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'D3', r.nivel, r.ent, r.nome, 'leads', 'know', 'info',
            v_res || ' ' || interno.pct(v_x) || ' ' || v_onde,
            v_ev || jsonb_build_object('metrica', 'leads', 'unidade', 'int', 'atual', r.res, 'referencia', r.res0, 'delta', v_x, 'limite', 0.20), v_hoje);
        end if;
      end if;
      -- D1: ROAS (só quem vende).
      if v_venda and r.inv0 >= 500 and r.val0 > 0 then
        v_x := (r.val / r.inv) / (r.val0 / r.inv0) - 1;
        if v_x <= -0.20 then
          v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'D1', r.nivel, r.ent, r.nome, 'roas', 'action',
            case when v_x <= -0.35 then 'high' else 'medium' end, 'ROAS ' || interno.pct(v_x) || ' ' || v_onde,
            v_ev || jsonb_build_object('metrica', 'roas', 'unidade', 'x', 'atual', r.val / r.inv, 'referencia', r.val0 / r.inv0, 'delta', v_x, 'limite', -0.20), v_hoje);
        end if;
      end if;
      -- D2: custo por resultado (com pelo menos 5 resultados nos dois períodos) e CPM.
      if r.res >= 5 and r.res0 >= 5 and r.inv0 > 0 then
        v_x := (r.inv / r.res) / (r.inv0 / r.res0) - 1;
        if v_x >= 0.20 then
          v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'D2', r.nivel, r.ent, r.nome, 'cpl', 'action',
            case when v_x >= 0.35 then 'high' else 'medium' end, v_custo || ' ' || interno.pct(v_x) || ' ' || v_onde,
            v_ev || jsonb_build_object('metrica', 'cpl', 'unidade', 'brl', 'atual', r.inv / r.res, 'referencia', r.inv0 / r.res0, 'delta', v_x, 'limite', 0.20), v_hoje);
        end if;
      end if;
      if r.imp >= 1000 and r.imp0 >= 1000 and r.inv0 > 0 then
        v_x := (r.inv / r.imp) / (r.inv0 / r.imp0) - 1;
        if v_x >= 0.20 then
          v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'D2', r.nivel, r.ent, r.nome, 'cpm', 'action',
            case when v_x >= 0.35 then 'high' else 'medium' end, 'CPM ' || interno.pct(v_x) || ' ' || v_onde,
            v_ev || jsonb_build_object('metrica', 'cpm', 'unidade', 'brl', 'atual', r.inv / r.imp * 1000, 'referencia', r.inv0 / r.imp0 * 1000, 'delta', v_x, 'limite', 0.20), v_hoje);
        end if;
      end if;
    end loop;
  end if;

  -- ─── Mês: orçamento (B1 · B2) e metas (G1 · G2 · G3), com as metas do mês ───
  select coalesce(sum(d.investimento), 0), coalesce(sum((d.acoes ->> v_acao)::numeric), 0),
         coalesce(sum((d.valores ->> 'omni_purchase')::numeric), 0), coalesce(sum(d.impressoes), 0), coalesce(sum(d.cliques), 0)
    into v_inv, v_res_mes, v_val, v_imp, v_cli
  from public.midia_dias d
  where d.conexao_id = c.id and d.conta_id = c.conta_id and d.dia between v_mes and v_ontem;
  select coalesce(sum(d.investimento), 0), coalesce(sum((d.acoes ->> v_acao)::numeric), 0), coalesce(sum(d.impressoes), 0)
    into v_inv7, v_res7, v_imp7
  from public.midia_dias d
  where d.conexao_id = c.id and d.conta_id = c.conta_id and d.dia between v_ini7 and v_ontem;

  for m in select * from public.metas where empresa_id = p_empresa and mes = v_mes loop
    v_ev := jsonb_build_object('meta', m.alvo, 'mes', v_mes, 'decorridos', v_decorridos, 'diasNoMes', v_dias_mes);
    if m.metrica = 'spend' and v_decorridos >= 3 then
      v_x := v_inv / v_decorridos * v_dias_mes;  -- projeção do mês no ritmo do mês
      if v_x >= m.alvo * 1.10 then
        v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'B1', 'conta', c.conta_id, coalesce(c.conta_nome, c.conta_id), 'spend', 'action',
          case when v_x >= m.alvo * 1.25 then 'high' else 'medium' end,
          'Investimento projetado ' || interno.pct(v_x / m.alvo - 1) || ' acima do orçamento',
          v_ev || jsonb_build_object('metrica', 'spend', 'unidade', 'brl', 'atual', v_inv, 'projecao', v_x, 'referencia', m.alvo, 'limite', 0.10), v_hoje);
      elsif v_inv < m.alvo * v_frac * 0.80 then
        v_ref := (select alvo from public.metas where empresa_id = p_empresa and mes = v_mes and metrica = 'roas');
        v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'B2', 'conta', c.conta_id, coalesce(c.conta_nome, c.conta_id), 'spend',
          case when v_venda and v_ref is not null and v_inv > 0 and v_val / v_inv >= v_ref then 'opportunity' else 'know' end,
          case when v_venda and v_ref is not null and v_inv > 0 and v_val / v_inv >= v_ref then 'opportunity' else 'info' end,
          'Investimento em ' || round(v_inv / (m.alvo * v_frac) * 100)::int || '% do ritmo do orçamento',
          v_ev || jsonb_build_object('metrica', 'spend', 'unidade', 'brl', 'atual', v_inv, 'esperado', m.alvo * v_frac, 'referencia', m.alvo, 'limite', -0.20), v_hoje);
      end if;
    elsif m.metrica = 'leads' and v_frac >= 0.30 then
      v_ref := m.alvo * v_frac;  -- o esperado até ontem
      if v_res_mes >= m.alvo then
        v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'G3', 'conta', c.conta_id, coalesce(c.conta_nome, c.conta_id), 'leads', 'know', 'info',
          'Meta de ' || lower(v_res) || ' atingida', v_ev || jsonb_build_object('metrica', 'leads', 'unidade', 'int', 'atual', v_res_mes, 'referencia', m.alvo), v_hoje);
      elsif v_res_mes >= v_ref * 1.10 then
        v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'G3', 'conta', c.conta_id, coalesce(c.conta_nome, c.conta_id), 'leads', 'know', 'info',
          v_res || ' ' || interno.pct(v_res_mes / v_ref - 1) || ' acima do ritmo da meta',
          v_ev || jsonb_build_object('metrica', 'leads', 'unidade', 'int', 'atual', v_res_mes, 'esperado', v_ref, 'referencia', m.alvo), v_hoje);
      elsif v_res_mes <= v_ref * 0.90 then
        v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'G1', 'conta', c.conta_id, coalesce(c.conta_nome, c.conta_id), 'leads', 'action',
          case when v_res_mes <= v_ref * 0.80 or v_dias_mes - v_decorridos < 7 then 'high' else 'medium' end,
          v_res || ' ' || interno.pct(v_res_mes / v_ref - 1) || ' abaixo do ritmo da meta',
          v_ev || jsonb_build_object('metrica', 'leads', 'unidade', 'int', 'atual', v_res_mes, 'esperado', v_ref, 'referencia', m.alvo, 'limite', -0.10), v_hoje);
      end if;
    elsif m.metrica in ('roas', 'ctr') and v_frac >= 0.30 then
      v_x := case m.metrica when 'roas' then case when v_inv > 0 and v_venda then v_val / v_inv end
                            else case when v_imp > 0 then v_cli / v_imp * 100 end end;
      if v_x is not null and v_x <= m.alvo * 0.90 then
        v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'G1', 'conta', c.conta_id, coalesce(c.conta_nome, c.conta_id), m.metrica, 'action',
          case when v_x <= m.alvo * 0.80 or v_dias_mes - v_decorridos < 7 then 'high' else 'medium' end,
          case m.metrica when 'roas' then 'ROAS ' || interno.vezes(v_x) || ' abaixo da meta de ' || interno.vezes(m.alvo)
                         else 'CTR ' || interno.pct(v_x / m.alvo - 1) || ' abaixo da meta' end,
          v_ev || jsonb_build_object('metrica', m.metrica, 'unidade', case m.metrica when 'roas' then 'x' else 'pct' end, 'atual', v_x, 'referencia', m.alvo, 'limite', -0.10), v_hoje);
      end if;
    elsif m.metrica in ('cpl', 'cpm') then
      -- Custo: os últimos 7 dias contra o teto (G2).
      v_x := case m.metrica when 'cpl' then case when v_res7 > 0 then v_inv7 / v_res7 end
                            else case when v_imp7 > 0 then v_inv7 / v_imp7 * 1000 end end;
      if v_x is not null and v_x >= m.alvo * 1.15 then
        v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'G2', 'conta', c.conta_id, coalesce(c.conta_nome, c.conta_id), m.metrica, 'action',
          case when v_x >= m.alvo * 1.30 then 'high' else 'medium' end,
          case m.metrica when 'cpl' then v_custo else 'CPM' end || ' ' || interno.pct(v_x / m.alvo - 1) || ' acima da meta',
          v_ev || jsonb_build_object('metrica', m.metrica, 'unidade', 'brl', 'atual', v_x, 'referencia', m.alvo, 'limite', 0.15,
                                     'janela', jsonb_build_object('de', v_ini7, 'ate', v_ontem)), v_hoje);
      end if;
    end if;
  end loop;

  -- O que deixou de valer: variação depois de 7 dias sem disparar; metas, orçamento e qualidade na hora.
  update public.achados a set estado = 'resolvido', resolvido_em = now(),
    historico = a.historico || jsonb_build_array(jsonb_build_object('em', now(), 'texto', 'Resolvido sozinho: a regra deixou de valer'))
  where a.empresa_id = p_empresa and a.estado <> 'resolvido'
    and not ((a.regra || '|' || a.entidade_id || '|' || a.metrica) = any (v_chaves))
    and (a.regra not like 'D%' or a.detectado_em < now() - interval '7 days');
end;
$$;

-- As empresas que já têm conta conectada passam a seguir o que a conta otimiza agora, e os achados ganham o nome novo.
do $$
declare r record;
begin
  for r in select empresa_id from public.conexoes where fonte = 'meta_ads' and conta_id is not null and estado <> 'desconectada' loop
    if interno.ajustar_vocabulario(r.empresa_id) then
      perform interno.detectar(r.empresa_id);
    end if;
  end loop;
end;
$$;
