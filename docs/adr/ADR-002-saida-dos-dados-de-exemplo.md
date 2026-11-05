# ADR-002 — Saída dos dados de exemplo: backend, login, primeira fonte e modelo de IA

Status: Aceito (Q46 A · Q47 A · Q48 A → PD-060 · Q49 A)
Data: 2026-09-24
Produto: PRD § 6 (V1: cadastro, workspaces, integrações iniciais) · § 8 (cadastro e autenticação) · § 15 (integrações) · § 32 (requisitos não funcionais) · § 35 (dependências) · PD-043 · PD-053 · PD-057 · PD-059 · ADR-001

## Contexto

O protótipo roda só no navegador, com o seed de duas empresas (PD-036 · PD-040). Para uma pessoa usar o produto com os próprios números faltam quatro decisões que o CLAUDE.md lista como não tomadas (backend geral, auth, API layer) ou que o PRD deixa pendentes (§ 39: integrações da V1, frequência de sincronização, definição econômica do crédito).

O que já está decidido e não muda:
- Agentes e Copiloto no Mastra, conversa no AI SDK + AI Elements; trocar o mock pelo servidor é trocar o transporte (ADR-001).
- As telas, o menu (PD-044), o conectar em 3 passos com escolha de conta (PD-043), os perfis Administrador e Membro (PD-053), os créditos e o preço (PD-057 · PD-059).

O que o PRD exige de qualquer escolha:
- Cadastro com nome, e-mail e senha; validação de e-mail; recuperação e troca de senha; sessão; exclusão da conta (§ 8).
- Workspaces isolados: ninguém acessa workspace sem autorização (§ 8 · § 9 · § 32).
- Integrações: autenticar, escolher conta, sincronizar, mostrar status e última atualização, avisar falha, reconectar, remover, respeitar limites da API (§ 15).
- Proteção de credenciais, revogação de integrações, registro de eventos críticos, LGPD, transparência sobre o uso de dados pela IA, processamento assíncrono, retentativas e histórico de sincronização (§ 32).
- V1 de integrações: Google Ads, Meta Ads e Google Analytics. CRM, Shopify e Nuvemshop ficam para a V2 (§ 6 · § 34).

## Decisão

O usuário deixou a escolha comigo (2026-09-24, "pode decidir"); valem as recomendações da proposta.

```
Q46 A  backend e hospedagem   Vercel + Supabase: app e API do Mastra na Vercel (@mastra/deployer-vercel);
                              Postgres, login e arquivos no Supabase; jobs com Vercel Cron e Inngest;
                              banco e funções em São Paulo
Q47 A  login                  Supabase Auth; workspaces, convites e papéis (PD-053) em tabelas nossas,
                              isoladas por política de acesso no banco (RLS)
Q48 A  primeira fonte real    Meta Ads; Google Ads + GA4 em seguida (a decisão de produto é a PD-060)
Q49 A  modelo e custo         modelo padrão Claude Opus 5 (claude-opus-5); custos em créditos (PD-057) e
                              preço (PD-059) ficam como estão até medir com a API no ar; revisão antes do lançamento
                              (2026-10-01, PD-084: Claude Opus 5.5 no lugar do Opus 5, mesma regra de medir antes)
```

Implementação só quando o usuário pedir, na ordem de Consequências › Ordem de trabalho.

## Arquitetura-alvo

```
Navegador   React · Vite · as telas de hoje
   │  sessão do login · HTTPS
   ▼
API         Mastra (Hono) ── Copiloto e agentes (ADR-001) · dados das telas · retorno do OAuth das fontes
   │                      └─► modelo de IA (Q49)
   ▼
Postgres    workspaces · pessoas e papéis · fontes conectadas (tokens cifrados) · métricas por dia
            · achados · decisões · razão de créditos · memória das conversas (Mastra)
   ▲
   │  jobs agendados: sincronizar · regras de detecção · rotinas · relatórios agendados
Meta Ads · Google Ads · GA4                         Shopify · Nuvemshop na V2
```

Região: banco e funções em São Paulo. O modelo de IA roda fora do Brasil, o que é transferência internacional de dados pela LGPD: precisa constar na política de privacidade e no contrato, junto da transparência sobre o uso de dados pela IA que o PRD pede.

## Opções avaliadas

Em negrito, a escolhida.

### Q46 — Backend e hospedagem

| | Opção | A favor | Contra |
|---|---|---|---|
| **A** | **Vercel + Supabase** (escolhida) · app e API do Mastra na Vercel (`@mastra/deployer-vercel`), Supabase para Postgres, login e arquivos, jobs com Vercel Cron e um executor com retentativas (Inngest, que o Mastra suporta) | poucas peças; o preview por PR continua; custo começa baixo e cresce com uso; dados em São Paulo | job longo precisa ser quebrado em etapas (no plano Pro, a função vai até 800 s; 30 min em beta) |
| B | Vercel no front + servidor Node sempre ligado (Railway, Render ou Fly) com Mastra, cron e fila + Postgres | processos longos e cron sem limite de tempo, tudo num lugar | servidor pago 24 h mesmo parado; deploy, escala e monitoramento ficam com a gente |
| C | Nuvem grande gerenciada (AWS ou Google Cloud) | máximo controle e conformidade | exige alguém de infraestrutura; cedo demais para a V1 |

### Q47 — Login

