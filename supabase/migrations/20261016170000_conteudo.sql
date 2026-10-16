-- PD-094: o conteúdo do produto no banco. Formações (catálogo, aulas, progresso, anotações e certificado), o "baixado"
-- dos documentos de Processos e os pedidos de Serviços.
--
--   formacoes ── aulas (módulo por nome, vídeo por URL: YouTube, Vimeo, Panda ou arquivo)
--     │            └ progresso_aulas · anotacoes   (de cada pessoa)
--     └ certificados (de cada pessoa, retrato do nome, do título e da carga no dia da emissão; validação pública)
--   downloads_de_material   o documento de Processos que a pessoa baixou (o catálogo fica em src/content)
--   pedidos_de_servico      o "Solicitar" de Serviços, por empresa; o aviso ao time sai por e-mail pela API
--
-- Quem lê: formação e aula publicadas, qualquer pessoa logada; progresso, anotação, certificado e download, só a
-- própria pessoa; pedido de serviço, quem é da empresa. Escrita só pelas funções abaixo. O catálogo é escrito pela
-- equipe da The Growth (EQUIPE_DA_PLATAFORMA, conferida pela API) com a chave secreta, nas funções `conteudo_*`.
-- O catálogo começa vazio: nenhuma formação é inventada aqui.

-- ─── Catálogo ─────────────────────────────────────────────────────────────────────────────────────────────────

create table public.formacoes (
  id uuid primary key default gen_random_uuid(),
  -- "editar" e "nova" são endereços do app (/learn/editar): uma formação com esse slug ficaria escondida.
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80 and slug not in ('editar', 'nova')),
  titulo text not null check (length(btrim(titulo)) between 1 and 120),
  descricao text not null default '' check (length(descricao) <= 2000),
  -- As 5 categorias do PRD (§ 4 Formações), na grafia da tela.
  categoria text not null check (categoria in ('Tráfego Pago', 'Tráfego Orgânico', 'Growth', 'E-commerce', 'Gestão de CRM')),
  nivel text not null default 'Básico' check (nivel in ('Básico', 'Intermediário', 'Avançado')),
  professor text not null check (length(btrim(professor)) between 1 and 80),
  -- "O que você vai conseguir fazer" (até 12 itens de até 200 caracteres, conferidos em conteudo_salvar_formacao).
  resultados text[] not null default '{}',
  destaque boolean not null default false,
  ordem integer not null default 0,
  publicada boolean not null default false,
  publicada_em timestamptz,
  criada_em timestamptz not null default now(),
  atualizada_em timestamptz not null default now(),
  atualizada_por uuid references public.pessoas (id) on delete set null
);

create table public.aulas (
  id uuid primary key default gen_random_uuid(),
  formacao_id uuid not null references public.formacoes (id) on delete cascade,
  -- O módulo é o nome que agrupa as aulas; a ordem dos módulos é a da primeira aula de cada um.
  modulo text not null check (length(btrim(modulo)) between 1 and 120),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80),
  titulo text not null check (length(btrim(titulo)) between 1 and 160),
  resumo text not null default '' check (length(resumo) <= 1000),
  -- Duração informada por quem edita (a carga do certificado é a soma).
  segundos integer not null default 0 check (segundos between 0 and 86400),
  -- Endereço do vídeo; a API reconhece o provedor. Nulo = aula ainda sem vídeo (só em rascunho: a formação não publica
  -- assim, e publicada não aceita aula sem vídeo).
  video_url text check (video_url is null or (video_url ~ '^https://\S+$' and length(video_url) <= 500)),
  ordem integer not null default 0,
  criada_em timestamptz not null default now(),
  atualizada_em timestamptz not null default now(),
  unique (formacao_id, slug)
);
create index aulas_da_formacao on public.aulas (formacao_id, ordem);

-- ─── Da pessoa ────────────────────────────────────────────────────────────────────────────────────────────────

create table public.progresso_aulas (
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  aula_id uuid not null references public.aulas (id) on delete cascade,
  -- Onde parou (retomar a aula).
  posicao_seg integer not null default 0 check (posicao_seg between 0 and 86400),
  concluida_em timestamptz,
  atualizado_em timestamptz not null default now(),
  primary key (pessoa_id, aula_id)
);
create index progresso_da_aula on public.progresso_aulas (aula_id);

create table public.anotacoes (
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  aula_id uuid not null references public.aulas (id) on delete cascade,
  texto text not null check (length(texto) between 1 and 10000),
  atualizada_em timestamptz not null default now(),
  primary key (pessoa_id, aula_id)
);
create index anotacoes_da_aula on public.anotacoes (aula_id);

