# Arquitetura de informação

Só experiência: navegação, módulos, agrupamentos, relações. Sem backend.
Status: **navegação decidida** (PD-001..021) · shell e rotas implementadas como placeholders · nomes não são finais · 2026-09-18

## Regra

Produto modular. Nenhuma jornada `Início → X → Y → Z` é obrigatória. Entrada direta válida em Cursos · Biblioteca · Desempenho · Agentes · Relatórios.

## Contexto global

Toda tela opera sob `[Empresa ▾] [Período ▾]`. Conta / canal / loja são filtros locais.
`Perguntar à IA` é ação global persistente no header de toda tela; abre painel contextual que pode expandir para conversa completa (PD-012). Não é item de navegação.

## Navegação (decidida)

```
APP                                                    [ Perguntar à IA ] em toda tela
│
├── Início                      Command Center + Inteligência              PD-001 · PD-011
│
├── Desempenho               Mídia: Meta · Google Ads · GA4            PD-003
│   ├── Explorer              única superfície: preset "Visão geral" → controles     PD-013
│   └── Campaigns
│       └── Campaign Detail   drill inline: Ad Set (Meta) / Ad Group (Google) → Ads   PD-015
│
├── E-commerce                  Shopify · Nuvemshop                        PD-006 · PD-009
│   ├── Explorer              mesma mecânica do Desempenho (PD-017)
│   └── Products
│       └── Product Detail    venda × tráfego × mídia
│
├── Inteligência              Feed → Detail → Action                     PD-004 · PD-008 · PD-011
│   ├── Feed                  alertas · insights · oportunidades · histórico
│   └── Achado Detail        detecção · evidência · recomendação
│       └── Action Preview    camada sobre o Detail (não é rota)
│
├── Agentes                    invocação contextual = principal            PD-005 · PD-018
│   ├── Hub                   acesso secundário
│   └── Agent Run
│
├── Metas                     metas por company · conta · canal · período
│
├── Relatórios                                                              PD-007
│   ├── List
│   ├── Report Setup
│   └── Report View
│
├── Aprender                                                                PD-007 · PD-010
│   ├── Cursos               Catalog & Paths › Course › Lesson
│   └── Biblioteca               Catalog › Asset Detail
│
├── (fora da nav)             Competitors · Services · Tools             PD-007
│
└── Configurações
    ├── Workspace & Companies
    ├── Conexões           Mídia + E-commerce · status · último sync
    ├── Empresa Context
    ├── Users & Roles
    ├── Notifications         in-app · e-mail
    ├── External AI           API · MCP · permissões
    └── Billing
```

## Padrões transversais

```
Explorer      preset → métricas + dimensão + filtros → viz → tabela → drill-down   Desempenho · E-commerce   PD-017
Perguntar à IA        [Perguntar à IA] → side panel (contexto pinned) → expandir · threads       toda tela                PD-012
Evidência     DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO                   Inteligência · Perguntar à IA    PD-016
Agente        ação contextual (Campaign · Product · Achado · Biblioteca)         Hub = secundário         PD-018
Tracking      disponível → relação Mídia × E-commerce · insuficiente → CTA       02.3 · 03.2              PD-019
```

## Agrupamentos

```
VER        Início · Desempenho · E-commerce
ENTENDER   Inteligência  (+ Perguntar à IA transversal)
AGIR       Agentes · Relatórios · Action Preview
DIRIGIR    Metas
APRENDER   Aprender (Cursos · Biblioteca)
OPERAR     Configurações
```

## Módulos e responsabilidades