| | Opção | A favor | Contra |
|---|---|---|---|
| **A** | **Supabase Auth** (escolhida, junto com Q46 A) · workspaces, convites e papéis (PD-053) em tabelas nossas, isoladas por política de acesso no banco (RLS) | cobre o § 8 inteiro; login com Google opcional; sem fornecedor a mais; o isolamento entre workspaces fica no banco | convites e troca de papel são código nosso |
| B | Clerk · organizações, convites e papéis prontos | telas prontas em pt-BR; menos código de conta | mais um fornecedor, cobrado por usuário acima da franquia gratuita; telas precisam seguir a marca (PD-045) |
| C | Better Auth · biblioteca aberta dentro da nossa API | sem fornecedor; tudo no nosso banco | e-mails, recuperação de senha e segurança de sessão ficam para a gente manter |

### Q48 — Primeira fonte com dado real

| | Opção | A favor | Contra |
|---|---|---|---|
| **A** | **Meta Ads** (escolhida), com Google Ads e GA4 logo depois | é a fonte dos principais achados do protótipo nas duas empresas (orçamento 267% do previsto, CPA +21% na Prospecção, CPL +40% no Implante); é a aprovação mais demorada, e a revisão pede o fluxo funcionando: construir primeiro adianta o pedido | a revisão do app e a verificação da empresa podem levar semanas; até lá, só as contas de quem administra o app |
| B | Google Ads + GA4 juntos | mesmo projeto no Google Cloud e a mesma autorização; o acesso inicial sai ao pedir; o GA4 traz o funil do site | sem Meta, a maior parte dos achados do seed fica sem dado real |
| C | Loja (Shopify ou Nuvemshop) | receita e pedidos reais da Norte | o PRD põe e-commerce na V2; a Aurora não tem loja (PD-040) |

### Q49 — Modelo de IA e o custo do crédito

O modelo padrão dos agentes é o **Claude Opus 5** (`claude-opus-5`). A conta abaixo é estimativa, não medição: US$ 1 = R$ 5,50; uma resposta do Perguntar à IA = 3 chamadas ao modelo, 40 mil tokens de entrada (25 mil em cache) e 3 mil de saída; uma entrega de agente = 5 chamadas, 120 mil de entrada (80 mil em cache) e 8 mil de saída.

```
                       preço (US$ por milhão de tokens,    resposta do        entrega de
                       entrada / saída / leitura de cache)  Perguntar à IA     agente
Claude Opus 5          5 / 25 / 0,50                        ~R$ 0,89           ~R$ 2,42
Claude Sonnet 5        2 / 10 / 0,20                        ~R$ 0,36           ~R$ 0,97
Claude Haiku 4.5       1 / 5 / 0,10                         ~R$ 0,18           ~R$ 0,48

o que se cobra hoje    1 crédito = R$ 0,40 a R$ 0,50        1 crédito          3 a 15 créditos = R$ 1,20 a R$ 7,50
(PD-057 · PD-059)
```
Leitura: com o Opus 5, a resposta do Perguntar à IA custaria cerca do dobro do crédito, e o agente de 3 créditos também não se paga. A entrega de 5 créditos fica no limite; de 8 para cima, cobre o custo com folga. A rotina de hora em hora só gasta crédito quando avisa (PD-057): para não virar prejuízo, a checagem de cada hora precisa ser regra, e o modelo só roda quando há o que avisar.

| | Opção | Efeito |
|---|---|---|
| **A** | **Medir antes de fixar** (escolhida) · com a API no ar, rodar as perguntas e entregas do seed e medir tokens e custo reais; aí ajustar o custo em créditos (PD-057) ou o preço (PD-059) | nada muda até ter o número |
| B | Opus 5 em tudo e custo em créditos maior já: o Perguntar à IA passa a 2 créditos e os agentes de 3 créditos passam a 5 | mantém o modelo; muda PD-057 e as telas de custo |
| C | Opus 5 nos agentes; Sonnet 5 no Perguntar à IA e nas rotinas | mantém os custos atuais em créditos, com margem pequena no Perguntar à IA |

## Consequências

### O que começar já (depende do usuário, corre em paralelo)

| O quê | Onde | Para quê | Prazo típico |
|---|---|---|---|
| Domínio do produto com política de privacidade e termos publicados | domínio da The Growth | Meta e Google exigem as duas páginas no domínio do app | — |
| Verificação da empresa na Meta | Meta Business, com CNPJ e documentos | pré-requisito da revisão do app | pode levar semanas |
| App na Meta for Developers com a Marketing API | developers.facebook.com | desenvolver com as próprias contas; depois pedir `ads_read` com acesso avançado (revisão com vídeo do fluxo) e o nível Full Access da Marketing API (500 chamadas em 15 dias com menos de 15% de erro) | revisão: variável |
| Projeto no Google Cloud, tela de consentimento OAuth e domínio verificado | Google Cloud Console · Search Console | desde 9 set 2026 o acesso ao Google Ads é do projeto, sem token de desenvolvedor (conta de administrador só para vincular contas pela API); a verificação de marca é pré-requisito para pedir o nível Basic | Explorer: pode sair ao pedir · Standard: cerca de 10 dias úteis |
| Verificação do escopo do GA4 (`analytics.readonly`, sensível) | Google Cloud, Verification Center | sem ela, há limite de usuários e a tela de app não verificado | 3 a 5 dias úteis |
| Conta na Anthropic com faturamento | Claude Console | medir o custo real (Q49) | imediato |

Níveis de acesso ao Google Ads, por projeto: Test (só contas de teste) · Explorer (2.880 operações por dia em contas reais, suficiente para um piloto) · Basic (15 mil por dia, pede verificação de marca) · Standard (sem limite, auditoria manual).

### Ordem de trabalho