-- O certificado é retrato do dia da emissão: apagar a formação ou mudar o título não muda o que foi emitido.
create table public.certificados (
  -- Aleatório ('TG-' + 8 caracteres sem 0, O, 1 e I), para ninguém adivinhar o de outra pessoa.
  codigo text primary key check (codigo ~ '^TG-[2-9A-HJ-NP-Z]{8}$'),
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  formacao_id uuid references public.formacoes (id) on delete set null,
  nome_na_emissao text not null,
  titulo_na_emissao text not null,
  professor_na_emissao text not null,
  carga_seg integer not null check (carga_seg >= 0),
  emitido_em timestamptz not null default now(),
  unique (pessoa_id, formacao_id)
);

create table public.downloads_de_material (
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  -- Id do documento no catálogo de Processos (src/content).
  material text not null check (material ~ '^[a-z0-9][a-z0-9-]{0,79}$'),
  baixado_em timestamptz not null default now(),
  vezes integer not null default 1 check (vezes >= 1),
  primary key (pessoa_id, material)
);

-- ─── Pedidos de serviço ───────────────────────────────────────────────────────────────────────────────────────

create table public.pedidos_de_servico (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  -- Id do serviço no catálogo de Serviços (src/content).
  servico text not null check (servico ~ '^[a-z0-9][a-z0-9-]{0,79}$'),
  necessidade text not null check (length(btrim(necessidade)) between 1 and 2000),
  contato text check (contato is null or length(contato) <= 200),
  pedido_por uuid references public.pessoas (id) on delete set null,
  pedido_em timestamptz not null default now(),
  status text not null default 'em_analise' check (status in ('em_analise', 'proposta_enviada', 'fechado', 'cancelado')),
  atualizado_em timestamptz not null default now()
);
-- Um pedido em análise por serviço em cada empresa: pedir de novo, com o primeiro aberto, não chega duas vezes ao time.
create unique index pedidos_de_servico_um_aberto on public.pedidos_de_servico (empresa_id, servico) where status = 'em_analise';
create index pedidos_de_servico_por_empresa on public.pedidos_de_servico (empresa_id, pedido_em desc);

-- ─── RLS ──────────────────────────────────────────────────────────────────────────────────────────────────────

alter table public.formacoes enable row level security;
alter table public.aulas enable row level security;
alter table public.progresso_aulas enable row level security;
alter table public.anotacoes enable row level security;
alter table public.certificados enable row level security;
alter table public.downloads_de_material enable row level security;
alter table public.pedidos_de_servico enable row level security;

revoke all on public.formacoes, public.aulas, public.progresso_aulas, public.anotacoes, public.certificados,
  public.downloads_de_material, public.pedidos_de_servico from public, anon, authenticated;

grant select on public.formacoes, public.aulas, public.progresso_aulas, public.anotacoes, public.certificados,
  public.downloads_de_material, public.pedidos_de_servico to authenticated;

create policy formacoes_publicadas on public.formacoes for select to authenticated using (publicada);
create policy aulas_publicadas on public.aulas for select to authenticated
  using (exists (select 1 from public.formacoes f where f.id = formacao_id and f.publicada));
create policy progresso_da_pessoa on public.progresso_aulas for select to authenticated using (pessoa_id = (select auth.uid()));
create policy anotacoes_da_pessoa on public.anotacoes for select to authenticated using (pessoa_id = (select auth.uid()));
create policy certificados_da_pessoa on public.certificados for select to authenticated using (pessoa_id = (select auth.uid()));
create policy downloads_da_pessoa on public.downloads_de_material for select to authenticated using (pessoa_id = (select auth.uid()));
create policy pedidos_da_empresa on public.pedidos_de_servico for select to authenticated using (interno.e_membro(empresa_id));

-- ─── Auxiliares ───────────────────────────────────────────────────────────────────────────────────────────────

/** A aula, se a formação dela está publicada (o que a pessoa pode assistir). */
create function interno.aula_publicada(p_aula uuid) returns public.aulas
language sql stable security definer set search_path = ''
as $$
  select a.* from public.aulas a join public.formacoes f on f.id = a.formacao_id
  where a.id = p_aula and f.publicada;
$$;

/**
 * Código novo de certificado: 'TG-' + 8 caracteres de um alfabeto de 32, de 8 bytes aleatórios do gen_random_uuid (os
 * bytes 6 e 8 ficam de fora: carregam a versão e a variante do UUID).
 */
