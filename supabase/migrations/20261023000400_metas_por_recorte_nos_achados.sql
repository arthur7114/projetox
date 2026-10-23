-- A meta por recorte vira achado (PD-213 · F3, sexta fatia): a meta de uma métrica padrão num tipo de campanha, e a de
-- uma métrica sua, passam pela detecção como as metas da conta toda, com duas regras próprias:
--
--   G4  fora da meta (Precisa de ação): no que soma no mês, abaixo do ritmo (maior é melhor) ou com a projeção acima do
--       alvo (menor é melhor, como o orçamento); na razão, abaixo da meta (maior é melhor) ou acima do teto (menor é
--       melhor). Lida no mês até ontem, depois de 30% do mês, como a G1.
--   G5  atingida ou acima do ritmo (Para saber), no que soma e é melhor maior.
--
-- O valor vem da mesma leitura dos dashboards (`interno.midia_do_dashboard_com_acoes`, com o tipo e o "nome contém"),
-- então o achado e o cartão de Metas dizem o mesmo número. O achado é da conta (`entidade_nivel` conta); a métrica do
-- achado é `recorte:<id da meta>` (um achado vivo por meta) e a evidência leva o nome da meta (`rotulo`), que a tela
-- mostra. Salvar e excluir a meta rodam a detecção (`20261023000000_metricas_e_metas_por_recorte.sql`), e a meta que
-- sai leva o achado dela para resolvido, como as outras.

/** Os números do mês de um recorte: a soma da leitura por dia, com o tipo de campanha e o "nome contém". */
create function interno.somas_do_recorte(p_empresa uuid, p_de date, p_ate date, p_tipo text, p_nome text)
returns table (inv numeric, res numeric, val numeric, imp numeric, cli numeric, lnk numeric)
language sql stable security definer set search_path = ''
as $$
  select coalesce(sum(x.investimento), 0), coalesce(sum(x.resultado), 0), coalesce(sum(x.valor), 0),
         coalesce(sum(x.impressoes), 0), coalesce(sum(x.cliques), 0), coalesce(sum(x.cliques_no_link), 0)
  from interno.midia_do_dashboard_com_acoes(p_empresa, p_de, p_ate, 'dia', p_nome, false, p_tipo) x
$$;
revoke all on function interno.somas_do_recorte(uuid, date, date, text, text) from public, anon, authenticated;

/** Uma base das métricas suas nas somas do recorte. */
create function interno.base_do_recorte(p_base text, p_inv numeric, p_res numeric, p_val numeric, p_imp numeric, p_cli numeric, p_lnk numeric)
returns numeric
language sql immutable set search_path = ''
as $$
  select case p_base when 'investimento' then p_inv when 'resultados' then p_res when 'receita' then p_val
                     when 'impressoes' then p_imp when 'cliques' then p_cli when 'cliques_no_link' then p_lnk end
$$;

/** Os achados das metas por recorte do mês; devolve as chaves que seguem vivas (para o `interno.detectar`). */
create function interno.detectar_recortes(p_empresa uuid, c public.conexoes, p_mes date, p_ontem date, p_hoje date,
                                          p_dias_mes integer, p_decorridos integer, p_frac numeric, p_res text, p_custo text)
returns text[]
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_chaves text[] := '{}';
  m record;
  s record;
  v_rotulo text;
  v_unidade text;
  v_maior boolean;
  v_cumulativa boolean;
  v_x numeric;
  v_a numeric;
  v_b numeric;
  v_esperado numeric;
  v_proj numeric;
  v_ev jsonb;
  v_chave text;
  v_sev text;