```
1 fundação         login · workspaces e papéis · banco · API no ar
2 Meta Ads         conectar de verdade (PD-043) · primeira sincronização · métricas por dia · status e falha
3 telas com dado   Início · Desempenho · Metas · achados (regras de detecção sobre o banco)
4 IA real          Copiloto e agentes no Mastra · débito de créditos no servidor · medir custo (Q49)
5 segunda fonte    Google Ads + GA4 (PD-060)
```
As telas de hoje não mudam: os mocks viram leituras da API, empresa por empresa, e o seed segue como dados de exemplo enquanto a conta não tem fonte conectada. Telas novas, só as de conta (cadastro, entrar, recuperar senha, aceitar convite): cada uma precisa de contrato validado em `screen-contracts.md` antes da fase 1.

## Notas de implementação

### 2026-09-29 · Fase 1, primeira parte: banco e API (sem tela)

Pedido do usuário ("B, pode seguir"): contratos das telas de conta para validar e, em paralelo, banco e API.

```
supabase/migrations/20260929120000_fundacao.sql   espaços · empresas · pessoas · membros (perfil por empresa) · convites
                                                   · planos · eventos, com RLS em todas as tabelas
supabase/config.toml                               login: e-mail confirmado, senha de 8+ com letra e número
scripts/db-test/                                   npm run db:test: Postgres local + stub do Supabase + testes
server/ · api/index.ts                             API: Hono + servidor do Mastra, numa Vercel Function
```

- **Isolamento no banco.** Quem lê uma empresa é membro dela; convites e eventos, só o Administrador; o hash do token do convite ninguém lê. Membros e convites só mudam pelas funções do banco (`criar_espaco` · `criar_empresa` · `convidar` · `reenviar_convite` · `cancelar_convite` · `ver_convite` · `aceitar_convite` · `trocar_perfil` · `remover_membro` · `eu`), que conferem perfil e limite do plano e gravam o evento (PRD § 32). Os testes provam, entre outros: quem é de fora não vê nada; a Administradora da Norte não vê a equipe nem os eventos da Aurora, do mesmo espaço; 5 pessoas únicas no espaço com o convite pendente ocupando vaga (PD-053); convite só para a conta do e-mail convidado, já confirmado; reenviar anula o link antigo.
- **API na mesma Vercel das telas**, com o adaptador `@mastra/hono`, e não com o `@mastra/deployer-vercel` que a Q46 citava: o deployer gera o `.vercel/output` do projeto inteiro e tomaria o lugar do app; para app existente, a doc do Mastra indica o adaptador. O preview por PR segue levando tela e API juntas, na mesma origem (sem CORS). Função em São Paulo (`gru1`, `vercel.json`). Conferido com `vercel build` local: função de 110 MB (limite de 250 MB).
- **Login na API**: `@mastra/auth-supabase` confere o token da sessão; a autorização é a RLS, porque a API chama o banco com o token da própria pessoa, nunca com a chave secreta. Memória de conversa amarrada ao id de quem está logado (`mapUserToResourceId`). Rotas: `GET /api/saude` · `GET /api/eu` · `POST /api/espacos` · `POST /api/convites/ver` (sem login) · `POST /api/convites/aceitar`. O token do convite vai no corpo, fora dos logs de acesso.
- **Sem as variáveis, a API fica fechada**: toda rota responde 503 e `/api/saude` diz o nome do que falta (`.env.example`). Nada do Mastra fica exposto sem login.
- **Regras da fundação**: quem gerencia o espaço é quem o criou (PD-078, numa função só: `interno.gere_espaco`); cada pessoa cria um espaço, porque ainda não há cobrança e cada espaço vem com a franquia; todo espaço novo começa no Performance (PD-053); convite vale 7 dias.

Falta para fechar a fase 1: validar os contratos 20 a 20.3 e responder Q72 a Q75; projeto do Supabase em São Paulo com as variáveis na Vercel; e-mail do produto (Q74), sem o qual o cadastro e o convite não chegam a quem é de fora; telas de conta; e trocar a pessoa e as empresas do seed pela `/api/eu`.

### 2026-09-29 · Q74 A: e-mail do produto pelo Resend

Respondida com Q72, Q73 e Q75 ("A em todas").

```
Supabase Auth ──SMTP do Resend──► confirmar e-mail · senha nova      modelos em português: supabase/templates/
API ───────────API do Resend────► convite                            server/email.ts
remetente      domínio do produto, verificado no Resend (o mesmo que publica termos e política)
```

- Os links do e-mail voltam para a origem de quem pediu (produção ou preview) e trazem o `token_hash`: a tela confirma com `verifyOtp`, então o link abre em qualquer aparelho e um leitor de e-mail que só visita o link não gasta o token.
- Na Vercel: `RESEND_API_KEY` e `EMAIL_REMETENTE` (ex.: `The Growth <convites@dominio>`). No Supabase: SMTP próprio com o Resend (Authentication › SMTP), os dois modelos de `supabase/templates` e as URLs de retorno de produção e preview.
- Sem `RESEND_API_KEY` a API não finge o envio: convidar responde `email_sem_configuracao` e o convite não é criado.
- Alternativas avaliadas: Amazon SES em São Paulo (dados no Brasil, liberação mais demorada) e um provedor que a empresa já usasse. O e-mail só leva nome, e-mail e link; a transferência internacional já existe pelo modelo de IA e consta na política de privacidade.

### 2026-09-29 · Fase 1, segunda parte: login, empresa real e equipe

Depois de "Contratos ok, A em todas" (Q72 a Q75 · PD-078 · PD-079 · PD-080).

