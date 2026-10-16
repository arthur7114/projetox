-- Testes da leitura das métricas (supabase/migrations/*_leitura.sql). Continua o estado de fundacao_2_fontes.test.sql:
-- a Norte tem a conexão da Meta (desconectada, os dados ficam) com a conta act_1, a campanha c1 (renomeada para
-- "Prospecção BR") e dois dias: 28 set (R$ 120,50 · 4 compras · R$ 890,10) e 29 set (R$ 101 · sem compra).

\set ON_ERROR_STOP 1
set client_min_messages = warning;

set role authenticated;
select teste.como('arthur');
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
begin
  perform teste.igual((select count(*) from public.midia_dias_da_empresa(v_norte, '2026-09-01', '2026-09-30'))::int, 2, 'um dia por linha');
  perform teste.igual((select sum(investimento) from public.midia_dias_da_empresa(v_norte, '2026-09-01', '2026-09-30')), 221.50::numeric, 'investimento do período');
  perform teste.igual((select resultado from public.midia_dias_da_empresa(v_norte, '2026-09-01', '2026-09-30') where dia = '2026-09-28'), 4::numeric,
    'resultado de quem vende: compras de todos os canais');
  perform teste.igual((select valor from public.midia_dias_da_empresa(v_norte, '2026-09-01', '2026-09-30') where dia = '2026-09-28'), 890.1::numeric, 'valor das compras');
  perform teste.igual((select count(*) from public.midia_dias_da_empresa(v_norte, '2026-09-29', '2026-09-30'))::int, 1, 'só os dias do período');
  perform teste.igual((select count(*) from public.midia_dias_da_empresa(v_norte, '2026-09-01', '2026-09-30', 'outra'))::int, 0, 'filtro por campanha');

  perform teste.igual((select nome || ' ' || investimento || ' ' || resultado from public.midia_por_entidade(v_norte, '2026-09-01', '2026-09-30', 'campanha')),
    'Prospecção BR 221.50 4', 'por campanha, com o nome');
  perform teste.igual((select id from public.midia_por_entidade(v_norte, '2026-09-01', '2026-09-30', 'conjunto', 'c1')), 's1', 'conjuntos da campanha');
  perform teste.igual((select pai from public.midia_por_entidade(v_norte, '2026-09-01', '2026-09-30', 'anuncio', 's1')), 's1', 'anúncios do conjunto');
  perform teste.igual((select count(*) from public.midia_por_entidade(v_norte, '2026-09-01', '2026-09-30', 'conjunto', 'outra'))::int, 0, 'pai sem filhos');
  perform teste.igual((select nome || ' ' || investimento from public.midia_por_entidade(v_norte, '2026-09-01', '2026-09-30', 'campanha', null, 'c9')),
    'Black Friday 2025 0', 'campanha sem dia no período, pedida pelo id');
  perform teste.espera_erro(format($q$ select * from public.midia_por_entidade(%L, '2026-09-01', '2026-09-30', 'plataforma') $q$, v_norte), 'dados_invalidos');
end $$;
reset role;

-- Quem capta: o resultado é `lead` (a Norte não tem lead nenhum).
update public.empresas set vocabulario = 'lead' where id = teste.valor('norte')::uuid;
set role authenticated;
select teste.como('arthur');
do $$
begin
  perform teste.igual((select sum(resultado) from public.midia_dias_da_empresa(teste.valor('norte')::uuid, '2026-09-01', '2026-09-30')), 0::numeric,
    'resultado de quem capta: lead');
end $$;
reset role;
update public.empresas set vocabulario = 'venda' where id = teste.valor('norte')::uuid;

-- Isolamento: quem não é da Norte não lê nada dela.
set role authenticated;
select teste.como('carla.dias');
do $$
begin
  perform teste.espera_erro(format($q$ select * from public.midia_dias_da_empresa(%L, '2026-09-01', '2026-09-30') $q$, teste.valor('norte')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select * from public.midia_por_entidade(%L, '2026-09-01', '2026-09-30', 'campanha') $q$, teste.valor('norte')), 'sem_permissao');
end $$;
select teste.como('fora');
do $$
begin
  perform teste.espera_erro(format($q$ select * from public.midia_dias_da_empresa(%L, '2026-09-01', '2026-09-30') $q$, teste.valor('norte')), 'sem_permissao');
end $$;
reset role;

\echo 'leitura: todos os testes passaram'
