-- A agenda passa pela proteção de deploy da Vercel (PD-082 · ADR-002 › Notas de 2026-10-16). Os endereços *.vercel.app
-- do projeto ficam atrás do login da Vercel ("Vercel Authentication"); o Supabase Cron chama a API com o cabeçalho
-- `x-vercel-protection-bypass`, cujo valor é o segredo de automação do projeto na Vercel, guardado no Vault:
--
--   select vault.create_secret('<Protection Bypass for Automation da Vercel>', 'vercel_bypass');
--
-- Sem esse segredo o cabeçalho não vai, e a chamada continua valendo para um domínio próprio sem proteção. As duas
-- agendas (sincronização de hora em hora e relatórios a cada 15 minutos) são refeitas com o mesmo nome: o pg_cron troca
-- o comando do job que já existe.

do $agenda$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') or not exists (select 1 from pg_extension where extname = 'pg_net') then
    raise notice 'agenda: sem pg_cron e pg_net neste banco, a agenda fica de fora';
    return;
  end if;

  perform cron.schedule('sincronizar-fontes', '5 * * * *', $job$
    select net.http_get(
      url := s.url || '/api/tarefas/sincronizar',
      headers := jsonb_strip_nulls(jsonb_build_object('Authorization', 'Bearer ' || s.segredo, 'x-vercel-protection-bypass', s.protecao)),
      timeout_milliseconds := 30000
    )
    from (
      select (select decrypted_secret from vault.decrypted_secrets where name = 'app_url') as url,
             (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret') as segredo,
             (select decrypted_secret from vault.decrypted_secrets where name = 'vercel_bypass') as protecao
    ) s
    where s.url is not null and s.segredo is not null;
  $job$);

  perform cron.schedule('relatorios', '*/15 * * * *', $job$
    select net.http_get(
      url := s.url || '/api/tarefas/relatorios',
      headers := jsonb_strip_nulls(jsonb_build_object('Authorization', 'Bearer ' || s.segredo, 'x-vercel-protection-bypass', s.protecao)),
      timeout_milliseconds := 30000
    )
    from (
      select (select decrypted_secret from vault.decrypted_secrets where name = 'app_url') as url,
             (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret') as segredo,
             (select decrypted_secret from vault.decrypted_secrets where name = 'vercel_bypass') as protecao
    ) s
    where s.url is not null and s.segredo is not null;
  $job$);
end;
$agenda$;