```
navegador   supabase-js só para o login (src/lib/conta) · sessão em app/conta.tsx · telas 20 a 20.3 (features/conta)
            empresa real: COMPANY_KEY guarda o id do banco; a última /api/eu fica neste navegador para a carga
            os módulos do seed seguem lendo a Norte por baixo, mas a shell não monta tela de dado: lacuna no lugar
            o que é da empresa real fica em chaves `real:<id>:` (lib/persist.ts), longe dos exemplos
API         + GET /api/empresas/:id/equipe · POST /api/empresas/:id/convites · POST /api/convites/:id/reenviar
            · POST /api/convites/:id/cancelar · PATCH e DELETE /api/empresas/:id/membros/:pessoa
            · POST /api/espacos/:id/empresas; e-mail do convite pelo Resend (server/email.ts)
banco       + public.equipe(empresa): membros, convites (só Administrador) e vagas do espaço
e-mail      supabase/templates: confirmar e senha nova em português, link com token_hash para a origem de quem pediu
```

- **Só duas variáveis vão para o navegador**, copiadas uma a uma no `vite.config.ts` (URL do Supabase e chave publicável), mais os endereços dos termos. Nunca um prefixo inteiro: a chave secreta não entra no bundle.
- **Link do convite** usa `APP_URL` ou, na Vercel, o endereço do próprio deploy; nunca o `Host` da requisição, que um cabeçalho forjado trocaria por outro domínio.
- **Teste de ponta a ponta** (`npm run e2e`, `scripts/e2e`): compila o Supabase Auth do código (uma vez, pelo proxy de módulos do Go), sobe Postgres, um gateway no lugar do Kong que repassa `/auth/v1` e atende `/rest/v1/rpc` com o papel e as claims do JWT (como o PostgREST, só para `rpc`, que é o que a API usa), um receptor de SMTP e um Resend de mentira; e percorre no Chromium: sem sessão vai a Entrar, erros de campo e de senha, criar conta, confirmar pelo e-mail, primeiro acesso, lacuna da empresa real, Perguntar à IA sem dado, seletor com os exemplos, convidar, convite repetido, vagas do plano, Sair, aceitar o convite com outra conta, Membro sem ações, recuperar senha, link usado e celular em 390 px. Passou inteiro em 2026-09-29.

Para usar de verdade (depende do usuário):

```
Supabase   projeto em São Paulo · `npx supabase link` + `npx supabase db push` (as duas migrations)
           Authentication: Site URL = domínio do produto; Redirect URLs = produção e
           https://*-arthur7114s-projects.vercel.app/** (preview); SMTP próprio com o Resend;
           modelos de supabase/templates colados no painel (Authentication › Emails › Templates: "Confirm signup" e
           "Reset password"; nunca `npx supabase config push`, que troca Site URL e Redirect URLs pelos de localhost)
Vercel     SUPABASE_URL · SUPABASE_PUBLISHABLE_KEY · RESEND_API_KEY · EMAIL_REMETENTE · URL_TERMOS · URL_PRIVACIDADE
           (Production e Preview); a proteção de deploy (Vercel Authentication) está ligada em todos os *.vercel.app:
           quem é de fora da equipe só abre o link do e-mail com o domínio do produto ou com a proteção ajustada
Resend     domínio do produto verificado
```

Com isso a fase 1 fecha. A próxima é a fase 2: conectar a Meta Ads de verdade (PD-043 · PD-060).

### 2026-09-30 · Links pelo domínio do produto

Resposta do usuário ("Domínio do produto"): os links do e-mail (confirmar, senha nova, convite) e o retorno do login da Meta usam o domínio próprio da The Growth, ligado ao projeto na Vercel. A proteção de deploy do projeto é `all_except_custom_domains`: o domínio próprio abre para quem é de fora, e os `*.vercel.app` seguem só para a equipe.

```
Vercel     domínio próprio no projeto · APP_URL = https://<domínio> só em Production
           (no preview, sem APP_URL, os links vão para o endereço da branch, protegido)
Supabase   Site URL = https://<domínio>
Meta       URI de redirecionamento exata (modo estrito): https://<domínio>/api/fontes/meta_ads/retorno
```

### 2026-09-30 · Fase 2: Meta Ads de verdade

Pedido do usuário ("pode seguir para a fase 2"). Numa empresa real, a Meta Ads conecta nos mesmos 3 passos (PD-043), importa o histórico, sincroniza por dia e mostra as falhas da PD-055. As telas de dado seguem na lacuna, agora com o estado da fonte; ler o dado é a fase 3.

```
Integrações ─Conectar─► POST /api/empresas/:id/fontes/meta_ads/autorizar → { url } do login da Meta
                        (configuração do Login para Empresas, META_CONFIG_ID; sem ela, o escopo ads_read)
   ◄── GET /api/fontes/meta_ads/retorno?code&state      state assinado: empresa · pessoa · origem · 10 min
       código → token de longa duração → cifrado (AES-256-GCM, CHAVE_DOS_TOKENS) → interno.tokens_das_fontes
   ──► /integrations?conectar=meta_ads → ② GET …/contas (/me/adaccounts, com o motivo da conta que não se escolhe)
   ──► POST …/conta { id }: nome, moeda e fuso vêm da Meta, não do navegador → primeira sincronização

fila     fontes_a_sincronizar: conexões na hora, cada uma com prazo (dois jobs nunca pegam a mesma)
job      GET /api/tarefas/sincronizar · Authorization: Bearer CRON_SECRET (agenda: Supabase Cron, de hora em hora · PD-082)
carona   a tela lê GET …/conexoes; conexão na hora → a API roda a rodada dela depois de responder (waitUntil)
         escolher conta, reconectar e Tentar agora puxam a rodada na hora
rodada   primeira: 13 meses (PD-081) até ontem, janelas de 30 dias, cada janela gravada; continua de onde parou
         diária: os últimos 28 dias de novo (a Meta corrige o dado até 28 dias depois)
banco    conexoes · sincronizacoes · midia_entidades (campanha, conjunto, anúncio) · midia_dias (anúncio × dia,
         investimento, impressões, cliques, cliques no link, ações e valores por tipo em jsonb)
```

