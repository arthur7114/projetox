-- PD-092 · PD-066 · PD-052 · contrato 08: Relatórios e Resumos da IA de verdade.
--
--   relatorios             o relatório (seções do dado da Meta Ads) e o resumo da IA (a instrução que o Copiloto
--                          responde), com o período, a agenda opcional (sem agenda = salvo) e os e-mails
--   relatorio_execucoes    cada vez que rodou: o retrato do corpo (o que os números eram naquele dia), o estado, os
--                          créditos e as entregas (no aplicativo sempre; por e-mail quando configurado)
--
-- A tela lê pela sessão da pessoa (RLS por membro e funções que conferem quem ela é); criar, editar, pausar e excluir
-- também, por funções que gravam evento. Rodar é do servidor: o job da agenda e o "Gerar agora" usam a chave secreta
-- (`relatorios_a_rodar`, `relatorio_iniciar`, `relatorio_concluir`), o corpo é montado na API, nunca no navegador.
-- A agenda roda no fuso de Brasília; o Supabase Cron chama a API a cada 15 minutos.

-- ─── Tabelas ─────────────────────────────────────────────────────────────────────────────────────────────────

create table public.relatorios (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  tipo text not null check (tipo in ('relatorio', 'resumo_ia')),
  nome text not null check (length(nome) between 1 and 120),
  -- Relatório: o escopo, as seções (ids de interno.secoes_do_relatorio) e, se veio de uma campanha, ela.
  escopo text check (escopo is null or escopo in ('empresa', 'midia')),
  secoes text[] not null default '{}',
  -- {nivel: 'campanha', id, nome}
  entidade jsonb,
  -- {tipo: 'ontem' | '7d' | 'mes_atual' | 'mes_anterior' | 'personalizado', de?, ate?}
  periodo jsonb not null default '{"tipo": "7d"}'::jsonb,
  -- Resumo da IA: o que a pessoa pediu ao Copiloto.
  instrucao text check (instrucao is null or length(instrucao) <= 1000),
  -- Nulo = salvo (gerar quando quiser). {freq: 'diaria' | 'semanal' | 'mensal', dia?, hora: 'HH:MM'}, em Brasília;
  -- semanal: dia 1 (segunda) a 7 (domingo); mensal: dia 1 a 28.
  agenda jsonb,
  ativo boolean not null default true,
  proxima_em timestamptz,
  emails text[] not null default '{}' check (cardinality(emails) <= 10),
  criado_por uuid references public.pessoas (id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check (tipo = 'resumo_ia' or (escopo is not null and cardinality(secoes) >= 1)),
  check (tipo = 'relatorio' or instrucao is not null)
);
create index relatorios_da_empresa on public.relatorios (empresa_id, criado_em desc);
create index relatorios_vencidos on public.relatorios (proxima_em) where ativo and agenda is not null;

create table public.relatorio_execucoes (
  id uuid primary key default gen_random_uuid(),
  -- O histórico sobrevive à exclusão do relatório (com o nome daquele dia).
  relatorio_id uuid references public.relatorios (id) on delete set null,
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  tipo text not null check (tipo in ('relatorio', 'resumo_ia')),
  nome text not null,
  -- agenda: o Supabase Cron · pessoa: "Gerar agora" ou envio de teste (pessoa_id diz quem)
  por text not null check (por in ('agenda', 'pessoa')),
  pessoa_id uuid references public.pessoas (id) on delete set null,
  -- Envio de teste: só para quem pediu.
  teste boolean not null default false,
  -- Para quem o e-mail desta execução foi (vazio: só no aplicativo). Conta no limite diário do espaço.
  para text[] not null default '{}',
  estado text not null default 'rodando' check (estado in ('rodando', 'ok', 'erro', 'sem_saldo')),
  periodo_de date not null,
  periodo_ate date not null,
  -- Até que dia a Meta Ads tinha dado quando rodou.
  dado_ate date,
  -- O retrato: os blocos do relatório ou a resposta do resumo, como eram (a tela não recalcula).
  corpo jsonb,
  -- Uma linha para o histórico e o aviso ("1–7 out: R$ 12.400 investidos, 310 leads").
  nota text check (nota is null or length(nota) <= 300),
  -- O resumo reserva 1 crédito ao abrir (`credito_id`, o consumo no extrato); a conclusão confirma a reserva com a
  -- resposta com dado (PD-064) e a devolve nos outros casos (apaga o consumo e zera aqui).
  creditos integer not null default 0 check (creditos >= 0),
  credito_id bigint references public.creditos (id) on delete set null,
  -- [{canal: 'app' | 'email', para, estado: 'ok' | 'erro' | 'nao_configurado', erro}]
  entregas jsonb not null default '[]'::jsonb,
  iniciada_em timestamptz not null default now(),
  concluida_em timestamptz,
  check (periodo_de <= periodo_ate)
);
create index relatorio_execucoes_da_empresa on public.relatorio_execucoes (empresa_id, iniciada_em desc);
create index relatorio_execucoes_do_relatorio on public.relatorio_execucoes (relatorio_id, iniciada_em desc);
create index relatorio_execucoes_rodando on public.relatorio_execucoes (iniciada_em) where estado = 'rodando';

alter table public.relatorios enable row level security;
alter table public.relatorio_execucoes enable row level security;
revoke all on public.relatorios, public.relatorio_execucoes from public, anon, authenticated;
grant select on public.relatorios, public.relatorio_execucoes to authenticated;
create policy relatorios_leitura on public.relatorios for select to authenticated using (interno.e_membro(empresa_id));
create policy relatorio_execucoes_leitura on public.relatorio_execucoes for select to authenticated using (interno.e_membro(empresa_id));

-- ─── Regras do relatório ─────────────────────────────────────────────────────────────────────────────────────

/** As seções que a Meta Ads sustenta; Produtos e Funil voltam quando houver loja conectada (PD-095). */
create function interno.secoes_do_relatorio() returns text[]
language sql immutable set search_path = ''
as $$
  select array['resumo_do_dia', 'resumo_executivo', 'indicadores_vs_meta', 'o_que_mudou', 'precisa_de_acao', 'campanhas',
               'recomendacoes', 'proximas_acoes']
$$;

create function interno.agenda_valida(p_agenda jsonb) returns boolean
language plpgsql immutable set search_path = ''
as $$
begin
  if p_agenda is null then
    return true;
  end if;
  if jsonb_typeof(p_agenda) <> 'object' or coalesce(p_agenda ->> 'hora', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    return false;
  end if;
  case p_agenda ->> 'freq'
    when 'diaria' then
      return true;
    when 'semanal' then
      return coalesce(jsonb_typeof(p_agenda -> 'dia') = 'number' and (p_agenda ->> 'dia') in ('1', '2', '3', '4', '5', '6', '7'), false);
    when 'mensal' then
      return coalesce(jsonb_typeof(p_agenda -> 'dia') = 'number' and (p_agenda ->> 'dia') ~ '^([1-9]|1[0-9]|2[0-8])$', false);
    else
      return false;
  end case;
end;
$$;

create function interno.periodo_valido(p_periodo jsonb) returns boolean
language plpgsql immutable set search_path = ''
as $$
declare
  v_de date;
  v_ate date;
begin
  if jsonb_typeof(p_periodo) is distinct from 'object' then
    return false;
  end if;
  if p_periodo ->> 'tipo' in ('ontem', '7d', 'mes_atual', 'mes_anterior') then
    return true;
  end if;
  if coalesce(p_periodo ->> 'tipo', '') <> 'personalizado'
     or coalesce(p_periodo ->> 'de', '') !~ '^\d{4}-\d{2}-\d{2}$' or coalesce(p_periodo ->> 'ate', '') !~ '^\d{4}-\d{2}-\d{2}$' then
    return false;
  end if;
  begin
    v_de := (p_periodo ->> 'de')::date;
    v_ate := (p_periodo ->> 'ate')::date;
  exception when others then
    return false;
  end;
  return v_de <= v_ate and v_ate - v_de < 400;
end;
$$;

/**
 * O período de uma execução no dia `p_hoje` (Brasília). Só dias fechados: "mês atual" vai do dia 1 até ontem (no dia
 * 1, o mês que acabou de fechar).
 */
create function interno.periodo_do_relatorio(p_periodo jsonb, p_hoje date, out de date, out ate date)
language plpgsql immutable set search_path = ''
as $$
begin
  case p_periodo ->> 'tipo'
    when 'ontem' then
      de := p_hoje - 1;
      ate := p_hoje - 1;
    when 'mes_atual' then
      ate := p_hoje - 1;
      de := make_date(extract(year from ate)::int, extract(month from ate)::int, 1);
    when 'mes_anterior' then
      ate := make_date(extract(year from p_hoje)::int, extract(month from p_hoje)::int, 1) - 1;
      de := make_date(extract(year from ate)::int, extract(month from ate)::int, 1);
    when 'personalizado' then
      de := (p_periodo ->> 'de')::date;
      ate := (p_periodo ->> 'ate')::date;
    else
      de := p_hoje - 7;
      ate := p_hoje - 1;
  end case;
end;
$$;

/** A próxima vez que a agenda roda depois de `p_depois` (hora de Brasília). Nulo sem agenda. */
create function interno.proxima_execucao(p_agenda jsonb, p_depois timestamptz) returns timestamptz
language plpgsql stable set search_path = ''
as $$
declare
  v_dia date := (p_depois at time zone 'America/Sao_Paulo')::date;
  v_hora time;
  v_quando timestamptz;
  v_d date;
  v_bate boolean;
begin
  if p_agenda is null or not interno.agenda_valida(p_agenda) then
    return null;
  end if;
  v_hora := (p_agenda ->> 'hora')::time;
  for i in 0..62 loop
    v_d := v_dia + i;
    v_quando := (v_d + v_hora) at time zone 'America/Sao_Paulo';
    v_bate := case p_agenda ->> 'freq'
      when 'diaria' then true
      when 'semanal' then extract(isodow from v_d)::int = (p_agenda ->> 'dia')::int
      else extract(day from v_d)::int = (p_agenda ->> 'dia')::int
    end;
    if v_quando > p_depois and v_bate then
      return v_quando;
    end if;
  end loop;
  return null;
end;
$$;

/** Quem criou ou um Administrador da empresa muda o relatório; os outros só leem e geram. */
create function interno.pode_mudar_relatorio(p_relatorio public.relatorios) returns boolean
language sql stable security definer set search_path = ''
as $$
  select p_relatorio.criado_por = (select auth.uid()) or interno.e_admin(p_relatorio.empresa_id)
$$;

/** Quem criou já não é da empresa: a agenda pausa e o Administrador que retoma ou edita passa a ser o dono. */
create function interno.criador_saiu(p_relatorio public.relatorios) returns boolean
language sql stable security definer set search_path = ''
as $$
  select p_relatorio.criado_por is null
      or not exists (select 1 from public.membros m where m.empresa_id = p_relatorio.empresa_id and m.pessoa_id = p_relatorio.criado_por)
$$;

/** A mesma regra do `z.email()` da API e do navegador (src/lib/conta/relatorios.ts › EMAIL), em minúsculas. */
create function interno.email_valido(p_email text) returns boolean
language sql immutable set search_path = ''
as $$
  select coalesce(length(p_email) <= 254
    and p_email ~ '^([a-z0-9_''+-]+\.)*[a-z0-9_''+-]*[a-z0-9_+-]@([a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$', false)
$$;

/** E-mails de relatório por espaço em 24 horas (a agenda, o "Enviar agora" e o teste somados). */
create function interno.limite_de_envios() returns integer
language sql immutable set search_path = ''
as $$
  select 200
$$;

/**
 * A parte do limite que só a agenda usa: o "Enviar agora" e o teste param antes dela, então ninguém esgota à mão a
 * entrega agendada do espaço.
 */
create function interno.reserva_da_agenda() returns integer
language sql immutable set search_path = ''
as $$
  select 50
$$;

/**
 * Reserva o crédito do resumo da IA (como `interno.gastar`, um gasto por vez no espaço) e devolve o consumo gravado,
 * para a conclusão confirmar ou devolver. Nulo sem saldo.
 */
create function interno.reservar_credito(p_espaco uuid, p_empresa uuid, p_pessoa uuid, p_titulo text)
returns bigint
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_total integer;
  v_id bigint;
begin
  perform 1 from public.espacos where id = p_espaco for update;
  select s.total into v_total from interno.saldo_do_espaco(p_espaco) s;
  if coalesce(v_total, 0) < 1 then
    return null;
  end if;
  insert into public.creditos (espaco_id, tipo, quantidade, funcionalidade, titulo, empresa_id, pessoa_id)
    values (p_espaco, 'consumo', -1, 'resumos', left(p_titulo, 200), p_empresa, p_pessoa)
    returning id into v_id;
  return v_id;
end;
$$;

/**
 * A execução que não terminou em 15 minutos (a função da API caiu no meio) fica com erro: o crédito reservado volta e
 * quem criou a da agenda é avisado no sino. `p_relatorio` nulo: as de todos.
 */
create function interno.encerrar_paradas(p_relatorio uuid) returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  x public.relatorio_execucoes;
  v_criador uuid;
begin
  for x in
    select * from public.relatorio_execucoes y
    where y.estado = 'rodando' and y.iniciada_em < now() - interval '15 minutes' and (p_relatorio is null or y.relatorio_id = p_relatorio)
    for update skip locked
  loop
    update public.relatorio_execucoes set estado = 'erro', nota = 'A execução não terminou.', concluida_em = now(), creditos = 0, credito_id = null
    where id = x.id;
    if x.credito_id is not null then
      delete from public.creditos where id = x.credito_id;
    end if;
    if x.por = 'agenda' then
      select criado_por into v_criador from public.relatorios where id = x.relatorio_id;
      if v_criador is not null then
        perform interno.notificar_pessoa(v_criador, x.empresa_id, case when x.tipo = 'resumo_ia' then 'resumo' else 'relatorio' end,
          'Não deu para gerar ' || x.nome, 'A execução não terminou. A próxima segue a agenda.', '/reports?execucao=' || x.id, 'execucao:' || x.id);
      end if;
    end if;
  end loop;
end;
$$;

create function interno.relatorio_json(r public.relatorios) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', r.id, 'empresa', r.empresa_id, 'tipo', r.tipo, 'nome', r.nome, 'escopo', r.escopo, 'secoes', to_jsonb(r.secoes),
    'entidade', r.entidade, 'periodo', r.periodo, 'instrucao', r.instrucao, 'agenda', r.agenda, 'ativo', r.ativo,
    'proximaEm', case when r.ativo and r.agenda is not null then r.proxima_em end, 'emails', to_jsonb(r.emails),
    'criadoPor', (select jsonb_build_object('id', p.id, 'nome', p.nome) from public.pessoas p where p.id = r.criado_por),
    'criadoEm', r.criado_em, 'atualizadoEm', r.atualizado_em,
    'podeMudar', interno.pode_mudar_relatorio(r), 'criadorSaiu', interno.criador_saiu(r),
    'ultima', (select jsonb_build_object('id', x.id, 'estado', x.estado, 'iniciadaEm', x.iniciada_em, 'concluidaEm', x.concluida_em,
                                         'nota', x.nota, 'por', x.por)
               from public.relatorio_execucoes x where x.relatorio_id = r.id and not x.teste
               order by x.iniciada_em desc limit 1)
  )
$$;

create function interno.execucao_json(x public.relatorio_execucoes, p_com_corpo boolean) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', x.id, 'relatorio', x.relatorio_id, 'empresa', x.empresa_id, 'tipo', x.tipo, 'nome', x.nome, 'por', x.por,
    'pessoa', (select jsonb_build_object('id', p.id, 'nome', p.nome) from public.pessoas p where p.id = x.pessoa_id),
    'teste', x.teste, 'estado', x.estado, 'periodo', jsonb_build_object('de', x.periodo_de, 'ate', x.periodo_ate),
    'dadoAte', x.dado_ate, 'nota', x.nota, 'creditos', x.creditos, 'para', to_jsonb(x.para), 'entregas', x.entregas,
    'iniciadaEm', x.iniciada_em, 'concluidaEm', x.concluida_em
  ) || case when p_com_corpo then jsonb_build_object('corpo', x.corpo) else '{}'::jsonb end
