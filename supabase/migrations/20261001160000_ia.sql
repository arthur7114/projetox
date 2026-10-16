-- Fase 4 (PD-084): a IA de verdade na empresa real.
--
--   créditos       saldo do espaço de trabalho: franquia do plano (gasta primeiro, não passa de mês) + recargas e
--                  ajustes (passam); consumo do Perguntar à IA; pedido de recarga ao time da The Growth
--   conversas      do Perguntar à IA, de quem perguntou, por empresa
--   leitura        da IA no achado de Precisa de ação (interpretação · hipótese · recomendação), escrita pelo job
--   insights       Pode melhorar e Indo bem do Início, uma vez por dia, escritos pelo job
--   uso da IA      cada chamada ao modelo: funcionalidade, modelo, tokens e custo em US$ (só o time lê)
--
-- A tela lê e grava pela sessão da pessoa (funções que conferem quem ela é). O job e o registro de uso usam a chave
-- secreta (`ia_*`, só `service_role`), como as funções `fonte_*`.

-- ─── Créditos (PD-057 · PD-084) ───────────────────────────────────────────────────────────────────────────────

create table public.creditos (
  id bigint generated always as identity primary key,
  espaco_id uuid not null references public.espacos (id) on delete cascade,
  tipo text not null check (tipo in ('consumo', 'recarga', 'ajuste')),
  -- Consumo negativo; recarga positiva; ajuste com o sinal que tiver.
  quantidade integer not null check (quantidade <> 0),
  funcionalidade text check (funcionalidade is null or funcionalidade in ('perguntar')),
  titulo text not null check (length(titulo) <= 200),
  empresa_id uuid references public.empresas (id) on delete set null,
  pessoa_id uuid references public.pessoas (id) on delete set null,
  -- Recarga: o valor pago, em reais (PD-059).
  valor numeric(10, 2),
  em timestamptz not null default now(),
  check ((tipo = 'consumo') = (quantidade < 0 and funcionalidade is not null) or tipo = 'ajuste')
);
create index creditos_do_espaco on public.creditos (espaco_id, em desc);

-- Comprar créditos (Q87 A): o pedido vai ao time, que lança a recarga (`interno.lancar_recarga`).
create table public.pedidos_de_creditos (
  id uuid primary key default gen_random_uuid(),
  espaco_id uuid not null references public.espacos (id) on delete cascade,
  pacote integer not null check (pacote in (100, 300, 500)),
  valor numeric(10, 2) not null,
  pedido_por uuid references public.pessoas (id) on delete set null,
  pedido_em timestamptz not null default now(),
  lancado_em timestamptz,
  cancelado_em timestamptz
);
create unique index pedidos_um_pendente on public.pedidos_de_creditos (espaco_id) where lancado_em is null and cancelado_em is null;

/** Preço dos pacotes (PD-059): 100 por R$ 50 · 300 por R$ 135 · 500 por R$ 200. */
create function interno.preco_do_pacote(p_pacote integer) returns numeric
language sql immutable set search_path = ''
as $$ select case p_pacote when 100 then 50 when 300 then 135 when 500 then 200 end::numeric $$;

/** Mês de Brasília de um instante. */
create function interno.mes_de(p timestamptz) returns date
language sql immutable set search_path = ''
as $$ select date_trunc('month', p at time zone 'America/Sao_Paulo')::date $$;

/**
 * Saldo do espaço: a franquia do mês (o que sobra dela não passa) mais o comprado (recargas e ajustes, menos o que
 * cada mês gastou além da própria franquia).
 */
create function interno.saldo_do_espaco(p_espaco uuid)
returns table (franquia integer, franquia_restante integer, comprado integer, total integer, usados_no_mes integer)
language sql stable security definer set search_path = ''
as $$
  with plano as (
    select pl.creditos_mes as f from public.espacos s join public.planos pl on pl.id = s.plano_id where s.id = p_espaco
  ), por_mes as (
    select interno.mes_de(c.em) as mes, -sum(c.quantidade) as consumo
    from public.creditos c where c.espaco_id = p_espaco and c.tipo = 'consumo' group by 1
  ), extras as (
    select coalesce(sum(c.quantidade), 0) as soma from public.creditos c where c.espaco_id = p_espaco and c.tipo in ('recarga', 'ajuste')
  ), conta as (
    select p.f,
           coalesce((select m.consumo from por_mes m where m.mes = interno.mes_de(now())), 0) as usados,
           (select e.soma from extras e) - coalesce((select sum(greatest(0, m.consumo - p.f)) from por_mes m), 0) as comprado
    from plano p
  )
  select f::integer, greatest(0, f - usados)::integer, comprado::integer,
         greatest(0, greatest(0, f - usados) + comprado)::integer, usados::integer
  from conta;
