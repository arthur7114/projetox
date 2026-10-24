-- Anúncio sem data de início não é anúncio novo (F5 · L-028). A biblioteca do LinkedIn não diz quando o anúncio entrou
-- no ar (`server/mercado/anuncios.ts` › doLinkedin), e a conta usava o dia em que a The Growth viu o anúncio pela
-- primeira vez: na primeira coleta, todos viravam "novos em 7 dias", com 0 dia no ar, e tomavam o topo dos "mais novos".
--
--   indicadores_de_anuncios     novos em 7 dias e a mediana no ar só com os anúncios que têm data de início
--   anuncios_dos_concorrentes   os mais novos pela data de início; os sem data depois, pelo dia em que foram vistos

create or replace function interno.indicadores_de_anuncios(p_anunciantes uuid[]) returns jsonb
language sql stable security definer set search_path = ''
as $$
  with a as (
    select x.formato, x.ativo, x.inicio as desde
    from public.anuncios_do_mercado x where x.anunciante_id = any (p_anunciantes)
  )
  select jsonb_build_object(
    'ativos', (select count(*) from a where ativo),
    'novos7d', (select count(*) from a where desde >= (now() at time zone 'America/Sao_Paulo')::date - 7),
    'medianaNoAr', (select percentile_cont(0.5) within group (order by (now() at time zone 'America/Sao_Paulo')::date - desde) from a where ativo and desde is not null),
    'formatoMaisUsado', (select formato from a where ativo group by formato order by count(*) desc, formato limit 1),
    'total', (select count(*) from a)
  )
$$;

/**
 * A biblioteca de anúncios dos concorrentes da empresa, com filtros; `p_concorrente` nulo = todos. Os mais novos
 * primeiro (pela data de início; os sem data, como os do LinkedIn, depois), até `p_limite`. O caminho do criativo é o
 * do Storage (a API monta o endereço público).
 */
create or replace function public.anuncios_dos_concorrentes(
  p_empresa uuid, p_concorrente uuid default null, p_plataforma text default null, p_formato text default null,
  p_so_ativos boolean default true, p_limite integer default 60, p_antes timestamptz default null
) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform interno.mercado_membro(p_empresa);
  return coalesce((
    select jsonb_agg(x.j order by x.inicio desc nulls last, x.ordem desc)
    from (
      select jsonb_build_object(
          'id', an.id, 'concorrente', jsonb_build_object('id', c.id, 'nome', c.nome, 'dominio', c.dominio),
          'pagina', jsonb_build_object('plataforma', a.plataforma, 'nome', a.nome, 'idExterno', a.id_externo),
          'idExterno', an.id_externo, 'formato', an.formato, 'ativo', an.ativo, 'plataformas', an.plataformas,
          'titulo', an.titulo, 'texto', an.texto, 'chamada', an.chamada, 'link', an.link,
          'midiaCaminho', an.midia_caminho, 'midiaUrl', case when an.midia_caminho is null then an.midia_url end,
          'inicio', an.inicio, 'fim', an.fim, 'primeiraVez', an.primeira_vez, 'ultimaVez', an.ultima_vez, 'saiuEm', an.saiu_em
        ) as j, an.inicio, an.primeira_vez as ordem
      from public.anuncios_do_mercado an
      join public.anunciantes a on a.id = an.anunciante_id
      join lateral (
        select cc.* from public.concorrente_paginas cp join public.concorrentes cc on cc.id = cp.concorrente_id
        where cp.anunciante_id = a.id and cp.empresa_id = p_empresa and (p_concorrente is null or cc.id = p_concorrente)
        order by cc.criado_em limit 1
      ) c on true
      where (p_plataforma is null or a.plataforma = p_plataforma)
        and (p_formato is null or an.formato = p_formato)
        and (not coalesce(p_so_ativos, true) or an.ativo)
        and (p_antes is null or an.primeira_vez < p_antes)
      order by an.inicio desc nulls last, an.primeira_vez desc
      limit least(greatest(coalesce(p_limite, 60), 1), 200)
    ) x
  ), '[]'::jsonb);
end;
$$;
