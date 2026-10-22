-- Verificação da decisão na data (supabase/migrations/*_verificar_decisoes.sql · PD-098 · L-010). Usa o estado de
-- fundacao_5_achados.test.sql: o D2 da campanha c1 (CPA dobrou) dispara a cada detecção.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

do $$
declare
  v_emp uuid := teste.valor('norte')::uuid;
  v_cx uuid := teste.valor('conexao_norte')::uuid;
  v_fora uuid;
  v_dentro uuid;
  v_cedo uuid;
begin
  update public.conexoes set estado = 'ativa', ultima_sincronizacao_em = now() where id = v_cx;
  -- Decididos: o D2 que ainda dispara (vence hoje), um D3 que não dispara (vence hoje) e um D2 de outra campanha que ainda não venceu.
  select id into v_fora from public.achados where empresa_id = v_emp and regra = 'D2' and entidade_id = 'c1' and metrica = 'cpl' and estado <> 'resolvido';
  update public.achados set estado = 'decidido',
    decisao = jsonb_build_object('texto', 'Reduzir o orçamento', 'criterio', 'CPA ≤ R$ 60', 'verificarEm', teste.hoje(), 'em', now())
  where id = v_fora;
  insert into public.achados (empresa_id, regra, entidade_nivel, entidade_id, entidade_nome, metrica, grupo, severidade, titulo, evidencia, estado, decisao, detectado_em)
  values (v_emp, 'D3', 'campanha', 'c1', 'Prospecção BR', 'leads', 'know', 'info', 'Conversões +30% na Prospecção BR', '{}', 'decidido',
          jsonb_build_object('texto', 'Manter', 'criterio', null, 'verificarEm', teste.hoje() - 1, 'em', now()), now() - interval '10 days')
  returning id into v_dentro;
  insert into public.achados (empresa_id, regra, entidade_nivel, entidade_id, entidade_nome, metrica, grupo, severidade, titulo, evidencia, estado, decisao)
  values (v_emp, 'D2', 'campanha', 'c1', 'Prospecção BR', 'cpm', 'action', 'high', 'CPM +100% na Prospecção BR', '{}', 'decidido',
          jsonb_build_object('texto', 'Esperar', 'criterio', 'CPM cai', 'verificarEm', teste.hoje() + 3, 'em', now()))
  on conflict do nothing;
  update public.achados set estado = 'decidido',
    decisao = jsonb_build_object('texto', 'Esperar', 'criterio', 'CPM cai', 'verificarEm', teste.hoje() + 3, 'em', now())
  where empresa_id = v_emp and regra = 'D2' and entidade_id = 'c1' and metrica = 'cpm' and estado <> 'resolvido'
  returning id into v_cedo;

  delete from public.notificacoes where chave like 'verificacao:%';
  perform public.fonte_concluir_rodada(v_cx, 'hora', teste.hoje() - 2, teste.hoje(), 3, true, now() + interval '50 minutes');

  perform teste.igual((select estado from public.achados where id = v_fora), 'aberto', 'regra ainda dispara: volta a Precisa de ação');
  perform teste.igual((select decisao is null from public.achados where id = v_fora), true, 'e a decisão sai do achado');
  perform teste.igual((select historico -> -1 ->> 'texto' like 'Verificação em %: a regra ainda dispara%Reduzir o orçamento' from public.achados where id = v_fora), true,
    'o histórico guarda a decisão e o resultado');
  perform teste.igual((select count(*) from public.notificacoes where chave = 'verificacao:' || v_fora || ':' || teste.hoje())::int > 0, true, 'com aviso no sino');
  perform teste.igual((select estado from public.achados where id = v_dentro), 'resolvido', 'regra parou de disparar: resolvido');
  perform teste.igual((select resolvido_em is not null from public.achados where id = v_dentro), true, 'com a data');
  perform teste.igual((select estado from public.achados where id = v_cedo), 'decidido', 'antes da data nada muda');

  -- De novo no mesmo dia: o aviso não repete e o achado reaberto segue aberto.
  perform public.fonte_concluir_rodada(v_cx, 'hora', teste.hoje() - 2, teste.hoje(), 3, true, now() + interval '50 minutes');
  perform teste.igual((select count(*) from public.notificacoes where chave = 'verificacao:' || v_fora || ':' || teste.hoje())::int,
                      (select count(*) from public.membros where empresa_id = v_emp)::int, 'um aviso por pessoa, sem repetir');
  perform teste.igual((select estado from public.achados where id = v_fora), 'aberto', 'segue aberto');
end $$;

\echo 'verificação da decisão: todos os testes passaram'
