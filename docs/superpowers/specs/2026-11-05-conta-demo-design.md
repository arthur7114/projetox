# Conta de demonstração para o vídeo dos investidores

Data: 2026-11-05 · Pedido do Arthur: "mockar dados e não ter nada como beta ou algo do tipo, vou gravar um vídeo pra investidores".

## Intenção

O Arthur vai gravar um vídeo do Reven para investidores. Com uma conta real hoje, quase toda tela mostra lacuna:
"conecte a fonte", "primeira sincronização", "Em breve", área vazia. O vídeo precisa de uma empresa que pareça um
cliente real usando o produto há mais de um ano, com todas as telas cheias, coerentes entre si e sem nenhum sinal de
coisa inacabada.

## Respostas do Arthur (05/11)

- **Onde:** uma conta de demonstração separada, no app publicado (os.thegrowthco.com.br), no banco de produção. Os
  clientes reais não veem nada dela.
- **Empresa:** e-commerce (ele disse "tanto faz", então a escolha é minha).
- **Conectores:** Google Ads, GA4 e Shopify aparecem conectados e com números ("pode mockar").
- **Roteiro do vídeo, chave da IA e prazo:** sem resposta. Decidi como está abaixo.

## Objetivos

1. Uma pessoa entra com um login de demonstração e cai numa empresa de e-commerce com 13 meses de histórico, dado até
   hoje, em todas as telas do menu: Início, Agentes, Dashboards, Relatórios, Metas, Concorrentes, Tendências, Monitor de
   GEO/AEO, Conhecimento e Administração (empresa, equipe, Integrações, Dados da empresa).
2. Nenhum texto de "Beta", "Em breve", "exemplo", "primeira sincronização", "conecte" ou "configuração pendente"
   visível nessa conta.
3. A IA funciona de verdade: Perguntar à IA, os agentes e o "Criar dashboard por prompt" respondem na hora, em cima dos
   dados da demonstração.
4. Os números contam uma história boa e crível, o tipo de coisa que o produto encontra:
   - ROAS que cresceu ao longo do ano;
   - um achado de CPA subindo numa campanha, com a leitura da IA;
   - uma meta batida e uma em risco;
   - uma decisão tomada no mês passado que deu certo.
5. Um comando atualiza tudo para "hoje" no dia da gravação, já que a data não foi informada.

## Fora do escopo

- Somar Google Ads, GA4 ou Shopify nos números do Início, do Desempenho e das Metas. Essas telas continuam lendo só a
  Meta Ads (é como o produto funciona hoje), e as outras fontes aparecem em Integrações e nos dashboards.
- Conectar de verdade Google Ads ou Shopify (OAuth, sincronização). Isso continua sendo a fase 5.
- Um "modo demonstração" no navegador ou um deploy separado.
- Mudar qualquer coisa que um cliente real veja.

## O que não pode acontecer (anti-objetivos)

- **Um cliente real ver algo diferente do que vê hoje.** Google Ads e Shopify continuam "Em breve" para todo mundo que
  não tem uma conexão delas no banco.
- **Um job da plataforma estragar a demonstração no meio da gravação:**
  - a sincronização virar "pediu nova autorização";
  - a detecção resolver os achados semeados;
  - a coleta do GEO ou do Mercado gastar dinheiro numa marca inventada;
  - o relatório mandar e-mail.
- **Afirmar coisa falsa sobre empresa real.** Os concorrentes podem ser marcas reais do setor, mas nada inventado sobre
  elas: os anúncios delas vêm da coleta de verdade, e nas respostas inventadas de IA do GEO elas só aparecem de forma
  neutra ou positiva.
- **O nome ou o domínio da marca de demonstração coincidir com uma empresa que existe.**
- **Segredo no repositório:** a senha da demonstração e as chaves ficam em variável de ambiente.

## Decisões tomadas (por Claude, para o Arthur revisar)

### A empresa

