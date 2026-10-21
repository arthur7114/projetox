-- Testes das miniaturas na rodada de hora (supabase/migrations/*_miniaturas_na_rodada_de_hora.sql · PD-160). Usa a
-- conexão da Norte e o anúncio a1 (fundacao_7_agentes.test.sql), mais dois anúncios desta suíte (a9k-*), que saem no
-- fim. A Carla Dias é Membro só da Aurora.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- Dois anúncios a mais na conta da Norte, sem miniatura, como os 221 de 20/10.
insert into public.midia_entidades (conexao_id, conta_id, nivel, id_externo, nome)
select c.id, c.conta_id, 'anuncio', x.id, x.nome
from public.conexoes c, (values ('a9k-video', 'Vídeo 9k'), ('a9k-sem-imagem', 'Sem imagem 9k')) as x(id, nome)
where c.id = teste.valor('conexao_norte')::uuid;

set role service_role;
select teste.como_job();
do $$
declare
  v_cx uuid := teste.valor('conexao_norte')::uuid;
  v text[];
begin
  v := public.fonte_anuncios_sem_miniatura(v_cx);
  perform teste.igual(v @> array['a1', 'a9k-video', 'a9k-sem-imagem'], true, 'sem miniatura nenhuma, os anúncios da conta pedem cópia');
  perform teste.igual(cardinality(public.fonte_anuncios_sem_miniatura(v_cx, 1)), 1, 'respeita o limite');
  perform teste.igual(public.fonte_anuncios_sem_miniatura(gen_random_uuid()), '{}'::text[], 'conexão que não existe: nada');

  -- A rodada copiou o a1; o vídeo falhou ao baixar e o outro não tem imagem na Meta.
  perform public.fonte_gravar_miniaturas(v_cx, '[{"id": "a1", "criativo": "cr1", "url": "https://x.supabase.co/storage/v1/object/public/criativos/n/a1-cr1.jpg", "formato": "imagem"}]');
  perform teste.igual(public.fonte_marcar_miniaturas_tentadas(v_cx, '[
      {"id": "a9k-video", "formato": "video"}, {"id": "a9k-sem-imagem"}, {"id": "a1", "formato": "carrossel"}, {"id": "nao-existe"}
    ]'), 2, 'anota só os anúncios da conexão ainda sem miniatura');
  perform teste.igual((select miniatura_formato from public.midia_entidades where conexao_id = v_cx and id_externo = 'a9k-video'), 'video',
    'o formato fica gravado sem a imagem');
  perform teste.igual((select miniatura_formato from public.midia_entidades where conexao_id = v_cx and id_externo = 'a1'), 'imagem',
    'o anúncio com miniatura não muda');
  perform teste.igual(public.fonte_anuncios_sem_miniatura(v_cx) && array['a1', 'a9k-video', 'a9k-sem-imagem'], false,
    'copiado ou tentado agora: a rodada de hora não busca de novo');

  -- Passadas 20 h, a tentativa volta.
  update public.midia_entidades set miniatura_tentada_em = now() - interval '21 hours' where conexao_id = v_cx and id_externo like 'a9k-%';
  perform teste.igual(public.fonte_anuncios_sem_miniatura(v_cx) @> array['a9k-video', 'a9k-sem-imagem'], true, 'depois de 20 h, tenta de novo');
  perform teste.igual(public.fonte_marcar_miniaturas_tentadas(v_cx, '[{"id": "a9k-sem-imagem", "formato": "quadrado"}]'), 1, 'formato desconhecido');
  perform teste.igual((select miniatura_formato from public.midia_entidades where conexao_id = v_cx and id_externo = 'a9k-sem-imagem'), null::text,
    'não vira formato');
end $$;
reset role;

-- Quem é da empresa lê o formato também do anúncio sem miniatura.
set role authenticated;
select teste.como('helena');
do $$
declare v jsonb := public.miniaturas_dos_anuncios(teste.valor('norte')::uuid, array['a1', 'a9k-video', 'a9k-sem-imagem', 'outro']);
begin
  perform teste.igual(v -> 'a1' ->> 'url', 'https://x.supabase.co/storage/v1/object/public/criativos/n/a1-cr1.jpg', 'a miniatura copiada');
  perform teste.igual(v -> 'a9k-video' ->> 'formato', 'video', 'o vídeo sem miniatura vem com o formato');
  perform teste.igual(v -> 'a9k-video' -> 'url', 'null'::jsonb, 'e sem endereço');
  perform teste.igual(v ? 'a9k-sem-imagem', false, 'sem miniatura e sem formato não vem');
  perform teste.igual(v ? 'outro', false, 'anúncio que não existe não vem');
  perform teste.igual(public.miniaturas_da_empresa(teste.valor('norte')::uuid, array['a9k-video']), '{}'::jsonb, 'a leitura de antes segue igual');
end $$;
select teste.como('carla.dias');
do $$
begin
  perform teste.espera_erro(format($q$ select public.miniaturas_dos_anuncios(%L, array['a1']) $q$, teste.valor('norte')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.fonte_anuncios_sem_miniatura(%L) $q$, teste.valor('conexao_norte')), 'permission denied');
  perform teste.espera_erro(format($q$ select public.fonte_marcar_miniaturas_tentadas(%L, '[]') $q$, teste.valor('conexao_norte')), 'permission denied');
end $$;
-- Dois links da Norte: um de dashboard que lê anúncios, outro que não lê.
select teste.como('helena');
do $$
begin
  perform public.criar_link(teste.valor('norte')::uuid, null, 'criativos', '7d', sha256('link-9k-anuncios'::bytea),
    '[{"nivel": "dia", "nome": null, "ativas": false}, {"nivel": "anuncio", "nome": null, "ativas": false}]');
  perform public.criar_link(teste.valor('norte')::uuid, null, 'midia', '7d', sha256('link-9k-campanhas'::bytea),
    '[{"nivel": "campanha", "nome": null, "ativas": false}]');
end $$;
reset role;

-- Quem tem o link do dashboard que lê anúncios vê as miniaturas, sem login.
select set_config('request.jwt.claims', '{"role": "anon"}', false);
set role anon;
do $$
declare v jsonb := public.dashboard_publico_miniaturas(sha256('link-9k-anuncios'::bytea), array['a1', 'a9k-video']);
begin
  perform teste.igual(v -> 'a1' ->> 'url', 'https://x.supabase.co/storage/v1/object/public/criativos/n/a1-cr1.jpg', 'o link lê a miniatura');
  perform teste.igual(v -> 'a9k-video' ->> 'formato', 'video', 'e o formato');
  perform teste.espera_erro($q$ select public.dashboard_publico_miniaturas(sha256('link-9k-campanhas'::bytea), array['a1']) $q$, 'sem_permissao');
  perform teste.espera_erro($q$ select public.dashboard_publico_miniaturas(sha256('nao-existe'::bytea), array['a1']) $q$, 'nao_encontrado');
  perform teste.espera_erro($q$ select public.miniaturas_dos_anuncios(gen_random_uuid(), array['a1']) $q$, 'permission denied');
end $$;
reset role;

-- O que esta suíte criou sai: as próximas leem a Norte como estava.
delete from public.links_de_dashboard where token_hash in (sha256('link-9k-anuncios'::bytea), sha256('link-9k-campanhas'::bytea));
delete from public.midia_entidades where conexao_id = teste.valor('conexao_norte')::uuid and id_externo like 'a9k-%';
update public.midia_entidades set criativo_meta_id = null, miniatura_url = null, miniatura_formato = null, miniatura_em = null, miniatura_tentada_em = null
where conexao_id = teste.valor('conexao_norte')::uuid and id_externo = 'a1';

\echo 'miniaturas na rodada de hora: todos os testes passaram'
