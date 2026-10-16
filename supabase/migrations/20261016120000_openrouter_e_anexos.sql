-- PD-088 · ADR-003: a IA pelo OpenRouter, com a chave e o modelo do espaço de trabalho; anexos de imagem nas conversas;
-- os créditos das funcionalidades novas (dashboard por prompt e resumo da IA) no mesmo saldo do espaço (PD-057).
--
--   modelo    espacos.modelo_ia: o modelo do OpenRouter que o espaço escolheu (nulo = o padrão da plataforma)
--   chave     interno.chaves_da_ia: a chave do OpenRouter do espaço, cifrada pela API (CHAVE_DOS_TOKENS); ninguém lê
--             pelo PostgREST além da chave secreta, e mesmo ela só vê o texto cifrado (como interno.tokens_das_fontes)
--   anexos    public.anexos: a imagem que a pessoa anexou numa conversa, guardada no banco (até 4 MB), de quem enviou
--   créditos  `cobrar` (a pessoa pede) e `ia_cobrar` (a agenda, com a chave secreta) para dashboards e resumos

-- ─── Modelo e chave da IA por espaço ─────────────────────────────────────────────────────────────────────────

alter table public.espacos
  add column modelo_ia text check (modelo_ia is null or modelo_ia ~ '^[a-z0-9._-]+/[a-z0-9._:-]+$');

create table interno.chaves_da_ia (
  espaco_id uuid primary key references public.espacos (id) on delete cascade,
  cifrado text not null,
  -- oauth: "Conectar com o OpenRouter" (PKCE) · colada: a pessoa colou a chave
  origem text not null check (origem in ('oauth', 'colada')),
  conectada_por uuid references public.pessoas (id) on delete set null,
  conectada_em timestamptz not null default now()
);
alter table interno.chaves_da_ia enable row level security;
revoke all on interno.chaves_da_ia from public, anon, authenticated;