create function interno.codigo_de_certificado() returns text
language sql volatile set search_path = ''
as $$
  select 'TG-' || string_agg(substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', (get_byte(b.v, x.i) % 32) + 1, 1), '' order by x.n)
  from (select uuid_send(gen_random_uuid()) as v) b, unnest(array[0, 1, 2, 3, 4, 5, 9, 10]) with ordinality as x(i, n);
$$;

/** As aulas e o progresso de uma formação, na ordem: a base da formação para a tela e da emissão do certificado. */
create function interno.aulas_com_progresso(p_formacao uuid, p_pessoa uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', a.id, 'slug', a.slug, 'modulo', a.modulo, 'titulo', a.titulo, 'resumo', a.resumo, 'segundos', a.segundos,
           'videoUrl', a.video_url, 'ordem', a.ordem,
           'posicaoSeg', coalesce(p.posicao_seg, 0), 'concluidaEm', p.concluida_em, 'anotacao', n.texto)
         order by a.ordem, a.criada_em), '[]'::jsonb)
  from public.aulas a
  left join public.progresso_aulas p on p.aula_id = a.id and p.pessoa_id = p_pessoa
  left join public.anotacoes n on n.aula_id = a.id and n.pessoa_id = p_pessoa
  where a.formacao_id = p_formacao;
$$;

/** O que o catálogo mostra de uma formação (sem as aulas), com o progresso da pessoa. */
create function interno.resumo_da_formacao(p_formacao uuid, p_pessoa uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', f.id, 'slug', f.slug, 'titulo', f.titulo, 'descricao', f.descricao, 'categoria', f.categoria, 'nivel', f.nivel,
    'professor', f.professor, 'resultados', to_jsonb(f.resultados), 'destaque', f.destaque, 'ordem', f.ordem,
    'publicada', f.publicada, 'atualizadaEm', f.atualizada_em,
    'totalDeAulas', (select count(*) from public.aulas a where a.formacao_id = f.id),
    'segundos', (select coalesce(sum(a.segundos), 0) from public.aulas a where a.formacao_id = f.id),
    'concluidas', (select count(*) from public.aulas a join public.progresso_aulas p on p.aula_id = a.id
                   where a.formacao_id = f.id and p.pessoa_id = p_pessoa and p.concluida_em is not null),
    -- A última aula em que a pessoa mexeu ("Continuar").
    'ultimaAula', (select a.slug from public.aulas a join public.progresso_aulas p on p.aula_id = a.id
                   where a.formacao_id = f.id and p.pessoa_id = p_pessoa order by p.atualizado_em desc limit 1),
    'atividadeEm', (select max(p.atualizado_em) from public.aulas a join public.progresso_aulas p on p.aula_id = a.id
                    where a.formacao_id = f.id and p.pessoa_id = p_pessoa),
    'certificado', (select jsonb_build_object('codigo', c.codigo, 'emitidoEm', c.emitido_em)
                    from public.certificados c where c.formacao_id = f.id and c.pessoa_id = p_pessoa)
  )
  from public.formacoes f where f.id = p_formacao;
$$;

/**
 * Emite o certificado da pessoa quando a formação está publicada e todas as aulas foram concluídas. Devolve o código (o
 * que já existia ou o novo) ou nulo enquanto falta aula. O nome é o do perfil, nunca o e-mail (a validação é pública):
 * sem nome, levanta `nome_obrigatorio` e a tela pede o nome (public.emitir_certificado).
 */
create function interno.emitir_certificado(p_pessoa uuid, p_formacao uuid)
returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_f public.formacoes;
  v_total integer;
  v_feitas integer;
  v_codigo text;
  v_nome text;
begin
  -- Uma emissão por pessoa e formação de cada vez: duas abas concluindo as duas últimas aulas ao mesmo tempo contariam
  -- N-1 cada uma e ninguém emitiria. Com a trava, a segunda conta depois de a primeira gravar.
  perform pg_advisory_xact_lock(hashtextextended('certificado:' || p_pessoa || ':' || p_formacao, 0));
  select codigo into v_codigo from public.certificados where pessoa_id = p_pessoa and formacao_id = p_formacao;
  if v_codigo is not null then
    return v_codigo;
  end if;
  select * into v_f from public.formacoes where id = p_formacao and publicada;
  if v_f.id is null then
    return null;
  end if;
  select count(*) into v_total from public.aulas where formacao_id = v_f.id;
  select count(*) into v_feitas from public.aulas a join public.progresso_aulas p on p.aula_id = a.id
    where a.formacao_id = v_f.id and p.pessoa_id = p_pessoa and p.concluida_em is not null;
  if v_total = 0 or v_feitas < v_total then
    return null;
  end if;
  select nullif(btrim(nome), '') into v_nome from public.pessoas where id = p_pessoa;
  if v_nome is null then
    raise exception 'nome_obrigatorio';
  end if;
  loop
    begin
      v_codigo := interno.codigo_de_certificado();
      insert into public.certificados (codigo, pessoa_id, formacao_id, nome_na_emissao, titulo_na_emissao, professor_na_emissao, carga_seg)
        values (v_codigo, p_pessoa, v_f.id, v_nome, v_f.titulo, v_f.professor,
                (select coalesce(sum(segundos), 0) from public.aulas where formacao_id = v_f.id));
      return v_codigo;
    exception when unique_violation then
      -- Código repetido (raríssimo): sorteia outro.
      null;
    end;
  end loop;
