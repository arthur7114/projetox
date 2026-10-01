-- Testes de metas, regras e achados (supabase/migrations/*_metas_e_achados.sql · PD-083). Continua o estado de
-- fundacao_4_hora.test.sql: a conexão da Norte está ativa, com a conta act_1 e a campanha c1 ("Prospecção BR").
-- Os dias são relativos a hoje: 20 dias da c1 com o investimento dobrando nos últimos 7 (o CPA e o CPM dobram, o ROAS
-- cai pela metade; as conversões ficam iguais).

\set ON_ERROR_STOP 1
set client_min_messages = warning;

create function teste.hoje() returns date language sql stable as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;
create function teste.achado(p_regra text, p_entidade text, p_metrica text) returns public.achados
language sql stable as $$
  select * from public.achados where regra = p_regra and entidade_id = p_entidade and metrica = p_metrica and estado <> 'resolvido'
$$;
grant execute on function teste.hoje(), teste.achado(text, text, text) to authenticated, service_role;

update public.conexoes set estado = 'ativa', fuso = 'America/Sao_Paulo', ultima_sincronizacao_em = now(), falha = null
  where id = teste.valor('conexao_norte')::uuid;
delete from public.midia_dias where conexao_id = teste.valor('conexao_norte')::uuid;
insert into public.midia_dias (conexao_id, conta_id, campanha_id, conjunto_id, anuncio_id, dia, investimento, impressoes, cliques,
                               cliques_no_link, acoes, valores)
select teste.valor('conexao_norte')::uuid, 'act_1', 'c1', 's1', 'a1', teste.hoje() - i,
       case when i <= 7 then 200 else 100 end, 10000, 150, 120, '{"omni_purchase": 2}', '{"omni_purchase": 300}'
from generate_series(1, 20) i;

do $$
begin
  perform interno.detectar(teste.valor('norte')::uuid);
  perform teste.igual((teste.achado('D2', 'c1', 'cpl')).titulo, 'CPA +100% na Prospecção BR', 'D2: CPA da campanha dobrou');
  perform teste.igual((teste.achado('D2', 'c1', 'cpl')).severidade, 'high', 'acima de 35%: alta');
  perform teste.igual((teste.achado('D2', 'c1', 'cpl')).grupo, 'action', 'precisa de ação');
  perform teste.igual((teste.achado('D2', 'act_1', 'cpl')).titulo, 'CPA +100% na conta', 'D2 também na conta');
  perform teste.igual((teste.achado('D1', 'c1', 'roas')).titulo, 'ROAS −50% na Prospecção BR', 'D1: ROAS caiu pela metade');
  perform teste.igual((teste.achado('D2', 'c1', 'cpm')).titulo, 'CPM +100% na Prospecção BR', 'D2: CPM dobrou');
  perform teste.igual((select count(*) from public.achados where regra in ('D1', 'D3') and metrica = 'leads' and estado <> 'resolvido')::int, 0,
    'conversões iguais: nem queda nem alta');
  perform teste.igual(((teste.achado('D2', 'c1', 'cpl')).evidencia ->> 'referencia')::numeric, 50::numeric, 'evidência: CPA de antes');
  -- De novo: o mesmo achado, não outro.
  perform interno.detectar(teste.valor('norte')::uuid);
  perform teste.igual((select count(*) from public.achados where regra = 'D2' and entidade_id = 'c1' and metrica = 'cpl')::int, 1, 'um achado vivo por regra');
end $$;

-- A tela lê com a sessão; quem não é da empresa não lê.
set role authenticated;
select teste.como('arthur');
do $$
declare v jsonb := public.achados_da_empresa(teste.valor('norte')::uuid);
begin
  perform teste.igual((select count(*) from jsonb_array_elements(v) x where x ->> 'regra' = 'D2' and x ->> 'entidadeId' = 'c1')::int, 2,
    'a tela lê os achados da campanha (CPA e CPM)');
  perform teste.espera_erro('insert into public.achados (empresa_id, regra, entidade_nivel, entidade_id, entidade_nome, metrica, grupo, severidade, titulo, evidencia)
    values (gen_random_uuid(), ''D1'', ''conta'', ''x'', ''x'', ''x'', ''action'', ''high'', ''x'', ''{}'')', 'permission denied');
end $$;
select teste.como('carla.dias');
do $$
begin
  perform teste.espera_erro(format($q$ select public.achados_da_empresa(%L) $q$, teste.valor('norte')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.salvar_meta(%L, 'cpl', date_trunc('month', teste.hoje())::date, 60) $q$, teste.valor('norte')), 'sem_permissao');
  -- Membro da Aurora cria meta na Aurora (Q81 A).
  perform public.salvar_meta(teste.valor('aurora')::uuid, 'leads', date_trunc('month', teste.hoje())::date, 120);
  perform teste.igual(public.metas_da_empresa(teste.valor('aurora')::uuid, date_trunc('month', teste.hoje())::date) -> 'metas' -> 0 ->> 'metrica', 'leads',
    'Membro cria meta');
  perform teste.espera_erro(format($q$ select public.salvar_meta(%L, 'receita', date_trunc('month', teste.hoje())::date, 60) $q$, teste.valor('aurora')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.triar_achado(%L, 'resolver') $q$, (teste.achado('D2', 'c1', 'cpl')).id), 'nao_encontrado');
end $$;
reset role;

-- Metas: CPA acima do teto (G2), e some ao excluir a meta.
set role authenticated;
select teste.como('helena');
do $$
declare v_mes date := date_trunc('month', teste.hoje())::date;
begin
  perform public.salvar_meta(teste.valor('norte')::uuid, 'cpl', v_mes, 60);
  perform teste.igual((teste.achado('G2', 'act_1', 'cpl')).titulo, 'CPA +67% acima da meta', 'G2: CPA de 7 dias acima do teto');
  perform public.salvar_meta(teste.valor('norte')::uuid, 'cpl', v_mes, 120);
  perform teste.igual((teste.achado('G2', 'act_1', 'cpl')).id, null::uuid, 'meta mais folgada: G2 resolve na hora');
  perform public.excluir_meta(teste.valor('norte')::uuid, 'cpl', v_mes);
  perform teste.igual(jsonb_array_length(public.metas_da_empresa(teste.valor('norte')::uuid, v_mes) -> 'metas'), 0, 'meta excluída');
end $$;
reset role;

-- Triagem: adiar, decidir, resolver; resolvido com a regra ainda valendo abre outra ocorrência.
set role authenticated;
select teste.como('helena');
do $$
declare v_id uuid := (teste.achado('D2', 'c1', 'cpl')).id;
begin
  perform public.triar_achado(v_id, 'adiar');
  perform teste.igual((select estado from public.achados where id = v_id), 'adiado', 'adiar 7 dias');
  perform teste.igual((select adiado_ate from public.achados where id = v_id), teste.hoje() + 7, 'adiado até daqui a 7 dias');
end $$;
reset role;
do $$
declare v_id uuid := (teste.achado('D2', 'c1', 'cpl')).id;
begin
  perform interno.detectar(teste.valor('norte')::uuid);
  perform teste.igual((select estado from public.achados where id = v_id), 'adiado', 'adiado segue adiado enquanto não vence');
  update public.achados set adiado_ate = teste.hoje() where id = v_id;
  perform interno.detectar(teste.valor('norte')::uuid);
  perform teste.igual((select estado from public.achados where id = v_id), 'aberto', 'adiamento vencido volta a aberto');
end $$;
set role authenticated;
select teste.como('helena');
do $$
declare v_id uuid := (teste.achado('D2', 'c1', 'cpl')).id;
begin
  perform public.triar_achado(v_id, 'decidir', 'Reduzir o orçamento do conjunto Interesses', 'CPA de 7 dias ≤ R$ 60');
  perform teste.igual((select estado from public.achados where id = v_id), 'decidido', 'decisão: em acompanhamento');
  perform teste.igual((select (decisao ->> 'verificarEm')::date from public.achados where id = v_id), teste.hoje() + 7, 'verificar em 7 dias');
  perform teste.igual((select historico -> -1 ->> 'pessoa' from public.achados where id = v_id), 'Helena Prado', 'histórico com quem decidiu');
  perform public.triar_achado(v_id, 'resolver');
  perform teste.igual((select estado from public.achados where id = v_id), 'resolvido', 'resolver');
end $$;
reset role;
do $$
begin
  perform interno.detectar(teste.valor('norte')::uuid);
  perform teste.igual((teste.achado('D2', 'c1', 'cpl')).ocorrencias, 2, 'a regra ainda vale: segunda ocorrência');
end $$;

-- Regra desligada não aparece na tela; religada, volta.
set role authenticated;
select teste.como('helena');
do $$
begin
  perform public.ligar_regra(teste.valor('norte')::uuid, 'D2', false);
  perform teste.igual((select count(*) from jsonb_array_elements(public.achados_da_empresa(teste.valor('norte')::uuid)) x where x ->> 'regra' = 'D2')::int, 0,
    'regra desligada some da tela');
  perform teste.igual(public.metas_da_empresa(teste.valor('norte')::uuid, date_trunc('month', teste.hoje())::date) -> 'regrasDesligadas' ->> 0, 'D2',
    'a tela sabe que está desligada');
  perform public.ligar_regra(teste.valor('norte')::uuid, 'D2', true);
  perform teste.igual((select count(*) > 0 from jsonb_array_elements(public.achados_da_empresa(teste.valor('norte')::uuid)) x where x ->> 'regra' = 'D2'), true,
    'religada, volta');
end $$;
reset role;

-- Qualidade do dado: falha (Q2) abre e resolve na hora; sem sincronizar há mais de 24 h (Q1).
set role service_role;
select teste.como_job();
do $$
begin
  perform public.fonte_falhou(teste.valor('conexao_norte')::uuid, 'hora', false, 'Service temporarily unavailable', now() + interval '1 hour');
  perform teste.igual((teste.achado('Q2', 'meta_ads', 'sincronizacao')).titulo, 'Sincronização da Meta Ads falhando', 'Q2: a falha vira achado');
  perform public.fonte_concluir_rodada(teste.valor('conexao_norte')::uuid, 'hora', teste.hoje() - 2, teste.hoje(), 3, true, now() + interval '50 minutes');
  perform teste.igual((teste.achado('Q2', 'meta_ads', 'sincronizacao')).id, null::uuid, 'voltou a sincronizar: Q2 resolve');
end $$;
reset role;
update public.conexoes set ultima_sincronizacao_em = now() - interval '25 hours' where id = teste.valor('conexao_norte')::uuid;
do $$
begin
  perform interno.detectar(teste.valor('norte')::uuid);
  perform teste.igual((teste.achado('Q1', 'meta_ads', 'sincronizacao')).grupo, 'know', 'Q1: sem sincronizar há 24 h, para saber');
end $$;

\echo 'metas e achados: todos os testes passaram'
