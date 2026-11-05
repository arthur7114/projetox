# Conta de demonstração · plano de implementação

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: superpowers:subagent-driven-development (recomendada) ou
> superpowers:executing-plans, tarefa por tarefa. Os passos usam caixas (`- [ ]`) para acompanhar.

**Objetivo:** uma empresa de e-commerce inventada (Brisa Home), com 13 meses de dado até hoje, em que toda tela do
menu aparece cheia, sem "Beta", "Em breve" nem lacuna. Só quem entra com o login da demonstração a vê.

**Arquitetura:**
- Uma migration pequena:
  - a marca `empresas.demonstracao`;
  - o CHECK de `conexoes.fonte` passa a aceitar `google_ads` e `shopify`;
  - a fila de sincronização passa a ignorar a demonstração.
- Código para todo mundo, mas que só aparece com conexão no banco:
  - Google Ads ganha a família `anuncios_google`;
  - Shopify entra na família `loja`;
  - Integrações esconde os cartões "Em breve" na demonstração.
- O dado é **SQL que se gera sozinho**: `generate_series` com ruído determinístico por `hashtext`, em cima de
  `current_date` de Brasília. Uma única semente roda igual no banco local do e2e (psql) e em produção (psql com
  `DEMO_DB_URL`, ou `execute_sql` do Supabase).
- Rodar de novo apaga os dados da empresa e recria tudo terminando hoje. É o mesmo comando para criar e para atualizar.

**Stack:** Postgres/Supabase (migrations, plpgsql), Node 24 com tsx (o executor), React/TS (Integrações, Dashboards),
Hono (rota das fontes).

**Spec:** `docs/superpowers/specs/2026-11-05-conta-demo-design.md` (aprovado pelo Arthur em 05/11). Leia antes.

## Restrições globais

- **Nada muda para empresa sem `demonstracao`.** Google Ads e Shopify continuam "Em breve" sem conexão no banco.
- **Português em todo texto visível** (PD-023). Voz do `DESIGN.md`: sem travessão em frase, cadeia "·" ≤ 2, sem
  metacomentário. Vale também para os textos da semente: leituras, conversas, relatórios, avisos.
- **Marca:** "Brisa Home", `brisahome.com.br`. A Tarefa 4 confere que não existem; se existirem, troca e registra.
- **Vocabulário:** `vocabulario='venda'`, `vocabulario_automatico=false`. Campanhas `OUTCOME_SALES`, conjuntos
  `OFFSITE_CONVERSIONS:PURCHASE`.
- **Toda conexão da demonstração:**
  - `estado='ativa'`, `proxima_sincronizacao_em=NULL`, `revisada_em=NULL`;
  - sem linha em `interno.tokens_das_fontes`;
  - `sincronizada_ate` = hoje (Brasília) e `ultima_sincronizacao_em` = agora menos 20 min;
  - `historico_desde` = hoje menos 13 meses.
- **Nada da demonstração dispara cobrança, e-mail ou coleta paga:**
  - relatórios com `emails='{}'` e `proxima_em='2100-01-01'`;
  - `geo_monitores.proxima_em='2100-01-01'`;
  - `anunciantes.proxima_coleta_em` e `mercado_acompanhamentos.proxima_em` em `'2100-01-01'`.
  - **Exceção:** a primeira coleta dos anunciantes reais (Tarefa 6).
- **Segredo:** a semente e os scripts leem `DEMO_EMAIL`, `DEMO_SENHA` e `DEMO_DB_URL` do ambiente e nunca os
  imprimem.
- **Pessoas inventadas da equipe:** e-mail com mais na frente do `DEMO_EMAIL` (`usuario+ana@dominio`), criadas pelo
  admin do Auth, sem convite. Nenhum e-mail sai.
- **Validação antes de concluir:** `npm run typecheck && npm run lint && npm run build`, o selftest do guard,
  `npm run db:test` e `npm run e2e`.

## Foco da revisão

1. **Uma empresa comum abre Integrações:** Google Ads e Shopify continuam "Em breve" e os outros cartões continuam
   como hoje. Teste no banco (Tarefa 1) e na tela (Tarefa 2).
