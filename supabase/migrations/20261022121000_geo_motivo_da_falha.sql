-- Monitor de GEO/AEO (PD-119): a rodada que fecha sem nenhuma resposta diz por quê. Quando a DataForSEO recusou pela
-- conta da plataforma (sem saldo, conta não verificada, acesso recusado), o motivo vai para `geo_rodadas.erro` e a tela
-- diz isso, no lugar do "não trouxe respostas" de sempre. Em 21/10 a primeira coleta de produção caiu inteira com o
-- 40104 (conta não verificada) e a tela não dizia.

create or replace function public.geo_concluir_rodada(p_rodada uuid, p_recomendacoes jsonb, p_custo_ia numeric)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r public.geo_rodadas;
  v_ok boolean;
begin
  select * into r from public.geo_rodadas where id = p_rodada for update;
  if r.id is null or r.estado <> 'analisando' then
    return;
  end if;
  if p_recomendacoes is not null and jsonb_typeof(p_recomendacoes) <> 'array' then
    raise exception 'dados_invalidos';
  end if;
  v_ok := exists (select 1 from public.geo_respostas a where a.rodada_id = r.id and a.estado in ('extraida', 'sem_resposta'));
  update public.geo_rodadas
    set estado = case when v_ok then 'pronta' else 'erro' end,
        erro = case when v_ok then null
                    else coalesce((select a.erro from public.geo_respostas a
                                   where a.rodada_id = r.id and a.erro in ('dataforseo_sem_saldo', 'dataforseo_nao_verificada', 'dataforseo_recusada')
                                   order by a.erro limit 1), 'sem_respostas') end,
        recomendacoes = p_recomendacoes, custo_ia_usd = custo_ia_usd + greatest(coalesce(p_custo_ia, 0), 0), concluida_em = now()
    where id = p_rodada;
  insert into public.eventos (espaco_id, empresa_id, pessoa_id, tipo, dados)
    values ((select espaco_id from public.empresas where id = r.empresa_id), r.empresa_id, null, 'geo.rodada_concluida',
            jsonb_build_object('rodada', r.id, 'custoColetaUsd', r.custo_coleta_usd, 'custoIaUsd', r.custo_ia_usd + greatest(coalesce(p_custo_ia, 0), 0)));
end;
$$;
