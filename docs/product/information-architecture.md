# Arquitetura de informação

Só experiência: navegação, módulos, agrupamentos, relações. Sem backend.
Status: **navegação decidida** (PD-001..075) · 2026-09-28 (abas do E-commerce · PD-075) · 2026-09-26 (revisão de 24/09: menu sem E-commerce, CRM e Programação · PD-065; Relatórios com resumo da IA · PD-066; Processos galeria · PD-072; Serviços catálogo · PD-073)

## Regra

Produto modular. Nenhuma jornada `Início → X → Y → Z` é obrigatória. Entrada direta válida em Formações · Processos · Dashboards · Marketing OS · Relatórios · Serviços.
O menu é o da PD-065 (revisão de 24/09, substitui o print da PD-044): item, submenu, ordem e nome só mudam com decisão.

## Contexto global

Toda tela opera sob `[Empresa ▾] [Período ▾]`. Conta / canal / loja são filtros locais.
`[Empresa ▾]` (PD-041) troca de empresa e mostra, por empresa, quanto precisa de ação e quantas metas estão fora — a mesma conta do Início e de Metas; "Gerenciar empresas" leva a Configurações › Espaço de trabalho. No protótipo são duas: Norte (loja própria) e Clínica Aurora (lead, sem loja · PD-040). Trocar fica no mesmo módulo; um detalhe (campanha · produto · achado) volta à lista (PD-042).
`Perguntar à IA` é ação global persistente no header de toda tela; abre painel contextual que pode expandir para conversa completa (PD-012). Não é item de navegação.
`🔔 Notificações` (PD-037) fica ao lado, também em toda tela: recebe o que é entregue "no aplicativo" — achados (pelas preferências de Configurações), leituras de rotina, relatórios prontos, erro de integração, saldo de créditos de IA baixo ou esgotado (PD-057) — e leva ao item. Não é item de navegação nem destino.
O que a pessoa faz no protótipo fica guardado neste navegador (PD-036), separado por empresa (PD-042); Configurações › Espaço de trabalho › "Restaurar dados de exemplo" volta ao seed das duas.
Com login (PD-079 · PD-080): sem sessão, toda rota do app vai a `/entrar?voltar=`; o seletor lista as empresas da pessoa, do banco, e embaixo os **Exemplos** (Norte e Clínica Aurora). Na empresa da pessoa, Início, Desempenho (com o detalhe da campanha), Metas e Achados (com o detalhe) leem a Meta Ads de verdade quando ela tem dado (fase 3 · PD-083): um painel só da mídia no Início, campanha → conjunto → anúncio no Desempenho, metas do mês e as regras de detecção rodando no banco; sem dado, ou nas telas que ainda não leem (Dashboards, E-commerce, Relatórios, Marketing OS), fica a lacuna de fonte, que diz o estado da Meta Ads (nenhuma, importando o histórico, atualizada até a hora de hoje · PD-082, em falha, pedindo nova autorização ou desconectada) e leva a Integrações, onde ela conecta (fase 2 do ADR-002). Com dado da Meta Ads, o Perguntar à IA responde de verdade (fase 4 · PD-084), com as conversas no banco, de quem pergunta; o achado de Precisa de ação ganha a leitura da IA e o Início, os Insights do dia; Configurações ganha Créditos de IA do espaço, com o pedido de recarga ao time. Sem dado, o Perguntar à IA diz que não há dado; o sino fica vazio. Integrações, Configurações, Formações, Processos e Serviços abrem. O espaço de trabalho é gerenciado por quem o criou (PD-078). Sem banco no deploy, o app é o protótipo de sempre, sem login.

## Navegação (decidida)

Menu da revisão de 24/09 (PD-065, substitui o print da PD-044). ● item · ○ subitem; o pai de um submenu abre e fecha a lista (aberta por padrão).