2. **Na gravação, alguém clica "Sincronizar agora" ou "Tentar agora" na demonstração:** a conexão continua `ativa` e
   nenhum achado Q2 ou aviso aparece. Teste no banco (Tarefa 1).
3. **Alguém edita uma meta durante a gravação** (a detecção roda de novo): os achados vivos continuam, porque os dados
   os sustentam, e a decisão `resolvida` fica igual. Teste na semente (Tarefa 4, passo de conferência).
4. **A semente roda duas vezes seguidas, ou num dia diferente:** termina sem erro, sem duplicar nada, com os dados
   terminando no novo hoje. Teste na Tarefa 4.
5. **O GET das conexões numa demonstração não dispara a carona** (`server/rotas/fontes.ts:118`), porque
   `proxima_sincronizacao_em` é NULL. Coberto pelo item 2, chamando a rota depois da semente na conferência local da
   Tarefa 6.

---

## Fase 1 · Meta Ads e as telas principais

### Tarefa 1: migration da demonstração e das fontes novas

**Arquivos:**
- Criar: `supabase/migrations/20261105120000_conta_demo.sql`
- Criar: `scripts/db-test/conta_demo.test.sql` (no estilo de `scripts/db-test/integracoes_fontes_novas.test.sql`)

**Interfaces que esta tarefa entrega:**
- `public.empresas.demonstracao boolean not null default false`. Sem grant de update para `authenticated`: só a chave
  secreta escreve.
- `conexoes_fonte_check` aceita
  `'meta_ads','ga4','search_console','nuvemshop','rd_station_crm','hubspot','google_ads','shopify'`.
- `public.fontes_a_sincronizar(...)`: mesma assinatura da última versão (`20261022123000_conta_e_empresa.sql`), mais
  `and not e.demonstracao`.
- `public.pedir_sincronizacao(...)`: mesma assinatura da última versão. Numa empresa com `demonstracao`, retorna sem
  mudar nada.
- `public.eu()`: mesma assinatura e mesmo json, com `demonstracao` em cada empresa da lista.

- [ ] **Passo 1: escrever o teste que falha** em `conta_demo.test.sql`. Ele monta uma empresa comum e uma com
  `demonstracao=true`, cada uma com conexão `meta_ads` ativa e `proxima_sincronizacao_em` no passado. Asserções:
  - `fontes_a_sincronizar` devolve a conexão comum e não a da demonstração;
  - chamar `pedir_sincronizacao` como membro da demonstração deixa `estado='ativa'` e `proxima_sincronizacao_em`
    como estava;
  - inserir conexão `google_ads` e `shopify` na demonstração funciona;
  - `fonte='tiktok'` continua recusada;
  - `eu()`, chamada como a pessoa da demonstração, traz `"demonstracao": true` na empresa;
  - a pessoa de uma empresa comum não consegue `update empresas set demonstracao=true` (erro de permissão, ou zero
    linhas pela RLS).
- [ ] **Passo 2:** `npm run db:test`. Esperado: FALHA em `demonstracao` (coluna não existe).
- [ ] **Passo 3: escrever a migration.** Copie o corpo de cada função da última versão dela, como faz a casa (`create or
  replace` com o corpo inteiro), e acrescente só a condição.
- [ ] **Passo 4:** `npm run db:test`. Esperado: todos passam, os antigos também.
- [ ] **Passo 5: commit.** `git add supabase/migrations/20261105120000_conta_demo.sql scripts/db-test/conta_demo.test.sql`,
  mensagem "Conta de demonstração: marca na empresa, fila ignora e fontes google_ads e shopify".

### Tarefa 2: a marca chega à tela e Integrações esconde o "Em breve"

**Arquivos:**
- Modificar: `src/lib/conta/empresa-aberta.ts` (tipo da empresa com `demonstracao?: boolean`, lido de `/api/eu`)
- Modificar: `src/features/integrations/integracoes-empresa-real.tsx:269-272` e as listas das linhas 369 e 380
- Modificar: `scripts/e2e/conta.e2e.mjs` (o passo 2 já confere "Em breve" numa conta comum; acrescente a conferência de
  que Google Ads e Shopify continuam "Em breve")