- **Marca:** e-commerce de casa e decoração, ticket médio de R$ 250 a R$ 320. O nome e o domínio são inventados e o
  construtor confere que não existem. Proposta: "Brisa Home", `brisahome.com.br`. Se o nome ou o domínio existirem,
  troca por outro do mesmo estilo e registra a escolha.
- **Vocabulário:** `vocabulario='venda'` e `vocabulario_automatico=false`, para mostrar receita, ROAS, compras e CPA.
- **Espaço, empresa, perfil:** um espaço próprio criado pela pessoa da demonstração, que é administradora. Mais 3 pessoas
  inventadas na equipe, que não fazem login nem recebem e-mail, para a tela de Equipe e o passo "equipe" do Comece por
  aqui.
- **Login:**
  - e-mail em `DEMO_EMAIL` e senha em `DEMO_SENHA`, os dois no `.env.local`;
  - a pessoa é criada pelo Supabase Auth admin, com o e-mail confirmado e os termos aceitos;
  - **o Arthur escolhe o e-mail e a senha.**
- **Dossiê completo:** marca, domínio, `tipo_de_negocio='ecommerce'`, tópicos, vantagem, descrição, ofertas, público e
  objetivos. Com isso a IA tem contexto e o passo "contexto" do Comece por aqui fica feito.

### Os dados de mídia (Meta Ads)

- **Conexão `meta_ads`:**
  - `estado='ativa'`, `conta_id` inventado (`act_9…`), `conta_nome` "Brisa Home · BRL";
  - `sincronizada_ate` = hoje, `ultima_sincronizacao_em` = agora, `historico_desde` = 13 meses atrás;
  - `proxima_sincronizacao_em = NULL` e `revisada_em = NULL`;
  - sem token em `interno.tokens_das_fontes`.
- **Estrutura:** 6 a 8 campanhas ao longo do ano, 3 a 4 ativas hoje. Os nomes seguem o padrão de nomes de
  Dados da empresa, por exemplo `[VENDAS] Prospecção · Lookalike`, `Remarketing · Catálogo`, `Black Friday`,
  `Coleção Verão`.
  - Objetivo `OUTCOME_SALES`, conjuntos `OFFSITE_CONVERSIONS:PURCHASE` e 2 a 4 anúncios por conjunto.
  - Cada anúncio tem `miniatura_url` de foto de produto de casa e decoração, de um banco de imagens com licença livre
    para uso comercial (Unsplash ou Pexels, URL https).
- **`midia_dias`:** 13 meses, por anúncio e por dia.
  - Gerados por função determinística (semente fixa), para que rodar de novo dê o mesmo desenho deslocado para a nova
    data.
  - Têm sazonalidade (Black Friday e Natal fortes, janeiro fraco) e ROAS subindo de cerca de 2,4x para 3,6x no ano.
  - `acoes` com o funil completo (`landing_page_view`, `omni_view_content`, `omni_add_to_cart`,
    `omni_initiated_checkout`, `omni_add_payment_info`, `omni_purchase`) e `valores.omni_purchase` = receita.
  - Também `midia_publico_dias` (idade e gênero), para as telas de público e criativo.
- **Desenhado para a detecção real encontrar a história.** Os achados vêm de `interno.detectar` rodando sobre esses
  dados, não de linhas inventadas. O construtor monta os últimos 14 a 30 dias para disparar pelo menos:
  - um CPA ou CPL subindo numa campanha (D1, D2 ou D3);
  - uma meta do mês em risco (G1, G2 ou G3);
  - uma oportunidade (B1 ou B2).
- **Depois da detecção:**
  - o script grava a `leitura` (interpretação, hipótese e recomendação, até 320 caracteres cada) em todo achado de
    `grupo='action'`, escrita por nós, para o job não gastar IA nisso;
  - a decisão do mês passado que deu certo ("pausar o conjunto X e mover verba para o remarketing") entra como achado
    `resolvido`, com a `decisao` preenchida e o histórico da verificação escrito ("a regra parou de disparar"), que é
    como o produto mostra decisão que funcionou (`interno.verificar_decisoes`). Achado `resolvido` não é tocado pela
    detecção, então editar meta na gravação não o muda. Um achado vivo fica em `visto`.
    (Decidido por Claude depois da revisão: `detectar` resolve achado `decidido` cuja regra parou de disparar.)