$$;

/** Gasta do saldo (a franquia primeiro); sem saldo, `sem_saldo`. Um gasto por vez em cada espaço. */
create function interno.gastar(p_espaco uuid, p_empresa uuid, p_pessoa uuid, p_funcionalidade text, p_quantidade integer, p_titulo text)
returns integer
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_total integer;
begin
  perform 1 from public.espacos where id = p_espaco for update;
  select s.total into v_total from interno.saldo_do_espaco(p_espaco) s;
  if coalesce(v_total, 0) < p_quantidade then
    raise exception 'sem_saldo';
  end if;
  insert into public.creditos (espaco_id, tipo, quantidade, funcionalidade, titulo, empresa_id, pessoa_id)
    values (p_espaco, 'consumo', -p_quantidade, p_funcionalidade, left(coalesce(nullif(btrim(p_titulo), ''), 'Pergunta'), 200), p_empresa, p_pessoa);
  return v_total - p_quantidade;
end;
$$;

/** O time lança a recarga de um pedido (SQL Editor): `select interno.lancar_recarga('<id do pedido>');`. */
create function interno.lancar_recarga(p_pedido uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  p public.pedidos_de_creditos;
begin
  select * into p from public.pedidos_de_creditos where id = p_pedido for update;
  if p.id is null or p.lancado_em is not null or p.cancelado_em is not null then
    raise exception 'nao_encontrado';
  end if;
  insert into public.creditos (espaco_id, tipo, quantidade, titulo, pessoa_id, valor)
    values (p.espaco_id, 'recarga', p.pacote, 'Pacote de ' || p.pacote || ' créditos', p.pedido_por, p.valor);
  update public.pedidos_de_creditos set lancado_em = now() where id = p_pedido;
  perform interno.registrar(p.espaco_id, null, 'recarga_lancada', jsonb_build_object('pacote', p.pacote));
end;
$$;

-- ─── Conversas do Perguntar à IA (Q88 A) ──────────────────────────────────────────────────────────────────────

create table public.conversas (
  -- O id que o navegador dá à conversa (o `Chat` do AI SDK).
  id text primary key check (length(id) between 8 and 64),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  titulo text not null check (length(titulo) <= 120),
  -- O contexto fixado na abertura (tela, entidade, período) e o período do topo.
  contexto jsonb not null,
  periodo text not null check (length(periodo) <= 60),
  -- As mensagens no formato do AI SDK (UIMessage), na ordem.
  mensagens jsonb not null default '[]'::jsonb check (jsonb_typeof(mensagens) = 'array'),
  criada_em timestamptz not null default now(),
  atualizada_em timestamptz not null default now()
);
create index conversas_da_pessoa on public.conversas (pessoa_id, empresa_id, atualizada_em desc);

-- ─── Leitura da IA no achado e Insights do Início (Q86 A) ─────────────────────────────────────────────────────

alter table public.achados add column leitura jsonb, add column leitura_em timestamptz;

create table public.insights_da_ia (
  id bigint generated always as identity primary key,
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  -- [{grupo: melhorar|bem, titulo, dado, recomendacao?, nivel, entidadeId?, entidade?}]
  itens jsonb not null check (jsonb_typeof(itens) = 'array'),
  -- Até quando o dado lido vai (o último dia fechado) e a hora da sincronização que ele refletia.
  dado_ate date not null,
  sincronizada_em timestamptz,
  gerado_em timestamptz not null default now()
);
create index insights_da_empresa on public.insights_da_ia (empresa_id, gerado_em desc);

-- ─── Uso da IA (medição · Q49 A): só o time lê, no SQL Editor ─────────────────────────────────────────────────

create table interno.uso_da_ia (
  id bigint generated always as identity primary key,
  espaco_id uuid references public.espacos (id) on delete set null,
  empresa_id uuid references public.empresas (id) on delete set null,
  pessoa_id uuid references public.pessoas (id) on delete set null,
  funcionalidade text not null check (funcionalidade in ('perguntar', 'leitura', 'insights')),
  modelo text not null,
  chamadas integer not null default 1,
  entrada integer not null default 0,
  cache_leitura integer not null default 0,
  cache_escrita integer not null default 0,
  saida integer not null default 0,
  custo_usd numeric(12, 6) not null default 0,
  -- A resposta foi cobrada (Perguntar à IA com dado) e quantos créditos.
  creditos integer not null default 0,
  em timestamptz not null default now()
);
create index uso_da_ia_por_mes on interno.uso_da_ia (funcionalidade, em);

-- O resumo que decide o custo em créditos antes do lançamento (Q49 A).
create view interno.custo_da_ia as
  select date_trunc('month', u.em at time zone 'America/Sao_Paulo')::date as mes, u.funcionalidade, u.modelo,
         count(*) as execucoes, sum(u.chamadas) as chamadas, sum(u.entrada) as entrada, sum(u.cache_leitura) as cache_leitura,
         sum(u.cache_escrita) as cache_escrita, sum(u.saida) as saida, round(sum(u.custo_usd), 4) as custo_usd,
         round(avg(u.custo_usd), 4) as custo_medio_usd, sum(u.creditos) as creditos
  from interno.uso_da_ia u
  group by 1, 2, 3;

alter table public.creditos enable row level security;
alter table public.pedidos_de_creditos enable row level security;
alter table public.conversas enable row level security;
alter table public.insights_da_ia enable row level security;
-- Só pelas funções abaixo: nenhuma leitura direta das tabelas.
revoke all on public.creditos, public.pedidos_de_creditos, public.conversas, public.insights_da_ia from anon, authenticated;
revoke all on interno.uso_da_ia, interno.custo_da_ia from public, anon, authenticated;

-- ─── Mídia somada, sem conferir a sessão (só para as funções `ia_*` e as desta migration) ───────────────────

/**
 * A mídia da conta atual da empresa somada por `p_nivel` (total · dia · campanha · conjunto · anuncio) no período;
 * `p_pai` filtra os filhos; `p_campanha`, uma campanha só. Lista em JSON, do maior investimento para o menor (dia: na ordem).
 */
create function interno.midia_agrupada(
  p_empresa uuid, p_de date, p_ate date, p_nivel text, p_pai text default null, p_campanha text default null, p_limite integer default 50
)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_acao text;
  v_conexao uuid;
  v_conta text;
  v_out jsonb;
begin
  select interno.acao_do_resultado(e.vocabulario) into v_acao from public.empresas e where e.id = p_empresa;
  select c.id, c.conta_id into v_conexao, v_conta from public.conexoes c where c.empresa_id = p_empresa and c.fonte = 'meta_ads';
  with base as (
    select case p_nivel when 'dia' then d.dia::text when 'campanha' then d.campanha_id when 'conjunto' then d.conjunto_id
                        when 'anuncio' then d.anuncio_id else 'total' end as chave,
           case p_nivel when 'conjunto' then d.campanha_id when 'anuncio' then d.conjunto_id end as pai,
           d.investimento, d.impressoes, d.cliques, d.cliques_no_link,
           coalesce((d.acoes ->> v_acao)::numeric, 0) as resultado, coalesce((d.valores ->> 'omni_purchase')::numeric, 0) as valor
    from public.midia_dias d
    where d.conexao_id = v_conexao and d.conta_id = v_conta and d.dia between p_de and p_ate
      and (p_campanha is null or d.campanha_id = p_campanha)
  ), somas as (
    select b.chave, sum(b.investimento) as inv, sum(b.impressoes) as imp, sum(b.cliques) as cli, sum(b.cliques_no_link) as lnk,
           sum(b.resultado) as res, sum(b.valor) as val
    from base b where p_pai is null or b.pai = p_pai
    group by b.chave
  ), linhas as (
    select s.*, e.nome, e.status,
           row_number() over (order by case when p_nivel = 'dia' then s.chave end, s.inv desc, s.chave) as n
    from somas s
    left join public.midia_entidades e
      on p_nivel in ('campanha', 'conjunto', 'anuncio') and e.conexao_id = v_conexao and e.nivel = p_nivel and e.id_externo = s.chave
    order by case when p_nivel = 'dia' then s.chave end, s.inv desc, s.chave
    limit p_limite
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', l.chave, 'nome', coalesce(l.nome, l.chave), 'status', l.status,
           'investimento', round(l.inv, 2), 'impressoes', l.imp, 'cliques', l.cli, 'cliquesNoLink', l.lnk,
           'resultado', l.res, 'valor', round(l.val, 2)) order by l.n), '[]'::jsonb)
  into v_out
  from linhas l;
  return v_out;