```
APP                                                    [ Perguntar à IA ] · [🔔] em toda tela (PD-012 · PD-037)
│
● Início                      Command Center · visões escolhidas pela pessoa (Geração de demanda padrão · Marketing · Vendas · E-commerce) · Insights   PD-001 · PD-067 · PD-068
│   └── Achados  (fora do menu) "alertas e oportunidades": Feed → Achado → Action Preview · Insights › Ver todos   PD-004 · PD-008
│
● Inteligência                abre e fecha · "constrói, explora e analisa" (o Início resume e acompanha)
│   ○ Dashboards              predefinidos · personalizados criados por prompt · compartilhar por link   PD-070 · PD-003
│   │   ├── Marketing          → Desempenho · Visão geral   (Explorer: Meta · Google Ads · GA4)        PD-013 · PD-017
│   │   │   └── Campaign Detail   drill inline: Ad Set (Meta) / Ad Group (Google) → Ads                PD-015
│   │   ├── Geração de demanda → Desempenho · Aquisição
│   │   ├── Mídia paga         → Desempenho · Mídia                                                    PD-049
│   │   ├── E-commerce         → E-commerce (fora do menu; sem loja: conectar loja, adicional)          PD-065
│   │   │                        abas Visão geral · Produtos · Clientes · Auditoria                     PD-075
│   │   │   └── Product Detail
│   │   ├── Meta Ads vs Google Ads · Pago vs orgânico · Campanhas que vendem/convertem · Criativos · Produtos que mais vendem · Vendas (CRM)
│   │   │                      → Dashboard (/dashboards/:id), montado com as peças da biblioteca        PD-070
│   │   ├── Personalizados     Criar dashboard (/dashboards/novo, prompt → prévia → salvar · 5 créditos) → /dashboards/:id
│   │   └── Compartilhado      /compartilhado/:token, fora da shell, só leitura
│   ○ Relatórios              relatórios e resumos da IA · agenda · e-mail, WhatsApp, no aplicativo       PD-066 · PD-052
│   ○ Metas                   metas do mês · benchmark do segmento ou do histórico                        PD-054 · PD-071
│
● Análise competitiva         em breve                                                                   PD-065
● Monitor de GEO              em breve: onde a marca aparece nas respostas de IA                         PD-065
● Marketing OS                catálogo de agentes · invocação contextual segue a principal · conversa com o agente  PD-018 · PD-058
● Formações                   catálogo em cards · categorias · certificados › Formação › Aula           PD-035
● Processos                   galeria de documentos para baixar (Playbooks · Modelos · Planilhas · Ferramentas · Cargos)   PD-072
● Serviços                    catálogo (agência · consultoria) com Solicitar                             PD-073
● Administração               abre e fecha
    ○ Integrações             Mídia · E-commerce (adicional) · CRM (adicional) · conectar em 3 passos    PD-043 · PD-074
    ○ Configurações           Espaço de trabalho & Empresas · Contexto (com o critério de MQL) · Usuários e perfis · Notificações · IA externa · Plano · Créditos de IA
                              └── Configuração inicial (/onboarding, fora do menu)

redirecionam: /routines → /reports · /crm → Integrações › CRM · /tools · /playbooks · /playbooks/:id → /processes
```

## Padrões transversais

```
Explorer      preset → métricas + dimensão + filtros → viz → tabela → drill-down   Desempenho · E-commerce   PD-017
Perguntar à IA        [Perguntar à IA] → side panel (contexto pinned) → expandir · threads       toda tela                PD-012
Evidência     DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO                   Inteligência · Perguntar à IA    PD-016
Agente        ação contextual (Campaign · Product · Achado)                    Hub = secundário         PD-018
Tracking      disponível → relação Mídia × E-commerce · insuficiente → CTA       02.3 · 03.2              PD-019
```

## Agrupamentos

```
VER        Início (+ Achados) · Inteligência › Dashboards (Desempenho · E-commerce · Dashboard · personalizados)
ENTENDER   Achados  (+ Perguntar à IA transversal)
AGIR       Marketing OS · Inteligência › Relatórios (relatórios e resumos da IA) · Action Preview
DIRIGIR    Inteligência › Metas
APRENDER   Formações · Processos (galeria)
CONTRATAR  Serviços
OPERAR     Administração › Integrações · Configurações
EM BREVE   Análise competitiva · Monitor de GEO
```

## Módulos e responsabilidades