**Interfaces:**
- Consome: `eu()` com `demonstracao` (Tarefa 1).
- Entrega: `empresaAberta?.demonstracao` no front.

- [ ] **Passo 1:** no e2e, depois da conferência de Integrações sem fonte, acrescente a asserção de que os cartões
  "Google Ads" e "Shopify" mostram "Em breve". Na conta comum isso já passa: é a guarda de regressão.
- [ ] **Passo 2: implementar.** Com `empresaAberta?.demonstracao`, `!real(f)` não renderiza o cartão (filtra antes do
  `map`, para a cascata não ter buraco). Sem a marca, nada muda.
- [ ] **Passo 3:** `npm run typecheck && npm run lint`. Esperado: sem erro.
- [ ] **Passo 4: commit.** "Integrações sem Em breve na conta de demonstração".

### Tarefa 3: a semente, parte da conta e da mídia

**Arquivos:**
- Criar: `scripts/demo/semente.sql`: um arquivo, em blocos `-- ##`, idempotente.
- Criar: `scripts/demo/demo.ts`: executor com os comandos `criar`, `apagar` e `sql`.
- Modificar: `package.json` (scripts `demo:criar`, `demo:atualizar` e `demo:apagar`, `node --env-file-if-exists=.env.local
  --import tsx scripts/demo/demo.ts <cmd>`)
- Criar: `scripts/demo/README.md`

**Interfaces:**
- `demo.ts criar` e `demo.ts atualizar` fazem a mesma coisa:
  1. garantem a pessoa `DEMO_EMAIL` e as 3 da equipe, pelo `supabase.auth.admin`, com
     `SUPABASE_URL`/`SUPABASE_SECRET_KEY`, `email_confirm:true`,
     `user_metadata:{nome, termos_versao:'2026-09'}`. A senha da pessoa principal é `DEMO_SENHA`; a das outras é
     aleatória e descartada;
  2. aplicam `semente.sql` com `psql "$DEMO_DB_URL" -v email=… -v ON_ERROR_STOP=1 -f`.
- `demo.ts sql` imprime a semente com os parâmetros já substituídos, para colar no `execute_sql` do Supabase quando não
  houver `DEMO_DB_URL`.
- `demo.ts apagar` apaga a empresa (cascade), o espaço e as 4 pessoas do Auth.
- A semente localiza a pessoa por `pessoas.email = :'email'`, cria ou reaproveita o espaço "Brisa Home" e a empresa
  `Brisa Home` com `demonstracao=true`, e apaga os dados da empresa antes de gravar. Para `anunciantes` e outros
  globais, apaga só os ids `demo_*`.
- Todo o resto do plano grava dentro desse mesmo arquivo, em blocos com nome.

- [ ] **Passo 1: bloco `conta`.**
  - Espaço com `criado_por` = a pessoa e o plano `performance`.
  - Empresa: `segmento='Casa e decoração'`, `site='brisahome.com.br'`, `vocabulario='venda'`,
    `vocabulario_automatico=false`, `demonstracao=true`, e `descricao`, `ofertas`, `publico` e `objetivos` escritos.
  - Membros: a pessoa como administradora e as 3 da equipe como membros. Nomes: Ana Ribeiro (mídia), Lucas Tavares
    (e-commerce), Marina Costa (diretoria).
  - `dossies`: `marca`, `dominio`, `tipo_de_negocio='ecommerce'`, `local='Brasil'`, 6 a 8 `topicos`, `vantagem` e
    `origem='manual'`.