- **Chave secreta do Supabase só nas funções `fonte_*`** (token da fonte e job), e só depois de a sessão dizer que a pessoa é Administrador (`sou_admin`). O navegador nunca vê o token; quem lê o banco, mesmo com a chave secreta, vê só o texto cifrado. Conectar, escolher, trocar, tentar agora e desconectar conferem o perfil no banco; métricas e entidades têm RLS de leitura por quem é da empresa.
- **Falhas (PD-055)**: token inválido ou sem permissão (códigos 190, 102, 10, 200 a 299) → Autorização expirada, a fonte para até Reconectar; com a conta de antes, reconectar volta a sincronizar sem o passo ②. Limite de uso (4, 17, 32, 613, 80000 a 80014) → nova tentativa em 15 min; outro erro → em 1 h. Dado demais numa chamada (100 · 1487534) ou tempo esgotado → janela de 7 dias, depois de 1.
- **Até ontem, no fuso da conta**: o dia de hoje ainda muda, e "sincronizada até" diz um dia fechado.
- **Nomes pelas métricas**: campanha arquivada não vem na lista de campanhas, mas o gasto dela vem nas métricas, com o nome (`fonte_gravar_nomes`, sem apagar status e orçamento da lista). Orçamento vem na menor unidade da moeda (sem centavos em JPY, CLP, COP e KRW).
- **Desconectar** apaga o token e mantém o dado. Não revoga na Meta: `DELETE /me/permissions` derrubaria todos os tokens da pessoa neste app, inclusive os das outras empresas que ela conectou. Quem quiser tira o app no Meta (Configurações do negócio › Integrações).
- **Trocar conta**: primeira sincronização da nova; quando termina, o dado da conta anterior sai.
- **Vercel Hobby**: cron uma vez por dia, em algum minuto da hora marcada; função até 300 s (`vercel.json`). Substituído em 2026-10-01: a agenda passou ao Supabase Cron, de hora em hora (PD-082, nota abaixo).
- **Sem as variáveis da Meta** a linha fica "Em breve" (`disponiveis` vazio) e o job responde 503.
- **Ações por tipo**: o banco guarda todos os tipos que a Meta devolve; o resultado é o evento agrupado (`omni_purchase` para vendas, `lead` para leads · PD-081), e trocar não pede sincronizar de novo.
- **Teste**: `npm run db:test` (fila, prazo, gravação, rodada parcial e completa, conta anterior, isolamento, falhas) e `npm run e2e` contra uma Meta de mentira (`scripts/e2e/meta-falsa.mjs`: login com Permitir e Cancelar, contas, campanhas em duas páginas, métricas por dia, token revogado e erro temporário). Passou inteiro em 2026-09-30: conectar, cancelar, conta encerrada, 13 meses em janelas de 30 dias, job com e sem o segredo, reimportar 28 dias, expirar, reconectar, erro, tentar agora, Membro sem botões, trocar conta e desconectar.

Para usar de verdade (depende do usuário, além do da fase 1):

```
Meta       app do tipo Empresa em developers.facebook.com, com a Marketing API
           Login da Meta para Empresas: uma configuração com ads_read → o id dela em META_CONFIG_ID
           URI de redirecionamento: https://<domínio>/api/fontes/meta_ads/retorno (+ o da branch, para testar o preview)
           até a revisão, só quem tem papel no app conecta; para clientes: ads_read com acesso avançado,
           verificação da empresa e política de privacidade dizendo como apagar os dados
Vercel     APP_URL (só Production) · SUPABASE_SECRET_KEY · CHAVE_DOS_TOKENS (32 bytes: `openssl rand -base64 32`)
           · CRON_SECRET · META_APP_ID · META_APP_SECRET · META_CONFIG_ID
Supabase   `npx supabase db push` (a migration das fontes)
```

A próxima é a fase 3: as telas da empresa real lendo este dado (Início, Desempenho, Metas, achados), com o resultado da PD-081.

### 2026-10-01 · Pipeline no Supabase, de hora em hora (PD-082)

Decisão do usuário ("A, de hora em hora"), depois de descartar um lake (trabalho e custo), um ELT pronto (Fivetran, Airbyte: feitos para a empresa ler os próprios dados, não o login de cada cliente) e o n8n no pipeline (os tokens e a chave secreta sairiam do servidor; fluxo sem teste).

```
Supabase Cron (pg_cron) ── minuto 5 de cada hora ──► pg_net GET <app_url>/api/tarefas/sincronizar   (Vault: app_url · cron_secret)
                                                        │ responde 202 e roda depois (waitUntil, até 300 s)
                                                        ▼
                                fila fontes_a_sincronizar ──► rodada por conexão
                                   primeira   13 meses até hoje, janelas de 30 dias
                                   hora       últimos 3 dias até hoje (hoje parcial)
                                   revisão    últimos 28 dias, uma vez por dia (20 h depois da anterior)
                                                        ▼
                                midia_dias (bruto) ──► midia_dias_da_empresa · midia_por_entidade ──► telas
```

- `supabase/migrations/*_hora_em_hora.sql`: `conexoes.revisada_em`, os tipos de rodada `hora` e `revisao`, a fila devolvendo a última revisão, e rodada que termina ou falha depois de desconectar não reativa a conexão (antes, uma rodada em andamento podia voltá-la a Ativa sem token).
- `supabase/migrations/*_agenda.sql`: liga `pg_cron` e `pg_net` e agenda o job; fora do Supabase (testes locais) a agenda fica de fora com um aviso. Sem os dois segredos no Vault, a chamada não sai.
- A rodada completa marca a próxima para 50 min depois: a agenda das HH:05 sempre a encontra na hora. A tela aberta continua puxando a primeira sincronização e o Tentar agora.
- Sem `?esperar=1` o job responde 202 na hora, porque o pg_net não espera a rodada inteira; com ele, devolve o resumo (teste e chamada manual).
- O cron da Vercel saiu do `vercel.json`.
- O domínio do produto importa aqui também: a agenda chama o `app_url`, e só o domínio próprio fica fora da proteção de deploy da Vercel.
- Teste de ponta a ponta: rodada de hora (3 dias até hoje), revisão (28 dias), chamada da agenda respondendo 202. Passou inteiro em 2026-10-01.

