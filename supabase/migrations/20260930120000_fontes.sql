-- Fontes de dado da empresa (ADR-002 › fase 2 · PD-043 · PD-060): a conexão de cada fonte, o histórico de
-- sincronização, as campanhas, conjuntos e anúncios e as métricas por dia. Primeira fonte: Meta Ads.
--
--   conexoes ── uma por fonte na empresa (PD-043: uma conta por fonte), com estado, conta e progresso
--     ├ interno.tokens_das_fontes   token da fonte, cifrado pela API (CHAVE_DOS_TOKENS); nenhum papel o lê
--     ├ sincronizacoes              histórico de cada sincronização (PRD § 32)
--     ├ midia_entidades             campanhas, conjuntos e anúncios da conta
--     └ midia_dias                  métricas por anúncio e dia, com as ações cruas da fonte
--
-- Quem é membro da empresa lê a conexão, o histórico e as métricas. Conectar, escolher conta, pedir sincronização e
-- desconectar: só o Administrador (PRD § 10). O que o job grava (token, métricas, progresso) passa por funções que
-- só o papel `service_role` executa: a API usa a chave secreta só nelas, depois de conferir a pessoa pelo token dela.

create type public.estado_da_conexao as enum (
  'autorizada',             -- login na fonte feito, falta escolher a conta
  'primeira_sincronizacao', -- importando o histórico (PD-043: nenhum número até terminar)
  'ativa',
  'erro',                   -- a última sincronização falhou; há nova tentativa marcada
  'autorizacao_expirada',   -- a fonte pediu nova autorização (Reconectar · PD-055)
  'desconectada'
);

create table public.conexoes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  fonte text not null check (fonte in ('meta_ads')),
  estado public.estado_da_conexao not null,
  conta_id text,
  conta_nome text,
  moeda text,
  fuso text,
  conectada_por uuid references public.pessoas (id) on delete set null,
  conectada_em timestamptz,
  -- Primeira sincronização: de `historico_desde` até ontem, em janelas; `sincronizada_ate` é o último dia importado.
  historico_desde date,
  sincronizada_ate date,
  ultima_sincronizacao_em timestamptz,
  -- O job pega a conexão quando chega a hora; enquanto roda, a hora avança (um job por conexão por vez).
  proxima_sincronizacao_em timestamptz,
  falha jsonb,
  atualizada_em timestamptz not null default now(),
  unique (empresa_id, fonte)
);

create table interno.tokens_das_fontes (
  conexao_id uuid primary key references public.conexoes (id) on delete cascade,
  cifrado text not null,
  expira_em timestamptz,
  atualizado_em timestamptz not null default now()
);

create table public.sincronizacoes (
  id bigint generated always as identity primary key,
  conexao_id uuid not null references public.conexoes (id) on delete cascade,
  tipo text not null check (tipo in ('primeira', 'diaria', 'manual')),
  de date,
  ate date,
  inicio timestamptz not null default now(),
  fim timestamptz,
  estado text not null default 'rodando' check (estado in ('rodando', 'ok', 'erro')),
  linhas integer not null default 0,
  erro text
);

create index sincronizacoes_conexao on public.sincronizacoes (conexao_id, inicio desc);

-- `conta_id` nas linhas: trocar de conta começa outra primeira sincronização e a conta anterior só sai quando ela
-- termina (Q33 A: até lá, a tela diz que o número ainda é da conta anterior).
create table public.midia_entidades (
  conexao_id uuid not null references public.conexoes (id) on delete cascade,
  conta_id text not null,
  nivel text not null check (nivel in ('campanha', 'conjunto', 'anuncio')),
  id_externo text not null,
  pai_externo text,
  nome text not null,
  status text,
  objetivo text,
  -- Na moeda da conta (a fonte manda em centavos; a API converte).
  orcamento_diario numeric,
  atualizada_em timestamptz not null default now(),
  primary key (conexao_id, nivel, id_externo)
);

