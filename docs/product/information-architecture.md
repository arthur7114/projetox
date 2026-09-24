# Arquitetura de informação

Só experiência: navegação, módulos, agrupamentos, relações. Sem backend.
Status: **navegação decidida** (PD-001..056) · todas as rotas implementadas no mockup · 2026-09-23 (menu consolidado do PRD Demand Intelligence, como no print do usuário · PD-044; playbook como processo · PD-050)

## Regra

Produto modular. Nenhuma jornada `Início → X → Y → Z` é obrigatória. Entrada direta válida em Formações · Playbooks · Dashboards · Marketing OS · Relatórios · Programação.
O menu é o do print (PD-044): item, submenu, ordem e nome só mudam com decisão.

## Contexto global

Toda tela opera sob `[Empresa ▾] [Período ▾]`. Conta / canal / loja são filtros locais.
`[Empresa ▾]` (PD-041) troca de empresa e mostra, por empresa, quanto precisa de ação e quantas metas estão fora — a mesma conta do Início e de Metas; "Gerenciar empresas" leva a Configurações › Espaço de trabalho. No protótipo são duas: Norte (loja própria) e Clínica Aurora (lead, sem loja · PD-040). Trocar fica no mesmo módulo; um detalhe (campanha · produto · achado) volta à lista (PD-042).
`Perguntar à IA` é ação global persistente no header de toda tela; abre painel contextual que pode expandir para conversa completa (PD-012). Não é item de navegação.
`🔔 Notificações` (PD-037) fica ao lado, também em toda tela: recebe o que é entregue "no aplicativo" — achados (pelas preferências de Configurações), leituras de rotina, relatórios prontos, erro de integração, saldo de créditos de IA baixo ou esgotado (PD-057) — e leva ao item. Não é item de navegação nem destino.
O que a pessoa faz no protótipo fica guardado neste navegador (PD-036), separado por empresa (PD-042); Configurações › Espaço de trabalho › "Restaurar dados de exemplo" volta ao seed das duas.

## Navegação (decidida)

Menu consolidado do PRD Demand Intelligence, **igual ao print do usuário** (PD-044). ● item · ○ subitem; o pai de um submenu abre e fecha a lista (aberta por padrão).

```
APP                                                    [ Perguntar à IA ] · [🔔] em toda tela (PD-012 · PD-037)
│
● Início                      Command Center · 4 visões (E-commerce · Marketing · Vendas · Demanda)   PD-001 · PD-029
│   └── Achados  (fora do menu) "alertas e oportunidades": Feed → Achado → Action Preview · Precisa de ação › Ver todos   PD-004 · PD-008
│
● Inteligência                abre e fecha · "constrói, explora e analisa" (o Início resume e acompanha)
│   ○ Dashboards              central de predefinidos por área · personalizados em breve               PD-044 · PD-003
│   │   ├── Marketing          → Desempenho · Visão geral   (Explorer: Meta · Google Ads · GA4)        PD-013 · PD-017
│   │   │   └── Campaign Detail   drill inline: Ad Set (Meta) / Ad Group (Google) → Ads                PD-015
│   │   ├── Geração de demanda → Desempenho · Aquisição
│   │   ├── Mídia paga         → Desempenho · Mídia (impressões · cliques · CTR · CPM · custo por clique)   PD-049
│   │   ├── E-commerce         → E-commerce · Visão geral (sem loja: conectar loja)
│   │   └── Vendas             em breve (precisa de CRM)
│   ○ Relatórios              List · Setup · View                                                      PD-007
│   ○ Programação             rotinas = prompts agendados: lista · criação · histórico                  PD-027
│   ○ Metas                   metas por empresa · conta · canal · período                               PD-020
│
● E-commerce                  Shopify · Nuvemshop · Explorer (mesma mecânica) · Product Detail          PD-006 · PD-009
● CRM                         em breve                                                                   PD-044
● Marketing OS                catálogo de agentes · invocação contextual segue a principal · conversa com o agente  PD-018 · PD-058
● Formações                   catálogo em cards · categorias · certificados › Formação › Aula           PD-035
● Processos                   abre e fecha
│   ○ Ferramentas             em breve                                                                   PD-044
│   ○ Playbooks               processos: etapas · checklist · progresso por empresa › Playbook           PD-050
● Serviços                    em breve (agência · consultoria)                                           PD-044
● Administração               abre e fecha
    ○ Integrações             Mídia + E-commerce · status · conta · conectar em 3 passos                 PD-043
    ○ Configurações           Espaço de trabalho & Empresas · Contexto · Usuários e perfis · Notificações · IA externa · Plano · Créditos de IA
                              └── Configuração inicial (/onboarding, fora do menu)

fora do menu, sem tela: Competitors (PD-007)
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
VER        Início (+ Achados) · Inteligência › Dashboards (Desempenho · E-commerce) · E-commerce
ENTENDER   Achados  (+ Perguntar à IA transversal)
AGIR       Marketing OS · Inteligência › Relatórios · Programação · Action Preview
DIRIGIR    Inteligência › Metas
APRENDER   Formações · Processos › Playbooks (Ferramentas em breve)
OPERAR     Administração › Integrações · Configurações
EM BREVE   CRM · Processos › Ferramentas · Serviços · dashboards personalizados · Dashboard com IA · Marketing OS › apresentações, imagens e design
```