/** O que a tela mostra da IA do espaço: o modelo escolhido, se há chave própria (nunca a chave) e se a pessoa gerencia. */
create function public.ia_do_espaco(p_espaco uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (select 1 from interno.espacos_da_pessoa() as s(id) where s.id = p_espaco) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return (
    select jsonb_build_object(
      'modelo', s.modelo_ia,
      'gerencia', s.criado_por = (select auth.uid()),
      'gerente', (select p.nome from public.pessoas p where p.id = s.criado_por),
      'chave', (select jsonb_build_object('origem', k.origem, 'em', k.conectada_em, 'por', p.nome)
                from interno.chaves_da_ia k left join public.pessoas p on p.id = k.conectada_por
                where k.espaco_id = s.id)
    )
    from public.espacos s where s.id = p_espaco
  );
end;
$$;

/** Quem gerencia o espaço escolhe o modelo (nulo volta ao padrão da plataforma). */
create function public.escolher_modelo_da_ia(p_espaco uuid, p_modelo text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not interno.gere_espaco(p_espaco) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_modelo is not null and p_modelo !~ '^[a-z0-9._-]+/[a-z0-9._:-]+$' then
    raise exception 'dados_invalidos';
  end if;
  update public.espacos set modelo_ia = p_modelo where id = p_espaco;
  perform interno.registrar(p_espaco, null, 'ia.modelo', jsonb_build_object('modelo', p_modelo));
end;
$$;

/** Desconectar a chave própria: a IA volta à chave da plataforma, se houver. */
create function public.remover_chave_da_ia(p_espaco uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not interno.gere_espaco(p_espaco) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  delete from interno.chaves_da_ia where espaco_id = p_espaco;
  perform interno.registrar(p_espaco, null, 'ia.chave_removida', '{}'::jsonb);
end;
$$;

/**
 * Guarda a chave cifrada (só a chave secreta: a API cifra e chama depois de conferir a sessão ou o estado assinado do
 * login no OpenRouter). Só quem gerencia o espaço conecta.
 */
create function public.ia_guardar_chave(p_espaco uuid, p_pessoa uuid, p_cifrado text, p_origem text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.espacos where id = p_espaco and criado_por = p_pessoa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_origem not in ('oauth', 'colada') or coalesce(length(p_cifrado), 0) not between 16 and 4000 then
    raise exception 'dados_invalidos';
  end if;
  insert into interno.chaves_da_ia (espaco_id, cifrado, origem, conectada_por, conectada_em)
    values (p_espaco, p_cifrado, p_origem, p_pessoa, now())
  on conflict (espaco_id) do update set cifrado = excluded.cifrado, origem = excluded.origem,
    conectada_por = excluded.conectada_por, conectada_em = now();
  insert into public.eventos (espaco_id, empresa_id, pessoa_id, tipo, dados)
    values (p_espaco, null, p_pessoa, 'ia.chave_conectada', jsonb_build_object('origem', p_origem));
end;
$$;

/**
 * Espaço, modelo e chave cifrada da IA de uma empresa: a API decifra com CHAVE_DOS_TOKENS, que só ela tem. Quem é da
 * empresa chama com a própria sessão (a pergunta, o agente, o dashboard), e o job com a chave secreta (leitura e
 * Insights). O texto cifrado não abre sem a chave da API: a IA liga sem depender da chave secreta do banco.
 */
create function public.ia_config_da_empresa(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if (select auth.jwt() ->> 'role') is distinct from 'service_role' and not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return (
    select jsonb_build_object('espaco', e.espaco_id, 'modelo', s.modelo_ia, 'cifrado', k.cifrado)
    from public.empresas e
    join public.espacos s on s.id = e.espaco_id
    left join interno.chaves_da_ia k on k.espaco_id = s.id
    where e.id = p_empresa
  );
end;
$$;

/** O mesmo, pelo espaço (quem é do espaço, ou o job). */
create function public.ia_config_do_espaco(p_espaco uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if (select auth.jwt() ->> 'role') is distinct from 'service_role'
     and not exists (select 1 from interno.espacos_da_pessoa() as x(id) where x.id = p_espaco) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return (
    select jsonb_build_object('espaco', s.id, 'modelo', s.modelo_ia, 'cifrado', k.cifrado)
    from public.espacos s left join interno.chaves_da_ia k on k.espaco_id = s.id
    where s.id = p_espaco
  );
end;
$$;

/** Quem gerencia o espaço guarda a chave (já cifrada pela API) com a própria sessão. */
create function public.guardar_chave_da_ia(p_espaco uuid, p_cifrado text, p_origem text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not interno.gere_espaco(p_espaco) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  perform public.ia_guardar_chave(p_espaco, (select auth.uid()), p_cifrado, p_origem);
end;
$$;

-- ─── Créditos das funcionalidades novas (PD-057 · PD-070 · PD-066) ───────────────────────────────────────────

alter table public.creditos drop constraint creditos_funcionalidade_check;
alter table public.creditos add constraint creditos_funcionalidade_check
  check (funcionalidade is null or funcionalidade in ('perguntar', 'marketing-os', 'dashboards', 'resumos'));
alter table interno.uso_da_ia drop constraint uso_da_ia_funcionalidade_check;
alter table interno.uso_da_ia add constraint uso_da_ia_funcionalidade_check
  check (funcionalidade in ('perguntar', 'leitura', 'insights', 'marketing-os', 'dashboards', 'resumos', 'relatorios'));

/**
 * Débito do que a pessoa pede à IA além do Perguntar à IA e do Marketing OS: o dashboard por prompt (PD-070) e o "Gerar
 * agora" de um resumo (PD-066). A API diz quanto, pelo preço do servidor; daqui só sai débito, nunca crédito.
 */
create function public.cobrar(p_empresa uuid, p_funcionalidade text, p_quantidade integer, p_titulo text)
returns integer
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_funcionalidade not in ('perguntar', 'marketing-os', 'dashboards', 'resumos') or p_quantidade is null or p_quantidade not between 1 and 20 then
    raise exception 'dados_invalidos';
  end if;
  return interno.gastar((select espaco_id from public.empresas where id = p_empresa), p_empresa, (select auth.uid()), p_funcionalidade,
                        p_quantidade, left(coalesce(nullif(btrim(p_titulo), ''), 'IA'), 200));
end;
$$;

/** O mesmo débito pela agenda (resumo da IA agendado), em nome de quem criou: só a chave secreta. */
create function public.ia_cobrar(p_empresa uuid, p_pessoa uuid, p_funcionalidade text, p_quantidade integer, p_titulo text)
returns integer
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if p_funcionalidade not in ('resumos', 'marketing-os') or p_quantidade is null or p_quantidade not between 1 and 20 then
    raise exception 'dados_invalidos';
  end if;
  return interno.gastar((select espaco_id from public.empresas where id = p_empresa), p_empresa, p_pessoa, p_funcionalidade,
                        p_quantidade, left(coalesce(nullif(btrim(p_titulo), ''), 'IA'), 200));
end;
$$;

-- ─── Anexos de imagem (PD-089) ───────────────────────────────────────────────────────────────────────────────

-- A imagem que a pessoa anexou numa conversa (print do Gerenciador de Anúncios, por exemplo), já reduzida no navegador.
-- É de quem enviou, como as conversas (Q88 A): a mensagem guarda só a referência `anexo:<id>`.
create table public.anexos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  pessoa_id uuid references public.pessoas (id) on delete set null,
  nome text check (nome is null or length(nome) <= 200),
  tipo text not null check (tipo in ('image/png', 'image/jpeg', 'image/webp', 'image/gif')),
  dados bytea not null check (octet_length(dados) between 1 and 4194304),
  criado_em timestamptz not null default now()
);
create index anexos_da_pessoa on public.anexos (pessoa_id, criado_em desc);
alter table public.anexos enable row level security;
revoke all on public.anexos from public, anon, authenticated;

create function public.guardar_anexo(p_empresa uuid, p_tipo text, p_nome text, p_base64 text)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_tipo not in ('image/png', 'image/jpeg', 'image/webp', 'image/gif') or coalesce(length(p_base64), 0) not between 4 and 5600000 then
    raise exception 'dados_invalidos';
  end if;
  insert into public.anexos (empresa_id, pessoa_id, nome, tipo, dados)
    values (p_empresa, (select auth.uid()), left(nullif(btrim(p_nome), ''), 200), p_tipo, decode(p_base64, 'base64'))
    returning id into v_id;
  return v_id;
end;
$$;

/** O anexo, para quem enviou (a tela mostra e a API manda ao modelo): tipo, nome e os bytes em base64. */
create function public.anexo(p_anexo uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', a.id, 'tipo', a.tipo, 'nome', a.nome, 'base64', encode(a.dados, 'base64'))
  from public.anexos a
  where a.id = p_anexo and a.pessoa_id = (select auth.uid()) and interno.e_membro(a.empresa_id);
$$;

/** Os anexos de uma resposta agendada ou de um relatório não existem: só a chave secreta lê anexo de outra pessoa. */
create function public.ia_anexo(p_anexo uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', a.id, 'tipo', a.tipo, 'nome', a.nome, 'base64', encode(a.dados, 'base64'))
  from public.anexos a where a.id = p_anexo;
$$;

-- ─── Quem chama o quê ─────────────────────────────────────────────────────────────────────────────────────────

revoke all on function
  public.ia_do_espaco(uuid), public.escolher_modelo_da_ia(uuid, text), public.remover_chave_da_ia(uuid),
  public.ia_guardar_chave(uuid, uuid, text, text), public.ia_config_da_empresa(uuid), public.ia_config_do_espaco(uuid),
  public.guardar_chave_da_ia(uuid, text, text),
  public.cobrar(uuid, text, integer, text), public.ia_cobrar(uuid, uuid, text, integer, text),
  public.guardar_anexo(uuid, text, text, text), public.anexo(uuid), public.ia_anexo(uuid)
from public, anon, authenticated;

grant execute on function
  public.ia_do_espaco(uuid), public.escolher_modelo_da_ia(uuid, text), public.remover_chave_da_ia(uuid),
  public.ia_config_da_empresa(uuid), public.ia_config_do_espaco(uuid), public.guardar_chave_da_ia(uuid, text, text),
  public.cobrar(uuid, text, integer, text), public.guardar_anexo(uuid, text, text, text), public.anexo(uuid)
to authenticated;

grant execute on function
  public.ia_guardar_chave(uuid, uuid, text, text), public.ia_config_da_empresa(uuid), public.ia_config_do_espaco(uuid),
  public.ia_cobrar(uuid, uuid, text, integer, text), public.ia_anexo(uuid)
to service_role;

-- ─── Notificações (PD-093) ───────────────────────────────────────────────────────────────────────────────────

-- O sino do header: um aviso por pessoa, gerado no banco por quem sabe do fato (achado, conexão, créditos, convite,
-- relatório). A leitura, as preferências e o que gera cada tipo ficam na migration das notificações; aqui só a tabela e
-- as funções de emitir, para qualquer área poder avisar.
create table public.notificacoes (
  id bigint generated always as identity primary key,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  empresa_id uuid references public.empresas (id) on delete cascade,
  -- achado · conexao · creditos · convite · relatorio · resumo · sistema
  tipo text not null check (tipo ~ '^[a-z_]{3,30}$'),
  titulo text not null check (length(titulo) between 1 and 160),
  texto text check (texto is null or length(texto) <= 400),
  -- Caminho do app ("/intelligence/<id>"), nunca outro domínio.
  link text check (link is null or (link ~ '^/' and link !~ '^//')),
  -- Evita o mesmo aviso duas vezes (ex.: 'achado:<id>'); nulo = sempre avisa.
  chave text check (chave is null or length(chave) <= 120),
  criada_em timestamptz not null default now(),
  lida_em timestamptz
);
create index notificacoes_da_pessoa on public.notificacoes (pessoa_id, criada_em desc);
create unique index notificacoes_sem_repetir on public.notificacoes (pessoa_id, chave) where chave is not null;
alter table public.notificacoes enable row level security;
revoke all on public.notificacoes from public, anon, authenticated;

/** Avisa uma pessoa. Com `p_chave`, o mesmo aviso não se repete. */
create function interno.notificar_pessoa(p_pessoa uuid, p_empresa uuid, p_tipo text, p_titulo text, p_texto text, p_link text, p_chave text default null)
returns void
language sql volatile security definer set search_path = ''
as $$
  insert into public.notificacoes (pessoa_id, empresa_id, tipo, titulo, texto, link, chave)
  values (p_pessoa, p_empresa, p_tipo, left(p_titulo, 160), left(p_texto, 400), p_link, p_chave)
  on conflict (pessoa_id, chave) where chave is not null do nothing;
$$;

/** Avisa quem é da empresa (todos, ou só os Administradores com `p_so_admin`). */
create function interno.notificar_empresa(p_empresa uuid, p_tipo text, p_titulo text, p_texto text, p_link text, p_chave text default null, p_so_admin boolean default false)
returns void
language sql volatile security definer set search_path = ''
as $$
  insert into public.notificacoes (pessoa_id, empresa_id, tipo, titulo, texto, link, chave)
  select m.pessoa_id, p_empresa, p_tipo, left(p_titulo, 160), left(p_texto, 400), p_link, p_chave
  from public.membros m
  where m.empresa_id = p_empresa and (not p_so_admin or m.perfil = 'administrador')
  on conflict (pessoa_id, chave) where chave is not null do nothing;
$$;

revoke all on function
  interno.notificar_pessoa(uuid, uuid, text, text, text, text, text),
  interno.notificar_empresa(uuid, text, text, text, text, text, boolean)
from public, anon, authenticated;
