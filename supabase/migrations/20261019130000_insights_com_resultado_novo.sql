-- Trocar o resultado da empresa (PD-097, à mão ou no automático) pede Insights novos: os da IA foram escritos com o
-- resultado antigo ("1 resultado em R$ 945") e só se refaziam depois da revisão do dia seguinte. Marcar a conexão como
-- revisada agora põe a empresa na fila de `ia_empresas_para_insights` na próxima rodada de hora em hora.

create function interno.insights_com_resultado_novo() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.conexoes set revisada_em = now() where empresa_id = new.id and revisada_em is not null;
  return new;
end;
$$;

create trigger insights_com_resultado_novo
  after update of vocabulario on public.empresas
  for each row when (old.vocabulario is distinct from new.vocabulario)
  execute function interno.insights_com_resultado_novo();

revoke all on function interno.insights_com_resultado_novo() from public, anon, authenticated;

-- As empresas que já trocaram pela 20261019120000_resultado_da_conta.sql.
update public.conexoes c set revisada_em = now()
where c.revisada_em is not null
  and exists (select 1 from public.eventos v where v.empresa_id = c.empresa_id and v.tipo = 'empresa.resultado_automatico');
