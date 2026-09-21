# Arquitetura de informação

Só experiência: navegação, módulos, agrupamentos, relações. Sem backend.
Status: **navegação decidida** (PD-001..021) · shell e rotas implementadas como placeholders · nomes não são finais · 2026-09-18

## Regra

Produto modular. Nenhuma jornada `Home → X → Y → Z` é obrigatória. Entrada direta válida em Academy · Library · Performance · Agents · Reports.

## Contexto global

Toda tela opera sob `[Company ▾] [Período ▾]`. Conta / canal / loja são filtros locais.
`Ask AI` é ação global persistente no header de toda tela; abre painel contextual que pode expandir para conversa completa (PD-012). Não é item de navegação.

## Navegação (decidida)

```
APP                                                    [ Ask AI ] em toda tela
│
├── Home                      Command Center + Intelligence              PD-001 · PD-011
│
├── Performance               Growth: Meta · Google Ads · GA4            PD-003
│   ├── Explorer              única superfície: preset "Visão geral" → controles     PD-013
│   └── Campaigns
│       └── Campaign Detail   drill inline: Ad Set (Meta) / Ad Group (Google) → Ads   PD-015
│
├── Commerce                  Shopify · Nuvemshop                        PD-006 · PD-009
│   ├── Explorer              mesma mecânica do Performance (PD-017)
│   └── Products
│       └── Product Detail    venda × tráfego × mídia
│
├── Intelligence              Feed → Detail → Action                     PD-004 · PD-008 · PD-011
│   ├── Feed                  alertas · insights · oportunidades · histórico
│   └── Insight Detail        detecção · evidência · recomendação
│       └── Action Preview    camada sobre o Detail (não é rota)
│
├── Agents                    invocação contextual = principal            PD-005 · PD-018
│   ├── Hub                   acesso secundário
│   └── Agent Run
│
├── Goals                     metas por company · conta · canal · período
│
├── Reports                                                              PD-007
│   ├── List
│   ├── Report Setup
│   └── Report View
│
├── Learn                                                                PD-007 · PD-010
│   ├── Academy               Catalog & Paths › Course › Lesson
│   └── Library               Catalog › Asset Detail
│
├── (fora da nav)             Competitors · Services · Tools             PD-007
│
└── Settings
    ├── Workspace & Companies
    ├── Connections           Growth + Commerce · status · último sync
    ├── Company Context
    ├── Users & Roles
    ├── Notifications         in-app · e-mail
    ├── External AI           API · MCP · permissões
    └── Billing
```

## Padrões transversais

```
Explorer      preset → métricas + dimensão + filtros → viz → tabela → drill-down   Performance · Commerce   PD-017
Ask AI        [Ask AI] → side panel (contexto pinned) → expandir · threads       toda tela                PD-012
Evidência     DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO                   Intelligence · Ask AI    PD-016
Agente        ação contextual (Campaign · Product · Insight · Library)         Hub = secundário         PD-018
Tracking      disponível → relação Growth × Commerce · insuficiente → CTA       02.3 · 03.2              PD-019
```

## Agrupamentos

```
VER        Home · Performance · Commerce
ENTENDER   Intelligence  (+ Ask AI transversal)
AGIR       Agents · Reports · Action Preview
DIRIGIR    Goals
APRENDER   Learn (Academy · Library)
OPERAR     Settings
```

## Módulos e responsabilidades

| Módulo | Responde | Não faz |
|---|---|---|
| Home | "como estou, o que mudou, onde olhar agora" — Needs attention em destaque; KPIs COMMERCE \| GROWTH (PD-014) | análise profunda; ser só dashboard |
| Performance | "quanto a mídia gastou e trouxe, onde, comparado a quê" | interpretar sozinho |
| Commerce | "quanto a loja vendeu, quais produtos, quem compra" | virar ERP / gestão de pedidos |
| Intelligence | "o que precisa de atenção, por quê, o que fazer" | ser lista genérica de notificações |
| Ask AI (transversal) | "explique · aprofunde · compare" no contexto da tela | ser destino de navegação |
| Agents | "produza / analise X para mim" | agir sozinho nas plataformas |
| Goals | definir alvo | mostrar performance |
| Reports | empacotar e distribuir | análise nova |
| Learn | aprender e pegar material | avaliar / recomendar cursos por IA (V2) |
| Settings | plataforma, conexões, contexto | — |

## Hierarquia de entidades (experiência)

```
Workspace
 └─ Company  (contexto · metas)
     ├─ Connections  Growth (Meta · Google Ads · GA4) · Commerce (Shopify · Nuvemshop)
     │    └─ Accounts / Properties / Stores
     ├─ Campaigns › Ad Sets (Meta) / Ad Groups (Google) › Ads   ·   Products
     ├─ Goals
     ├─ Intelligence items  (alerta · insight · oportunidade)
     ├─ Agent runs · Reports · Ask threads (por company)
     └─ Learning progress
```

## Relações entre telas

```
Home ──KPI Growth──→ Performance Overview        Home ──KPI Commerce──→ Commerce Overview
Home ──"needs attention"──→ Insight Detail (Intelligence módulo próprio; Home = top itens) ──Evidence──→ Performance | Commerce (filtrado) ──→ Ask
Performance ──→ Campaign Detail ──→ Ask "esta campanha" · Agent · Product(s) promovido(s)
Commerce ──→ Product Detail ──→ tráfego (GA4) · mídia (campanhas) · Ask · Agent (landing / criativo)
Insight Detail ──Recommendation──→ Action Preview (camada) ──confirmar──→ registro   |  Agent · Report · snooze
Campaign · Product · Insight · Library ──ação──→ Agent Run (contexto pré-carregado)
Goals ──→ Home (●) · Performance / Commerce (linha de meta) · Intelligence (regras)
Learn ──Lesson──→ Library asset ──→ Agent (aplicar) · Performance (verificar)
Reports ──→ Report View ──→ Ask AI "interprete" · Insight Detail (link)
Qualquer tela ──[Ask AI]──→ painel contextual ──→ conversa completa
```