end;
$$;

/** O total do período (um objeto, zerado sem dia). */
create function interno.midia_total(p_empresa uuid, p_de date, p_ate date, p_campanha text default null)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(interno.midia_agrupada(p_empresa, p_de, p_ate, 'total', null, p_campanha) -> 0,
                  jsonb_build_object('investimento', 0, 'impressoes', 0, 'cliques', 0, 'cliquesNoLink', 0, 'resultado', 0, 'valor', 0))
         - 'id' - 'nome' - 'status';
$$;

-- ─── Funções da tela (sessão da pessoa) ───────────────────────────────────────────────────────────────────────

-- Achados com a leitura da IA (substitui a da fase 3: só acrescenta `leitura` e `leituraEm`).
create or replace function public.achados_da_empresa(p_empresa uuid)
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
      'ocorrencias', a.ocorrencias, 'abertoEm', a.aberto_em, 'detectadoEm', a.detectado_em, 'resolvidoEm', a.resolvido_em,
      'leitura', a.leitura, 'leituraEm', a.leitura_em
    ) order by a.aberto_em desc)
    from public.achados a
    where a.empresa_id = p_empresa
      and (a.estado <> 'resolvido' or a.resolvido_em > now() - interval '30 days')
      and not exists (select 1 from public.regras_desligadas r where r.empresa_id = p_empresa and r.regra = a.regra)
  ), '[]'::jsonb);