| Módulo | Responde | Não faz |
|---|---|---|
| Início | "como estou, o que mudou, onde olhar agora" — Needs attention em destaque; KPIs COMMERCE \| GROWTH (PD-014) | análise profunda; ser só dashboard |
| Desempenho | "quanto a mídia gastou e trouxe, onde, comparado a quê" | interpretar sozinho |
| E-commerce | "quanto o e-commerce vendeu, quais produtos, quem compra" | virar ERP / gestão de pedidos |
| Inteligência | "o que precisa de atenção, por quê, o que fazer" | ser lista genérica de notificações |
| Perguntar à IA (transversal) | "explique · aprofunde · compare" no contexto da tela | ser destino de navegação |
| Agentes | "produza / analise X para mim" | agir sozinho nas plataformas |
| Metas | definir alvo | mostrar performance |
| Relatórios | empacotar e distribuir | análise nova |
| Aprender | aprender e pegar material | avaliar / recomendar cursos por IA (V2) |
| Configurações | plataforma, conexões, contexto | — |

## Hierarquia de entidades (experiência)

```
Workspace
 └─ Empresa  (contexto · metas)
     ├─ Conexões  Mídia (Meta · Google Ads · GA4) · E-commerce (Shopify · Nuvemshop)
     │    └─ Accounts / Properties / Stores
     ├─ Campaigns › Ad Sets (Meta) / Ad Groups (Google) › Ads   ·   Products
     ├─ Metas
     ├─ Inteligência items  (alerta · insight · oportunidade)
     ├─ Agent runs · Relatórios · Ask threads (por company)
     └─ Learning progress
```

## Relações entre telas

```
Início ──KPI Mídia──→ Desempenho        Início ──KPI E-commerce──→ E-commerce
Início ──"needs attention"──→ Achado Detail (Inteligência módulo próprio; Início = top itens) ──Evidence──→ Desempenho | E-commerce (filtrado) ──→ Ask
Desempenho ──→ Campaign Detail ──→ Ask "esta campanha" · Agent · Product(s) promovido(s)
E-commerce ──→ Product Detail ──→ tráfego (GA4) · mídia (campanhas) · Ask · Agent (landing / criativo)
Achado Detail ──Recommendation──→ Action Preview (camada) ──confirmar──→ registro   |  Agent · Report · snooze
Campaign · Product · Achado · Biblioteca ──ação──→ Agent Run (contexto pré-carregado)
Metas ──→ Início (●) · Desempenho / E-commerce (linha de meta) · Inteligência (regras)
Aprender ──Lesson──→ Biblioteca asset ──→ Agent (aplicar) · Desempenho (verificar)
Relatórios ──→ Report View ──→ Perguntar à IA "interprete" · Achado Detail (link)
Qualquer tela ──[Perguntar à IA]──→ painel contextual ──→ conversa completa
```

## Inteligência — camadas (PD-008) e padrão de evidência (PD-016)

```
DETECÇÃO       regra · meta · limite · variação %        determinística
INTERPRETAÇÃO  o que significa, hipótese provável         IA
RECOMENDAÇÃO   o que fazer, com evidência                 IA apoiada por evidência
AÇÃO           Agent · ajuste (preview) · Report · Ask · ignorar / snooze

Evidência (Inteligência e Perguntar à IA):  DADO → INTERPRETAÇÃO → HIPÓTESE → RECOMENDAÇÃO. Hipótese nunca vira causa.
```

## Perguntar à IA — capacidade transversal (PD-002 · PD-012)

```
qualquer tela
    ↓
[ Perguntar à IA ]            header, sempre visível
    ↓
painel contextual     CONTEXT PINNED: contexto da tela no momento da abertura
    ↓                 tela atrás muda → contexto NÃO troca sozinho → [Atualizar contexto] ou nova conversa
expandir → conversa completa · threads salvas por company (contexto inicial · mensagens · mudanças explícitas de contexto · entidades / fontes / períodos)
```

| Tela | Contexto que acompanha |
|---|---|
| Início | company · período · KPIs vs meta |
| Desempenho / Explorer | visão atual: métricas · dimensão · filtros |
| Campaign Detail | Campaign X · período · insights ativos |
| E-commerce / Product Detail | Product Y · venda × tráfego × mídia |
| Achado Detail | insight + evidências |
| Report View | report · período |