- [ ] **Passo 2: bloco `meta`.**
  - Uma `conexoes` `meta_ads` com as regras das Restrições, `conta_id='act_900000000000001'`,
    `conta_nome='Brisa Home'`, `moeda='BRL'`, `fuso='America/Sao_Paulo'`.
  - `midia_entidades` com 7 campanhas:

    | Campanha | Período |
    |---|---|
    | `[VENDAS] Prospecção · Lookalike compradores` | ano todo |
    | `[VENDAS] Remarketing · Catálogo` | ano todo |
    | `[VENDAS] Prospecção · Interesses decoração` | ano todo |
    | `[VENDAS] Coleção Verão` | out a fev |
    | `[VENDAS] Black Friday` | nov |
    | `[VENDAS] Natal` | dez |
    | `[VENDAS] Dia das Mães` | abr e mai |

    - Status `ACTIVE` nas 4 primeiras e `PAUSED` nas sazonais fora da janela. `orcamento_diario` coerente.
    - 2 conjuntos por campanha (`OFFSITE_CONVERSIONS:PURCHASE`) e 2 a 3 anúncios por conjunto.
    - Cada anúncio tem `miniatura_url`: uma lista fixa de 16 fotos de produto de casa e decoração do Unsplash (URL
      `https://images.unsplash.com/...`, licença do Unsplash, uso comercial livre), repetidas em rodízio, e
      `miniatura_formato='imagem'` (2 como `video`).
- [ ] **Passo 3: bloco `midia_dias`.** Para cada anúncio e cada dia ativo, de hoje menos 13 meses até ontem, mais hoje
  parcial: `investimento`, `impressoes`, `cliques`, `cliques_no_link`, `acoes` e `valores`.
  - A curva é `base_da_campanha × sazonal(dia) × ruído(hashtext(anuncio||dia))`:
    - BF ×2,5 entre 20 e 30/11;
    - Natal ×1,6 entre 1 e 20/12;
    - janeiro ×0,7.
  - O ROAS da conta sobe linear de 2,4 para 3,6 ao longo dos 13 meses.
  - Ticket médio de R$ 260 a R$ 300.
  - O funil em `acoes`: `landing_page_view`, `omni_view_content`, `omni_add_to_cart`, `omni_initiated_checkout`,
    `omni_add_payment_info`, `omni_purchase`, com taxas decrescentes plausíveis. `valores.omni_purchase` = compras ×
    ticket.
  - `midia_publico_dias` no mesmo formato da última migration de criativos, por conjunto e por dia, com idade e gênero
    (público 25 a 44, mais mulheres).
  - **A história dos últimos 30 dias:**
    - na `Prospecção · Interesses decoração`, o CPA sobe cerca de 35% nos últimos 7 dias contra os 7 anteriores
      (regra D1, D2 ou D3). Confira o limiar exato em `interno.detectar` (última versão em
      `20261023000400_metas_por_recorte_nos_achados.sql`) e garanta R$ 500 ou mais em 7 dias;
    - o `Remarketing · Catálogo` com ROAS alto (dá uma oportunidade B1 ou B2).
- [ ] **Passo 4: bloco `metas`.**
  - Mês atual: ROAS principal com alvo 3,8 (em risco), investimento com alvo coerente (no ritmo) e CPA com alvo um
    pouco acima do realizado (batida).
  - Mês anterior: as mesmas, batidas.
  - Um `metricas_da_empresa` mais `metas_por_recorte` (`recorte_tipo='vendas'`) e `padroes_de_nomes` com o padrão
    `[OBJETIVO] Tipo · Público`.
- [ ] **Passo 5: bloco `achados`.**
  - `select interno.detectar(empresa)` e depois:
    - `update` da `leitura` (`{interpretacao, hipotese, recomendacao}`, até 320 caracteres cada) em todo achado
      `grupo='action'`, com texto escrito por regra;
    - um dos vivos em `visto`.
  - Um achado `resolvido` inserido à mão (regra D2, campanha `Coleção Verão`, aberto há 40 dias e resolvido há 20).
    Leva `decisao={texto:'Pausar o conjunto Amplo e mover a verba para o Remarketing', criterio, verificarEm, em}` e
    `historico` com as 3 entradas que `interno.verificar_decisoes` escreveria: aberto, decidido, "a regra parou de
    disparar". Copie o texto exato da função.
