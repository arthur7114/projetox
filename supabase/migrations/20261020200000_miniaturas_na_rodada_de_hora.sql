-- Miniaturas na rodada de hora (PD-160): até aqui, a cópia das miniaturas (PD-107) só rodava na revisão diária e na
-- primeira sincronização. A conta que fez a última revisão antes de a cópia existir ficava um dia inteiro sem nenhuma
-- miniatura (em 20/10, 221 anúncios e nenhuma). Agora a rodada de hora pergunta ao banco se a conexão tem anúncio sem
-- miniatura e, se tem, busca os criativos na Meta e copia um lote. Para não buscar toda hora o anúncio que não tem
-- imagem na Meta (ou que a Meta não lista mais, como o arquivado), cada tentativa sem cópia fica anotada e só volta
-- depois de 20 h. O formato (imagem, vídeo ou carrossel) fica gravado mesmo sem a imagem: o quadro neutro diz qual é.
-- Só aditiva: uma coluna nova com default nulo e funções novas. Nada que já existe muda.
--
--   coluna    midia_entidades.miniatura_tentada_em (nível anuncio): a última tentativa sem cópia
--   job       fonte_anuncios_sem_miniatura (quais anúncios da conta atual estão sem miniatura e sem tentativa recente)
--             · fonte_marcar_miniaturas_tentadas (anota a tentativa e o formato, sem endereço)
--   leitura   miniaturas_dos_anuncios (a de miniaturas_da_empresa, com o formato também do anúncio sem miniatura)
--             · dashboard_publico_miniaturas (as miniaturas para quem tem o link do dashboard, sem login)

alter table public.midia_entidades add column miniatura_tentada_em timestamptz;

/**
 * Os anúncios da conta atual da conexão sem miniatura e sem tentativa nas últimas 20 h (até `p_limite`). Vazio: a
 * rodada de hora nem busca os criativos na Meta.
 */
create function public.fonte_anuncios_sem_miniatura(p_conexao uuid, p_limite integer default 500)
returns text[]
language sql stable security definer set search_path = ''
as $$
  select coalesce(array_agg(x.id_externo), '{}')
  from (
    select e.id_externo
    from public.conexoes c
    join public.midia_entidades e on e.conexao_id = c.id and e.conta_id = c.conta_id and e.nivel = 'anuncio'
    where c.id = p_conexao and e.miniatura_url is null
      and (e.miniatura_tentada_em is null or e.miniatura_tentada_em < now() - interval '20 hours')
    order by e.id_externo
    limit greatest(0, least(coalesce(p_limite, 500), 2000))
  ) x;
$$;

/**
 * Anota a tentativa sem cópia ([{ id, formato }]): o anúncio sem imagem na Meta, o que a Meta não listou e o que falhou
 * ao baixar. O formato, quando veio, fica gravado (o quadro neutro diz qual é). Anúncio com miniatura não muda.
 */
create function public.fonte_marcar_miniaturas_tentadas(p_conexao uuid, p_linhas jsonb)
returns integer
language sql volatile security definer set search_path = ''
as $$
  with feitas as (
    update public.midia_entidades e set
      miniatura_tentada_em = now(),
      miniatura_formato = case when l ->> 'formato' in ('imagem', 'video', 'carrossel') then l ->> 'formato' else e.miniatura_formato end
    from jsonb_array_elements(coalesce(p_linhas, '[]'::jsonb)) l
    where e.conexao_id = p_conexao and e.nivel = 'anuncio' and e.id_externo = l ->> 'id' and e.miniatura_url is null
    returning 1
  )
  select count(*)::integer from feitas;
$$;

/** O que as duas leituras devolvem: { id: { url, formato } }, com o anúncio que tem miniatura ou formato. */
create function interno.miniaturas_dos_anuncios(p_empresa uuid, p_anuncios text[])
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select jsonb_object_agg(e.id_externo, jsonb_build_object('url', e.miniatura_url, 'formato', e.miniatura_formato))
    from public.conexoes c
    join public.midia_entidades e on e.conexao_id = c.id and e.conta_id = c.conta_id and e.nivel = 'anuncio'
    where c.empresa_id = p_empresa and c.fonte = 'meta_ads'
      and e.id_externo = any (p_anuncios[1:200]) and (e.miniatura_url is not null or e.miniatura_formato is not null)
  ), '{}'::jsonb);
$$;

/** As miniaturas dos anúncios pedidos (até 200), para quem é da empresa: { id: { url (ou null), formato } }. */
create function public.miniaturas_dos_anuncios(p_empresa uuid, p_anuncios text[])
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return interno.miniaturas_dos_anuncios(p_empresa, p_anuncios);
end;
$$;

/**
 * As miniaturas para quem tem o link do dashboard (PD-096), sem login: só da empresa do link e só se o dashboard lê
 * anúncios (uma peça por anúncio). O endereço é do bucket público, o mesmo que a tela logada mostra.
 */
create function public.dashboard_publico_miniaturas(p_token_hash bytea, p_anuncios text[])
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v public.links_de_dashboard;
  v_leituras jsonb;
begin
  v := interno.link_valido(p_token_hash);
  v_leituras := coalesce((select d.leituras from public.dashboards d where d.id = v.dashboard_id), v.leituras);
  if not exists (select 1 from jsonb_array_elements(coalesce(v_leituras, '[]'::jsonb)) l where l ->> 'nivel' = 'anuncio') then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return interno.miniaturas_dos_anuncios(v.empresa_id, p_anuncios);
end;
$$;

revoke all on function
  public.fonte_anuncios_sem_miniatura(uuid, integer), public.fonte_marcar_miniaturas_tentadas(uuid, jsonb),
  interno.miniaturas_dos_anuncios(uuid, text[]), public.miniaturas_dos_anuncios(uuid, text[]),
  public.dashboard_publico_miniaturas(bytea, text[])
from public, anon, authenticated;
grant execute on function public.fonte_anuncios_sem_miniatura(uuid, integer), public.fonte_marcar_miniaturas_tentadas(uuid, jsonb) to service_role;
grant execute on function public.miniaturas_dos_anuncios(uuid, text[]) to authenticated;
grant execute on function public.dashboard_publico_miniaturas(bytea, text[]) to anon, authenticated;