$$;

-- ─── Funções da tela (sessão da pessoa) ──────────────────────────────────────────────────────────────────────

/**
 * Cria (`p_relatorio` nulo) ou edita um relatório ou resumo da IA. Qualquer pessoa da empresa cria; quem criou ou um
 * Administrador edita. A agenda dá a próxima execução; sem agenda, é um salvo. O Administrador que edita o de quem já
 * saiu da empresa passa a ser o dono (a agenda roda e o resumo é cobrado em nome dele).
 */
create function public.salvar_relatorio(
  p_empresa uuid, p_relatorio uuid, p_tipo text, p_nome text, p_escopo text, p_secoes text[], p_entidade jsonb,
  p_periodo jsonb, p_instrucao text, p_agenda jsonb, p_emails text[]
)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r public.relatorios;
  v_nome text := btrim(coalesce(p_nome, ''));
  v_emails text[];
  v_secoes text[];
  v_entidade jsonb;
  v_agenda jsonb;
  v_periodo jsonb;
  v_instrucao text := nullif(btrim(coalesce(p_instrucao, '')), '');
  v_id uuid;
  v_assume boolean := false;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  -- O `null` do JSON vale como sem agenda.
  p_agenda := nullif(p_agenda, 'null'::jsonb);
  if p_relatorio is not null then
    select * into r from public.relatorios where id = p_relatorio and empresa_id = p_empresa for update;
    if r.id is null then
      raise exception 'nao_encontrado';
    end if;
    if not interno.pode_mudar_relatorio(r) then
      raise exception 'sem_permissao' using errcode = '42501';
    end if;
    if r.tipo is distinct from p_tipo then
      raise exception 'dados_invalidos';
    end if;
    v_assume := interno.criador_saiu(r);
  end if;

  if p_tipo is null or p_tipo not in ('relatorio', 'resumo_ia') or length(v_nome) not between 1 and 120
     or not interno.periodo_valido(p_periodo) or not interno.agenda_valida(p_agenda) then
    raise exception 'dados_invalidos';
  end if;
  v_periodo := case when p_periodo ->> 'tipo' = 'personalizado'
                    then jsonb_build_object('tipo', 'personalizado', 'de', p_periodo ->> 'de', 'ate', p_periodo ->> 'ate')
                    else jsonb_build_object('tipo', p_periodo ->> 'tipo') end;
  v_agenda := case when p_agenda is null then null
                   when p_agenda ->> 'freq' = 'diaria' then jsonb_build_object('freq', 'diaria', 'hora', p_agenda ->> 'hora')
                   else jsonb_build_object('freq', p_agenda ->> 'freq', 'dia', (p_agenda ->> 'dia')::int, 'hora', p_agenda ->> 'hora') end;

  -- E-mails minúsculos, sem repetir, até 10.
  select coalesce(array_agg(distinct lower(btrim(e))), '{}') into v_emails
  from unnest(coalesce(p_emails, '{}')) e where btrim(e) <> '';
  if cardinality(v_emails) > 10 then
    raise exception 'dados_invalidos';
  end if;
  if exists (select 1 from unnest(v_emails) e where not interno.email_valido(e)) then
    raise exception 'email_invalido';
  end if;

  if p_tipo = 'relatorio' then
    select coalesce(array_agg(distinct s), '{}') into v_secoes from unnest(coalesce(p_secoes, '{}')) s;
    if p_escopo is null or p_escopo not in ('empresa', 'midia') or cardinality(v_secoes) = 0
       or not (v_secoes <@ interno.secoes_do_relatorio()) then
      raise exception 'dados_invalidos';
    end if;
    if p_entidade is not null and jsonb_typeof(p_entidade) <> 'null' then
      if jsonb_typeof(p_entidade) <> 'object' or p_entidade ->> 'nivel' is distinct from 'campanha'
         or coalesce(length(p_entidade ->> 'id'), 0) not between 1 and 40 or coalesce(length(p_entidade ->> 'nome'), 0) > 200 then
        raise exception 'dados_invalidos';
      end if;
      v_entidade := jsonb_build_object('nivel', 'campanha', 'id', p_entidade ->> 'id', 'nome', nullif(btrim(coalesce(p_entidade ->> 'nome', '')), ''));
    end if;
    v_instrucao := null;
  else
    if coalesce(length(v_instrucao), 0) not between 3 and 1000 then
      raise exception 'dados_invalidos';
    end if;
    v_secoes := '{}';
  end if;

  if p_relatorio is null then
    insert into public.relatorios (empresa_id, tipo, nome, escopo, secoes, entidade, periodo, instrucao, agenda, proxima_em, emails, criado_por)
    values (p_empresa, p_tipo, v_nome, case when p_tipo = 'relatorio' then p_escopo end, v_secoes, v_entidade, v_periodo, v_instrucao,
            v_agenda, interno.proxima_execucao(v_agenda, now()), v_emails, (select auth.uid()))
    returning id into v_id;
  else
    update public.relatorios set
      nome = v_nome, escopo = case when p_tipo = 'relatorio' then p_escopo end, secoes = v_secoes, entidade = v_entidade,
      periodo = v_periodo, instrucao = v_instrucao, agenda = v_agenda, proxima_em = interno.proxima_execucao(v_agenda, now()),
      emails = v_emails, atualizado_em = now(), criado_por = case when v_assume then (select auth.uid()) else criado_por end
    where id = p_relatorio
    returning id into v_id;
  end if;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa,
    case when p_relatorio is null then 'relatorio.criado' else 'relatorio.editado' end,
    jsonb_build_object('relatorio', v_id, 'tipo', p_tipo, 'nome', v_nome, 'agenda', v_agenda, 'emails', to_jsonb(v_emails))
      || case when v_assume then jsonb_build_object('assumiu', true, 'donoAnterior', r.criado_por) else '{}'::jsonb end);
  return v_id;