- [ ] **Passo 6: bloco `ia`.** Uma linha em `insights_da_ia` com 6 itens, 3 "melhorar" e 3 "bem", nos limites de
  `server/ia/leituras.ts:31-47` e coerentes com a mídia, com `dado_ate` = hoje.
- [ ] **Passo 7: bloco `conversas`.** Todas com `pessoa_id` = a pessoa e `atualizada_em` espalhado pelas últimas 2
  semanas.
  - **3 no Perguntar à IA** (`agente null`): "Por que o CPA da Prospecção Interesses subiu esta semana?", "Quanto
    investir na Black Friday para manter ROAS 3?" e "Quais criativos estão cansando?". Cada uma tem a resposta em
    `data-answer` com `evidence`, `kpis` e `table`, no formato de `server/relatorios/tipos.ts:121-128`.
  - **3 nos Agentes:** `media-plan`, `exec-diagnosis` e `creative`. Confirme os ids em
    `server/ia/agentes/catalogo.ts`. Cada uma tem o pedido, a resposta e a entrega em `data-deliverable` no formato
    `Entrega` (`server/ia/agentes/entrega.ts:71-84`).
  - Uma de cada tipo `salva=true` e uma `fixada=true`.
- [ ] **Passo 8: bloco `dashboards`.**
  - "Criativos que mais vendem" (peças `tabela` por anúncio e `barras` de receita por anúncio) e "Diretoria · mês"
    (`numeros` de receita, ROAS e CPA, mais a `serie` de receita e investimento).
  - `spec` e `leituras` válidas por `interno.spec_valido`, com `leituras = leiturasDe(pecas)`
    (`server/dashboards/pecas.ts:407-427`).
  - Um `links_de_dashboard` para o predefinido `visao-geral` com `periodo='30d'`, token de 32 bytes fixo da semente e
    hash sha256 (`digest()` do pgcrypto).
- [ ] **Passo 9: bloco `relatorios`.**
  - 3 em `relatorios`:
    - "Semanal da diretoria" (semanal, segunda, 08:00);
    - "Mídia do mês" (mensal, dia 1);
    - "Resumo do dia" (diária, 07:30).
  - Todos com `emails='{}'`, `proxima_em='2100-01-01'`, `relatorio_blocos` e `relatorios_leitor`.
  - Cada um com 3 `relatorio_execucoes` `ok`, `por='agenda'`, nos períodos passados. O `corpo` é montado em SQL pelos
    tipos de `server/relatorios/tipos.ts:64-140`:
    - `kpis` (investimento, receita, ROAS e CPA do período, com a variação contra o anterior, somados de
      `midia_dias`);
    - `tabela` das campanhas;
    - `texto` escrito;
    - `lista` de próximas ações.
  - Um `links_de_relatorio` no semanal.
- [ ] **Passo 10: bloco `avisos`.** 7 `notificacoes` para a pessoa:
  - 2 de achado com link `/intelligence/<id>`;
  - 3 de relatório com `/reports?execucao=<id>`;
  - 1 do GEO com `/geo`;
  - 1 de sistema;
  - 4 lidas, `chave` única.
- [ ] **Passo 11: conferir no banco local.**
  - Subir o ambiente com `scripts/e2e/subir.sh` (README do e2e, seção Windows), com
    `DEMO_DB_URL=postgresql://postgres@127.0.0.1:54329/postgres` e o Auth em 9999 pelo gateway 54321.
  - Rodar `npm run demo:criar` duas vezes seguidas.
  - Esperado nas duas vezes:
    - sem erro;
    - `select count(*) from achados where empresa_id=… and estado<>'resolvido'` ≥ 3 (D, G e B);
    - a contagem de `midia_dias` é a mesma nas duas rodadas;
    - nenhuma linha em `tokens_das_fontes`.
  - Depois, como a pessoa (via `salvar_meta` com o mesmo valor), rodar a detecção de novo. Esperado: os mesmos achados
    vivos, e o `resolvido` igual (Foco 3).
- [ ] **Passo 12: commit.** "Conta de demonstração: semente da conta, da Meta Ads e das telas principais".