- **Metas do mês atual e do anterior:** receita/ROAS (principal), investimento e CPA. Uma batida, uma em risco. Mais uma
  meta por recorte em Dados da empresa.
- **Insights da IA:** uma linha em `insights_da_ia` com 5 a 6 itens escritos por nós, entre "melhorar" e "bem", e
  `dado_ate` = hoje.

### As outras fontes (Google Ads, GA4, Shopify)

**Código, para todo mundo, mas só aparece para quem tem a conexão no banco:**

1. Uma migration amplia `conexoes_fonte_check` com `'google_ads'` e `'shopify'`.
2. `IdDaFonte` passa a incluir as duas, no front (`src/features/integrations/fontes.ts`) e no servidor
   (`server/fontes/catalogo.ts`, `server/fontes/conector.ts`). As entradas do catálogo ganham `id`.
   - **O construtor confere** que, sem conexão no banco e sem app no deploy, as duas continuam "Em breve" para todo
     mundo (`real(f)` em `integracoes-empresa-real.tsx`).
3. **Shopify** entra como loja:
   - em `FAMILIAS.loja.fontes` e em `CONEXOES_DA_FONTE.loja`;
   - com `PRINCIPAL` = `loja_receita`;
   - com as mesmas chaves de `fonte_dias` da Nuvemshop (`pedidos`, `pedidosPagos`, `receita`, `unidades`,
     `clientesNovos`) e os recortes `total` e `produto`.
   - Os dashboards "E-commerce" e "Produtos" passam a funcionar com ela.
4. **Google Ads** ganha uma família de mídia paga em `fonte_dias`:
   - chaves `investimento`, `impressoes`, `cliques`, `conversoes` e `receita`, nos recortes `total` e `campanha`;
   - `PRINCIPAL` = investimento;
   - `CONEXOES_DA_FONTE.google_ads` passa a apontar para ela;
   - o predefinido "Meta Ads vs Google Ads" ganha peças: números lado a lado e série de investimento e receita por
     fonte.
   - Se a peça precisar de leitor novo, ele entra em `server/dashboards/fontes.ts`, no mesmo formato do `leitorDeFontes`.
5. Em `dashboard-screen.tsx`, o texto "O conector chega em breve" só aparece quando não há conexão.

**Dados da demonstração:**
- GA4, Google Ads e Shopify têm `fonte_dias` de 13 meses, coerentes com a Meta.
  - A receita da Shopify é maior que a atribuída à Meta, porque inclui orgânico, Google e direto.
  - As sessões do GA4 batem em ordem de grandeza com os cliques.
- As conexões seguem as mesmas regras da Meta: `ativa`, `proxima_sincronizacao_em = NULL`, sem token.

**Os outros cartões "Em breve" de Integrações** (Search Console, Nuvemshop, HubSpot, RD Station e o que mais houver):
- na conta de demonstração, Search Console também fica conectado (a família `busca` já existe);
- um CRM também fica conectado com dado (HubSpot, família `crm`, que já existe), comum em e-commerce. Isso enche o
  predefinido "Vendas" e tira o "Sem CRM conectado" do agente de CRM sem aumentar o uso da marca de demonstração.
  (Decidido por Claude depois da revisão.) O construtor procura outros pontos fora de Integrações que dependem de
  fonte e resolve do mesmo jeito: conectar com dado.
- os que não se aplicam a um e-commerce na Shopify somem da lista **só nessa empresa** (marca de demonstração, abaixo);
- o construtor lista quais sobraram e decide caso a caso entre conectar com dado ou esconder.

### Marca de demonstração na empresa

`empresas.demonstracao boolean not null default false`. Ela é usada só onde for barato e seguro:
- `fontes_a_sincronizar` e `pedir_sincronizacao` ignoram a empresa. Assim, clicar "Sincronizar agora" na gravação não
  estraga nada: o botão vira no-op e não tem efeito.