end;
$$;

/**
 * Liga ou pausa a agenda. Ao religar, a próxima execução conta de agora; o Administrador que religa a de quem saiu da
 * empresa passa a ser o dono (senão a agenda pausaria de novo na próxima vez).
 */
create function public.pausar_relatorio(p_empresa uuid, p_relatorio uuid, p_ativo boolean)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r public.relatorios;
  v_assume boolean;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  select * into r from public.relatorios where id = p_relatorio and empresa_id = p_empresa for update;
  if r.id is null then
    raise exception 'nao_encontrado';
  end if;
  if not interno.pode_mudar_relatorio(r) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_ativo is null then
    raise exception 'dados_invalidos';
  end if;
  v_assume := p_ativo and interno.criador_saiu(r);
  update public.relatorios set ativo = p_ativo, proxima_em = interno.proxima_execucao(agenda, now()), atualizado_em = now(),
    criado_por = case when v_assume then (select auth.uid()) else criado_por end
  where id = p_relatorio;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa,
    case when p_ativo then 'relatorio.retomado' else 'relatorio.pausado' end,
    jsonb_build_object('relatorio', p_relatorio, 'nome', r.nome)
      || case when v_assume then jsonb_build_object('assumiu', true, 'donoAnterior', r.criado_por) else '{}'::jsonb end);