### Tarefa 4: conferir a marca e as telas da Fase 1 no navegador local

**Arquivos:** só leitura. Os ajustes de texto da semente voltam para a Tarefa 3.

- [ ] **Passo 1:** conferir que "Brisa Home" e `brisahome.com.br` não existem: busca na web pelo nome e `whois` ou
  registro.br pelo domínio. Se existirem, trocar na semente e no spec.
- [ ] **Passo 2:** com o ambiente local de pé e a semente aplicada, entrar como `DEMO_EMAIL` no `vite preview` local
  (localhost: o login de teste é permitido) e passar em 1440 px por estas telas:
  - Início, Desempenho (campanha → conjunto → anúncio), Metas;
  - Achados e o detalhe com a leitura;
  - Agentes e uma conversa, Perguntar à IA e uma conversa;
  - Dashboards (lista, Visão geral, os 2 próprios), Relatórios e uma execução;
  - o sino, Configurações › Equipe, Integrações.
- [ ] **Passo 3:** em cada tela, `get_page_text`. Esperado:
  - nenhuma ocorrência de `Beta`, `Em breve`, `exemplo`, `Conecte`, `primeira sincronização` ou `pendente`;
  - nenhum "—" em KPI.
  - Integrações ainda vai ter Google Ads e Shopify "Em breve" (a Fase 2 resolve) e os outros cartões escondidos.
- [ ] **Passo 4:** fotos de cada tela para o relatório ao Arthur.

---

## Fase 2 · Google Ads, Shopify, GA4, Search Console, HubSpot, Mercado e GEO

### Tarefa 5: Google Ads e Shopify no código

**Arquivos:**
- Modificar: `src/features/integrations/fontes.ts`:
  - `IdDaFonte` mais `"google_ads" | "shopify"`;
  - `id` nas duas entradas do `CATALOGO`;
  - `como` fica indefinido: sem fluxo de conectar, então `disponivel` é sempre falso.
- Modificar: `server/fontes/conector.ts:7`: `IdDaFonte` mais as duas. `FONTES_NOVAS` **não** muda (não há conector que
  sincronize). Confira o `switch` de `server/fontes/conectores.ts:12`: as duas caem no `default → null`.
- Modificar: `server/fontes/catalogo.ts` (`FONTES` com `google_ads: {nome:"Google Ads", categoria:"midia"}` e
  `shopify: {nome:"Shopify", categoria:"ecommerce"}`)
- Modificar: `server/dashboards/fontes.ts`:
  - `Familia` mais `"anuncios_google"`;
  - `FAMILIAS.anuncios_google = { fontes:["google_ads"], dimensoes:{ campanha_google:"campanha" } }`;
  - `FAMILIAS.loja.fontes = ["nuvemshop","shopify"]`;
  - `DIMENSOES_DE_FONTE` e `ROTULO_DA_DIMENSAO_DE_FONTE` mais `campanha_google: "Campanha do Google"`;
  - `METRICAS_DE_FONTE` e `DEF_DE_FONTE` mais `google_investimento`, `google_impressoes`, `google_cliques`,
    `google_ctr`, `google_conversoes`, `google_receita`, `google_cpa` e `google_roas`, das chaves `investimento`,
    `impressoes`, `cliques`, `conversoes` e `receita`.
- Modificar: `server/dashboards/predefinidos.ts`:
  - `CONEXOES_DA_FONTE.google_ads = ["google_ads"]` e `CONEXOES_DA_FONTE.loja = ["nuvemshop","shopify"]`;
  - o predefinido `meta-vs-google` (linhas 521-532) ganha `numeros` e `pecas`:
    - de um lado, números da Meta (investimento, resultados, custo, ROAS se for venda);
    - do outro, os `google_*` equivalentes;
    - uma `serie` por dia do investimento das duas;
    - uma `tabela` por `campanha_google`.
  - Use o mesmo construtor de peça de fonte que os predefinidos de GA4 já usam.