- O front esconde os cartões "Em breve" de Integrações quando a empresa aberta tem a marca. A marca chega pelo `/api/eu`
  ou pelo endpoint da empresa.
- Os jobs de GEO e Mercado ignoram a empresa, ou o script deixa `proxima_em` e `proxima_coleta_em` em 2100. **O
  construtor escolhe** o que for menor, desde que o resultado seja o mesmo.
- Os relatórios dela nunca mandam e-mail: `emails='{}'` no seed e, se for barato, o job pula a empresa.

A marca nunca aparece na tela e não muda nenhum número.

### Relatórios, dashboards, conversas e avisos

- **Relatórios:**
  - 3 relatórios: semanal da diretoria, mensal de mídia e resumo diário.
  - Têm agenda e `emails='{}'`.
  - Cada um tem 2 a 4 execuções `ok` no histórico.
  - O `corpo` é gerado pelo construtor de relatório de verdade (`server/relatorios`), em cima dos dados da demonstração.
    Os blocos de texto de IA são escritos por nós, para não depender de IA no seed.
  - Um dos relatórios tem link público.
- **Dashboards:**
  - Os predefinidos já enchem com os dados.
  - Mais 2 dashboards próprios com `spec` válida: "Criativos que mais vendem" e "Diretoria · mês".
  - Um link público.
- **Conversas da pessoa da demonstração, escritas por nós:**
  - 3 no Perguntar à IA, por exemplo "Por que o CPA da Prospecção subiu?" e "Quanto investir na Black Friday?";
  - 3 nos Agentes (plano de mídia, diagnóstico executivo, criativo);
  - as partes usam `data-answer` e `data-deliverable` no formato que as telas desenham.
- **Sino:** 6 a 8 avisos, entre achado, relatório pronto e GEO, alguns lidos e outros não.

### Mercado (Concorrentes e Tendências)

- **Projeto de mercado:** o domínio da marca, `etapa=5` e todas as etapas feitas.
- **Concorrentes:** 4 e-commerces reais de casa e decoração no Brasil (por exemplo Westwing, Mobly, Tok&Stok,
  Camicado), com dossiê escrito só com o que é público e verificável (o que vendem, para quem). Nada de "pontos fracos"
  inventados: o campo fica com observações neutras ou vazio.
- **Anúncios dos concorrentes:** vêm da coleta de verdade (o job diário do Mercado em produção). O construtor liga as
  páginas reais dos concorrentes e roda a coleta uma vez, dentro do limite do espaço. Se a coleta não estiver disponível
  na data, a seção mostra o estado normal dela e isso fica registrado.
- **Palavras da marca:** semeadas, com posições, histórico e `verificada_em` recente. O job não reescreve.
- **Tendências:** 5 termos reais do setor ("sofá retrátil", "mesa de jantar", "decoração sala"…), com dado real da
  DataForSEO.
- **Seções ao vivo do próprio domínio** (no Google, Tráfego, Backlinks): o domínio inventado não tem dado real. O
  construtor tenta semear `interno.mercado_cache` com a mesma chave que o servidor calcula, usando a própria função do
  servidor, com `expira_em` longo, e o script de atualização refaz isso no dia.
  - Se não der, essas seções ficam fora do roteiro da gravação e isso vai para o relatório.

### Monitor de GEO/AEO

- **Base:** `scripts/e2e/geo-semente.sql`.
  - A marca própria é a Brisa Home e as marcas concorrentes são as do Mercado (`concorrente_id` preenchido).
  - 20 perguntas em 4 temas, os 4 motores e 3 a 4 rodadas `pronta` nas últimas semanas, com a presença crescendo.
  - Respostas `extraida` com `extrator` na versão atual (`server/geo/extrator.ts`), menções, canais, citações e ações.
- **Monitor:** `ativo` com `proxima_em` em 2100, ou pulado pela marca de demonstração.

### IA ao vivo

