-- Metas, regras de detecção e achados da empresa real (fase 3 do ADR-002 · PD-083).
--
--   metas              uma por métrica e mês (PD-054), editada por Administrador e Membro (Q81 A)
--   regras_desligadas  as regras que a empresa desligou (PD-020: o produto controla limites e janelas)
--   achados            o que as regras encontraram, com o ciclo da triagem: aberto → visto · adiado · decidido → resolvido
--   interno.detectar   as regras que a Meta Ads sustenta (Q82 A · docs/product/detection-rules.md), em SQL, perto do
--                      dado (PD-082); roda no fim de cada sincronização, numa falha e quando meta ou regra muda
--
-- Métricas pelos ids do Início: spend (investimento/orçamento) · leads (o resultado: conversões ou leads, PD-048) ·
-- cpl (custo por resultado: CPA ou CPL) · roas · ctr · cpm. Os limites são os PROVISIONAL DEFAULTS de detection-rules.

create table public.metas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  metrica text not null check (metrica in ('spend', 'leads', 'cpl', 'roas', 'ctr', 'cpm')),
  mes date not null check (extract(day from mes) = 1),
  alvo numeric not null check (alvo > 0),
  criada_por uuid references public.pessoas (id) on delete set null,
  criada_em timestamptz not null default now(),
  atualizada_em timestamptz not null default now(),
  unique (empresa_id, metrica, mes)
);

create table public.regras_desligadas (
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  regra text not null check (regra in ('G1', 'G2', 'G3', 'D1', 'D2', 'D3', 'B1', 'B2', 'Q1', 'Q2', 'Q3')),
  desligada_por uuid references public.pessoas (id) on delete set null,
  desligada_em timestamptz not null default now(),
  primary key (empresa_id, regra)
);

create table public.achados (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  regra text not null,
  entidade_nivel text not null check (entidade_nivel in ('conta', 'campanha', 'fonte')),
  entidade_id text not null,
  entidade_nome text not null,
  metrica text not null,
  grupo text not null check (grupo in ('action', 'know', 'opportunity')),
  severidade text not null check (severidade in ('high', 'medium', 'info', 'opportunity')),
  titulo text not null,
  -- Números da detecção: atual, referência, limite, unidade, janelas. A tela formata.
  evidencia jsonb not null,
  estado text not null default 'aberto' check (estado in ('aberto', 'visto', 'adiado', 'decidido', 'resolvido')),
  adiado_ate date,
  decisao jsonb,
  historico jsonb not null default '[]'::jsonb,
  ocorrencias integer not null default 1,
  aberto_em timestamptz not null default now(),
  detectado_em timestamptz not null default now(),
  resolvido_em timestamptz
);
-- Um achado vivo por regra, entidade e métrica (detection-rules › Dedupe); resolvido, a próxima vez abre outro.
create unique index achados_um_vivo on public.achados (empresa_id, regra, entidade_id, metrica) where estado <> 'resolvido';
create index achados_da_empresa on public.achados (empresa_id, estado);

alter table public.metas enable row level security;
alter table public.regras_desligadas enable row level security;
alter table public.achados enable row level security;
revoke all on public.metas, public.regras_desligadas, public.achados from anon, authenticated;
grant select on public.metas, public.regras_desligadas, public.achados to authenticated;
create policy metas_leitura on public.metas for select to authenticated using (interno.e_membro(empresa_id));
create policy regras_leitura on public.regras_desligadas for select to authenticated using (interno.e_membro(empresa_id));
create policy achados_leitura on public.achados for select to authenticated using (interno.e_membro(empresa_id));

-- ─── Motor de detecção ────────────────────────────────────────────────────────────────────────────────────────

/** "+38%" · "−24%" (o menos tipográfico, como nas telas). */
create function interno.pct(p numeric) returns text
language sql immutable set search_path = ''
as $$ select case when p > 0 then '+' when p < 0 then '−' else '' end || round(abs(p) * 100)::int || '%' $$;

/** "3,2x". */
create function interno.vezes(p numeric) returns text
language sql immutable set search_path = ''
as $$ select replace(to_char(round(p, 1), 'FM999990.0'), '.', ',') || 'x' $$;

