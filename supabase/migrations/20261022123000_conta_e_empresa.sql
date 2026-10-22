-- Conta da pessoa e ciclo de vida da empresa (PD-099 · PD-102 · L-012 · L-016).
--
--   public.sair_da_empresa          qualquer pessoa sai, menos o último Administrador da empresa
--   public.arquivar_empresa         quem gerencia o espaço (PD-078): some do seletor, a sincronização para, 30 dias
--   public.desarquivar_empresa      volta dentro dos 30 dias, se houver vaga no plano
--   interno.apagar_empresas_arquivadas   passados os 30 dias, apaga a empresa e os dados (agenda diária no pg_cron)
--   public.conta_previa_exclusao    o que cairia junto com a conta (a tela avisa antes)
--   public.excluir_conta            apaga a pessoa e os dados pessoais (LGPD art. 18)
--
-- Trocar senha, trocar e-mail e sair de todos os aparelhos são do Supabase Auth e a tela chama direto.
-- Erros: códigos que a API traduz (ultimo_administrador, ultima_empresa, prazo_encerrado, espaco_com_pessoas, email_diferente).

-- ─── Sair de uma empresa ──────────────────────────────────────────────────────────────────────────────────────

create function public.sair_da_empresa(p_empresa uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_pessoa uuid := (select auth.uid());
  v_perfil public.perfil;
begin
  if v_pessoa is null then
    raise exception 'sem_sessao' using errcode = '42501';
  end if;
  -- Trava a empresa: dois Administradores saindo ao mesmo tempo não a deixam sem ninguém.
  perform 1 from public.empresas where id = p_empresa for update;
  select m.perfil into v_perfil from public.membros m where m.empresa_id = p_empresa and m.pessoa_id = v_pessoa;
  if v_perfil is null then
    raise exception 'nao_e_membro';
  end if;
  if v_perfil = 'administrador' and not exists (
    select 1 from public.membros m where m.empresa_id = p_empresa and m.perfil = 'administrador' and m.pessoa_id <> v_pessoa
  ) then
    raise exception 'ultimo_administrador';
  end if;
  delete from public.membros where empresa_id = p_empresa and pessoa_id = v_pessoa;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa,
    'membro.saiu', jsonb_build_object('pessoa', v_pessoa));
end;
$$;

-- ─── Arquivar, desarquivar e apagar depois de 30 dias ─────────────────────────────────────────────────────────