Para usar de verdade (além do da fase 2):

```
Supabase   `npx supabase db push` (as migrations de leitura, hora em hora e agenda)
           SQL Editor, uma vez:
             select vault.create_secret('https://<domínio do produto>', 'app_url');
             select vault.create_secret('<o mesmo CRON_SECRET da Vercel>', 'cron_secret');
           conferir em Integrations › Cron o job "sincronizar-fontes" e o histórico das chamadas
Vercel     CRON_SECRET (o mesmo do Vault)
```

Quando entrarem Google Ads, GA4 e loja, ou dezenas de contas: um orquestrador de tarefas (Inngest ou Trigger.dev) sobre a mesma fila, para passos com nova tentativa, limite por conta e rodadas maiores que 300 s.

### 2026-10-01 · Fase 3: as telas da empresa real leem a Meta Ads (PD-083)

Q79 a Q83 decididas por Claude a pedido do usuário ("Pode decidir. Siga design patterns de mercado"): A em todas.

```
banco    midia_dias_da_empresa · midia_por_entidade (leitura, `*_leitura.sql`)
         metas · regras_desligadas · achados + interno.detectar (`*_metas_e_achados.sql`)
API      GET  /api/empresas/:id/midia?de&ate&comparar(anterior|ano|nenhum)[&campanha]
         GET  /api/empresas/:id/midia/entidades?nivel(campanha|conjunto|anuncio)&de&ate&comparar[&pai|&id]
         GET  /api/empresas/:id/metas · POST /api/empresas/:id/metas · DELETE /api/empresas/:id/metas/:metrica
         PUT  /api/empresas/:id/regras/:regra · GET /api/empresas/:id/achados · POST /api/achados/:id/triagem
telas    Início · Desempenho · detalhe da campanha · Metas · Achados · detalhe do achado (`*-empresa-real.tsx`)
         Dashboards · E-commerce · Relatórios · Marketing OS seguem na lacuna de fonte
```

- As funções de leitura e de metas e achados rodam com a sessão da pessoa e conferem se ela é da empresa (`interno.e_membro`); a chave secreta não entra. Metas, regras e triagem: Administrador e Membro (Q81 A).
- As regras rodam no banco ao fim de cada rodada (concluída ou com falha) e a cada meta salva ou excluída; não há job à parte. Números e volumes mínimos em `detection-rules.md` › Implementação.
- A tela lê com um fetch simples por tela (`lib/conta/dados.ts`), sem biblioteca de cache.
- Teste de banco: `fundacao_5_achados.test.sql` (metas, regras, cada regra disparando e fechando, triagem e permissão). Teste de ponta a ponta: Início, Desempenho até o anúncio, detalhe da campanha, meta criada pelo Membro ou Administrador virando achado G2, adiar e registrar decisão. Passou inteiro em 2026-10-01.

Para usar de verdade (além do das fases 1 e 2): `npx supabase db push` leva as migrations de metas e achados. Nada novo na Vercel.

A próxima é a fase 4: a IA de verdade (Mastra, ADR-001) na interpretação dos achados, no "O que mudou" do Início e no Perguntar à IA da empresa real, só quando o usuário pedir.

### 2026-10-01 · Fase 4: a IA de verdade na empresa real (PD-084)

Pedido do usuário ("pode seguir para a fase 4"); Q84 a Q88 respondidas com "A em todas".

```
Perguntar à IA ── POST /api/empresas/:id/perguntar ── Copiloto (Mastra · Claude Opus 5.5)
                     │ sessão da pessoa: contexto_da_pergunta (saldo) · ferramentas leem midia_* · metas · achados
                     │ resposta com dado → cobrar_resposta (1 crédito do espaço) · gravar_conversa (de quem pergunta)
                     └ chave secreta → ia_registrar_uso (interno.uso_da_ia)
job de hora em hora ── rodadas da Meta Ads (até 200 s) ── escreverComIA (no que sobra dos 300 s)
                     ├ ia_achados_para_ler → ia_contexto_do_achado → leitura (1 chamada) → ia_gravar_leitura
                     └ ia_empresas_para_insights (depois da revisão) → ia_contexto_da_empresa → ia_gravar_insights
Créditos ──────────── creditos_do_espaco · pedir_creditos → e-mail ao time → interno.lancar_recarga (SQL Editor)
```

- `supabase/migrations/*_ia.sql`: créditos (saldo calculado: franquia do mês, que não passa, mais recargas e ajustes, menos o que cada mês gastou além da franquia; um gasto por vez em cada espaço), pedidos de créditos (um pendente por espaço), conversas, leitura do achado, Insights e `interno.uso_da_ia` com a vista `interno.custo_da_ia` (o resumo da Q49 por mês, funcionalidade e modelo). As tabelas novas só se leem pelas funções; as `ia_*` são só da chave secreta, como as `fonte_*`.
- Custo do modelo (US$ por milhão de tokens, Claude Opus 5.5): entrada 4, saída 20, leitura de cache 0,20, escrita de cache 5. A medição grava o uso de cada chamada (entrada sem cache, cache lido, cache escrito, saída) e o custo; nada muda em créditos antes de ler `interno.custo_da_ia` com uso real.
- O job ganha a IA depois das rodadas: até 8 leituras e 5 Insights por chamada, sem começar uma chamada a menos de 60 s do fim dos 300 s da função.
- Teste de banco: `fundacao_6_ia.test.sql`. Teste de ponta a ponta com uma Anthropic de mentira (`scripts/e2e/anthropic-falsa.mjs`): leitura e Insights pelo job, Perguntar à IA com o CPA lido da Meta Ads e a resposta sem dado, débito de 1 crédito só na com dado, medição, conversa retomada depois de recarregar, Créditos de IA e o pedido com e-mail ao time. Passou inteiro em 2026-10-01.

