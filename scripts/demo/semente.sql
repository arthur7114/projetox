-- A semente da conta de demonstração (PD-231 · docs/superpowers/specs/2026-11-05-conta-demo-design.md).
--
-- Uma empresa inventada de casa e decoração (Brisa Home) com 13 meses de dado que terminam hoje (Brasília). Roda com
-- a chave secreta (psql no banco ou execute_sql do Supabase), sempre inteira: apaga a empresa da demonstração e
-- recria, com o mesmo id, então rodar de novo na manhã da gravação desloca tudo para o novo hoje. O dado sai de
-- generate_series com ruído determinístico (hashtext): a mesma data dá os mesmos números.
--
-- Parâmetro: o e-mail da pessoa da demonstração, já criada no Auth pelo scripts/demo/demo.ts:
--   select set_config('demo.email', 'quem@exemplo.com', false);
-- (o demo.ts põe essa linha no topo). As 3 pessoas da equipe são o mesmo e-mail com +ana, +lucas e +marina.

\set ON_ERROR_STOP 1
set client_min_messages = warning;
begin;

-- ─── Ajudantes (só nesta sessão) ─────────────────────────────────────────────────────────────────────────────

-- Um número entre 0 e 1, sempre o mesmo para o mesmo texto.
create or replace function pg_temp.r(p text) returns numeric language sql immutable as $$
  select ((hashtext(p)::bigint & 2147483647) % 1000003)::numeric / 1000003
$$;

-- Arredonda sorteando: 2,3 vira 2 em 70% dos dias e 3 em 30%, e a soma do ano fica certa.
create or replace function pg_temp.sorteia(p_x numeric, p_chave text) returns integer language sql immutable as $$
  select greatest(0, floor(p_x + pg_temp.r(p_chave || ':s'))::integer)
$$;

-- O e-mail da equipe: o da demonstração com +nome antes do @.
create or replace function pg_temp.mais(p_email text, p_nome text) returns text language sql immutable as $$
  select split_part(p_email, '@', 1) || '+' || p_nome || '@' || split_part(p_email, '@', 2)
$$;

create or replace function pg_temp.hoje() returns date language sql stable as $$
  select (now() at time zone 'America/Sao_Paulo')::date
$$;

-- Se a campanha roda no dia: sempre, ou na janela da data (Coleção Verão, Black Friday, Natal, Dia das Mães).
create or replace function pg_temp.ativa(p_janela text, d date) returns boolean language sql immutable as $$
  select case p_janela
    when 'verao' then extract(month from d) in (10, 11, 12, 1, 2)
    when 'bf' then extract(month from d) = 11 and extract(day from d) between 10 and 30
    when 'natal' then extract(month from d) = 12 and extract(day from d) <= 23
    when 'maes' then (extract(month from d) = 4 and extract(day from d) >= 20) or (extract(month from d) = 5 and extract(day from d) <= 11)
    else true
  end
$$;

create or replace function pg_temp.empresa() returns uuid language sql stable as $$
  select 'b415a000-0000-4000-8000-00000000d3e0'::uuid
$$;

create or replace function pg_temp.pessoa(p_nome text default null) returns uuid language sql stable as $$
  select id from public.pessoas
  where lower(email) = lower(case when p_nome is null then current_setting('demo.email') else pg_temp.mais(current_setting('demo.email'), p_nome) end)
$$;

-- Quanto a sazonalidade puxa o dia (Black Friday, Natal, janeiro fraco, Dia das Mães).
create or replace function pg_temp.sazonal(d date) returns numeric language sql immutable as $$
  select case
    when extract(month from d) = 11 and extract(day from d) between 20 and 30 then 2.4
    when extract(month from d) = 11 and extract(day from d) between 10 and 19 then 1.3
    when extract(month from d) = 12 and extract(day from d) <= 20 then 1.6
    when extract(month from d) = 12 then 0.9
    when extract(month from d) = 1 then 0.72
    when extract(month from d) = 5 and extract(day from d) <= 12 then 1.35
    when extract(month from d) = 2 then 0.85
    else 1
  end * case extract(isodow from d) when 6 then 0.9 when 7 then 1.08 else 1 end
$$;

-- ## conta ────────────────────────────────────────────────────────────────────────────────────────────────────

do $$
declare
  v_pessoa uuid := pg_temp.pessoa();
  v_espaco uuid;
  v_empresa uuid := pg_temp.empresa();
begin
  if v_pessoa is null then
    raise exception 'a pessoa da demonstração (%) não existe no Auth: rode npm run demo:criar', current_setting('demo.email');
  end if;
  if exists (select 1 from public.empresas where id = v_empresa and not demonstracao) then
    raise exception 'o id da demonstração está numa empresa comum: nada foi mudado';
  end if;

  -- O espaço da pessoa da demonstração (o mesmo de antes, se houver).
  select id into v_espaco from public.espacos where criado_por = v_pessoa order by criado_em limit 1;
  if v_espaco is null then
    insert into public.espacos (nome, criado_por) values ('Brisa Home', v_pessoa) returning id into v_espaco;
  end if;

  -- Os globais da semente (anunciantes demo_*) e a empresa inteira saem; o resto vai junto pelo cascade.
  delete from public.notificacoes where empresa_id = v_empresa;
  delete from public.empresas where id = v_empresa;

  insert into public.empresas (id, espaco_id, nome, segmento, site, descricao, ofertas, publico, objetivos, vocabulario,
    vocabulario_automatico, demonstracao, criado_em)
  values (v_empresa, v_espaco, 'Brisa Home', 'Casa e decoração', 'brisahome.com.br',
    'E-commerce de móveis e decoração com design autoral e produção própria em Santa Catarina. Vende pelo site, com entrega para todo o Brasil e montagem nas capitais do Sul e do Sudeste.',
    'Sofás, poltronas, mesas de jantar, aparadores, luminárias, tapetes e acessórios. Ticket médio perto de R$ 280; os sofás e as mesas puxam a receita, os acessórios puxam a recompra.',
    'Mulheres e casais de 25 a 44 anos, classes A e B, que estão montando ou renovando a casa e compram pelo celular depois de pesquisar no Instagram e no Google.',
    'Crescer a receita do site 40% no ano com ROAS acima de 3,4 na Meta Ads, e chegar a 35% de recompra com os acessórios.',
    'venda', false, true, now() - interval '14 months');

  insert into public.membros (empresa_id, pessoa_id, perfil)
  select v_empresa, p.id, x.perfil::public.perfil
  from (values (null, 'administrador'), ('ana', 'administrador'), ('lucas', 'membro'), ('marina', 'membro')) as x(nome, perfil)
  join public.pessoas p on p.id = pg_temp.pessoa(x.nome);

  insert into public.dossies (empresa_id, marca, dominio, tipo_de_negocio, idioma, local, topicos, vantagem, origem, atualizado_por)
  values (v_empresa, 'Brisa Home', 'brisahome.com.br', 'ecommerce', 'pt-BR', 'Brasil',
    array['sofás', 'poltronas', 'mesas de jantar', 'luminárias', 'tapetes', 'decoração de sala', 'móveis de madeira', 'design autoral'],
    'Design próprio com madeira certificada, entrega em até 10 dias úteis e 100 dias para devolver. Preço de loja de departamento com acabamento de loja de design.',
    'manual', v_pessoa);

  perform set_config('demo.espaco', v_espaco::text, false);
end $$;

-- ## meta ─────────────────────────────────────────────────────────────────────────────────────────────────────
-- A conta de anúncios, as 7 campanhas, 2 conjuntos em cada e 2 ou 3 anúncios por conjunto.

create temporary table demo_campanhas (id text, nome text, base numeric, roas numeric, janela text, conjuntos text[], publicos text[]) on commit drop;
insert into demo_campanhas values
  ('120210000000000101', '[VENDAS] Prospecção · Lookalike compradores', 820, 0.92, 'sempre',
    array['Lookalike 1% compradores 180d', 'Lookalike 3% compradores 180d'], array['lal', 'lal']),
  ('120210000000000102', '[VENDAS] Remarketing · Catálogo', 520, 1.55, 'sempre',
    array['Viu produto 14d', 'Carrinho abandonado 7d'], array['rmk', 'rmk']),
  ('120210000000000103', '[VENDAS] Prospecção · Interesses decoração', 640, 0.86, 'sempre',
    array['Decoração e design · 25-44', 'Amplo · Advantage+'], array['int', 'amplo']),
  ('120210000000000104', '[VENDAS] Coleção Verão', 460, 1.02, 'verao',
    array['Amplo · Coleção Verão', 'Lookalike visitantes 30d'], array['amplo', 'lal']),
  ('120210000000000105', '[VENDAS] Black Friday', 1350, 1.18, 'bf',
    array['Compradores e visitantes 180d', 'Amplo · Black Friday'], array['rmk', 'amplo']),
  ('120210000000000106', '[VENDAS] Natal', 900, 1.08, 'natal',
    array['Presentes · Interesses', 'Remarketing 30d'], array['int', 'rmk']),
  ('120210000000000107', '[VENDAS] Dia das Mães', 700, 1.04, 'maes',
    array['Presentes para mãe · 25-54', 'Lookalike compradores'], array['int', 'lal']);