## Intelligence — camadas (PD-008) e padrão de evidência (PD-016)

```
DETECÇÃO       regra · meta · limite · variação %        determinística
INTERPRETAÇÃO  o que significa, hipótese provável         IA
RECOMENDAÇÃO   o que fazer, com evidência                 IA apoiada por evidência
AÇÃO           Agent · ajuste (preview) · Report · Ask · ignorar / snooze

Evidência (Intelligence e Ask AI):  DADO → INTERPRETAÇÃO → HIPÓTESE → RECOMENDAÇÃO. Hipótese nunca vira causa.
```

## Ask AI — capacidade transversal (PD-002 · PD-012)

```
qualquer tela
    ↓
[ Ask AI ]            header, sempre visível
    ↓
painel contextual     CONTEXT PINNED: contexto da tela no momento da abertura
    ↓                 tela atrás muda → contexto NÃO troca sozinho → [Atualizar contexto] ou nova conversa
expandir → conversa completa · threads salvas por company (contexto inicial · mensagens · mudanças explícitas de contexto · entidades / fontes / períodos)
```

| Tela | Contexto que acompanha |
|---|---|
| Home | company · período · KPIs vs meta |
| Performance / Explorer | visão atual: métricas · dimensão · filtros |
| Campaign Detail | Campaign X · período · insights ativos |
| Commerce / Product Detail | Product Y · venda × tráfego × mídia |
| Insight Detail | insight + evidências |
| Report View | report · período |

Resposta sempre no padrão de evidência (PD-016): DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO, com fonte · conta · período.

## Agents — organização (PD-005)

```
escolher capacidade → inputs (+ contexto da company) → output → refinar → salvar / exportar
```

Taxonomia inicial proposta (Q5): 1 Copy & Communication · 2 Creative & Landing Analysis · 3 Campaign & Media Planning · 4 Content & Editorial · 5 Tracking & UTM

## Implementação (PD-021) — rota ↔ tela ↔ arquivo

```
Shell        src/components/shell/app-shell.tsx      SidebarProvider › AppSidebar + SidebarInset › AppHeader + <Outlet/>
Sidebar      src/components/shell/app-sidebar.tsx     navy (PD-022) · BrandMark + wordmark (brand-mark.tsx) · itens em nav.ts; footer: Settings + bloco do usuário (mock users[0], sem menu)
Header       src/components/shell/app-header.tsx      [SidebarTrigger] [Company ▾] [Período ▾] [Comparação ▾] … [Ask AI]; seleções vivem no AskContextProvider (header.*); abaixo de `md` a Comparação sai do header (segue visível nos chips do Ask AI), Ask AI nunca sai
Ask AI       src/components/shell/ask-panel.tsx       painel não-modal à direita (contextual) + Sheet largo (expanded); conversa em ask-thread.tsx; mock em src/mocks/ask.ts; não é rota
             src/components/shell/ask-context.tsx     contexto da tela (escopo + detalhes) via useAskScreenContext; estado open compartilhado (botões "Ask AI sobre…" nas telas); company/período/comparação selecionados no header (visuais, sem persistência) alimentam os chips do Ask
Router       src/app/router.tsx                       createBrowserRouter; layout route "/" = AppShell

/                                   01  Home              features/home/home-screen.tsx
/performance                        02  Performance       features/performance/performance-screen.tsx   (Explorer implementado)
/performance/campaigns/:campaignId  02.3 Campaign Detail  features/performance/campaign-detail-screen.tsx   (implementada; Ad Sets/Ad Groups → Ads inline)
/commerce                           03  Commerce          features/commerce/commerce-screen.tsx   (implementada; mecânica do Explorer)
/commerce/products/:productId       03.2 Product Detail   features/commerce/product-detail-screen.tsx   (implementada; funil GA4 + campanhas via tracking)
/intelligence                       04  Intelligence Feed features/intelligence/intelligence-screen.tsx   (implementada; Home deriva do mesmo seed)
/intelligence/:insightId            04.1 Insight Detail   features/intelligence/insight-detail-screen.tsx   (implementada; Action Preview = Dialog)
/agents                             06  Agents Hub        features/agents/agents-screen.tsx   (implementada)
/agents/:agentId                    06.1 Agent Run        features/agents/agent-run-screen.tsx   (implementada; ?campaign= · ?product= pré-preenchem)
/goals                              07  Goals             features/goals/goals-screen.tsx   (implementada, baixa profundidade)
/reports                            08  Reports           features/reports/reports-screen.tsx   (implementada; Setup/View em Dialog)
/learn                              09/10 Learn           features/learn/learn-screen.tsx   (implementada; tabs Academy · Library)
/onboarding                         11  Onboarding        features/onboarding/onboarding-screen.tsx   (fora da nav; 4 passos)
/settings                           12  Settings          features/settings/settings-screen.tsx   (implementada; tabs 12.1–12.4 + Billing)
```

Sem rota: Ask AI (shell) · Action Preview (camada sobre 04.1) · Campaigns 02.2 (sub-área; rota a definir com o contrato).