Para usar de verdade (além do das fases 1 a 3):

```
Anthropic  conta no Claude Console com faturamento; uma chave de API
Vercel     ANTHROPIC_API_KEY (a chave) · EMAIL_DOS_PEDIDOS (quem do time recebe o pedido de créditos)
Supabase   `npx supabase db push` (a migration da IA)
           lançar uma recarga paga, no SQL Editor: select interno.lancar_recarga('<id do pedido>');
           medir o custo: select * from interno.custo_da_ia order by mes desc;
```

LGPD: o modelo roda fora do Brasil (transferência internacional, nota de Região acima): a política de privacidade precisa dizer isso antes do primeiro cliente.

A seguir, só quando o usuário pedir: fase 4b (agentes do Marketing OS com dado real) ou fase 5 (Google Ads e GA4 · PD-060).

### 2026-10-16 · Saída completa dos dados de exemplo

Pedido do usuário na noite de 2026-10-15: "caçar tudo que tá mocado e desmocar", com Análise competitiva e Monitor de GEO como as únicas áreas que ficam com exemplo, para começar a usar no dia seguinte (conectar o OpenRouter e a Meta, conversar com o agente, mandar um print, analisar as campanhas, construir um dashboard). As decisões são de Claude, com a autorização dele ("tome todas as decisões, eu só reviso"): PD-087 a PD-096. A Q49 muda de fornecedor e de modelo padrão pelo ADR-003 (OpenRouter, GPT-6.1 Sol); "medir antes de mexer em créditos" continua.

O trabalho foi feito em frentes paralelas, cada uma numa branch, integradas na branch da noite:

```
fundação      IA pelo OpenRouter, com chave e modelo do espaço (ADR-003 · PD-088) · anexos de imagem (PD-089)
              · créditos de dashboards (`cobrar`; o resumo da IA reserva o dele em `relatorio_iniciar`, na frente de
              relatórios) · notificações (`public.notificacoes`, `interno.notificar_*`) · empresa aberta sempre real
              (`lib/conta/empresa-aberta.ts`)
              → 20261016120000_openrouter_e_anexos.sql
shell         login obrigatório; sem as variáveis do banco, "configuração pendente"; sem empresa, Configuração inicial;
              seletor só com as empresas da pessoa; navegador só com preferência (`growthco:v4:`); cada tela cuida da
              própria lacuna (sai `lib/conta/rotas.ts`) (PD-087)
Perguntar     só real, até 4 imagens, estados de IA desligada, API fora e sem empresa · Integrações em grupos, com
à IA          "Em breve" e o OpenRouter (conectar, colar, trocar, desconectar, modelo) (PD-088 · PD-089 · PD-095)
              · e2e com o OpenRouter de mentira
dados         Início, Desempenho (três visões), Campanha (criativos, Pedir ao agente), Metas (sem benchmark inventado),
              Achados; falha com "Tentar de novo"; `midia_dias_por_status`; "visto" só em achado aberto
              → 20261016180000_dados.sql
admin         Configurações só do banco (Contexto da empresa, Notificações, Créditos de IA) · sino do banco · Comece por
              aqui no primeiro acesso · E-commerce "Nenhuma loja conectada" (PD-087 · PD-093 · PD-095)
              → 20261016160000_notificacoes_e_contexto.sql
conteúdo      Formações, aulas, progresso, anotações e certificado no banco · Editar catálogo para a equipe da
              plataforma · validação pública do certificado · Processos e Serviços reais · Beta nas duas áreas
              (PD-094 · PD-087) → 20261016170000_conteudo.sql
dashboards    predefinidos da Meta Ads · criar por prompt (5 créditos) · salvos no banco · link público com token,
              vivo, no período móvel (PD-091) → 20261016140000_dashboards.sql
Marketing OS  agentes no servidor pelo OpenRouter · barra lateral de conversas (PD-090)
              → 20261016130000_marketing_os.sql
relatórios    relatório e resumo da IA do servidor · agenda no banco a cada 15 min · e-mail pelo Resend (PD-092)
              → 20261016150000_relatorios.sql
```

- **Testes de banco:** uma suíte por frente, continuando o estado da anterior (`fundacao_8_openrouter` e `fundacao_9a` a `fundacao_9f`).
- **Teste de ponta a ponta:** `npm run e2e` troca a Anthropic de mentira por um OpenRouter de mentira (ADR-003). Sai o que verificava os exemplos; entram conectar o OpenRouter (cancelar, permitir, chave inválida, chave cifrada), trocar o modelo, pergunta com print, Membro só vendo e IA desligada.
- **Agenda:** os relatórios usam o mesmo `app_url` e `cron_secret` do Vault da sincronização (`relatorios`, a cada 15 min, ao lado de `sincronizar-fontes`, de hora em hora).
- **Conteúdo:** a edição das Formações é da equipe da The Growth, identificada no deploy por `EQUIPE_DA_PLATAFORMA`. A API confere quem é pela sessão e grava com a chave secreta.

#### Para usar de verdade (consolidado; substitui as listas das fases 1 a 4)

