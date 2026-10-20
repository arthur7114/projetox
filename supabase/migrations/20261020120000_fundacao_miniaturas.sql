-- Miniaturas dos criativos (PD-107 · plano de 20/10 › Fundação): a sincronização da Meta Ads busca a imagem de cada
-- anúncio (ou o quadro do vídeo, ou a primeira do carrossel), copia para o Storage do Supabase (o endereço da Meta
-- expira) e grava aqui o endereço público da cópia. Só aditiva: colunas novas com default nulo, funções novas e o
-- bucket. Nada que já existe muda.
--
--   colunas     midia_entidades.criativo_meta_id · miniatura_url · miniatura_formato · miniatura_em (nível anuncio)
--   job         fonte_miniaturas_a_copiar (quais anúncios precisam de cópia) e fonte_gravar_miniaturas (grava a cópia)
--   leitura     miniaturas_da_empresa (para os widgets, as ferramentas da IA e os cartões de Desempenho)
--   bucket      criativos (público: a miniatura abre no link público do dashboard sem login; o caminho tem o id da
--               conexão e do anúncio, e só a chave secreta escreve)

alter table public.midia_entidades
  add column criativo_meta_id text,
  add column miniatura_url text check (miniatura_url is null or (miniatura_url like 'https://%' and length(miniatura_url) <= 1000)),
  add column miniatura_formato text check (miniatura_formato is null or miniatura_formato in ('imagem', 'video', 'carrossel')),
  add column miniatura_em timestamptz;

/**
 * Dos anúncios que a sincronização trouxe ([{ id, criativo }]), os que precisam de cópia: sem miniatura, com o criativo
 * trocado ou com a cópia de mais de 25 dias (a imagem pode ter sido trocada no mesmo criativo). Até `p_limite`.
 */
create function public.fonte_miniaturas_a_copiar(p_conexao uuid, p_linhas jsonb, p_limite integer default 60)
returns text[]
language sql stable security definer set search_path = ''
as $$
  select coalesce(array_agg(x.id), '{}')
  from (
    select l ->> 'id' as id
    from jsonb_array_elements(p_linhas) l
    left join public.midia_entidades e
      on e.conexao_id = p_conexao and e.nivel = 'anuncio' and e.id_externo = l ->> 'id'
    where l ->> 'id' is not null
      and (e.miniatura_url is null or e.criativo_meta_id is distinct from l ->> 'criativo' or e.miniatura_em < now() - interval '25 days')
    limit greatest(0, least(coalesce(p_limite, 60), 500))
  ) x;
$$;

/** Grava a cópia de cada miniatura ([{ id, criativo, url, formato }]); anúncio que ainda não existe na tabela é ignorado. */
create function public.fonte_gravar_miniaturas(p_conexao uuid, p_linhas jsonb)
returns integer
language sql volatile security definer set search_path = ''
as $$
  with feitas as (
    update public.midia_entidades e set
      criativo_meta_id = l ->> 'criativo',
      miniatura_url = l ->> 'url',
      miniatura_formato = case when l ->> 'formato' in ('imagem', 'video', 'carrossel') then l ->> 'formato' end,
      miniatura_em = now()
    from jsonb_array_elements(p_linhas) l
    where e.conexao_id = p_conexao and e.nivel = 'anuncio' and e.id_externo = l ->> 'id'
      and l ->> 'url' like 'https://%' and length(l ->> 'url') <= 1000
    returning 1
  )
  select count(*)::integer from feitas;
$$;

/** As miniaturas dos anúncios pedidos (até 200), da conta atual da Meta Ads da empresa: { id: { url, formato } }. */
create function public.miniaturas_da_empresa(p_empresa uuid, p_anuncios text[])
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_object_agg(e.id_externo, jsonb_build_object('url', e.miniatura_url, 'formato', e.miniatura_formato))
    from public.conexoes c
    join public.midia_entidades e on e.conexao_id = c.id and e.conta_id = c.conta_id and e.nivel = 'anuncio'
    where c.empresa_id = p_empresa and c.fonte = 'meta_ads'
      and e.id_externo = any (p_anuncios[1:200]) and e.miniatura_url is not null
  ), '{}'::jsonb);
end;
$$;

revoke all on function
  public.fonte_miniaturas_a_copiar(uuid, jsonb, integer), public.fonte_gravar_miniaturas(uuid, jsonb), public.miniaturas_da_empresa(uuid, text[])
from public, anon, authenticated;
grant execute on function public.miniaturas_da_empresa(uuid, text[]) to authenticated;
grant execute on function public.fonte_miniaturas_a_copiar(uuid, jsonb, integer), public.fonte_gravar_miniaturas(uuid, jsonb) to service_role;

-- O bucket público das miniaturas (no Supabase; o banco de teste local não tem o Storage, e o bloco passa).
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('criativos', 'criativos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
    on conflict (id) do nothing;
  end if;
end $$;
