-- Agenda da sincronização (PD-082 · ADR-002 › pipeline): o Supabase Cron (pg_cron) chama o job da API a cada hora,
-- no minuto 5, pelo pg_net. O endereço do app e o segredo do job ficam no Vault do Supabase, nunca aqui:
--
--   select vault.create_secret('https://<domínio do produto>', 'app_url');
--   select vault.create_secret('<o mesmo CRON_SECRET da Vercel>', 'cron_secret');
--
-- Sem os dois segredos a chamada não sai. O job responde na hora e sincroniza depois de responder; a fila no banco
-- (fontes_a_sincronizar) garante que duas chamadas não peguem a mesma conexão.
--
-- Fora do Supabase (os testes locais em scripts/db-test e scripts/e2e) não há pg_cron nem pg_net: a agenda fica de
-- fora e o roteiro chama o job direto.

do $agenda$
begin
  if not exists (select 1 from pg_available_extensions where name = 'pg_cron')
     or not exists (select 1 from pg_available_extensions where name = 'pg_net')
     or not (exists (select 1 from pg_extension where extname = 'pg_cron')
             or coalesce(current_setting('shared_preload_libraries', true), '') like '%pg_cron%') then
    raise notice 'agenda: sem pg_cron e pg_net neste banco, a sincronização de hora em hora fica de fora';
    return;
  end if;

  create extension if not exists pg_cron with schema pg_catalog;
  create extension if not exists pg_net with schema extensions;

  perform cron.schedule('sincronizar-fontes', '5 * * * *', $job$
    select net.http_get(
      url := s.url || '/api/tarefas/sincronizar',
      headers := jsonb_build_object('Authorization', 'Bearer ' || s.segredo),
      timeout_milliseconds := 30000
    )
    from (
      select (select decrypted_secret from vault.decrypted_secrets where name = 'app_url') as url,
             (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret') as segredo
    ) s
    where s.url is not null and s.segredo is not null;
  $job$);
end;
$agenda$;