-- Os produtos dos anúncios e as fotos (Unsplash, licença de uso comercial livre).
create temporary table demo_produtos (i integer, nome text, foto text, titulo text, texto text) on commit drop;
insert into demo_produtos values
  (0, 'Sofá Lina', '1555041469-a586c61ea9bc', 'Sofá Lina 3 lugares', 'Linho, pés de madeira maciça e 100 dias para devolver. Frete grátis para o Sul e o Sudeste.'),
  (1, 'Poltrona Ravi', '1567016432779-094069958ea5', 'Poltrona Ravi', 'A poltrona que virou a mais pedida do ano. Em 6 cores, pronta para entrega.'),
  (2, 'Sala completa', '1586023492125-27b2c045efd7', 'Monte a sala em um clique', 'Sofá, tapete e luminária que combinam. Compre o conjunto e ganhe 10% de desconto.'),
  (3, 'Sofá Mar', '1493663284031-b7e3aefcae8e', 'Sofá Mar retrátil', 'Retrátil e reclinável, com tecido que não mancha. Em até 10x sem juros.'),
  (4, 'Cadeira Ondas', '1538688525198-9b88f6f53126', 'Cadeira Ondas', 'Design autoral em madeira certificada. Conjunto de 4 com desconto.'),
  (5, 'Living Brisa', '1556228453-efd6c1ff04f6', 'Coleção Brisa', 'Tons claros, madeira e linho: a coleção que deixa a casa leve.'),
  (6, 'Cama Nuvem', '1505693416388-ac5ce068fe85', 'Cama Nuvem', 'Cabeceira estofada e base em madeira. Montagem grátis nas capitais.'),
  (7, 'Sofá Duna', '1540574163026-643ea20ade25', 'Sofá Duna', 'Assento fundo, almofadas soltas e 5 anos de garantia na estrutura.'),
  (8, 'Aparador Leve', '1550581190-9c1c48d21d6c', 'Aparador Leve', 'Freijó e laca, para a entrada ou a sala de jantar. Pronta entrega.'),
  (9, 'Sala Terra', '1484101403633-562f891dc89a', 'Coleção Terra', 'Tons terrosos e texturas naturais para a sala de estar.'),
  (10, 'Luminária Sol', '1507089947368-19c1da9775ae', 'Luminária Sol', 'Luz quente e cúpula de linho. A peça que muda a sala à noite.'),
  (11, 'Estante Lua', '1513694203232-719a280e022f', 'Estante Lua', 'Modular, em madeira maciça, para livros e plantas.'),
  (12, 'Apartamento pronto', '1522708323590-d24dbb6b0267', 'Do apartamento vazio ao lar', 'Tudo para a sala em uma entrega. Parcele em 10x.'),
  (13, 'Tapete Areia', '1616486338812-3dadae4b4ace', 'Tapete Areia', 'Feito à mão, em algodão e juta. Lava na máquina.'),
  (14, 'Mesa Tora', '1618220179428-22790b461013', 'Mesa de jantar Tora', 'Tampo maciço para 6 lugares. Entrega em até 10 dias úteis.'),
  (15, 'Sala Brisa', '1600210492486-724fe5c67fb0', 'Sala Brisa', 'A sala do nosso estúdio, peça por peça, no site.');


do $$
declare
  v_hoje date := pg_temp.hoje();
  v_con uuid;
begin
  insert into public.conexoes (empresa_id, fonte, estado, conta_id, conta_nome, moeda, fuso, conectada_por, conectada_em,
    historico_desde, sincronizada_ate, ultima_sincronizacao_em, proxima_sincronizacao_em, revisada_em)
  values (pg_temp.empresa(), 'meta_ads', 'ativa', 'act_900000000000001', 'Brisa Home', 'BRL', 'America/Sao_Paulo', pg_temp.pessoa(),
    now() - interval '13 months', (v_hoje - interval '13 months')::date, v_hoje, now() - interval '20 minutes', null, null)
  returning id into v_con;
  perform set_config('demo.meta', v_con::text, false);
end $$;

-- Campanhas (a ordem decide o desenho dos anúncios).
insert into public.midia_entidades (conexao_id, conta_id, nivel, id_externo, pai_externo, nome, status, objetivo, orcamento_diario)
select current_setting('demo.meta')::uuid, 'act_900000000000001', 'campanha', c.id, null, c.nome,
  case when pg_temp.ativa(c.janela, pg_temp.hoje()) then 'ACTIVE' else 'PAUSED' end, 'OUTCOME_SALES', c.base
from demo_campanhas c;

-- Conjuntos: 2 por campanha, otimizando compra, com o público do tipo.
create temporary table demo_conjuntos on commit drop as
select c.id as campanha_id, c.id || '0' || k as id, c.conjuntos[k] as nome, c.publicos[k] as tipo,
  case when k = 1 then 0.56 else 0.44 end as parte, c.janela, row_number() over (order by c.id, k) as n,
  case when c.id in ('120210000000000101', '120210000000000102', '120210000000000103') then 3 else 2 end as anuncios
from demo_campanhas c cross join generate_series(1, 2) k;

insert into public.midia_entidades (conexao_id, conta_id, nivel, id_externo, pai_externo, nome, status, objetivo, publico)
select current_setting('demo.meta')::uuid, 'act_900000000000001', 'conjunto', j.id, j.campanha_id, j.nome,
  case when pg_temp.ativa(j.janela, pg_temp.hoje()) then 'ACTIVE' else 'PAUSED' end, 'OFFSITE_CONVERSIONS:PURCHASE',
  jsonb_build_object(
    'idadeMin', case j.tipo when 'amplo' then 18 else 25 end,
    'idadeMax', case j.tipo when 'amplo' then 65 when 'int' then 44 else 54 end,
    'generos', '[]'::jsonb,
    'locais', '["Brasil"]'::jsonb,
    'audiencias', case j.tipo
      when 'lal' then '[{"id":"238001","nome":"Lookalike (BR, 1%) · Compradores 180 dias"}]'::jsonb
      when 'rmk' then '[{"id":"238002","nome":"Visitantes do site 30 dias"},{"id":"238003","nome":"Adicionou ao carrinho 7 dias"}]'::jsonb
      else '[]'::jsonb end,
    'excluidas', case when j.tipo in ('lal', 'int', 'amplo') then '[{"id":"238004","nome":"Compradores 180 dias"}]'::jsonb else '[]'::jsonb end,
    'interesses', case j.tipo
      when 'int' then '[{"id":"6003","nome":"Decoração de interiores"},{"id":"6004","nome":"Design de interiores"},{"id":"6005","nome":"Móveis"},{"id":"6006","nome":"Arquitetura"}]'::jsonb
      else '[]'::jsonb end,
    'advantage', j.tipo = 'amplo')
from demo_conjuntos j;

-- Anúncios: 2 ou 3 por conjunto, cada um com um produto e a foto dele.
create temporary table demo_anuncios on commit drop as
select j.campanha_id, j.id as conjunto_id, j.id || a as id, j.parte, j.janela,
  p.nome as produto, p.foto, p.titulo, p.texto,
  case when (j.n + a) % 7 = 0 then 'video' when (j.n + a) % 11 = 0 then 'carrossel' else 'imagem' end as formato,
  (0.6 + 0.8 * pg_temp.r(j.id || a)) as peso,
  -- Cada anúncio vende melhor ou pior que a média da campanha, sempre igual (Melhores criativos e a avaliação).
  (0.68 + 0.7 * pg_temp.r(j.id || a || 'q')) as qualidade
from demo_conjuntos j
cross join generate_series(1, 3) a
join demo_produtos p on p.i = (j.n * 5 + a * 3) % 16
where a <= j.anuncios;

-- A parte de cada anúncio no conjunto (o peso normalizado).
update demo_anuncios x set peso = x.peso / s.total
from (select conjunto_id, sum(peso) as total from demo_anuncios group by conjunto_id) s where s.conjunto_id = x.conjunto_id;

insert into public.midia_entidades (conexao_id, conta_id, nivel, id_externo, pai_externo, nome, status, criativo,
  criativo_meta_id, miniatura_url, miniatura_formato, miniatura_em)
select current_setting('demo.meta')::uuid, 'act_900000000000001', 'anuncio', a.id, a.conjunto_id,
  a.produto || ' · ' || case a.formato when 'video' then 'vídeo' when 'carrossel' then 'carrossel' else 'foto' end,
  case when pg_temp.ativa(a.janela, pg_temp.hoje()) then 'ACTIVE' else 'PAUSED' end,
  jsonb_build_object('titulo', a.titulo, 'texto', a.texto, 'chamada', 'Comprar agora'),
  'cr_' || a.id, 'https://images.unsplash.com/photo-' || a.foto || '?w=720&q=80', a.formato, now()
from demo_anuncios a;

-- ## midia_dias ───────────────────────────────────────────────────────────────────────────────────────────────
-- Por anúncio e dia, de 13 meses atrás até hoje (hoje pela parte do dia que passou). ROAS da conta subindo de 2,4
-- para 3,6 no ano. A história dos últimos 7 dias: a Prospecção · Interesses perde 26% das compras com o mesmo
-- investimento (CPA +35%) e o Remarketing ganha 28%.

create temporary table demo_dias on commit drop as
select x.*,
  pg_temp.sorteia(x.inv * x.roas / x.ticket, x.chave) as compras,
  round(x.inv / x.cpm * 1000)::bigint as imp