create table public.midia_dias (
  conexao_id uuid not null references public.conexoes (id) on delete cascade,
  conta_id text not null,
  campanha_id text not null,
  conjunto_id text not null,
  anuncio_id text not null,
  dia date not null,
  investimento numeric not null default 0,
  impressoes bigint not null default 0,
  cliques bigint not null default 0,
  cliques_no_link bigint not null default 0,
  -- Ações cruas da fonte (tipo → quantidade e tipo → valor): o que conta como resultado sai daqui na leitura, pelo
  -- vocabulário da empresa (PD-048), sem sincronizar de novo quando a regra muda.
  acoes jsonb not null default '{}'::jsonb,
  valores jsonb not null default '{}'::jsonb,
  primary key (conexao_id, anuncio_id, dia)
);

create index midia_dias_conta on public.midia_dias (conexao_id, conta_id, dia);

-- ─── Quem pode ────────────────────────────────────────────────────────────────────────────────────────────────

create function interno.e_membro_da_conexao(p_conexao uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.conexoes c join public.membros m on m.empresa_id = c.empresa_id
    where c.id = p_conexao and m.pessoa_id = (select auth.uid())
  );
$$;

-- Administrador de uma empresa, para uma pessoa dada (o retorno do login da fonte não tem sessão: a pessoa vem do
-- estado assinado pela API).
create function interno.e_admin_de(p_empresa uuid, p_pessoa uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.membros m
    where m.empresa_id = p_empresa and m.pessoa_id = p_pessoa and m.perfil = 'administrador'
  );
$$;

revoke all on function interno.e_membro_da_conexao(uuid), interno.e_admin_de(uuid, uuid) from public;
grant execute on function interno.e_membro_da_conexao(uuid) to authenticated;

alter table public.conexoes enable row level security;
alter table interno.tokens_das_fontes enable row level security;
alter table public.sincronizacoes enable row level security;
alter table public.midia_entidades enable row level security;
alter table public.midia_dias enable row level security;

revoke all on public.conexoes, public.sincronizacoes, public.midia_entidades, public.midia_dias from anon, authenticated;
revoke all on interno.tokens_das_fontes from public, anon, authenticated;

grant select on public.conexoes, public.sincronizacoes, public.midia_entidades, public.midia_dias to authenticated;
create policy conexoes_leitura on public.conexoes for select to authenticated using (interno.e_membro(empresa_id));
create policy sincronizacoes_leitura on public.sincronizacoes for select to authenticated using (interno.e_membro_da_conexao(conexao_id));
create policy midia_entidades_leitura on public.midia_entidades for select to authenticated using (interno.e_membro_da_conexao(conexao_id));
create policy midia_dias_leitura on public.midia_dias for select to authenticated using (interno.e_membro_da_conexao(conexao_id));

-- ─── Funções da tela (sessão da pessoa) ───────────────────────────────────────────────────────────────────────

-- Fontes da empresa como a tela de Integrações lê: estado, conta, progresso e a falha, sem token.
create function public.conexoes_da_empresa(p_empresa uuid)
returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id,
    'fonte', c.fonte,
    'estado', c.estado,
    'contaId', c.conta_id,
    'contaNome', c.conta_nome,
    'moeda', c.moeda,
    'historicoDesde', c.historico_desde,
    'sincronizadaAte', c.sincronizada_ate,
    'ultimaSincronizacaoEm', c.ultima_sincronizacao_em,
    'proximaSincronizacaoEm', c.proxima_sincronizacao_em,
    'falha', c.falha
  ) order by c.fonte), '[]'::jsonb)
  from public.conexoes c
  where c.empresa_id = p_empresa;
$$;

create function public.sou_admin(p_empresa uuid) returns boolean
language sql stable security invoker set search_path = ''
as $$ select interno.e_admin(p_empresa) $$;