- Modificar: `server/rotas/fontes-novas.ts:351-357` (`PRINCIPAL`): mais `google_ads` (`anuncios_google` /
  `google_investimento`) e `shopify` (`loja` / `loja_receita`).
- Modificar: `src/features/dashboards/dashboard-screen.tsx:371`: o "O conector chega em breve" só quando
  `google_ads` falta **e** não tem conexão. Com a família nova, cai no "Conecte em Integrações" comum.
- Testar: acrescentar ao `scripts/db-test/conta_demo.test.sql`: `fonte_somas(p_fontes=>array['google_ads'])` soma linhas
  de `fonte_dias` de uma conexão `google_ads`, e `p_fontes=>array['shopify']` também.

- [ ] **Passo 1:** escrever o teste de `fonte_somas` e rodar `npm run db:test`. Esperado: PASSA já, porque `fonte_somas`
  é genérico; se falhar, a migration da Tarefa 1 ajusta. É a guarda.
- [ ] **Passo 2: implementar as mudanças acima.** Se alguma função SQL de fonte tiver lista fixa de fontes, ela entra
  na migration da Tarefa 1 (procure `'nuvemshop'` em `supabase/migrations` depois de `20261020140000`).
- [ ] **Passo 3:** `npm run typecheck && npm run lint && npm run build`. Esperado: sem erro.
- [ ] **Passo 4:** `npm run e2e`. Esperado: passa, inclusive a guarda da Tarefa 2 (numa conta comum Google Ads e
  Shopify seguem "Em breve").
- [ ] **Passo 5: commit.** "Google Ads e Shopify como fontes de dashboard (só com conexão)".

### Tarefa 6: semente das outras fontes, do Mercado e do GEO

**Arquivos:**
- Modificar: `scripts/demo/semente.sql` (blocos novos)

- [ ] **Passo 1: bloco `fontes`.** Uma conexão para cada uma, nas regras das Restrições, e `fonte_dias` de 13 meses:
  - **`google_ads`**: recortes `total` e `campanha`, 4 campanhas
    (`Pesquisa · Marca`, `Pesquisa · Sofás`, `Shopping · Catálogo`, `Performance Max`); investimento de cerca de 60%
    do da Meta; ROAS de 4 a 5 na Marca e de 2,5 a 3,5 no resto.
  - **`ga4`**: recortes `total`, `canal` (Orgânico, Pago Meta, Pago Google, Direto, E-mail, Referência) e `campanha`.
    `sessoes` ≈ 1,6 × cliques pagos somados; chaves `sessoes`, `sessoesEngajadas`, `novosUsuarios`, `conversoes`,
    `receita`, `transacoes`.
  - **`shopify`**: recortes `total` e `produto` (12 produtos de casa e decoração). Chaves `pedidos`, `pedidosPagos`,
    `receita`, `unidades`, `clientesNovos`. Receita ≈ 1,7 × a receita atribuída à Meta.
  - **`search_console`** e **`hubspot`**: as chaves dos conectores em `server/fontes/google.ts` e
    `server/fontes/hubspot.ts`, incluindo o recorte `etapa` do HubSpot como retrato de hoje.
- [ ] **Passo 2: bloco `mercado`.**
  - `mercado_projetos` com `etapa=5` e todas as etapas `feita`.
  - 4 `concorrentes` reais: Westwing (`westwing.com.br`), Mobly (`mobly.com.br`), Tok&Stok (`tokstok.com.br`) e
    Camicado (`camicado.com.br`). `origem='sugerido'`, e `dossie` só com o que é público: `resumo`, `publico`, `oferta`,
    `canais` e `pontosFracos=[]`.
  - `mercado_palavras`: 10 palavras com posição, histórico de 8 semanas e `verificada_em` = hoje.
  - `tendencias_termos`: `sofá retrátil`, `mesa de jantar`, `decoração de sala`, `tapete sala` e `luminária pendente`.
