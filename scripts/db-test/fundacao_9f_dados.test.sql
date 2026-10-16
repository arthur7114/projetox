-- Testes da série por status e do "visto" da triagem (supabase/migrations/*_dados.sql). Continua o estado das suítes
-- anteriores: a Norte tem a conexão da Meta Ads; Carla Dias é só da Aurora. A suíte grava as próprias campanhas, dias
-- (em datas longe das outras suítes) e achados, e apaga tudo no fim.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

insert into public.midia_entidades (conexao_id, conta_id, nivel, id_externo, pai_externo, nome, status, atualizada_em)
select c.id, c.conta_id, x.nivel, x.id, null, x.nome, x.status, now()
from public.conexoes c,
     (values ('campanha', 'c9f_ativa', 'Ativa 9f', 'ACTIVE'), ('campanha', 'c9f_pausada', 'Pausada 9f', 'PAUSED')) as x(nivel, id, nome, status)
where c.id = teste.valor('conexao_norte')::uuid;

insert into public.midia_dias (conexao_id, conta_id, campanha_id, conjunto_id, anuncio_id, dia, investimento, impressoes, cliques,
                               cliques_no_link, acoes, valores)
select c.id, c.conta_id, x.campanha, x.campanha || '_s', x.campanha || '_a', x.dia::date, x.investimento, 1000, 10, 8,
       '{"omni_purchase": 1}', '{"omni_purchase": 50}'
from public.conexoes c,
     (values ('c9f_ativa', '2030-01-10', 100), ('c9f_ativa', '2030-01-11', 110), ('c9f_pausada', '2030-01-10', 7),
             ('c9f_sem_status', '2030-01-11', 3)) as x(campanha, dia, investimento)
where c.id = teste.valor('conexao_norte')::uuid;

set role authenticated;
select teste.como('arthur');
do $$
declare
  v_norte uuid := teste.valor('norte')::uuid;
begin
  perform teste.igual((select sum(investimento) from public.midia_dias_por_status(v_norte, '2030-01-01', '2030-01-31', true)), 210::numeric,
    'ativas: só as campanhas ACTIVE');
  perform teste.igual((select count(*) from public.midia_dias_por_status(v_norte, '2030-01-01', '2030-01-31', true))::int, 2, 'um dia por linha');
  perform teste.igual((select sum(investimento) from public.midia_dias_por_status(v_norte, '2030-01-01', '2030-01-31', false)), 10::numeric,
    'pausadas e encerradas: a pausada e a campanha sem status');
  perform teste.igual((select resultado from public.midia_dias_por_status(v_norte, '2030-01-10', '2030-01-10', true)), 1::numeric,
    'resultado no vocabulário da empresa');
  perform teste.igual((select count(*) from public.midia_dias_por_status(v_norte, '2030-01-12', '2030-01-31', true))::int, 0, 'só os dias do período');
  perform teste.espera_erro(format($q$ select * from public.midia_dias_por_status(%L, '2030-01-01', '2030-01-31', null) $q$, v_norte), 'dados_invalidos');
end $$;

-- Isolamento: quem não é da Norte não lê nada dela.
select teste.como('carla.dias');
do $$
begin
  perform teste.espera_erro(format($q$ select * from public.midia_dias_por_status(%L, '2030-01-01', '2030-01-31', true) $q$, teste.valor('norte')), 'sem_permissao');
end $$;
select teste.como('fora');
do $$
begin
  perform teste.espera_erro(format($q$ select * from public.midia_dias_por_status(%L, '2030-01-01', '2030-01-31', true) $q$, teste.valor('norte')), 'sem_permissao');
end $$;
reset role;

-- "Visto" só muda achado aberto: o pedido que a tela manda ao abrir não desfaz um "Adiar" que chegou antes dele.
insert into public.achados (empresa_id, regra, entidade_nivel, entidade_id, entidade_nome, metrica, grupo, severidade, titulo, evidencia)
select teste.valor('norte')::uuid, 'D2', 'campanha', x.id, x.id, 'cpl', 'action', 'high', 'CPA +40% na ' || x.id, '{}'::jsonb
from (values ('c9f_aberto'), ('c9f_adiado')) as x(id);

set role authenticated;
select teste.como('arthur');
do $$
declare
  v_aberto uuid := (select id from public.achados where entidade_id = 'c9f_aberto');
  v_adiado uuid := (select id from public.achados where entidade_id = 'c9f_adiado');
begin
  perform public.triar_achado(v_aberto, 'visto');
  perform teste.igual((select estado from public.achados where id = v_aberto), 'visto', 'aberto vira visto');
  perform public.triar_achado(v_aberto, 'visto');
  perform teste.igual((select jsonb_array_length(historico) from public.achados where id = v_aberto), 1, 'visto de novo não repete o histórico');
  perform public.triar_achado(v_adiado, 'adiar');
  perform public.triar_achado(v_adiado, 'visto');
  perform teste.igual((select estado from public.achados where id = v_adiado), 'adiado', 'visto depois de adiar: segue adiado');
  perform teste.igual((select historico -> -1 ->> 'texto' from public.achados where id = v_adiado) like 'Adiado até %', true,
    'o histórico termina no adiamento');
  perform public.triar_achado(v_adiado, 'resolver');
  perform public.triar_achado(v_adiado, 'visto');
  perform teste.igual((select estado from public.achados where id = v_adiado), 'resolvido', 'visto depois de resolver: segue resolvido');
  perform teste.espera_erro(format($q$ select public.triar_achado(%L, 'olhar') $q$, v_aberto), 'dados_invalidos');
end $$;
select teste.como('carla.dias');
do $$
begin
  perform teste.espera_erro(format($q$ select public.triar_achado(%L, 'visto') $q$, (select id from public.achados where entidade_id = 'c9f_aberto')),
    'nao_encontrado');
end $$;
reset role;

delete from public.achados where empresa_id = teste.valor('norte')::uuid and entidade_id like 'c9f%';
delete from public.midia_dias where conexao_id = teste.valor('conexao_norte')::uuid and campanha_id like 'c9f%';
delete from public.midia_entidades where conexao_id = teste.valor('conexao_norte')::uuid and id_externo like 'c9f%';

\echo 'dados: todos os testes passaram'
