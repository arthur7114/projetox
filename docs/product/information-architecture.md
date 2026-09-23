# Arquitetura de informação

Só experiência: navegação, módulos, agrupamentos, relações. Sem backend.
Status: **navegação decidida** (PD-001..042) · todas as rotas implementadas no mockup · 2026-09-22 (PRD v2: Inteligência como grupo, Rotinas, Integrações, Aprender renomeado)

## Regra

Produto modular. Nenhuma jornada `Início → X → Y → Z` é obrigatória. Entrada direta válida em Formações · Playbooks · Desempenho · Agentes · Relatórios · Rotinas.

## Contexto global

Toda tela opera sob `[Empresa ▾] [Período ▾]`. Conta / canal / loja são filtros locais.
`[Empresa ▾]` (PD-041) troca de empresa e mostra, por empresa, quanto precisa de ação e quantas metas estão fora — a mesma conta do Início e de Metas; "Gerenciar empresas" leva a Configurações › Espaço de trabalho. No protótipo são duas: Norte (loja própria) e Clínica Aurora (lead, sem loja · PD-040). Trocar fica no mesmo módulo; um detalhe (campanha · produto · achado) volta à lista (PD-042).
`Perguntar à IA` é ação global persistente no header de toda tela; abre painel contextual que pode expandir para conversa completa (PD-012). Não é item de navegação.
`🔔 Notificações` (PD-037) fica ao lado, também em toda tela: recebe o que é entregue "no aplicativo" — achados (pelas preferências de Configurações), leituras de rotina, relatórios prontos, erro de integração — e leva ao item. Não é item de navegação nem destino.
O que a pessoa faz no protótipo fica guardado neste navegador (PD-036), separado por empresa (PD-042); Configurações › Espaço de trabalho › "Restaurar dados de exemplo" volta ao seed das duas.

## Navegação (decidida)

```
APP                                                    [ Perguntar à IA ] em toda tela (PD-012)
│
├── Início                    Command Center · 4 visões (E-commerce · Marketing · Vendas · Demanda)   PD-001 · PD-029
│
├── Desempenho                Mídia: Meta · Google Ads · GA4                       PD-003
│   ├── Explorer              única superfície: preset "Visão geral" → controles   PD-013
│   └── Campaign Detail       drill inline: Ad Set (Meta) / Ad Group (Google) → Ads   PD-015
│
├── E-commerce                Shopify · Nuvemshop                                  PD-006 · PD-009
│   ├── Explorer              mesma mecânica do Desempenho (PD-017)
│   └── Product Detail        venda × tráfego × mídia
│
├── INTELIGÊNCIA              grupo de navegação (rótulo, não destino)             PD-026
│   ├── Achados               Feed → Achado Detail → Action Preview (camada)       PD-004 · PD-008
│   ├── Metas                 metas por company · conta · canal · período          PD-020
│   ├── Relatórios            List · Setup · View                                  PD-007
│   └── Rotinas               prompts agendados: lista · criação · histórico        PD-027
│
├── Agentes                   invocação contextual = principal; Hub secundário     PD-005 · PD-018
│   └── Agent Run
│
├── Aprender                                                                       PD-007 · PD-028
│   ├── Formações             catálogo em cards · categorias · certificados (antes Cursos)   PD-035
│   │   └── Formação › Aula   módulos · aulas · player · materiais · anotações
│   └── Playbooks             modelos · planilhas · checklists (antes Biblioteca)
│
├── Integrações               Mídia + E-commerce · status · último sync · conectar   PD-028
│
├── (fora da nav)             Competitors · Services · Tools · CRM                 PD-007 · PD-028
│
└── Configurações
    ├── Espaço de trabalho & Empresas
    ├── Contexto da empresa
    ├── Usuários e papéis
    ├── Notificações          in-app · e-mail
    ├── IA externa            API · MCP · permissões
    └── Plano
```

## Padrões transversais

```
Explorer      preset → métricas + dimensão + filtros → viz → tabela → drill-down   Desempenho · E-commerce   PD-017
Perguntar à IA        [Perguntar à IA] → side panel (contexto pinned) → expandir · threads       toda tela                PD-012
Evidência     DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO                   Inteligência · Perguntar à IA    PD-016
Agente        ação contextual (Campaign · Product · Achado · Playbook)          Hub = secundário         PD-018
Tracking      disponível → relação Mídia × E-commerce · insuficiente → CTA       02.3 · 03.2              PD-019
```

## Agrupamentos

```
VER        Início · Desempenho · E-commerce
ENTENDER   Inteligência › Achados  (+ Perguntar à IA transversal)
AGIR       Agentes · Inteligência › Relatórios · Rotinas · Action Preview
DIRIGIR    Inteligência › Metas
APRENDER   Aprender (Formações · Playbooks)
OPERAR     Integrações · Configurações
```

## Módulos e responsabilidades

