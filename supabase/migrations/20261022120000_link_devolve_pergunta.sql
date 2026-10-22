-- O chat do link público (PD-146): a pergunta é contada antes de a IA responder (`dashboard_publico_perguntar`), para o
-- limite valer mesmo com perguntas em paralelo. Quando a IA não responde (resposta vazia, OpenRouter recusou, erro), a
-- API devolve a pergunta ao saldo do link. Só a API chama, com a chave secreta: quem tem o link não devolve perguntas.
--
--   ia_devolver_pergunta_do_link(token)   service_role: desconta uma pergunta feita; devolve quantas restam (null se
--                                         não havia o que devolver)

create function public.ia_devolver_pergunta_do_link(p_token_hash bytea)
returns integer
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_restantes integer;
begin
  update public.links_de_dashboard l set perguntas_feitas = l.perguntas_feitas - 1
    where l.token_hash = p_token_hash and l.perguntas_feitas > 0
    returning greatest(l.limite_de_perguntas - l.perguntas_feitas, 0) into v_restantes;
  return v_restantes;
end;
$$;

revoke all on function public.ia_devolver_pergunta_do_link(bytea) from public, anon, authenticated;
grant execute on function public.ia_devolver_pergunta_do_link(bytea) to service_role;