## Módulos e responsabilidades

| Módulo | Responde | Não faz |
|---|---|---|
| Início | "como estou, o que mudou, onde olhar agora" — Precisa de ação em destaque; hero e metas por visão (PD-029) | análise profunda; ser só dashboard; canvas personalizável; blocos "recentes" (PD-051) |
| Achados (do Início) | "o que precisa de atenção, por quê, o que fazer" | ser lista genérica de notificações |
| Inteligência › Dashboards | "que visão pronta existe para esta área, com dado de quando e de que fonte" — abre o explorador certo | ser construtor livre (PD-003); ter dado próprio |
| Desempenho (dashboard Marketing) | "quanto a mídia gastou e trouxe, onde, comparado a quê"; entrega (impressões · cliques · CTR · CPM · custo por clique) na visão Mídia (PD-049) | interpretar sozinho |
| E-commerce | "quanto o e-commerce vendeu, quais produtos, quem compra, onde o funil da loja perde" (PD-051) | virar ERP / gestão de pedidos |
| Inteligência › Programação | "o que a IA lê e entrega sozinha, quando" (rotinas) | executar ações nas plataformas; gerir tarefas |
| Perguntar à IA (transversal) | "explique · aprofunde · compare" no contexto da tela | ser destino de navegação |
| Marketing OS | "produza / analise X para mim" | agir sozinho nas plataformas |
| Metas | definir alvo do mês e ver a projeção de fechamento das cumulativas (estimativa · PD-054) | mostrar performance; período livre |
| Relatórios | empacotar e distribuir: agendado ou salvo para gerar quando quiser, a partir de um modelo (PD-052) | análise nova |
| Formações | aprender (catálogo · formação · aula · certificado) | avaliar / recomendar formações por IA (V2) |
| Processos › Playbooks | seguir um processo: etapas, checklist e progresso da empresa, com material, agente e tela de cada etapa (PD-050) | virar gestão de projeto (prazo, responsável, tarefa) |
| CRM · Ferramentas · Serviços | em breve: dizer o que vem e o que usar hoje | fingir dado ou função |
| Administração › Integrações | conectar (autorizar · escolher conta · sincronizar), acompanhar as fontes e entender a falha (autorização expirada · erro, PD-055) | configurar a plataforma (Configurações) |
| Administração › Configurações | plataforma, empresas, contexto, pessoas e perfis (Administrador · Membro) com convites, notificações, plano Performance e add-ons (PD-053), créditos de IA: saldo da conta, consumo, histórico e compra (PD-057) | — |

## Hierarquia de entidades (experiência)

```
Workspace (Espaço de trabalho: empresas do plano, até 3)
 ├─ Empresa  (contexto · metas · perfil da pessoa · vocabulário de resultado: conversões e CPA ou leads e CPL · PD-048)   tudo abaixo é da empresa ativa (PD-042)
 │   ├─ Integrações  Mídia (Meta · Google Ads · GA4) · E-commerce (Shopify · Nuvemshop, opcional: sem loja → PD-040)
 │   │    └─ uma conta por fonte (conta de anúncios · propriedade · loja), escolhida ao conectar (PD-043)
 │   ├─ Campaigns › Ad Sets (Meta) / Ad Groups (Google) › Ads   ·   Products (com loja) · Página de destino (sem loja)
 │   ├─ Metas
 │   ├─ Inteligência items  (alerta · insight · oportunidade)
 │   ├─ Agent runs · Relatórios · Rotinas · Ask threads · notificações do sino · progresso dos playbooks (PD-050) · pessoas e convites (PD-053)
 └─ Pessoa   progresso em Formações · materiais baixados · preferências de notificação · visão lembrada do Início · submenus fechados · add-ons pedidos
            o login de cada provedor é da pessoa: ao conectar, ela vê as contas das duas empresas e só escolhe as da empresa ativa
```