end;
$$;

/** Créditos de IA do espaço (Configurações › Créditos de IA): saldo, consumo do mês, histórico e o pedido pendente. */
create function public.creditos_do_espaco(p_espaco uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_mes date := interno.mes_de(now());
  v_criado date;
  s record;
begin
  if p_espaco not in (select interno.espacos_da_pessoa()) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  select * into s from interno.saldo_do_espaco(p_espaco);
  select interno.mes_de(criado_em) into v_criado from public.espacos where id = p_espaco;
  return jsonb_build_object(
    'nome', (select nome from public.espacos where id = p_espaco),
    'saldo', jsonb_build_object('total', s.total, 'franquia', s.franquia, 'franquiaRestante', s.franquia_restante,
                                'comprado', s.comprado, 'usadosNoMes', s.usados_no_mes),
    'custos', jsonb_build_object('perguntar', 1),
    'gerencia', interno.gere_espaco(p_espaco),
    'porFuncionalidade', coalesce((
      select jsonb_agg(jsonb_build_object('funcionalidade', x.funcionalidade, 'creditos', x.n) order by x.n desc)
      from (select c.funcionalidade, -sum(c.quantidade) as n from public.creditos c
            where c.espaco_id = p_espaco and c.tipo = 'consumo' and interno.mes_de(c.em) = v_mes group by 1) x), '[]'::jsonb),
    'porPessoa', coalesce((
      select jsonb_agg(jsonb_build_object('nome', x.nome, 'creditos', x.n) order by x.n desc)
      from (select coalesce(nullif(p.nome, ''), p.email, 'Pessoa removida') as nome, -sum(c.quantidade) as n
            from public.creditos c left join public.pessoas p on p.id = c.pessoa_id
            where c.espaco_id = p_espaco and c.tipo = 'consumo' and interno.mes_de(c.em) = v_mes group by 1) x), '[]'::jsonb),
    'porEmpresa', coalesce((
      select jsonb_agg(jsonb_build_object('nome', x.nome, 'creditos', x.n) order by x.n desc)
      from (select coalesce(e.nome, 'Empresa removida') as nome, -sum(c.quantidade) as n
            from public.creditos c left join public.empresas e on e.id = c.empresa_id
            where c.espaco_id = p_espaco and c.tipo = 'consumo' and interno.mes_de(c.em) = v_mes group by 1) x), '[]'::jsonb),
    -- Histórico: os lançamentos e a franquia de cada mês desde a criação do espaço (até 12 meses).
    'historico', coalesce((
      select jsonb_agg(h.item order by h.em desc, h.ordem desc)
      from (
        (select c.em, c.id as ordem, jsonb_build_object(
                  'id', 'c' || c.id, 'tipo', c.tipo, 'quantidade', c.quantidade, 'titulo', c.titulo, 'funcionalidade', c.funcionalidade,
                  'empresa', e.nome, 'pessoa', coalesce(nullif(p.nome, ''), p.email), 'valor', c.valor, 'em', c.em) as item
         from public.creditos c
         left join public.empresas e on e.id = c.empresa_id
         left join public.pessoas p on p.id = c.pessoa_id
         where c.espaco_id = p_espaco
         order by c.em desc limit 200)
        union all
        (select (m.mes at time zone 'America/Sao_Paulo'), 0::bigint, jsonb_build_object(
                  'id', 'f' || m.mes::date, 'tipo', 'franquia', 'quantidade', s.franquia, 'titulo', 'Franquia do mês', 'em',
                  (m.mes at time zone 'America/Sao_Paulo'))
         from generate_series(greatest(v_criado, (v_mes - interval '11 months')::date)::timestamp, v_mes::timestamp, interval '1 month') as m(mes))
      ) h), '[]'::jsonb),
    'pedido', (
      select jsonb_build_object('id', d.id, 'pacote', d.pacote, 'valor', d.valor, 'em', d.pedido_em,
                                'pessoa', coalesce(nullif(p.nome, ''), p.email))
      from public.pedidos_de_creditos d left join public.pessoas p on p.id = d.pedido_por
      where d.espaco_id = p_espaco and d.lancado_em is null and d.cancelado_em is null
    )
  );
end;
$$;

/** Comprar créditos (Q87 A): quem gerencia o espaço pede um pacote; um pedido pendente por vez. */
create function public.pedir_creditos(p_espaco uuid, p_pacote integer)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not interno.gere_espaco(p_espaco) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_pacote not in (100, 300, 500) then
    raise exception 'dados_invalidos';
  end if;
  if exists (select 1 from public.pedidos_de_creditos where espaco_id = p_espaco and lancado_em is null and cancelado_em is null) then
    raise exception 'pedido_pendente';
  end if;
  insert into public.pedidos_de_creditos (espaco_id, pacote, valor, pedido_por)
    values (p_espaco, p_pacote, interno.preco_do_pacote(p_pacote), (select auth.uid()))
    returning id into v_id;
  perform interno.registrar(p_espaco, null, 'pedido_de_creditos', jsonb_build_object('pacote', p_pacote));
  return v_id;
end;
$$;

/** O que a pergunta precisa antes de ir ao modelo: quem pergunta, a empresa, a conta da Meta Ads e o saldo. */
create function public.contexto_da_pergunta(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_espaco uuid;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  select espaco_id into v_espaco from public.empresas where id = p_empresa;
  return jsonb_build_object(
    'pessoa', (select jsonb_build_object('id', p.id, 'nome', p.nome) from public.pessoas p where p.id = (select auth.uid())),
    'espaco', v_espaco,
    'empresa', (select jsonb_build_object('nome', e.nome, 'segmento', e.segmento, 'vocabulario', e.vocabulario)
                from public.empresas e where e.id = p_empresa),
    'conta', (select jsonb_build_object('nome', c.conta_nome, 'moeda', c.moeda, 'estado', c.estado, 'sincronizadaAte', c.sincronizada_ate,
                                        'atualizadaEm', c.ultima_sincronizacao_em)
              from public.conexoes c where c.empresa_id = p_empresa and c.fonte = 'meta_ads'),
    'saldo', (select s.total from interno.saldo_do_espaco(v_espaco) s),
    'custo', 1
  );
end;
$$;

/** A resposta com dado do Perguntar à IA gasta 1 crédito, quando chega (PD-064). Devolve o saldo depois. */
create function public.cobrar_resposta(p_empresa uuid, p_titulo text)
returns integer
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return interno.gastar((select espaco_id from public.empresas where id = p_empresa), p_empresa, (select auth.uid()), 'perguntar', 1,
                        '“' || left(coalesce(p_titulo, 'pergunta'), 180) || '”');
end;
$$;

create function public.conversas_da_empresa(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', c.id, 'titulo', c.titulo, 'contexto', c.contexto, 'periodo', c.periodo,
                                        'criadaEm', c.criada_em, 'atualizadaEm', c.atualizada_em) order by c.atualizada_em desc)
    from (select * from public.conversas where empresa_id = p_empresa and pessoa_id = (select auth.uid())
          order by atualizada_em desc limit 30) c
  ), '[]'::jsonb);