end;
$$;

/** Exclui o relatório; o histórico de execuções fica (com o nome daquele dia). */
create function public.excluir_relatorio(p_empresa uuid, p_relatorio uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r public.relatorios;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  select * into r from public.relatorios where id = p_relatorio and empresa_id = p_empresa for update;
  if r.id is null then
    raise exception 'nao_encontrado';
  end if;
  if not interno.pode_mudar_relatorio(r) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  delete from public.relatorios where id = p_relatorio;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'relatorio.excluido',
    jsonb_build_object('relatorio', p_relatorio, 'tipo', r.tipo, 'nome', r.nome));
end;
$$;

/** Os relatórios e resumos da empresa, com a última execução de cada um. */
create function public.relatorios_da_empresa(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return coalesce((select jsonb_agg(interno.relatorio_json(r) order by r.criado_em desc)
                   from public.relatorios r where r.empresa_id = p_empresa), '[]'::jsonb);
end;
$$;

/** Um relatório, para quem é da empresa dele (nulo para os outros). */
create function public.relatorio(p_relatorio uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select interno.relatorio_json(r) from public.relatorios r where r.id = p_relatorio and interno.e_membro(r.empresa_id)
$$;

/** O histórico da empresa (sem o corpo), do mais novo para o mais antigo. */
create function public.execucoes_da_empresa(p_empresa uuid, p_limite integer default 50)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(interno.execucao_json(x, false) order by x.iniciada_em desc)
    from public.relatorio_execucoes x
    where x.id in (select y.id from public.relatorio_execucoes y where y.empresa_id = p_empresa
                   order by y.iniciada_em desc limit greatest(1, least(coalesce(p_limite, 50), 200)))
  ), '[]'::jsonb);