## Relações entre telas

```
Início ──KPI Mídia──→ Desempenho (CTR · CPM → visão Mídia)        Início ──KPI E-commerce──→ E-commerce
Início ──Precisa de ação › Ver todos──→ Achados ──→ Achado Detail ──Evidence──→ Desempenho | E-commerce (filtrado) ──→ Ask
Dashboards ──Marketing──→ Desempenho · Visão geral   ──Geração de demanda──→ Desempenho · Aquisição (?visao=)   ──Mídia paga──→ Desempenho · Mídia   ──E-commerce──→ E-commerce | sem loja: Integrações (?categoria=ecommerce)
Desempenho ──breadcrumb "Dashboards › Desempenho"──→ Dashboards        Achados ──breadcrumb "Início › Achados"──→ Início
Lacuna de fonte (Início · faixas · Metas) ──"Conectar X"──→ Integrações ?conectar=X (diálogo: autorizar · escolher conta · sincronizar · PD-043)
Configuração inicial ──Conectar──→ o mesmo diálogo        🔔 erro de integração ──→ reconectar a fonte ou tentar de novo (PD-055)
Configurações › Dados de exemplo ──Simular falha──→ a fonte fica com autorização expirada ou erro em toda a plataforma
Configurações › Dados de exemplo ──Simular saldo──→ créditos baixos ou esgotados: notas nas telas que gastam e aviso no 🔔 (PD-057)
Perguntar à IA · agente · rotina · Marketing OS ──nota de saldo › Comprar créditos──→ Configurações › Créditos de IA ?comprar=1   |   Marketing OS e Plano ──saldo──→ Créditos de IA
CRM · Ferramentas · Serviços (em breve) ──"Enquanto isso"──→ Desempenho · Formações · Playbooks · Marketing OS
Desempenho ──→ Campaign Detail ──→ Ask "esta campanha" · Agent · Product(s) promovido(s) | sem loja: Página de destino (GA4) ──→ Agent Página de destino (PD-040)
E-commerce ──→ Product Detail ──→ tráfego (GA4) · mídia (campanhas) · Ask · Agent (landing / criativo)
Achado Detail ──Recommendation──→ Action Preview (camada) ──confirmar──→ decisão (texto · critério · data) ──→ Acompanhamento   |  Agent · Report · snooze
Achado Detail ──Status ▾ › Registrar decisão…──→ Acompanhamento (qualquer achado com recomendação · PD-031 ampliada)
Campaign · Product · Achado · Playbook ──ação──→ Conversa com o agente (contexto pré-carregado)
Achado Detail ──Agent──→ Conversa com o agente (?achado=) ──"Anexar ao achado"──→ Achado Detail (resultado no histórico → decidir)
Metas ──→ Início (●) · Desempenho / E-commerce (linha de meta) · Inteligência (regras)
Formações ──Formação──→ Aula ──→ Playbook ──→ Agent (aplicar) · Desempenho (verificar)
Playbooks ──→ Playbook (/playbooks/:id) ──etapa──→ material · Conversa com o agente (?material=) · tela da etapa (Metas · Desempenho · Relatórios…)   Playbook ──relacionados──→ Formação · agente
Perguntar à IA ──"Para aprofundar"──→ Playbook · Formação (PD-056)
Programação ──execução──→ Histórico ──Abrir──→ leitura entregue (motor do Perguntar à IA) · 🔔 · e-mail   |  Rotina com agente ──→ Conversa com o agente (fora desta fase)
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
| Início | company · período · Indicadores vs meta |
| Desempenho / Explorer | visão atual: métricas · dimensão · filtros |
| Campaign Detail | Campaign X · período · insights ativos |
| E-commerce / Product Detail | Product Y · venda × tráfego × mídia |
| Achado Detail | insight + evidências |
| Report View | report · período |

Resposta sempre no padrão de evidência (PD-016): DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO, com fonte · conta · período.
A tela declara também **a entidade** (campanha · produto · achado): a resposta sai do seed dela e da fila viva, não de um roteiro fixo — perguntar pela Bolsa Tote Couro não pode devolver o funil do Vestido Midi Linho (usability-review U1). Pergunta com premissa falsa é corrigida antes da resposta.

## Marketing OS (agentes) — organização (PD-058 · PD-044 · ADR-001)

```
Hub /agents
├─ Conversas recentes (retomar)            "21 agentes · N créditos de IA" → Configurações › Créditos de IA (PD-057)
├─ busca · Todos | Copilotos | Apresentações | Imagens e design · área ▾ · ☆ Favoritos
└─ cartões (ícone · nome · categoria e custo)  │  agente selecionado: Entrada → Processo → Saída · custo · plano
                                        │  "Conversar com o agente"   (abaixo de lg o cartão abre a conversa)