end;
$$;

-- ─── Formações: o que a pessoa faz (RPC com a sessão) ─────────────────────────────────────────────────────────

/** O catálogo publicado, com o progresso de quem pede (ordem do catálogo, depois o título). */
create function public.formacoes()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(interno.resumo_da_formacao(f.id, (select auth.uid())) order by f.ordem, f.titulo), '[]'::jsonb)
  from public.formacoes f
  where f.publicada and (select auth.uid()) is not null;
$$;

/** Uma formação publicada, com as aulas, o progresso, as anotações e o certificado de quem pede; nula se não há. */
create function public.formacao(p_slug text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select interno.resumo_da_formacao(f.id, (select auth.uid())) || jsonb_build_object('aulas', interno.aulas_com_progresso(f.id, (select auth.uid())))
  from public.formacoes f
  where f.slug = p_slug and f.publicada and (select auth.uid()) is not null;
$$;

/** Onde a pessoa parou na aula (o player manda de tempos em tempos e ao sair). Não conclui a aula. */
create function public.salvar_posicao(p_aula uuid, p_segundos integer)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_pessoa uuid := (select auth.uid());
begin
  if v_pessoa is null then
    raise exception 'sem_sessao' using errcode = '42501';
  end if;
  if (interno.aula_publicada(p_aula)).id is null then
    raise exception 'nao_encontrado';
  end if;
  if p_segundos is null or p_segundos < 0 then
    raise exception 'dados_invalidos';
  end if;
  insert into public.progresso_aulas (pessoa_id, aula_id, posicao_seg, atualizado_em)
    values (v_pessoa, p_aula, least(p_segundos, 86400), now())
  on conflict (pessoa_id, aula_id) do update set posicao_seg = excluded.posicao_seg, atualizado_em = now();
end;
$$;

/**
 * Conclui a aula (ao fim do vídeo ou no "Marcar como concluída"). Quando é a última que faltava, emite o certificado
 * com o nome da pessoa, o título, o professor e a carga do dia. Sem nome no perfil a aula fica concluída e `pedeNome`
 * volta verdadeiro: a tela pede o nome e emite (public.emitir_certificado). Devolve
 * { concluidas, totalDeAulas, certificado, pedeNome }.
 */
create function public.concluir_aula(p_aula uuid)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_pessoa uuid := (select auth.uid());
  v_aula public.aulas;
  v_codigo text;
  v_pede_nome boolean := false;
begin
  if v_pessoa is null then
    raise exception 'sem_sessao' using errcode = '42501';
  end if;
  v_aula := interno.aula_publicada(p_aula);
  if v_aula.id is null then
    raise exception 'nao_encontrado';
  end if;
  insert into public.progresso_aulas (pessoa_id, aula_id, concluida_em, atualizado_em)
    values (v_pessoa, p_aula, now(), now())
  on conflict (pessoa_id, aula_id) do update
    set concluida_em = coalesce(public.progresso_aulas.concluida_em, now()), atualizado_em = now();

  begin
    v_codigo := interno.emitir_certificado(v_pessoa, v_aula.formacao_id);
  exception when raise_exception then
    if sqlerrm <> 'nome_obrigatorio' then
      raise;
    end if;
    v_pede_nome := true;
  end;

  return jsonb_build_object(
    'concluidas', (select count(*) from public.aulas a join public.progresso_aulas p on p.aula_id = a.id
                   where a.formacao_id = v_aula.formacao_id and p.pessoa_id = v_pessoa and p.concluida_em is not null),
    'totalDeAulas', (select count(*) from public.aulas where formacao_id = v_aula.formacao_id),
    'certificado', (select jsonb_build_object('codigo', c.codigo, 'emitidoEm', c.emitido_em)
                    from public.certificados c where c.codigo = v_codigo),
    'pedeNome', v_pede_nome);
end;
$$;

/**
 * Emite o certificado devido: depois de concluir a última aula sem nome no perfil (`pedeNome`), ou quando a equipe tirou
 * a aula que faltava. `p_nome`, quando vem, vira o nome do perfil e o do certificado. Sem nome: `nome_obrigatorio`;
 * com aula por concluir: `aulas_pendentes`. Devolve { codigo, emitidoEm }.
 */
create function public.emitir_certificado(p_formacao uuid, p_nome text default null)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_pessoa uuid := (select auth.uid());
  v_codigo text;
begin
  if v_pessoa is null then
    raise exception 'sem_sessao' using errcode = '42501';
  end if;
  if not exists (select 1 from public.formacoes where id = p_formacao and publicada) then
    raise exception 'nao_encontrado';
  end if;
  if p_nome is not null then
    if length(btrim(p_nome)) not between 1 and 120 then
      raise exception 'dados_invalidos';
    end if;
    update public.pessoas set nome = btrim(p_nome) where id = v_pessoa;
  end if;
  v_codigo := interno.emitir_certificado(v_pessoa, p_formacao);
  if v_codigo is null then
    raise exception 'aulas_pendentes';
  end if;
  return (select jsonb_build_object('codigo', c.codigo, 'emitidoEm', c.emitido_em) from public.certificados c where c.codigo = v_codigo);
end;
$$;

/** A anotação da pessoa na aula; texto vazio apaga. */
create function public.salvar_anotacao(p_aula uuid, p_texto text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_pessoa uuid := (select auth.uid());
begin
  if v_pessoa is null then
    raise exception 'sem_sessao' using errcode = '42501';
  end if;
  if (interno.aula_publicada(p_aula)).id is null then
    raise exception 'nao_encontrado';
  end if;
  if length(coalesce(p_texto, '')) > 10000 then
    raise exception 'dados_invalidos';
  end if;
  if btrim(coalesce(p_texto, '')) = '' then
    delete from public.anotacoes where pessoa_id = v_pessoa and aula_id = p_aula;
    return;
  end if;
  insert into public.anotacoes (pessoa_id, aula_id, texto, atualizada_em) values (v_pessoa, p_aula, p_texto, now())
  on conflict (pessoa_id, aula_id) do update set texto = excluded.texto, atualizada_em = now();
end;
$$;

/** Os certificados de quem pede, do mais novo para o mais antigo. */
create function public.meus_certificados()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'codigo', c.codigo, 'formacao', f.slug, 'titulo', c.titulo_na_emissao, 'nome', c.nome_na_emissao,
           'professor', c.professor_na_emissao, 'cargaSeg', c.carga_seg, 'emitidoEm', c.emitido_em)
         order by c.emitido_em desc), '[]'::jsonb)
  from public.certificados c left join public.formacoes f on f.id = c.formacao_id
  where c.pessoa_id = (select auth.uid());