- [ ] **Passo 3: anúncios dos concorrentes.** Não inventar anúncio de empresa real.
  - Em produção, ligar as páginas reais dos 4 pelo fluxo normal da tela "Confirmar página". O **Arthur faz isso**,
    logado como a demonstração; a coleta diária traz os anúncios.
  - No local, a SearchAPI de mentira do e2e traz o cenário dela.
  - Registrar no README que essa seção depende da coleta.
- [ ] **Passo 4: bloco `geo`**, a partir de `scripts/e2e/geo-semente.sql`.
  - `geo_monitores` com os 4 motores e `proxima_em='2100-01-01'`.
  - Marcas: Brisa Home como `propria` e as 4 concorrentes com `concorrente_id`.
  - 4 temas, 20 perguntas e 4 rodadas `pronta`: 21, 14, 7 e 1 dias atrás.
  - A presença da Brisa Home sobe de cerca de 15% para cerca de 40%. As concorrentes aparecem só de forma neutra ou
    positiva.
  - `extrator` com a constante atual de `server/geo/extrator.ts:19`; menções, canais, citações e 6 `geo_acoes`.
- [ ] **Passo 5: conferir no local.** `npm run demo:criar` e repetir os Passos 2 e 3 da Tarefa 4, agora com:
  - Integrações: os 6 conectados, cada um com número de 30 dias;
  - os dashboards "Meta Ads vs Google Ads", "Pago vs orgânico", "E-commerce", "Produtos" e "Vendas";
  - Concorrentes, Tendências e Monitor de GEO/AEO.
  - Esperado: nenhuma das palavras proibidas. O que for ao vivo e vazio no local, por falta de DataForSEO
    (Tendências, seções do domínio), vai anotado para a conferência em produção.
- [ ] **Passo 6: commit.** "Conta de demonstração: outras fontes, Mercado e GEO".

### Tarefa 7: documentação

**Arquivos:**
- `docs/product/decisions.md`: PD-231 "Conta de demonstração", decidida por Claude a pedido do Arthur em 05/11:
  - exceção à PD-087 para empresas com `demonstracao`, que nenhum cliente vê;
  - Google Ads e Shopify como fontes de dashboard só com conexão;
  - a fila ignora a demonstração.
- `docs/product/screen-contracts.md`: Decision log de Integrações e de Dashboards.
- `docs/adr/` (o ADR-002 › Notas de implementação): o novo CHECK, a família `anuncios_google` e a loja com Shopify.
- `CLAUDE.md`: uma linha na seção da fase atual com `npm run demo:criar | demo:atualizar | demo:apagar` e o
  `scripts/demo/README.md`.
- `docs/qualidade/proxima-rodada.md`: o estado (o que falta em produção).
- `scripts/demo/README.md`:
  - variáveis;
  - como rodar no local e em produção;
  - o que não clicar na gravação: "Conferir posições", "Rodar agora" no GEO, "Confirmar página" depois de ligadas,
    "Gerar agora" (gasta IA).

- [ ] **Passo 1:** escrever.
- [ ] **Passo 2:** `node scripts/product-doc-guard/guard.js selftest`. Esperado: passa.
- [ ] **Passo 3: commit.** "Documentação da conta de demonstração (PD-231)".

### Tarefa 8: validação final e produção

- [ ] **Passo 1:** `npm run typecheck && npm run lint && npm run build && npm run db:test && npm run e2e`. Esperado: tudo
  verde.
- [ ] **Passo 2:** pedir o OK do Arthur para o push no branch de produção.
- [ ] **Passo 3:** com o OK, push, e conferir que a migration `20261105120000` aplicou (Supabase `list_migrations`).
- [ ] **Passo 4:** `npm run demo:criar` contra produção, com `DEMO_DB_URL` se o Arthur tiver posto no `.env.local`, ou
  `demo.ts sql` mais `execute_sql`. A criação das pessoas no Auth usa a chave secreta do `.env.local`.
- [ ] **Passo 5:** pedir ao Arthur que:
  - entre com o login da demonstração e cole a chave da IA;
  - ligue as páginas dos 4 concorrentes;
  - confira Tendências.
- [ ] **Passo 6:** na manhã da gravação, `npm run demo:atualizar`.