end;
$$;

/** Uma conversa, só para quem perguntou e enquanto for da empresa. */
create function public.conversa(p_conversa text)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  c public.conversas;
begin
  select * into c from public.conversas where id = p_conversa and pessoa_id = (select auth.uid());
  if c.id is null or not interno.e_membro(c.empresa_id) then
    return null;
  end if;
  return jsonb_build_object('id', c.id, 'empresa', c.empresa_id, 'titulo', c.titulo, 'contexto', c.contexto, 'periodo', c.periodo,
                            'mensagens', c.mensagens, 'criadaEm', c.criada_em, 'atualizadaEm', c.atualizada_em);
end;
$$;

/** Grava a conversa inteira: depois de cada resposta, e quando a tela muda as mensagens sem o modelo (contexto, Útil). */
create function public.gravar_conversa(p_conversa text, p_empresa uuid, p_titulo text, p_contexto jsonb, p_periodo text, p_mensagens jsonb)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_dono uuid;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if jsonb_typeof(p_mensagens) <> 'array' or jsonb_array_length(p_mensagens) > 200 or octet_length(p_mensagens::text) > 2000000
     or length(p_conversa) not between 8 and 64 then
    raise exception 'dados_invalidos';
  end if;
  select pessoa_id into v_dono from public.conversas where id = p_conversa;
  if v_dono is not null and v_dono <> (select auth.uid()) then
    raise exception 'nao_encontrado';
  end if;
  insert into public.conversas (id, empresa_id, pessoa_id, titulo, contexto, periodo, mensagens)
    values (p_conversa, p_empresa, (select auth.uid()), left(coalesce(nullif(btrim(p_titulo), ''), 'Conversa'), 120), p_contexto,
            left(p_periodo, 60), p_mensagens)
  on conflict (id) do update set mensagens = excluded.mensagens, atualizada_em = now()
    where public.conversas.pessoa_id = (select auth.uid()) and public.conversas.empresa_id = p_empresa;
  if not found then
    raise exception 'nao_encontrado';
  end if;
