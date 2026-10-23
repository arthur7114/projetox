-- Testes da meta por recorte nos achados (supabase/migrations/*_metas_por_recorte_nos_achados.sql · PD-213 · G4 · G5).
-- Usa só entidades próprias: Dona cria o espaço (Administradora). O mês vai de dia 1 até ontem; antes de 30% do mês, a
-- regra não lê (como a G1) e o teste confere que nada abre.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

insert into auth.users (email, raw_user_meta_data, email_confirmed_at) values
  ('rec.dona@recorte.test', '{"nome": "Dona do Recorte", "termos_versao": "2026-09"}', now());

set role authenticated;
select teste.como('rec.dona');
select teste.guarda('rec_empresa', public.criar_espaco('Loja do Recorte', 'Varejo', 'venda')::text);
reset role;

-- Duas campanhas (vendas e captação, pelo objetivo), todo dia do mês até ontem.
insert into public.conexoes (empresa_id, fonte, estado, conta_id, conta_nome, moeda, fuso, sincronizada_ate, ultima_sincronizacao_em, proxima_sincronizacao_em)
values (teste.valor('rec_empresa')::uuid, 'meta_ads', 'ativa', 'act_rec', 'Conta Recorte', 'BRL', 'America/Sao_Paulo',
        (now() at time zone 'America/Sao_Paulo')::date - 1, now(), now() + interval '1 hour');
select teste.guarda('rec_conexao', (select id::text from public.conexoes where empresa_id = teste.valor('rec_empresa')::uuid));
insert into public.midia_entidades (conexao_id, conta_id, nivel, id_externo, pai_externo, nome, status, objetivo) values
  (teste.valor('rec_conexao')::uuid, 'act_rec', 'campanha', 'rc1', null, 'Vendas Catálogo', 'ACTIVE', 'OUTCOME_SALES'),
  (teste.valor('rec_conexao')::uuid, 'act_rec', 'campanha', 'rc2', null, 'Captação Q4', 'ACTIVE', 'OUTCOME_LEADS');
insert into public.midia_dias (conexao_id, conta_id, campanha_id, conjunto_id, anuncio_id, dia, investimento, impressoes, cliques, cliques_no_link, acoes, valores)
select teste.valor('rec_conexao')::uuid, 'act_rec', x.c, 's' || x.c, 'a' || x.c, d::date, x.inv, 1000, 20, 10, x.acoes::jsonb, '{"omni_purchase": 300}'::jsonb
from (values ('rc1', 100, '{"omni_purchase": 1}'), ('rc2', 50, '{"lead": 5}')) as x(c, inv, acoes),
     generate_series(date_trunc('month', (now() at time zone 'America/Sao_Paulo'))::date, (now() at time zone 'America/Sao_Paulo')::date - 1, interval '1 day') d;

set role authenticated;
select teste.como('rec.dona');
do $$
declare
  v_empresa uuid := teste.valor('rec_empresa')::uuid;
  v_mes date := date_trunc('month', now() at time zone 'America/Sao_Paulo')::date;
  v_ontem date := (now() at time zone 'America/Sao_Paulo')::date - 1;
  v_dias integer := extract(day from (date_trunc('month', now() at time zone 'America/Sao_Paulo') + interval '1 month' - interval '1 day'))::integer;
  v_le boolean;
  v_metrica uuid;
  v_conv uuid;
  v_orc uuid;
  v_inv uuid;
begin
  v_le := (v_ontem - v_mes + 1) >= 3 and (v_ontem - v_mes + 1)::numeric / v_dias >= 0.30;
  -- Conversões só das campanhas de vendas, bem acima do que dá: abaixo do ritmo (G4).
  v_conv := public.salvar_meta_por_recorte(v_empresa, v_mes, 'leads', null, 'vendas', 1000);
  -- Orçamento só da captação, bem abaixo do que se gasta: a projeção passa do teto (G4).
  v_orc := public.salvar_meta_por_recorte(v_empresa, v_mes, 'spend', null, 'leads', 10);
  -- Uma métrica sua (o investimento das campanhas de vendas), já atingida (G5).
  v_metrica := (public.salvar_metrica_da_empresa(v_empresa, null, '{"nome": "Investimento de vendas", "a": "investimento", "unidade": "brl", "maiorMelhor": true, "filtroTipo": "vendas"}') ->> 'id')::uuid;
  v_inv := public.salvar_meta_por_recorte(v_empresa, v_mes, null, v_metrica, null, 1);
  perform teste.guarda('rec_conv', v_conv::text);

  if v_le then
    perform teste.igual((select regra || ' ' || grupo from public.achados where empresa_id = v_empresa and metrica = 'recorte:' || v_conv and estado <> 'resolvido'),
      'G4 action', 'conversões de vendas abaixo do ritmo: Precisa de ação');
    perform teste.igual((select evidencia ->> 'rotulo' from public.achados where empresa_id = v_empresa and metrica = 'recorte:' || v_conv and estado <> 'resolvido'),
      'Conversões · só vendas', 'a evidência leva o nome da meta');
    perform teste.igual((select (evidencia ->> 'atual')::numeric from public.achados where empresa_id = v_empresa and metrica = 'recorte:' || v_conv and estado <> 'resolvido'),
      (v_ontem - v_mes + 1)::numeric, 'o valor só das campanhas de vendas (uma conversão por dia)');
    perform teste.igual((select titulo from public.achados where empresa_id = v_empresa and metrica = 'recorte:' || v_orc and estado <> 'resolvido') like 'Orçamento · só captação de leads projetado %',
      true, 'o orçamento da captação projetado acima da meta');
    perform teste.igual((select regra || ' ' || titulo from public.achados where empresa_id = v_empresa and metrica = 'recorte:' || v_inv and estado <> 'resolvido'),
      'G5 Meta de Investimento de vendas atingida', 'a métrica sua atingida: Para saber');
    -- A meta que sai leva o achado para resolvido.
    perform public.excluir_meta_por_recorte(v_empresa, v_conv);
    perform teste.igual((select estado from public.achados where empresa_id = v_empresa and metrica = 'recorte:' || v_conv), 'resolvido', 'excluir a meta resolve o achado');
    perform teste.igual((select count(*) from public.achados where empresa_id = v_empresa and metrica like 'recorte:%' and estado <> 'resolvido')::integer, 2, 'as outras seguem');
  else
    perform teste.igual((select count(*) from public.achados where empresa_id = v_empresa and metrica like 'recorte:%')::integer, 0, 'antes de 30% do mês, nada abre');
  end if;
  -- As metas da conta toda seguem com as regras de sempre: nenhuma G1 a G3 por causa do recorte.
  perform teste.igual((select count(*) from public.achados where empresa_id = v_empresa and regra in ('G1', 'G2', 'G3'))::integer, 0, 'sem meta da conta toda, nenhuma G1 a G3');
end $$;
reset role;

\echo 'metas por recorte nos achados: todos os testes passaram'