-- Escolher (ou trocar) a conta: começa a primeira sincronização dela, de `p_desde` até ontem.
create function public.escolher_conta_da_fonte(
  p_empresa uuid, p_fonte text, p_conta_id text, p_conta_nome text, p_moeda text, p_fuso text, p_desde date
)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_conexao public.conexoes;
begin
  if not interno.e_admin(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  select * into v_conexao from public.conexoes where empresa_id = p_empresa and fonte = p_fonte for update;
  if v_conexao.id is null or v_conexao.estado = 'desconectada'
     or not exists (select 1 from interno.tokens_das_fontes t where t.conexao_id = v_conexao.id) then
    raise exception 'sem_autorizacao';
  end if;
  -- Uma conta por empresa dentro do espaço (PD-043). Entre espaços diferentes não se confere: a agência e o cliente
  -- podem ler a mesma conta, e quem é de outro espaço não fica sabendo de nada.
  if exists (
    select 1 from public.conexoes c join public.empresas e on e.id = c.empresa_id
    where c.fonte = p_fonte and c.conta_id = p_conta_id and c.empresa_id <> p_empresa and c.estado <> 'desconectada'
      and e.espaco_id = (select espaco_id from public.empresas where id = p_empresa)
  ) then
    raise exception 'conta_em_uso';
  end if;

  update public.conexoes set
    conta_id = p_conta_id, conta_nome = p_conta_nome, moeda = p_moeda, fuso = p_fuso,
    estado = 'primeira_sincronizacao', historico_desde = p_desde, sincronizada_ate = null,
    proxima_sincronizacao_em = now(), falha = null, conectada_por = (select auth.uid()), conectada_em = now(),
    atualizada_em = now()
  where id = v_conexao.id;

  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'fonte.conta',
    jsonb_build_object('fonte', p_fonte, 'conta', p_conta_id, 'anterior', v_conexao.conta_id));
end;
$$;