| Módulo | Responde | Não faz |
|---|---|---|
| Início | "como estou, o que mudou, onde olhar agora" — Precisa de ação em destaque; hero e metas por visão (PD-029) | análise profunda; ser só dashboard; canvas personalizável |
| Desempenho | "quanto a mídia gastou e trouxe, onde, comparado a quê" | interpretar sozinho |
| E-commerce | "quanto o e-commerce vendeu, quais produtos, quem compra" | virar ERP / gestão de pedidos |
| Inteligência › Achados | "o que precisa de atenção, por quê, o que fazer" | ser lista genérica de notificações |
| Inteligência › Rotinas | "o que a IA lê e entrega sozinha, quando" | executar ações nas plataformas; gerir tarefas |
| Perguntar à IA (transversal) | "explique · aprofunde · compare" no contexto da tela | ser destino de navegação |
| Agentes | "produza / analise X para mim" | agir sozinho nas plataformas |
| Metas | definir alvo | mostrar performance |
| Relatórios | empacotar e distribuir | análise nova |
| Aprender | aprender (Formações) e pegar playbook | avaliar / recomendar formações por IA (V2) |
| Integrações | conectar e acompanhar as fontes de dado | configurar a plataforma (Configurações) |
| Configurações | plataforma, conexões, contexto | — |

## Hierarquia de entidades (experiência)

```
Workspace (Espaço de trabalho: empresas do plano, até 3)
 ├─ Empresa  (contexto · metas · papel da pessoa)          tudo abaixo é da empresa ativa (PD-042)
 │   ├─ Integrações  Mídia (Meta · Google Ads · GA4) · E-commerce (Shopify · Nuvemshop, opcional: sem loja → PD-040)
 │   │    └─ Accounts / Properties / Stores
 │   ├─ Campaigns › Ad Sets (Meta) / Ad Groups (Google) › Ads   ·   Products (com loja) · Página de destino (sem loja)
 │   ├─ Metas
 │   ├─ Inteligência items  (alerta · insight · oportunidade)
 │   ├─ Agent runs · Relatórios · Rotinas · Ask threads · notificações do sino
 └─ Pessoa   Learning progress · preferências de notificação · visão lembrada do Início
```

## Relações entre telas

```
Início ──KPI Mídia──→ Desempenho        Início ──KPI E-commerce──→ E-commerce
Início ──"needs attention"──→ Achado Detail (Inteligência módulo próprio; Início = top itens) ──Evidence──→ Desempenho | E-commerce (filtrado) ──→ Ask
Desempenho ──→ Campaign Detail ──→ Ask "esta campanha" · Agent · Product(s) promovido(s) | sem loja: Página de destino (GA4) ──→ Agent Página de destino (PD-040)
E-commerce ──→ Product Detail ──→ tráfego (GA4) · mídia (campanhas) · Ask · Agent (landing / criativo)
Achado Detail ──Recommendation──→ Action Preview (camada) ──confirmar──→ decisão (texto · critério · data) ──→ Acompanhamento   |  Agent · Report · snooze
Achado Detail ──Status ▾ › Registrar decisão…──→ Acompanhamento (qualquer achado com recomendação · PD-031 ampliada)
Campaign · Product · Achado · Playbook ──ação──→ Agent Run (contexto pré-carregado)
Achado Detail ──Agent──→ Agent Run (?achado=) ──"Levar ao achado"──→ Achado Detail (resultado no histórico → decidir)
Metas ──→ Início (●) · Desempenho / E-commerce (linha de meta) · Inteligência (regras)
Aprender ──Formação──→ Aula ──→ Playbook ──→ Agent (aplicar) · Desempenho (verificar)
Rotinas ──execução──→ Histórico ──Abrir──→ leitura entregue (motor do Perguntar à IA) · 🔔 · e-mail   |  Rotina com agente ──→ Agent Run (fora desta fase)
Campaign · Product · Achado ──"Relatório"──→ Relatórios (assistente com a entidade de origem: o corpo fala só dela)
Relatórios ──→ Report View (Precisa de ação = fila viva · Próximas ações = decisões) ──→ Perguntar à IA "interprete" · Achado Detail (link)
Qualquer tela ──[Perguntar à IA]──→ painel contextual ──→ conversa completa
Qualquer tela ──[🔔]──→ achado · leitura de rotina (/routines?leitura=) · relatório pronto (/reports?execucao=) · Integrações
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
A tela declara também **a entidade** (campanha · produto · achado): a resposta sai do seed dela e da fila viva, não de um roteiro fixo — perguntar pela Bolsa Tote Couro não pode devolver o funil do Vestido Midi Linho (usability-review U1). Pergunta com premissa falsa é corrigida antes da resposta.

## Agentes — organização (PD-005)

```
escolher capacidade → inputs (+ contexto da empresa) → resultado → refinar → salvar / exportar / levar ao achado
```

Taxonomia inicial (PD-039 · Q5 A, ponto de partida): 1 Análise de criativo · 2 Análise de página de destino · 3 Plano de mídia · 4 Texto e comunicação · 5 Rastreamento e UTM. No Hub, cada uma aparece pelo problema que resolve; a chamada principal segue contextual (PD-018).

## Implementação (PD-021) — rota ↔ tela ↔ arquivo

```
Shell        src/components/shell/app-shell.tsx      SidebarProvider › AppSidebar + SidebarInset › AppHeader + <Outlet/>
Sidebar      src/components/shell/app-sidebar.tsx     navy (PD-022) · BrandMark + wordmark (brand-mark.tsx) · grupos em nav.ts (`navGroups`; Inteligência com rótulo, PD-026); footer: Configurações + bloco do usuário (mock `currentUser` com o papel na empresa ativa, sem menu)
Empresa      src/components/shell/company-menu.tsx    seletor com resumo (PD-041 · lib/company-summary.ts); empresas e empresa ativa em mocks/companies.ts; trocar = gravar e recarregar em `pathForSwitch` (PD-042)
Header       src/components/shell/app-header.tsx      [SidebarTrigger] [Empresa ▾] [Período ▾] [Comparação ▾] … [🔔] [Perguntar à IA]; sino em notifications-menu.tsx (PD-037, dados em app/notifications.tsx); seleções vivem no AskContextProvider (header.*); abaixo de `md` a Comparação sai do header (segue visível nos chips do Perguntar à IA), Perguntar à IA nunca sai
Perguntar à IA       src/components/shell/ask-panel.tsx       painel não-modal à direita (contextual) + Sheet largo (expanded); conversa em ask-thread.tsx; mock em src/mocks/ask.ts; não é rota
             src/components/shell/ask-context.tsx     contexto da tela (escopo + detalhes + entidade) via useAskScreenContext; estado open compartilhado (botões "Perguntar à IA sobre…" nas telas); company/período/comparação selecionados no header (visuais, sem persistência) alimentam os chips do Ask
