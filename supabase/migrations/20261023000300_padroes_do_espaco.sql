-- Copiar o padrão de nomes de outra empresa do espaço (PD-212 · F3, quinta fatia): a agência que atende sete empresas
-- com o mesmo jeito de nomear não monta o padrão sete vezes. A tela lê os padrões das outras empresas do mesmo espaço
-- que a pessoa vê, copia um para o rascunho e o Administrador salva com `salvar_padrao_de_nomes` (nada é gravado aqui).

/** Os padrões das outras empresas do espaço (não arquivadas) que a pessoa vê, por nome da empresa. */
create function public.padroes_do_espaco(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('empresa', e.id, 'nome', e.nome, 'separador', p.separador, 'posicao', p.posicao, 'termos', p.termos)
                     order by e.nome)
    from public.empresas e
    join public.padroes_de_nomes p on p.empresa_id = e.id
    where e.espaco_id = (select espaco_id from public.empresas where id = p_empresa)
      and e.id <> p_empresa and e.arquivada_em is null and interno.e_membro(e.id)), '[]'::jsonb);
end;
$$;

revoke all on function public.padroes_do_espaco(uuid) from public, anon;
grant execute on function public.padroes_do_espaco(uuid) to authenticated;