-- "Tentar agora" (PD-055): a conexão entra na fila já.
create function public.pedir_sincronizacao(p_empresa uuid, p_fonte text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not interno.e_admin(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  update public.conexoes set proxima_sincronizacao_em = now(), atualizada_em = now()
  where empresa_id = p_empresa and fonte = p_fonte and estado in ('primeira_sincronizacao', 'ativa', 'erro');
  if not found then
    raise exception 'nao_conectada';
  end if;
end;
$$;

-- Desconectar: o token sai, os dados ficam e param de atualizar (contrato 14: a confirmação diz isso).
create function public.desconectar_fonte(p_empresa uuid, p_fonte text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not interno.e_admin(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  update public.conexoes set estado = 'desconectada', proxima_sincronizacao_em = null, falha = null, atualizada_em = now()
  where empresa_id = p_empresa and fonte = p_fonte
  returning id into v_id;
  if v_id is null then
    raise exception 'nao_conectada';
  end if;
  delete from interno.tokens_das_fontes where conexao_id = v_id;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'fonte.desconectada',
    jsonb_build_object('fonte', p_fonte));
end;
$$;

-- ─── Funções do job e do retorno do login (só service_role) ───────────────────────────────────────────────────

-- Retorno do login na fonte: guarda o token cifrado. Conexão com conta que tinha parado (autorização expirada, erro)
-- volta a sincronizar; sem conta, espera a escolha.
create function public.fonte_guardar_autorizacao(p_empresa uuid, p_pessoa uuid, p_fonte text, p_cifrado text, p_expira timestamptz)
returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_conexao public.conexoes;
  v_estado public.estado_da_conexao;
begin
  if not interno.e_admin_de(p_empresa, p_pessoa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;

  insert into public.conexoes (empresa_id, fonte, estado, conectada_por, conectada_em)
    values (p_empresa, p_fonte, 'autorizada', p_pessoa, now())
    on conflict (empresa_id, fonte) do nothing;
  select * into v_conexao from public.conexoes where empresa_id = p_empresa and fonte = p_fonte for update;

  v_estado := case
    when v_conexao.conta_id is null or v_conexao.estado in ('desconectada', 'autorizada') then 'autorizada'
    when v_conexao.estado = 'primeira_sincronizacao' or v_conexao.ultima_sincronizacao_em is null then 'primeira_sincronizacao'
    else 'ativa'
  end;
  update public.conexoes set
    estado = v_estado, falha = null, atualizada_em = now(),
    proxima_sincronizacao_em = case when v_estado = 'autorizada' then null else now() end
  where id = v_conexao.id;

  insert into interno.tokens_das_fontes (conexao_id, cifrado, expira_em) values (v_conexao.id, p_cifrado, p_expira)
    on conflict (conexao_id) do update set cifrado = excluded.cifrado, expira_em = excluded.expira_em, atualizado_em = now();

  insert into public.eventos (espaco_id, empresa_id, pessoa_id, tipo, dados)
    values ((select espaco_id from public.empresas where id = p_empresa), p_empresa, p_pessoa, 'fonte.autorizada',
      jsonb_build_object('fonte', p_fonte));
  return v_estado::text;
end;
$$;

create function public.fonte_token(p_conexao uuid)
returns table (cifrado text, expira_em timestamptz)
language sql stable security definer set search_path = ''
as $$ select t.cifrado, t.expira_em from interno.tokens_das_fontes t where t.conexao_id = p_conexao $$;

-- A conexão da fonte na empresa, para a API ler o token depois de conferir o Administrador pela sessão.
create function public.fonte_conexao(p_empresa uuid, p_fonte text)
returns table (id uuid, estado public.estado_da_conexao, conta_id text)
language sql stable security definer set search_path = ''
as $$ select c.id, c.estado, c.conta_id from public.conexoes c where c.empresa_id = p_empresa and c.fonte = p_fonte $$;

-- Contas já conectadas em outra empresa do mesmo espaço, com o nome dela (a escolha de conta diz "conecte na empresa
-- dela", como no conectar dos exemplos).
create function public.fonte_conta_em_uso(p_empresa uuid, p_fonte text, p_contas text[])
returns table (conta_id text, empresa text)
language sql stable security definer set search_path = ''
as $$
  select c.conta_id, e.nome
  from public.conexoes c join public.empresas e on e.id = c.empresa_id
  where c.fonte = p_fonte and c.conta_id = any (p_contas) and c.empresa_id <> p_empresa and c.estado <> 'desconectada'
    and e.espaco_id = (select espaco_id from public.empresas where id = p_empresa);
$$;

-- Fila do job: conexões na hora de sincronizar. Cada uma sai com a hora avançada em `p_prazo` (o tempo de um job),
-- então dois jobs ao mesmo tempo não pegam a mesma conexão. `p_empresa`: só as dela (a tela de Integrações puxa a
-- primeira sincronização enquanto a pessoa acompanha, sem esperar o job diário).
create function public.fontes_a_sincronizar(p_limite integer, p_prazo interval, p_empresa uuid default null)
returns table (
  id uuid, empresa_id uuid, fonte text, estado public.estado_da_conexao, conta_id text, moeda text, fuso text,
  historico_desde date, sincronizada_ate date, ultima_sincronizacao_em timestamptz, cifrado text, expira_em timestamptz
)
language plpgsql volatile security definer set search_path = ''
as $$
begin
  return query
  with prontas as (
    select c.id from public.conexoes c
    where c.estado in ('primeira_sincronizacao', 'ativa', 'erro') and c.conta_id is not null
      and c.proxima_sincronizacao_em <= now() and (p_empresa is null or c.empresa_id = p_empresa)
    order by c.proxima_sincronizacao_em
    limit p_limite
    for update skip locked
  ), marcadas as (
    update public.conexoes c set proxima_sincronizacao_em = now() + p_prazo
    from prontas where c.id = prontas.id
    returning c.*
  )
  select m.id, m.empresa_id, m.fonte, m.estado, m.conta_id, m.moeda, m.fuso, m.historico_desde, m.sincronizada_ate,
         m.ultima_sincronizacao_em, t.cifrado, t.expira_em
  from marcadas m left join interno.tokens_das_fontes t on t.conexao_id = m.id;
end;
$$;

create function public.fonte_gravar_entidades(p_conexao uuid, p_conta text, p_linhas jsonb)
returns integer
language sql volatile security definer set search_path = ''
as $$
  with linhas as (
    insert into public.midia_entidades (conexao_id, conta_id, nivel, id_externo, pai_externo, nome, status, objetivo, orcamento_diario, atualizada_em)
    select p_conexao, p_conta, l ->> 'nivel', l ->> 'id', l ->> 'pai', coalesce(l ->> 'nome', ''), l ->> 'status', l ->> 'objetivo',
           (l ->> 'orcamentoDiario')::numeric, now()
    from jsonb_array_elements(p_linhas) l
    on conflict (conexao_id, nivel, id_externo) do update set
      conta_id = excluded.conta_id, pai_externo = excluded.pai_externo, nome = excluded.nome, status = excluded.status,
      objetivo = excluded.objetivo, orcamento_diario = excluded.orcamento_diario, atualizada_em = now()
    returning 1
  )
  select count(*)::integer from linhas;
$$;

-- Nomes que só as métricas trazem (campanha arquivada não vem na lista de campanhas): nome e pai, sem mexer no status,
-- objetivo e orçamento que a lista gravou.
create function public.fonte_gravar_nomes(p_conexao uuid, p_conta text, p_linhas jsonb)
returns integer
language sql volatile security definer set search_path = ''
as $$
  with linhas as (
    insert into public.midia_entidades (conexao_id, conta_id, nivel, id_externo, pai_externo, nome, atualizada_em)
    select p_conexao, p_conta, l ->> 'nivel', l ->> 'id', l ->> 'pai', coalesce(l ->> 'nome', ''), now()
    from jsonb_array_elements(p_linhas) l
    on conflict (conexao_id, nivel, id_externo) do update set
      conta_id = excluded.conta_id, pai_externo = coalesce(excluded.pai_externo, midia_entidades.pai_externo),
      nome = excluded.nome, atualizada_em = now()
    returning 1
  )
  select count(*)::integer from linhas;
$$;

create function public.fonte_gravar_dias(p_conexao uuid, p_conta text, p_linhas jsonb)
returns integer
language sql volatile security definer set search_path = ''
as $$
  with linhas as (
    insert into public.midia_dias (conexao_id, conta_id, campanha_id, conjunto_id, anuncio_id, dia, investimento, impressoes,
                                   cliques, cliques_no_link, acoes, valores)
    select p_conexao, p_conta, l ->> 'campanha', l ->> 'conjunto', l ->> 'anuncio', (l ->> 'dia')::date,
           coalesce((l ->> 'investimento')::numeric, 0), coalesce((l ->> 'impressoes')::bigint, 0),
           coalesce((l ->> 'cliques')::bigint, 0), coalesce((l ->> 'cliquesNoLink')::bigint, 0),
           coalesce(l -> 'acoes', '{}'::jsonb), coalesce(l -> 'valores', '{}'::jsonb)
    from jsonb_array_elements(p_linhas) l
    on conflict (conexao_id, anuncio_id, dia) do update set
      conta_id = excluded.conta_id, campanha_id = excluded.campanha_id, conjunto_id = excluded.conjunto_id,
      investimento = excluded.investimento, impressoes = excluded.impressoes, cliques = excluded.cliques,
      cliques_no_link = excluded.cliques_no_link, acoes = excluded.acoes, valores = excluded.valores
    returning 1
  )
  select count(*)::integer from linhas;
$$;

-- Fim de uma rodada do job. `p_ate`: último dia importado. Na primeira sincronização, `p_concluiu` a encerra: a
-- conexão fica ativa e as linhas de uma conta anterior saem. `p_proxima`: quando o job volta a esta conexão.
create function public.fonte_concluir_rodada(
  p_conexao uuid, p_tipo text, p_de date, p_ate date, p_linhas integer, p_concluiu boolean, p_proxima timestamptz
)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_conta text;
begin
  update public.conexoes set
    sincronizada_ate = greatest(coalesce(sincronizada_ate, p_ate), p_ate),
    estado = case when p_concluiu or estado = 'erro' then 'ativa' else estado end,
    ultima_sincronizacao_em = case when p_concluiu or estado <> 'primeira_sincronizacao' then now() else ultima_sincronizacao_em end,
    proxima_sincronizacao_em = p_proxima, falha = null, atualizada_em = now()
  where id = p_conexao
  returning conta_id into v_conta;

  if p_concluiu then
    delete from public.midia_dias where conexao_id = p_conexao and conta_id <> v_conta;
    delete from public.midia_entidades where conexao_id = p_conexao and conta_id <> v_conta;
  end if;

  insert into public.sincronizacoes (conexao_id, tipo, de, ate, fim, estado, linhas)
    values (p_conexao, p_tipo, p_de, p_ate, now(), 'ok', p_linhas);
end;
$$;

-- Falha de uma rodada (PD-055): autorização expirada pede Reconectar e para; erro marca nova tentativa.
create function public.fonte_falhou(p_conexao uuid, p_tipo text, p_expirada boolean, p_mensagem text, p_proxima timestamptz)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  update public.conexoes set
    estado = case when p_expirada then 'autorizacao_expirada'
                  when estado = 'primeira_sincronizacao' then estado
                  else 'erro' end,
    falha = jsonb_build_object('expirada', p_expirada, 'mensagem', left(p_mensagem, 500), 'em', now(),
                               'novaTentativa', case when p_expirada then null else p_proxima end),
    proxima_sincronizacao_em = case when p_expirada then null else p_proxima end,
    atualizada_em = now()
  where id = p_conexao;
  insert into public.sincronizacoes (conexao_id, tipo, fim, estado, erro) values (p_conexao, p_tipo, now(), 'erro', left(p_mensagem, 500));
end;
$$;

-- ─── Quem chama o quê ─────────────────────────────────────────────────────────────────────────────────────────

revoke all on function
  public.conexoes_da_empresa(uuid), public.sou_admin(uuid),
  public.escolher_conta_da_fonte(uuid, text, text, text, text, text, date),
  public.pedir_sincronizacao(uuid, text), public.desconectar_fonte(uuid, text),
  public.fonte_guardar_autorizacao(uuid, uuid, text, text, timestamptz), public.fonte_token(uuid),
  public.fonte_conexao(uuid, text), public.fonte_conta_em_uso(uuid, text, text[]),
  public.fontes_a_sincronizar(integer, interval, uuid), public.fonte_gravar_entidades(uuid, text, jsonb),
  public.fonte_gravar_nomes(uuid, text, jsonb), public.fonte_gravar_dias(uuid, text, jsonb), public.fonte_concluir_rodada(uuid, text, date, date, integer, boolean, timestamptz),
  public.fonte_falhou(uuid, text, boolean, text, timestamptz)
from public, anon, authenticated;

grant execute on function
  public.conexoes_da_empresa(uuid), public.sou_admin(uuid),
  public.escolher_conta_da_fonte(uuid, text, text, text, text, text, date),
  public.pedir_sincronizacao(uuid, text), public.desconectar_fonte(uuid, text)
to authenticated;

grant execute on function
  public.fonte_guardar_autorizacao(uuid, uuid, text, text, timestamptz), public.fonte_token(uuid),
  public.fonte_conexao(uuid, text), public.fonte_conta_em_uso(uuid, text, text[]),
  public.fontes_a_sincronizar(integer, interval, uuid), public.fonte_gravar_entidades(uuid, text, jsonb),
  public.fonte_gravar_nomes(uuid, text, jsonb), public.fonte_gravar_dias(uuid, text, jsonb), public.fonte_concluir_rodada(uuid, text, date, date, integer, boolean, timestamptz),
  public.fonte_falhou(uuid, text, boolean, text, timestamptz)
to service_role;