| Módulo | Responde | Não faz |
|---|---|---|
| Início | "como estou contra o plano, para onde vou, onde olhar agora" — visões escolhidas pela pessoa (PD-067), Insights (PD-068) | análise profunda; montar blocos; blocos "recentes" (PD-051) |
| Achados (do Início) | "o que precisa de atenção, por quê, o que fazer" | ser lista genérica de notificações |
| Inteligência › Dashboards | "que visão pronta existe, para quem serve, e qual eu preciso que não existe" — predefinidos, criados por prompt, compartilhados por link (PD-070) | construtor de arrastar e soltar (PD-003); ter dado próprio |
| Desempenho (dashboard Marketing) | "quanto a mídia gastou e trouxe, onde, comparado a quê"; entrega (impressões · cliques · CTR · CPM · custo por clique) na visão Mídia (PD-049) | interpretar sozinho |
| E-commerce (dashboard, fora do menu) | "quanto o e-commerce vendeu, quais produtos, quem compra, onde o funil da loja perde" (PD-051 · PD-065); abas Produtos (vendidos · abandonados · sem estoque), Clientes (base e RFV) e Auditoria da loja (PD-075) | virar ERP / gestão de pedidos |
| Perguntar à IA (transversal) | "explique · aprofunde · compare" no contexto da tela | ser destino de navegação |
| Marketing OS | "produza / analise X para mim" | agir sozinho nas plataformas |
| Metas | definir alvo do mês, com sugestão pelo histórico ou pelo segmento (PD-071), e ver a projeção das cumulativas (PD-054) | mostrar performance; período livre; benchmark de investimento |
| Relatórios | empacotar e distribuir: relatório (números) ou resumo da IA, agendado ou salvo, por e-mail, WhatsApp ou no aplicativo (PD-052 · PD-066) | executar ações nas plataformas |
| Formações | aprender (catálogo · formação · aula · certificado) | avaliar / recomendar formações por IA (V2) |
| Processos | baixar documentos prontos: playbooks, modelos, planilhas, ferramentas, cargos (PD-072) | virar gestão de projeto; gerar arquivo na hora |
| Serviços | ver e pedir serviços de agência e consultoria (PD-073) | preço e contratação online |
| Análise competitiva · Monitor de GEO | em breve: dizer o que vem e o que usar hoje | fingir dado ou função |
| Administração › Integrações | conectar (autorizar · escolher conta · sincronizar), acompanhar as fontes e entender a falha (PD-055); E-commerce e CRM marcados adicional (PD-074) | configurar a plataforma (Configurações) |
| Administração › Configurações | plataforma, empresas, contexto, pessoas e perfis (Administrador · Membro) com convites, notificações, plano Performance e add-ons (PD-053), créditos de IA: saldo da conta, consumo, histórico e compra (PD-057) | — |

## Hierarquia de entidades (experiência)

```
Workspace (Espaço de trabalho: empresas do plano, até 3)
 ├─ Empresa  (contexto · metas · perfil da pessoa · vocabulário de resultado: conversões e CPA ou leads e CPL · PD-048)   tudo abaixo é da empresa ativa (PD-042)
 │   ├─ Integrações  Mídia (Meta · Google Ads · GA4) · E-commerce (Shopify · Nuvemshop, adicional) · CRM (RD Station CRM · HubSpot · Pipedrive, adicional · PD-069)
 │   │    └─ uma conta por fonte (conta de anúncios · propriedade · loja), escolhida ao conectar (PD-043)
 │   ├─ Campaigns › Ad Sets (Meta) / Ad Groups (Google) › Ads   ·   Products (com loja) · Página de destino (sem loja)
 │   ├─ Metas · critério de MQL (PD-069) · dashboards personalizados e links compartilhados (PD-070)
 │   ├─ Inteligência items  (alerta · insight · oportunidade)
 │   ├─ Agent runs · Relatórios e resumos da IA · Ask threads · notificações do sino · pedidos de serviço (PD-073) · pessoas e convites (PD-053)
 └─ Pessoa   progresso em Formações · documentos baixados · preferências de notificação · visões escolhidas e visão lembrada do Início (PD-067) · submenus fechados · add-ons pedidos
            o login de cada provedor é da pessoa: ao conectar, ela vê as contas das duas empresas e só escolhe as da empresa ativa
```

## Relações entre telas