$$;

/**
 * Validação pública do certificado (o link /certificados/:codigo, aberto por quem recebeu): só o nome, a formação, a
 * carga, a data e o professor do dia da emissão. Nula quando o código não existe.
 */
create function public.validar_certificado(p_codigo text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('codigo', c.codigo, 'nome', c.nome_na_emissao, 'formacao', c.titulo_na_emissao,
                            'cargaSeg', c.carga_seg, 'emitidoEm', c.emitido_em, 'professor', c.professor_na_emissao)
  from public.certificados c
  where c.codigo = upper(btrim(coalesce(p_codigo, '')));
$$;

-- ─── Processos: o que a pessoa baixou ─────────────────────────────────────────────────────────────────────────

create function public.registrar_download(p_material text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_pessoa uuid := (select auth.uid());
begin
  if v_pessoa is null then
    raise exception 'sem_sessao' using errcode = '42501';
  end if;
  if coalesce(p_material, '') !~ '^[a-z0-9][a-z0-9-]{0,79}$' then
    raise exception 'dados_invalidos';
  end if;
  insert into public.downloads_de_material (pessoa_id, material) values (v_pessoa, p_material)
  on conflict (pessoa_id, material) do update set baixado_em = now(), vezes = public.downloads_de_material.vezes + 1;
end;
$$;

create function public.materiais_baixados()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('material', d.material, 'baixadoEm', d.baixado_em, 'vezes', d.vezes)
                            order by d.baixado_em desc), '[]'::jsonb)
  from public.downloads_de_material d where d.pessoa_id = (select auth.uid());
$$;

-- ─── Serviços: pedidos da empresa ─────────────────────────────────────────────────────────────────────────────

/**
 * "Solicitar" um serviço: quem é da empresa pede; um pedido em análise por serviço. Devolve o pedido com o nome da
 * empresa e de quem pediu (o e-mail ao time sai da API).
 */
create function public.pedir_servico(p_empresa uuid, p_servico text, p_necessidade text, p_contato text)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if coalesce(p_servico, '') !~ '^[a-z0-9][a-z0-9-]{0,79}$' or length(btrim(coalesce(p_necessidade, ''))) not between 1 and 2000
     or length(coalesce(p_contato, '')) > 200 then
    raise exception 'dados_invalidos';
  end if;
  if exists (select 1 from public.pedidos_de_servico where empresa_id = p_empresa and servico = p_servico and status = 'em_analise') then
    raise exception 'pedido_pendente';
  end if;
  begin
    insert into public.pedidos_de_servico (empresa_id, servico, necessidade, contato, pedido_por)
      values (p_empresa, p_servico, btrim(p_necessidade), nullif(btrim(coalesce(p_contato, '')), ''), (select auth.uid()))
      returning id into v_id;
  exception when unique_violation then
    raise exception 'pedido_pendente';
  end;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'servico.pedido',
                            jsonb_build_object('servico', p_servico, 'pedido', v_id));
  return (
    select jsonb_build_object('id', d.id, 'servico', d.servico, 'necessidade', d.necessidade, 'contato', d.contato,
                              'status', d.status, 'pedidoEm', d.pedido_em, 'empresa', e.nome,
                              'pessoa', coalesce(nullif(p.nome, ''), p.email), 'email', p.email)
    from public.pedidos_de_servico d
    join public.empresas e on e.id = d.empresa_id
    left join public.pessoas p on p.id = d.pedido_por
    where d.id = v_id
  );