from (
  select a.campanha_id, a.conjunto_id, a.id as anuncio_id, d::date as dia, a.id || ':' || d::date as chave,
    round(c.base * a.parte * a.peso * pg_temp.sazonal(d::date)
      * (0.8 + 0.4 * ((d::date - h.inicio)::numeric / (h.hoje - h.inicio)))
      * (0.82 + 0.36 * pg_temp.r(a.id || d::date || 'i'))
      * case when d::date = h.hoje then h.parcial else 1 end, 2) as inv,
    (2.35 + 1.25 * ((d::date - h.inicio)::numeric / (h.hoje - h.inicio))) * c.roas * a.qualidade
      * (0.72 + 0.56 * pg_temp.r(a.id || d::date || 'r'))
      * case
          when c.id = '120210000000000103' and d::date >= h.hoje - 7 then 0.74
          when c.id = '120210000000000102' and d::date >= h.hoje - 7 then 1.28
          else 1 end as roas,
    255 + 50 * pg_temp.r(a.id || d::date || 't') as ticket,
    24 * (0.85 + 0.3 * pg_temp.r(a.id || d::date || 'm')) * case when pg_temp.sazonal(d::date) > 2 then 1.3 else 1 end as cpm
  from demo_anuncios a
  join demo_campanhas c on c.id = a.campanha_id
  cross join (select pg_temp.hoje() as hoje, (pg_temp.hoje() - interval '13 months')::date as inicio,
                greatest(0.15, extract(hour from now() at time zone 'America/Sao_Paulo')::numeric / 24) as parcial) h
  cross join generate_series(h.inicio, h.hoje, interval '1 day') d
  where pg_temp.ativa(a.janela, d::date)
) x;

alter table demo_dias add column cli bigint, add column link bigint, add column lpv bigint, add column vc bigint,
  add column atc bigint, add column ic bigint, add column api bigint;
update demo_dias set cli = round(imp * (0.011 + 0.008 * pg_temp.r(chave || 'c')));
update demo_dias set link = round(cli * 0.82);
update demo_dias set lpv = round(link * 0.78),
  atc = round(compras * (3.4 + 1.8 * pg_temp.r(chave || 'a'))),
  ic = round(compras * (1.9 + 0.6 * pg_temp.r(chave || 'k'))),
  api = round(compras * (1.3 + 0.3 * pg_temp.r(chave || 'p')));
update demo_dias set vc = greatest(round(lpv * 0.72), atc + compras);

insert into public.midia_dias (conexao_id, conta_id, campanha_id, conjunto_id, anuncio_id, dia, investimento, impressoes,
  cliques, cliques_no_link, acoes, valores)
select current_setting('demo.meta')::uuid, 'act_900000000000001', campanha_id, conjunto_id, anuncio_id, dia,
  inv, imp, cli, link,
  jsonb_build_object('link_click', link, 'landing_page_view', lpv, 'omni_view_content', vc, 'omni_add_to_cart', atc,
    'omni_initiated_checkout', ic, 'omni_add_payment_info', api, 'omni_purchase', compras),
  jsonb_build_object('omni_purchase', round(compras * ticket, 2))
from demo_dias;

-- Público por idade e gênero nos últimos 90 dias (Criativos e Públicos).
insert into public.midia_publico_dias (conexao_id, conta_id, campanha_id, conjunto_id, anuncio_id, dia, idade, genero,
  investimento, impressoes, cliques, acoes)
select d.conexao_id, d.conta_id, d.campanha_id, d.conjunto_id, d.anuncio_id, d.dia, f.idade, g.genero,
  round(d.investimento * f.peso * g.peso, 2),
  round(d.impressoes * f.peso * g.peso)::bigint,
  round(d.cliques * f.peso * g.peso)::bigint,
  jsonb_build_object('omni_purchase', pg_temp.sorteia((d.acoes ->> 'omni_purchase')::numeric * f.peso * g.peso * f.conv * g.conv,
    d.anuncio_id || d.dia || f.idade || g.genero))
from public.midia_dias d
cross join (values ('18-24', 0.08, 0.6), ('25-34', 0.36, 1.15), ('35-44', 0.30, 1.2), ('45-54', 0.15, 0.85),
                   ('55-64', 0.07, 0.6), ('65+', 0.04, 0.4)) f(idade, peso, conv)
cross join (values ('female', 0.68, 1.08), ('male', 0.30, 0.85), ('unknown', 0.02, 0.5)) g(genero, peso, conv)
where d.conexao_id = current_setting('demo.meta')::uuid and d.dia >= pg_temp.hoje() - 90;

-- ## metas ────────────────────────────────────────────────────────────────────────────────────────────────────
-- Mês atual: ROAS (a principal) batendo, compras no ritmo, investimento a 74% do ritmo do orçamento (oportunidade
-- de investir mais, porque o ROAS está acima da meta) e CPA 20% acima do teto nos últimos 7 dias (em risco).
-- Mês anterior: todas batidas.

do $$
declare
  v_empresa uuid := pg_temp.empresa();
  v_con uuid := current_setting('demo.meta')::uuid;
  v_ontem date := pg_temp.hoje() - 1;
  v_mes date := date_trunc('month', pg_temp.hoje())::date;
  v_ant date := (date_trunc('month', pg_temp.hoje()) - interval '1 month')::date;
  v_dias integer := extract(day from date_trunc('month', pg_temp.hoje()) + interval '1 month' - interval '1 day')::integer;
  v_dec integer := pg_temp.hoje() - 1 - date_trunc('month', pg_temp.hoje())::date + 1;
  v_inv numeric; v_val numeric; v_res numeric;
  v_inv7 numeric; v_res7 numeric;
  p_inv numeric; p_val numeric; p_res numeric;
  v_roas numeric;
begin
  select coalesce(sum(investimento), 0), coalesce(sum((valores ->> 'omni_purchase')::numeric), 0), coalesce(sum((acoes ->> 'omni_purchase')::numeric), 0)
    into v_inv, v_val, v_res from public.midia_dias where conexao_id = v_con and dia between v_mes and v_ontem;
  select coalesce(sum(investimento), 0), coalesce(sum((acoes ->> 'omni_purchase')::numeric), 0)
    into v_inv7, v_res7 from public.midia_dias where conexao_id = v_con and dia between v_ontem - 6 and v_ontem;
  select sum(investimento), sum((valores ->> 'omni_purchase')::numeric), sum((acoes ->> 'omni_purchase')::numeric)
    into p_inv, p_val, p_res from public.midia_dias where conexao_id = v_con and dia >= v_ant and dia < v_mes;
  v_roas := case when v_inv > 0 then floor(v_val / v_inv * 0.95 * 10) / 10 else floor(p_val / p_inv * 10) / 10 end;

  insert into public.metas (empresa_id, metrica, mes, alvo, principal, criada_por, criada_em) values
    (v_empresa, 'roas', v_mes, v_roas, true, pg_temp.pessoa(), v_mes),
    (v_empresa, 'spend', v_mes, round(case when v_dec >= 3 then v_inv / v_dec * v_dias / 0.74 else p_inv * 1.15 end, -3), false, pg_temp.pessoa('ana'), v_mes),
    (v_empresa, 'cpl', v_mes, round(case when v_res7 > 0 then v_inv7 / v_res7 / 1.2 else p_inv / p_res end), false, pg_temp.pessoa('ana'), v_mes),
    (v_empresa, 'leads', v_mes, round(case when v_dec >= 3 then v_res / v_dec * v_dias else p_res * 1.05 end, -1), false, pg_temp.pessoa(), v_mes),
    (v_empresa, 'roas', v_ant, floor(p_val / p_inv * 0.93 * 10) / 10, true, pg_temp.pessoa(), v_ant),
    (v_empresa, 'spend', v_ant, round(p_inv * 1.02, -3), false, pg_temp.pessoa('ana'), v_ant),
    (v_empresa, 'cpl', v_ant, round(p_inv / p_res * 1.08), false, pg_temp.pessoa('ana'), v_ant),
    (v_empresa, 'leads', v_ant, round(p_res * 0.95, -1), false, pg_temp.pessoa(), v_ant);

  -- Dados da empresa: a métrica própria, a meta por recorte, o padrão de nomes e o resultado das campanhas de venda.
  insert into public.metricas_da_empresa (empresa_id, nome, a, operacao, b, unidade, maior_melhor, criada_por)
  values (v_empresa, 'Ticket médio', 'receita', 'dividir', 'resultados', 'brl', true, pg_temp.pessoa('lucas'));
  insert into public.metas_por_recorte (empresa_id, mes, metrica, recorte_tipo, alvo, criada_por)
  values (v_empresa, v_mes, 'roas', 'vendas', v_roas, pg_temp.pessoa('ana'));
  insert into public.padroes_de_nomes (empresa_id, separador, posicao, termos, atualizado_por)
  values (v_empresa, ' ', 1, '{"[vendas]": "vendas", "[leads]": "leads", "[trafego]": "trafego"}'::jsonb, pg_temp.pessoa('ana'));
  insert into public.resultado_por_tipo (empresa_id, tipo, evento, atualizado_por) values (v_empresa, 'vendas', 'compra', pg_temp.pessoa('ana'));
end $$;


-- Formatos em português (o banco roda com locale C).
create or replace function pg_temp.brl(p numeric) returns text language sql immutable as $$
  select 'R$ ' || case when abs(p) < 1000
    then replace(to_char(p, 'FM990.00'), '.', ',')
    else replace(to_char(round(p), 'FM999,999,990'), ',', '.') end