create function public.arquivar_empresa(p_empresa uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_espaco uuid;
begin
  select espaco_id into v_espaco from public.empresas where id = p_empresa and arquivada_em is null;
  if v_espaco is null then
    -- Não existe, já está arquivada ou a pessoa não vê: a mesma resposta, sem entregar qual.
    if exists (select 1 from public.empresas e where e.id = p_empresa and interno.gere_espaco(e.espaco_id)) then
      raise exception 'nao_encontrado';
    end if;
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if not interno.gere_espaco(v_espaco) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  -- Trava o espaço, como criar_empresa: o espaço nunca fica sem empresa ativa.
  perform 1 from public.espacos where id = v_espaco for update;
  if (select count(*) from public.empresas where espaco_id = v_espaco and arquivada_em is null) <= 1 then
    raise exception 'ultima_empresa';
  end if;
  update public.empresas set arquivada_em = now() where id = p_empresa;
  perform interno.registrar(v_espaco, p_empresa, 'empresa.arquivada');
end;
$$;

create function public.desarquivar_empresa(p_empresa uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_espaco uuid;
  v_desde timestamptz;
  v_novas integer;
begin
  select e.espaco_id, e.arquivada_em into v_espaco, v_desde from public.empresas e where e.id = p_empresa;
  if v_espaco is null or not interno.gere_espaco(v_espaco) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if v_desde is null then
    raise exception 'nao_encontrado';
  end if;
  if v_desde <= now() - interval '30 days' then
    raise exception 'prazo_encerrado';
  end if;
  perform 1 from public.espacos where id = v_espaco for update;
  if (select count(*) from public.empresas where espaco_id = v_espaco and arquivada_em is null)
     >= (select pl.empresas from public.espacos s join public.planos pl on pl.id = s.plano_id where s.id = v_espaco) then
    raise exception 'limite_empresas';
  end if;
  -- As pessoas da empresa voltam a ocupar vaga: se passam do limite, não desarquiva.
  select count(*) into v_novas from (
    select p.email from public.membros m join public.pessoas p on p.id = m.pessoa_id where m.empresa_id = p_empresa
    union
    select c.email from public.convites c
    where c.empresa_id = p_empresa and c.aceito_em is null and c.cancelado_em is null and c.expira_em > now()
  ) x
  where x.email not in (select interno.pessoas_no_plano(v_espaco));
  if (select count(*) from interno.pessoas_no_plano(v_espaco)) + v_novas
     > (select pl.pessoas from public.espacos s join public.planos pl on pl.id = s.plano_id where s.id = v_espaco) then
    raise exception 'limite_pessoas';
  end if;

  update public.empresas set arquivada_em = null where id = p_empresa;
  -- A sincronização volta na próxima hora cheia.
  update public.conexoes set proxima_sincronizacao_em = now()
    where empresa_id = p_empresa and estado in ('primeira_sincronizacao', 'ativa', 'erro');
  perform interno.registrar(v_espaco, p_empresa, 'empresa.desarquivada');
end;
$$;

-- Passados os 30 dias, a empresa e tudo o que é dela saem (as chaves em cascata levam os dados). Fica o registro no
-- espaço, sem a empresa, só com o nome.
create function interno.apagar_empresas_arquivadas()
returns integer
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_qtd integer := 0;
  e record;
begin
  for e in select id, espaco_id, nome from public.empresas where arquivada_em <= now() - interval '30 days' for update loop
    insert into public.eventos (espaco_id, empresa_id, pessoa_id, tipo, dados)
      values (e.espaco_id, null, null, 'empresa.apagada', jsonb_build_object('nome', e.nome));
    delete from public.empresas where id = e.id;
    v_qtd := v_qtd + 1;
  end loop;
  return v_qtd;
end;
$$;

revoke all on function interno.apagar_empresas_arquivadas() from public, anon, authenticated;
grant execute on function interno.apagar_empresas_arquivadas() to service_role;

-- Sem pg_cron fora do Supabase (testes locais): a função existe e o teste a chama.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('apagar-empresas-arquivadas', '30 3 * * *', 'select interno.apagar_empresas_arquivadas()');
  else
    raise notice 'conta_e_empresa: sem pg_cron neste banco, a limpeza diária das empresas arquivadas fica de fora';
  end if;
end $$;

-- ─── Excluir a conta ──────────────────────────────────────────────────────────────────────────────────────────

-- Espaços que caem com a conta: os que a pessoa gerencia, ou em que ela é a única Administradora de uma empresa, e que
-- têm outras pessoas. Quem fica sozinho num espaço não entra: esse some sem aviso (não há quem perca nada).
create function interno.espacos_que_caem(p_pessoa uuid)
returns table (id uuid, nome text, empresas integer, pessoas integer)
language sql stable security definer set search_path = ''
as $$
  select s.id, s.nome,
    (select count(*)::integer from public.empresas e where e.espaco_id = s.id),
    (select count(distinct m.pessoa_id)::integer from public.membros m join public.empresas e on e.id = m.empresa_id
       where e.espaco_id = s.id and m.pessoa_id <> p_pessoa)
  from public.espacos s
  where exists (
      select 1 from public.membros m join public.empresas e on e.id = m.empresa_id
      where e.espaco_id = s.id and m.pessoa_id <> p_pessoa
    )
    and (
      s.criado_por = p_pessoa
      or exists (
        select 1 from public.membros a join public.empresas e on e.id = a.empresa_id
        where e.espaco_id = s.id and a.pessoa_id = p_pessoa and a.perfil = 'administrador'
          and not exists (select 1 from public.membros b where b.empresa_id = a.empresa_id and b.perfil = 'administrador' and b.pessoa_id <> p_pessoa)
          and exists (select 1 from public.membros c where c.empresa_id = a.empresa_id and c.pessoa_id <> p_pessoa)
      )
    );
$$;

revoke all on function interno.espacos_que_caem(uuid) from public, anon, authenticated;

create function public.conta_previa_exclusao()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_pessoa uuid := (select auth.uid());
begin
  if v_pessoa is null then
    raise exception 'sem_sessao' using errcode = '42501';
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'nome', x.nome, 'empresas', x.empresas, 'pessoas', x.pessoas) order by x.nome)
    from interno.espacos_que_caem(v_pessoa) x), '[]'::jsonb);
end;
$$;

create function public.excluir_conta(p_email text, p_com_espacos boolean default false)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_pessoa uuid := (select auth.uid());
  v_email text;
  v_caem uuid[];
  r record;
begin
  if v_pessoa is null then
    raise exception 'sem_sessao' using errcode = '42501';
  end if;
  select p.email into v_email from public.pessoas p where p.id = v_pessoa;
  if v_email is null or lower(btrim(coalesce(p_email, ''))) <> v_email then
    raise exception 'email_diferente';
  end if;
  select coalesce(array_agg(x.id), '{}') into v_caem from interno.espacos_que_caem(v_pessoa) x;
  if cardinality(v_caem) > 0 and not coalesce(p_com_espacos, false) then
    raise exception 'espaco_com_pessoas';
  end if;

  -- Quem fica nas empresas em que ela estava vê que ela saiu, sem o id dela.
  for r in
    select distinct e.espaco_id, e.id as empresa_id from public.membros m join public.empresas e on e.id = m.empresa_id
    where m.pessoa_id = v_pessoa and e.espaco_id <> all (v_caem)
  loop
    insert into public.eventos (espaco_id, empresa_id, pessoa_id, tipo, dados)
      values (r.espaco_id, r.empresa_id, null, 'membro.saiu', jsonb_build_object('motivo', 'conta_excluida'));
  end loop;

  delete from public.espacos where id = any (v_caem);
  -- Empresa que ficaria sem ninguém sai junto; espaço que ficaria sem empresa também.
  delete from public.empresas e
    where exists (select 1 from public.membros m where m.empresa_id = e.id and m.pessoa_id = v_pessoa)
      and not exists (select 1 from public.membros m where m.empresa_id = e.id and m.pessoa_id <> v_pessoa);
  delete from public.espacos s
    where s.criado_por = v_pessoa and not exists (select 1 from public.empresas e where e.espaco_id = s.id);

  -- O que é só dela: imagens que anexou, convites que ela recebeu e não aceitou. O resto cai em cascata ou perde o autor.
  delete from public.anexos where pessoa_id = v_pessoa;
  update public.convites set cancelado_em = now() where email = v_email and aceito_em is null and cancelado_em is null;

  -- A conta no Supabase Auth leva junto as sessões, as identidades e a linha em public.pessoas.
  delete from auth.users where id = v_pessoa;
