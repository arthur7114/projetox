-- Renomear o espaço de trabalho (PD-207). O nome do espaço nascia do nome da primeira empresa (`criar_espaco`) e não
-- mudava mais: o Arthur pediu "permita mudar o nome da conta". Quem gerencia o espaço (a mesma regra de quem cria
-- empresa: `interno.gere_espaco` · PD-078) troca o nome em Configurações › Espaço de trabalho. Só aditiva: uma função
-- nova; nada que existe muda.

create function public.renomear_espaco(p_espaco uuid, p_nome text)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_nome text := btrim(coalesce(p_nome, ''));
  v_antes text;
begin
  if not interno.gere_espaco(p_espaco) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  -- Obrigatório, até 80 caracteres, sem espaço nas pontas (a mesma regra da tabela: `espacos.nome`).
  if length(v_nome) = 0 or length(v_nome) > 80 then
    raise exception 'dados_invalidos';
  end if;

  select s.nome into v_antes from public.espacos s where s.id = p_espaco for update;

  if v_nome is distinct from v_antes then
    update public.espacos set nome = v_nome where id = p_espaco;
    perform interno.registrar(p_espaco, null, 'espaco.renomeado', jsonb_build_object('nome', v_nome, 'nomeAnterior', v_antes));
  end if;

  return jsonb_build_object('id', p_espaco, 'nome', v_nome);
end;
$$;

-- O Supabase dá EXECUTE a anon nas funções novas de public: só quem está logado chama.
revoke all on function public.renomear_espaco(uuid, text) from public, anon, authenticated;
grant execute on function public.renomear_espaco(uuid, text) to authenticated;
