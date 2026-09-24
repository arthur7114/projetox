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

## Fontes consultadas em 2026-09-24

- Meta: [Marketing API Access Tier (antes Ads Management Standard Access)](https://developers.meta.com/blog/updates-to-ads-management-standard-access-feature/), 4 mai 2026.
- Google Ads: [níveis de acesso](https://developers.google.com/google-ads/api/docs/api-policy/access-levels) e [fim do token de desenvolvedor](https://developers.google.com/google-ads/api/docs/api-policy/developer-token).
- Google OAuth: [verificação de escopo sensível](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification).
- Mastra: [opções de deploy](https://mastra.ai/docs/deployment/overview) e [deployer da Vercel](https://mastra.ai/reference/deployer/vercel).
- Vercel: [duração máxima das funções](https://vercel.com/docs/functions/configuring-functions/duration).
- Anthropic: [preços da API](https://platform.claude.com/docs/en/about-claude/pricing).