$$;
create or replace function pg_temp.num(p numeric) returns text language sql immutable as $$
  select replace(to_char(round(p), 'FM999,999,990'), ',', '.')
$$;
create or replace function pg_temp.x(p numeric) returns text language sql immutable as $$
  select replace(to_char(p, 'FM990.0'), '.', ',') || 'x'
$$;
create or replace function pg_temp.pct(p numeric) returns text language sql immutable as $$
  select case when p >= 0 then '+' else '−' end || round(abs(p) * 100)::text || '%'
$$;
create or replace function pg_temp.dm(d date) returns text language sql immutable as $$
  select to_char(d, 'DD/MM')
$$;

-- As somas de um período, por campanha ou da conta toda (campanha nula).
create or replace function pg_temp.somas(p_de date, p_ate date, p_campanha text default null)
returns table (inv numeric, receita numeric, compras numeric, imp numeric, cli numeric) language sql stable as $$
  select coalesce(sum(investimento), 0), coalesce(sum((valores ->> 'omni_purchase')::numeric), 0),
    coalesce(sum((acoes ->> 'omni_purchase')::numeric), 0), coalesce(sum(impressoes), 0), coalesce(sum(cliques), 0)
  from public.midia_dias
  where conexao_id = current_setting('demo.meta')::uuid and dia between p_de and p_ate
    and (p_campanha is null or campanha_id = p_campanha)
$$;

-- ## achados ──────────────────────────────────────────────────────────────────────────────────────────────────
-- A detecção de verdade sobre os dados acima; depois, a leitura de cada um (escrita aqui, para o job não chamar a IA),
-- um já visto e a decisão do mês passado que deu certo.

select interno.detectar(pg_temp.empresa());

update public.achados a set leitura = jsonb_build_object(
    'interpretacao', format('As compras da Prospecção por interesses caíram de %s para %s na semana, com o investimento quase igual. A queda está nos 3 anúncios do conjunto Decoração e design.',
      pg_temp.num((a.evidencia ->> 'referencia')::numeric), pg_temp.num((a.evidencia ->> 'atual')::numeric)),
    'hipotese', 'Os criativos do conjunto estão no ar há mais de 60 dias e o público de interesses é pequeno: a mesma pessoa vê o anúncio muitas vezes e para de clicar.',
    'recomendacao', 'Trocar os 3 criativos do conjunto Decoração e design por peças da Coleção Brisa e acompanhar as compras por 7 dias antes de mexer na verba.'),
  leitura_em = now()
where a.empresa_id = pg_temp.empresa() and a.regra = 'D1' and a.metrica = 'leads';

update public.achados a set leitura = jsonb_build_object(
    'interpretacao', format('O ROAS da Prospecção por interesses foi de %s para %s em 7 dias. Cada real investido ali voltou menos que no resto da conta.',
      pg_temp.x((a.evidencia ->> 'referencia')::numeric), pg_temp.x((a.evidencia ->> 'atual')::numeric)),
    'hipotese', 'O ticket se manteve, então a queda vem de menos compras, não de compras menores. Cansaço de criativo é a explicação mais provável.',
    'recomendacao', 'Enquanto os criativos novos não entram, mover 20% da verba da Prospecção por interesses para o Remarketing, que está com o melhor ROAS da conta.'),
  leitura_em = now()
where a.empresa_id = pg_temp.empresa() and a.regra = 'D1' and a.metrica = 'roas';

update public.achados a set leitura = jsonb_build_object(
    'interpretacao', format('O CPA da Prospecção por interesses subiu de %s para %s na semana. É a campanha que mais puxou o CPA da conta para cima da meta.',
      pg_temp.brl((a.evidencia ->> 'referencia')::numeric), pg_temp.brl((a.evidencia ->> 'atual')::numeric)),
    'hipotese', 'Cliques e visitas ao site ficaram estáveis e as compras caíram: o problema está mais no anúncio que leva gente pouco pronta para comprar do que na página.',
    'recomendacao', 'Pausar o anúncio com o pior CPA do conjunto Decoração e design hoje e subir 2 criativos novos. Verificar o CPA em 7 dias.'),
  leitura_em = now()
where a.empresa_id = pg_temp.empresa() and a.regra = 'D2';

update public.achados a set leitura = jsonb_build_object(
    'interpretacao', format('O CPA da conta nos últimos 7 dias ficou em %s, acima do teto de %s do mês. O resto da conta está dentro da meta.',
      pg_temp.brl((a.evidencia ->> 'atual')::numeric), pg_temp.brl((a.evidencia ->> 'referencia')::numeric)),
    'hipotese', 'O desvio vem quase todo da Prospecção por interesses. Sem ela, o CPA da semana ficaria abaixo do teto.',
    'recomendacao', 'Resolver a Prospecção por interesses primeiro (criativos novos) em vez de cortar a verba da conta inteira, que está com ROAS acima da meta.'),
  leitura_em = now()
where a.empresa_id = pg_temp.empresa() and a.regra = 'G2';

update public.achados a set leitura = jsonb_build_object(
    'interpretacao', format('O Remarketing teve %s compras na semana, contra %s na anterior, com o mesmo investimento.',
      pg_temp.num((a.evidencia ->> 'atual')::numeric), pg_temp.num((a.evidencia ->> 'referencia')::numeric)),
    'hipotese', 'A campanha de catálogo passou a mostrar os sofás que mais entraram no carrinho, e quem visitou o site na Black Friday do ano passado voltou a ver ofertas.',
    'recomendacao', 'Aumentar o orçamento do Remarketing em 20% e acompanhar a frequência: acima de 4 por semana, o público começa a cansar.'),
  leitura_em = now()
where a.empresa_id = pg_temp.empresa() and a.regra = 'D3';

update public.achados a set leitura = jsonb_build_object(
    'interpretacao', 'O investimento do mês está abaixo do ritmo do orçamento e o ROAS está acima da meta: há espaço para investir mais sem sair da meta.',
    'hipotese', 'Os orçamentos diários foram mantidos desde outubro, e a demanda de novembro costuma subir antes da Black Friday.',
    'recomendacao', 'Subir 15% os orçamentos do Remarketing e da Prospecção por lookalike nesta semana, que são as campanhas com o melhor ROAS.'),
  leitura_em = now()
where a.empresa_id = pg_temp.empresa() and a.regra = 'B2';

-- Abertos nos últimos dias, não todos hoje (a tela diz desde quando).
update public.achados set aberto_em = now() - case regra when 'D2' then interval '2 days' when 'D1' then interval '2 days'
    when 'G2' then interval '1 day' when 'B2' then interval '3 days' else interval '2 days' end
where empresa_id = pg_temp.empresa() and estado <> 'resolvido';

update public.achados set estado = 'visto',
  historico = historico || jsonb_build_array(jsonb_build_object('em', now() - interval '3 hours', 'texto', 'Marcado como visto', 'pessoa', 'Ana Ribeiro'))
where empresa_id = pg_temp.empresa() and regra = 'D3';

-- A decisão de outubro: CPA alto na Coleção Verão, a Ana pausou um conjunto e a regra parou de disparar.
do $$
declare
  v_hoje date := pg_temp.hoje();
  v_id uuid;
begin
  insert into public.achados (empresa_id, regra, entidade_nivel, entidade_id, entidade_nome, metrica, grupo, severidade, titulo,
    evidencia, estado, decisao, historico, ocorrencias, aberto_em, detectado_em, resolvido_em, leitura, leitura_em)
  values (pg_temp.empresa(), 'D2', 'campanha', '120210000000000104', '[VENDAS] Coleção Verão', 'cpl', 'action', 'medium',
    'CPA +31% na [VENDAS] Coleção Verão',
    jsonb_build_object('metrica', 'cpl', 'unidade', 'brl', 'atual', 118.4, 'referencia', 90.4, 'delta', 0.31, 'limite', 0.20,
      'janela', jsonb_build_object('de', v_hoje - 41, 'ate', v_hoje - 35), 'anterior', jsonb_build_object('de', v_hoje - 48, 'ate', v_hoje - 42),
      'campanha', '120210000000000104'),
    'resolvido',
    jsonb_build_object('texto', 'Pausar o conjunto Lookalike visitantes 30d e mover a verba para o Amplo da Coleção Verão.',
      'criterio', 'CPA da Coleção Verão abaixo de R$ 95 nos 7 dias seguintes.', 'verificarEm', v_hoje - 26, 'em', now() - interval '33 days'),
    jsonb_build_array(
      jsonb_build_object('em', now() - interval '34 days', 'texto', 'Marcado como visto', 'pessoa', 'Ana Ribeiro'),
      jsonb_build_object('em', now() - interval '33 days', 'texto', 'Decisão: Pausar o conjunto Lookalike visitantes 30d e mover a verba para o Amplo da Coleção Verão.', 'pessoa', 'Ana Ribeiro'),
      jsonb_build_object('em', now() - interval '26 days', 'texto',
        'Verificação em ' || pg_temp.dm(v_hoje - 26) || ': a regra parou de disparar, resolvido. Decisão: Pausar o conjunto Lookalike visitantes 30d e mover a verba para o Amplo da Coleção Verão.')),
    1, now() - interval '34 days', now() - interval '34 days', now() - interval '26 days',
    jsonb_build_object(
      'interpretacao', 'O CPA da Coleção Verão subiu de R$ 90,40 para R$ 118,40 na semana. O conjunto de lookalike de visitantes respondeu por quase toda a alta.',
      'hipotese', 'O público de visitantes de 30 dias ficou pequeno depois do fim da coleção de inverno e passou a ver os mesmos anúncios várias vezes.',
      'recomendacao', 'Pausar o conjunto Lookalike visitantes 30d e concentrar a verba no Amplo, que vendia com CPA perto de R$ 85.'),
    now() - interval '34 days')
  returning id into v_id;
  -- O aviso que o gatilho criou é de um achado de um mês atrás: sai do sino.
  delete from public.notificacoes where chave = 'achado:' || v_id;