end;
$$;

/** Os pedidos de serviço da empresa, do mais novo para o mais antigo. */
create function public.pedidos_de_servico_da_empresa(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', d.id, 'servico', d.servico, 'necessidade', d.necessidade, 'contato', d.contato,
                                        'status', d.status, 'pedidoEm', d.pedido_em, 'atualizadoEm', d.atualizado_em,
                                        'pessoa', coalesce(nullif(p.nome, ''), p.email))
                     order by d.pedido_em desc)
    from public.pedidos_de_servico d left join public.pessoas p on p.id = d.pedido_por
    where d.empresa_id = p_empresa
  ), '[]'::jsonb);
end;
$$;

/**
 * O time da The Growth anda com o pedido (no SQL Editor, como `interno.lancar_recarga`): proposta enviada, fechado ou
 * cancelado. Quem pediu recebe o aviso no sino.
 */
create function interno.andar_pedido_de_servico(p_pedido uuid, p_status text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  d public.pedidos_de_servico;
begin
  if p_status not in ('em_analise', 'proposta_enviada', 'fechado', 'cancelado') then
    raise exception 'dados_invalidos';
  end if;
  update public.pedidos_de_servico set status = p_status, atualizado_em = now() where id = p_pedido returning * into d;
  if d.id is null then
    raise exception 'nao_encontrado';
  end if;
  if d.pedido_por is not null and p_status <> 'em_analise' then
    perform interno.notificar_pessoa(d.pedido_por, d.empresa_id, 'sistema',
      case p_status when 'proposta_enviada' then 'Proposta de serviço enviada'
                    when 'fechado' then 'Serviço contratado'
                    else 'Pedido de serviço cancelado' end,
      case p_status when 'proposta_enviada' then 'A proposta foi para o contato que você deixou no pedido.'
                    when 'fechado' then 'O time da The Growth vai combinar o início com você.'
                    else 'O pedido foi encerrado sem contratação.' end,
      '/services', 'servico:' || d.id || ':' || p_status);
  end if;
end;
$$;

-- ─── Catálogo: a equipe da The Growth (só a chave secreta; a API confere EQUIPE_DA_PLATAFORMA antes) ───────────

/** Todas as formações, rascunhos também, para a tela de conteúdo e a prévia da equipe. */
create function public.conteudo_catalogo()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(interno.resumo_da_formacao(f.id, null) order by f.ordem, f.titulo), '[]'::jsonb)
  from public.formacoes f;
$$;

/** Uma formação com as aulas, publicada ou não, pelo id ou pelo slug. */
create function public.conteudo_formacao(p_id uuid default null, p_slug text default null)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select interno.resumo_da_formacao(f.id, null) || jsonb_build_object('aulas', interno.aulas_com_progresso(f.id, null))
  from public.formacoes f
  where (p_id is not null and f.id = p_id) or (p_id is null and f.slug = p_slug);
$$;

/** Cria (p_id nulo) ou atualiza a formação. Não muda a publicação (conteudo_publicar). */
create function public.conteudo_salvar_formacao(
  p_id uuid, p_slug text, p_titulo text, p_descricao text, p_categoria text, p_nivel text, p_professor text,
  p_resultados text[], p_destaque boolean, p_ordem integer, p_por uuid
)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if coalesce(cardinality(p_resultados), 0) > 12
     or exists (select 1 from unnest(coalesce(p_resultados, '{}')) r where length(btrim(r)) not between 1 and 200) then
    raise exception 'dados_invalidos';
  end if;
  if exists (select 1 from public.formacoes where slug = p_slug and id is distinct from p_id) then
    raise exception 'slug_em_uso';
  end if;
  begin
    if p_id is null then
      insert into public.formacoes (slug, titulo, descricao, categoria, nivel, professor, resultados, destaque, ordem, atualizada_por)
        values (p_slug, btrim(p_titulo), coalesce(p_descricao, ''), p_categoria, p_nivel, btrim(p_professor),
                coalesce(p_resultados, '{}'), coalesce(p_destaque, false), coalesce(p_ordem, 0), p_por)
        returning id into v_id;
    else
      update public.formacoes set slug = p_slug, titulo = btrim(p_titulo), descricao = coalesce(p_descricao, ''),
        categoria = p_categoria, nivel = p_nivel, professor = btrim(p_professor), resultados = coalesce(p_resultados, '{}'),
        destaque = coalesce(p_destaque, false), ordem = coalesce(p_ordem, 0), atualizada_em = now(), atualizada_por = p_por
      where id = p_id
      returning id into v_id;
      if v_id is null then
        raise exception 'nao_encontrado';
      end if;
    end if;
  exception
    when check_violation or not_null_violation then raise exception 'dados_invalidos';
    when unique_violation then raise exception 'slug_em_uso';
  end;
  return v_id;