Conversa /agents/:id  (?conversa= retoma · ?campaign= ?product= ?achado= ?material= fixam o contexto)
pedido (grátis) → [pergunta o que falta] → [Gerar … · N créditos] → raciocínio → fontes → entrega (evidência primeiro)
      → ação proposta ⟶ confirmar → prévia do achado com a proposta do agente  |  recusar → nada muda
      → pergunta (1 crédito, sem refazer) · Gerar de novo (N) · salvar · exportar · relatório · anexar ao achado · duplicar · útil / não útil
```

Catálogo (PD-058 = PRD § 21): 12 copilotos · 5 apresentações · 4 de imagens e design, nas áreas Marketing · Vendas · Growth · CRM · E-commerce. As cinco capacidades da PD-039 seguem com os mesmos ids e são as chamadas contextuais (PD-018): campanha → Criativo · Página de destino (sem loja: + Texto) · produto → Página de destino · Texto · achado → a do achado · Playbooks → a do material. Apresentações e imagens pedem plano Crescimento; sem a fonte (loja, CRM) o agente diz isso e não cobra. Créditos: os da conta (PD-057); na conversa só a entrega gasta.

## Implementação (PD-021) — rota ↔ tela ↔ arquivo

```
Shell        src/components/shell/app-shell.tsx      SidebarProvider › AppSidebar + SidebarInset › AppHeader + <Outlet/>
Sidebar      src/components/shell/app-sidebar.tsx     navy da marca real (PD-045) · aberta: logotipo The Growth em negativo · rail: símbolo (brand-mark.tsx) · menu do print em nav.ts (`nav`, PD-044): raiz + 3 submenus que abrem e fecham (Collapsible; fechados = preferência da pessoa `menu:recolhidos`); rail de ícones: o pai abre um menu ao lado; "em breve" no item; rotas fora do menu acendem o dono (`also`: /performance → Dashboards · /intelligence → Início · /onboarding → Configurações); footer: bloco do usuário (mock `currentUser` com o papel na empresa ativa, sem menu)
Empresa      src/components/shell/company-menu.tsx    seletor com resumo (PD-041 · lib/company-summary.ts); empresas e empresa ativa em mocks/companies.ts; trocar = gravar e recarregar em `pathForSwitch` (PD-042)
Header       src/components/shell/app-header.tsx      [SidebarTrigger] [Empresa ▾] [Período ▾] [Comparação ▾] … [🔔] [Perguntar à IA]; sino em notifications-menu.tsx (PD-037, dados em app/notifications.tsx); seleções vivem no AskContextProvider (header.*); abaixo de `md` a Comparação sai do header (segue visível nos chips do Perguntar à IA), Perguntar à IA nunca sai
Perguntar à IA       src/components/shell/ask-panel.tsx       painel não-modal à direita (contextual) + Sheet largo (expanded); conversa em ask-thread.tsx; mock em src/mocks/ask.ts; não é rota · conversa sobre AI Elements: ask-conversation.tsx (carrega ao abrir) · runtime: features/ask-ai/runtime (ADR-001)
             src/components/shell/ask-context.tsx     contexto da tela (escopo + detalhes + entidade) via useAskScreenContext; estado open compartilhado (botões "Perguntar à IA sobre…" nas telas); company/período/comparação selecionados no header (visuais, sem persistência) alimentam os chips do Ask