end;
$$;

/** Uma execução com o corpo (o retrato daquele dia), para quem é da empresa (nulo para os outros). */
create function public.relatorio_execucao(p_execucao uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select interno.execucao_json(x, true) from public.relatorio_execucoes x where x.id = p_execucao and interno.e_membro(x.empresa_id)
$$;

-- ─── Funções do servidor (chave secreta) ─────────────────────────────────────────────────────────────────────

/**
 * Os relatórios da agenda que venceram, para o job (`for update skip locked`: duas chamadas não pegam o mesmo), já com
 * a execução aberta (`relatorio_iniciar`): devolve a lista dos contextos. A próxima vez fica marcada no mesmo passo que
 * abre a execução, então nada vence sem deixar rastro: a que não abre fica com erro no histórico (`falhou` na lista) e
 * a que cai no meio é encerrada com erro depois de 15 minutos; nos dois casos quem criou é avisado. Agenda de quem saiu
 * da empresa (ou de empresa arquivada) pausa: ninguém é cobrado por ela. A pausa de quem saiu grava evento e avisa os
 * Administradores no sino: quem retoma passa a ser o dono (`pausar_relatorio`).
 */
create function public.relatorios_a_rodar(p_limite integer default 1)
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

/**
 * Abre uma execução e devolve o que o servidor precisa para montar o corpo: o relatório, a empresa, a conta da Meta
 * Ads, o período do dia (Brasília), a reserva do crédito e para quem vai o e-mail. `p_pessoa` nulo = a agenda (roda em
 * nome de quem criou e envia para a lista); com a pessoa (o "Gerar agora", o "Enviar agora" e o envio de teste, depois
 * de a API conferir a sessão), ela precisa ser da empresa e gera no máximo uma vez por minuto o mesmo relatório. O
 * e-mail só sai com `p_enviar` (a lista, só quem criou ou um Administrador, como mudar o relatório) ou `p_teste` (só
 * quem pediu): "Gerar agora" entrega no aplicativo. Cada envio grava evento com os destinatários e conta no limite
 * diário do espaço; o envio à mão para antes da reserva da agenda (`limite_de_envios`), e a agenda acima do limite
 * entrega só no aplicativo (`limite` no contexto). O resumo da IA reserva o crédito aqui (`reservado`): sem saldo, quem
 * clicou recebe `sem_saldo` e a agenda abre a execução sem reserva, que termina sem créditos.
 */
create function public.relatorio_iniciar(p_relatorio uuid, p_pessoa uuid default null, p_teste boolean default false, p_enviar boolean default false)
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
  if p_pessoa is not null and exists (select 1 from public.relatorio_execucoes x where x.relatorio_id = r.id and x.por = 'pessoa'
                                        and x.iniciada_em > now() - interval '1 minute') then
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

/**
 * Fecha a execução com o retrato do corpo e as entregas e, no mesmo passo, resolve o crédito reservado do resumo
 * (`relatorio_iniciar`): `p_cobrar` > 0 (a resposta com dado chegou, PD-064) com a execução pronta confirma o débito
 * (de quem clicou ou, na agenda, de quem criou); qualquer outro fim devolve a reserva. Devolve os créditos gastos. A da
 * agenda avisa quem criou, no sino (PD-093): pronto, pronto sem o e-mail, sem créditos ou com erro. A de quem clicou
 * não avisa: a pessoa vê o resultado na tela.
 */
create function public.relatorio_concluir(
  p_execucao uuid, p_estado text, p_corpo jsonb, p_nota text, p_dado_ate date, p_cobrar integer, p_entregas jsonb
)
returns integer
language plpgsql volatile security definer set search_path = ''
as $$
declare
  x public.relatorio_execucoes;
  v_criador uuid;
  v_titulo text;
  v_texto text;
  v_creditos integer := 0;
  v_emails integer;
  v_falhas integer;
  v_oque text;
begin
  if p_estado is null or p_estado not in ('ok', 'erro', 'sem_saldo')
     or coalesce(p_cobrar, 0) not between 0 and 20
     or (p_corpo is not null and (jsonb_typeof(p_corpo) <> 'object' or octet_length(p_corpo::text) > 1000000))
     or (p_entregas is not null and jsonb_typeof(p_entregas) <> 'array') then
    raise exception 'dados_invalidos';
  end if;
  update public.relatorio_execucoes set
    estado = p_estado, corpo = p_corpo, nota = left(nullif(btrim(coalesce(p_nota, '')), ''), 300), dado_ate = p_dado_ate,
    entregas = coalesce(p_entregas, '[]'::jsonb), concluida_em = now()
  where id = p_execucao and estado = 'rodando'
  returning * into x;
  if x.id is null then
    raise exception 'nao_encontrado';
  end if;
  select criado_por into v_criador from public.relatorios where id = x.relatorio_id;

  if x.credito_id is not null then
    if p_estado = 'ok' and coalesce(p_cobrar, 0) > 0 then
      v_creditos := x.creditos;
    else
      delete from public.creditos where id = x.credito_id;
      update public.relatorio_execucoes set creditos = 0, credito_id = null where id = x.id;
    end if;
  end if;

  if x.por = 'agenda' then
    -- O e-mail que não saiu (falha do provedor ou o limite do espaço); "não configurado" a tela já diz na linha.
    select count(*) filter (where e ->> 'canal' = 'email'), count(*) filter (where e ->> 'canal' = 'email' and e ->> 'estado' = 'erro')
    into v_emails, v_falhas
    from jsonb_array_elements(coalesce(p_entregas, '[]'::jsonb)) e;
    v_oque := case when x.tipo = 'resumo_ia' then 'O resumo' else 'O relatório' end;
    v_titulo := case
      when p_estado = 'ok' and v_falhas > 0 and v_falhas = v_emails then 'E-mail não saiu: ' || x.nome
      when p_estado = 'ok' and v_falhas > 0 then 'E-mail não saiu para todos: ' || x.nome
      when p_estado = 'ok' and x.tipo = 'resumo_ia' then 'Resumo da IA pronto: ' || x.nome
      when p_estado = 'ok' then 'Relatório pronto: ' || x.nome
      when p_estado = 'sem_saldo' then 'Resumo da IA sem créditos: ' || x.nome
      else 'Não deu para gerar ' || x.nome
    end;
    v_texto := case
      when p_estado = 'sem_saldo' then 'O espaço está sem créditos de IA. Compre créditos para a próxima execução.'
      when p_estado = 'ok' and v_falhas > 0 and v_falhas = v_emails then v_oque || ' está no aplicativo, mas o e-mail não saiu para a lista. Veja a entrega no Histórico.'
      when p_estado = 'ok' and v_falhas > 0 then
        v_oque || ' está no aplicativo, mas o e-mail não saiu para ' || v_falhas || ' de ' || v_emails || ' endereços. Veja a entrega no Histórico.'
      else x.nota
    end;
    if v_criador is not null then
      perform interno.notificar_pessoa(v_criador, x.empresa_id, case when x.tipo = 'resumo_ia' then 'resumo' else 'relatorio' end, v_titulo,
        v_texto, '/reports?execucao=' || x.id, 'execucao:' || x.id);
    end if;
  end if;
  return v_creditos;
end;
$$;

/**
 * "Sair da lista" do e-mail (o link leva um token que a API confere): tira o endereço da entrega do relatório, grava
 * evento e avisa quem criou. Nulo quando o relatório não existe mais; `saiu` falso quando o endereço já não estava.
 */
create function public.relatorio_sair(p_relatorio uuid, p_email text)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r public.relatorios;
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_empresa text;
begin
  select * into r from public.relatorios where id = p_relatorio for update;
  if r.id is null then
    return null;
  end if;
  select e.nome into v_empresa from public.empresas e where e.id = r.empresa_id;
  if not (v_email = any(r.emails)) then
    return jsonb_build_object('nome', r.nome, 'empresa', v_empresa, 'saiu', false);
  end if;
  update public.relatorios set emails = array_remove(emails, v_email), atualizado_em = now() where id = r.id;
  insert into public.eventos (espaco_id, empresa_id, pessoa_id, tipo, dados)
  values ((select espaco_id from public.empresas where id = r.empresa_id), r.empresa_id, null, 'relatorio.saiu_da_lista',
          jsonb_build_object('relatorio', r.id, 'nome', r.nome, 'email', v_email));
  if r.criado_por is not null then
    perform interno.notificar_pessoa(r.criado_por, r.empresa_id, case when r.tipo = 'resumo_ia' then 'resumo' else 'relatorio' end,
      v_email || ' saiu da lista de ' || r.nome, 'O endereço pediu, pelo link do e-mail, para não receber mais.',
      '/reports?aba=' || case when r.tipo = 'resumo_ia' then 'resumos' when r.agenda is null then 'salvos' else 'agendados' end,
      'saiu:' || r.id || ':' || v_email);
  end if;
  return jsonb_build_object('nome', r.nome, 'empresa', v_empresa, 'saiu', true);
end;
$$;

-- A IA e o corpo da agenda leem como quem criou o relatório: as mesmas funções da tela, com a pessoa assumida só
-- dentro da chamada (auth.uid() passa a ser ela, e o banco confere que ela é da empresa como faria pela sessão).
-- Só a chave secreta chama; a API nunca as usa para quem está logado.

create function public.ia_midia_dias_da_empresa(p_pessoa uuid, p_empresa uuid, p_de date, p_ate date, p_campanha text default null)
returns table (
  dia date, investimento numeric, impressoes bigint, cliques bigint, cliques_no_link bigint, resultado numeric, valor numeric
)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_antes text := coalesce(current_setting('request.jwt.claims', true), '');
begin
  perform set_config('request.jwt.claims', jsonb_build_object('sub', p_pessoa, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', coalesce(p_pessoa::text, ''), true);
  return query select * from public.midia_dias_da_empresa(p_empresa, p_de, p_ate, p_campanha);
  perform set_config('request.jwt.claims', v_antes, true);
  perform set_config('request.jwt.claim.sub', '', true);
end;
$$;

create function public.ia_midia_por_entidade(
  p_pessoa uuid, p_empresa uuid, p_de date, p_ate date, p_nivel text, p_pai text default null, p_id text default null
)
returns table (
  id text, nome text, pai text, status text, objetivo text, orcamento_diario numeric,
  investimento numeric, impressoes bigint, cliques bigint, cliques_no_link bigint, resultado numeric, valor numeric
)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_antes text := coalesce(current_setting('request.jwt.claims', true), '');
begin
  perform set_config('request.jwt.claims', jsonb_build_object('sub', p_pessoa, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', coalesce(p_pessoa::text, ''), true);
  return query select * from public.midia_por_entidade(p_empresa, p_de, p_ate, p_nivel, p_pai, p_id);
  perform set_config('request.jwt.claims', v_antes, true);
  perform set_config('request.jwt.claim.sub', '', true);
end;
$$;

create function public.ia_metas_da_empresa(p_pessoa uuid, p_empresa uuid, p_mes date)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_antes text := coalesce(current_setting('request.jwt.claims', true), '');
  v_out jsonb;
begin
  perform set_config('request.jwt.claims', jsonb_build_object('sub', p_pessoa, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', coalesce(p_pessoa::text, ''), true);
  v_out := public.metas_da_empresa(p_empresa, p_mes);
  perform set_config('request.jwt.claims', v_antes, true);
  perform set_config('request.jwt.claim.sub', '', true);
  return v_out;
end;
$$;

create function public.ia_achados_da_empresa(p_pessoa uuid, p_empresa uuid)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_antes text := coalesce(current_setting('request.jwt.claims', true), '');
  v_out jsonb;
begin
  perform set_config('request.jwt.claims', jsonb_build_object('sub', p_pessoa, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', coalesce(p_pessoa::text, ''), true);
  v_out := public.achados_da_empresa(p_empresa);
  perform set_config('request.jwt.claims', v_antes, true);
  perform set_config('request.jwt.claim.sub', '', true);
  return v_out;
end;
$$;

-- ─── Quem chama o quê ─────────────────────────────────────────────────────────────────────────────────────────

revoke all on function
  interno.secoes_do_relatorio(), interno.agenda_valida(jsonb), interno.periodo_valido(jsonb), interno.periodo_do_relatorio(jsonb, date),
  interno.proxima_execucao(jsonb, timestamptz), interno.pode_mudar_relatorio(public.relatorios), interno.criador_saiu(public.relatorios),
  interno.email_valido(text), interno.limite_de_envios(), interno.reserva_da_agenda(), interno.reservar_credito(uuid, uuid, uuid, text),
  interno.encerrar_paradas(uuid), interno.relatorio_json(public.relatorios), interno.execucao_json(public.relatorio_execucoes, boolean)
from public, anon, authenticated;

revoke all on function
  public.salvar_relatorio(uuid, uuid, text, text, text, text[], jsonb, jsonb, text, jsonb, text[]),
  public.pausar_relatorio(uuid, uuid, boolean), public.excluir_relatorio(uuid, uuid), public.relatorios_da_empresa(uuid),
  public.relatorio(uuid), public.execucoes_da_empresa(uuid, integer), public.relatorio_execucao(uuid),
  public.relatorios_a_rodar(integer), public.relatorio_iniciar(uuid, uuid, boolean, boolean),
  public.relatorio_concluir(uuid, text, jsonb, text, date, integer, jsonb), public.relatorio_sair(uuid, text),
  public.ia_midia_dias_da_empresa(uuid, uuid, date, date, text), public.ia_midia_por_entidade(uuid, uuid, date, date, text, text, text),
  public.ia_metas_da_empresa(uuid, uuid, date), public.ia_achados_da_empresa(uuid, uuid)
from public, anon, authenticated;

grant execute on function
  public.salvar_relatorio(uuid, uuid, text, text, text, text[], jsonb, jsonb, text, jsonb, text[]),
  public.pausar_relatorio(uuid, uuid, boolean), public.excluir_relatorio(uuid, uuid), public.relatorios_da_empresa(uuid),
  public.relatorio(uuid), public.execucoes_da_empresa(uuid, integer), public.relatorio_execucao(uuid)
to authenticated;

grant execute on function
  public.relatorios_a_rodar(integer), public.relatorio_iniciar(uuid, uuid, boolean, boolean),
  public.relatorio_concluir(uuid, text, jsonb, text, date, integer, jsonb), public.relatorio_sair(uuid, text),
  public.ia_midia_dias_da_empresa(uuid, uuid, date, date, text), public.ia_midia_por_entidade(uuid, uuid, date, date, text, text, text),
  public.ia_metas_da_empresa(uuid, uuid, date), public.ia_achados_da_empresa(uuid, uuid)
to service_role;

-- ─── Agenda (Supabase Cron) ──────────────────────────────────────────────────────────────────────────────────

-- A cada 15 minutos o pg_cron chama o job da API pelo pg_net, com o mesmo `app_url` e `cron_secret` do Vault da
-- sincronização (20261001140000_agenda.sql). Sem pg_cron e pg_net (testes locais), a agenda fica de fora.
do $agenda$
begin
  if not exists (select 1 from pg_available_extensions where name = 'pg_cron')
     or not exists (select 1 from pg_available_extensions where name = 'pg_net')
     or not (exists (select 1 from pg_extension where extname = 'pg_cron')
             or coalesce(current_setting('shared_preload_libraries', true), '') like '%pg_cron%') then
    raise notice 'relatorios: sem pg_cron e pg_net neste banco, a agenda dos relatórios fica de fora';
    return;
  end if;

  create extension if not exists pg_cron with schema pg_catalog;
  create extension if not exists pg_net with schema extensions;

  perform cron.schedule('relatorios', '*/15 * * * *', $job$
    select net.http_get(
      url := s.url || '/api/tarefas/relatorios',
      headers := jsonb_build_object('Authorization', 'Bearer ' || s.segredo),
      timeout_milliseconds := 30000
    )
    from (
      select (select decrypted_secret from vault.decrypted_secrets where name = 'app_url') as url,
             (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret') as segredo
    ) s
    where s.url is not null and s.segredo is not null;
  $job$);
end;
$agenda$;
