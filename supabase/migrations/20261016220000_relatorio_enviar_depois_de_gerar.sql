-- Relatórios (contrato 08.4 · PD-092): "Gerar agora" seguido de "Enviar agora" no mesmo relatório não espera mais um
-- minuto. A espera continua entre duas ações iguais da mesma pessoa (gerar e gerar, enviar e enviar, teste e teste), que é
-- o clique duplo que ela existe para barrar. Só muda a condição do `reenvio_recente`; o resto da função é o de
-- 20261016150000_relatorios.sql. Os grants seguem os da função original (create or replace mantém).

create or replace function public.relatorio_iniciar(p_relatorio uuid, p_pessoa uuid default null, p_teste boolean default false, p_enviar boolean default false)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r public.relatorios;
  v_quem uuid;
  v_de date;
  v_ate date;
  v_execucao uuid;
  v_espaco uuid;
  v_teste boolean := coalesce(p_teste, false);
  v_para text[];
  v_enviados integer;
  v_limite boolean := false;
  v_credito bigint;
begin
  select * into r from public.relatorios where id = p_relatorio for update;
  if r.id is null then
    raise exception 'nao_encontrado';
  end if;
  v_quem := coalesce(p_pessoa, r.criado_por);
  if v_quem is null or not exists (select 1 from public.membros m where m.empresa_id = r.empresa_id and m.pessoa_id = v_quem) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if v_teste and (p_pessoa is null or coalesce(p_enviar, false)) then
    raise exception 'dados_invalidos';
  end if;
  -- Mandar para a lista do cliente é de quem pode mudar o relatório (`interno.pode_mudar_relatorio`, aqui sem sessão).
  if p_pessoa is not null and coalesce(p_enviar, false)
     and r.criado_por is distinct from p_pessoa and not interno.e_admin_de(r.empresa_id, p_pessoa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  -- Um minuto entre duas ações iguais (gerar, enviar, teste) de uma pessoa: protege a lista do cliente de clique
  -- duplo. Gerar para conferir e logo enviar são ações diferentes e não se bloqueiam.
  if p_pessoa is not null and exists (select 1 from public.relatorio_execucoes x where x.relatorio_id = r.id and x.por = 'pessoa'
                                        and x.iniciada_em > now() - interval '1 minute'
                                        and (case when x.teste then 'teste' when cardinality(x.para) > 0 then 'enviar' else 'gerar' end)
                                          = (case when v_teste then 'teste' when coalesce(p_enviar, false) then 'enviar' else 'gerar' end)) then
    raise exception 'reenvio_recente';
  end if;
  select espaco_id into v_espaco from public.empresas where id = r.empresa_id;

  v_para := case
    when v_teste then array(select p.email from public.pessoas p where p.id = v_quem and p.email is not null)
    when p_pessoa is null or coalesce(p_enviar, false) then r.emails
    else '{}'::text[]
  end;
  if cardinality(v_para) > 0 then
    select coalesce(sum(cardinality(x.para)), 0) into v_enviados
    from public.relatorio_execucoes x join public.empresas e on e.id = x.empresa_id
    where e.espaco_id = v_espaco and x.iniciada_em > now() - interval '1 day';
    if p_pessoa is not null and v_enviados + cardinality(v_para) > interno.limite_de_envios() - interno.reserva_da_agenda() then
      raise exception 'limite_de_envios';
    end if;
    v_limite := v_enviados + cardinality(v_para) > interno.limite_de_envios();
  end if;

  perform interno.encerrar_paradas(r.id);

  -- O resumo reserva o crédito ao abrir: duas execuções ao mesmo tempo não dividem o mesmo crédito.
  if r.tipo = 'resumo_ia' then
    v_credito := interno.reservar_credito(v_espaco, r.empresa_id, v_quem, 'Resumo da IA: ' || r.nome);
    if v_credito is null and p_pessoa is not null then
      raise exception 'sem_saldo';
    end if;
  end if;

  select p.de, p.ate into v_de, v_ate from interno.periodo_do_relatorio(r.periodo, (now() at time zone 'America/Sao_Paulo')::date) p;
  insert into public.relatorio_execucoes (relatorio_id, empresa_id, tipo, nome, por, pessoa_id, teste, para, periodo_de, periodo_ate,
                                          creditos, credito_id)
  values (r.id, r.empresa_id, r.tipo, r.nome, case when p_pessoa is null then 'agenda' else 'pessoa' end, p_pessoa,
          v_teste, case when v_limite then '{}'::text[] else v_para end, v_de, v_ate,
          case when v_credito is null then 0 else 1 end, v_credito)
  returning id into v_execucao;

  -- A trilha de quem gerou e para quem o e-mail foi (a agenda grava sem pessoa).
  insert into public.eventos (espaco_id, empresa_id, pessoa_id, tipo, dados)
  values (v_espaco, r.empresa_id, p_pessoa, case when v_teste then 'relatorio.teste' else 'relatorio.gerado' end,
          jsonb_build_object('relatorio', r.id, 'execucao', v_execucao, 'nome', r.nome, 'por', case when p_pessoa is null then 'agenda' else 'pessoa' end,
                             'para', to_jsonb(case when v_limite then '{}'::text[] else v_para end))
            || case when v_limite then jsonb_build_object('limite', true) else '{}'::jsonb end);

  return jsonb_build_object(
    'execucao', v_execucao,
    'porAgenda', p_pessoa is null,
    'teste', v_teste,
    'para', to_jsonb(v_para),
    'limite', v_limite,
    'relatorio', jsonb_build_object('id', r.id, 'tipo', r.tipo, 'nome', r.nome, 'escopo', r.escopo, 'secoes', to_jsonb(r.secoes),
                                    'entidade', r.entidade, 'periodo', r.periodo, 'instrucao', r.instrucao, 'emails', to_jsonb(r.emails)),
    'pessoa', (select jsonb_build_object('id', p.id, 'nome', p.nome, 'email', p.email) from public.pessoas p where p.id = v_quem),
    'criador', (select jsonb_build_object('nome', p.nome, 'email', p.email) from public.pessoas p where p.id = r.criado_por),
    'empresa', (select jsonb_build_object('id', e.id, 'nome', e.nome, 'segmento', e.segmento, 'vocabulario', e.vocabulario, 'espaco', e.espaco_id)
                from public.empresas e where e.id = r.empresa_id),
    'conta', (select jsonb_build_object('nome', c.conta_nome, 'moeda', c.moeda, 'estado', c.estado, 'sincronizadaAte', c.sincronizada_ate,
                                        'atualizadaEm', c.ultima_sincronizacao_em)
              from public.conexoes c where c.empresa_id = r.empresa_id and c.fonte = 'meta_ads'),
    'periodo', jsonb_build_object('de', v_de, 'ate', v_ate),
    'custo', case when r.tipo = 'resumo_ia' then 1 else 0 end,
    'reservado', v_credito is not null
  );
end;
$$;
