-- O resultado por tipo de campanha (PD-212 · PD-213 · F3, oitava fatia · L-022): o que cada tipo de campanha conta como
-- resultado. O total da conta segue com o resultado da conta (o vocabulário · PD-097): somar compra com lead não fecha,
-- e o Gerenciador de Anúncios também não soma resultados de tipos diferentes. O que muda é a linha da campanha no
-- Desempenho: a de um tipo com outro resultado mostra o dela numa nota e "—" no custo por resultado.
--
--   resultado_por_tipo            o que o Administrador escolheu para cada tipo; sem linha, vale o padrão
--   resultados_por_tipo(empresa)  {conta, tipos: {tipo: evento}, escolhidos: [tipo]}
--   salvar_resultados_por_tipo(…) {tipo: evento}; o igual ao padrão tira a linha (volta ao automático)
--
-- Eventos: conta (o resultado da conta) · compra · lead · conversa · nenhum (a campanha não busca resultado: tráfego,
-- engajamento, reconhecimento). Padrão: vendas conta a compra, captação o lead, mensagens a conversa; tráfego,
-- engajamento, reconhecimento e app, nenhum; outro, o da conta.

create table public.resultado_por_tipo (
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  tipo text not null check (tipo in ('leads', 'vendas', 'mensagens', 'trafego', 'engajamento', 'reconhecimento', 'app', 'outro')),
  evento text not null check (evento in ('conta', 'compra', 'lead', 'conversa', 'nenhum')),
  atualizado_por uuid references public.pessoas (id) on delete set null,
  atualizado_em timestamptz not null default now(),
  primary key (empresa_id, tipo)
);

alter table public.resultado_por_tipo enable row level security;
revoke all on public.resultado_por_tipo from public, anon, authenticated;
grant select on public.resultado_por_tipo to authenticated;
create policy resultado_por_tipo_leitura on public.resultado_por_tipo for select to authenticated using (interno.e_membro(empresa_id));

/** O evento padrão de cada tipo. */
create function interno.evento_padrao_do_tipo(p_tipo text) returns text
language sql immutable set search_path = ''
as $$
  select case p_tipo when 'vendas' then 'compra' when 'leads' then 'lead' when 'mensagens' then 'conversa'
                     when 'outro' then 'conta' else 'nenhum' end
$$;

create function public.resultados_por_tipo(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'conta', (select case e.vocabulario when 'venda' then 'compra' when 'lead' then 'lead' else 'conversa' end from public.empresas e where e.id = p_empresa),
    'tipos', (select jsonb_object_agg(t.tipo, coalesce(r.evento, interno.evento_padrao_do_tipo(t.tipo)))
              from unnest(array['vendas', 'leads', 'mensagens', 'trafego', 'engajamento', 'reconhecimento', 'app', 'outro']) as t(tipo)
              left join public.resultado_por_tipo r on r.empresa_id = p_empresa and r.tipo = t.tipo),
    'escolhidos', coalesce((select jsonb_agg(r.tipo order by r.tipo) from public.resultado_por_tipo r where r.empresa_id = p_empresa), '[]'::jsonb));
end;
$$;

/** Grava `{tipo: evento}` (só o Administrador, como o resultado da conta · PD-212); o igual ao padrão volta ao padrão. */
create function public.salvar_resultados_por_tipo(p_empresa uuid, p_dados jsonb)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  t record;
begin
  if not interno.e_admin(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if jsonb_typeof(p_dados) is distinct from 'object' then
    raise exception 'dados_invalidos';
  end if;
  for t in select e.key as tipo, case when jsonb_typeof(e.value) = 'string' then e.value #>> '{}' end as evento from jsonb_each(p_dados) e loop
    if t.tipo not in ('leads', 'vendas', 'mensagens', 'trafego', 'engajamento', 'reconhecimento', 'app', 'outro')
       or t.evento is null or t.evento not in ('conta', 'compra', 'lead', 'conversa', 'nenhum') then
      raise exception 'dados_invalidos';
    end if;
    if t.evento = interno.evento_padrao_do_tipo(t.tipo) then
      delete from public.resultado_por_tipo where empresa_id = p_empresa and tipo = t.tipo;
    else
      insert into public.resultado_por_tipo (empresa_id, tipo, evento, atualizado_por)
        values (p_empresa, t.tipo, t.evento, (select auth.uid()))
        on conflict (empresa_id, tipo) do update set evento = excluded.evento, atualizado_por = excluded.atualizado_por, atualizado_em = now();
    end if;
  end loop;
  perform interno.registrar((select espaco_id from public.empresas where id = p_empresa), p_empresa, 'resultado.por_tipo', p_dados);
  return public.resultados_por_tipo(p_empresa);
end;
$$;

revoke all on function public.resultados_por_tipo(uuid), public.salvar_resultados_por_tipo(uuid, jsonb) from public, anon;
grant execute on function public.resultados_por_tipo(uuid), public.salvar_resultados_por_tipo(uuid, jsonb) to authenticated;