end;
$$;

/** Os Insights mais recentes da empresa (Pode melhorar · Indo bem), ou nulo antes do primeiro. */
create function public.insights_da_empresa(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return (select jsonb_build_object('itens', i.itens, 'dadoAte', i.dado_ate, 'sincronizadaEm', i.sincronizada_em, 'geradoEm', i.gerado_em)
          from public.insights_da_ia i where i.empresa_id = p_empresa order by i.gerado_em desc limit 1);
end;
$$;

-- ─── Funções do job e do registro de uso (chave secreta) ──────────────────────────────────────────────────────

/** Achados de Precisa de ação ainda sem leitura, em empresas com o histórico importado (os de qualidade não pedem). */
create function public.ia_achados_para_ler(p_limite integer default 10)
returns table (achado uuid, empresa uuid)
language sql stable security definer set search_path = ''
as $$
  select a.id, a.empresa_id
  from public.achados a
  join public.conexoes c on c.empresa_id = a.empresa_id and c.fonte = 'meta_ads'
  where a.grupo = 'action' and a.estado in ('aberto', 'visto') and a.leitura is null and a.regra not like 'Q%'
    and c.estado in ('ativa', 'erro') and c.sincronizada_ate is not null
    and not exists (select 1 from public.regras_desligadas r where r.empresa_id = a.empresa_id and r.regra = a.regra)
  order by a.aberto_em
  limit p_limite;
$$;

/** O que a leitura de um achado lê: o achado, a empresa, a conta, a série dos 14 dias e o detalhe um nível abaixo. */
create function public.ia_contexto_do_achado(p_achado uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  a public.achados;
  e public.empresas;
  c public.conexoes;
  v_ontem date := (now() at time zone 'America/Sao_Paulo')::date - 1;
  v_de date;
  v_ate date;
  v_de0 date;
  v_ate0 date;
  v_camp text;
  v_nivel text;
begin
  select * into a from public.achados where id = p_achado;
  if a.id is null then
    raise exception 'nao_encontrado';
  end if;
  select * into e from public.empresas where id = a.empresa_id;
  select * into c from public.conexoes where empresa_id = a.empresa_id and fonte = 'meta_ads';
  v_de := coalesce((a.evidencia #>> '{janela,de}')::date, v_ontem - 6);
  v_ate := coalesce((a.evidencia #>> '{janela,ate}')::date, v_ontem);
  v_de0 := coalesce((a.evidencia #>> '{anterior,de}')::date, v_de - 7);
  v_ate0 := coalesce((a.evidencia #>> '{anterior,ate}')::date, v_de - 1);
  v_camp := case when a.entidade_nivel = 'campanha' then a.entidade_id end;
  v_nivel := case when v_camp is not null then 'conjunto' else 'campanha' end;
  return jsonb_build_object(
    'achado', jsonb_build_object('regra', a.regra, 'titulo', a.titulo, 'nivel', a.entidade_nivel, 'entidade', a.entidade_nome,
                                 'metrica', a.metrica, 'severidade', a.severidade, 'evidencia', a.evidencia, 'abertoEm', a.aberto_em),
    'empresa', jsonb_build_object('nome', e.nome, 'segmento', e.segmento, 'vocabulario', e.vocabulario),
    'conta', jsonb_build_object('nome', c.conta_nome, 'moeda', c.moeda, 'atualizadaEm', c.ultima_sincronizacao_em),
    'periodo', jsonb_build_object('de', v_de, 'ate', v_ate),
    'anterior', jsonb_build_object('de', v_de0, 'ate', v_ate0),
    'serie', interno.midia_agrupada(a.empresa_id, v_de0, v_ate, 'dia', null, v_camp, 60),
    'detalhe', jsonb_build_object(
      'nivel', v_nivel,
      'atual', interno.midia_agrupada(a.empresa_id, v_de, v_ate, v_nivel, v_camp, v_camp, 10),
      'anterior', interno.midia_agrupada(a.empresa_id, v_de0, v_ate0, v_nivel, v_camp, v_camp, 10))
  );
end;
$$;

create function public.ia_gravar_leitura(p_achado uuid, p_leitura jsonb)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if jsonb_typeof(p_leitura) <> 'object' or coalesce(p_leitura ->> 'interpretacao', '') = '' then
    raise exception 'dados_invalidos';
  end if;
  update public.achados set leitura = p_leitura, leitura_em = now() where id = p_achado and leitura is null;
end;
$$;

/** Empresas com Insights a escrever: o histórico importado e uma revisão (ou a primeira sincronização) depois do último. */
create function public.ia_empresas_para_insights(p_limite integer default 10)
returns table (empresa uuid)
language sql stable security definer set search_path = ''
as $$
  select c.empresa_id
  from public.conexoes c
  join public.empresas e on e.id = c.empresa_id and e.arquivada_em is null
  where c.fonte = 'meta_ads' and c.estado in ('ativa', 'erro') and c.sincronizada_ate is not null and c.revisada_em is not null
    and not exists (select 1 from public.insights_da_ia i where i.empresa_id = c.empresa_id and i.gerado_em >= c.revisada_em)
  order by c.revisada_em
  limit p_limite;
$$;

/** O que os Insights leem: o mês até ontem, o mês passado, a semana contra a anterior por campanha, metas e achados abertos. */
create function public.ia_contexto_da_empresa(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  e public.empresas;
  c public.conexoes;
  v_ontem date := (now() at time zone 'America/Sao_Paulo')::date - 1;
  v_mes date := date_trunc('month', (now() at time zone 'America/Sao_Paulo'))::date;
  v_passado date := (date_trunc('month', (now() at time zone 'America/Sao_Paulo')) - interval '1 month')::date;
begin
  select * into e from public.empresas where id = p_empresa;
  select * into c from public.conexoes where empresa_id = p_empresa and fonte = 'meta_ads';
  if e.id is null or c.id is null then
    raise exception 'nao_encontrado';
  end if;
  return jsonb_build_object(
    'empresa', jsonb_build_object('nome', e.nome, 'segmento', e.segmento, 'vocabulario', e.vocabulario),
    'conta', jsonb_build_object('nome', c.conta_nome, 'moeda', c.moeda, 'atualizadaEm', c.ultima_sincronizacao_em, 'sincronizadaAte', c.sincronizada_ate),
    'ontem', v_ontem,
    'mes', case when v_ontem >= v_mes then jsonb_build_object('de', v_mes, 'ate', v_ontem, 'total', interno.midia_total(p_empresa, v_mes, v_ontem)) end,
    'mesPassado', jsonb_build_object('de', v_passado, 'ate', v_mes - 1, 'total', interno.midia_total(p_empresa, v_passado, v_mes - 1)),
    'semana', jsonb_build_object('de', v_ontem - 6, 'ate', v_ontem, 'total', interno.midia_total(p_empresa, v_ontem - 6, v_ontem),
                                 'campanhas', interno.midia_agrupada(p_empresa, v_ontem - 6, v_ontem, 'campanha', null, null, 15)),
    'semanaAnterior', jsonb_build_object('de', v_ontem - 13, 'ate', v_ontem - 7, 'total', interno.midia_total(p_empresa, v_ontem - 13, v_ontem - 7),
                                         'campanhas', interno.midia_agrupada(p_empresa, v_ontem - 13, v_ontem - 7, 'campanha', null, null, 15)),
    'metas', coalesce((select jsonb_agg(jsonb_build_object('metrica', m.metrica, 'alvo', m.alvo)) from public.metas m
                       where m.empresa_id = p_empresa and m.mes = v_mes), '[]'::jsonb),
    'achadosAbertos', coalesce((select jsonb_agg(jsonb_build_object('titulo', a.titulo, 'regra', a.regra, 'entidade', a.entidade_nome))
                                from public.achados a where a.empresa_id = p_empresa and a.estado in ('aberto', 'visto', 'decidido')), '[]'::jsonb)
  );
end;
$$;

create function public.ia_gravar_insights(p_empresa uuid, p_itens jsonb, p_dado_ate date)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) > 8 then
    raise exception 'dados_invalidos';
  end if;
  insert into public.insights_da_ia (empresa_id, itens, dado_ate, sincronizada_em)
    values (p_empresa, p_itens, p_dado_ate,
            (select c.ultima_sincronizacao_em from public.conexoes c where c.empresa_id = p_empresa and c.fonte = 'meta_ads'));
  -- Guarda os 30 últimos por empresa.
  delete from public.insights_da_ia where empresa_id = p_empresa and id not in (
    select id from public.insights_da_ia where empresa_id = p_empresa order by gerado_em desc limit 30);
end;
$$;

/** Uma execução da IA: tokens, custo e créditos cobrados. A API chama depois de conferir a pessoa pela sessão dela. */
create function public.ia_registrar_uso(
  p_empresa uuid, p_pessoa uuid, p_funcionalidade text, p_modelo text, p_chamadas integer, p_entrada integer,
  p_cache_leitura integer, p_cache_escrita integer, p_saida integer, p_custo_usd numeric, p_creditos integer
)
returns void
language sql volatile security definer set search_path = ''
as $$
  insert into interno.uso_da_ia (espaco_id, empresa_id, pessoa_id, funcionalidade, modelo, chamadas, entrada, cache_leitura,
                                 cache_escrita, saida, custo_usd, creditos)
  values ((select espaco_id from public.empresas where id = p_empresa), p_empresa, p_pessoa, p_funcionalidade, left(p_modelo, 80),
          greatest(0, p_chamadas), greatest(0, p_entrada), greatest(0, p_cache_leitura), greatest(0, p_cache_escrita),
          greatest(0, p_saida), greatest(0, p_custo_usd), greatest(0, p_creditos));
$$;

-- ─── Quem chama o quê ─────────────────────────────────────────────────────────────────────────────────────────

revoke all on function
  interno.preco_do_pacote(integer), interno.mes_de(timestamptz), interno.saldo_do_espaco(uuid),
  interno.gastar(uuid, uuid, uuid, text, integer, text), interno.lancar_recarga(uuid),
  interno.midia_agrupada(uuid, date, date, text, text, text, integer), interno.midia_total(uuid, date, date, text)
from public, anon, authenticated;

revoke all on function
  public.creditos_do_espaco(uuid), public.pedir_creditos(uuid, integer), public.contexto_da_pergunta(uuid),
  public.cobrar_resposta(uuid, text), public.conversas_da_empresa(uuid), public.conversa(text),
  public.gravar_conversa(text, uuid, text, jsonb, text, jsonb),
  public.insights_da_empresa(uuid),
  public.ia_achados_para_ler(integer), public.ia_contexto_do_achado(uuid), public.ia_gravar_leitura(uuid, jsonb),
  public.ia_empresas_para_insights(integer), public.ia_contexto_da_empresa(uuid), public.ia_gravar_insights(uuid, jsonb, date),
  public.ia_registrar_uso(uuid, uuid, text, text, integer, integer, integer, integer, integer, numeric, integer)
from public, anon, authenticated;

grant execute on function
  public.creditos_do_espaco(uuid), public.pedir_creditos(uuid, integer), public.contexto_da_pergunta(uuid),
  public.cobrar_resposta(uuid, text), public.conversas_da_empresa(uuid), public.conversa(text),
  public.gravar_conversa(text, uuid, text, jsonb, text, jsonb),
  public.insights_da_empresa(uuid)
to authenticated;

grant execute on function
  public.ia_achados_para_ler(integer), public.ia_contexto_do_achado(uuid), public.ia_gravar_leitura(uuid, jsonb),
  public.ia_empresas_para_insights(integer), public.ia_contexto_da_empresa(uuid), public.ia_gravar_insights(uuid, jsonb, date),
  public.ia_registrar_uso(uuid, uuid, text, text, integer, integer, integer, integer, integer, numeric, integer)
to service_role;