end;
$$;

/** Cria (p_id nulo) ou atualiza a aula de uma formação. */
create function public.conteudo_salvar_aula(
  p_id uuid, p_formacao uuid, p_modulo text, p_slug text, p_titulo text, p_resumo text, p_segundos integer,
  p_video_url text, p_ordem integer, p_por uuid
)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_id uuid;
  v_formacao uuid := p_formacao;
begin
  if p_id is not null then
    select formacao_id into v_formacao from public.aulas where id = p_id;
  end if;
  if v_formacao is null or not exists (select 1 from public.formacoes where id = v_formacao) then
    raise exception 'nao_encontrado';
  end if;
  if exists (select 1 from public.aulas where formacao_id = v_formacao and slug = p_slug and id is distinct from p_id) then
    raise exception 'slug_em_uso';
  end if;
  -- Formação publicada não ganha aula sem vídeo nem perde o vídeo de uma (o aluno veria uma aula vazia): volta a
  -- rascunho antes.
  if btrim(coalesce(p_video_url, '')) = '' and (select publicada from public.formacoes where id = v_formacao) then
    raise exception 'aula_sem_video';
  end if;
  begin
    if p_id is null then
      insert into public.aulas (formacao_id, modulo, slug, titulo, resumo, segundos, video_url, ordem)
        values (v_formacao, btrim(p_modulo), p_slug, btrim(p_titulo), coalesce(p_resumo, ''), coalesce(p_segundos, 0),
                nullif(btrim(coalesce(p_video_url, '')), ''),
                coalesce(p_ordem, (select coalesce(max(ordem), 0) + 1 from public.aulas where formacao_id = v_formacao)))
        returning id into v_id;
    else
      update public.aulas set modulo = btrim(p_modulo), slug = p_slug, titulo = btrim(p_titulo), resumo = coalesce(p_resumo, ''),
        segundos = coalesce(p_segundos, 0), video_url = nullif(btrim(coalesce(p_video_url, '')), ''),
        ordem = coalesce(p_ordem, ordem), atualizada_em = now()
      where id = p_id
      returning id into v_id;
    end if;
  exception
    when check_violation or not_null_violation then raise exception 'dados_invalidos';
    when unique_violation then raise exception 'slug_em_uso';
  end;
  update public.formacoes set atualizada_em = now(), atualizada_por = p_por where id = v_formacao;
  return v_id;
end;
$$;

/** Ordem das aulas de uma formação (a lista inteira, na ordem nova). */
create function public.conteudo_ordenar_aulas(p_formacao uuid, p_aulas uuid[], p_por uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.formacoes where id = p_formacao) then
    raise exception 'nao_encontrado';
  end if;
  if coalesce(cardinality(p_aulas), 0) <> (select count(*) from public.aulas where formacao_id = p_formacao)
     or exists (select 1 from unnest(p_aulas) x(id) where not exists (select 1 from public.aulas a where a.id = x.id and a.formacao_id = p_formacao))
     or (select count(distinct x) from unnest(p_aulas) x) <> cardinality(p_aulas) then
    raise exception 'dados_invalidos';
  end if;
  update public.aulas a set ordem = x.n, atualizada_em = now()
  from unnest(p_aulas) with ordinality as x(id, n)
  where a.id = x.id;
  update public.formacoes set atualizada_em = now(), atualizada_por = p_por where id = p_formacao;
end;
$$;

/** Publica ou volta a rascunho. Só publica com aulas e com vídeo em todas. */
create function public.conteudo_publicar(p_formacao uuid, p_publicada boolean, p_por uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.formacoes where id = p_formacao) then
    raise exception 'nao_encontrado';
  end if;
  if p_publicada then
    if not exists (select 1 from public.aulas where formacao_id = p_formacao) then
      raise exception 'formacao_sem_aulas';
    end if;
    if exists (select 1 from public.aulas where formacao_id = p_formacao and video_url is null) then
      raise exception 'aula_sem_video';
    end if;
  end if;
  update public.formacoes
    set publicada = coalesce(p_publicada, false),
        publicada_em = case when p_publicada then coalesce(publicada_em, now()) else publicada_em end,
        atualizada_em = now(), atualizada_por = p_por
  where id = p_formacao;
end;
$$;