Router       src/app/router.tsx                       createBrowserRouter; layout route "/" = AppShell

/                                   01  Início              features/home/home-screen.tsx
/performance                        02  Desempenho       features/performance/performance-screen.tsx   (Explorer implementado)
/performance/campaigns/:campaignId  02.3 Campaign Detail  features/performance/campaign-detail-screen.tsx   (implementada; Ad Sets/Ad Groups → Ads inline)
/commerce                           03  E-commerce          features/commerce/commerce-screen.tsx   (implementada; mecânica do Explorer; empresa sem loja: "nenhuma loja conectada" · PD-040)
/commerce/products/:productId       03.2 Product Detail   features/commerce/product-detail-screen.tsx   (implementada; funil GA4 + campanhas via tracking)
/intelligence                       04  Inteligência Feed features/intelligence/intelligence-screen.tsx   (implementada; Início deriva do mesmo seed)
/intelligence/:insightId            04.1 Achado Detail   features/intelligence/insight-detail-screen.tsx   (implementada; Action Preview = Dialog)
/agents                             06  Agentes Hub        features/agents/agents-screen.tsx   (implementada)
/agents/:agentId                    06.1 Agent Run        features/agents/agent-run-screen.tsx   (implementada; ?campaign= · ?product= pré-preenchem)
/goals                              07  Metas             features/goals/goals-screen.tsx   (implementada, baixa profundidade)
/reports                            08  Relatórios           features/reports/reports-screen.tsx   (implementada; Setup/View em Dialog)
/routines                           13  Rotinas              features/routines/routines-screen.tsx   (implementada; `RoutinesProvider`; `?nova=1` abre a criação; editar · duplicar · excluir)
/learn                              09/10 Aprender           features/learn/learn-screen.tsx   (implementada; tabs Formações · Playbooks · `?aba=playbooks` · `?categoria=` · `?q=`)
/learn/:courseId                    09.1 Formação           features/learn/course-detail-screen.tsx   (implementada; mock · PD-035)
/learn/:courseId/:lessonId          09.2 Aula               features/learn/lesson-screen.tsx   (implementada; player mock · PD-035)
/integrations                       14  Integrações          features/integrations/integrations-screen.tsx   (implementada; ConnectionsProvider)
/onboarding                         11  Onboarding        features/onboarding/onboarding-screen.tsx   (fora da nav; 4 passos)
/settings                           12  Configurações          features/settings/settings-screen.tsx   (implementada; tabs 12.2–12.4 + Plano; Conexões → /integrations)
```

Sem rota: Perguntar à IA (shell) · Action Preview (camada sobre 04.1) · Campaigns 02.2 (sub-área; rota a definir com o contrato).

> Rótulos de navegação em pt-BR desde PD-023. As rotas (`/performance`, `/goals`) seguem em inglês por serem identificador técnico.