-- Abre o achado ou atualiza o vivo da mesma regra, entidade e métrica. Adiado que venceu volta a aberto. Devolve a
-- chave, para o fim da detecção resolver o que deixou de valer.
create function interno.registrar_achado(
  p_empresa uuid, p_regra text, p_nivel text, p_entidade text, p_nome text, p_metrica text,
  p_grupo text, p_severidade text, p_titulo text, p_evidencia jsonb, p_hoje date
) returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  select a.id into v_id from public.achados a
  where a.empresa_id = p_empresa and a.regra = p_regra and a.entidade_id = p_entidade and a.metrica = p_metrica
    and a.estado <> 'resolvido';
  if v_id is null then
    insert into public.achados (empresa_id, regra, entidade_nivel, entidade_id, entidade_nome, metrica, grupo, severidade,
                                titulo, evidencia, ocorrencias, historico)
    values (p_empresa, p_regra, p_nivel, p_entidade, p_nome, p_metrica, p_grupo, p_severidade, p_titulo, p_evidencia,
            1 + (select count(*) from public.achados r
                 where r.empresa_id = p_empresa and r.regra = p_regra and r.entidade_id = p_entidade and r.metrica = p_metrica
                   and r.estado = 'resolvido' and r.resolvido_em > now() - interval '30 days'),
            jsonb_build_array(jsonb_build_object('em', now(), 'texto', 'Detectado')));
  else
    update public.achados a set
      entidade_nome = p_nome, grupo = p_grupo, severidade = p_severidade, titulo = p_titulo, evidencia = p_evidencia,
      detectado_em = now(),
      estado = case when a.estado = 'adiado' and a.adiado_ate <= p_hoje then 'aberto' else a.estado end,
      adiado_ate = case when a.estado = 'adiado' and a.adiado_ate <= p_hoje then null else a.adiado_ate end
    where a.id = v_id;
  end if;
  return p_regra || '|' || p_entidade || '|' || p_metrica;
end;
$$;

create function interno.detectar(p_empresa uuid) returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  c public.conexoes;
  v_venda boolean;
  v_acao text;
  v_res text;   -- "Conversões" · "Leads"
  v_custo text; -- "CPA" · "CPL"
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
  v_res := case when v_venda then 'Conversões' else 'Leads' end;
  v_custo := case when v_venda then 'CPA' else 'CPL' end;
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

-- A detecção roda no fim de cada rodada concluída e quando a rodada falha (Q2).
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
    perform interno.detectar(v_empresa);
  end if;
end;
$$;

create or replace function public.fonte_falhou(p_conexao uuid, p_tipo text, p_expirada boolean, p_mensagem text, p_proxima timestamptz)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_empresa uuid;
begin
  update public.conexoes set
    estado = case when p_expirada then 'autorizacao_expirada'
                  when estado = 'primeira_sincronizacao' then estado
                  else 'erro' end,
    falha = jsonb_build_object('expirada', p_expirada, 'mensagem', left(p_mensagem, 500), 'em', now(),
                               'novaTentativa', case when p_expirada then null else p_proxima end),
    proxima_sincronizacao_em = case when p_expirada then null else p_proxima end,
    atualizada_em = now()
  where id = p_conexao and estado <> 'desconectada'
  returning empresa_id into v_empresa;
  insert into public.sincronizacoes (conexao_id, tipo, fim, estado, erro) values (p_conexao, p_tipo, now(), 'erro', left(p_mensagem, 500));
  if v_empresa is not null then
    perform interno.detectar(v_empresa);
  end if;
end;
$$;

-- ─── Funções da tela (sessão da pessoa) ───────────────────────────────────────────────────────────────────────

create function public.metas_da_empresa(p_empresa uuid, p_mes date)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'mes', p_mes,
    'metas', coalesce((select jsonb_agg(jsonb_build_object('metrica', m.metrica, 'alvo', m.alvo, 'atualizadaEm', m.atualizada_em) order by m.criada_em)
                       from public.metas m where m.empresa_id = p_empresa and m.mes = p_mes), '[]'::jsonb),
    'regrasDesligadas', coalesce((select jsonb_agg(r.regra order by r.regra) from public.regras_desligadas r where r.empresa_id = p_empresa), '[]'::jsonb)
  );
end;
$$;

-- Administrador e Membro (Q81 A): meta é uso do produto, não configuração da empresa.
create function public.salvar_meta(p_empresa uuid, p_metrica text, p_mes date, p_alvo numeric)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_metrica not in ('spend', 'leads', 'cpl', 'roas', 'ctr', 'cpm') or p_alvo is null or p_alvo <= 0 or extract(day from p_mes) <> 1 then
    raise exception 'dados_invalidos';
  end if;
  insert into public.metas (empresa_id, metrica, mes, alvo, criada_por)
    values (p_empresa, p_metrica, p_mes, p_alvo, (select auth.uid()))
    on conflict (empresa_id, metrica, mes) do update set alvo = excluded.alvo, atualizada_em = now();
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'meta.salva',
    jsonb_build_object('metrica', p_metrica, 'mes', p_mes, 'alvo', p_alvo));
  perform interno.detectar(p_empresa);
end;
$$;

create function public.excluir_meta(p_empresa uuid, p_metrica text, p_mes date)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  delete from public.metas where empresa_id = p_empresa and metrica = p_metrica and mes = p_mes;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'meta.excluida',
    jsonb_build_object('metrica', p_metrica, 'mes', p_mes));
  perform interno.detectar(p_empresa);
end;
$$;

