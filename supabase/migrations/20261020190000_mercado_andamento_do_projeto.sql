-- Mercado › Concorrentes: o andamento do projeto, como o do Ubersuggest (PD-159). Aditiva: três colunas em
-- mercado_projetos e duas funções; nada do que existe muda.
--
--   etapas        o que a pessoa fez em cada etapa: {"resumo" | "concorrentes" | "prompts" | "palavras": "feita" | "pulada"}
--                 (a etapa pulada aparece no painel com "Fazer agora"; a coluna `etapa` segue dizendo onde ela parou)
--   segmentacao   a configuração rápida antes do resumo: {"para": "marca" | "clientes", "foco": "anuncios" | "google" | "ias"}
--   avaliacoes    o polegar de cada cartão do resumo do negócio: {"sobre" | "produtos" | "topicos" | "vantagem" |
--                 "clientesAlvo": "util" | "nao_util"}
--
-- A tela grava pela sessão (qualquer membro da empresa, como o resto do projeto); chave com valor nulo sai.

alter table public.mercado_projetos
  add column etapas jsonb not null default '{}'::jsonb check (jsonb_typeof(etapas) = 'object'),
  add column segmentacao jsonb not null default '{}'::jsonb check (jsonb_typeof(segmentacao) = 'object'),
  add column avaliacoes jsonb not null default '{}'::jsonb check (jsonb_typeof(avaliacoes) = 'object');

/** Confere um pedaço do andamento: objeto, só as chaves e os valores aceitos (nulo tira a chave). */
create function interno.andamento_valido(p jsonb, p_chaves text[], p_valores text[]) returns boolean
language sql immutable set search_path = ''
as $$
  select p is null or (
    jsonb_typeof(p) = 'object'
    and not exists (
      select 1 from jsonb_each(p) e
      where not (e.key = any (p_chaves))
         or (jsonb_typeof(e.value) <> 'null' and (jsonb_typeof(e.value) <> 'string' or not ((e.value #>> '{}') = any (p_valores))))
    )
  );
$$;

/** O andamento do projeto da empresa (nulo sem projeto). */
create function public.andamento_do_projeto(p_empresa uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform interno.mercado_membro(p_empresa);
  return (select jsonb_build_object('etapas', p.etapas, 'segmentacao', p.segmentacao, 'avaliacoes', p.avaliacoes)
            from public.mercado_projetos p where p.empresa_id = p_empresa);
end;
$$;

/** Junta ao andamento o que veio (as chaves que não vieram ficam como estão; nulo tira) e devolve o andamento. */
create function public.salvar_andamento_do_projeto(p_empresa uuid, p_etapas jsonb default null, p_segmentacao jsonb default null, p_avaliacoes jsonb default null)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_espaco uuid := interno.mercado_membro(p_empresa);
  v_antes jsonb;
begin
  if not interno.andamento_valido(p_etapas, array['resumo', 'concorrentes', 'prompts', 'palavras'], array['feita', 'pulada'])
     or not interno.andamento_valido(p_segmentacao, array['para', 'foco'], array['marca', 'clientes', 'anuncios', 'google', 'ias'])
     or not interno.andamento_valido(p_avaliacoes, array['sobre', 'produtos', 'topicos', 'vantagem', 'clientesAlvo'], array['util', 'nao_util'])
     or (p_segmentacao ->> 'para') not in ('marca', 'clientes')
     or (p_segmentacao ->> 'foco') not in ('anuncios', 'google', 'ias') then
    raise exception 'dados_invalidos';
  end if;
  select etapas into v_antes from public.mercado_projetos where empresa_id = p_empresa for update;
  if not found then
    raise exception 'nao_encontrado';
  end if;
  update public.mercado_projetos set
    etapas = jsonb_strip_nulls(etapas || coalesce(p_etapas, '{}'::jsonb)),
    segmentacao = jsonb_strip_nulls(segmentacao || coalesce(p_segmentacao, '{}'::jsonb)),
    avaliacoes = jsonb_strip_nulls(avaliacoes || coalesce(p_avaliacoes, '{}'::jsonb)),
    atualizado_em = now()
  where empresa_id = p_empresa;
  -- As 4 etapas resolvidas pela primeira vez: o projeto ficou pronto.
  if (select count(*) from jsonb_object_keys(v_antes)) < 4
     and (select count(*) from public.mercado_projetos p, jsonb_object_keys(p.etapas) where p.empresa_id = p_empresa) = 4 then
    perform interno.registrar(v_espaco, p_empresa, 'mercado.projeto_pronto',
      (select jsonb_build_object('etapas', p.etapas) from public.mercado_projetos p where p.empresa_id = p_empresa));
  end if;
  return public.andamento_do_projeto(p_empresa);
end;
$$;

revoke all on function
  interno.andamento_valido(jsonb, text[], text[]),
  public.andamento_do_projeto(uuid),
  public.salvar_andamento_do_projeto(uuid, jsonb, jsonb, jsonb)
from public, anon, authenticated;

grant execute on function
  public.andamento_do_projeto(uuid),
  public.salvar_andamento_do_projeto(uuid, jsonb, jsonb, jsonb)
to authenticated;
