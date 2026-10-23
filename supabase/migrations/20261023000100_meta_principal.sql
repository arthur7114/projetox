-- A meta Principal (PD-213 · F3, terceira fatia): a pessoa escolhe qual meta do mês puxa o visual de Metas (a cascata,
-- quando a métrica acumula no mês, e o primeiro gráfico). No máximo uma por empresa e mês; sem escolha, a tela segue a
-- regra de antes (o resultado; sem meta dele, o orçamento). Excluir a meta leva a marca junto. Não mexe na detecção.

alter table public.metas add column principal boolean not null default false;
create unique index metas_uma_principal_por_mes on public.metas (empresa_id, mes) where principal;

create or replace function public.metas_da_empresa(p_empresa uuid, p_mes date)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'mes', p_mes,
    'metas', coalesce((select jsonb_agg(jsonb_build_object('metrica', m.metrica, 'alvo', m.alvo, 'atualizadaEm', m.atualizada_em, 'principal', m.principal) order by m.criada_em)
                       from public.metas m where m.empresa_id = p_empresa and m.mes = p_mes), '[]'::jsonb),
    'regrasDesligadas', coalesce((select jsonb_agg(r.regra order by r.regra) from public.regras_desligadas r where r.empresa_id = p_empresa), '[]'::jsonb)
  );
end;
$$;

-- Marca a meta da métrica como a Principal do mês e tira a marca das outras. Quem cria meta (Administrador e Membro ·
-- Q81 A) escolhe a principal.
create function public.marcar_meta_principal(p_empresa uuid, p_metrica text, p_mes date)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if not exists (select 1 from public.metas where empresa_id = p_empresa and metrica = p_metrica and mes = p_mes) then
    raise exception 'nao_encontrado';
  end if;
  -- Primeiro tira a marca, depois põe: o índice único nunca vê duas no meio da troca.
  update public.metas set principal = false where empresa_id = p_empresa and mes = p_mes and principal and metrica <> p_metrica;
  update public.metas set principal = true where empresa_id = p_empresa and mes = p_mes and metrica = p_metrica;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'meta.principal',
    jsonb_build_object('metrica', p_metrica, 'mes', p_mes));
end;
$$;

revoke all on function public.marcar_meta_principal(uuid, text, date) from public, anon;
grant execute on function public.marcar_meta_principal(uuid, text, date) to authenticated;
