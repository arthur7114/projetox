-- A API aquecida: toda /api/* roda numa função da Vercel que, parada, leva de 2 a 3 s para subir (o Mastra e o resto
-- carregam na partida). A cada minuto o pg_cron chama /api/saude, que não precisa de segredo e não toca no banco: a
-- função fica de pé e a pessoa não espera a partida ao abrir uma tela. Só aditiva: um job novo; nada que existe muda.
do $agenda$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') or not exists (select 1 from pg_extension where extname = 'pg_net') then
    raise notice 'api aquecida: sem pg_cron e pg_net neste banco, a agenda fica de fora';
    return;
  end if;

  perform cron.schedule('api-aquecida', '* * * * *', $job$
    select net.http_get(
      url := s.url || '/api/saude',
      headers := jsonb_strip_nulls(jsonb_build_object('x-vercel-protection-bypass', s.protecao)),
      timeout_milliseconds := 10000
    )
    from (
      select (select decrypted_secret from vault.decrypted_secrets where name = 'app_url') as url,
             (select decrypted_secret from vault.decrypted_secrets where name = 'vercel_bypass') as protecao
    ) s
    where s.url is not null;
  $job$);
end;
$agenda$;