end $$;

-- ## ia ───────────────────────────────────────────────────────────────────────────────────────────────────────

do $$
declare
  v_hoje date := pg_temp.hoje();
  r7 record; r0 record; lal record; rmk record; int7 record;
begin
  select * into r7 from pg_temp.somas(v_hoje - 7, v_hoje - 1);
  select * into r0 from pg_temp.somas(v_hoje - 37, v_hoje - 8);
  select * into rmk from pg_temp.somas(v_hoje - 7, v_hoje - 1, '120210000000000102');
  select * into lal from pg_temp.somas(v_hoje - 30, v_hoje - 1, '120210000000000101');
  select * into int7 from pg_temp.somas(v_hoje - 7, v_hoje - 1, '120210000000000103');
  insert into public.insights_da_ia (empresa_id, itens, dado_ate, sincronizada_em, gerado_em)
  values (pg_temp.empresa(), jsonb_build_array(
    jsonb_build_object('grupo', 'melhorar', 'titulo', 'Criativos cansados na Prospecção por interesses',
      'dado', format('CPA de %s na semana, o mais alto da conta, com o mesmo investimento da semana anterior.', pg_temp.brl(int7.inv / nullif(int7.compras, 0))),
      'recomendacao', 'Subir 2 criativos da Coleção Brisa no conjunto Decoração e design e pausar o anúncio com o pior CPA.',
      'metrica', 'cpl', 'nivel', 'campanha', 'entidadeId', '120210000000000103', 'entidade', '[VENDAS] Prospecção · Interesses decoração'),
    jsonb_build_object('grupo', 'melhorar', 'titulo', 'Orçamento abaixo do ritmo do mês',
      'dado', 'O investimento está abaixo do ritmo do orçamento, com o ROAS acima da meta.',
      'recomendacao', 'Subir 15% os orçamentos do Remarketing e do Lookalike antes da Black Friday.',
      'metrica', 'spend', 'nivel', 'conta'),
    jsonb_build_object('grupo', 'melhorar', 'titulo', 'Público de 45 anos ou mais compra menos',
      'dado', 'Quem tem 45 anos ou mais recebe 26% do investimento e faz 19% das compras nos últimos 90 dias.',
      'recomendacao', 'Testar um conjunto de 25 a 44 anos na Prospecção por lookalike.',
      'metrica', 'cpl', 'nivel', 'conta'),
    jsonb_build_object('grupo', 'bem', 'titulo', 'Remarketing no melhor momento do ano',
      'dado', format('ROAS de %s na semana no Remarketing · Catálogo, com %s compras.', pg_temp.x(rmk.receita / nullif(rmk.inv, 0)), pg_temp.num(rmk.compras)),
      'metrica', 'roas', 'nivel', 'campanha', 'entidadeId', '120210000000000102', 'entidade', '[VENDAS] Remarketing · Catálogo'),
    jsonb_build_object('grupo', 'bem', 'titulo', 'ROAS da conta acima da meta',
      'dado', format('ROAS de %s nos últimos 7 dias, contra %s nos 30 dias anteriores.', pg_temp.x(r7.receita / nullif(r7.inv, 0)), pg_temp.x(r0.receita / nullif(r0.inv, 0))),
      'metrica', 'roas', 'nivel', 'conta'),
    jsonb_build_object('grupo', 'bem', 'titulo', 'Lookalike de compradores estável',
      'dado', format('CPA de %s em 30 dias na Prospecção por lookalike, com %s compras.', pg_temp.brl(lal.inv / nullif(lal.compras, 0)), pg_temp.num(lal.compras)),
      'metrica', 'cpl', 'nivel', 'campanha', 'entidadeId', '120210000000000101', 'entidade', '[VENDAS] Prospecção · Lookalike compradores')
  ), v_hoje, now() - interval '20 minutes', now() - interval '15 minutes');
end $$;

-- ## conversas ────────────────────────────────────────────────────────────────────────────────────────────────
-- Do Perguntar à IA e dos Agentes, da Júlia, nas últimas 2 semanas. Os números vêm do dado acima.

create or replace function pg_temp.msg(p_id text, p_papel text, p_partes jsonb) returns jsonb language sql immutable as $$
  select jsonb_build_object('id', p_id, 'role', p_papel, 'parts', p_partes)
$$;
create or replace function pg_temp.txt(p text) returns jsonb language sql immutable as $$
  select jsonb_build_array(jsonb_build_object('type', 'text', 'text', p))
$$;

do $$
declare
  v_empresa uuid := pg_temp.empresa();
  v_pessoa uuid := pg_temp.pessoa();
  v_hoje date := pg_temp.hoje();
  i7 record; i0 record; rm record; c30 record; bf record; mes record; ant record;
