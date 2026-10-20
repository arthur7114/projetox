-- Testes das miniaturas dos criativos (supabase/migrations/*_fundacao_miniaturas.sql · PD-107). Usa a conexão da Norte e
-- o anúncio a1 (fundacao_7_agentes.test.sql); a Carla Dias é Membro só da Aurora.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

set role service_role;
select teste.como_job();
do $$
declare
  v_cx uuid := teste.valor('conexao_norte')::uuid;
begin
  perform teste.igual(public.fonte_miniaturas_a_copiar(v_cx, '[{"id": "a1", "criativo": "cr1"}, {"id": "nao-existe", "criativo": "cr9"}]'),
    array['a1', 'nao-existe'], 'sem miniatura, os dois precisam de cópia');
  perform teste.igual(public.fonte_gravar_miniaturas(v_cx, '[
      {"id": "a1", "criativo": "cr1", "url": "https://x.supabase.co/storage/v1/object/public/criativos/n/a1-cr1.jpg", "formato": "video"},
      {"id": "nao-existe", "criativo": "cr9", "url": "https://x.supabase.co/a.jpg", "formato": "imagem"},
      {"id": "a1", "criativo": "cr1", "url": "javascript:alert(1)", "formato": "imagem"}
    ]'), 1, 'grava só o anúncio que existe, com endereço https');
  perform teste.igual((select miniatura_formato from public.midia_entidades where conexao_id = v_cx and nivel = 'anuncio' and id_externo = 'a1'), 'video',
    'com o formato');
  perform teste.igual(public.fonte_miniaturas_a_copiar(v_cx, '[{"id": "a1", "criativo": "cr1"}]'), '{}'::text[], 'copiada, não pede de novo');
  perform teste.igual(public.fonte_miniaturas_a_copiar(v_cx, '[{"id": "a1", "criativo": "cr2"}]'), array['a1'], 'criativo trocado pede cópia');
  update public.midia_entidades set miniatura_em = now() - interval '30 days' where conexao_id = v_cx and id_externo = 'a1';
  perform teste.igual(public.fonte_miniaturas_a_copiar(v_cx, '[{"id": "a1", "criativo": "cr1"}]'), array['a1'], 'cópia velha pede de novo');
  perform teste.igual(cardinality(public.fonte_miniaturas_a_copiar(v_cx, '[{"id": "a1"}, {"id": "b"}, {"id": "c"}]', 2)), 2, 'respeita o limite');
end $$;
reset role;

set role authenticated;
select teste.como('helena');
do $$
declare v jsonb := public.miniaturas_da_empresa(teste.valor('norte')::uuid, array['a1', 'outro']);
begin
  perform teste.igual(v -> 'a1' ->> 'url', 'https://x.supabase.co/storage/v1/object/public/criativos/n/a1-cr1.jpg', 'a pessoa da empresa lê a miniatura');
  perform teste.igual(v -> 'a1' ->> 'formato', 'video', 'e o formato');
  perform teste.igual(v ? 'outro', false, 'anúncio sem miniatura não vem');
end $$;
select teste.como('carla.dias');
do $$
begin
  perform teste.espera_erro(format($q$ select public.miniaturas_da_empresa(%L, array['a1']) $q$, teste.valor('norte')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.fonte_gravar_miniaturas(%L, '[]') $q$, teste.valor('conexao_norte')), 'permission denied');
end $$;
reset role;

update public.midia_entidades set criativo_meta_id = null, miniatura_url = null, miniatura_formato = null, miniatura_em = null
where conexao_id = teste.valor('conexao_norte')::uuid and id_externo = 'a1';

\echo 'miniaturas: todos os testes passaram'
