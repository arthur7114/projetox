-- Equipe da empresa para Configurações › Usuários e perfis e Plano (12 · PD-053 · PD-078).
--
-- Quem é membro vê a equipe; convites pendentes, só o Administrador (como na RLS de convites). As vagas contam o
-- espaço inteiro (e-mails únicos nas empresas não arquivadas, convite pendente incluído), então a conta é feita aqui,
-- com a permissão conferida antes. `emOutraEmpresa` diz só se a pessoa segue em outra empresa do espaço, sem dizer
-- qual: é o que o diálogo de remover precisa ("a vaga fica livre" ou não).

create function public.equipe(p_empresa uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_espaco uuid;
  v_plano public.planos;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;

  select e.espaco_id into v_espaco from public.empresas e where e.id = p_empresa;
  select pl.* into v_plano from public.espacos s join public.planos pl on pl.id = s.plano_id where s.id = v_espaco;

  return jsonb_build_object(
    'membros', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'pessoa', p.id,
        'nome', p.nome,
        'email', p.email,
        'perfil', m.perfil,
        'voce', p.id = (select auth.uid()),
        'emOutraEmpresa', exists (
          select 1 from public.membros m2 join public.empresas e2 on e2.id = m2.empresa_id
          where m2.pessoa_id = p.id and m2.empresa_id <> p_empresa and e2.espaco_id = v_espaco and e2.arquivada_em is null
        )
      ) order by m.criado_em), '[]'::jsonb)
      from public.membros m join public.pessoas p on p.id = m.pessoa_id
      where m.empresa_id = p_empresa
    ),
    'convites', case when interno.e_admin(p_empresa) then (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id,
        'email', c.email,
        'perfil', c.perfil,
        'enviadoEm', c.enviado_em,
        'vencido', c.expira_em <= now()
      ) order by c.enviado_em), '[]'::jsonb)
      from public.convites c
      where c.empresa_id = p_empresa and c.aceito_em is null and c.cancelado_em is null
    ) else '[]'::jsonb end,
    'vagas', jsonb_build_object(
      'pessoas', (select count(*) from interno.pessoas_no_plano(v_espaco)),
      'limitePessoas', v_plano.pessoas,
      'empresas', (select count(*) from public.empresas where espaco_id = v_espaco and arquivada_em is null),
      'limiteEmpresas', v_plano.empresas
    )
  );
end;
$$;

revoke all on function public.equipe(uuid) from public, anon, authenticated;
grant execute on function public.equipe(uuid) to authenticated;