begin
  select * into i7 from pg_temp.somas(v_hoje - 7, v_hoje - 1, '120210000000000103');
  select * into i0 from pg_temp.somas(v_hoje - 14, v_hoje - 8, '120210000000000103');
  select * into rm from pg_temp.somas(v_hoje - 7, v_hoje - 1, '120210000000000102');
  select * into c30 from pg_temp.somas(v_hoje - 30, v_hoje - 1);
  select * into bf from pg_temp.somas(make_date(extract(year from v_hoje)::int - 1, 11, 10), make_date(extract(year from v_hoje)::int - 1, 11, 30));
  select * into mes from pg_temp.somas(date_trunc('month', v_hoje)::date, v_hoje - 1);
  select * into ant from pg_temp.somas((date_trunc('month', v_hoje) - interval '1 month')::date, date_trunc('month', v_hoje)::date - 1);

  insert into public.conversas (id, empresa_id, pessoa_id, titulo, contexto, periodo, mensagens, agente, salva, fixada, criada_em, atualizada_em) values
  ('demo-pergunta-cpa-interesses', v_empresa, v_pessoa, 'Por que o CPA da Prospecção por interesses subiu?',
    '{"scope": "Início"}'::jsonb, 'Últimos 7 dias',
    jsonb_build_array(
      pg_temp.msg('m1', 'user', pg_temp.txt('Por que o CPA da Prospecção por interesses subiu esta semana?')),
      pg_temp.msg('m2', 'assistant', jsonb_build_array(
        jsonb_build_object('type', 'text', 'text', 'O CPA subiu porque as compras caíram com o mesmo investimento. A queda está concentrada no conjunto Decoração e design.'),
        jsonb_build_object('type', 'data-answer', 'data', jsonb_build_object(
          'evidence', jsonb_build_object(
            'dado', format('Prospecção · Interesses decoração, últimos 7 dias contra os 7 anteriores: investimento de %s para %s, compras de %s para %s, CPA de %s para %s.',
              pg_temp.brl(i0.inv), pg_temp.brl(i7.inv), pg_temp.num(i0.compras), pg_temp.num(i7.compras),
              pg_temp.brl(i0.inv / nullif(i0.compras, 0)), pg_temp.brl(i7.inv / nullif(i7.compras, 0))),
            'interpretacao', 'O investimento e os cliques ficaram estáveis; o que caiu foi a taxa de compra de quem chega pelo anúncio.',
            'hipotese', 'Os 3 anúncios do conjunto estão no ar há mais de 60 dias. Com um público de interesses pequeno, a frequência sobe e a resposta cai.',
            'recomendacao', 'Subir 2 criativos novos da Coleção Brisa no conjunto Decoração e design e pausar o anúncio com o pior CPA. Verificar em 7 dias.'),
          'kpis', jsonb_build_array(
            jsonb_build_object('label', 'CPA', 'value', pg_temp.brl(i7.inv / nullif(i7.compras, 0)), 'delta', pg_temp.pct((i7.inv / nullif(i7.compras, 0)) / nullif(i0.inv / nullif(i0.compras, 0), 0) - 1)),
            jsonb_build_object('label', 'Compras', 'value', pg_temp.num(i7.compras), 'delta', pg_temp.pct(i7.compras / nullif(i0.compras, 0) - 1)),
            jsonb_build_object('label', 'Investimento', 'value', pg_temp.brl(i7.inv), 'delta', pg_temp.pct(i7.inv / nullif(i0.inv, 0) - 1))),
          'sources', 'Meta Ads · Brisa Home · últimos 14 dias'))))),
    null, true, true, now() - interval '2 days', now() - interval '2 days'),

  ('demo-pergunta-black-friday', v_empresa, v_pessoa, 'Quanto investir na Black Friday?',
    '{"scope": "Desempenho"}'::jsonb, 'Últimos 30 dias',
    jsonb_build_array(
      pg_temp.msg('m1', 'user', pg_temp.txt('Quanto devo investir na Black Friday para manter o ROAS acima de 3?')),
      pg_temp.msg('m2', 'assistant', jsonb_build_array(
        jsonb_build_object('type', 'text', 'text', 'Pelo que aconteceu no ano passado e pelo ROAS de agora, dá para dobrar o investimento diário na semana da Black Friday sem sair da meta.'),
        jsonb_build_object('type', 'data-answer', 'data', jsonb_build_object(
          'evidence', jsonb_build_object(
            'dado', format('Black Friday do ano passado (10 a 30/11): %s investidos, %s em receita, ROAS de %s. Últimos 30 dias: %s investidos, ROAS de %s.',
              pg_temp.brl(bf.inv), pg_temp.brl(bf.receita), pg_temp.x(bf.receita / nullif(bf.inv, 0)), pg_temp.brl(c30.inv), pg_temp.x(c30.receita / nullif(c30.inv, 0))),
            'interpretacao', 'No ano passado o ROAS da Black Friday ficou perto da média do ano, mesmo com o CPM 30% mais caro. Hoje a conta parte de um ROAS bem maior.',
            'hipotese', 'Se o ROAS cair 20% na semana, como costuma acontecer com o leilão mais caro, ele ainda fica acima de 3.',
            'recomendacao', 'Investir o dobro do ritmo diário atual de 20 a 30/11, com 40% no Remarketing e 60% na campanha Black Friday, e revisar o ROAS a cada 2 dias.'),
          'table', jsonb_build_object('columns', jsonb_build_array('Cenário', 'Investimento por dia', 'ROAS esperado'),
            'rows', jsonb_build_array(
              jsonb_build_array('Conservador', pg_temp.brl(c30.inv / 30 * 1.5), pg_temp.x(c30.receita / nullif(c30.inv, 0) * 0.9)),
              jsonb_build_array('Recomendado', pg_temp.brl(c30.inv / 30 * 2), pg_temp.x(c30.receita / nullif(c30.inv, 0) * 0.8)),
              jsonb_build_array('Agressivo', pg_temp.brl(c30.inv / 30 * 2.8), pg_temp.x(c30.receita / nullif(c30.inv, 0) * 0.68)))),
          'sources', 'Meta Ads · Brisa Home · 13 meses'))))),
    null, true, false, now() - interval '5 days', now() - interval '5 days'),

  ('demo-pergunta-criativos', v_empresa, v_pessoa, 'Quais criativos estão cansando?',
    '{"scope": "Desempenho"}'::jsonb, 'Últimos 30 dias',
    jsonb_build_array(
      pg_temp.msg('m1', 'user', pg_temp.txt('Quais criativos estão cansando e precisam ser trocados?')),
      pg_temp.msg('m2', 'assistant', jsonb_build_array(
        jsonb_build_object('type', 'text', 'text', 'Os anúncios da Prospecção por interesses são os que mais perderam resposta. No Remarketing, os criativos seguem fortes.'),
        jsonb_build_object('type', 'data-answer', 'data', jsonb_build_object(
          'evidence', jsonb_build_object(
            'dado', format('Na Prospecção por interesses, o CPA da semana foi %s, contra %s na semana anterior. No Remarketing, foi %s.',
              pg_temp.brl(i7.inv / nullif(i7.compras, 0)), pg_temp.brl(i0.inv / nullif(i0.compras, 0)), pg_temp.brl(rm.inv / nullif(rm.compras, 0))),
            'interpretacao', 'O cansaço aparece em quem só fala com público frio. Quem já conhece a marca continua respondendo.',
            'recomendacao', 'Trocar primeiro os criativos do conjunto Decoração e design. Para os novos, usar vídeo curto com o sofá na sala, que é o formato com o melhor CTR da conta.'),
          'sources', 'Meta Ads · Brisa Home · últimos 30 dias'))))),
    null, false, false, now() - interval '9 days', now() - interval '9 days'),

  ('demo-agente-plano-de-midia', v_empresa, v_pessoa, 'Plano de mídia de dezembro', '{}'::jsonb, '',
    jsonb_build_array(
      pg_temp.msg('m1', 'user', pg_temp.txt('Monte o plano de mídia de dezembro com foco em Natal, mantendo ROAS acima de 3,4.')),
      pg_temp.msg('m2', 'assistant', jsonb_build_array(
        jsonb_build_object('type', 'text', 'text', 'Li as campanhas dos últimos 13 meses e o Natal do ano passado. Aqui está o plano.'),
        jsonb_build_object('type', 'data-deliverable', 'data', jsonb_build_object('agente', 'media-plan', 'custo', 0, 'entrega', jsonb_build_object(
          'titulo', 'Plano de mídia de dezembro',
          'resumo', 'Concentrar 55% da verba de 1 a 20/12 no Remarketing e na campanha de Natal, com corte gradual depois do dia 20, quando a entrega antes do Natal deixa de ser garantida.',
          'evidencia', jsonb_build_object(
            'dado', format('Mês passado: %s investidos, ROAS de %s. Este mês até ontem: ROAS de %s.', pg_temp.brl(ant.inv), pg_temp.x(ant.receita / nullif(ant.inv, 0)), pg_temp.x(mes.receita / nullif(mes.inv, 0))),
            'interpretacao', 'O Natal do ano passado vendeu bem até o dia 20 e caiu pela metade depois, quando o prazo de entrega passou do dia 24.',
            'recomendacao', 'Investir 20% acima de novembro até o dia 20 e reduzir 40% de 21 a 31/12, mantendo só o Remarketing.'),
          'secoes', jsonb_build_array(
            jsonb_build_object('titulo', 'Verba por campanha', 'blocos', jsonb_build_array(jsonb_build_object('tipo', 'tabela',
              'colunas', jsonb_build_array('Campanha', 'Parte da verba', 'Objetivo'),
              'linhas', jsonb_build_array(
                jsonb_build_array('Remarketing · Catálogo', '30%', 'ROAS acima de 5'),
                jsonb_build_array('Natal', '25%', 'Presentes até R$ 300'),
                jsonb_build_array('Prospecção · Lookalike', '30%', 'CPA abaixo de R$ 80'),
                jsonb_build_array('Prospecção · Interesses', '15%', 'Testar criativos novos'))))),
            jsonb_build_object('titulo', 'Calendário', 'blocos', jsonb_build_array(jsonb_build_object('tipo', 'lista', 'numerada', true,
              'itens', jsonb_build_array('1 a 10/12: subir a campanha de Natal com os presentes até R$ 300.',
                '11 a 20/12: reforçar o Remarketing com o frete grátis.', '21 a 31/12: manter só o Remarketing e preparar janeiro.'))))),
          'proximosPassos', jsonb_build_array('Ana: subir a campanha de Natal até 28/11.', 'Lucas: confirmar o prazo de entrega até o dia 20 com a transportadora.'),
          'fontes', 'Meta Ads · Brisa Home · 13 meses · Contexto da empresa')))))),
    'media-plan', true, false, now() - interval '3 days', now() - interval '3 days'),

  ('demo-agente-diagnostico', v_empresa, v_pessoa, 'Diagnóstico do mês para a diretoria', '{}'::jsonb, '',
    jsonb_build_array(
      pg_temp.msg('m1', 'user', pg_temp.txt('Faça o diagnóstico do mês passado para a reunião de diretoria.')),
      pg_temp.msg('m2', 'assistant', jsonb_build_array(
        jsonb_build_object('type', 'data-deliverable', 'data', jsonb_build_object('agente', 'exec-diagnosis', 'custo', 0, 'entrega', jsonb_build_object(
          'titulo', 'Diagnóstico do mês passado',
          'resumo', format('Mês com ROAS de %s, acima da meta, puxado pelo Remarketing. O ponto de atenção é a Prospecção por interesses.', pg_temp.x(ant.receita / nullif(ant.inv, 0))),
          'evidencia', jsonb_build_object(
            'dado', format('%s investidos, %s em receita atribuída e %s compras na Meta Ads.', pg_temp.brl(ant.inv), pg_temp.brl(ant.receita), pg_temp.num(ant.compras)),
            'interpretacao', 'A conta cresceu em receita com o CPA caindo, o que mostra ganho de eficiência e não só de verba.',
            'recomendacao', 'Manter o ritmo de investimento e trocar os criativos da Prospecção por interesses antes da Black Friday.'),
          'secoes', jsonb_build_array(
            jsonb_build_object('titulo', 'Números do mês', 'blocos', jsonb_build_array(jsonb_build_object('tipo', 'kpis', 'kpis', jsonb_build_array(
              jsonb_build_object('rotulo', 'Receita', 'valor', pg_temp.brl(ant.receita)),
              jsonb_build_object('rotulo', 'ROAS', 'valor', pg_temp.x(ant.receita / nullif(ant.inv, 0))),
              jsonb_build_object('rotulo', 'CPA', 'valor', pg_temp.brl(ant.inv / nullif(ant.compras, 0))),
              jsonb_build_object('rotulo', 'Compras', 'valor', pg_temp.num(ant.compras)))))),
            jsonb_build_object('titulo', 'O que decidir', 'blocos', jsonb_build_array(jsonb_build_object('tipo', 'lista',
              'itens', jsonb_build_array('Aprovar 20% a mais de verba para a Black Friday.', 'Aprovar a produção de 4 criativos novos em vídeo.'))))),
          'proximosPassos', jsonb_build_array('Apresentar na reunião de segunda.'),
          'fontes', 'Meta Ads · Brisa Home · mês passado · Contexto da empresa')))))),
    'exec-diagnosis', true, false, now() - interval '4 days', now() - interval '4 days'),

  ('demo-agente-criativos', v_empresa, v_pessoa, 'Criativos novos para a Prospecção', '{}'::jsonb, '',
    jsonb_build_array(
      pg_temp.msg('m1', 'user', pg_temp.txt('Preciso de ideias de criativos para substituir os do conjunto Decoração e design.')),
      pg_temp.msg('m2', 'assistant', jsonb_build_array(
        jsonb_build_object('type', 'data-deliverable', 'data', jsonb_build_object('agente', 'creative', 'custo', 0, 'entrega', jsonb_build_object(
          'titulo', 'Criativos para a Prospecção por interesses',
          'resumo', '3 conceitos novos para o público frio, com vídeo curto e o produto na casa de verdade, no lugar das fotos de estúdio.',
          'evidencia', jsonb_build_object(
            'dado', format('CPA da Prospecção por interesses na semana: %s, contra %s na anterior.', pg_temp.brl(i7.inv / nullif(i7.compras, 0)), pg_temp.brl(i0.inv / nullif(i0.compras, 0))),
            'recomendacao', 'Testar os 3 conceitos com o mesmo orçamento por 7 dias e manter os 2 com o menor CPA.'),
          'secoes', jsonb_build_array(
            jsonb_build_object('titulo', 'Conceitos', 'blocos', jsonb_build_array(jsonb_build_object('tipo', 'lista', 'numerada', true,
              'itens', jsonb_build_array('Antes e depois: a sala vazia e a mesma sala com o Sofá Lina, em 6 segundos.',
                'A casa de quem comprou: clientes mostrando o sofá em casa, com o depoimento.',
                'O detalhe: o linho, a madeira e a costura de perto, com o preço no fim.'))))),
          'pecas', jsonb_build_array(
            jsonb_build_object('formato', '9:16', 'titulo', 'A sala que faltava', 'apoio', 'Sofá Lina em linho, entrega em 10 dias.', 'chamada', 'Ver o sofá'),
            jsonb_build_object('formato', '4:5', 'titulo', 'Feito para durar', 'apoio', 'Madeira certificada e 5 anos de garantia.', 'chamada', 'Comprar agora'),
            jsonb_build_object('formato', '1:1', 'titulo', '100 dias para decidir', 'apoio', 'Não gostou? A gente busca na sua casa.', 'chamada', 'Saiba mais')),
          'proximosPassos', jsonb_build_array('Gravar os vídeos no estúdio até sexta.', 'Subir os testes na segunda.'),
          'fontes', 'Meta Ads · Brisa Home · últimos 14 dias · Contexto da empresa')))))),
    'creative', false, false, now() - interval '1 day', now() - interval '1 day');