begin
  if p_frac < 0.30 or p_decorridos < 3 then
    return v_chaves;
  end if;
  for m in
    select r.id, r.metrica, r.recorte_tipo, r.alvo, p.nome, p.a, p.operacao, p.b, p.unidade, p.maior_melhor, p.filtro_tipo, p.filtro_nome
    from public.metas_por_recorte r
    left join public.metricas_da_empresa p on p.id = r.metrica_personalizada
    where r.empresa_id = p_empresa and r.mes = p_mes
  loop
    select * into s from interno.somas_do_recorte(p_empresa, p_mes, p_ontem, coalesce(m.filtro_tipo, m.recorte_tipo), m.filtro_nome);
    if m.metrica is null then
      v_rotulo := m.nome;
      v_unidade := m.unidade;
      v_maior := m.maior_melhor;
      v_cumulativa := m.operacao is distinct from 'dividir' and m.unidade in ('int', 'brl');
      v_a := interno.base_do_recorte(m.a, s.inv, s.res, s.val, s.imp, s.cli, s.lnk);
      v_b := case when m.b is not null then interno.base_do_recorte(m.b, s.inv, s.res, s.val, s.imp, s.cli, s.lnk) end;
      v_x := case
        when m.operacao is null then v_a
        when m.operacao = 'subtrair' then v_a - v_b
        when v_b = 0 then null
        when m.unidade = 'pct' then v_a / v_b * 100
        else v_a / v_b end;
    else
      v_rotulo := case m.metrica when 'spend' then 'Orçamento' when 'leads' then p_res when 'cpl' then p_custo
                                 when 'roas' then 'ROAS' when 'ctr' then 'CTR' else 'CPM' end
        || ' · só ' || lower(case m.recorte_tipo when 'leads' then 'Captação de leads' when 'vendas' then 'Vendas'
                                   when 'mensagens' then 'Mensagens' when 'trafego' then 'Tráfego' when 'engajamento' then 'Engajamento'
                                   when 'reconhecimento' then 'Reconhecimento' when 'app' then 'App' else 'Outro' end);
      v_unidade := case m.metrica when 'leads' then 'int' when 'roas' then 'x' when 'ctr' then 'pct' else 'brl' end;
      v_maior := m.metrica in ('leads', 'roas', 'ctr');
      v_cumulativa := m.metrica in ('spend', 'leads');
      v_x := case m.metrica
        when 'spend' then s.inv
        when 'leads' then s.res
        when 'cpl' then case when s.res > 0 then s.inv / s.res end
        when 'roas' then case when s.inv > 0 then s.val / s.inv end
        when 'ctr' then case when s.imp > 0 then s.cli / s.imp * 100 end
        else case when s.imp > 0 then s.inv / s.imp * 1000 end end;
    end if;
    continue when v_x is null;

    v_chave := 'recorte:' || m.id;
    v_ev := jsonb_build_object('meta', m.alvo, 'referencia', m.alvo, 'atual', v_x, 'unidade', v_unidade, 'rotulo', v_rotulo,
                               'recorte', coalesce(m.filtro_tipo, m.recorte_tipo), 'mes', p_mes, 'decorridos', p_decorridos,
                               'diasNoMes', p_dias_mes, 'metaPorRecorte', m.id);
    if v_cumulativa and v_maior then
      v_esperado := m.alvo * p_frac;
      v_ev := v_ev || jsonb_build_object('esperado', v_esperado);
      if v_x >= m.alvo then
        v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'G5', 'conta', c.conta_id, coalesce(c.conta_nome, c.conta_id), v_chave, 'know', 'info',
          'Meta de ' || v_rotulo || ' atingida', v_ev, p_hoje);
      elsif v_esperado > 0 and v_x >= v_esperado * 1.10 then
        v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'G5', 'conta', c.conta_id, coalesce(c.conta_nome, c.conta_id), v_chave, 'know', 'info',
          v_rotulo || ' ' || interno.pct(v_x / v_esperado - 1) || ' acima do ritmo da meta', v_ev, p_hoje);
      elsif v_esperado > 0 and v_x <= v_esperado * 0.90 then
        v_sev := case when v_x <= v_esperado * 0.80 or p_dias_mes - p_decorridos < 7 then 'high' else 'medium' end;
        v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'G4', 'conta', c.conta_id, coalesce(c.conta_nome, c.conta_id), v_chave, 'action', v_sev,
          v_rotulo || ' ' || interno.pct(v_x / v_esperado - 1) || ' abaixo do ritmo da meta', v_ev || jsonb_build_object('limite', -0.10), p_hoje);
      end if;
    elsif v_cumulativa then
      -- Menor é melhor no que soma (o orçamento de um tipo de campanha): a projeção do mês contra o teto.
      v_proj := v_x / p_decorridos * p_dias_mes;
      if v_proj >= m.alvo * 1.10 then
        v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'G4', 'conta', c.conta_id, coalesce(c.conta_nome, c.conta_id), v_chave, 'action',
          case when v_proj >= m.alvo * 1.25 then 'high' else 'medium' end,
          v_rotulo || ' projetado ' || interno.pct(v_proj / m.alvo - 1) || ' acima da meta', v_ev || jsonb_build_object('projecao', v_proj, 'limite', 0.10), p_hoje);
      end if;
    elsif v_maior then
      if v_x <= m.alvo * 0.90 then
        v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'G4', 'conta', c.conta_id, coalesce(c.conta_nome, c.conta_id), v_chave, 'action',
          case when v_x <= m.alvo * 0.80 or p_dias_mes - p_decorridos < 7 then 'high' else 'medium' end,
          v_rotulo || ' ' || interno.pct(v_x / m.alvo - 1) || ' abaixo da meta', v_ev || jsonb_build_object('limite', -0.10), p_hoje);
      end if;
    elsif v_x >= m.alvo * 1.15 then
      v_chaves := v_chaves || interno.registrar_achado(p_empresa, 'G4', 'conta', c.conta_id, coalesce(c.conta_nome, c.conta_id), v_chave, 'action',
        case when v_x >= m.alvo * 1.30 then 'high' else 'medium' end,
        v_rotulo || ' ' || interno.pct(v_x / m.alvo - 1) || ' acima da meta', v_ev || jsonb_build_object('limite', 0.15), p_hoje);
    end if;
  end loop;
  return v_chaves;
end;
$$;
revoke all on function interno.detectar_recortes(uuid, public.conexoes, date, date, date, integer, integer, numeric, text, text) from public, anon, authenticated;

-- ─── A detecção chama as metas por recorte antes de resolver o que deixou de valer ──────────────────────────────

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

  -- As metas por recorte e as das métricas suas (PD-213 · G4 · G5).
  v_chaves := v_chaves || interno.detectar_recortes(p_empresa, c, v_mes, v_ontem, v_hoje, v_dias_mes, v_decorridos, v_frac, v_res, v_custo);

  -- O que deixou de valer: variação depois de 7 dias sem disparar; metas, orçamento e qualidade na hora.
  update public.achados a set estado = 'resolvido', resolvido_em = now(),
    historico = a.historico || jsonb_build_array(jsonb_build_object('em', now(), 'texto', 'Resolvido sozinho: a regra deixou de valer'))
  where a.empresa_id = p_empresa and a.estado <> 'resolvido'
    and not ((a.regra || '|' || a.entidade_id || '|' || a.metrica) = any (v_chaves))
    and (a.regra not like 'D%' or a.detectado_em < now() - interval '7 days');
end;
$$;