Router       src/app/router.tsx                       createBrowserRouter; layout route "/" = AppShell

/                                   01  Início              features/home/home-screen.tsx
/dashboards                         16  Dashboards          features/dashboards/dashboards-screen.tsx   (implementada; predefinidos → exploradores · personalizados em breve · PD-044)
/performance                        02  Desempenho       features/performance/performance-screen.tsx   (Explorer implementado; fora do menu: dashboard Marketing; `?visao=` abre um preset: aquisicao · midia (PD-049))
/performance/campaigns/:campaignId  02.3 Campaign Detail  features/performance/campaign-detail-screen.tsx   (implementada; Ad Sets/Ad Groups → Ads inline)
/commerce                           03  E-commerce          features/commerce/commerce-screen.tsx   (implementada; mecânica do Explorer; empresa sem loja: "nenhuma loja conectada" · PD-040)
/commerce/products/:productId       03.2 Product Detail   features/commerce/product-detail-screen.tsx   (implementada; funil GA4 + campanhas via tracking)
/intelligence                       04  Achados           features/intelligence/intelligence-screen.tsx   (implementada; fora do menu: "ver todos" do Início, que deriva do mesmo seed)
/intelligence/:insightId            04.1 Achado Detail   features/intelligence/insight-detail-screen.tsx   (implementada; Action Preview = Dialog)
/agents                             06  Marketing OS       features/agents/agents-screen.tsx   (implementada; catálogo do PRD + agente selecionado · PD-058)
/agents/:agentId                    06.1 Conversa         features/agents/agent-chat-screen.tsx   (implementada; AI Elements · ?conversa= · ?campaign= · ?product= · ?achado= fixam o contexto)
/goals                              07  Metas             features/goals/goals-screen.tsx   (implementada, baixa profundidade)
/reports                            08  Relatórios           features/reports/reports-screen.tsx   (implementada; Setup/View em Dialog)
/routines                           13  Programação          features/routines/routines-screen.tsx   (implementada; rotinas; `RoutinesProvider`; `?nova=1` abre a criação; editar · duplicar · excluir)
/learn                              09  Formações            features/learn/learn-screen.tsx   (implementada; catálogo · `?categoria=` · `?q=`; `?aba=playbooks` antigo redireciona para /playbooks)
/learn/:courseId                    09.1 Formação           features/learn/course-detail-screen.tsx   (implementada; mock · PD-035)
/learn/:courseId/:lessonId          09.2 Aula               features/learn/lesson-screen.tsx   (implementada; player mock · PD-035)
/certificados/:codigo               09.3 Validação          features/learn/certificate-validation-screen.tsx   (implementada; fora da shell, página de quem recebe o link · PD-035)
/playbooks                          10  Playbooks            features/processes/playbooks-screen.tsx   (implementada; Processos › Playbooks · catálogo de processos: em andamento · todos · categoria · PD-050)
/playbooks/:playbookId              10.1 Playbook           features/processes/playbook-detail-screen.tsx   (implementada; etapas com checklist · progresso por empresa · âncora #etapa-n · PD-050)
/tools · /crm · /services           17  Áreas em breve       features/processes/tools-screen.tsx · features/crm · features/services   (em breve · `components/domain/soon-area.tsx`)
/integrations                       14  Integrações          features/integrations/integrations-screen.tsx   (implementada; ConnectionsProvider; conectar em 3 passos `components/connect-dialog.tsx` · `?conectar=` · `?categoria=` · PD-043)
/onboarding                         11  Onboarding        features/onboarding/onboarding-screen.tsx   (fora do menu; 4 passos; conectar = o mesmo diálogo)
/settings                           12  Configurações          features/settings/settings-screen.tsx   (implementada; Administração › Configurações; tabs 12.2–12.4 + Plano Performance + Créditos de IA `?secao=creditos` `&comprar=1`; pessoas e convites; Dados de exemplo › Simular falha e Simular saldo · PD-053 · PD-055 · PD-057)
```

Sem rota: Perguntar à IA (shell) · Action Preview (camada sobre 04.1) · Campaigns 02.2 (sub-área; rota a definir com o contrato).

> Rótulos de navegação em pt-BR desde PD-023. As rotas (`/performance`, `/goals`) seguem em inglês por serem identificador técnico.