end $$;

-- ## dashboards ───────────────────────────────────────────────────────────────────────────────────────────────

insert into public.dashboards (empresa_id, titulo, descricao, pedido, spec, leituras, criado_por, criado_em, atualizado_em) values
(pg_temp.empresa(), 'Criativos que mais vendem', 'Receita, ROAS e CPA de cada anúncio, para decidir o que trocar.',
  'Quero ver quais anúncios trazem mais receita e quais estão com o CPA alto.',
  '{"versao": 1, "pecas": [
    {"id": "receita-por-anuncio", "tipo": "barras", "titulo": "Receita por anúncio", "largura": 6, "metricas": ["receita"], "dimensao": "anuncio", "ordem": "desc", "limite": 8},
    {"id": "roas-por-anuncio", "tipo": "barras", "titulo": "ROAS por anúncio", "largura": 6, "metricas": ["roas"], "dimensao": "anuncio", "ordem": "desc", "limite": 8},
    {"id": "anuncios", "tipo": "tabela", "titulo": "Anúncios", "largura": 12, "metricas": ["investimento", "resultados", "custo", "roas"], "dimensao": "anuncio", "ordem": "desc", "limite": 12}
  ]}'::jsonb,
  '[{"nivel": "anuncio", "nome": null, "ativas": false}]'::jsonb, pg_temp.pessoa('ana'), now() - interval '12 days', now() - interval '6 days'),
(pg_temp.empresa(), 'Diretoria · mês', 'O que a diretoria olha toda segunda: receita, ROAS, CPA e as campanhas.',
  'Um painel para a diretoria com receita, ROAS e CPA do mês e as campanhas que mais vendem.',
  '{"versao": 1, "pecas": [
    {"id": "numeros", "tipo": "numeros", "titulo": "O mês em números", "largura": 12, "metricas": ["receita", "roas", "resultados", "custo"], "dimensao": null, "ordem": null, "limite": null},
    {"id": "receita-dia", "tipo": "serie", "titulo": "Receita e investimento por dia", "largura": 12, "metricas": ["receita", "investimento"], "dimensao": "dia", "ordem": null, "limite": null},
    {"id": "receita-campanha", "tipo": "barras", "titulo": "Receita por campanha", "largura": 6, "metricas": ["receita"], "dimensao": "campanha", "ordem": "desc", "limite": 6},
    {"id": "campanhas", "tipo": "tabela", "titulo": "Campanhas", "largura": 6, "metricas": ["investimento", "receita", "roas", "custo"], "dimensao": "campanha", "ordem": "desc", "limite": 10}
  ]}'::jsonb,
  '[{"nivel": "dia", "nome": null, "ativas": false}, {"nivel": "campanha", "nome": null, "ativas": false}]'::jsonb,
  pg_temp.pessoa(), now() - interval '20 days', now() - interval '2 days');

-- O link público da Visão geral (token fixo: /compartilhado/brisaHome_demo_visaoGeral_k3Jq9ZtR2mWx7LpQa).
insert into public.links_de_dashboard (token_hash, empresa_id, predefinido, periodo, leituras, criado_por, com_ia, limite_de_perguntas)
values (sha256(convert_to('brisaHome_demo_visaoGeral_k3Jq9ZtR2mWx7LpQa', 'UTF8')), pg_temp.empresa(), 'visao-geral', '30d',
  '[{"nivel": "dia", "nome": null, "ativas": false}, {"nivel": "campanha", "nome": null, "ativas": false}]'::jsonb, pg_temp.pessoa(), false, 0);

-- ## relatorios ───────────────────────────────────────────────────────────────────────────────────────────────
-- 3 relatórios com agenda (sem e-mail; a agenda não roda os da demonstração, PD-231) e as execuções passadas, com
-- o corpo montado do dado acima.

create or replace function pg_temp.corpo(p_titulo text, p_de date, p_ate date, p_rotulo text, p_leitura text, p_destaques jsonb)
returns jsonb language plpgsql stable as $$
declare
  n integer := p_ate - p_de + 1;
  a record; b record;
  v_tabela jsonb;
begin
  select * into a from pg_temp.somas(p_de, p_ate);
  select * into b from pg_temp.somas(p_de - n, p_de - 1);
  select jsonb_agg(jsonb_build_array(e.nome, pg_temp.brl(s.inv), pg_temp.brl(s.receita), pg_temp.x(s.receita / nullif(s.inv, 0)),
      pg_temp.brl(s.inv / nullif(s.compras, 0))) order by s.receita desc)
    into v_tabela
  from public.midia_entidades e
  cross join lateral pg_temp.somas(p_de, p_ate, e.id_externo) s
  where e.conexao_id = current_setting('demo.meta')::uuid and e.nivel = 'campanha' and s.inv > 0;
  return jsonb_build_object(
    'versao', 1, 'tipo', 'relatorio', 'titulo', p_titulo, 'escopo', 'midia', 'entidade', null,
    'periodo', jsonb_build_object('de', p_de, 'ate', p_ate, 'rotulo', p_rotulo),
    'comparacao', jsonb_build_object('de', p_de - n, 'ate', p_de - 1, 'rotulo', 'período anterior'),
    'dadoAte', p_ate, 'moeda', 'BRL', 'fontes', 'Meta Ads · Brisa Home',
    'blocos', jsonb_build_array(
      jsonb_build_object('tipo', 'leitura', 'secao', 'leitura', 'titulo', 'Leitura do período', 'texto', p_leitura, 'destaques', p_destaques),
      jsonb_build_object('tipo', 'kpis', 'secao', 'resumo_executivo', 'titulo', 'Resumo executivo', 'kpis', jsonb_build_array(
        jsonb_build_object('rotulo', 'Receita', 'valor', pg_temp.brl(a.receita), 'variacao', pg_temp.pct(a.receita / nullif(b.receita, 0) - 1), 'tom', case when a.receita >= b.receita then 'bom' else 'ruim' end),
        jsonb_build_object('rotulo', 'ROAS', 'valor', pg_temp.x(a.receita / nullif(a.inv, 0)), 'variacao', pg_temp.pct((a.receita / nullif(a.inv, 0)) / nullif(b.receita / nullif(b.inv, 0), 0) - 1),
          'tom', case when a.receita / nullif(a.inv, 0) >= b.receita / nullif(b.inv, 0) then 'bom' else 'ruim' end),
        jsonb_build_object('rotulo', 'Investimento', 'valor', pg_temp.brl(a.inv), 'variacao', pg_temp.pct(a.inv / nullif(b.inv, 0) - 1), 'tom', 'neutro'),
        jsonb_build_object('rotulo', 'Compras', 'valor', pg_temp.num(a.compras), 'variacao', pg_temp.pct(a.compras / nullif(b.compras, 0) - 1), 'tom', case when a.compras >= b.compras then 'bom' else 'ruim' end),
        jsonb_build_object('rotulo', 'CPA', 'valor', pg_temp.brl(a.inv / nullif(a.compras, 0)), 'variacao', pg_temp.pct((a.inv / nullif(a.compras, 0)) / nullif(b.inv / nullif(b.compras, 0), 0) - 1),
          'tom', case when a.inv / nullif(a.compras, 0) <= b.inv / nullif(b.compras, 0) then 'bom' else 'ruim' end))),
      jsonb_build_object('tipo', 'tabela', 'secao', 'campanhas', 'titulo', 'Campanhas',
        'colunas', jsonb_build_array('Campanha', 'Investimento', 'Receita', 'ROAS', 'CPA'), 'linhas', coalesce(v_tabela, '[]'::jsonb)),
      jsonb_build_object('tipo', 'lista', 'secao', 'recomendacoes', 'titulo', 'Recomendações', 'itens', jsonb_build_array(
        'Trocar os criativos do conjunto Decoração e design da Prospecção por interesses.',
        'Subir 15% os orçamentos do Remarketing e do Lookalike, que estão com o melhor ROAS.',
        'Preparar a campanha de Black Friday com 2 semanas de antecedência.'))));