end;
$$;

-- ─── A sincronização não pega empresa arquivada ──────────────────────────────────────────────────────────────

create or replace function public.fontes_a_sincronizar(p_limite integer, p_prazo interval, p_empresa uuid default null)
returns table (
  id uuid, empresa_id uuid, fonte text, estado public.estado_da_conexao, conta_id text, moeda text, fuso text,
  historico_desde date, sincronizada_ate date, ultima_sincronizacao_em timestamptz, revisada_em timestamptz,
  cifrado text, expira_em timestamptz
)
language plpgsql volatile security definer set search_path = ''
as $$
begin
  return query
  with prontas as (
    select c.id from public.conexoes c
    join public.empresas emp on emp.id = c.empresa_id and emp.arquivada_em is null
    where c.estado in ('primeira_sincronizacao', 'ativa', 'erro') and c.conta_id is not null
      and c.proxima_sincronizacao_em <= now() and (p_empresa is null or c.empresa_id = p_empresa)
    order by c.proxima_sincronizacao_em
    limit p_limite
    for update of c skip locked
  ), marcadas as (
    update public.conexoes c set proxima_sincronizacao_em = now() + p_prazo
    from prontas where c.id = prontas.id
    returning c.*
  )
  select m.id, m.empresa_id, m.fonte, m.estado, m.conta_id, m.moeda, m.fuso, m.historico_desde, m.sincronizada_ate,
         m.ultima_sincronizacao_em, m.revisada_em, t.cifrado, t.expira_em
  from marcadas m left join interno.tokens_das_fontes t on t.conexao_id = m.id;
end;
$$;

-- ─── eu(): as empresas arquivadas, para quem gerencia o espaço ───────────────────────────────────────────────

create function interno.arquivadas_do_espaco(p_espaco uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select case when interno.gere_espaco(p_espaco) then (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', e.id, 'nome', e.nome, 'arquivadaEm', e.arquivada_em, 'apagaEm', e.arquivada_em + interval '30 days'
    ) order by e.arquivada_em desc), '[]'::jsonb)
    from public.empresas e where e.espaco_id = p_espaco and e.arquivada_em is not null
  ) else '[]'::jsonb end;
$$;

revoke all on function interno.arquivadas_do_espaco(uuid) from public, anon;
grant execute on function interno.arquivadas_do_espaco(uuid) to authenticated;

create or replace function public.eu()
returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select jsonb_build_object(
    'pessoa', (
      select jsonb_build_object('id', p.id, 'nome', p.nome, 'email', p.email)
      from public.pessoas p where p.id = (select auth.uid())
    ),
    'espacos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id,
        'nome', s.nome,
        'gerencia', interno.gere_espaco(s.id),
        'plano', jsonb_build_object(
          'id', pl.id, 'nome', pl.nome, 'empresas', pl.empresas, 'pessoas', pl.pessoas, 'creditosMes', pl.creditos_mes),
        'empresas', (
          select coalesce(jsonb_agg(jsonb_build_object(
            'id', e.id, 'nome', e.nome, 'segmento', e.segmento, 'vocabulario', e.vocabulario, 'perfil', m.perfil)
            order by e.criado_em), '[]'::jsonb)
          from public.empresas e
          join public.membros m on m.empresa_id = e.id and m.pessoa_id = (select auth.uid())
          where e.espaco_id = s.id and e.arquivada_em is null
        ),
        'arquivadas', interno.arquivadas_do_espaco(s.id)
      ) order by s.criado_em)
      from public.espacos s join public.planos pl on pl.id = s.plano_id
    ), '[]'::jsonb)
  );
$$;

-- ─── Quem chama ───────────────────────────────────────────────────────────────────────────────────────────────

revoke all on function
  public.sair_da_empresa(uuid), public.arquivar_empresa(uuid), public.desarquivar_empresa(uuid),
  public.conta_previa_exclusao(), public.excluir_conta(text, boolean)
from public, anon, authenticated;

grant execute on function
  public.sair_da_empresa(uuid), public.arquivar_empresa(uuid), public.desarquivar_empresa(uuid),
  public.conta_previa_exclusao(), public.excluir_conta(text, boolean)
to authenticated;
