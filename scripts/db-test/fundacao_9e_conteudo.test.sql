-- Testes do conteúdo (supabase/migrations/*_conteudo.sql · PD-094): catálogo de formações escrito só pela chave
-- secreta, progresso, anotação e certificado de cada pessoa, validação pública, download de material e pedido de
-- serviço. Usa pessoas, espaço e formações próprios (nada das suítes anteriores além das ferramentas `teste.*`), e as
-- conferências são sobre essas entidades: outras suítes podem rodar antes sem mudar o resultado.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

insert into auth.users (email, raw_user_meta_data, email_confirmed_at) values
  ('ana.conteudo@teste-9e.com', '{"nome": "Ana Conteúdo", "termos_versao": "2026-09"}', now()),
  ('beto.conteudo@teste-9e.com', '{"nome": "", "termos_versao": "2026-09"}', now()),
  ('caio.conteudo@teste-9e.com', '{"nome": "Caio Conteúdo", "termos_versao": "2026-09"}', now()),
  ('dora.conteudo@teste-9e.com', '{"nome": "", "termos_versao": "2026-09"}', now());

-- Ana cria o espaço dela; Caio não é da empresa.
set role authenticated;
select teste.como('ana.conteudo');
select teste.guarda('c9e_empresa', public.criar_espaco('Empresa do Conteúdo')::text);
reset role;

-- ─── Catálogo: só a chave secreta escreve ────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('ana.conteudo');
do $$
begin
  perform teste.espera_erro($q$ select public.conteudo_salvar_formacao(null, 'c9e-x', 'X', '', 'Growth', 'Básico', 'William Brito', '{}', false, 0, null) $q$,
    'permission denied');
  perform teste.espera_erro($q$ select public.conteudo_catalogo() $q$, 'permission denied');
  perform teste.espera_erro($q$ select public.conteudo_publicar(gen_random_uuid(), true, null) $q$, 'permission denied');
end $$;
reset role;

set role service_role;
select teste.como_job();
do $$
declare
  v_f uuid;
  v_r uuid;
begin
  v_f := public.conteudo_salvar_formacao(null, 'c9e-funil', 'Funil do teste', 'Uma formação de teste.', 'Growth', 'Básico',
                                         'William Brito', array['Ler o funil', 'Achar a etapa que perde'], true, 1, teste.id('ana.conteudo'));
  perform teste.guarda('c9e_f', v_f::text);
  perform teste.espera_erro($q$ select public.conteudo_salvar_formacao(null, 'c9e-funil', 'Outra', '', 'Growth', 'Básico', 'William Brito', '{}', false, 0, null) $q$,
    'slug_em_uso');
  perform teste.espera_erro($q$ select public.conteudo_salvar_formacao(null, 'c9e-outra', 'Outra', '', 'Culinária', 'Básico', 'William Brito', '{}', false, 0, null) $q$,
    'dados_invalidos');
  perform teste.espera_erro($q$ select public.conteudo_salvar_formacao(null, 'C9E Errado', 'Outra', '', 'Growth', 'Básico', 'William Brito', '{}', false, 0, null) $q$,
    'dados_invalidos');
  perform teste.espera_erro($q$ select public.conteudo_salvar_formacao(gen_random_uuid(), 'c9e-nada', 'Nada', '', 'Growth', 'Básico', 'William Brito', '{}', false, 0, null) $q$,
    'nao_encontrado');
  -- "editar" e "nova" são endereços do app (/learn/editar): a formação ficaria escondida.
  perform teste.espera_erro($q$ select public.conteudo_salvar_formacao(null, 'editar', 'Editar', '', 'Growth', 'Básico', 'William Brito', '{}', false, 0, null) $q$,
    'dados_invalidos');
  perform teste.espera_erro($q$ select public.conteudo_salvar_formacao(null, 'nova', 'Nova', '', 'Growth', 'Básico', 'William Brito', '{}', false, 0, null) $q$,
    'dados_invalidos');

  -- Publicar pede aulas, e vídeo em todas.
  perform teste.espera_erro(format($q$ select public.conteudo_publicar(%L, true, null) $q$, v_f), 'formacao_sem_aulas');
  perform teste.guarda('c9e_a1', public.conteudo_salvar_aula(null, v_f, 'Começo', 'abertura', 'Abertura', 'O que vem pela frente.', 600,
                                                            'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 1, null)::text);
  perform teste.guarda('c9e_a2', public.conteudo_salvar_aula(null, v_f, 'Começo', 'etapas', 'Etapas do funil', '', 900, null, 2, null)::text);
  perform teste.espera_erro(format($q$ select public.conteudo_publicar(%L, true, null) $q$, v_f), 'aula_sem_video');
  perform public.conteudo_salvar_aula(teste.valor('c9e_a2')::uuid, null, 'Começo', 'etapas', 'Etapas do funil', '', 900, 'https://vimeo.com/76979871', 2, null);
  perform teste.espera_erro(format($q$ select public.conteudo_salvar_aula(null, %L, 'Começo', 'etapas', 'Repetida', '', 60, null, 3, null) $q$, v_f), 'slug_em_uso');
  perform teste.espera_erro(format($q$ select public.conteudo_salvar_aula(null, %L, 'Começo', 'video-ruim', 'Vídeo ruim', '', 60, 'http://sem-tls.com/v', 3, null) $q$, v_f),
    'dados_invalidos');
  perform teste.espera_erro($q$ select public.conteudo_salvar_aula(null, gen_random_uuid(), 'M', 'a', 'A', '', 60, null, 1, null) $q$, 'nao_encontrado');

  -- Ordem: a lista inteira, sem repetir nem trazer aula de fora.
  perform teste.espera_erro(format($q$ select public.conteudo_ordenar_aulas(%L, array[%L]::uuid[], null) $q$, v_f, teste.valor('c9e_a1')), 'dados_invalidos');
  perform public.conteudo_ordenar_aulas(v_f, array[teste.valor('c9e_a2'), teste.valor('c9e_a1')]::uuid[], null);
  perform teste.igual(public.conteudo_formacao(v_f, null) -> 'aulas' -> 0 ->> 'slug', 'etapas', 'a ordem nova vale');
  perform public.conteudo_ordenar_aulas(v_f, array[teste.valor('c9e_a1'), teste.valor('c9e_a2')]::uuid[], null);

  perform public.conteudo_publicar(v_f, true, teste.id('ana.conteudo'));

  -- Publicada, nenhuma aula fica sem vídeo: nem a nova, nem a que perderia o dela.
  perform teste.espera_erro(format($q$ select public.conteudo_salvar_aula(null, %L, 'Começo', 'sem-video', 'Sem vídeo', '', 60, null, 3, null) $q$, v_f), 'aula_sem_video');
  perform teste.espera_erro(format($q$ select public.conteudo_salvar_aula(%L, null, 'Começo', 'abertura', 'Abertura', '', 600, '  ', 1, null) $q$, teste.valor('c9e_a1')),
    'aula_sem_video');
  perform teste.igual((public.conteudo_formacao(v_f, null) ->> 'totalDeAulas')::integer, 2, 'nada mudou na publicada');
  perform teste.igual(public.conteudo_formacao(v_f, null) -> 'aulas' -> 0 ->> 'videoUrl', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'o vídeo ficou');

  -- Um rascunho, que só a equipe vê.
  v_r := public.conteudo_salvar_formacao(null, 'c9e-rascunho', 'Rascunho do teste', '', 'Gestão de CRM', 'Avançado', 'William Brito', '{}', false, 2, null);
  perform teste.guarda('c9e_r', v_r::text);
  perform teste.guarda('c9e_ra', public.conteudo_salvar_aula(null, v_r, 'Único', 'unica', 'Única', '', 60, 'https://exemplo.com/aula.mp4', null, null)::text);

  perform teste.igual((select count(*) from jsonb_array_elements(public.conteudo_catalogo()) x where x ->> 'slug' in ('c9e-funil', 'c9e-rascunho'))::integer, 2,
    'a equipe vê publicada e rascunho');
  perform teste.igual((public.conteudo_formacao(null, 'c9e-rascunho') ->> 'publicada')::boolean, false, 'pelo slug também');
  perform teste.igual((public.conteudo_formacao(v_f, null) ->> 'totalDeAulas')::integer, 2, 'com as aulas contadas');
  perform teste.igual((public.conteudo_formacao(v_f, null) ->> 'segundos')::integer, 1500, 'e a carga somada');
end $$;
reset role;

-- ─── Leitura: publicada para quem está logado; rascunho, para ninguém ────────────────────────────────────────

set role authenticated;
select teste.como('caio.conteudo');
do $$
begin
  perform teste.igual((select count(*) from jsonb_array_elements(public.formacoes()) x where x ->> 'slug' = 'c9e-funil')::integer, 1,
    'a formação publicada está no catálogo');
  perform teste.igual((select count(*) from jsonb_array_elements(public.formacoes()) x where x ->> 'slug' = 'c9e-rascunho')::integer, 0,
    'o rascunho não');
  perform teste.igual(public.formacao('c9e-rascunho'), null::jsonb, 'nem pelo slug');
  perform teste.igual((select count(*) from public.formacoes where id = teste.valor('c9e_r')::uuid)::integer, 0, 'nem direto na tabela (RLS)');
  perform teste.igual((select count(*) from public.aulas where formacao_id = teste.valor('c9e_r')::uuid)::integer, 0, 'nem as aulas do rascunho');
  perform teste.igual((select count(*) from public.aulas where formacao_id = teste.valor('c9e_f')::uuid)::integer, 2, 'as aulas da publicada, sim');
  perform teste.igual(jsonb_array_length(public.formacao('c9e-funil') -> 'aulas'), 2, 'a formação traz as aulas');
  perform teste.igual(public.formacao('c9e-funil') -> 'aulas' -> 0 ->> 'modulo', 'Começo', 'com o módulo');
  perform teste.igual((public.formacao('c9e-funil') ->> 'concluidas')::integer, 0, 'sem progresso ainda');
  perform teste.espera_erro($q$ insert into public.formacoes (slug, titulo, categoria, professor) values ('c9e-z', 'Z', 'Growth', 'Z') $q$, 'permission denied');
  perform teste.espera_erro(format($q$ update public.aulas set titulo = 'Mudou' where id = %L $q$, teste.valor('c9e_a1')), 'permission denied');
end $$;
reset role;

set role anon;
do $$
begin
  perform teste.espera_erro($q$ select public.formacoes() $q$, 'permission denied');
  perform teste.espera_erro($q$ select count(*) from public.formacoes $q$, 'permission denied');
end $$;
reset role;

-- ─── Progresso, anotação e certificado ───────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('ana.conteudo');
do $$
declare
  v_r jsonb;
begin
  -- Aula de rascunho não grava progresso.
  perform teste.espera_erro(format($q$ select public.salvar_posicao(%L, 10) $q$, teste.valor('c9e_ra')), 'nao_encontrado');
  perform teste.espera_erro(format($q$ select public.concluir_aula(%L) $q$, teste.valor('c9e_ra')), 'nao_encontrado');
  perform teste.espera_erro(format($q$ select public.salvar_anotacao(%L, 'x') $q$, teste.valor('c9e_ra')), 'nao_encontrado');
  perform teste.espera_erro($q$ select public.salvar_posicao(gen_random_uuid(), 10) $q$, 'nao_encontrado');
  perform teste.espera_erro(format($q$ select public.salvar_posicao(%L, -1) $q$, teste.valor('c9e_a1')), 'dados_invalidos');

  perform public.salvar_posicao(teste.valor('c9e_a1')::uuid, 125);
  perform teste.igual((public.formacao('c9e-funil') -> 'aulas' -> 0 ->> 'posicaoSeg')::integer, 125, 'retoma de onde parou');
  perform teste.igual(public.formacao('c9e-funil') ->> 'ultimaAula', 'abertura', 'e sabe a última aula');
  perform public.salvar_posicao(teste.valor('c9e_a1')::uuid, 300);
  perform teste.igual((public.formacao('c9e-funil') -> 'aulas' -> 0 ->> 'posicaoSeg')::integer, 300, 'a posição anda');
  perform teste.igual(public.formacao('c9e-funil') -> 'aulas' -> 0 -> 'concluidaEm', 'null'::jsonb, 'posição não conclui');

  perform public.salvar_anotacao(teste.valor('c9e_a1')::uuid, 'Rever a etapa de checkout.');
  perform teste.igual(public.formacao('c9e-funil') -> 'aulas' -> 0 ->> 'anotacao', 'Rever a etapa de checkout.', 'a anotação fica');
  perform public.salvar_anotacao(teste.valor('c9e_a1')::uuid, 'Rever o checkout e o frete.');
  perform teste.igual(public.formacao('c9e-funil') -> 'aulas' -> 0 ->> 'anotacao', 'Rever o checkout e o frete.', 'e se edita');

  v_r := public.concluir_aula(teste.valor('c9e_a1')::uuid);
  perform teste.igual((v_r ->> 'concluidas')::integer, 1, 'uma aula concluída');
  perform teste.igual(v_r -> 'certificado', 'null'::jsonb, 'sem certificado antes da última');
  perform public.concluir_aula(teste.valor('c9e_a1')::uuid);
  perform teste.igual((public.formacao('c9e-funil') ->> 'concluidas')::integer, 1, 'concluir de novo não conta duas vezes');

  v_r := public.concluir_aula(teste.valor('c9e_a2')::uuid);
  perform teste.igual((v_r ->> 'concluidas')::integer, 2, 'as duas concluídas');
  perform teste.igual((v_r ->> 'totalDeAulas')::integer, 2, 'de duas');
  perform teste.igual(((v_r -> 'certificado' ->> 'codigo') ~ '^TG-[2-9A-HJ-NP-Z]{8}$'), true, 'a última emite o certificado');
  perform teste.guarda('c9e_cert', v_r -> 'certificado' ->> 'codigo');
  v_r := public.concluir_aula(teste.valor('c9e_a2')::uuid);
  perform teste.igual(v_r -> 'certificado' ->> 'codigo', teste.valor('c9e_cert'), 'um certificado por formação');
  perform teste.igual(public.formacao('c9e-funil') -> 'certificado' ->> 'codigo', teste.valor('c9e_cert'), 'a formação mostra o certificado');
  perform teste.igual(public.meus_certificados() -> 0 ->> 'nome', 'Ana Conteúdo', 'no nome da pessoa');
  perform teste.igual((public.meus_certificados() -> 0 ->> 'cargaSeg')::integer, 1500, 'com a carga da formação');
  perform teste.igual(public.meus_certificados() -> 0 ->> 'formacao', 'c9e-funil', 'e o link da formação');
  perform teste.espera_erro(format($q$ insert into public.certificados (codigo, pessoa_id, nome_na_emissao, titulo_na_emissao, professor_na_emissao, carga_seg)
                                      values ('TG-ABCDEFGH', %L, 'x', 'x', 'x', 1) $q$, teste.id('ana.conteudo')), 'permission denied');
end $$;

-- Outra pessoa não vê o progresso, a anotação nem o certificado da Ana.
select teste.como('caio.conteudo');
do $$
begin
  perform teste.igual((public.formacao('c9e-funil') ->> 'concluidas')::integer, 0, 'o progresso é de cada pessoa');
  perform teste.igual(public.formacao('c9e-funil') -> 'aulas' -> 0 -> 'anotacao', 'null'::jsonb, 'a anotação também');
  perform teste.igual(public.formacao('c9e-funil') -> 'certificado', 'null'::jsonb, 'e o certificado');
  perform teste.igual((select count(*) from public.progresso_aulas where pessoa_id = teste.id('ana.conteudo'))::integer, 0, 'nem direto na tabela (RLS)');
  perform teste.igual((select count(*) from public.anotacoes where pessoa_id = teste.id('ana.conteudo'))::integer, 0, 'anotações (RLS)');
  perform teste.igual((select count(*) from public.certificados where pessoa_id = teste.id('ana.conteudo'))::integer, 0, 'certificados (RLS)');
  perform teste.igual(public.meus_certificados(), '[]'::jsonb, 'Caio não tem certificado');
  -- Mas valida o da Ana pelo código.
  perform teste.igual(public.validar_certificado(teste.valor('c9e_cert')) ->> 'nome', 'Ana Conteúdo', 'quem recebe o link valida');
end $$;

-- Apagar a anotação.
select teste.como('ana.conteudo');
select public.salvar_anotacao(teste.valor('c9e_a1')::uuid, '   ');
do $$
begin
  perform teste.igual(public.formacao('c9e-funil') -> 'aulas' -> 0 -> 'anotacao', 'null'::jsonb, 'texto vazio apaga a anotação');
end $$;

-- Sem nome no perfil, o certificado não sai com o e-mail (a validação é pública): a aula fica concluída, a tela pede o
-- nome e emite.
select teste.como('beto.conteudo');
select public.concluir_aula(teste.valor('c9e_a1')::uuid);
do $$
declare
  v jsonb;
begin
  perform teste.espera_erro(format($q$ select public.emitir_certificado(%L) $q$, teste.valor('c9e_f')), 'aulas_pendentes');
  v := public.concluir_aula(teste.valor('c9e_a2')::uuid);
  perform teste.igual((v ->> 'concluidas')::integer, 2, 'a última aula fica concluída');
  perform teste.igual(v -> 'certificado', 'null'::jsonb, 'sem nome, o certificado não sai');
  perform teste.igual((v ->> 'pedeNome')::boolean, true, 'e a tela pede o nome');
  perform teste.igual(public.meus_certificados(), '[]'::jsonb, 'nada emitido com o e-mail');
  perform teste.espera_erro(format($q$ select public.emitir_certificado(%L) $q$, teste.valor('c9e_f')), 'nome_obrigatorio');
  perform teste.espera_erro(format($q$ select public.emitir_certificado(%L, '   ') $q$, teste.valor('c9e_f')), 'dados_invalidos');
  perform teste.espera_erro($q$ select public.emitir_certificado(gen_random_uuid(), 'Beto') $q$, 'nao_encontrado');
  v := public.emitir_certificado(teste.valor('c9e_f')::uuid, '  Beto Conteúdo ');
  perform teste.igual(public.meus_certificados() -> 0 ->> 'nome', 'Beto Conteúdo', 'com o nome que a pessoa deu');
  perform teste.igual(public.meus_certificados() -> 0 ->> 'codigo', v ->> 'codigo', 'o código devolvido');
  perform teste.igual((select nome from public.pessoas where id = teste.id('beto.conteudo')), 'Beto Conteúdo', 'o nome fica no perfil');
  perform teste.igual(public.emitir_certificado(teste.valor('c9e_f')::uuid) ->> 'codigo', v ->> 'codigo', 'emitir de novo devolve o mesmo');
  perform teste.igual(((v ->> 'codigo') <> teste.valor('c9e_cert')), true, 'cada pessoa tem o próprio código');
  perform teste.igual((public.concluir_aula(teste.valor('c9e_a2')::uuid) ->> 'pedeNome')::boolean, false, 'com certificado, não pede mais o nome');
end $$;
-- Quem não terminou a formação não emite.
select teste.como('caio.conteudo');
do $$
begin
  perform teste.espera_erro(format($q$ select public.emitir_certificado(%L, 'Caio') $q$, teste.valor('c9e_f')), 'aulas_pendentes');
  perform teste.igual((select nome from public.pessoas where id = teste.id('caio.conteudo')), 'Caio Conteúdo', 'e o nome não muda');
end $$;
reset role;

-- O código é aleatório e no formato do certificado.
do $$
begin
  perform teste.igual((select count(distinct c) from (select interno.codigo_de_certificado() as c from generate_series(1, 500)) x
                       where c ~ '^TG-[2-9A-HJ-NP-Z]{8}$')::integer, 500, 'códigos sem repetir, no formato');
end $$;

-- ─── Validação pública ───────────────────────────────────────────────────────────────────────────────────────

set role anon;
do $$
declare
  v jsonb := public.validar_certificado(lower(teste.valor('c9e_cert')));
begin
  perform teste.igual(v ->> 'nome', 'Ana Conteúdo', 'sem login, o link mostra o nome');
  perform teste.igual(v ->> 'formacao', 'Funil do teste', 'a formação');
  perform teste.igual((v ->> 'cargaSeg')::integer, 1500, 'a carga');
  perform teste.igual(v ->> 'professor', 'William Brito', 'o professor');
  perform teste.igual(v ? 'emitidoEm', true, 'e a data');
  perform teste.igual(v ? 'email', false, 'nunca o e-mail');
  perform teste.igual(public.validar_certificado('TG-ZZZZZZZZ'), null::jsonb, 'código que não existe');
  perform teste.espera_erro($q$ select count(*) from public.certificados $q$, 'permission denied');
end $$;
reset role;

-- O certificado é retrato: mudar o título ou apagar a formação não muda o emitido.
set role service_role;
select teste.como_job();
do $$
begin
  perform public.conteudo_salvar_formacao(teste.valor('c9e_f')::uuid, 'c9e-funil', 'Funil do teste, revisto', '', 'Growth', 'Básico',
                                          'William Brito', '{}', true, 1, null);
  -- Publicada não fica sem aulas; rascunho pode.
  perform public.conteudo_publicar(teste.valor('c9e_r')::uuid, true, null);
  perform teste.espera_erro(format($q$ select public.conteudo_excluir_aula(%L, null) $q$, teste.valor('c9e_ra')), 'formacao_sem_aulas');
  perform public.conteudo_publicar(teste.valor('c9e_r')::uuid, false, null);
  perform public.conteudo_excluir_aula(teste.valor('c9e_ra')::uuid, null);
  perform teste.igual((public.conteudo_formacao(teste.valor('c9e_r')::uuid, null) ->> 'totalDeAulas')::integer, 0, 'a aula do rascunho foi apagada');
  perform public.conteudo_excluir_formacao(teste.valor('c9e_r')::uuid);
  perform teste.igual(public.conteudo_formacao(teste.valor('c9e_r')::uuid, null), null::jsonb, 'o rascunho foi apagado');
  perform teste.espera_erro(format($q$ select public.conteudo_excluir_formacao(%L) $q$, teste.valor('c9e_r')), 'nao_encontrado');
end $$;
reset role;

set role anon;
do $$
begin
  perform teste.igual(public.validar_certificado(teste.valor('c9e_cert')) ->> 'formacao', 'Funil do teste', 'o título do dia da emissão');
end $$;
reset role;

set role service_role;
select teste.como_job();
select public.conteudo_excluir_formacao(teste.valor('c9e_f')::uuid);
reset role;

set role anon;
do $$
begin
  perform teste.igual(public.validar_certificado(teste.valor('c9e_cert')) ->> 'nome', 'Ana Conteúdo', 'apagar a formação não apaga o certificado');
end $$;
reset role;

-- ─── A aula que faltava foi apagada: o certificado sai ───────────────────────────────────────────────────────

set role service_role;
select teste.como_job();
do $$
declare
  v_f uuid;
begin
  v_f := public.conteudo_salvar_formacao(null, 'c9e-revisao', 'Revisão do teste', '', 'Growth', 'Básico', 'William Brito', '{}', false, 3, null);
  perform teste.guarda('c9e_rev', v_f::text);
  perform teste.guarda('c9e_rev1', public.conteudo_salvar_aula(null, v_f, 'Único', 'primeira', 'Primeira', '', 60, 'https://vimeo.com/76979871', 1, null)::text);
  perform teste.guarda('c9e_rev2', public.conteudo_salvar_aula(null, v_f, 'Único', 'segunda', 'Segunda', '', 60, 'https://vimeo.com/76979872', 2, null)::text);
  perform public.conteudo_publicar(v_f, true, null);
end $$;
reset role;

set role authenticated;
select teste.como('caio.conteudo');
select public.concluir_aula(teste.valor('c9e_rev1')::uuid);
select teste.como('dora.conteudo');
select public.concluir_aula(teste.valor('c9e_rev1')::uuid);
reset role;

set role service_role;
select teste.como_job();
select public.conteudo_excluir_aula(teste.valor('c9e_rev2')::uuid, null);
reset role;

do $$
begin
  perform teste.igual((select count(*) from public.certificados where pessoa_id = teste.id('caio.conteudo') and formacao_id = teste.valor('c9e_rev')::uuid)::integer, 1,
    'quem tinha concluído as outras ganha o certificado');
  perform teste.igual((select count(*) from public.notificacoes where pessoa_id = teste.id('caio.conteudo') and chave like 'certificado:%'
                       and link = '/learn/c9e-revisao')::integer, 1, 'com o aviso no sino');
  perform teste.igual((select count(*) from public.certificados where pessoa_id = teste.id('dora.conteudo'))::integer, 0, 'sem nome, não sai com o e-mail');
end $$;

set role authenticated;
select teste.como('dora.conteudo');
do $$
begin
  perform teste.igual((public.formacao('c9e-revisao') ->> 'concluidas')::integer, 1, 'a formação aparece concluída');
  perform teste.igual(public.formacao('c9e-revisao') -> 'certificado', 'null'::jsonb, 'ainda sem certificado');
  perform teste.igual(public.emitir_certificado(teste.valor('c9e_rev')::uuid, 'Dora Conteúdo') ? 'codigo', true, 'a pessoa emite pela tela');
  perform teste.igual(public.formacao('c9e-revisao') -> 'certificado' ? 'codigo', true, 'e a formação mostra o certificado');
end $$;
reset role;

-- ─── Processos: o que a pessoa baixou ────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('ana.conteudo');
do $$
begin
  perform public.registrar_download('playbook-c9e');
  perform public.registrar_download('playbook-c9e');
  perform teste.igual((public.materiais_baixados() -> 0 ->> 'vezes')::integer, 2, 'o download fica com a pessoa, contado');
  perform teste.igual(public.materiais_baixados() -> 0 ->> 'material', 'playbook-c9e', 'pelo id do material');
  perform teste.espera_erro($q$ select public.registrar_download('../etc/passwd') $q$, 'dados_invalidos');
end $$;
select teste.como('caio.conteudo');
do $$
begin
  perform teste.igual(public.materiais_baixados(), '[]'::jsonb, 'o de outra pessoa não aparece');
  perform teste.igual((select count(*) from public.downloads_de_material where pessoa_id = teste.id('ana.conteudo'))::integer, 0, 'nem na tabela (RLS)');
end $$;
reset role;

-- ─── Serviços: pedidos da empresa ────────────────────────────────────────────────────────────────────────────

set role authenticated;
select teste.como('ana.conteudo');
do $$
declare
  v jsonb;
begin
  v := public.pedir_servico(teste.valor('c9e_empresa')::uuid, 'auditoria', '  Revisar a conta da Meta Ads.  ', 'ana@exemplo.com');
  perform teste.guarda('c9e_pedido', v ->> 'id');
  perform teste.igual(v ->> 'status', 'em_analise', 'o pedido nasce em análise');
  perform teste.igual(v ->> 'necessidade', 'Revisar a conta da Meta Ads.', 'sem espaços nas pontas');
  perform teste.igual(v ->> 'empresa', 'Empresa do Conteúdo', 'com o nome da empresa para o e-mail');
  perform teste.igual(v ->> 'pessoa', 'Ana Conteúdo', 'e de quem pediu');
  perform teste.espera_erro(format($q$ select public.pedir_servico(%L, 'auditoria', 'De novo', null) $q$, teste.valor('c9e_empresa')), 'pedido_pendente');
  perform teste.espera_erro(format($q$ select public.pedir_servico(%L, 'auditoria-2', '   ', null) $q$, teste.valor('c9e_empresa')), 'dados_invalidos');
  perform teste.espera_erro(format($q$ select public.pedir_servico(%L, 'Auditoria!', 'x', null) $q$, teste.valor('c9e_empresa')), 'dados_invalidos');
end $$;
select public.pedir_servico(teste.valor('c9e_empresa')::uuid, 'consultoria', 'Quero crescer com método.', null);
do $$
begin
  perform teste.igual(jsonb_array_length(public.pedidos_de_servico_da_empresa(teste.valor('c9e_empresa')::uuid)), 2, 'a empresa vê os pedidos');
  perform teste.igual(public.pedidos_de_servico_da_empresa(teste.valor('c9e_empresa')::uuid) -> 0 ->> 'servico', 'consultoria', 'do mais novo para o mais antigo');
  perform teste.igual((select count(*) from public.eventos where empresa_id = teste.valor('c9e_empresa')::uuid and tipo = 'servico.pedido')::integer, 2,
    'cada pedido fica no registro da empresa');
  perform teste.espera_erro($q$ insert into public.pedidos_de_servico (empresa_id, servico, necessidade) values (gen_random_uuid(), 'x', 'x') $q$, 'permission denied');
end $$;
select teste.como('caio.conteudo');
do $$
begin
  perform teste.espera_erro(format($q$ select public.pedir_servico(%L, 'auditoria-3', 'x', null) $q$, teste.valor('c9e_empresa')), 'sem_permissao');
  perform teste.espera_erro(format($q$ select public.pedidos_de_servico_da_empresa(%L) $q$, teste.valor('c9e_empresa')), 'sem_permissao');
  perform teste.igual((select count(*) from public.pedidos_de_servico where empresa_id = teste.valor('c9e_empresa')::uuid)::integer, 0, 'nem na tabela (RLS)');
end $$;
reset role;

-- O time anda com o pedido no SQL Editor; quem pediu recebe o aviso e pode pedir o mesmo serviço de novo.
select interno.andar_pedido_de_servico(teste.valor('c9e_pedido')::uuid, 'proposta_enviada');
do $$
begin
  perform teste.igual((select count(*) from public.notificacoes
                       where pessoa_id = teste.id('ana.conteudo') and chave = 'servico:' || teste.valor('c9e_pedido') || ':proposta_enviada')::integer, 1,
    'quem pediu é avisado da proposta');
  perform teste.espera_erro(format($q$ select interno.andar_pedido_de_servico(%L, 'perdido') $q$, teste.valor('c9e_pedido')), 'dados_invalidos');
end $$;
set role authenticated;
select teste.como('ana.conteudo');
do $$
begin
  perform teste.igual((select x ->> 'status' from jsonb_array_elements(public.pedidos_de_servico_da_empresa(teste.valor('c9e_empresa')::uuid)) x
                       where x ->> 'id' = teste.valor('c9e_pedido')), 'proposta_enviada', 'a empresa vê o andamento');
  perform public.pedir_servico(teste.valor('c9e_empresa')::uuid, 'auditoria', 'Outra conta.', null);
end $$;
reset role;

\echo 'conteúdo: todos os testes passaram'