Resposta sempre no padrão de evidência (PD-016): DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO, com fonte · conta · período.

## Agentes — organização (PD-005)

```
escolher capacidade → inputs (+ contexto da company) → output → refinar → salvar / exportar
```

Taxonomia inicial proposta (Q5): 1 Copy & Communication · 2 Creative & Landing Analysis · 3 Campaign & Media Planning · 4 Content & Editorial · 5 Tracking & UTM

## Implementação (PD-021) — rota ↔ tela ↔ arquivo

```
Shell        src/components/shell/app-shell.tsx      SidebarProvider › AppSidebar + SidebarInset › AppHeader + <Outlet/>
Sidebar      src/components/shell/app-sidebar.tsx     navy (PD-022) · BrandMark + wordmark (brand-mark.tsx) · itens em nav.ts; footer: Configurações + bloco do usuário (mock users[0], sem menu)
Header       src/components/shell/app-header.tsx      [SidebarTrigger] [Empresa ▾] [Período ▾] [Comparação ▾] … [Perguntar à IA]; seleções vivem no AskContextProvider (header.*); abaixo de `md` a Comparação sai do header (segue visível nos chips do Perguntar à IA), Perguntar à IA nunca sai
Perguntar à IA       src/components/shell/ask-panel.tsx       painel não-modal à direita (contextual) + Sheet largo (expanded); conversa em ask-thread.tsx; mock em src/mocks/ask.ts; não é rota
             src/components/shell/ask-context.tsx     contexto da tela (escopo + detalhes) via useAskScreenContext; estado open compartilhado (botões "Perguntar à IA sobre…" nas telas); company/período/comparação selecionados no header (visuais, sem persistência) alimentam os chips do Ask
Router       src/app/router.tsx                       createBrowserRouter; layout route "/" = AppShell

/                                   01  Início              features/home/home-screen.tsx
/performance                        02  Desempenho       features/performance/performance-screen.tsx   (Explorer implementado)
/performance/campaigns/:campaignId  02.3 Campaign Detail  features/performance/campaign-detail-screen.tsx   (implementada; Ad Sets/Ad Groups → Ads inline)
/commerce                           03  E-commerce          features/commerce/commerce-screen.tsx   (implementada; mecânica do Explorer)
/commerce/products/:productId       03.2 Product Detail   features/commerce/product-detail-screen.tsx   (implementada; funil GA4 + campanhas via tracking)
/intelligence                       04  Inteligência Feed features/intelligence/intelligence-screen.tsx   (implementada; Início deriva do mesmo seed)
/intelligence/:insightId            04.1 Achado Detail   features/intelligence/insight-detail-screen.tsx   (implementada; Action Preview = Dialog)
/agents                             06  Agentes Hub        features/agents/agents-screen.tsx   (implementada)
/agents/:agentId                    06.1 Agent Run        features/agents/agent-run-screen.tsx   (implementada; ?campaign= · ?product= pré-preenchem)
/goals                              07  Metas             features/goals/goals-screen.tsx   (implementada, baixa profundidade)
/reports                            08  Relatórios           features/reports/reports-screen.tsx   (implementada; Setup/View em Dialog)
/learn                              09/10 Aprender           features/learn/learn-screen.tsx   (implementada; tabs Cursos · Biblioteca)
/onboarding                         11  Onboarding        features/onboarding/onboarding-screen.tsx   (fora da nav; 4 passos)
/settings                           12  Configurações          features/settings/settings-screen.tsx   (implementada; tabs 12.1–12.4 + Billing)
```

Sem rota: Perguntar à IA (shell) · Action Preview (camada sobre 04.1) · Campaigns 02.2 (sub-área; rota a definir com o contrato).

> Rótulos de navegação em pt-BR desde PD-023. As rotas (`/performance`, `/goals`) seguem em inglês por serem identificador técnico.