- Por regra, Claude não digita chave de API. O Arthur cola a chave dele do OpenRouter (ou da Anthropic ou da OpenAI)
  em Integrações › Inteligência artificial, logado como a demonstração.
- Até lá, a reserva da plataforma (US$ 3 por mês) cobre o teste.
- O job das Insights e das leituras não roda para a demonstração (`revisada_em = NULL`, leituras pré-preenchidas).

### Os comandos

Em `scripts/demo/`, rodam da máquina do Arthur com o `.env.local` (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `DEMO_EMAIL`,
`DEMO_SENHA`):

- `npm run demo:criar`: cria a pessoa, o espaço, a empresa e tudo acima. É idempotente: se a empresa existir, apaga os
  dados dela e recria.
- `npm run demo:atualizar`: desloca tudo para terminar hoje (regera `midia_dias` e `fonte_dias`, acerta os carimbos de
  sincronização, roda `interno.detectar`, regrava leituras e decisões, renova o cache do Mercado). **Rodar na manhã da
  gravação.**
- `npm run demo:apagar`: remove a empresa, o espaço e as pessoas da demonstração.

Tudo passa pelo cliente com a chave secreta, em funções do banco ou em inserts diretos. Nada passa pela API publicada,
exceto o que precisar do token de quem está logado.

### Documentação

- **Nova PD em `decisions.md`, "Conta de demonstração":** uma empresa marcada, invisível aos clientes, é exceção
  explícita à PD-087. Os dados de exemplo continuam proibidos em qualquer conta real.
- Mais:
  - o contrato de Integrações em `screen-contracts.md` (Google Ads e Shopify com `id`, e os cartões escondidos na
    demonstração);
  - o ADR-002 › Notas de implementação (o novo CHECK e as famílias);
  - o README em `scripts/demo/`;
  - uma linha no CLAUDE.md sobre os comandos.

## Validação

- `npm run typecheck && npm run lint && npm run build`, guard selftest, `npm run db:test` (há migration) e `npm run e2e`
  (há mudança em fontes).
- Um teste de banco novo mostra que, sem conexão, `google_ads` e `shopify` não aparecem para uma empresa comum.
- **Conferência no navegador**, logado como a demonstração, em 1440 px, tela por tela do menu:
  - nenhuma ocorrência de "Beta", "Em breve", "exemplo", "conecte", "sincronização" ou "pendente";
  - nenhum número "—" onde deveria haver valor;
  - prints de cada tela para o Arthur.
- Conferir uma conta comum (a do e2e) e ver que Integrações continua igual.

## Ordem de publicação e quem faz cada passo

(Decidido por Claude depois da revisão.) Os comandos leem `SUPABASE_URL` e `SUPABASE_SECRET_KEY` do ambiente, então
rodam contra o banco local do `npm run e2e` ou contra produção, sem mudança.

1. Código e migration num branch. O seed roda primeiro no banco local, e Claude confere tela por tela no navegador
   local com o login de teste da demonstração. Sem as chaves da DataForSEO e da SearchAPI no local, Concorrentes
   (anúncios), Tendências e as seções ao vivo do domínio só são conferidos em produção.
2. **Push para produção com o OK do Arthur.** A migration precisa estar no banco antes do seed.
3. Claude roda `demo:criar` contra produção com a chave secreta do `.env.local`. O Arthur aprovou a conta de demonstração
   em produção em 05/11. A coleta de anúncios dos concorrentes e as Tendências vêm do job diário do Mercado, sem clique.
4. O Arthur entra com o login da demonstração, cola a chave da IA e confere. Claude não digita senha em produção.
5. Na manhã da gravação, `demo:atualizar`.

## O que fica para o construtor

- A forma exata das curvas, os nomes das campanhas e os textos (leituras, conversas, relatórios). Têm que ser
  plausíveis, em português, seguindo a voz do DESIGN.md (sem travessão, sem "AI slop").
- Script em TypeScript (tsx) ou SQL gerado.
- Os detalhes de onde a marca de demonstração entra, dentro do que está acima.
- Quais imagens usar, dentro da licença livre.