```
Supabase   projeto em São Paulo · `npx supabase link` + `npx supabase db push` (todas as migrations; as de 2026-10-16:
           openrouter_e_anexos · marketing_os · dashboards · relatorios · notificacoes_e_contexto · conteudo · dados)
           SQL Editor, uma vez (a agenda da sincronização e a dos relatórios leem os dois):
             select vault.create_secret('https://<domínio do produto>', 'app_url');
             select vault.create_secret('<o mesmo CRON_SECRET da Vercel>', 'cron_secret');
           Authentication › URL Configuration: Site URL = https://<domínio do produto>; Redirect URLs = o domínio de
             produção (https://<domínio>/**) e os previews (https://*-arthur7114s-projects.vercel.app/**)
           Authentication › Emails: SMTP próprio com o Resend e os modelos de supabase/templates, colados no painel em
             Emails › Templates (assunto e HTML de confirmar.html em "Confirm signup" e de senha-nova.html em "Reset
             password"; os assuntos estão em supabase/config.toml). Não usar `npx supabase config push`: ele manda o
             [auth] inteiro do config.toml, troca Site URL e Redirect URLs pelos de localhost e religa "Confirm email"
           opcional, para testar sozinho: Authentication › Sign In / Providers › Email › desligar "Confirm email"
             (com ele desligado, EQUIPE_DA_PLATAFORMA só aceita id de pessoa, não e-mail)
           conferir em Integrations › Cron os jobs "sincronizar-fontes" e "relatorios"
           depois: medir o custo com `select * from interno.custo_da_ia order by mes desc;` e lançar recarga paga com
             `select interno.lancar_recarga('<id do pedido>');`
Vercel     Production e Preview:
             SUPABASE_URL · SUPABASE_PUBLISHABLE_KEY · SUPABASE_SECRET_KEY
             CHAVE_DOS_TOKENS (32 bytes: `openssl rand -base64 32`; nunca trocar depois de conectar)
             CRON_SECRET (o mesmo do Vault)
             META_APP_ID · META_APP_SECRET · META_CONFIG_ID
             EQUIPE_DA_PLATAFORMA (ids de pessoa separados por vírgula, de Authentication › Users › User UID: quem
               edita as Formações)
           só Production: APP_URL = https://<domínio do produto>
           opcionais: RESEND_API_KEY + EMAIL_REMETENTE (sem eles, convite, relatório por e-mail e aviso de pedido não
             saem) · EMAIL_DOS_PEDIDOS (quem do time recebe pedido de créditos e de serviço) · OPENROUTER_API_KEY (a
             chave da plataforma, reserva de quem não conectou) · IA_MODELO_PADRAO (padrão openai/gpt-6.1-sol) ·
             URL_TERMOS · URL_PRIVACIDADE
           pode sair: ANTHROPIC_API_KEY (não é mais lida)
Meta       app do tipo Empresa (Business) em developers.facebook.com, com a Marketing API
           Login da Meta para Empresas: uma configuração com ads_read → o id dela em META_CONFIG_ID
           URI de redirecionamento (modo estrito): <APP_URL>/api/fontes/meta_ads/retorno (+ o da branch, para o preview)
           até a revisão do app, só quem tem papel no app conecta; para clientes: ads_read com acesso avançado,
           verificação da empresa e política de privacidade dizendo como apagar os dados
OpenRouter nada a cadastrar: em Integrações › Inteligência artificial, quem criou o espaço clica "Conectar com o
           OpenRouter", entra na conta do OpenRouter e permite (ou cola uma chave); depois escolhe o modelo
Resend     domínio do produto verificado
```

LGPD: a nota de Região vale também para o OpenRouter, que fica entre a API e o fornecedor do modelo (ADR-003).

### 2026-11-05 · Conta de demonstração (PD-231)

Uma exceção controlada à saída dos exemplos, para o vídeo dos investidores: `empresas.demonstracao` (só a chave secreta
escreve) marca a empresa da semente (`scripts/demo/semente.sql`, aplicada por `npm run demo:criar` com `DEMO_DB_URL`, ou
`demo.ts sql` no `execute_sql`). `fontes_a_sincronizar`, `relatorios_a_rodar` e `geo_rodadas_para_enviar` ignoram a empresa
marcada e `pedir_sincronizacao` não faz nada nela: sem token, uma rodada viraria "pediu nova autorização"; o relatório
mandaria e-mail; o GEO pagaria uma coleta da marca inventada. O CHECK de `conexoes.fonte` aceita `google_ads` e `shopify`
(sem conector: só a semente cria essas conexões). `fonte_dias` guarda o Google Ads na família `anuncios_google`
(`investimento`, `impressoes`, `cliques`, `conversoes`, `receita`; recortes `total` e `campanha`) e a Shopify com as
chaves da Nuvemshop. Como rodar e o que não clicar na gravação: `scripts/demo/README.md`.

## Fontes consultadas em 2026-09-24

- Meta: [Marketing API Access Tier (antes Ads Management Standard Access)](https://developers.meta.com/blog/updates-to-ads-management-standard-access-feature/), 4 mai 2026.
- Google Ads: [níveis de acesso](https://developers.google.com/google-ads/api/docs/api-policy/access-levels) e [fim do token de desenvolvedor](https://developers.google.com/google-ads/api/docs/api-policy/developer-token).
- Google OAuth: [verificação de escopo sensível](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification).
- Mastra: [opções de deploy](https://mastra.ai/docs/deployment/overview) e [deployer da Vercel](https://mastra.ai/reference/deployer/vercel).
- Vercel: [duração máxima das funções](https://vercel.com/docs/functions/configuring-functions/duration).
- Anthropic: [preços da API](https://platform.claude.com/docs/en/about-claude/pricing).