end;
$$;

do $$
declare
  v_empresa uuid := pg_temp.empresa();
  v_hoje date := pg_temp.hoje();
  v_seg date := v_hoje - (extract(isodow from v_hoje)::int - 1);  -- a segunda desta semana
  v_mes date := date_trunc('month', v_hoje)::date;
  v_sem uuid; v_men uuid; v_dia uuid;
  k integer;
begin
  insert into public.relatorios (empresa_id, tipo, nome, escopo, secoes, periodo, agenda, ativo, proxima_em, emails, criado_por, criado_em)
  values (v_empresa, 'relatorio', 'Semanal da diretoria', 'midia', array['resumo_executivo', 'campanhas', 'recomendacoes'],
    '{"tipo": "7d"}'::jsonb, '{"freq": "semanal", "dia": 1, "hora": "08:00"}'::jsonb, true, interno.proxima_execucao('{"freq": "semanal", "dia": 1, "hora": "08:00"}'::jsonb, now()), '{}', pg_temp.pessoa(), now() - interval '60 days')
  returning id into v_sem;
  insert into public.relatorios (empresa_id, tipo, nome, escopo, secoes, periodo, agenda, ativo, proxima_em, emails, criado_por, criado_em)
  values (v_empresa, 'relatorio', 'Mídia do mês', 'midia', array['resumo_executivo', 'campanhas', 'recomendacoes'],
    '{"tipo": "mes_anterior"}'::jsonb, '{"freq": "mensal", "dia": 1, "hora": "09:00"}'::jsonb, true, interno.proxima_execucao('{"freq": "mensal", "dia": 1, "hora": "09:00"}'::jsonb, now()), '{}', pg_temp.pessoa('ana'), now() - interval '90 days')
  returning id into v_men;
  insert into public.relatorios (empresa_id, tipo, nome, escopo, secoes, periodo, agenda, ativo, proxima_em, emails, criado_por, criado_em)
  values (v_empresa, 'relatorio', 'Resumo do dia', 'midia', array['resumo_executivo', 'campanhas'],
    '{"tipo": "ontem"}'::jsonb, '{"freq": "diaria", "hora": "07:30"}'::jsonb, true, interno.proxima_execucao('{"freq": "diaria", "hora": "07:30"}'::jsonb, now()), '{}', pg_temp.pessoa('ana'), now() - interval '30 days')
  returning id into v_dia;

  insert into public.relatorios_leitor (relatorio_id, empresa_id, publico, objetivo, foco, atualizado_por) values
    (v_sem, v_empresa, 'Diretoria', 'Mostrar se a mídia está dando retorno e o que precisa de decisão.', 'diretoria', pg_temp.pessoa()),
    (v_men, v_empresa, 'Time de mídia', 'Fechar o mês e planejar o próximo.', 'midia', pg_temp.pessoa('ana'));

  for k in 1..3 loop
    insert into public.relatorio_execucoes (relatorio_id, empresa_id, tipo, nome, por, estado, periodo_de, periodo_ate, dado_ate, corpo, iniciada_em, concluida_em)
    values (v_sem, v_empresa, 'relatorio', 'Semanal da diretoria', 'agenda', 'ok', v_seg - 7 * k, v_seg - 7 * k + 6, v_seg - 7 * k + 6,
      pg_temp.corpo('Semanal da diretoria', v_seg - 7 * k, v_seg - 7 * k + 6, pg_temp.dm(v_seg - 7 * k) || ' a ' || pg_temp.dm(v_seg - 7 * k + 6),
        'Semana com receita e ROAS acima da semana anterior. O Remarketing segue como a campanha mais eficiente; a Prospecção por interesses precisa de criativos novos.',
        '["ROAS acima da meta do mês", "Remarketing com o melhor ROAS da conta", "Criativos da Prospecção por interesses cansando"]'::jsonb),
      (v_seg - 7 * (k - 1))::timestamp + time '08:00', (v_seg - 7 * (k - 1))::timestamp + time '08:01');
  end loop;
  for k in 1..2 loop
    insert into public.relatorio_execucoes (relatorio_id, empresa_id, tipo, nome, por, estado, periodo_de, periodo_ate, dado_ate, corpo, iniciada_em, concluida_em)
    values (v_men, v_empresa, 'relatorio', 'Mídia do mês', 'agenda', 'ok', (v_mes - make_interval(months => k))::date, (v_mes - make_interval(months => k - 1))::date - 1,
      (v_mes - make_interval(months => k - 1))::date - 1,
      pg_temp.corpo('Mídia do mês', (v_mes - make_interval(months => k))::date, (v_mes - make_interval(months => k - 1))::date - 1,
        to_char(v_mes - make_interval(months => k), 'MM/YYYY'),
        'Mês fechado com ROAS acima da meta e CPA em queda. A conta ganhou eficiência sem perder volume.',
        '["ROAS acima da meta", "CPA em queda", "Receita crescendo mês a mês"]'::jsonb),
      (v_mes - make_interval(months => k - 1))::timestamp + time '09:00', (v_mes - make_interval(months => k - 1))::timestamp + time '09:02');
  end loop;
  for k in 1..3 loop
    insert into public.relatorio_execucoes (relatorio_id, empresa_id, tipo, nome, por, estado, periodo_de, periodo_ate, dado_ate, corpo, iniciada_em, concluida_em)
    values (v_dia, v_empresa, 'relatorio', 'Resumo do dia', 'agenda', 'ok', v_hoje - k, v_hoje - k, v_hoje - k,
      pg_temp.corpo('Resumo do dia', v_hoje - k, v_hoje - k, pg_temp.dm(v_hoje - k),
        'Dia dentro do esperado para a época. O Remarketing respondeu por boa parte das compras.',
        '["Remarketing puxando as compras"]'::jsonb),
      (v_hoje - k + 1)::timestamp + time '07:30', (v_hoje - k + 1)::timestamp + time '07:31');
  end loop;

  -- O link público do semanal (token fixo: /relatorio/brisaHome_demo_semanalDiretoriaHq4Tn8Vb2Kd6).
  insert into public.links_de_relatorio (token_hash, empresa_id, relatorio_id, criado_por)
  values (sha256(convert_to('brisaHome_demo_semanalDiretoriaHq4Tn8Vb2Kd6', 'UTF8')), v_empresa, v_sem, pg_temp.pessoa());

  -- ## avisos ─────────────────────────────────────────────────────────────────────────────────────────────────
  -- Os de achado o gatilho já criou (para cada pessoa da equipe); aqui, os de relatório e o da fonte.
  insert into public.notificacoes (pessoa_id, empresa_id, tipo, titulo, texto, link, chave, criada_em, lida_em)
  select pg_temp.pessoa(), v_empresa, 'relatorio', 'Semanal da diretoria pronto', 'O relatório da semana passada está pronto.',
    '/reports?execucao=' || x.id, 'relatorio:' || x.id, x.concluida_em, case when x.periodo_ate < v_seg - 7 then x.concluida_em + interval '2 hours' end
  from public.relatorio_execucoes x where x.relatorio_id = v_sem;
  insert into public.notificacoes (pessoa_id, empresa_id, tipo, titulo, texto, link, chave, criada_em, lida_em)
  select pg_temp.pessoa(), v_empresa, 'relatorio', 'Mídia do mês pronto', 'O fechamento do mês está pronto.',
    '/reports?execucao=' || x.id, 'relatorio:' || x.id, x.concluida_em, x.concluida_em + interval '1 hour'
  from public.relatorio_execucoes x where x.relatorio_id = v_men;
  -- Os avisos de achado da Júlia: os dois mais antigos lidos.
  update public.notificacoes set lida_em = now() - interval '1 hour'
  where pessoa_id = pg_temp.pessoa() and empresa_id = v_empresa and tipo = 'achado'
    and id in (select id from public.notificacoes where pessoa_id = pg_temp.pessoa() and empresa_id = v_empresa and tipo = 'achado' order by id limit 2);
  update public.notificacoes set criada_em = now() - interval '40 minutes'
  where pessoa_id = pg_temp.pessoa() and empresa_id = v_empresa and tipo = 'achado' and criada_em > now() - interval '1 minute';
end $$;

commit;