```
Início ──KPI Mídia──→ Desempenho (CTR · CPM → visão Mídia)        Início ──KPI E-commerce──→ E-commerce
Início ──Insights › Ver todos──→ Achados ──→ Achado Detail ──Evidence──→ Desempenho | E-commerce (filtrado) ──→ Ask
Dashboards ──Marketing──→ Desempenho · Visão geral   ──Geração de demanda──→ Desempenho · Aquisição (?visao=)   ──Mídia paga──→ Desempenho · Mídia   ──E-commerce──→ E-commerce | sem loja: Integrações (?categoria=ecommerce)
Dashboards ──predefinido novo · personalizado──→ Dashboard /dashboards/:id ──Compartilhar──→ /compartilhado/:token   ──Enviar como relatório──→ Relatórios (assistente com o dashboard)
Dashboards ──Criar dashboard──→ /dashboards/novo (prompt → prévia → Salvar, 5 créditos) ──→ Dashboard
Início ──Personalizar──→ escolha das visões · visão sem conector ──Conectar──→ Integrações ?categoria=crm | ecommerce
Início › Geração de demanda ──MQL sem critério──→ Configurações › Contexto   Metas ──Sem meta › Usar──→ meta com a sugestão (histórico ou segmento)
Desempenho · E-commerce ──breadcrumb "Dashboards › …"──→ Dashboards        Achados ──breadcrumb "Início › Achados"──→ Início
Lacuna de fonte (Início · faixas · Metas) ──"Conectar X"──→ Integrações ?conectar=X (diálogo: autorizar · escolher conta · sincronizar · PD-043)
Configuração inicial ──Conectar──→ o mesmo diálogo        🔔 erro de integração ──→ reconectar a fonte ou tentar de novo (PD-055)
Configurações › Dados de exemplo ──Simular falha──→ a fonte fica com autorização expirada ou erro em toda a plataforma
Configurações › Dados de exemplo ──Simular saldo──→ créditos baixos ou esgotados: notas nas telas que gastam e aviso no 🔔 (PD-057)
Perguntar à IA · agente · rotina · Marketing OS ──nota de saldo › Comprar créditos──→ Configurações › Créditos de IA ?comprar=1   |   Marketing OS e Plano ──saldo──→ Créditos de IA
Análise competitiva · Monitor de GEO (em breve) ──"Enquanto isso"──→ Desempenho · Marketing OS · Formações
Serviços ──Solicitar──→ pedido registrado na tela (da empresa)
Desempenho ──→ Campaign Detail ──→ Ask "esta campanha" · Agent · Product(s) promovido(s) | sem loja: Página de destino (GA4) ──→ Agent Página de destino (PD-040)
E-commerce ──→ Product Detail ──→ tráfego (GA4) · mídia (campanhas) · Ask · Agent (landing / criativo)
E-commerce › Auditoria ──problema──→ Achado Detail        E-commerce › Produtos ──sem estoque──→ Achado (C7) · Product Detail
Achado Detail ──Recommendation──→ Action Preview (camada) ──confirmar──→ decisão (texto · critério · data) ──→ Acompanhamento   |  Agent · Report · snooze
Achado Detail ──Status ▾ › Registrar decisão…──→ Acompanhamento (qualquer achado com recomendação · PD-031 ampliada)
Campaign · Product · Achado ──ação──→ Conversa com o agente (contexto pré-carregado)
Achado Detail ──Agent──→ Conversa com o agente (?achado=) ──"Anexar ao achado"──→ Achado Detail (resultado no histórico → decidir)
Metas ──→ Início (●) · Desempenho / E-commerce (linha de meta) · Inteligência (regras)
Formações ──Formação──→ Aula ──materiais──→ documento da galeria de Processos (PD-072)
Processos ──Baixar──→ arquivo (DOCX · XLSX · PDF)   ──Aplicar com agente──→ Conversa com o agente (?material=)
Perguntar à IA ──"Para aprofundar"──→ documento de Processos · Formação (PD-056 · PD-072)
Relatórios › resumo da IA ──execução──→ Histórico ──Ver resultado──→ leitura entregue (motor do Perguntar à IA) · 🔔 · e-mail · WhatsApp
Campaign · Product · Achado ──"Relatório"──→ Relatórios (assistente com a entidade de origem: o corpo fala só dela)
Relatórios ──→ Report View (Precisa de ação = fila viva · Próximas ações = decisões) ──→ Perguntar à IA "interprete" · Achado Detail (link)
Qualquer tela ──[Perguntar à IA]──→ painel contextual ──→ conversa completa
Qualquer tela ──[🔔]──→ achado · resultado de resumo da IA (/reports?resumo=) · relatório pronto (/reports?execucao=) · Integrações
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

Catálogo (PD-058 = PRD § 21; vai diminuir com a lista do colega do usuário, Q64 A): 12 copilotos · 5 apresentações · 4 de imagens e design, nas áreas Marketing · Vendas · Growth · CRM · E-commerce. As cinco capacidades da PD-039 seguem com os mesmos ids e são as chamadas contextuais (PD-018): campanha → Criativo · Página de destino (sem loja: + Texto) · produto → Página de destino · Texto · achado → a do achado · documento de Processos → a do material. Apresentações e imagens pedem plano Crescimento; sem a fonte (loja, CRM) o agente diz isso e não cobra. Créditos: os da conta (PD-057); na conversa só a entrega gasta.

## Implementação (PD-021) — rota ↔ tela ↔ arquivo

```
Shell        src/components/shell/app-shell.tsx      SidebarProvider › AppSidebar + SidebarInset › AppHeader + <Outlet/>
Sidebar      src/components/shell/app-sidebar.tsx     navy da marca real (PD-045) · aberta: logotipo The Growth em negativo · rail: símbolo (brand-mark.tsx) · menu da PD-065 em nav.ts (`nav`): raiz + 2 submenus que abrem e fecham (Collapsible; fechados = preferência da pessoa `menu:recolhidos`); rail de ícones: o pai abre um menu ao lado; "em breve" no item; rotas fora do menu acendem o dono (`also`: /performance · /commerce · /dashboards/* → Dashboards · /intelligence → Início · /onboarding → Configurações); footer: bloco do usuário (mock `currentUser` com o papel na empresa ativa, sem menu)
Empresa      src/components/shell/company-menu.tsx    seletor com resumo (PD-041 · lib/company-summary.ts); empresas e empresa ativa em mocks/companies.ts; trocar = gravar e recarregar em `pathForSwitch` (PD-042)
Header       src/components/shell/app-header.tsx      [SidebarTrigger] [Empresa ▾] [Período ▾] [Comparação ▾] … [🔔] [Perguntar à IA]; sino em notifications-menu.tsx (PD-037, dados em app/notifications.tsx); seleções vivem no AskContextProvider (header.*); abaixo de `md` a Comparação sai do header (segue visível nos chips do Perguntar à IA), Perguntar à IA nunca sai
Perguntar à IA       src/components/shell/ask-panel.tsx       painel não-modal à direita (contextual) + Sheet largo (expanded); conversa em ask-thread.tsx; mock em src/mocks/ask.ts; não é rota · conversa sobre AI Elements: ask-conversation.tsx (carrega ao abrir) · runtime: features/ask-ai/runtime (ADR-001)
             src/components/shell/ask-context.tsx     contexto da tela (escopo + detalhes + entidade) via useAskScreenContext; estado open compartilhado (botões "Perguntar à IA sobre…" nas telas); company/período/comparação selecionados no header (visuais, sem persistência) alimentam os chips do Ask
Router       src/app/router.tsx                       createBrowserRouter; layout route "/" = AppShell

/                                   01  Início              features/home/home-screen.tsx
/dashboards                         16  Dashboards          features/dashboards/dashboards-screen.tsx   (predefinidos com "para quem" · personalizados · PD-070)
/dashboards/novo                    16.2 Criar dashboard    features/dashboards/create-dashboard-screen.tsx   (AI Elements, carrega ao abrir · 5 créditos)
/dashboards/:dashboardId            16.1 Dashboard          features/dashboards/dashboard-screen.tsx   (peças da biblioteca · Compartilhar · Enviar como relatório)
/compartilhado/:token               16.3 Compartilhado      features/dashboards/shared-dashboard-screen.tsx   (fora da shell · só leitura)
/performance                        02  Desempenho       features/performance/performance-screen.tsx   (Explorer implementado; fora do menu: dashboard Marketing; `?visao=` abre um preset: aquisicao · midia (PD-049))
/performance/campaigns/:campaignId  02.3 Campaign Detail  features/performance/campaign-detail-screen.tsx   (implementada; Ad Sets/Ad Groups → Ads inline)
/commerce                           03  E-commerce          features/commerce/commerce-screen.tsx   (fora do menu: dashboard E-commerce · PD-065; empresa sem loja: "nenhuma loja conectada" · PD-040)
/commerce/products/:productId       03.2 Product Detail   features/commerce/product-detail-screen.tsx   (implementada; funil GA4 + campanhas via tracking)
/intelligence                       04  Achados           features/intelligence/intelligence-screen.tsx   (implementada; fora do menu: "ver todos" do Início, que deriva do mesmo seed)
/intelligence/:insightId            04.1 Achado Detail   features/intelligence/insight-detail-screen.tsx   (implementada; Action Preview = Dialog)
/agents                             06  Marketing OS       features/agents/agents-screen.tsx   (implementada; catálogo do PRD + agente selecionado · PD-058)
/agents/:agentId                    06.1 Conversa         features/agents/agent-chat-screen.tsx   (implementada; AI Elements · ?conversa= · ?campaign= · ?product= · ?achado= fixam o contexto)
/goals                              07  Metas             features/goals/goals-screen.tsx   (implementada, baixa profundidade)
/reports                            08  Relatórios           features/reports/reports-screen.tsx   (relatórios e resumos da IA · PD-066; `?resumo=` abre o resultado; `?nova=1` abre o Novo resumo da IA; `/routines` redireciona)
/learn                              09  Formações            features/learn/learn-screen.tsx   (implementada; catálogo · `?categoria=` · `?q=`; `?aba=playbooks` antigo redireciona para /processes)
/learn/:courseId                    09.1 Formação           features/learn/course-detail-screen.tsx   (implementada; mock · PD-035)
/learn/:courseId/:lessonId          09.2 Aula               features/learn/lesson-screen.tsx   (implementada; player mock · PD-035)
/certificados/:codigo               09.3 Validação          features/learn/certificate-validation-screen.tsx   (implementada; fora da shell, página de quem recebe o link · PD-035)
/processes                          10  Processos            features/processes/processes-screen.tsx   (galeria · `?categoria=` · `?q=` · `?item=` · PD-072; /playbooks, /playbooks/:id e /tools redirecionam)
/services                           19  Serviços             features/services/services-screen.tsx   (catálogo com Solicitar · PD-073)
/competitors · /geo                 17  Áreas em breve       features/competitors · features/geo   (`components/domain/soon-area.tsx`; /crm redireciona a Integrações › CRM)
/integrations                       14  Integrações          features/integrations/integrations-screen.tsx   (implementada; ConnectionsProvider; conectar em 3 passos `components/connect-dialog.tsx` · `?conectar=` · `?categoria=` · PD-043)
/onboarding                         11  Onboarding        features/onboarding/onboarding-screen.tsx   (fora do menu; 4 passos; conectar = o mesmo diálogo)
/settings                           12  Configurações          features/settings/settings-screen.tsx   (implementada; Administração › Configurações; tabs 12.2–12.4 + Plano Performance + Créditos de IA `?secao=creditos` `&comprar=1`; pessoas e convites; Dados de exemplo › Simular falha e Simular saldo · PD-053 · PD-055 · PD-057)
/entrar · /criar-conta               20 · 20.1 Contas        features/conta/entrar-screen.tsx · criar-conta-screen.tsx   (fora da shell, carregam ao abrir; sem sessão, toda rota do app vai a /entrar?voltar= · PD-079)
/recuperar-senha · /nova-senha      20.2 Recuperar senha    features/conta/recuperar-senha-screen.tsx   (/nova-senha abre pelo link do e-mail)
/confirmar                          20.1 (link do e-mail)   features/conta/confirmar-screen.tsx   (sem tela própria: confirma o e-mail e segue para o convite ou a Configuração inicial)
/convite/:token                     20.3 Aceitar convite    features/conta/convite-screen.tsx
/api/*                              API                     server/ + api/index.ts (Vercel Function · ADR-002 › Notas de implementação)
```

Sem rota: Perguntar à IA (shell) · Action Preview (camada sobre 04.1) · Campaigns 02.2 (sub-área; rota a definir com o contrato).

> Rótulos de navegação em pt-BR desde PD-023. As rotas (`/performance`, `/goals`) seguem em inglês por serem identificador técnico.