create function public.ligar_regra(p_empresa uuid, p_regra text, p_ligada boolean)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_regra not in ('G1', 'G2', 'G3', 'D1', 'D2', 'D3', 'B1', 'B2', 'Q1', 'Q2', 'Q3') then
    raise exception 'dados_invalidos';
  end if;
  if p_ligada then
    delete from public.regras_desligadas where empresa_id = p_empresa and regra = p_regra;
  else
    insert into public.regras_desligadas (empresa_id, regra, desligada_por) values (p_empresa, p_regra, (select auth.uid()))
      on conflict do nothing;
  end if;
end;
$$;

-- Achados vivos e os resolvidos dos últimos 30 dias; regra desligada não aparece (e volta ao religar).
create function public.achados_da_empresa(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', a.id, 'regra', a.regra, 'nivel', a.entidade_nivel, 'entidadeId', a.entidade_id, 'entidade', a.entidade_nome,
      'metrica', a.metrica, 'grupo', a.grupo, 'severidade', a.severidade, 'titulo', a.titulo, 'evidencia', a.evidencia,
      'estado', a.estado, 'adiadoAte', a.adiado_ate, 'decisao', a.decisao, 'historico', a.historico,
      'ocorrencias', a.ocorrencias, 'abertoEm', a.aberto_em, 'detectadoEm', a.detectado_em, 'resolvidoEm', a.resolvido_em
    ) order by a.aberto_em desc)
    from public.achados a
    where a.empresa_id = p_empresa
      and (a.estado <> 'resolvido' or a.resolvido_em > now() - interval '30 days')
      and not exists (select 1 from public.regras_desligadas r where r.empresa_id = p_empresa and r.regra = a.regra)
  ), '[]'::jsonb);
end;
$$;

-- Triagem (PD-031 · contrato 04): visto · adiar 7 dias · resolver · reabrir · decidir (em acompanhamento, verificar em 7
-- dias). Administrador e Membro, como as metas.
create function public.triar_achado(p_achado uuid, p_acao text, p_texto text default null, p_criterio text default null)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  a public.achados;
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_texto text;
begin
  select * into a from public.achados where id = p_achado;
  if a.id is null or not interno.e_membro(a.empresa_id) then
    raise exception 'nao_encontrado';
  end if;
  if p_acao not in ('visto', 'adiar', 'resolver', 'reabrir', 'decidir') then
    raise exception 'dados_invalidos';
  end if;
  if p_acao = 'reabrir' and a.estado = 'resolvido'
     and exists (select 1 from public.achados o where o.empresa_id = a.empresa_id and o.regra = a.regra
                   and o.entidade_id = a.entidade_id and o.metrica = a.metrica and o.estado <> 'resolvido') then
    raise exception 'ja_aberto';
  end if;
  v_texto := case p_acao
    when 'visto' then 'Marcado como visto'
    when 'adiar' then 'Adiado até ' || to_char(v_hoje + 7, 'DD/MM')
    when 'resolver' then 'Resolvido'
    when 'reabrir' then 'Reaberto'
    else 'Decisão: ' || left(coalesce(nullif(btrim(p_texto), ''), 'sem texto'), 300)
  end;
  update public.achados set
    estado = case p_acao when 'visto' then 'visto' when 'adiar' then 'adiado' when 'resolver' then 'resolvido'
                         when 'reabrir' then 'aberto' else 'decidido' end,
    adiado_ate = case when p_acao = 'adiar' then v_hoje + 7 end,
    resolvido_em = case when p_acao = 'resolver' then now() end,
    decisao = case when p_acao = 'decidir'
                   then jsonb_build_object('texto', left(coalesce(nullif(btrim(p_texto), ''), ''), 300), 'criterio', left(p_criterio, 300),
                                           'verificarEm', v_hoje + 7, 'em', now())
                   when p_acao = 'reabrir' then null else decisao end,
    historico = historico || jsonb_build_array(jsonb_build_object('em', now(), 'texto', v_texto,
                  'pessoa', (select p.nome from public.pessoas p where p.id = (select auth.uid()))))
  where id = p_achado;
end;
$$;

revoke all on function interno.pct(numeric), interno.vezes(numeric),
  interno.registrar_achado(uuid, text, text, text, text, text, text, text, text, jsonb, date), interno.detectar(uuid)
from public, anon, authenticated;
revoke all on function public.metas_da_empresa(uuid, date), public.salvar_meta(uuid, text, date, numeric),
  public.excluir_meta(uuid, text, date), public.ligar_regra(uuid, text, boolean), public.achados_da_empresa(uuid),
  public.triar_achado(uuid, text, text, text)
from public, anon;
grant execute on function public.metas_da_empresa(uuid, date), public.salvar_meta(uuid, text, date, numeric),
  public.excluir_meta(uuid, text, date), public.ligar_regra(uuid, text, boolean), public.achados_da_empresa(uuid),
  public.triar_achado(uuid, text, text, text)
to authenticated;