/** Apaga a formação e as aulas (o progresso vai junto). O certificado emitido fica: é retrato do dia. */
create function public.conteudo_excluir_formacao(p_formacao uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  delete from public.formacoes where id = p_formacao;
  if not found then
    raise exception 'nao_encontrado';
  end if;
end;
$$;

/**
 * Apaga a aula. Uma formação publicada não fica sem aulas. Quem tinha concluído todas as outras ganha o certificado na
 * hora, com o aviso no sino; quem não tem nome no perfil emite pela tela da formação ("Emitir certificado").
 */
create function public.conteudo_excluir_aula(p_aula uuid, p_por uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_formacao uuid;
  v_f public.formacoes;
  v_pessoa uuid;
  v_codigo text;
begin
  select formacao_id into v_formacao from public.aulas where id = p_aula;
  if v_formacao is null then
    raise exception 'nao_encontrado';
  end if;
  if (select publicada from public.formacoes where id = v_formacao)
     and (select count(*) from public.aulas where formacao_id = v_formacao) = 1 then
    raise exception 'formacao_sem_aulas';
  end if;
  delete from public.aulas where id = p_aula;
  update public.formacoes set atualizada_em = now(), atualizada_por = p_por where id = v_formacao returning * into v_f;

  if v_f.publicada then
    for v_pessoa in
      select distinct p.pessoa_id from public.progresso_aulas p join public.aulas a on a.id = p.aula_id
      where a.formacao_id = v_formacao and p.concluida_em is not null
        and not exists (select 1 from public.certificados c where c.pessoa_id = p.pessoa_id and c.formacao_id = v_formacao)
    loop
      begin
        v_codigo := interno.emitir_certificado(v_pessoa, v_formacao);
      exception when raise_exception then
        if sqlerrm <> 'nome_obrigatorio' then
          raise;
        end if;
        v_codigo := null;
      end;
      if v_codigo is not null then
        perform interno.notificar_pessoa(v_pessoa, null, 'sistema', 'Certificado emitido',
          'Você concluiu todas as aulas de ' || v_f.titulo || '.', '/learn/' || v_f.slug, 'certificado:' || v_codigo);
      end if;
    end loop;
  end if;
end;
$$;

-- ─── Quem chama o quê ─────────────────────────────────────────────────────────────────────────────────────────

revoke all on function
  interno.aula_publicada(uuid), interno.codigo_de_certificado(), interno.aulas_com_progresso(uuid, uuid),
  interno.resumo_da_formacao(uuid, uuid), interno.emitir_certificado(uuid, uuid), interno.andar_pedido_de_servico(uuid, text)
from public, anon, authenticated;

revoke all on function
  public.formacoes(), public.formacao(text), public.salvar_posicao(uuid, integer), public.concluir_aula(uuid),
  public.emitir_certificado(uuid, text), public.salvar_anotacao(uuid, text), public.meus_certificados(), public.validar_certificado(text),
  public.registrar_download(text), public.materiais_baixados(),
  public.pedir_servico(uuid, text, text, text), public.pedidos_de_servico_da_empresa(uuid),
  public.conteudo_catalogo(), public.conteudo_formacao(uuid, text),
  public.conteudo_salvar_formacao(uuid, text, text, text, text, text, text, text[], boolean, integer, uuid),
  public.conteudo_salvar_aula(uuid, uuid, text, text, text, text, integer, text, integer, uuid),
  public.conteudo_ordenar_aulas(uuid, uuid[], uuid), public.conteudo_publicar(uuid, boolean, uuid),
  public.conteudo_excluir_formacao(uuid), public.conteudo_excluir_aula(uuid, uuid)
from public, anon, authenticated;

grant execute on function
  public.formacoes(), public.formacao(text), public.salvar_posicao(uuid, integer), public.concluir_aula(uuid),
  public.emitir_certificado(uuid, text), public.salvar_anotacao(uuid, text), public.meus_certificados(), public.validar_certificado(text),
  public.registrar_download(text), public.materiais_baixados(),
  public.pedir_servico(uuid, text, text, text), public.pedidos_de_servico_da_empresa(uuid)
to authenticated;

-- O link do certificado abre sem login.
grant execute on function public.validar_certificado(text) to anon;

grant execute on function
  public.conteudo_catalogo(), public.conteudo_formacao(uuid, text),
  public.conteudo_salvar_formacao(uuid, text, text, text, text, text, text, text[], boolean, integer, uuid),
  public.conteudo_salvar_aula(uuid, uuid, text, text, text, text, integer, text, integer, uuid),
  public.conteudo_ordenar_aulas(uuid, uuid[], uuid), public.conteudo_publicar(uuid, boolean, uuid),
  public.conteudo_excluir_formacao(uuid), public.conteudo_excluir_aula(uuid, uuid)
to service_role;
