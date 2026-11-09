# Decisões de produto

Decisão explícita > PRD. Uma entrada por decisão, `PD-NNN` sequencial.
**Só decisões estruturais de produto** (módulos, navegação, padrões transversais, escopo, regras de negócio). Decisão local de tela → `Decision log` no contrato em `screen-contracts.md`.
Nunca reescrever uma `Accepted`: criar nova e marcar a antiga `Superseded by PD-NNN`.
Status possíveis: Proposed · Accepted · Superseded · Rejected.

## Formato

```
## PD-NNN — Título

Status: Accepted
Date: YYYY-MM-DD

Decision:
...

Why:
...

Impacts:
docs afetados — cada um atualizado na mesma tarefa, ou marcado "(no change)"
```

---

## PD-001 — Home orientada a Command Center + Intelligence

Status: Accepted
Date: 2026-09-18

Decision:
A Home combina **Command Center** (performance vs metas, mudanças) e **Intelligence** (pontos de atenção, oportunidades). Objetivo: entender rapidamente performance · metas · mudanças · pontos de atenção · oportunidades.

Why:
PME precisa de direção em segundos, não de um dashboard genérico. A Home é a porta de entrada do core loop (J1).

Impacts:
information-architecture.md (nav, relações) · journeys.md (J1) · screen-contracts.md (Home) · v1-scope.md (Goals viram dependência da Home)

PRD: compatível com "Tela inicial" (PRD Indústria §45). PRD Growth não define Home; a decisão preenche a lacuna.

> 2026-09-23 — PD-051: o Início segue centro de comando; os blocos "recentes" do PRD ficam nos módulos e o funil da loja vai para o E-commerce.

---

## PD-002 — Ask Your Data contextual, não só página isolada

Status: Accepted
Date: 2026-09-18
Complementada por PD-012 (Ask fora da nav primária; ação global persistente).

Decision:
Ask Your Data existe como página e **também dentro de outras experiências**:

```
Performance  → perguntar sobre os dados atuais
Insight      → explicar / aprofundar
Campaign     → analisar esta campanha
Dashboard    → interpretar visualização
```

Why:
A pergunta surge onde o dado está. Uma página isolada quebra o fluxo e exige que o usuário re-explique o contexto.

Impacts:
information-architecture.md (pontos de entrada) · journeys.md (J1, J3, J4) · screen-contracts.md (Ask em Home e Detail) · product-thesis.md (princípio 6)

PRD ≠ decisão: PRD modela a IA como "Copilotos" conversacionais (Growth Copilot, E-commerce Copilot) — experiências próprias. Segue-se PD-002: uma capacidade Ask Your Data, contextual. "Copilotos" do PRD passam a descrever escopo de dados, não navegação. (Conflito C2)

---

## PD-003 — Performance Explorer com personalização guiada

Status: Accepted
Date: 2026-09-18

Decision:
Performance tem um **Explorer** próprio para campanhas e métricas, com personalização guiada: período · métricas · dimensão · filtros · ordenação · visualização · drill-down. **Não** é um Dashboard Builder completo.

Why:
Dashboards fixos não respondem "X por Y no período Z"; um builder livre é caro e contraria a simplicidade PME. O meio-termo guiado cobre a maior parte das perguntas.

Impacts:
information-architecture.md (Performance) · journeys.md (J4) · screen-contracts.md (contrato pendente) · v1-scope.md (Dashboard Builder segue OUT)

PRD ≠ decisão: PRD V1 = "somente dashboards pré-configurados, filtros básicos"; Dashboard Builder = V2. PD-003 fica entre os dois. Segue-se PD-003. (Conflito C1)


> 2026-09-26 — PD-070: segue sem construtor livre; a IA monta dashboards a partir das peças prontas da biblioteca ("Criar dashboard" por prompt), e a pessoa muda o dashboard pedindo de novo.
---

## PD-004 — Intelligence: Feed → Detail → Action

Status: Accepted
Date: 2026-09-18
Complementada por PD-008 (origem e camadas dos itens).

Decision:
Intelligence usa a estrutura

```
Feed
 ↓
Detail
 ↓
Action
```

Alertas, insights e oportunidades podem compartilhar a mesma linguagem de experiência quando fizer sentido.

Why:
Um único padrão reduz aprendizado e permite que qualquer item (regra ou IA) termine em ação. Evita três módulos diferentes para coisas parecidas.

Impacts:
information-architecture.md (Intelligence, relações) · journeys.md (J3) · screen-contracts.md (Feed, Detail) · v1-scope.md (origem dos insights segue UNCERTAIN)

PRD ≠ decisão (parcial): PRD V1 = "alertas simples por regra"; insights e oportunidades proativas = V2. PD-004 define a **experiência** comum; a **origem** dos itens (regra vs IA) permanece aberta (Q3). (Conflito C3)

---

## PD-005 — Agents: ~5 capacidades com experiência-base comum

Status: Superseded by PD-058 (a experiência-base comum segue; o catálogo passa a ser o do PRD)
Date: 2026-09-18

Decision:
Começar conceitualmente com cerca de **5 capacidades / agentes principais** que compartilham **uma experiência-base**, em vez de cinco produtos diferentes. A taxonomia final ainda pode mudar.

Why:
Consistência e menor custo de aprendizado; permite trocar a taxonomia sem redesenhar a experiência.

Impacts:
information-architecture.md (Agents) · journeys.md (J5) · screen-contracts.md (contrato pendente) · open-questions.md (Q5 taxonomia)

PRD: compatível — PRD agrupa em 4 famílias (Growth) ou 5 (Indústria) e diz "a UX poderá agrupar essas capacidades".

---

## PD-006 — Experiência-base V1: Growth + Commerce; Indústria é vertical futura

Status: Accepted
Date: 2026-09-18

Decision:
A experiência-base da V1 contempla dois domínios de dados:

```
Growth              Commerce
├── Meta Ads        ├── Shopify
├── Google Ads      └── Nuvemshop
└── GA4
```

O PRD Indústria (ERP, estoque, demanda, forecast) é **vertical futura / extensão**. Não orienta a arquitetura principal agora.

Why:
Mídia + loja é o par que gera a pergunta central do ICP ("o que a mídia trouxe e o que a loja converteu"). Indústria muda ICP, Home e conexões; entrar agora inflaria o produto antes de validar o núcleo.

Impacts:
product-thesis.md (ICP, modelo mental) · v1-scope.md (Commerce IN; Indústria LATER) · information-architecture.md (domínio Commerce) · journeys.md (J3, J4) · screen-contracts.md (inventário) · open-questions.md (Q1 fechada; Q6 forma do Commerce na nav)

PRD: resolve C5. "Copiloto de E-commerce" do PRD vira dados de Commerce acessíveis via Ask Your Data (PD-002) e módulo/visão de Commerce (forma → Q6).

---

## PD-007 — Navegação primária: Reports, Academy e Library entram; Competitors, Services e Tools ficam secundários

Status: Accepted
Date: 2026-09-18

Decision:
Reports, Academy e Library são áreas relevantes e acessíveis do produto (navegação). Competitors, Services (mentorias/serviços) e Recommended Tools **não** ocupam navegação primária agora; ficam como áreas secundárias / futuras até a arquitetura de informação ser validada.

Why:
Reports fecha o loop de valor; Academy e Library são portas de entrada independentes (tese: modular). Os três secundários não sustentam o core loop e têm custo alto de IA.

Impacts:
v1-scope.md (Reports, Academy, Library IN; secundários LATER) · information-architecture.md (nav, agrupamentos) · journeys.md (J5, J6) · screen-contracts.md (inventário) · open-questions.md (Q2 fechada; Q7 agrupamento Learn)

Nota 2026-09-23 (PD-044): Serviços e Ferramentas entram no menu, como no print do usuário, marcadas "em breve" — a área em si segue sem tela na V1. Competitors segue fora.


> 2026-09-26 — PD-065: Análise competitiva entra no menu como área em breve, com Monitor de GEO; Ferramentas sai do menu e vira categoria da galeria de Processos (PD-072); Serviços vira catálogo (PD-073).
---

## PD-008 — Intelligence: detecção determinística, interpretação e recomendação por IA

Status: Accepted
Date: 2026-09-18

Decision:
Intelligence na V1 = regras + insights/oportunidades assistidos por IA, **sem** motor avançado de anomaly detection.

```
DADOS / META / REGRA
        ↓
evento detectado          DETECÇÃO       determinística · regras simples
        ↓
IA interpreta             INTERPRETAÇÃO  IA
        ↓
Insight / Opportunity
        ↓
Recommendation            RECOMENDAÇÃO   IA apoiada por evidência
```

As três camadas ficam visíveis e separadas na experiência (Insight Detail). Complementa PD-004 (Feed → Detail → Action).

Why:
Regras são auditáveis e baratas; a IA agrega valor na leitura e na recomendação, não na detecção. Separar camadas evita hipótese apresentada como fato (tese, princípio 3).

Impacts:
v1-scope.md (Intelligence IN com camadas; anomaly detection LATER) · information-architecture.md (Intelligence) · screen-contracts.md (Insight Detail) · journeys.md (J2) · open-questions.md (Q3 fechada) · decisions.md (C3 resolvido)

PRD: PRD V1 = só regras; proativo = V2. PD-008 mantém detecção por regra e antecipa interpretação/recomendação por IA. (C3)

---

## PD-009 — Commerce é módulo próprio na navegação

Status: Superseded by PD-065 (2026-09-26: E-commerce sai do menu e vira o dashboard E-commerce, fora do menu)
Date: 2026-09-18

Decision:
Commerce (Shopify · Nuvemshop) é módulo próprio: Overview · Products · Product Detail. Performance fica restrito a mídia + analytics (Meta · Google Ads · GA4).

Why:
Perguntas e usuários diferentes (mídia vs loja). O cruzamento acontece em Home, Intelligence, Product Detail e Ask.

Impacts:
information-architecture.md (nav) · screen-contracts.md (03.x) · v1-scope.md (Q6 fechada) · open-questions.md (Q6 fechada) · journeys.md (no change)

---

## PD-010 — Academy e Library agrupados em "Learn"

Status: Superseded by PD-028
Date: 2026-09-18

Decision:
Um item de navegação "Learn" contém Academy e Library. Nome não é final.

Why:
Mesma necessidade ("quero aprender / pegar um material"); libera espaço na nav.

Impacts:
information-architecture.md (nav) · screen-contracts.md (09, 10) · v1-scope.md (Q7 fechada) · open-questions.md (Q7 fechada) · journeys.md (no change)

---

## PD-011 — Intelligence é módulo próprio; Home mostra os itens prioritários

Status: Superseded by PD-026
Date: 2026-09-18

Decision:
Intelligence tem módulo próprio (Feed completo: filtros, histórico, resolvidos). A Home mostra apenas os itens prioritários e leva ao Insight Detail.

Why:
Histórico e filtros não cabem na Home sem poluí-la (PD-001 exige leitura em segundos).

Impacts:
information-architecture.md (nav) · screen-contracts.md (01, 04) · v1-scope.md (Q8 fechada) · open-questions.md (Q8 fechada) · journeys.md (no change)

---

## PD-012 — Ask AI fora da navegação primária: ação global persistente e contextual

Status: Accepted
Date: 2026-09-18

Decision:
Ask Your Data não é item de navegação. É capacidade transversal:

```
qualquer tela
    ↓
[ Ask AI ]              ação global persistente (header)
    ↓
painel contextual       já carrega o contexto da tela quando fizer sentido
    ↓
pode expandir para conversa completa
```

Contexto que acompanha: Performance › Campaign X → Campaign X · Commerce › Product Y → Product Y · Insight → insight + evidências · Report → report + período.

Why:
A pergunta surge onde o dado está (PD-002). Um item de nav criaria uma "página de IA" desconectada do contexto.

Impacts:
information-architecture.md (nav, Ask) · screen-contracts.md (05 vira painel; header de todas as telas) · journeys.md (Ask como passo transversal) · v1-scope.md (Q4 fechada) · open-questions.md (Q4 fechada) · product-thesis.md (no change)

PRD ≠ decisão: PRD prevê Copilotos como destino de navegação. Segue-se PD-012. (C2, reforço)

---

## PD-013 — Performance é uma única superfície: Overview é o preset inicial do Explorer

Status: Accepted
Date: 2026-09-18

Decision:
```
Performance
   ↓
Visão geral            preset inicial
   ↓ usuário altera controles
Explorer personalizado  mesma superfície
```
Não existe tela "Overview" separada. Campaigns (lista) permanece como sub-área.

Why:
Evita duplicar KPI strip, chart e tabela em duas telas; o usuário customiza sem perder o lugar.

Impacts:
information-architecture.md (Performance) · screen-contracts.md (02) · journeys.md (J1) · v1-scope.md (no change) · open-questions.md (Q9 fechada)

---

## PD-014 — Home: faixa única de KPIs agrupada por domínio; Needs attention em destaque; termos inequívocos

Status: Superseded by PD-029
Date: 2026-09-18

Decision:
Uma faixa de KPIs, agrupada visualmente `COMMERCE | GROWTH`. Termos: **Conversions** = quantidade · **CVR / Conversion Rate** = percentual; nunca "Conv" ambíguo. `Needs attention` tem grande relevância na hierarquia: a Home é Command Center + Intelligence, não um dashboard.

Why:
Um domínio por bloco reduz leitura cruzada; a Home existe para dirigir atenção, não para exibir gráficos.

Impacts:
screen-contracts.md (01, 02, 02.3 — nomenclatura) · information-architecture.md (Home) · journeys.md (no change) · open-questions.md (Q10 fechada)

---

## PD-015 — Drill-down inline na campanha; nomenclatura por plataforma

Status: Accepted
Date: 2026-09-18

Decision:
```
Campaign
   ↓ expand
Ad Set (Meta Ads) / Ad Group (Google Ads)
   ↓ expand
Ads
```
Sem telas Ad Set Detail / Ad Detail agora. Nunca chamar estrutura do Google Ads de Ad Set.

Why:
Menos telas; o diagnóstico acontece no contexto da campanha. Nomes da plataforma evitam ruído para quem opera nelas.

Impacts:
screen-contracts.md (02, 02.3) · information-architecture.md (Performance, hierarquia) · open-questions.md (Q11 fechada)

---

## PD-016 — Padrão de evidência: DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO

Status: Accepted
Date: 2026-09-18

Decision:
Toda leitura de IA em Intelligence e Ask AI usa a estrutura explícita:
```
DADO            CPM +18%                                   fato da fonte
INTERPRETAÇÃO   a alta coincide com a piora do CPL         leitura dos dados
HIPÓTESE        o aumento de CPM pode estar contribuindo   possível explicação, nunca causa confirmada
RECOMENDAÇÃO    …                                          ação apoiada em evidência
```
Proibido padrão "causa provável: X". Em espaços compactos (rails, Home) usar prefixos `dado:` · `hipótese:`.
> 2026-09-23 (PD-046) — o prefixo compacto passa a valer de fato: `EvidenceLine compact` vira "dado: …" em linha no Início, nos painéis laterais e no Perguntar à IA. A grade com rótulos em caixa alta fica só no bloco de largura cheia (detalhe do achado, resultado do agente); o DESIGN.md dizia "em toda a aplicação" e contrariava esta decisão.
> 2026-10-21 (PD-165) — na resposta do Perguntar à IA e do Início, o dado é a frase que responde, sem o prefixo "dado:", logo depois do que a IA consultou; interpretação e hipótese seguem com o prefixo, depois dos widgets, e a recomendação vira o próximo passo numerado.

Why:
Tese, princípio 3 e PD-008: hipótese apresentada como fato destrói confiança e induz ação errada.

Impacts:
screen-contracts.md (01, 02.3, 04.1, Ask AI) · information-architecture.md (Intelligence, Ask AI) · journeys.md (J2 Evidence) · product-thesis.md (princípio 3)

---

## PD-017 — Explorer é um padrão de interação compartilhado (Performance e Commerce)

Status: Accepted
Date: 2026-09-19

Decision:
```
preset → métricas + dimensão + filtros → visualização → tabela → drill-down
```
Domínios e métricas diferem; a mecânica é a mesma em Performance (Growth) e Commerce.

Why:
Uma gramática de exploração para os dois domínios; menos aprendizado, menos telas.

Impacts:
information-architecture.md (padrões transversais) · screen-contracts.md (02, 03) · open-questions.md (Q12 fechada) · journeys.md (no change)

---

## PD-018 — Agents: invocação contextual é o acesso principal; Hub é secundário

Status: Accepted
Date: 2026-09-19

Decision:
```
Campaign  → Creative · Landing
Product   → Landing · Copy
Insight   → agente adequado à recomendação
Library   → "aplicar com Agent"
Agents Hub = acesso secundário a todas as capacidades
```
Complementa PD-005 (experiência-base comum). Redesenho de Agents fica para depois.

Why:
O agente vale mais como ação no ponto do problema do que como destino; evita "hub de chatbots" desconectado do loop.

Impacts:
information-architecture.md (Agents, relações) · journeys.md (J5) · screen-contracts.md (06 pendente; ações em 02.3, 03.2, 04.1) · v1-scope.md (no change)

Nota 2026-09-23 (PD-044): o Hub chama-se **Marketing OS** no menu, como no print. A invocação contextual segue sendo o acesso principal.
Nota 2026-09-23 (PD-058): o Hub passa a ter o catálogo do PRD e a execução vira conversa; as chamadas contextuais continuam as mesmas (mesmos ids, `?campaign=` · `?product=` · `?achado=` · `?material=`).

---

## PD-019 — Tracking é progressive enhancement, não pré-requisito

Status: Accepted
Date: 2026-09-19

Decision:
```
tracking disponível     → relação Growth × Commerce (campanha ↔ produto) exibida
tracking insuficiente   → relação indisponível + CTA para melhorar tracking (Agent Tracking & UTM)
```
UTM / tracking não é obrigatório no onboarding.

Why:
Onboarding curto (tese, princípio 2); a relação é um bônus que melhora com a maturidade do cliente.

Impacts:
screen-contracts.md (02.3 e 03.2: estado "sem tracking") · journeys.md (J4 sem etapa de tracking) · information-architecture.md (no change) · v1-scope.md (nota em rastreabilidade)

---

## PD-020 — Detection Rules: usuário controla metas e liga/desliga; produto controla thresholds

Status: Accepted
Date: 2026-09-19

Decision:
```
USER      edita metas (Goals) · ativa / desativa regras
PRODUCT   threshold · janela · volume mínimo · severity defaults
```
Sem tela `Intelligence › Rules` na V1. Os valores atuais em `detection-rules.md` são **PROVISIONAL DEFAULTS** (protótipo · seed · validação de UI e jornadas), não decisões de negócio; calibração posterior com dados reais, sem PD por valor.

Why:
Simplicidade PME (tese, princípio 2); thresholds editáveis geram configuração técnica e ruído antes de existir dado real para calibrar.

Impacts:
detection-rules.md (banner provisional, seção de propriedade) · screen-contracts.md (07 Goals: toggle de regras — pendente) · open-questions.md (Q17 fechada) · information-architecture.md (no change) · v1-scope.md (nota)

---


> 2026-10-20 — PD-150: o liga e desliga das regras sai da tela de Metas; a detecção segue rodando no banco com o padrão, e a regra desligada antes volta ao padrão por "Voltar ao padrão".

## PD-021 — Stack de frontend e fundação de UI

Status: Accepted
Date: 2026-09-19

Decision:
```
Frontend            UI Foundation
├── React           ├── shadcn/ui
├── TypeScript      ├── Style: Rhea
├── Vite (SPA)      ├── Base: Base UI
└── React Router    ├── Icons: Lucide
                    └── Theme: CSS variables
```
Sem design system próprio. Sem Next.js. Hierarquia de referência visual:
```
Product decisions → Screen contracts → shadcn/Rhea → Impeccable refinement
```
Não decidido agora: cor de marca · accent · fonte customizada · radius · dark mode como experiência principal · DataGrid · charts · animação · backend · auth · state global · API layer (defaults Rhea até lá).
> 2026-09-21 — cor de marca, accent e fonte decididos em PD-022 (Growth Co.). Restante segue aberto.

Why:
Mockup navegável rápido com primitives acessíveis e mantidas; Rhea/Base UI dá o piso visual sem inventar sistema; decisões visuais de marca ficam para depois da validação das telas.

Impacts:
v1-scope.md (nota de stack) · README.md (protótipo) · information-architecture.md (no change) · screen-contracts.md (no change) · journeys.md (no change)

> 2026-09-29 — PD-076: o estilo Rhea sai; a referência passa a ser o Geist, pelo estilo Vega do shadcn. Base UI, Lucide e CSS variables seguem.

---

## PD-022 — Identidade visual: Growth Co.

Status: Superseded by PD-045 (2026-09-23: a marca real é The Growth; navy, símbolo e logotipo mudam; cobalto · aqua · cloud · slate · Sora/Inter seguem herdados)
Date: 2026-09-21

Decision:
```
Nome        Growth Co.   ·  tagline "IA para crescer melhor."
Cores       Navy #0A1F44 · Cobalt #2563EB · Aqua #06B6D4 · Cloud #F1F5F9 · Slate #94A3B8
Tipografia  Sora (títulos · marca · números de KPI) · Inter (interface · texto)
Sistema     o ponto = insight · decisão · conexão; IA = nós/camadas/movimento — nunca robô
Aplicação   sidebar navy · conteúdo claro · azul = sinal (ação primária, série atual, ícone IA)
```
Semântica de dado fica fora da paleta de marca: positivo emerald · risco amber · negativo red. Dark mode segue **não decidido**.
Fonte de verdade da marca: `docs/product/brand.md`. Repositório continua `projetox`.

Why:
Brand guidelines entregues pelo usuário (v1.0). Mockup passa a apresentar a marca real para investidores sem criar design system paralelo: só tokens (CSS variables) sobre shadcn/Rhea.

Impacts:
brand.md (novo) · information-architecture.md (sidebar/header) · README.md (nome) · CLAUDE.md (lista de não decididos) · PD-021 (parcialmente Superseded: cor de marca · fonte decididos)

---

## PD-024 — Linguagem visual de painel em toda a aplicação

Status: Accepted · Date: 2026-09-21

Decision:
Toda tela vive sobre canvas Cloud com o conteúdo em **cartões brancos elevados** (Card do Rhea:
`shadow-sm` + anel a 5%, raio 24px). Cada unidade de leitura — faixa de KPI, gráfico, tabela, lista,
formulário, rail — é um cartão; dentro dele a superfície continua contínua (linhas por hairline,
sem moldura por célula). Navy marca o cartão de destaque (Receita no Início · Recomendação no
achado). Abas e sub-navs sobre o canvas são brancas com item ativo navy.

Why:
Decisão do usuário depois de oito propostas para o Início e quatro referências de mercado com o
mesmo padrão (canvas tingido, cartões, número grande, gráfico no cartão, status em pílula). A
versão plana "superfície contínua" (PD-021/22, DESIGN.md até então) lia como pouco contraste,
pouca profundidade e pouca hierarquia. Aplicada primeiro ao Início, depois a Desempenho e
E-commerce, depois ao resto, na mesma conversa.

Revisão 2026-09-21 (mesma conversa, decisão do usuário) — **tirar a cara de template**:
- raio de container **14px** (`--radius-xl`) em vez dos 24px do Rhea; controles seguem pílula.
- cartão só para unidade de leitura; seções secundárias ficam planas no canvas (`Panel flat`).
- sem ícone-em-quadrado por métrica (só no cartão de destaque), sem seta "→" em link de texto,
  sem subtítulo explicando a tela, títulos em Sora (h1 30px · seção 16px navy), status de meta como
  marca + texto na cor (sem pílula pastel), cabeçalho de tabela em navy.
- **seed com nomes reais**: empresa Norte (moda D2C), campanhas com a convenção `Tipo | Nome`
  ("Prospecção | Coleção Primavera", "Busca | Marca e Genérico"…), produtos com nome de catálogo
  ("Vestido Midi Linho", "Bolsa Tote Couro", "Tênis Runner Pro"…), SKUs por categoria. Ids de rota
  não mudam.

Impacts:
DESIGN.md (Elevation · Shapes · Cards · Tabs · assinaturas) · CLAUDE.md (radius sai de "não decidido") · `app-shell.tsx` (canvas) · `components/domain/panel.tsx`,
`kpi-cell.tsx`, `data-table.tsx`, `status-badge.tsx`, `goal-status-pill.tsx`, `metric-icon.tsx` ·
Decision logs de todos os contratos em `screen-contracts.md` (2026-09-21).

Revisão 2026-09-22 (decisão do usuário): **abas e sub-navs deixam de ser pílula branca com item navy** e passam a abas sublinhadas (texto quieto, ativo navy com sublinhado cobalto, hairline sob a faixa) — em Configurações, Aprender, sub-navs dos Explorers, visões do Início e filtros de Integrações. Um desenho só: `globals.css` + `SUBNAV_ITEM`/`SUBNAV_ACTIVE`. DESIGN.md › Tabs e sub-navs atualizado.

> 2026-09-29 — PD-076: canvas e cartões brancos continuam; o raio do cartão vai a 11px, os controles deixam de ser pílula (6px) e o sublinhado da aba ativa passa do cobalto para a tinta.

---

## PD-025 — Teclado: pular para o conteúdo, paleta e acordes

Status: Accepted · Date: 2026-09-22

Decision:
Toda tela tem, como primeiro focável, o link **"Pular para o conteúdo"** (`#conteudo` = o `<main>`);
o header da aplicação fica fora do `<main>` e é o landmark `banner`. Atalhos globais:
`Ctrl/Cmd+K` abre a **paleta** (rotas + Perguntar à IA + Nova meta + Novo relatório), `/` abre o
Ask e foca a pergunta, `g` + letra navega (g i Início · g d Desempenho · g e E-commerce ·
g n Inteligência · g a Agentes · g m Metas · g r Relatórios · g p Aprender · g c Configurações).
Nada dispara dentro de campo, diálogo ou menu. Metas e Relatórios aceitam `?nova=1` / `?novo=1`
para abrir o diálogo de criação ao chegar.

Why:
Critique 2026-09-22 (P0): 15 paradas de Tab entre o topo e o primeiro cartão, zero atalhos,
`command.tsx` instalado sem uso — num produto de uso diário que promete "tudo operável por
teclado" (PRODUCT.md › Acessibilidade).

Impacts:
`app-shell.tsx` · `command-menu.tsx` · `shortcuts.ts` · `app-header.tsx` (aria-keyshortcuts) ·
`ask-thread.tsx` (`#ask-composer`) · `goals-screen.tsx` · `reports-screen.tsx` · DESIGN.md › Navigation.

Nota 2026-09-23 (PD-044): os acordes `g` seguem o menu novo — g i Início · g d Dashboards · g r Relatórios ·
g p Programação · g m Metas · g e E-commerce · g a Marketing OS · g f Formações · g b Playbooks ·
g t Integrações · g c Configurações · g n Achados. Área em breve não tem acorde nem entra na paleta.

## PD-023 — Interface 100% em português

Status: Accepted · Date: 2026-09-21

Decision:
Nenhum texto visível da interface fica em inglês. Isso inclui navegação, títulos de módulo,
rótulos de métrica, estados, botões, vazios, mensagens e microcópia.

Substitui a regra anterior de `CLAUDE.md` ("termos de produto em inglês quando já são o nome da
coisa"). O inglês era a exceção; passa a não existir.

Glossário (fonte única — qualquer tela nova segue isto):

```
NAVEGAÇÃO
Home          → Início          Goals     → Metas
Performance   → Desempenho      Reports   → Relatórios
Commerce      → E-commerce      Learn     → Aprender
Intelligence  → Inteligência    Settings  → Configurações
Agents        → Agentes         Ask AI    → Perguntar à IA

MÉTRICAS
Revenue     → Receita        Conversions → Conversões
Orders      → Pedidos        CVR         → Taxa de conversão
Sessions    → Sessões        AOV         → Ticket médio
Spend       → Investimento   Budget      → Orçamento

ESTRUTURA DE MÍDIA (PD-015 — nomenclatura da plataforma, agora no pt-BR dela)
Campaign → Campanha   Ad Set → Conjunto de anúncios   Ad Group → Grupo de anúncios   Ad → Anúncio

ESTADOS
Active → Ativa   Paused → Pausada   Learning → Em aprendizado   Disconnected → Desconectada

DOMÍNIOS (PD-006)           OUTROS
Growth   → Mídia            Company        → Empresa
Commerce → E-commerce       insight        → achado
                            Needs attention → Precisa de ação
                            What changed    → O que mudou

VERBOS DE AÇÃO (revisão 2026-09-22 — um verbo por destino)
Investigar → leva a um achado (Início · Feed · rail de Inteligência)
Abrir      → leva a uma entidade (campanha · produto · execução · relatório · oportunidade)
Sempre em caixa inicial maiúscula (Adiar · Resolver · Desfazer · Limpar filtros)

FUNIL E MÍDIA (revisão 2026-09-21 — termos que sobreviveram nos seeds)
checkout      → pagamento (etapa do funil) · finalização de compra (a ação)
landing page  → página de destino          tracking     → rastreamento
prospecting   → prospecção                 pacing       → ritmo
```

**Explorador** (não "Explorer"), **Achados** (não "Feed"), **Agentes** (não "Hub"), **prévia** (não "preview"), **No aplicativo** (não "No app"), **Exportar texto** (não ".md"). **Copiloto** (PRD v2) não é termo da interface: quem responde sem agente é o **Perguntar à IA**. Revisão 2026-09-22 (PD-028): **Cursos → Formações**, **Biblioteca → Playbooks**, **Conexões → Integrações** (item da nav); o Feed chama-se **Achados** no menu (PD-026); **Rotinas** é o nome da sub-área de prompts agendados (PD-027).
Revisão 2026-09-23 (PD-045, marca real): a marca do produto é **The Growth**, no lugar de Growth Co., na exceção abaixo e em todo texto; sem artigo na frase ("The Growth pede à Meta…").
Revisão 2026-10-28 (PD-230): a marca do produto passa a **Reven**, no feminino ("a Reven", "na Reven"); The Growth fica só para o grupo que vende os Serviços (agência e consultoria) e o time que opera.
Revisão 2026-09-23 (PD-044, menu do print): **Aprender → Formações** (item próprio), **Agentes → Marketing OS**, **Rotinas → Programação** (a área; cada item segue "rotina"), e entram **Dashboards · CRM · Processos · Ferramentas · Serviços · Administração**. **"Dashboards" e "Marketing OS" ficam em inglês por decisão do usuário** (são os nomes do print) — as únicas exceções de navegação; o resto do glossário vale.

Revisão 2026-09-23 (PD-046, limpeza de slop) — um termo por coisa, em tela e seed:
```
achado                    não "item", "insight", "item de Inteligência"; severidade info = "para saber"
Precisa de ação           não "precisa de atenção"
verificar em {data}       não "acompanhar até"
agente                    não "capacidade" (Marketing OS lista "Agentes")
resultado · execução      o que a rotina entrega · o evento (não "leitura")
Sincronizando             status; na frase "sincronizando" / "Importando o histórico de {conta}"
                          (não "primeira sincronização em andamento")
status de meta            os rótulos de `goalStatusLabel` (no alvo · no ritmo · acima do teto…), nunca "em risco"/"fora"
                          — o resumo do seletor de empresa segue "metas fora" (PD-041)
Meta Ads                  a plataforma, sempre; "a Meta" só a empresa (autorização do conectar)
taxa de conversão         não "CVR"          custo por clique   não "CPC"
indicadores               não "KPIs" no texto corrido          chamada para ação   não "CTA"
loja própria              não "D2C"          pagamento / finalização de compra   não "checkout"
sincronização             não "sync"         aumentar a verba    não "escalar"
primeira tela             não "dobra"        de desconto         não "off"
anúncio                   não "ad"           Explorador · visão  não "Explorer" · "preset"
vs anterior / Variação    não "Δ" em rótulo visível
integrações               não "conexões" no texto
sinal de menos            "−" (U+2212) nos Δ e no texto
conta                     id entre parênteses: "Norte Meta (1123)"
```
As siglas que ficam são as da exceção abaixo (ROAS · CPL · CPA · CPM · CTR · UTM · SKU).

Revisão 2026-09-23 (PD-048 · PD-053): **conversão e CPA** para quem vende (Norte), **lead e CPL** para quem capta (Clínica Aurora), pelo `activeCompany.vocab`; **CPA** entra nas siglas. Perfis de acesso: **Administrador · Membro** (saem Proprietário e Leitor). **Material** é o arquivo de uma etapa de playbook (não "playbook baixado").

Revisão 2026-09-21 (decisão do usuário): o módulo **Commerce chama-se "E-commerce"**, não "Loja".
"Loja" fica só como nome de entidade (Loja Acme · Loja Nuvemshop) e como canal ("Loja online",
ao lado de Marketplace e Social).

O glossário vale também para `src/mocks`: os seeds são a origem da maior parte da microcópia
(resumos de achado, evidência, saída de agente, respostas do Ask) e por isso contam como texto
visível. A varredura de 2026-09-21 tinha lido só o DOM inicial de cada rota e deixou passar
"budget", "Spend/dia", "Revenue · Orders · AOV", "checkout", "landing" e "Settings › Connections"
nesses arquivos.

Ficam como estão, por não serem tradução e sim nome próprio:
- marcas de terceiros: Meta Ads · Google Ads · GA4 · Shopify · Nuvemshop · WhatsApp
- a marca do produto: Reven (PD-230; antes The Growth, PD-045)
- siglas que são o nome da coisa no mercado brasileiro de mídia: ROAS · CPL · CPA · CPM · CTR · UTM · SKU (CPA desde 2026-09-23, PD-048)
- custo do resultado de quem conversa: "Custo por conversa", por extenso, sem sigla (PD-097; "CPC" já é custo por clique)

Rotas (`/performance`, `/goals`) seguem em inglês: são identificador técnico, não interface, e
trocá-las quebraria links já publicados. Reavaliar só se o usuário pedir URL em português.

Why:
Decisão explícita do usuário (2026-09-21). O produto é para o mercado brasileiro; interface
bilíngue cobra do usuário um vocabulário que não é o dele e contradiz o princípio de termos
inequívocos (PD-014).

Impacts:
CLAUDE.md (§ Comunicação) · information-architecture.md · screen-contracts.md (todos os contratos) ·
PRODUCT.md · DESIGN.md · todas as telas implementadas


> 2026-09-26 — PD-065: **GEO** entra na exceção de siglas (nome do mercado, Generative Engine Optimization), no item "Monitor de GEO". "MQL" também (PD-069): é o nome no RD Station e no HubSpot.

> 2026-09-26 — PD-065: `g p` (Programação) sai; a paleta segue o menu novo.
---

## PD-026 — Inteligência é um grupo de navegação: Achados · Metas · Relatórios · Rotinas

Status: Superseded by PD-044 (2026-09-23: o menu segue o print; Achados sai do menu e Desempenho vira um dos Dashboards)
Date: 2026-09-22

Decision:
```
Inteligência                     (rótulo de grupo na sidebar, não é destino)
├── Achados       /intelligence  Feed → Achado → Ação (PD-004 · PD-008), sem mudança de conteúdo
├── Metas         /goals
├── Relatórios    /reports
└── Rotinas       /routines      novo (PD-027)
```
Desempenho e E-commerce seguem como módulos raiz com o Explorer guiado (PD-003 · PD-013 · PD-017): o Explorer é o único "dashboard" do produto; não há builder nem "Dashboard com IA" como superfície própria. O Início continua mostrando os achados prioritários.

Why:
PRD v2 organiza "Inteligência" como o lugar de construir e analisar, separado do Início que resume. A resposta do usuário (Q19 C) mantém o Feed — a peça que diferencia o produto de um dashboard — dentro do grupo, com o nome do que ele entrega (achados), e recusa o builder. Desempenho/E-commerce ficam na raiz porque o PRD v2 mantém E-commerce na raiz e os dois Explorers compartilham a mecânica.

Impacts:
information-architecture.md (nav, agrupamentos, tabela de módulos) · screen-contracts.md (04 renomeada "Achados" no menu; 13 Rotinas) · PRODUCT.md · DESIGN.md (sidebar com grupos) · nav.ts · app-sidebar.tsx · PD-011 (Superseded: o que ela dizia sobre o Início permanece aqui)

PRD: resolve C8 e C9 (v2).

---

## PD-027 — Rotinas: prompts agendados, sub-área de Inteligência

Status: Superseded by PD-066 (2026-09-26: a rotina vira o tipo "resumo da IA" dentro de Relatórios)
Date: 2026-09-22

Decision:
Rotina = nome · instrução (prompt) · quem executa (Copiloto ou um agente) · frequência · forma de entrega (notificação no app · e-mail · resultado salvo) · destinatários. Sem checklist, sem gestão de tarefas. Tela `/routines` com lista, ativar/pausar, executar agora, histórico de execuções e criação em um passo (`?nova=1` pela paleta). Relatórios agendados continuam em Relatórios: uma rotina não substitui um relatório.

Why:
PRD v2 §2.4. É o mecanismo pelo qual a IA trabalha sem ser perguntada, sem virar automação nas plataformas (nada executa sozinho: a rotina lê e entrega, não altera campanha).

Impacts:
information-architecture.md · v1-scope.md (IN) · screen-contracts.md (SCREEN 13) · nav.ts · router.tsx · command-menu.tsx (Nova rotina) · shortcuts.ts (`g o`) · src/mocks/routines.ts · features/routines

PRD: resolve C10 (v2).

> 2026-09-23 — PD-057: cada execução de rotina gasta o custo de quem executa (Perguntar à IA 1 · agente, o do agente); "a cada hora" gasta só quando avisa. A linha mostra o custo e o diálogo, a conta do mês ("cerca de 30 no mês"); sem saldo, Executar agora não roda.

---

## PD-028 — Aprender = Formações · Playbooks; Integrações vira item primário; Serviços e CRM ficam fora da nav

Status: Superseded by PD-044 (2026-09-23: Formações é item próprio, Playbooks vai para Processos, Integrações e Configurações ficam em Administração, CRM e Serviços entram no menu como áreas em breve)
Date: 2026-09-22

Decision:
```
Aprender        /learn              abas Formações (antes Cursos) · Playbooks (antes Biblioteca)
Integrações     /integrations       item primário (antes Configurações › Conexões); filtro Mídia · E-commerce
Configurações   /settings           sem a aba Conexões; o cabeçalho liga para Integrações
fora da nav     Serviços · CRM      PD-007 mantida para Serviços; CRM segue V2 (LATER)
```
Nomes do PRD v2 para as áreas de conhecimento; "Processos" como grupo próprio não entra — Playbooks vive dentro de Aprender. Nenhuma rota muda além das duas novas.

Why:
Q22 C: adotar o vocabulário do PRD v2 onde ele só renomeia, promover Integrações porque conectar fontes é ação frequente e pré-requisito do produto (PD-019), e não abrir áreas (Serviços · CRM) sem tela ou escopo.

Impacts:
information-architecture.md · v1-scope.md · screen-contracts.md (09/10, 12, SCREEN 14) · PD-010 (Superseded) · nav.ts · learn-screen.tsx (`?aba=playbooks`) · settings-screen.tsx · features/integrations · PD-023 glossário (Formações · Playbooks · Integrações)

PRD: resolve C12 e C13 (v2).

---

## PD-029 — Início com visões predefinidas; a triagem é uma só

Status: Superseded by PD-067 (2026-09-26: a pessoa escolhe as visões; Geração de demanda é a padrão)
Date: 2026-09-22

Decision:
Seletor no cabeçalho do Início com quatro visões: **E-commerce** (padrão) · **Marketing** · **Vendas** · **Geração de demanda**. A visão troca o cartão navy (métrica principal + série acumulada + meta) e os quatro cartões de meta; "Precisa de ação", "Oportunidades" e "O que mudou" são idênticos em todas. Visão na URL (`?visao=`) e lembrada por navegador. Sem personalização de blocos nesta fase. A frase executiva é da visão (uma por visão); "sem meta definida" sempre leva a Metas com a métrica pré-selecionada quando ela existe lá.

```
E-commerce   Receita (+pedidos)          ROAS · CPL · Taxa de conversão · Investimento
Marketing    Investimento (+ROAS)        ROAS · CPL · CTR · CPM
Vendas       Pedidos (+ticket médio)     Receita · % de clientes novos · Taxa de conversão · ROAS
Demanda      Leads (+CPL)                CPL · Sessões · Taxa de conversão · Investimento
```
> 2026-09-22 — na empresa sem loja, E-commerce e Vendas somem, Marketing troca o ROAS por leads e a visão padrão é a da empresa (Geração de demanda na Clínica Aurora · PD-040). A visão lembrada segue sendo da pessoa (PD-042).

Why:
PRD v2 §1 (Início com visões Marketing · Vendas · Geração de demanda · E-commerce). Q23 B: visões sim, personalização não — a Home continua sendo o Command Center (PD-001), não um canvas. Os KPIs por visão saem dos mesmos agregados que Desempenho e E-commerce.

Impacts:
screen-contracts.md (01 Decision log) · PRODUCT.md · DESIGN.md (Hero Card) · home-data.ts (`HOME_VIEWS`) · home-screen.tsx · home-dashboard.tsx · seed.ts (KPIs ticket · sessões · novos clientes · leads · CTR · CPM; série de leads) · PD-014 (Superseded: "termos inequívocos" e "Precisa de ação em destaque" permanecem)

PRD: resolve C14 (v2).

> 2026-09-23 — PD-048: a Norte fala conversões e CPA. Geração de demanda na Norte = Conversões (+CPA) · CPA · Sessões · Taxa de conversão · Investimento; o CPA toma o lugar do CPL nos cartões das outras visões. PD-049: CTR e CPM abrem Desempenho › Mídia. PD-047: anel e linha do cartão leem valor ÷ alvo (cumulativas pela projeção).

---

## PD-030 — Estado "sem conexão": o que depende de uma fonte fora do ar vira chamada para conectar

Status: Accepted
Date: 2026-09-22

Decision:
Fonte "Desconectada" · "Erro" · "Autorização expirada" → o que depende dela deixa de se apresentar como dado de hoje:

```
Início        cartão de meta e hero da visão → cartão tracejado "Shopify desconectada · sem dado novo desde 19 Set · Conectar"
Explorers     faixa tracejada sob o cabeçalho (Desempenho: Meta · Google; E-commerce: Shopify · GA4) → "Os dados abaixo param em 19 Set" + Conectar
Metas         coluna Fonte: "Shopify · desconectada desde 19 Set · conectar"; o atual permanece (é o último recebido)
```
Mapa KPI → fontes em `src/lib/sources.ts`; componente `SourceGap`; nada renderiza com as fontes ativas.

Ampliação 2026-09-22 (critique 2ª rodada): a **frase executiva** do Início e o bloco **"O que mudou"** também obedecem — com uma fonte fora do ar, a frase deixa de afirmar o que não mede ("Shopify desconectada: parte desta visão está sem dado novo desde 19 Set") e a leitura da IA leva a data do último dado. A linha mais visível da tela era a que menos obedecia.

Ampliação 2026-09-22 (critique geral): vale também para **achados**, não só para KPIs. Item cuja fonte caiu ganha "fonte desconectada, sem dado novo desde 19 Set" na linha do Feed e na Home, e o detalhe do achado abre com a faixa do `SourceGap` — antes o achado seguia sendo lido como de hoje. Integrações é o único lugar que conecta.

Why:
Q24: Integrações desconectava Shopify e o Início não mudava uma letra — a promessa "as telas apontam a lacuna" (contrato 01 · PD-019) não existia. Opção A escolhida (2026-09-22): o cartão que dependia da fonte é o lugar onde a lacuna precisa aparecer; uma faixa só no topo deixaria o número velho lendo como atual.

Impacts:
screen-contracts.md (01 · 02 · 03 · 07 Decision logs) · DESIGN.md (Source Gap) · open-questions.md (Q24 fechada) · home-dashboard.tsx · performance-screen.tsx · commerce-screen.tsx · goals-screen.tsx · src/lib/sources.ts · source-gap.tsx

> 2026-09-23 — PD-055: "Erro" e "Autorização expirada" passam a acontecer (Configurações › Dados de exemplo › Simular falha) e Integrações explica cada uma com a ação que resolve.

---

## PD-031 — Decisão registrada tem estado próprio e acompanhamento

Status: Accepted
Date: 2026-09-22

Decision:
Registrar uma decisão (Action Preview → confirmar) deixa de mandar o achado para `seen` — o mesmo estado de "Ignorar" — e passa a um estado próprio:

```
open       Precisa de ação
decided    Decidido · acompanhar até <data>   (7 dias após o último dia de dado)
snoozed    Adiado 7 dias
seen       Ignorado
resolved   Resolvido
```
O achado decidido sai da contagem de "Precisa de ação" e do grupo de ação, mas continua na fila: grupo **Em acompanhamento** no fim do Feed (dentro do filtro padrão "Abertos"), bloco **Em acompanhamento** na Home com "verificar em <data>", e a linha do Feed mostra "decidido · acompanhar até 26 Set" em cobalto. Resolver segue disponível; "Ignorar" passa a se chamar "Ignorado" no rótulo de status.

Ampliação 2026-09-22 (análise de usabilidade · `usability-review.md` U4 · U5): **qualquer achado com recomendação** pode ser decidido — Status ▾ › "Registrar decisão…" (texto pré-preenchido com a recomendação), não só os que têm ajuste de orçamento ou pausa. Toda decisão guarda **texto · critério · data**; o critério sai da regra que abriu o achado (`src/lib/verification.ts`: "CPL de 7 dias ≤ R$ 52 (limite da regra) · hoje R$ 58") e aparece no painel **Acompanhamento** do achado (com Resolver agora · Reabrir), no Início e nas Próximas ações do relatório. Na data, a regra relê a janela: dentro do limite o achado se resolve, fora volta para Precisa de ação (Ciclo das regras de detecção, sem mudança). O estado `decided` e as datas não mudam.

Why:
Critique geral 2026-09-22: a jornada terminava em alívio falso — o usuário registrava a decisão, o alerta sumia do Início e do Feed e nada no mundo tinha mudado. O produto promete "decisão tomada com evidência, com ação registrada"; esconder a decisão registrada é o oposto disso. Cinco rótulos para quatro estados também confundiam ("Visto" para duas coisas diferentes).

Impacts:
(ampliação) lib/verification.ts · triage `decide`/`decisionOf` · decision-dialog.tsx · insight-detail-screen.tsx · home · report-body.ts · screen-contracts.md (01 · 04.1 · 08) · journeys.md (J2)
mocks/intelligence.ts (`ItemStatus`) · app/triage.tsx e triage-context.ts (`decidedItems`, `followUpOf`) · intelligence-screen.tsx (grupo, filtro, linha) · insight-detail-screen.tsx (rótulos, ActionPreview) · home-data.ts · home-screen.tsx · home-dashboard.tsx · screen-contracts.md (01 · 04 · 04.1)

> 2026-09-26 — PD-062: a decisão que não mexe no número da regra (mover verba entre plataformas não muda o total do mês) entra no histórico sem passar o achado a `decided`; o achado segue aberto.

---

## PD-032 — Tema claro é o único tema; o atalho de tema do template sai

Status: Accepted
Date: 2026-09-22

Decision:
`ThemeProvider` fica com `defaultTheme="light"` e **sem atalho de teclado**. Um `theme` gravado no navegador por uma versão anterior é descartado na carga. Dark mode segue **não decidido** (CLAUDE.md): quando for decidido, ganha tokens próprios da marca, contraste auditado e controle visível em Configurações — não uma tecla.

Why:
O arquivo do template do Rhea trazia um `keydown` global que trocava o tema na tecla "d" solta: colidia com o acorde `g d` da PD-025 (navegar para Desempenho **e** virar o tema), persistia no `localStorage` e não tinha volta pela interface, deixando o produto no escuro cru do template — sidebar sem navy, série do gráfico quase invisível. Era o único "segundo acento" visual do produto, e acidental (critique geral 2026-09-22, P0).

Impacts:
components/theme-provider.tsx · PD-025 (o acorde `g d` volta a funcionar) · DESIGN.md (Navigation · Teclado)

---

## PD-033 — Controle do header ou faz efeito, ou diz por que não

Status: Accepted
Date: 2026-09-22

Decision:
```
Comparação   vale de verdade: "sem comparação" esconde todo Δ; a escolha vira o rótulo ao lado do número
Período      fora de Set 01–30 → faixa "Sem dado para <período>. Os números abaixo são de Set 01–30" + voltar
Empresa      uma empresa no protótipo; o seletor permanece porque a plataforma é multiempresa
```
> 2026-09-22 — Empresa passa a trocar de verdade: duas empresas no protótipo e seletor com resumo (PD-040 · PD-041).
Componente `PeriodGap`, irmão do `SourceGap` (PD-030): tracejado, `role="status"`, com o caminho de volta. Nada renderiza no período do seed.

Alcance completo 2026-09-22 (critique 2ª rodada): a primeira versão só chegou ao Início, e as duas telas que de fato comparam seguiam comparando. Agora a comparação passa por `useComparison()` e vale na faixa de KPIs, na série anterior e legenda dos dois gráficos, na linha do tooltip, na coluna Δ do E-commerce, no rodapé de fonte e na descrição acessível do gráfico. O `PeriodGap` monta também em Metas, Relatórios, Rotinas e Achados.

> 2026-09-23 (cruzamento com o PRD) — **"vs mesmo período do ano anterior" não tem dado**: trocava só o rótulo e mantinha o Δ do período anterior, um número que não existe. Agora esconde o Δ e a série anterior como "sem comparação" (`useComparison().semDado`), e a `PeriodGap comparison` diz "Sem dado do mesmo período de 2025. Os números abaixo aparecem sem variação." com "Comparar com o período anterior". Monta onde há variação: Início, Desempenho, E-commerce, detalhe da campanha e do produto. A faixa de período perde o "neste protótipo" (PD-046).

Why:
Critique geral 2026-09-22: Período e Comparação não mudavam número nenhum — um controle falso mente mais do que um controle ausente. O seed responde por um período só; dizer isso é honesto e mantém visível a mecânica que a plataforma terá.

Impacts:
components/domain/period-gap.tsx · shell/ask-context.tsx (`PERIODS_WITH_DATA`) · home-dashboard.tsx (Δ e rótulo por comparação) · performance-screen.tsx · commerce-screen.tsx · screen-contracts.md (01 · 02 · 03) · DESIGN.md

---

## PD-034 — Impacto da prévia é calculado a partir do que a pessoa propõe

Status: Accepted
Date: 2026-09-22

Decision:
O Action Preview deixa de exibir uma string fixa do seed e passa a derivar o impacto do valor digitado, em duas linhas de naturezas diferentes:

```
Investimento      (proposto − atual) × 7 · aritmética exata · "−R$ 1.050 por semana"
Efeito estimado   projeção com faixa   · "CPL estimado R$ 47–51" · "+R$ 7.000 de receita por semana"
```
Modelo de cálculo em `src/lib/adjust-impact.ts`, alimentado por `actions.adjust.model` no seed (investimento diário atual, CPL, ROAS marginal, conversões por semana). Custo: a variação do CPL é metade da variação do orçamento, no mesmo sentido (mais verba pressiona o mesmo público e encarece o lead), com faixa de ±4% para não fingir precisão. Receita: variação de investimento × ROAS marginal. Entrada inválida mostra "—" em vez de projetar; o botão "Registrar decisão" fica sempre habilitado e valida no clique, com foco no campo.

Why:
Critique geral 2ª rodada: digitar R$ 50/dia onde a sugestão era R$ 400/dia mantinha "−R$ 700/semana · CPL estimado R$ 52–56", o número da sugestão. É o único momento do produto em que alguém decide, e o número que justifica a decisão estava errado para qualquer valor fora do sugerido — um campo livre promete cálculo. Separar investimento (conta) de efeito (projeção) mantém a regra de evidência do PD-016: o que é medido e o que é estimado não se misturam na mesma linha.

Impacts:
src/lib/adjust-impact.ts (novo) · mocks/intelligence.ts (`adjust.model` substitui `adjust.impact`) · components/action-preview.tsx · screen-contracts.md (04.1) · DESIGN.md

---

## PD-035 — Formações navegáveis: catálogo em cards → formação → aula (player)

Status: Accepted
Date: 2026-09-22

Decision:
```
/learn                          Formações = catálogo em cards (PRD v2 § 4): busca · categoria · continuar ·
                                destaque · explorar · concluídas e certificados · progresso por categoria
/learn/:courseId                09.1 Formação: módulos e aulas · progresso · próxima aula · certificado · playbooks
/learn/:courseId/:lessonId      09.2 Aula: player (mock) · conteúdo da formação ao lado · sobre · materiais · anotações
```
Categorias do PRD v2 (Tráfego Pago · Tráfego Orgânico · Growth · E-commerce · Gestão de CRM) substituem as "trilhas" como agrupamento. Progresso é por aula; a aula conclui ao chegar no fim do vídeo ou por "Marcar como concluída". Certificado libera com todas as aulas: visualizar · baixar · copiar link de validação. Tudo mockado: vídeo simulado por relógio, arquivos como texto, estado em memória da sessão (`LearnProvider`). Recomendação personalizada segue V2.
> 2026-09-22 — o estado das formações (aulas concluídas · posição no vídeo · anotações · playbooks baixados) passa a ficar guardado no navegador pela PD-036. O resto segue.

Why:
Decisão do usuário (2026-09-22): "Aprender era pra ser de cursos — cadê os cards, o detalhe do curso, o player". Course e Lesson estavam "fora desta fase" (contrato 09/10) e a aba era uma lista com um botão que só incrementava contador.

Impacts:
screen-contracts.md (09/10, 09.1, 09.2, inventário) · information-architecture.md (árvore, rotas) · journeys.md (J6) · v1-scope.md (Learn › Formações) · router.tsx · features/learn/* · mocks/learn.ts · app/learn.tsx · DESIGN.md (Course Card · Lesson Player) · PRODUCT.md (no change)

Revisão 2026-09-22 (decisão do usuário, A · B): **trilhas não voltam** — o agrupamento é só por categoria (A). **O player toca um vídeo de verdade** (B) no lugar do relógio simulado: um vídeo de exemplo da marca (18 min, slides, sem áudio, `public/media/aula-exemplo.webm|mp4`, ~0,7–0,9 MB) serve a todas as aulas do mock e cada aula termina na própria duração, para o relógio bater com a lista. Vídeo por aula entra com o conteúdo real. Impacto: screen-contracts.md (09.2) · DESIGN.md (Lesson Player) · lesson-player.tsx · mocks/learn.ts (`SAMPLE_VIDEO`).

> 2026-09-23 (PD-046 · PRD) — cartão sem capa falsa (o bloco Cloud com rótulo e ícone saía em 11 cartões) e barra de progresso só em formação começada; o "progresso por categoria" passa para as abas de categoria em vez de um cartão que repetia abas e subtítulo; sem rótulo em caixa alta acima de título (destaque, formação, player, certificado). **Professor único: William Brito** (PRD vigente § 5.2 · § 12 — "as capacitações serão conduzidas exclusivamente por William Brito"): o seed tinha cinco instrutores, um deles homônimo da dona da Clínica Aurora. O certificado sai no nome da pessoa logada (Aprender é da pessoa, PD-042), não do primeiro usuário da empresa ativa.
> 2026-09-23 (PD-045 · PD-046) — o vídeo de exemplo é refeito com a marca The Growth: o antigo mostrava o logotipo Growth Co., o navy antigo, rótulos em caixa alta acima dos títulos e a linha "vídeo de demonstração do protótipo". Mesmos oito slides e tempos (18 min, sem áudio), webm 0,6 MB · mp4 1,1 MB.


> 2026-09-26 — PD-072: os materiais das formações são os arquivos da galeria de Processos (DOCX · XLSX · PDF), não mais um `.md` gerado na hora.

> 2026-10-16 — PD-094: as Formações vêm do banco e o catálogo começa vazio; a equipe da The Growth publica em Formações › Editar catálogo; o vídeo é por URL (YouTube, Vimeo, Panda Video ou arquivo .mp4/.webm) e o vídeo de exemplo sai; aulas concluídas, posição no vídeo, anotações e certificado são da pessoa, no banco; o certificado sai com o nome do perfil e é validado em `/certificados/:codigo`, sem login.
---

## PD-036 — O protótipo guarda a sessão no navegador; "Restaurar dados de exemplo" volta ao seed

Status: Superseded by PD-087 (o navegador guarda só preferência de interface)
Date: 2026-09-22

Decision:
```
guarda     triagem (status · registros · acompanhamento · decisões) · metas e regras · relatórios, execuções e agendas
           rotinas e execuções · execuções de agentes · integrações · preferências de notificação · notificações lidas
           conversas do Perguntar à IA · Aprender (aulas concluídas · posição no vídeo · anotações · playbooks baixados)
não guarda notas de confirmação ("Desfazer"), seleção do header (Período · Comparação), painel aberto
onde      localStorage deste navegador, prefixo `growthco:v1:` (`src/lib/persist.ts`); sem backend, sem compartilhar
restaurar Configurações › Espaço de trabalho › "Restaurar dados de exemplo" (confirmação, sem desfazer) → Início com o seed
```
A versão do prefixo muda quando o formato do seed mudar, para um estado antigo não ler um seed novo pela metade. Preferência de interface que já era guardada (visão do Início) fica fora do restaurar.
> 2026-09-22 — o estado passa a ser guardado por empresa (`growthco:v1:<empresa>:…`); Aprender e preferências de notificação são da pessoa. Restaurar apaga as duas empresas e volta à Norte (PD-042).
> 2026-09-23 (PD-046) — o prefixo passa a `growthco:v2:`: os textos do seed mudaram por inteiro e as datas viraram "19 set"; o estado v1 misturaria rótulos antigos ("PDF · e-mail", "Norte Meta · 1123", "Set 01–30") com os novos e é apagado na carga. Quem testava volta ao exemplo.

Why:
Q25 A (decisão do usuário, 2026-09-22). Recarregar a página apagava decisões, metas, relatórios, rotinas e conversas sem aviso: numa sessão de validação, um F5 desfazia o teste (usability-review U15). O restaurar existe para a próxima pessoa começar do exemplo limpo.

Impacts:
`src/lib/persist.ts` (novo) · todos os providers de `src/app` (inclui app/learn.tsx da PD-035) · ask-panel.tsx (conversas) · settings-screen.tsx · open-questions.md (Q25 fechada) · usability-review.md (U15) · screen-contracts.md (05 · 12) · PRODUCT.md · CLAUDE.md · PD-021 (a persistência do protótipo sai de "não decidido"; backend e state global seguem abertos)

> 2026-09-23 — prefixo `growthco:v3:` (PD-048 · PD-050 · PD-053): metas "CPL" da Norte, perfis "Proprietário" e o progresso de playbook que não existia misturariam os dois formatos; o estado v2 é apagado na carga. "Simular falha" (PD-055) mora no mesmo cartão de Dados de exemplo.

> 2026-09-23 — PD-057: toda chave de escopo "pessoa" precisa estar em `PERSON_KEYS` (`lib/persist.ts`), senão a migração a move para a Norte a cada carga. Entraram `plano:` (os pedidos de adicional se perdiam) e `creditos:` (o histórico de créditos, que é da conta).


> 2026-09-29 — PD-080: com login, o que é de uma empresa real fica guardado numa chave própria dela, separada dos exemplos; as empresas de exemplo seguem como hoje.

> 2026-10-16 — PD-087: o estado de negócio passa ao banco; o navegador guarda só preferência de interface (submenu fechado, visão escolhida, favoritos, rascunho), no prefixo `growthco:v4:`, por empresa ou da pessoa; as chaves v1 a v3 e as das empresas de exemplo são apagadas na carga; "Restaurar dados de exemplo" sai.
---

## PD-037 — Notificações no aplicativo: sino no header

Status: Accepted
Date: 2026-09-22

Decision:
```
Header de toda tela   [Empresa ▾] [Período ▾] [Comparação ▾] … [🔔 N] [Perguntar à IA]      o sino nunca sai, como o Ask
Chega ao sino         achado (Alertas de alta severidade · Achados e oportunidades — preferências "no aplicativo")
                      leitura de rotina com entrega "Notificação no aplicativo"
                      relatório pronto com formato "No aplicativo" (preferência Relatórios prontos)
                      integração com erro ou autorização expirada (preferência Erro de sincronização)
Leva a                achado → detalhe · leitura → /routines?leitura= · relatório → /reports?execucao= · integração → Integrações
Lida                  ao abrir o item ou "Marcar todas como lidas"; guardado no navegador (PD-036)
```
Não é um estado novo do produto: é uma leitura do que já existe. Executar uma rotina de entrega no aplicativo ou gerar um relatório no aplicativo acende o sino na hora. E-mail segue com o backend.

Why:
Q26 A (decisão do usuário, 2026-09-22). Rotinas entregavam "Notificação no aplicativo", Configurações ligava e desligava "no aplicativo" e o v1-scope tem alertas in-app — e não havia lugar que recebesse (usability-review U11). Com o sino, as preferências de Configurações passam a ter efeito observável.

Impacts:
`app/notifications.tsx` · `notifications-context.ts` · `use-notifications.ts` · `shell/notifications-menu.tsx` · app-header.tsx · routines-screen.tsx (`?leitura=`) · reports-screen.tsx (`?execucao=`) · settings-screen.tsx · information-architecture.md (contexto global · header) · screen-contracts.md (convenção do header · SCREEN 15 · 12 · 13 · 08) · DESIGN.md (Header) · v1-scope.md (alertas in-app) · open-questions.md (Q26 fechada) · usability-review.md (U11)

> 2026-09-23 — PD-055: fonte com erro de sincronização ou autorização expirada vira aviso no sino (preferência "Erro de sincronização ou conexão").

> 2026-09-23 — PD-057: saldo baixo e créditos esgotados chegam ao sino (preferência "Saldo baixo ou créditos esgotados", nova em Configurações › Notificações). O saldo é da conta, então o aviso aparece nas duas empresas; fica no topo enquanto durar e leva a Configurações › Créditos de IA.


> 2026-09-26 — PD-066: o resultado de um resumo da IA abre em Relatórios (`/reports?resumo=`).

> 2026-10-16 — PD-093: as notificações passam a ser geradas no banco, por pessoa, e a leitura também fica lá; as preferências são por pessoa e tipo, no banco, com o e-mail "Em breve".

> 2026-10-16 (PD-093): o sino lê `public.notificacoes`; relatório e resumo abrem `/reports?execucao=<id>`, não mais `?resumo=`.
---

## PD-038 — Orçamento do seed: o estouro da conta é a história

Status: Accepted
Date: 2026-09-22

Decision:
```
Plano do mês (Metas)   Empresa R$ 45.000 · Meta Ads R$ 9.000 · Google Ads R$ 36.000     metas novas por plataforma
Gasto até 19 Set       R$ 42.000 · Meta Ads R$ 24.000 (267% do previsto) · Google Ads R$ 18.000
B1 (novo, alta)        "Investimento projetado 47% acima do orçamento" · projeção R$ 66.300 · restam R$ 3.000 para 11 dias
B2 (recalibrado)       Google Ads em 79% do ritmo previsto (R$ 18.000 de R$ 22.800 até 19 Set) · ROAS 5,1x → oportunidade
                       recomendação: mover verba da Meta para a Busca, não aumentar o total
Rotina "Alerta de orçamento"  avisou em 12 Set (Meta passou de 90% do previsto) e foi pausada depois
```
A prévia do ajuste de ritmo mostra o **fechamento do mês** no valor digitado (aritmética: gasto até hoje + proposta × dias restantes), além de investimento e efeito (PD-034). A frase executiva do Início cita o item mais grave da fila, e a fila passa a seguir severidade × recência (Convenções das regras de detecção, já escritas assim), o que põe o B1 no topo.

Why:
Q27 A (decisão do usuário, 2026-09-22). O Início mostrava "Investimento acima do ritmo" sem achado nenhum, e a oportunidade B2 ("62% do orçamento" no dia 19 de 30) não passava na própria regra — um gestor de mídia percebe (usability-review U14).

Impacts:
mocks/intelligence.ts (B1 · B2 · `byPriority`) · mocks/misc.ts (g9 · g10) · mocks/seed.ts (O que mudou · frase executiva) · mocks/routines.ts (Alerta de orçamento) · lib/adjust-impact.ts (fechamento do mês) · action-preview.tsx · triage.tsx (ordem) · detection-block.tsx · screen-contracts.md (01 · 04 · 04.1 · 07) · journeys.md (J1 · J2) · usability-review.md (U14) · open-questions.md (Q27 fechada) · detection-rules.md (no change)

> 2026-09-23 — PD-054: a projeção do investimento (R$ 66.300 para R$ 45.000) sai de `lib/projection.ts`, a mesma conta de Metas e dos cartões do Início.

> 2026-10-16 — PD-087: o seed sai, e com ele esta história; a ordem da fila por severidade e recência segue nos achados reais.

---

## PD-039 — Taxonomia inicial dos agentes: cinco capacidades, escolhidas pelo problema

Status: Superseded by PD-058 (as cinco seguem no catálogo, com os mesmos ids e chamadas contextuais)
Date: 2026-09-22
Complementa PD-005 (experiência-base comum) e PD-018 (invocação contextual).

Decision:
```
id          nome na interface               resolve                                            chamada contextual
creative    Análise de criativo             criativo saturado ou caro                          campanha · achado
landing     Análise de página de destino    página que recebe tráfego e não converte           campanha · produto · achado
media-plan  Plano de mídia                  orçamento mal distribuído entre plataformas        Desempenho · Metas · achado de ritmo (B1)
content     Texto e comunicação             falta de texto para anúncio, e-mail ou WhatsApp    produto · Playbooks
tracking    Rastreamento e UTM              campanha sem UTM; relação mídia × venda indisponível   campanha · produto · Integrações
```
É **ponto de partida**, não taxonomia final (PD-005): renomear, juntar ou trocar uma capacidade não muda a experiência-base nem as rotas (`/agents/:id`). O Hub mostra cada uma pelo problema que resolve ("Resolve: …"), não pelo nome.
> 2026-09-22 — na empresa sem loja, Página de destino e Texto partem da campanha (a página e a oferta dela), e o Plano de mídia lê CPL em vez de ROAS (PD-040). As cinco capacidades são as mesmas.

Versão registrada = a que o protótipo assumiu como A desde 2026-09-19 (contrato 06). A proposta escrita da Q5 ("Copy & Communication · Creative & Landing Analysis · Campaign & Media Planning · Content & Editorial · Tracking & UTM") diferia em dois pontos: juntava criativo e página de destino numa capacidade — que a PD-018 já chama separadas (Campanha → Criativo · Página de destino; Produto → Página de destino · Texto) — e tinha "Conteúdo e editorial" à parte, que aqui fica dentro de Texto e comunicação. Um agente editorial próprio entra como sexta capacidade se a pauta orgânica virar job.

Why:
Q5 A (decisão do usuário, 2026-09-22): aceitar a proposta como ponto de partida. Era a última pergunta aberta; o protótipo já operava com ela havia três dias.

Impacts:
open-questions.md (Q5 fechada) · information-architecture.md (Agentes) · screen-contracts.md (06 Decision log) · v1-scope.md (sai de UNCERTAIN) · PRODUCT.md (não decidido) · mocks/agents.ts (textos em pt-BR, Plano de mídia aparece em achados) · agents-screen.tsx · journeys.md (no change)

> 2026-09-23 (PD-046) — no Marketing OS, o problema que cada agente resolve aparece sob o nome, sem o molde "Resolve:"; a lista se chama "Agentes" (não "Capacidades"), sem o ícone repetido em cobalto.
---

## PD-040 — Segunda empresa no protótipo: a Clínica Aurora vive de lead e não tem loja

Status: Superseded by PD-087 (as empresas de exemplo saem)
Date: 2026-09-22

Decision:
```
Norte            Vestuário · loja própria    Meta · Google · GA4 · Shopify    receita · ROAS · pedidos · leads
Clínica Aurora   Odontologia · 3 unidades    Meta · Google · GA4, sem loja    leads · CPL · taxa de conversão do site
```
Sem loja, a empresa não tem receita — e o que não existe sai da tela em vez de aparecer como zero:
```
Início            visões Geração de demanda (padrão) · Marketing (ROAS → leads); E-commerce e Vendas somem
Desempenho        sem ROAS (métricas, tabela, gráfico, visão Eficiência = CPL); conversão = lead
Detalhe campanha  "Página de destino (GA4)" no lugar de Produtos relacionados: sessão → formulário → lead
E-commerce        "Nenhuma loja conectada" → Ver Desempenho · Conectar loja (conectar = primeira sincronização)
Metas             sem receita, ROAS, pedido ou ticket; taxa de conversão e sessões são do site (GA4)
Agentes           Página de destino e Texto partem da campanha; Plano de mídia por CPL
IA · Relatórios   leem lead e CPL; pergunta de ROAS diz que não há receita e responde pelo CPL
```
Seed da clínica (Set 01–19): 465 leads por R$ 18.600 (CPL R$ 40, +14%), no ritmo da meta de 720; duas altas com o mesmo sintoma e causas opostas — Alinhadores (CTR −28%: antes do clique, criativo) e Implante (envio do formulário −27%: depois do clique, página) —; a Pesquisa do Google como o lead mais barato; o WhatsApp sem evento no GA4 (Q3). Sem ROAS, B2 e as regras de e-commerce não abrem item: a clínica não tem oportunidade aberta. A PMax nova fica abaixo do volume mínimo das regras.

> 2026-09-23 (PD-046) — o que não existe na clínica sai também onde ainda aparecia: "Oportunidades · 0" com parágrafo explicando as regras (Início), as regras de e-commerce ligadas (Metas), Shopify e Nuvemshop como duas fontes "Desconectada" na contagem (Integrações: uma linha "Loja: nenhuma conectada" com "Conectar loja") e o cartão do dashboard E-commerce (vai para a linha "Também"). O Perguntar à IA não recomenda "reconectar" uma loja que a clínica nunca teve. As sugestões de anúncio dos agentes para a clínica deixam de anunciar serviço gratuito, preço, parcelamento e "antes e depois" (restritos pelo Código de Ética Odontológica).

Why:
Q28 A (decisão do usuário, 2026-09-22). Com uma empresa só, o job da agência (T12) não era demonstrável (usability-review U17). Uma clínica sem loja prova que a troca muda até o que existe na tela, não só os números.

Impacts:
mocks/* (seed por empresa: performance · commerce · intelligence · misc · seed · routines · agents · ask) · home-data.ts (`VIEWS`) · Desempenho (`METRICS`, levels-table, landing-panel.tsx novo, campaign-detail, campaign-actions, explorer-state) · commerce-screen.tsx · goals-screen.tsx · report-body.ts · onboarding-screen.tsx · detection-block.tsx · lib/sources.ts · screen-contracts.md (01 · 02 · 02.3 · 03 · 04.1 · 05 · 06.1 · 07 · 08 · 11) · detection-rules.md (Q3: caminho de contato sem evento) · journeys.md (J9) · jobs-to-be-done.md (T12) · usability-review.md (U17) · v1-scope.md · PRODUCT.md · DESIGN.md · open-questions.md (Q28 fechada) · PD-029 · PD-039 (notas)

> 2026-09-23 — PD-048: a clínica fala leads e CPL; a Norte, conversões e CPA. O vocabulário vem de `activeCompany.vocab`.


> 2026-09-26 — PD-067: sem loja, a visão E-commerce fica fora por padrão e aparece em Personalizar como "precisa de loja (adicional)"; Vendas passa a existir na clínica, com o CRM de exemplo (PD-069).

> 2026-10-16 — PD-087: Norte e Clínica Aurora saem. A regra que nasceu aqui fica para toda empresa real: o que não existe sai da tela em vez de aparecer como zero (PD-095), e o resultado segue o vocabulário da empresa (PD-048).
---

## PD-041 — Seletor de empresa com resumo; sem tela de carteira

Status: Accepted · o resumo na linha da empresa Superseded by PD-087
Date: 2026-09-22

Decision:
```
[Clínica Aurora ▾]
┌ Empresas do espaço de trabalho ──────────┐
│ ○ Norte            Vestuário · loja       │
│   4 precisam de ação · 4 metas fora       │
│ ● Clínica Aurora   Odontologia            │
│   2 precisam de ação · 2 metas fora       │
├───────────────────────────────────────────┤
│ Gerenciar empresas → Configurações        │
└───────────────────────────────────────────┘
```
"Precisa de ação" e "metas fora" são a mesma conta do Início e de Metas (`lib/company-summary.ts`): a empresa ativa lê a fila viva; a outra, o seed dela mais o que ficou guardado para ela neste navegador. Configurações › Espaço de trabalho lista as empresas com o papel da pessoa em cada uma (Proprietário na Norte, Administrador na clínica) e também troca. Adicionar empresa entra com o backend (plano: até 3 empresas).

Why:
Q29 B (decisão do usuário, 2026-09-22). A agência precisa saber por onde começar sem abrir uma empresa por vez; uma tela de carteira (Q29 C) pediria contrato novo antes.

Impacts:
shell/company-menu.tsx (novo) · app-header.tsx · app-sidebar.tsx (papel por empresa) · lib/company-summary.ts (novo) · app/goals.tsx (regra ativa numa função só) · settings-screen.tsx · information-architecture.md (contexto global) · screen-contracts.md (convenção do header · 12) · DESIGN.md (Header) · open-questions.md (Q29 fechada) · PD-033 (nota)

> 2026-09-23 — PD-053: os perfis passam a ser os do PRD, Administrador e Membro (o seletor e a barra lateral mostram "Administrador · Norte").


> 2026-09-29 — PD-080: com login, o seletor lista as empresas da pessoa (do banco) e, embaixo, os exemplos Norte e Clínica Aurora, com "Exemplo" na linha.

> 2026-10-16 — PD-087: o seletor lista só as empresas da pessoa, do banco, por espaço de trabalho, com segmento e perfil em cada linha; os exemplos saem e o resumo (precisa de ação, metas fora), que lia o seed, sai até haver leitura no servidor; "Gerenciar empresas" e sem tela de carteira seguem.
---

## PD-042 — O que acompanha a troca de empresa

Status: Accepted · linha "guardado" Superseded by PD-087
Date: 2026-09-22

Decision:
```
da empresa   dados · metas e regras · achados, decisões e acompanhamento · relatórios · rotinas · execuções de
             agentes · conversas do Perguntar à IA · integrações · notificações do sino
da pessoa    progresso em Aprender · preferências de notificação · visão lembrada do Início
na troca     mesmo módulo; detalhe (campanha · produto · achado) e item aberto pela URL voltam à lista;
             Aprender e Configurações ficam onde estavam; a página recarrega
guardado     growthco:v1:<empresa>:<chave> (empresa) · growthco:v1:<chave> (pessoa); o que já estava
             guardado sem empresa migra para a Norte na primeira carga
```
A troca recarrega porque cada seed é lido uma vez, na carga: nenhuma tela mistura números de duas empresas. "Restaurar dados de exemplo" apaga as duas e volta à Norte.

Why:
Q30 A (decisão do usuário, 2026-09-22). A pergunta costuma ser a mesma nas duas empresas ("como está o Desempenho?"), então a troca fica no módulo; o detalhe de uma não existe na outra, então volta à lista. Aprender é da pessoa: trocar de cliente não zera a formação.

Impacts:
mocks/companies.ts (novo · `pathForSwitch`) · lib/persist.ts (escopo empresa × pessoa, migração) · app/learn.tsx · app/connections.tsx · app/notifications.tsx · information-architecture.md (hierarquia de entidades) · journeys.md (regras transversais) · screen-contracts.md (12) · CLAUDE.md · open-questions.md (Q30 fechada) · PD-036 (nota)

> 2026-10-16 — PD-087: as empresas de exemplo saem e a regra da troca vale para as empresas reais da pessoa (mesmo módulo, detalhe volta à lista, a página recarrega; `switchCompany` e `pathForSwitch` em `lib/conta/empresa-aberta.ts`). O que é da empresa e da pessoa fica no banco; o navegador guarda só preferência de interface (`growthco:v4:`). "Restaurar dados de exemplo" sai.

---

## PD-043 — Conectar fonte: autorizar · escolher conta · sincronizar; uma conta por fonte

Status: Accepted
Date: 2026-09-23

Decision:
```
[Conectar X]   Integrações · configuração inicial · "Conectar X" das telas (/integrations?conectar=<fonte>)
   ↓
① Autorizar        o que a Growth Co. lê, só leitura · "Continuar com a Meta"           (simulado no protótipo)
② Escolher conta   contas que o login enxerga · uma por fonte na empresa
                   conta de outra empresa aparece e não se escolhe · conta de administrador (Google) não se escolhe
③ Sincronizar      conta com histórico → Ativa, o dado volta
                   conta nova → Sincronizando: primeira sincronização em andamento
```
- Uma conta por fonte em cada empresa (Q32 A). Numa fonte Ativa ou em primeira sincronização, **Trocar conta** abre o mesmo diálogo no passo ②; Desconectar segue com confirmação.
- Primeira sincronização (Q33 A): a fonte conta como conectada, mas o que depende dela diz "primeira sincronização em andamento" em vez de número novo — cartão e hero do Início, faixa das telas (o número abaixo é da conta anterior), Metas (a meta segue sem dado), E-commerce sem loja, Dashboards, Perguntar à IA. No protótipo ela não termina: nunca finge que o histórico chegou. Voltar à conta do seed traz o dado.
- Chamada "Conectar X" de uma lacuna (PD-030) abre o conectar daquela fonte (`?conectar=`); "Conectar loja" abre Integrações em E-commerce (`?categoria=ecommerce`); a notificação de erro de integração abre o reconectar da fonte. Várias fontes fora do ar levam à lista.
> 2026-09-23 (PD-046) — o diálogo perde as duas notas "No protótipo…" (autorização simulada, conta sem histórico) e fica com uma garantia só; "primeira sincronização em andamento" vira **"sincronizando"** / "Importando o histórico de {conta}" em todas as telas; o rótulo da conta leva o id entre parênteses ("Norte Meta (1123)"). O comportamento não muda.

Why:
U18 (usability-review): "Conectar" só trocava o status, sem autorização nem escolha de conta, e uma loja nova aparecia pronta — o protótipo fingia dado. Respostas do usuário em 2026-09-23: Q31 A · Q32 A · Q33 A.

Impacts:
screen-contracts.md (14 · 11 · 01 · 02 · 03 · 07 · Decision logs) · information-architecture.md (Integrações · hierarquia) · v1-scope.md (Connections) · usability-review.md (U18 ✓) · journeys.md (J4) · DESIGN.md (Diálogo de conectar) · detection-rules.md (no change) · `mocks/accounts.ts` · `app/connections.tsx` · `lib/sources.ts` · `features/integrations/components/connect-dialog.tsx` · `integrations-screen.tsx` · `onboarding-screen.tsx` · `source-gap.tsx` · Início · Metas · E-commerce · Achados · `mocks/ask.ts` · `app/notifications.tsx`

PRD: Demand Intelligence › 7 Integrações (conectadas · disponíveis · status · última sincronização · erros).

> 2026-09-23 — PD-055: reconectar uma autorização expirada é o mesmo conectar em 3 passos; com a conta de antes o dado volta na hora.

---

## PD-044 — Menu consolidado do PRD, como no print

Status: Superseded by PD-065 (2026-09-26: sem E-commerce, CRM e Programação; Análise competitiva e Monitor de GEO em breve; Processos sem submenu)
Date: 2026-09-23

Decision:
Menu e submenu exatamente como o print do usuário (= PRD Demand Intelligence › Menu consolidado):
```
● Início               /                visões predefinidas · Precisa de ação (PD-001 · PD-029)
● Inteligência         abre e fecha
  ○ Dashboards         /dashboards      central: predefinidos que abrem os exploradores · personalizados em breve
  ○ Relatórios         /reports         (PD-007)
  ○ Programação        /routines        as rotinas do PRD § 2.4 (PD-027)
  ○ Metas              /goals
● E-commerce           /commerce        (PD-009)
● CRM                  /crm             em breve
● Marketing OS         /agents          o catálogo de agentes, antes "Agentes" (PD-018)
● Formações            /learn           página única de catálogo, antes Aprender › Formações (PD-035)
● Processos            abre e fecha
  ○ Ferramentas        /tools           em breve
  ○ Playbooks          /playbooks       antes Aprender › Playbooks
● Serviços             /services        em breve
● Administração        abre e fecha
  ○ Integrações        /integrations    (PD-043)
  ○ Configurações      /settings        (configuração inicial acende aqui)
```
- **Fora do menu, sem perder o caminho**: Desempenho é o dashboard de Marketing (Dashboards › Desempenho, com o caminho de volta no topo); Achados é o "alertas e oportunidades" do Início (Precisa de ação › Ver todos · sino · rails · paleta, `g n`) e acende Início.
- **Dashboards predefinidos**, pelos tipos do PRD: Marketing → Desempenho · Visão geral · Geração de demanda → Desempenho · Aquisição (`?visao=aquisicao`) · E-commerce → E-commerce (empresa sem loja: conectar loja) · Vendas → em breve, precisa de CRM. Personalizados e "Criar dashboard": em breve (PD-003 segue: sem construtor livre na V1).
- **Área em breve** (CRM · Ferramentas · Serviços): marcada "em breve" no menu; a página diz o que vem, pelo PRD, e o que usar hoje; sem dado inventado. Contrato próprio antes de construir cada uma.
- **Submenu**: o pai fica no nível de Início e abre/fecha a lista; tudo aberto por padrão, como no print; o que a pessoa fecha fica fechado (preferência da pessoa). No rail de ícones o pai abre um menu ao lado.
- **Nomes**: "Dashboards" e "Marketing OS" ficam como no print (exceção ao PD-023 por decisão do usuário). Programação é a área; cada item continua "rotina".
- **Atalhos** (PD-025): ver nota lá.

Why:
Decisão explícita do usuário (2026-09-23): "tem que respeitar o que for menu e submenu como no print". O PRD Demand Intelligence, entregue no mesmo dia, traz o mesmo menu. Substitui as escolhas de Q19 C (Inteligência com Achados; Desempenho na raiz) e Q22 C (Aprender; Serviços e CRM fora da nav). O que o print não diz — onde ficam Desempenho e Achados, o que as áreas novas mostram — segue o PRD: "o Início resume e acompanha; a Inteligência constrói, explora e analisa", Dashboards como central de predefinidos, recurso não lançado identificado "Em breve".

Impacts:
PD-026 e PD-028 (Superseded) · PD-007 · PD-018 · PD-023 · PD-025 (notas) · information-architecture.md · screen-contracts.md (02 · 04 · 06 · 06.1 · 09/10 · 12 · 13 · 14 · 16 Dashboards · 17 Áreas em breve · inventário) · v1-scope.md · journeys.md · jobs-to-be-done.md · usability-review.md · PRODUCT.md · DESIGN.md (Navigation) · CLAUDE.md · `nav.ts` · `app-sidebar.tsx` · `command-menu.tsx` · `shortcuts.ts` · `router.tsx` · `features/dashboards` · `features/processes` · `features/crm` · `features/services` · `learn-screen.tsx` · `mocks/companies.ts` (troca de empresa)

PRD: resolve C19 (PRD Demand Intelligence); reabre C8 · C9 · C12 · C13 e segue o print.

> 2026-09-23 — PD-050: Playbooks deixa de ser lista de modelos e vira processo (etapas, checklist, progresso, detalhe em `/playbooks/:playbookId`). Q45 A: "Dashboard com IA, em breve" na linha "Também" de Dashboards e "apresentações, imagens e design, em breve" no Marketing OS, onde o PRD os põe; sem cartão falso. Dashboards ganha o predefinido Mídia paga (PD-049).
> 2026-09-23 — PD-058: no Marketing OS, apresentações, imagens e design passam a existir; a linha "apresentações, imagens e design, em breve" sai. "Dashboard com IA, em breve" em Dashboards fica.

---

## PD-045 — Marca real: The Growth

Status: Superseded by PD-230 (2026-10-28: nome, logotipo, símbolo e navy; The Growth fica como o grupo que vende os Serviços)
Date: 2026-09-23

Decision:
```
Nome        The Growth                (antes Growth Co.; o PRD já dizia "The Growth — Demand Intelligence" · C7)
Símbolo     três barras que sobem, brancas, num quadrado navy de cantos suaves
Logotipo    "The Growth" + as três barras · sobre papel: letras pretas, barras navy · sobre navy: tudo branco
Navy        #023759   o do símbolo entregue → --brand-navy: sidebar · texto · cartões navy · meta no gráfico
Preto       #000000   só nas letras do logotipo (--brand-black)
Herdado     cobalto (sinal) · aqua · cloud · slate · Sora/Inter · IA sem robô — da PD-022, até o manual da marca real
Sai         "Growth Co." · tagline "IA para crescer melhor." · o ponto como sistema visual
```
Aplicação: sidebar aberta = logotipo em negativo (ele já traz as barras); rail de ícones = símbolo com o quadrado em branco a 10%; favicon = símbolo; certificado = logotipo como entregue, código com prefixo TG; aba do navegador "The Growth". Vetores medidos (símbolo) e traçados (logotipo) dos arquivos entregues — sem raster e sem fonte parecida. Foco sobre navy passa a branco: o cobalto dá 2,4:1 contra o navy novo (WCAG 2.4.11 pede 3:1).

Why:
Decisão explícita do usuário (2026-09-23): "Aplica a marca real", com o símbolo e o logotipo. Resolve C7 a favor do nome do PRD. O que os arquivos não trazem (paleta de apoio, fonte da interface, tagline) fica como estava até existir manual — trocar é só token.

Impacts:
PD-022 (Superseded) · PD-023 (revisão da exceção de marca) · brand.md · CLAUDE.md · PRODUCT.md · DESIGN.md · `.impeccable/design.json` · README.md · information-architecture.md (sidebar) · screen-contracts.md (09.1 certificado) · `globals.css` · `brand-mark.tsx` · `brand-paths.ts` · `app-sidebar.tsx` · `certificate-dialog.tsx` · `public/favicon.svg` · `index.html` · textos com o nome (conectar · CRM · Serviços · Configurações · `mocks/learn.ts`)

PRD: resolve C7.

> 2026-09-29 — PD-076: o navy passa a ser o botão primário (`--primary`) além da sidebar e do destaque; o texto da interface vai para a tinta #0F1B2D; o cobalto fica como sinal (link, foco, série atual). Sora só no h1 e no valor de KPI.
> 2026-09-30 — PD-086: chega o design system da marca. O navy fica só no logotipo e no favicon; barra lateral e destaque vão para o oceano #060B18, o primário para o azul #2563EB, a fonte para Geist e Poppins.

---

## PD-046 — Voz e composição da interface sem "AI slop"

Status: Accepted
Date: 2026-09-23

Decision:
```
TEXTO
travessão                  nunca em frase; ponto, vírgula, dois-pontos ou parênteses ("—" só como valor vazio)
cadeia "·"                 no máximo 2 segmentos; lista em prosa com vírgula e "e"; id de conta entre parênteses
"dados até"                uma vez por tela, no subtítulo
metacomentário             sem "no protótipo", "entra com o backend", "(PD-020)", código de regra na frase: o que
                           não existe some ou fica "Em breve" (PD-044); o único aviso de dado de exemplo mora em
                           Configurações › Dados de exemplo (PD-036)
redundância                contagem uma vez; zero não aparece; vazio não repete o título
frase que se justifica     sai; fica uma garantia só, onde ela decide ("Nada é publicado, pausado ou alterado")
IA                         uma atribuição por bloco
hipótese (PD-016)          "pode afastar", nunca causa afirmada; o fato vai no DADO
glossário                  PD-023 (revisão 2026-09-23)

COMPOSIÇÃO
eyebrow acima de título    nunca; a categoria vai para a linha de meta
subtítulo                  fato curto, nunca explicação da tela (PD-024)
tracejado                  só lacuna de dado (Source Gap · Period Gap · cartão de fonte fora do ar)
pílula                     só a exceção (Pausada · Esgotado · Desconectada…); "Ativa" é texto quieto
ícone                      com função; sem o mesmo ícone em cada item, sem ícone em quadrado como estrutura
onde estou                 breadcrumb com chevron fora do menu ("Dashboards › Desempenho" · "Início › Achados")
evidência compacta         prefixo em linha ("dado: …") no Início, painéis laterais e Perguntar à IA (PD-016)
confirmação                nota flutuante sob o cabeçalho, sem espaço reservado
glifo e vidro              ícone Lucide no lugar de ▸ ▾ + e "·" como marcador; diálogo sem desfoque no fundo
```

Why:
Decisão do usuário (2026-09-23): "faz um caça às bruxas com os AI slops, que tá lotado na UI toda". Três auditorias — texto das telas, texto dos seeds e composição no navegador (Norte e Clínica Aurora, 1440 e 390px) — encontraram cerca de 115 problemas de microcópia nas telas e 250 nos seeds, e composição de template no Início, Dashboards e Formações: h1 + subtítulo em cadeia "·" em 15 de 18 telas (43 "·" só em Relatórios), eyebrow em caixa alta em Formações, sino e certificado, 15 caixas tracejadas, pílula em toda linha, 11 rótulos em caixa alta num cartão do Início, "No protótipo…" e "entra com o backend" em 20 pontos. A regra vale para toda tela nova. O que é decisão anterior do usuário e foi apontado como slop (anel de meta e ícone do destaque do Início, versão "H") não mudou: virou Q34.

Impacts:
DESIGN.md (Voz · Don't · Evidence · Status Note · Área em breve · Cartão de dashboard · Course Card · Status Badge · tabelas no celular) · PRODUCT.md (Voz) · PD-023 (glossário) · PD-016 · PD-033 · PD-035 · PD-040 · PD-043 (notas) · screen-contracts.md (Decision logs de 2026-09-23 em todas as telas) · CLAUDE.md (UI) · `src/features/*` · `src/components/domain/*` · `src/components/shell/*` · `src/lib/*` · `src/mocks/*` · open-questions.md (Q34–Q35)

> 2026-09-23 — Q34 respondida (PD-047): o anel e o ícone ficam, com o anel lendo valor ÷ alvo em toda métrica; no celular, "Precisa de ação" sobe para logo depois do destaque.

> 2026-10-20 — PD-140: na área Agentes, os cartões e a abertura da conversa têm arte própria por agente; a regra de ícone segue no resto do produto.

---

## PD-047 — Leitura de meta: valor ÷ alvo em toda métrica, excesso marcado; "Precisa de ação" logo depois do destaque no celular

Status: Accepted
Date: 2026-09-23

Decision:
```
ANEL (Início)     arco = valor ÷ alvo em toda métrica, do topo no sentido horário; volta completa = alvo (traço no topo)
                  acima do alvo: anel cheio e o excedente numa segunda volta mais escura (até +100%)
                  cor = status (o ritmo nas cumulativas) · centro = marca do status · ícone do destaque fica (versão "H")
CUMULATIVAS       Receita · Orçamento · Conversões ou Leads · Pedidos · Sessões: o anel e a linha do cartão leem a
                  projeção do mês (PD-054) ÷ alvo, "projeção R$ 66.300 · orçamento R$ 45.000"
TAXAS             ROAS · CPA · CPL · taxa de conversão · CTR · CPM: valor ÷ alvo e distância com sinal ("+R$ 5 · meta R$ 45")
RÉGUA (Metas)     a mesma leitura em barra: traço do alvo a 2/3, o excedente passa do traço; nas cumulativas,
                  projeção ÷ alvo e "+R$ 21.300 na projeção"
CELULAR (< lg)    destaque → Precisa de ação → cartões de meta → Em acompanhamento → Oportunidades → O que mudou
```

Why:
Q34 respondida pelo usuário com "pode decidir o melhor" (2026-09-23). Fica o que é escolha dele: a versão "H" do Início, com anel, ícone e status nos cartões, desenhada a partir das referências que ele trouxe. Muda o que estava errado. O anel enchia por "progresso" (alvo ÷ atual em custo): cheio era "ótimo" no ROAS e "estourou" no Investimento. E a linha do cartão dizia "−R$ 3.000 · orçamento R$ 45.000" ao lado de "acima do ritmo". No celular, "Precisa de ação", a razão de abrir o Início (PD-001), só aparecia a uns 1.300px do topo.

Impacts:
screen-contracts.md (01 Decision log) · DESIGN.md (Goal Ring) · PD-046 (nota) · `goal-ring.tsx` · `home-dashboard.tsx` · `lib/projection.ts` · open-questions.md (Q34 fechada)


> 2026-09-26 — PD-068: no celular, destaque → Insights → cartões → painel da visão → Em acompanhamento.
> 2026-09-29 — PD-077: o anel sai dos cartões do Início; a leitura valor ÷ alvo, a projeção das cumulativas, a régua de Metas e a ordem no celular continuam.
---

## PD-048 — Vocabulário de resultado por empresa: conversões e CPA quem vende, leads e CPL quem capta

Status: Accepted
Date: 2026-09-23

Decision:
```
Norte (vende)            resultado = conversão (compra atribuída à campanha) · custo = CPA (custo por aquisição)
Clínica Aurora (capta)   resultado = lead · custo = CPL (custo por lead)
fonte                    `activeCompany.vocab` em `src/mocks/companies.ts`; ids internos (`conversions` · `leads` · `cpl`) não mudam
onde vale                Início, Desempenho, Dashboards, Metas, achados, relatórios, rotinas, Perguntar à IA, Marketing OS
siglas                   CPA entra na exceção do PD-023: é o nome no Meta Ads e no Google Ads ("CPA desejado")
não muda                 Formações (conteúdo de educação fala de CPL e CPA em geral) · nomes de regra (genéricos) · números
```

Why:
Q35 (A). O mesmo 840 era "Leads" no Início e "Conversões" em Desempenho, e a Norte, um e-commerce de vestuário que mede ROAS, pagava "CPL" por venda. O PRD separa os tipos de meta (leads · conversões · vendas; custo por lead · custo por aquisição, § 17) e trata "custo por resultado" como indicador do Início.

Impacts:
PD-023 (siglas) · PD-029 · PD-040 (notas) · seeds da Norte (`seed.ts` · `performance.ts` · `intelligence.ts` · `ask.ts` · `agents.ts` · `routines.ts` · `misc.ts`) · screen-contracts.md (01 · 02 · 04 · 07 · 08 · 13) · CLAUDE.md · PRODUCT.md · open-questions.md (Q35 fechada)

> 2026-09-30 — PD-081: na Meta Ads de verdade, o resultado de quem vende são as compras de todos os canais (`omni_purchase`, com a receita no valor delas) e o de quem capta é `lead`.

---

## PD-049 — Desempenho com as métricas de mídia

Status: Accepted
Date: 2026-09-23

Decision:
```
novas              Impressões · Cliques · CTR · Custo por clique · CPM, por campanha, conjunto ou grupo e anúncio, nas duas plataformas
só Meta Ads        Alcance · Frequência, no detalhe da campanha (conjuntos de anúncios), onde vivem os achados de saturação;
                   no Google Ads a célula mostra "—" com o motivo
visão "Mídia"      `?visao=midia`: Investimento · Impressões · CTR · CPM · Custo por clique
Início             os cartões CTR e CPM abrem Desempenho › Mídia
Dashboards         predefinido "Mídia paga" → Desempenho › Mídia
totais             fecham com o Início: Norte CTR 1,4% e CPM R$ 32; Aurora CTR 1,6% e CPM R$ 24
fora               taxa de conversão por clique: a taxa de conversão do produto é a do site ou da loja (Início · E-commerce)
```

Why:
Q36 (A). O PRD lista impressões, alcance, frequência, cliques, CTR, CPC, conversões, taxa, custo por conversão, receita, ticket e ROAS (§ 8 · § 16). Desempenho tinha 4 métricas, e os cartões CTR e CPM do Início abriam uma tela sem CTR nem CPM. Uma segunda "taxa de conversão" (por clique) daria dois números diferentes com o mesmo nome na mesma empresa.

Impacts:
screen-contracts.md (02 · 02.3 · 16) · PD-029 (nota) · `mocks/performance.ts` · `features/performance/*` · `dashboards-screen.tsx` · `seed.ts` (destino dos cartões) · open-questions.md (Q36 fechada)

---

## PD-050 — Playbook é processo

Status: Superseded by PD-072 (2026-09-26: Processos é uma galeria de documentos para baixar)
Date: 2026-09-23

Decision:
```
playbook     nome · objetivo · quando usar · categoria · duração estimada · etapas · relacionados (formação · agente)
etapa        o que fazer · checklist marcável · material para baixar · agente ("Aplicar com …") · tela onde se faz
progresso    por empresa (o processo roda na empresa); o download do material segue da pessoa
catálogo     /playbooks: Em andamento (itens feitos e barra) · todos · filtro por categoria · sem busca (6 itens)
detalhe      /playbooks/:playbookId (contrato 10.1), etapas com âncora #etapa-n
os seis      Planejamento de campanhas · Estruturação de mídia paga · Revisão do funil · Análise de performance ·
             Construção de experimentos · Reunião de resultados
fora         prazo, responsável e tarefa (não é gestão de projeto) · favoritos · histórico
```

Why:
Q37 (A) e C23. O PRD define playbook como processo: objetivo e contexto, etapas, checklist, relacionados e marcação de progresso (§ 14; menu › Processos › Playbooks: etapas, duração, progresso). O menu do print põe Playbooks em Processos. Os modelos para baixar viram material de apoio das etapas.

Impacts:
PD-044 (nota) · information-architecture.md · screen-contracts.md (09/10 · novo 10.1 · inventário) · v1-scope.md · DESIGN.md · jobs-to-be-done.md (no change) · `mocks/playbooks.ts` · `app/playbooks.tsx` · `features/processes/*` · `router.tsx` · open-questions.md (Q37 fechada) · C23 resolvido

---

## PD-051 — Início é o centro de comando; o que é recente fica no módulo

Status: Accepted
Date: 2026-09-23

Decision:
```
Início          visões (PD-029) · Precisa de ação · Em acompanhamento · Oportunidades · O que mudou; sem blocos
                "recentes" e sem personalização de blocos
recentes        Marketing OS › Execuções recentes · Relatórios › Execuções recentes · Programação › próxima execução
funil da loja   E-commerce: Sessões → Carrinho → Pagamento → Pedidos, na régua do funil do produto
```

Why:
Q38 (B). O usuário já tinha escolhido "visões sim, personalização não" (Q23 B, PD-029). Os blocos recentes do PRD (últimas ferramentas, conversas com agentes, relatórios, rotinas) fariam do Início um mural e empurrariam "Precisa de ação" para baixo. O funil que o PRD põe no Início ganha lugar no E-commerce, onde a métrica vive.

Impacts:
PD-001 (nota) · screen-contracts.md (01 · 03) · C26 · open-questions.md (Q38 fechada)

> 2026-09-23 — Funil com histórico: a loja inteira compara com o período anterior da própria loja (GA4: sessões +6%, pedidos +9%, como o Início), e todo produto passa a ter histórico por etapa; um recorte soma o histórico dos produtos dele. Na loja nenhuma etapa cai 20%; em Vestuário, o pagamento cai 31% (o Vestido Midi Linho). Contratos 03 e 03.2.


> 2026-09-26 — PD-067 · PD-068: a pessoa escolhe as visões (sem montar blocos); "Precisa de ação", "Oportunidades" e "O que mudou" viram um bloco de Insights. Sem blocos "recentes" segue.

Nota (2026-09-28 · PD-075): o Funil da loja ganha a linha por categoria na loja inteira, e Produtos mostra o que foi ao carrinho e não comprou.
---

## PD-052 — Relatório sem agenda, modelos e gráfico

Status: Accepted
Date: 2026-09-23

Decision:
```
sem agenda   "Sem agenda (gerar quando quiser)" no passo 3; destinatários opcionais; lista "Salvos" com Gerar agora
modelos      Executivo semanal · Mídia paga do mês · Metas do mês · E-commerce da semana (com loja) · Reunião de resultados · em branco
gráfico      "Indicadores vs meta" com o acumulado do mês da métrica principal e a linha da meta
fora         comentários · reordenar blocos · adicionar ao Início · aviso de falha de envio (C28)
```

Why:
Q39 (A). O PRD diz que os três planos geram relatório básico manualmente e que o agendado é o extra dos planos Crescimento e Performance (§ 18). O protótipo só tinha o agendado, com e-mail obrigatório.

Impacts:
screen-contracts.md (08) · `features/reports/*` · `app/reports.tsx` · `mocks/misc.ts` · C28 · open-questions.md (Q39 fechada)


> 2026-09-26 — PD-066: a agenda segue opcional; Relatórios passa a ter também o resumo da IA (a antiga rotina), entrega por WhatsApp, período com calendário e o modelo "Resumo do dia".

> 2026-10-16 (PD-092 · PD-095): o modelo "E-commerce da semana" sai enquanto não houver conector de loja; os outros modelos e as 8 seções que a Meta Ads sustenta ficam.
---

## PD-053 — Plano Performance, perfis Administrador e Membro, convites

Status: Accepted · linha "créditos" Superseded by PD-057
Date: 2026-09-23

Decision:
```
plano        Performance, com os números de hipótese do PRD (§ 13 · § 29): 3 empresas · 5 pessoas · 300 créditos de IA
             por mês; sem preço (o PRD diz "em avaliação"); inclui relatórios agendados e personalizados, análise preditiva
             e Marketing OS; Dashboard com IA e apresentações, imagens e design em breve
limite       pessoas únicas nas duas empresas, convite pendente incluído: 4 de 5 no seed (Arthur conta uma vez)
perfis       Administrador · Membro (PRD § 10); saem Proprietário e Leitor
convites     convidar por e-mail com perfil · pendente · reenviar · cancelar · trocar perfil · remover (não a si mesmo)
no limite    "Solicitar pessoa adicional"; add-ons (empresa · pessoa · créditos) com "Solicitar"
créditos     só a franquia; consumo por agente, por pessoa e histórico não estão modelados (C15)
```

Why:
Q40 (A). A aba Plano mostrava números sem fonte ("1.240 de 5.000 consultas", "Histórico: 13 meses", "Integrações: 5 de 6") e quatro papéis que o PRD não tem. O PRD pede convidar, reenviar, remover, ver ativos e pendentes, definir administrador e controlar o limite por plano (§ 10), e contratar ou solicitar add-on (§ 37 item 16).

Impacts:
PD-041 (nota) · PD-023 (nota) · screen-contracts.md (12) · `settings-screen.tsx` · `mocks/misc.ts` · `mocks/companies.ts` · C15 · open-questions.md (Q40 fechada)

> 2026-09-23 — PD-057: os créditos de IA passam a ter saldo, consumo, histórico e compra (aba Créditos de IA). O Plano mostra "Créditos de IA: 300 por mês, saldo 205" com link, e o adicional de créditos vira **Comprar**; empresa e pessoa adicionais seguem com Solicitar. Os pedidos de adicional (`plano:pedidos`) se perdiam ao recarregar, porque a migração de `lib/persist.ts` movia a chave para a Norte; corrigido.

> 2026-09-23 (PD-058) — apresentações, imagens e design saem de "Em breve" e entram no Performance, com o catálogo do PRD; o custo de cada agente segue a régua da PD-057.


> 2026-09-26 — PD-074: a cobrança passa a ser por conector (E-commerce e CRM adicionais); a aba Plano segue com o Performance até haver preço dos planos novos.

> 2026-09-29 — PD-078: o espaço de trabalho é gerenciado por quem o criou; o perfil segue por empresa.
---

## PD-054 — Metas do mês corrente, com projeção nas cumulativas

Status: Accepted
Date: 2026-09-23

Decision:
```
período       toda meta é do mês corrente; sem trimestre nem período livre
tipos         as métricas do Início, no vocabulário da empresa (PD-048); sem indicador personalizado
projeção      cumulativas (Receita · Orçamento · Conversões ou Leads · Pedidos · Sessões): fechamento do mês pelo ritmo do mês,
              com faixa até o ritmo dos últimos 7 dias quando há série diária; marcada como estimativa, com o método
onde          Metas · cartões do Início (PD-047) · achado B1 e "O que mudou" (a mesma conta: R$ 66.300 na Norte)
fonte única   `src/lib/projection.ts`
```

Why:
Q41 (B) e Q42 (B). O PRD pede análise preditiva nos planos Crescimento e Performance e aceita modelo estatístico simples na primeira versão (§ 11 · § 23), sempre como estimativa, com o dado usado e a limitação à vista. A conta do ritmo já existia no B1. Período livre e indicador personalizado mudariam a leitura por ritmo de todas as telas sem ganho no ciclo mensal do protótipo.

Impacts:
PD-038 (nota) · screen-contracts.md (07 · 01) · `lib/projection.ts` · `goals-screen.tsx` · C24 · C27 · open-questions.md (Q41 e Q42 fechadas)


> 2026-09-26 — PD-071: sem meta, Metas sugere o alvo pelo histórico ou pela referência do segmento; a projeção do mês vira a tendência de toda visão do Início (PD-067).
---

## PD-055 — Falha de integração: explicada em Integrações, simulada em Dados de exemplo

Status: Accepted · linhas "simular" e "seed" Superseded by PD-087
Date: 2026-09-23

Decision:
```
Integrações   autorização expirada: o que houve e até quando há dado, com Reconectar (conectar em 3 passos)
              erro de sincronização: hora da falha e da próxima tentativa, com Tentar agora
sino          aviso de falha de integração (preferência "Erro de sincronização ou conexão")
simular       Configurações › Dados de exemplo › Simular falha: fonte e tipo; a plataforma reage como a qualquer fonte fora do ar
seed          sem falha de fábrica; a Nuvemshop desconectada da Norte segue como a lacuna padrão (PD-030)
```

Why:
Q43 (B). "Erro" e "Autorização expirada" existiam no tipo e nas lacunas (PD-030), mas nada os produzia. O PRD tem "visualizar erros de integração de forma compreensível" entre os critérios de lançamento (§ 37 item 17) e "informar falhas, permitir reconexão" nas integrações (§ 15). Uma falha de fábrica na Clínica Aurora quebraria a história dela, que depende do Meta Ads e do funil do GA4.

Impacts:
PD-030 · PD-036 · PD-037 · PD-043 (notas) · screen-contracts.md (12 · 14 · 15) · `connections.tsx` · `integrations-screen.tsx` · `notifications.tsx` · `settings-screen.tsx` · open-questions.md (Q43 fechada)

> 2026-10-16 — PD-087: Configurações › Dados de exemplo e Simular falha saem. A falha real da Meta Ads segue como na fase 2 (Integrações com Reconectar ou Tentar agora, lacuna com o estado da fonte) e o aviso no sino vem do banco, para os Administradores (PD-093).

---

## PD-056 — IA: avaliação em cada resposta e "Para aprofundar"

Status: Accepted
Date: 2026-09-23

Decision:
```
avaliação         Útil · Não útil ao fim de cada resposta do Perguntar à IA e de cada resultado de agente; fica guardada
                  com a conversa ou a execução
para aprofundar   uma linha com o playbook ou a formação do catálogo quando o assunto da resposta casa (uma por resposta)
fora              pauta de reunião · busca, favoritos e duplicar no Marketing OS (são 5 agentes)
```

Why:
Q44 (A). O PRD pede feedback no Copiloto e no Marketing OS e que o Copiloto recomende ferramentas, playbooks e capacitações (§ 20 · § 21). A recomendação do catálogo é a diferença do produto: capacitação, métodos, dados e IA juntos (§ 33).

Impacts:
PD-012 (nota) · screen-contracts.md (05 · 06 · 06.1) · `ask-thread.tsx` · `mocks/ask.ts` · `agent-run-screen.tsx` · `app/runs.tsx` · C29 · open-questions.md (Q44 fechada)

> 2026-09-23 (PD-058 · ADR-001) — a avaliação passa para as conversas sobre AI Elements: no Perguntar à IA fica na própria mensagem (`ask-conversation.tsx`), no Marketing OS em cada entrega (`agent-chat-screen.tsx`, que substitui `agent-run-screen.tsx` e `app/runs.tsx`). Busca, favoritos e duplicar entram com o catálogo do PRD.


> 2026-09-26 — PD-072: "Para aprofundar" aponta o documento da galeria de Processos ou a formação; o playbook com etapas saiu.
---

## PD-057 — Créditos de IA: saldo da conta, custo por execução, franquia e compra

Status: Superseded by PD-131 (2026-10-20: créditos saem do produto) · antes: "sem preço" da linha compra Superseded by PD-059 · linhas "simular" e "seed" Superseded by PD-087
Date: 2026-09-23

Decision:
```
gasta            o que a IA escreve: Perguntar à IA 1 por resposta · agente do Marketing OS por execução (gerar,
                 gerar de novo e refinar): Criativo 5 · Página de destino 5 · Plano de mídia 8 · Texto 3 · Rastreamento 3
                 · rotina: o custo de quem executa, a cada execução; "a cada hora" confere o dado sem IA e gasta
                 só quando avisa
não gasta        relatórios, achados, metas e dashboards: montados do dado, por regra (PD-008)
saldo            da conta, um só para as duas empresas (o plano é do espaço de trabalho · PD-053); Configurações ›
                 Créditos de IA: saldo, franquia, usados no mês, consumo por funcionalidade, por pessoa e por empresa,
                 histórico (franquia, consumo, recargas, ajustes) e quanto custa cada coisa
franquia         300 por mês (Performance), renova no dia 1; é gasta primeiro; o que sobra dela não passa para o mês
                 seguinte, crédito comprado passa
antes de gastar  o custo aparece antes de executar: ao lado de Gerar (agente), na linha e no diálogo da rotina (com a
                 conta do mês), por agente no Marketing OS e em Quanto custa
saldo baixo      até 60 (um quinto da franquia): nota nas telas que gastam e notificação "Saldo baixo" (PRD § 31)
sem saldo        a ação não roda; a nota diz quanto custa e quanto resta, com Comprar créditos; notificação
                 "Créditos esgotados"
compra           pacotes de 100, 300 ou 500, sem preço (PRD § 22 deixa em aberto), entram na hora como recarga; "o valor
                 entra na fatura do plano"; o adicional de créditos do Plano vira Comprar
simular          Dados de exemplo › Simular saldo: saldo baixo (40) ou créditos esgotados (0), por um ajuste de saldo
                 que o histórico mostra
seed             setembro montado das rotinas, das execuções de agente e das perguntas das duas empresas: 95 usados
                 (rotinas 62 · Marketing OS 21 · Perguntar à IA 12), saldo 205
```

Why:
Pedido do usuário (2026-09-23, "faz os dois: créditos de IA e o funil com histórico"). O PRD pede saldo, franquia, consumo por funcionalidade e por usuário, histórico, custo estimado antes de execuções relevantes, aviso de saldo baixo, tratamento de saldo insuficiente, compra, registro de recargas e renovação da franquia (§ 22), saldo e consumo estimado no Marketing OS (§ 10 · navegação › Marketing OS) e as notificações de saldo (§ 31). O PRD deixa em aberto o valor do crédito, o consumo por agente, a renovação, a expiração, a transferência entre ciclos e o preço dos pacotes (§ 22 · § 39): os custos e a regra de renovação saíram da implementação, proporcionais ao trabalho de cada execução, e mudam num lugar só (`mocks/credits.ts`). **Custos confirmados pelo usuário** (2026-09-23, "mantém os custos").

Impacts:
PD-053 (nota) · PD-037 (nota) · PD-027 (nota) · PD-036 (nota) · C15 · screen-contracts.md (05 · 06 · 06.1 · 08 · 12 · 13 · 15) · information-architecture.md (Configurações) · v1-scope.md (créditos IN) · journeys.md · `mocks/credits.ts` · `app/credits.tsx` · `credits-context.ts` · `use-credits.ts` · `components/domain/credits-note.tsx` · `features/settings/credits-section.tsx` · `buy-credits-dialog.tsx` · `sample-data-card.tsx` · `plan-section.tsx` · `ask-thread.tsx` · `agent-run-screen.tsx` · `agents-screen.tsx` · `routines-screen.tsx` · `app/notifications.tsx` · `lib/persist.ts` · PRODUCT.md · DESIGN.md (Aviso de saldo · Créditos de IA) · CLAUDE.md

> 2026-09-23 — PD-058: o Marketing OS passa a 21 agentes em conversa. `CUSTO_AGENTE` ganha os 16 novos na régua dos 5 confirmados (também confirmados pelo usuário, 2026-09-23) e, na conversa, a execução é a entrega: a pergunta do agente não gasta, refazer gasta de novo. O custo aparece no cartão, na linha de meta e no campo ("Cada entrega custa 8 créditos. Saldo: 205."), no lugar do "ao lado de Gerar", que saiu com o formulário. O Perguntar à IA sobre AI Elements mantém 1 por resposta no envio.

> 2026-09-23 — PD-059: a compra ganha preço. R$ 0,50 o crédito no pacote de 100; 300 por R$ 135 e 500 por R$ 200. O real só aparece na compra, na recarga do histórico, em Quanto custa e no adicional do Plano.

> 2026-09-24 — PD-061: no Marketing OS, a mensagem sobre uma entrega custa 1 crédito (`CUSTO_RESPOSTA`, o do Perguntar à IA) e não refaz o documento; entregar de novo passa por uma ação com o preço no gesto.

> 2026-09-26 — PD-063: depois da entrega, só a resposta com dado custa 1 crédito; agradecimento, pergunta que as fontes não respondem e pedido de ajuste escrito não gastam. O Perguntar à IA segue cobrando cada resposta.

> 2026-09-26 — PD-064: no Perguntar à IA também só a resposta com dado custa 1 crédito, cobrado quando ela chega (antes era no envio); "Não encontrei esse dado" não gasta.

> 2026-09-28 — Marketing OS: a entrega é cobrada quando o documento chega, como a resposta do Perguntar à IA (PD-064). "Parar" depois dele mantém a entrega e cobra o custo do agente; parar antes não gasta. Antes a entrega parada saía de graça, porque o custo só vinha no fim da resposta.

> 2026-09-24 — ADR-002 (Q49 A): o modelo padrão é o Claude Opus 5. A estimativa põe a resposta do Perguntar à IA em cerca de R$ 0,89 e a entrega de agente em cerca de R$ 2,42, então 1 crédito por resposta e os agentes de 3 créditos não cobririam o custo. Os custos ficam como estão até a medição com a API no ar, e a revisão acontece antes do lançamento, com o número medido.


> 2026-09-26 — PD-070: criar dashboard por prompt custa 5 créditos por dashboard gerado; refazer gasta de novo. PD-066: o resumo da IA (antiga rotina) gasta como a rotina gastava.

> 2026-10-01 — PD-084: na empresa real o saldo, a franquia e o histórico ficam no banco, do espaço de trabalho; o débito acontece no servidor; Comprar créditos vira pedido ao time da The Growth. A leitura do achado e os Insights rodam sozinhos e não gastam (como achado e relatório).

> 2026-10-16 — PD-091 · PD-092: os créditos de Dashboards e de Resumos da IA também passam ao saldo do banco: 5 por prévia de dashboard criada por prompt, debitados no servidor antes de ela aparecer (`cobrar`), e 1 por execução do resumo, cobrado quando a resposta com dado chega; na agenda, de quem criou o resumo (`ia_cobrar`). O preço não muda e é o mesmo em qualquer modelo (PD-088). Saem o seed de setembro, Simular saldo e o saldo de exemplo do navegador; Créditos de IA mostra o custo dos agentes pelo catálogo do servidor.

> 2026-10-16 (revisão) — PD-092: corrige o "(`ia_cobrar`)" da nota acima. O resumo da IA não passa por `cobrar` nem por `ia_cobrar`: reserva 1 crédito ao abrir a execução (`relatorio_iniciar` › `interno.reservar_credito`, de quem clicou ou, na agenda, de quem criou), e `relatorio_concluir` confirma só com resposta com dado; qualquer outro fim (erro, sem resposta, sem dado) devolve. O preço não muda.

---

## PD-058 — Marketing OS: catálogo do PRD, conversa com o agente e ação só com confirmação

Status: Accepted · "na conversa a execução é a entrega" (linha Créditos) Superseded by PD-061
Date: 2026-09-23
Substitui PD-005 e PD-039. Complementa PD-018 (a invocação contextual segue sendo o acesso principal). Usa os créditos da PD-057. Revê PD-056 (o que ficou fora do Marketing OS). Técnica: ADR-001 (Mastra · AI SDK · AI Elements).

Decision:
```
Catálogo   21 agentes do PRD § 21, nos tipos do PRD:
           Copilotos (12)        Planejador de campanhas, Analista de mídia paga, Analista de funil, Planejador de conteúdo,
                                 Revisor de oferta, Analista de criativos, Redator de anúncios e mensagens, Especialista em
                                 rastreamento, Planejador de Growth, Analista de e-commerce, Gestor de CRM, Construtor de relatórios
           Apresentações (5)     diagnóstico executivo, resultados, plano de marketing, plano de campanha, proposta comercial
           Imagens e design (4)  imagens para anúncios, peças para redes, variações criativas, briefing de design
           Áreas (filtro)        Marketing, Vendas, Growth, CRM e E-commerce
Hub        /agents   busca, tipo, área, favoritos, conversas recentes e saldo de créditos
           cartões (ícone em ladrilho, nome, categoria) + agente selecionado ao lado: Entrada → Processo → Saída (mock do site)
Conversa   /agents/:id   chat puro: o agente pergunta o que falta (sem formulário), mostra raciocínio e as fontes
           que consultou, entrega na conversa (evidência antes do conteúdo) e sugere o próximo passo
Ação       o agente propõe (ex.: mover orçamento), a pessoa confirma ou recusa; confirmar leva à prévia do achado, que
           mostra a proposta do agente (quanto mover, de onde, para onde e o efeito, recalculado a cada valor) e
           registra a decisão com a origem. Nada é aplicado pelo agente.
Créditos   os da conta (PD-057). O custo de cada agente mora em `mocks/credits.ts` e aparece antes (cartão, conversa,
           campo); na conversa a execução é a entrega: pergunta de esclarecimento, resposta sem fonte e aprovação não
           gastam, refazer gasta de novo; sem saldo o agente não executa e a nota leva a Comprar créditos.
           Os 16 agentes novos seguem a régua dos 5 da PD-057, confirmada pelo usuário: 3 texto curto · 5 análise ·
           8 plano · 10 peças · 12 apresentação · 15 plano de marketing
Plano      apresentações, imagens e design pedem Crescimento ou mais (PRD § 13): no Performance da conta estão liberados
Avaliação  Útil / Não útil em cada entrega, guardado com a conversa (PD-056)
Honestidade  sem loja, o Analista de e-commerce não entrega (Integrações); CRM em breve: o Gestor de CRM entrega modelo sem número
```
- As cinco capacidades da PD-039 continuam com os mesmos ids (`creative`, `landing`, `media-plan`, `content`, `tracking`), então as chamadas contextuais (campanha, produto, achado, Playbooks) e as rotas não mudam. Os nomes passam para o formato de papel do mock do site ("Analista de criativos"); o nome curto dos menus contextuais fica ("Criativo", "Página de destino"…).
- Retomar = a mesma conversa (`?conversa=`). Duplicar copia até a primeira entrega.
- Voz e composição seguem a PD-046, com uma exceção vinda do mock do usuário e confirmada por ele: o ícone de cada agente em ladrilho no cartão e os marcadores da linha Entrada → Processo → Saída. A PD-046 tira "ícone em quadrado como estrutura"; aqui cada agente tem o próprio ícone e o ladrilho é o que o reconhece na grade.

Why:
Decisões do usuário (2026-09-23): "tem várias funções que os agentes vão ter, listadas no PRD" → catálogo completo; execução = chat puro; agente propõe e humano confirma; créditos no mock com saldo, custo antes e consumo registrado. O mock de UI do site da The Growth ("Marketing OS": grade de agentes + Entrada/Processo/Saída) deu o layout do Hub. Referência de mercado: a NEKT responde perguntas sobre dados (texto → SQL), mas não age nem tem opinião de marketing; o diferencial aqui é agente com semântica de growth pronta, evidência, fontes e ação sob controle humano.
Reconciliada no mesmo dia com PD-046..057 (decididas em paralelo): o plano é o da conta (PD-053) e não um por empresa; os créditos são os da PD-057, que já tem o que o usuário pediu aqui (saldo, custo antes, consumo registrado, aviso de saldo baixo), e o contador próprio que o Marketing OS tinha saiu; busca, favoritos e duplicar, que a PD-056 deixava fora "porque são 5 agentes", entram com o catálogo do PRD.

Respostas do usuário (2026-09-23, "A, A, A"): os custos dos 16 agentes novos ficam; a prévia vinda do agente mostra a proposta dele (mover R$ 4.200 entre plataformas), e não o ajuste de ritmo do achado (R$ 2.210 → R$ 1.500/dia); o ladrilho do ícone fica como exceção à PD-046.
Impacts:
PD-005 · PD-039 (Superseded) · PD-018 · PD-053 · PD-056 · PD-057 (notas) · information-architecture.md (Marketing OS · rotas) · screen-contracts.md (06 · 06.1 · 12 · inventário) · journeys.md (J5) · v1-scope.md (Marketing OS · plano) · open-questions.md (no change) · PRODUCT.md · DESIGN.md · CLAUDE.md · docs/adr/README.md · docs/adr/ADR-001 · `mocks/agent-catalog.ts` · `mocks/agent-outputs.ts` · `mocks/agents.ts` · `mocks/team.ts` (ordem dos planos) · `features/agents/*` · `app/agents.tsx` (conversas e favoritos; substitui `runs`) · `mocks/credits.ts` (custo dos 21 agentes) · `features/settings/plan-section.tsx` · `insight-detail-screen.tsx` (a prévia abre vinda do agente)

PRD: segue § 21 (catálogo, busca, filtros, página individual, execução, status, resultado, histórico, duplicação, feedback, créditos; créditos pela PD-057). Diverge em "formulário orientado" → C30.


> 2026-09-26 — Q64 A: o catálogo vai diminuir para "menos agentes, e melhores"; a lista vem do colega do usuário. Até lá os 21 ficam e só o visual muda.
> 2026-09-29 — PD-076: o catálogo vira lista mestre-detalhe, sem ladrilho de ícone; a conversa ocupa a página, com "Como trabalha" na gaveta "Sobre o agente". Regras de conversa, custo e confirmação não mudam.

> 2026-10-02 — PD-085: na empresa real, 17 agentes rodam com o dado da Meta Ads no servidor; funil e rastreamento esperam o GA4, e-commerce a loja; a ação proposta vira decisão registrada no achado (a conexão só lê).

> 2026-10-16 — PD-090: as conversas passam a uma barra lateral (Nova conversa, busca, grupos Hoje · Ontem · 7 dias · 30 dias · Antes, renomear, fixar, excluir, título gerado pela IA) e o catálogo vira a tela de Nova conversa; as conversas recentes do Hub vão para a barra; o catálogo vem do servidor (`GET /api/agentes`) e o roteiro do `ScriptedTransport` sai. Favoritos seguem, no navegador.

---

## PD-059 — Preço do crédito de IA e dos pacotes

Status: Accepted
Date: 2026-09-23

Decision:
```
valor         R$ 0,50 o crédito, no pacote de 100 (o preço de referência)
pacotes       100 por R$ 50 (R$ 0,50) · 300 por R$ 135 (R$ 0,45) · 500 por R$ 200 (R$ 0,40): 10% e 20% de desconto
onde aparece  só onde se compra ou se registra a compra: cada pacote com o preço e o valor por crédito, o botão com o
              total ("Comprar 100 créditos por R$ 50"), a recarga no histórico com o valor pago, Quanto custa
              ("Crédito comprado") e o adicional do Plano ("A partir de R$ 50 por 100 créditos"); no resto da
              plataforma o crédito segue sendo a unidade
cobrança      na fatura do plano (PD-057); a franquia não tem preço à parte e o plano segue sem preço (PD-053)
```

Why:
O usuário deixou a decisão comigo (2026-09-23, "pode decidir") para o que a PD-057 deixou em aberto: o valor do crédito e o preço dos pacotes (PRD § 22 "valor econômico de um crédito" e "preço dos pacotes adicionais" · § 39). R$ 0,50 dá conta fácil de fazer (o agente mais caro, plano de marketing com 15, sai a R$ 7,50; uma apresentação, com 12, a R$ 6) e deve cobrir com margem o custo de modelo de uma resposta com contexto, o risco que o PRD aponta em § 36 ("o consumo pode superar a receita da assinatura"); é hipótese até haver custo medido. O desconto por volume premia quem compra antes de acabar. Nesse preço a franquia de 300 do Performance vale R$ 150, perto de 30% dos R$ 493 de hipótese do PRD para o plano (§ 29). O real fica só na compra para cada resposta não parecer uma cobrança.

Impacts:
PD-057 (nota) · C15 · screen-contracts.md (12) · v1-scope.md · journeys.md (J10) · PRODUCT.md · DESIGN.md (Créditos de IA) · `mocks/credits.ts` (`PACOTES`, `precoPorCredito`, `valor` na recarga) · `app/credits.tsx` · `credits-context.ts` · `buy-credits-dialog.tsx` · `credits-section.tsx` · `lib/format.ts` (`brlCentavos`) · `mocks/team.ts` (adicional)

> 2026-09-24 — ADR-002 (Q49 A): o preço segue R$ 0,50 até haver custo medido. A estimativa do ADR-002 contraria a hipótese de margem desta PD no Perguntar à IA; a medição decide entre subir o custo em créditos (PD-057) e subir o preço.

---

## PD-060 — Dados reais: Meta Ads é a primeira fonte, Google Ads e GA4 em seguida

Status: Accepted
Date: 2026-09-24

Decision:
```
ordem          1 Meta Ads · 2 Google Ads + GA4 (o mesmo projeto no Google Cloud e a mesma autorização)
               · Shopify e Nuvemshop na V2 do PRD
em paralelo    as aprovações das três começam já: verificação da empresa e revisão do app na Meta, projeto
               e tela de consentimento no Google Cloud, verificação do escopo do GA4 (ADR-002 › O que começar já)
até aprovar    a Meta lê só as contas de quem administra o app; o resto segue nos dados de exemplo
não muda       o conectar em 3 passos com escolha de conta e a primeira sincronização (PD-043), a falha de
               integração (PD-055), as telas e o seed das duas empresas
```

Why:
O usuário deixou a decisão comigo (2026-09-24, "pode decidir") depois da proposta do ADR-002 (Q48). A Meta Ads é a fonte dos principais achados do protótipo nas duas empresas (orçamento em 267% do previsto, CPA +21% na Prospecção, CPL +40% no Implante) e tem a aprovação mais demorada: a revisão do app pede o fluxo funcionando, então construir primeiro adianta o pedido. Google Ads e GA4 vêm logo depois, com aprovação mais curta. O PRD põe as três fontes na V1 e o e-commerce na V2 (§ 6 · § 15 · § 34).

Impacts:
ADR-002 · open-questions.md (Q48) · v1-scope.md (Connections) · CLAUDE.md · PRODUCT.md


> 2026-09-26 — PD-069: o CRM de exemplo da Clínica Aurora não muda a ordem das fontes reais.
> 2026-09-30 — Fase 2 do ADR-002: a Meta Ads conecta de verdade numa empresa real (os mesmos 3 passos da PD-043 e as falhas da PD-055). Histórico, frequência e o evento que vira resultado: PD-081. As telas ainda não leem esse dado (fase 3).
---

## PD-065 — Menu da revisão de 24/09: sem E-commerce, CRM e Programação; Análise competitiva e Monitor de GEO em breve

Status: Superseded by PD-103 (2026-10-20: Agentes abaixo do Início, grupo Mercado, Conhecimento; Formações e Serviços ocultos)
Date: 2026-09-26
Substitui PD-044 (o menu) e PD-009 (Commerce como módulo do menu). Revê PD-007 (Competitors entra no menu, em breve).

Decision:
```
● Início                 /                visões escolhidas pela pessoa · Insights (PD-067 · PD-068)
● Inteligência           abre e fecha
  ○ Dashboards           /dashboards      predefinidos · personalizados por prompt · compartilhar (PD-070)
  ○ Relatórios           /reports         relatórios e resumos da IA, com a agenda (PD-066)
  ○ Metas                /goals           com benchmark (PD-071)
● Análise competitiva    /competitors     em breve
● Monitor de GEO         /geo             em breve: onde a marca aparece nas respostas de IA
● Marketing OS           /agents
● Formações              /learn
● Processos              /processes       galeria de documentos para baixar, sem submenu (PD-072)
● Serviços               /services        catálogo com Solicitar (PD-073)
● Administração          abre e fecha
  ○ Integrações          /integrations    Mídia · E-commerce (adicional) · CRM (adicional) (PD-074)
  ○ Configurações        /settings
```
- **E-commerce** vira o dashboard E-commerce: `/commerce` fica, fora do menu, com "Dashboards › E-commerce" no topo; acende Dashboards.
- **CRM** vira conector (Integrações › CRM) e a visão e o dashboard Vendas (PD-069). `/crm` leva a Integrações › CRM.
- **Programação** sai: `/routines` leva a Relatórios (PD-066). **Ferramentas** e **Playbooks** saem do submenu: `/tools`, `/playbooks` e `/playbooks/:id` levam à galeria de Processos.
- Área em breve (Análise competitiva · Monitor de GEO): o mesmo `SoonArea` (contrato 17). **GEO** entra na exceção de siglas do PD-023 (nome do mercado: Generative Engine Optimization).
- Atalhos: `g p` sai (Programação); `g r` Relatórios, `g d` Dashboards, `g m` Metas seguem; a paleta segue o menu.

Why:
Revisão do protótipo com o usuário (call de 24/09, `docs/source/revisao-2026-09-24.md` itens 16, 19, 21, 22, 32). Q50 A (2026-09-26). "A gente combinou que vai tirar, deixar mais a nível de conector e colocar dois negócios: análise competitiva e GEO": E-commerce e CRM passam a ser o que se liga (conector, adicional) e o que se vê (visões e dashboards), e o lugar deles no menu fica com as duas áreas que faltam na V1 e precisam aparecer mesmo antes de funcionar.

Impacts:
PD-044 · PD-009 (Superseded) · PD-007 · PD-023 · PD-025 (notas) · information-architecture.md · screen-contracts.md (03 · 10 · 10.1 · 13 · 16 · 17 · 19 · inventário) · v1-scope.md · journeys.md · CLAUDE.md · PRODUCT.md · DESIGN.md (Navigation) · `nav.ts` · `router.tsx` · `command-menu.tsx` · `shortcuts.ts` · `mocks/companies.ts` (`pathForSwitch`) · `features/competitors` · `features/geo`

PRD: diverge do menu consolidado (C31).

> 2026-10-16 — PD-087: Análise competitiva e Monitor de GEO saem de "em breve" e abrem em Beta, com dados de exemplo e a faixa "Beta · dados de exemplo para você conhecer a área."; o menu e a paleta mostram "beta" nos dois; o `SoonArea` sai. O resto do menu não muda.

---

## PD-066 — Relatórios absorvem a Programação: relatório e resumo da IA na mesma lista e na mesma agenda

Status: Accepted
Date: 2026-09-26
Substitui PD-027 (Rotinas como sub-área). Revê PD-052 (a agenda segue opcional).

Decision:
```
Relatórios   um lugar para o que é enviado ou guardado com agenda
  Relatório        números montados do dado, por modelo ou a partir de um dashboard; não gasta crédito (PD-057)
  Resumo da IA     a antiga rotina: instrução · quem escreve (Perguntar à IA ou agente) · frequência; gasta o custo de
                   quem escreve, como antes (PD-027 nota PD-057)
lista        Agendados (os dois tipos, marcados) · Salvos · Histórico (execuções dos dois)
criar        "Novo relatório" (assistente de 3 passos) · "Novo resumo da IA" (diálogo de um passo)
entrega      No aplicativo · E-mail · WhatsApp (número com DDD); "Só no histórico" no resumo
período      no passo 1: Hoje · Ontem · Últimos 7 dias · Mês atual · Mês anterior · Personalizado (calendário)
modelo novo  "Resumo do dia": investimento do dia e resultado (conversões ou leads), curto, para WhatsApp
dashboard    "Enviar como relatório" no dashboard abre o assistente com o nome, o escopo e as seções dele (PD-070)
rotas        /routines e ?leitura= levam a /reports (?resumo=); ?nova=1 abre o Novo resumo da IA
```
Resumo da IA não altera campanha (PD-027 segue nisso).

Why:
Call de 24/09 (itens 15–17): "a programação em relatório tá redundante… deixar como feature de dentro de relatórios"; relatório é estático e objetivo, enviado por e-mail ou WhatsApp. Q51 A (2026-09-26). O que a rotina tinha de diferente (a IA escreve, gasta crédito) vira o tipo do item, não uma área.

Impacts:
PD-027 (Superseded) · PD-052 · PD-037 (o sino abre /reports?resumo=) · PD-057 (nota) · screen-contracts.md (08 · 13 · 15) · information-architecture.md · journeys.md · v1-scope.md · `features/reports/*` · `features/routines/*` · `app/routines.tsx` · `app/notifications.tsx` · `command-menu.tsx` · `mocks/misc.ts`

> 2026-10-16 — PD-092: relatório e resumo da IA rodam no servidor, com a agenda no banco (o Supabase Cron chama a API a cada 15 minutos) e o retrato de cada execução no histórico; a entrega é no aplicativo e por e-mail (Resend), quando configurado; o WhatsApp passa a "Em breve", sem provedor.


> 2026-10-16 (PD-092, implementação): os resumos da IA ficam numa aba própria, "Resumos da IA", ao lado de Agendados, Salvos e Histórico (o resumo tem custo e quem escreve; misturado aos relatórios, a lista escondia isso). O período só tem dias fechados ("Hoje" sai: o dado do dia é parcial e o retrato do histórico ficaria errado). O resumo é escrito pelo Copiloto do Perguntar à IA; escolher um agente do Marketing OS fica para depois. `/routines` sem parâmetro abre a aba Resumos da IA.
---

## PD-067 — Início: a pessoa escolhe as visões; Geração de demanda é a padrão; tendência e ritmo em toda visão

Status: Accepted
Date: 2026-09-26
Substitui PD-029. Revê PD-040 (visões por empresa) e PD-051 (personalização).

Decision:
```
visões        Geração de demanda (padrão em toda empresa) · Marketing · Vendas · E-commerce
escolha       "Personalizar" no Início: quais visões aparecem e qual abre primeiro; da pessoa (PD-042), valendo nas
              empresas onde a visão existe
por padrão    Geração de demanda · Marketing · Vendas · E-commerce (só com loja)
sem conector  a visão aparece em Personalizar com "precisa de CRM (adicional)" ou "precisa de loja (adicional)";
              escolhida, a aba mostra o que ela lê e Conectar (PD-074). Vendas sem CRM: funil desenhado e "Conecte o CRM"
primeira      a frase do topo é o ritmo contra o plano ("R$ 42.000 de R$ 45.000 no dia 19; no ritmo atual, R$ 66.300
leitura       no fim do mês") e o destaque traz a projeção até o dia 30 (PD-054)

Geração de    destaque: conversões ou leads (+ custo)   cartões: CPA/CPL · Taxa de conversão · Investimento · MQL (PD-069)
demanda       painel "De onde vem": pago e orgânico, por plataforma e canal
Marketing     destaque: sessões (+ visualizações de página)   cartões: Tempo médio de sessão · Seguidores (Instagram, pela
              conexão da Meta) · Impressões · CTR · Frequência · Investimento   painel: tráfego por canal
Vendas        destaque: vendas do CRM (+ custo por venda)   cartões: Reuniões · Custo por reunião · Custo por venda · Taxa
              de lead para venda   painel: funil Leads → MQL → Reuniões → Vendas (PD-069)
E-commerce    destaque: receita (+ investimento)   cartões: ROAS · Pedidos · Ticket médio · Taxa de conversão
              painel: 5 produtos que mais vendem e produtos com oportunidade
```
Cohort de vendas fica numa tela de detalhe, não no Início.

Why:
Call de 24/09 (itens 1, 4–9): "a visão padrão é só demanda"; "a ideia é que ele personalize a experiência: sou do marketing, só quero ver marketing"; "a primeira coisa que o cara olha é se está tudo bem: gastei 3 mil, era para ter gasto 15"; "sempre tem que ter a tendência". Q52 A (nome neutro: na Norte o resultado é conversão), Q53 A, Q66 A (2026-09-26). O Início segue sendo centro de comando (PD-001): a pessoa escolhe entre visões prontas, não monta blocos.

Impacts:
PD-029 (Superseded) · PD-040 · PD-051 · PD-047 (notas) · screen-contracts.md (01) · PRODUCT.md · DESIGN.md · `home-data.ts` · `home-screen.tsx` · `home-dashboard.tsx` · `mocks/seed.ts` (KPIs novos e painéis por visão) · `mocks/companies.ts` (`defaultView`) · `lib/persist.ts` (`home:visoes` da pessoa)

---

## PD-068 — Início: um bloco de Insights (Precisa de ação · Pode melhorar · Indo bem)

Status: Accepted
Date: 2026-09-26
Substitui a parte de blocos da PD-051. Revê PD-047 (ordem no celular).

Decision:
```
Insights · N   um cartão, três grupos, na ordem:
  Precisa de ação   achados abertos que pedem ação (fila viva, até 3) · Investigar → achado · Ver todos → Achados
  Pode melhorar     oportunidades e leituras do mês com espaço de melhora (CTR baixo, criativo cansado, página que
                    perde o formulário), com o dado e a recomendação
  Indo bem          leituras do mês que vão bem ("Receita +12%", "Leads +27% na Pesquisa"), com o dado
fora do bloco  Em acompanhamento (PD-031), ao lado
sai            "O que mudou" e "Oportunidades" como blocos: cada leitura entra no grupo dela; a que repete um achado
               aberto não aparece duas vezes
celular        destaque → Insights → cartões → painel da visão → Em acompanhamento
```
Evidência compacta ("dado: …", PD-016) e uma atribuição de IA no bloco (PD-046).

Why:
Call de 24/09 (item 3): "é uma coisa só: insights, pontos de melhoria, onde você está mandando bem, o que pode melhorar". Q54 A (2026-09-26). "O que mudou" e "Precisa de ação" diziam a mesma coisa duas vezes (o CPA +21% e o estouro do orçamento apareciam nos dois).

Impacts:
PD-051 · PD-047 (notas) · screen-contracts.md (01) · DESIGN.md · `home-dashboard.tsx` · `mocks/seed.ts` (`changes` com tom e achado correspondente)

> 2026-10-01 — PD-084: na empresa real, Pode melhorar e Indo bem vêm da IA, uma vez por dia, com o dado da Meta Ads; Precisa de ação segue sendo os achados abertos.
> 2026-10-20 — PD-136: os três grupos viram colunas com cor (vermelho, amarelo, verde) e cada item, um cartão clicável com destino, inclusive o da conta inteira.

---

## PD-069 — MQL por critério da empresa; Vendas com CRM de exemplo na Clínica Aurora

Status: Accepted · o CRM de exemplo da Clínica Aurora Superseded by PD-087
Date: 2026-09-26
Revê v1-scope (CRM na V2) e PD-060 (a ordem das fontes reais não muda).

Decision:
```
MQL           só existe com critério definido pela empresa: Configurações › Contexto da empresa › "Lead qualificado
              (MQL)": de onde vem (formulário do site · CRM) e a regra em uma frase
              Clínica Aurora: formulário, "escolheu o tratamento e a unidade" → 290 de 465 leads (62%)
              Norte: sem critério → cartão "MQL · Defina o que é um lead qualificado" → Configurações
              critério novo: salvo, e o número conta a partir do próximo lead (sem inventar histórico)
CRM           conector em Integrações › CRM (adicional): RD Station CRM · HubSpot · Pipedrive, uma conta por empresa
              Clínica Aurora: RD Station CRM conectado; funil de setembro 465 leads → 290 MQL → 140 avaliações
              agendadas (reuniões) → 38 tratamentos fechados (vendas); custo por reunião R$ 133 · por venda R$ 489
              Norte: sem CRM; conectar = primeira sincronização (PD-043), sem número
onde aparece  Início › Vendas (PD-067) · Dashboards › Vendas (PD-070) · Metas (métricas do funil, benchmark do segmento
              enquanto não há histórico · PD-071)
não muda      a primeira fonte real segue Meta Ads (PD-060); o CRM real entra depois, com contrato próprio
```

Why:
Call de 24/09 (itens 2 e 5): "se ele tiver algum critério de qualificação… se for no formulário, beleza; se não, vai ter que ter outra coisa integrada"; Vendas = "quanto demanda, quanto foi qualificado, reunião, venda" e o custo de cada etapa. Q55 A e Q56 A (2026-09-26). A clínica já vive de lead e de avaliação: é onde o funil de vendas conta uma história real.

Impacts:
v1-scope.md · PD-040 (nota) · screen-contracts.md (01 · 12 · 14 · 16 · 07) · information-architecture.md (hierarquia) · `mocks/accounts.ts` · `app/connections.tsx` · `lib/sources.ts` · `integrations-screen.tsx` · `settings-screen.tsx` (contexto) · `mocks/seed.ts` · `mocks/crm.ts`

> 2026-10-16 — PD-095: sem CRM nem formulário conectados, o MQL aparece "Em breve" em Configurações › Contexto da empresa, sem número; a regra de só contar MQL com critério da empresa fica para quando houver fonte. O CRM de exemplo sai com a Clínica Aurora (PD-087); RD Station CRM, HubSpot e Pipedrive aparecem "Em breve" em Integrações.

---

## PD-070 — Dashboards: mais predefinidos, criar por prompt, compartilhar por link, enviar como relatório

Status: Accepted · linha "compartilhar" Superseded by PD-091
Date: 2026-09-26
Revê PD-003 (sem construtor livre segue; a IA monta com peças prontas) e a nota Q45 A do PD-044.

Decision:
```
predefinido     cada linha diz o que mostra e para quem serve ("Para quem acompanha a verba da mídia") e as fontes
lista           Marketing · Geração de demanda · Mídia paga · E-commerce (com loja) abrem os exploradores, como antes;
                novos, montados com as peças da biblioteca: Meta Ads vs Google Ads · Pago vs orgânico · Campanhas que
                vendem (com loja) ou Campanhas que convertem · Criativos · Produtos que mais vendem (com loja) · Vendas (CRM)
criar           "Criar dashboard": a pessoa descreve em texto, a IA escolhe as peças da biblioteca (números, barras, série
                do mês, tabela, divisão, funil) e mostra a prévia; Salvar guarda em Personalizados (da empresa)
                custa 5 créditos por dashboard gerado (régua "análise" da PD-058); refazer gasta de novo; sem saldo não roda
                conversa em AI Elements sobre o ScriptedTransport (ADR-001), carregada ao abrir
compartilhar    link só de leitura: página sem menu, com a marca, a empresa, o período e "dados até"; o link carrega o
                dashboard; qualquer um com o link vê; parar de compartilhar invalida o link neste navegador
relatório       "Enviar como relatório" em qualquer dashboard → Relatórios com o dashboard como escopo (PD-066)
fora            arrastar e soltar, editar peça por peça (pedir de novo à IA muda o dashboard) · convite por e-mail
```

Why:
Call de 24/09 (itens 11–14): "é melhor deixar o cara dar um prompt em vez de montar na mão", "pré-definidos: o que esse relatório faz, pra quem é útil", "isso aqui pode ser compartilhado: um HTMLzinho que a outra pessoa vai lá e vê", "a galera adora criativos"; o relatório é o dashboard enviado. Q57 A · Q58 A · Q59 A (2026-09-26). Dashboards é "o principal do produto" (17:17).

Impacts:
PD-003 · PD-044 (notas) · PD-057 (custo novo) · C9 · v1-scope.md · screen-contracts.md (16 · novas 16.1 Dashboard · 16.2 Criar dashboard · 16.3 Dashboard compartilhado) · information-architecture.md · `features/dashboards/*` · `mocks/dashboards.ts` · `mocks/credits.ts` · `app/dashboards.tsx` · `router.tsx` · `mocks/companies.ts` (a página compartilhada lê a empresa do link)

> 2026-10-16 — PD-091: os predefinidos são calculados da Meta Ads (os de outra fonte mostram o conector que falta, sem número); criar por prompt usa a IA do servidor, com imagem, e os 5 créditos são debitados antes de a prévia aparecer; os salvos ficam no banco, da empresa; o link passa a ter token revogável e mostra o dashboard vivo no período móvel escolhido, no lugar do link que carregava o dashboard e se invalidava só no navegador; o `ScriptedTransport` sai.

---

## PD-071 — Metas com benchmark: do segmento enquanto não há histórico, do próprio histórico depois

Status: Accepted · linha "sem histórico" (referência do segmento) Superseded by PD-087
Date: 2026-09-26

Decision:
```
onde          Metas: "Sem meta" lista as métricas do Início sem meta, cada uma com a sugestão e Usar ou Definir;
              no diálogo de meta, a sugestão da métrica escolhida com Usar
sugestão      com histórico (mês fechado da mesma fonte): "pelo seu histórico" = agosto com 5% de melhora
              sem histórico (fonte nova, CRM do mês, MQL): "referência do segmento" (Vestuário · Odontologia), faixa e mediana
métricas      conversão e custo: taxa de conversão · CPA/CPL · CTR · CPM · ROAS · custo por reunião · custo por venda ·
              taxa de lead para venda; nunca investimento, orçamento, receita ou volume
chamada       "Defina sua meta ou use o benchmark"
honestidade   referência do segmento é estimativa de mercado, marcada assim, com a data da base
```

Why:
Call de 24/09 (item 18): "o cara está começando agora e não sabe o que é bom ou ruim"; "se não tiver meta, vai rodar e no mês seguinte a gente sugere a partir dos resultados dele"; "não meta de investimento, mais de conversão". Q60 C (2026-09-26).

Impacts:
PD-054 (nota) · PD-020 (no change) · screen-contracts.md (07) · `goals-screen.tsx` · `mocks/benchmarks.ts`

> 2026-10-16 — PD-087: a referência do segmento sai, porque era estimativa sem base de dado; a sugestão vem só do histórico (o mês passado, 5% melhor; orçamento igual) e, sem histórico, a métrica fica sem sugestão.

---

## PD-072 — Processos é uma galeria de documentos para baixar

Status: Accepted
Date: 2026-09-26
Substitui PD-050. Revê PD-056 ("Para aprofundar" aponta o documento ou a formação).

Decision:
```
/processes    galeria única, busca e filtro por categoria: Playbooks · Modelos · Planilhas · Ferramentas · Cargos
item          título · para que serve · formato (DOCX · XLSX · PDF) · tamanho · Baixar
arquivos      documentos de verdade com a marca The Growth, em `public/materiais/`, trocáveis pelos definitivos
              os seis playbooks viram documento (objetivo, quando usar, etapas e checklist no próprio arquivo)
              + descrição de cargos de marketing · 150 ferramentas de marketing · modelo de organograma · modelo de
              relatório mensal · plano de mídia mensal · planejamento de verba · controle de UTMs · briefing de campanha
sai           playbook com etapas, checklist e progresso por empresa (/playbooks/:id leva à galeria, com o item aberto)
materiais     os materiais das Formações são os mesmos arquivos (sem `.md` gerado na hora)
```
Baixados ficam marcados, da pessoa (PD-042).

Why:
Call de 24/09 (item 21): "pra mim é só um canto que ele baixa as coisas"; "a ideia era ele baixar um doc"; "deixar tudo junto, com filtros: playbooks, ferramentas, pode ter outras categorias"; o `.md` baixado "não era isso". Q61 A e Q62 A (2026-09-26).

Impacts:
PD-050 (Superseded) · PD-056 · PD-035 (notas) · screen-contracts.md (10 · 10.1 · 09.1 · 09.2 · 05) · information-architecture.md · v1-scope.md · jobs-to-be-done.md · `features/processes/*` · `app/playbooks.tsx` (sai) · `mocks/playbooks.ts` → `mocks/materials.ts` · `features/learn/*` · `mocks/ask.ts` · `features/agents/*` · `lib/persist.ts`

> 2026-10-16 — PD-094: os documentos de `public/materiais` são conteúdo do produto, com o catálogo em `src/content/materiais.ts`; o "baixado" é da pessoa, no banco, e conta as vezes. Busca, categoria e `?item=` seguem na URL.

> 2026-10-20 — PD-157: cada documento vira um POP de 5 a 8 páginas; saem o calendário comercial e o modelo de relatório mensal; a descrição de cargos vira um documento por cargo.

---

## PD-073 — Serviços é um catálogo com Solicitar

Status: Accepted
Date: 2026-09-26
Revê PD-007 e PD-044 (Serviços deixa de ser área em breve).

Decision:
```
/services     catálogo do grupo The Growth, filtro Agência · Consultoria
serviço       nome · o que entrega · prazo · formato (projeto ou mensal) · "sob proposta" · Solicitar
solicitar     diálogo: o que precisa (texto) · melhor contato · Enviar → "Pedido enviado. A equipe responde em até
              1 dia útil." · pedidos ficam listados na tela (da empresa)
catálogo      Implantação de rastreamento · Auditoria de contas de mídia · Gestão de mídia paga · Otimização de página
              de destino · Implantação de CRM · Diagnóstico de funil (agência) · Consultoria mensal de growth · Mentoria
              do time de marketing (consultoria)
```
Serviços de exemplo até a lista definitiva; sem preço.

Why:
Call de 24/09 (item 22): "o serviço, a mesma coisa, vai ser um catálogo: o cara vê e contrata". Q63 A (2026-09-26).

Impacts:
PD-007 · PD-044 (notas) · screen-contracts.md (17 · nova 19 Serviços) · information-architecture.md · v1-scope.md · `features/services/*` · `mocks/services.ts`

> 2026-10-16 — PD-094: o catálogo sai dos mocks para `src/content/servicos.ts`; Solicitar grava o pedido da empresa no banco (um em análise por serviço), o servidor confere o serviço no catálogo e avisa o time por e-mail; "Seus pedidos" mostra o andamento (Em análise · Proposta enviada · Fechado · Cancelado), e cada mudança avisa quem pediu no sino.

---

## PD-074 — Cobrança por conector: E-commerce e CRM são adicionais

Status: Accepted
Date: 2026-09-26
Revê PD-053 (o plano do seed segue Performance até haver preço).

Decision:
```
modelo        cobra-se pela necessidade, pelos conectores, não pelo número de dashboards: plano Marketing = Meta Ads,
              Google Ads e GA4; plano Vendas = + CRM; E-commerce e CRM também como adicional
na interface  "adicional" onde o conector ou o que depende dele aparece: Integrações (categorias E-commerce e CRM),
              Personalizar do Início, visões e dashboards sem o conector ("precisa de CRM, adicional")
não muda      aba Plano (Performance, limites do PRD) e créditos (PD-057 · PD-059) até haver preço dos planos novos
```

Why:
Call de 24/09 (item 20): "não é por número de dashboards, é por necessidade… o conector é desenvolvido; se ele quiser comprar outro conector, pronto". Q65 A (2026-09-26).

Impacts:
PD-053 (nota) · C15 · C22 · v1-scope.md · screen-contracts.md (14 · 01 · 16) · `integrations-screen.tsx` · `home-dashboard.tsx` · `dashboards-screen.tsx`

---

## PD-061 — Marketing OS: conversar sobre a entrega custa 1 crédito; entregar de novo tem preço no gesto

Status: Accepted · linha "depois dela" (toda mensagem custa 1) Superseded by PD-063
Date: 2026-09-24

Decision:
```
princípio         toda ação que gasta crédito mostra o preço no próprio gesto (sugestão, botão), não só no rodapé
primeira entrega  o custo do agente (PD-057 · PD-058), só num gesto com o preço: escrever para o agente não gasta,
                  ele diz o que vai fazer e o botão "Gerar plano · 8 créditos" gera; a sugestão que mostra o preço gera
                  direto (sem a entidade que o agente pede, a sugestão só monta o pedido)
depois dela       a mensagem sobre a entrega ("Qual o CPA da Meta Ads?", "O que é dado e o que é hipótese aqui?")
                  é respondida na conversa, sem refazer o documento, e custa 1 crédito, como no Perguntar à IA
entregar de novo  só pela ação "Gerar de novo · N créditos"; pedido de ajuste ("em 5 slides", "tom mais formal")
                  vira essa ação com o ajuste; o ícone "Refazer" (custo escondido) sai, e "Gerar de novo" fica na última
                  entrega
não gasta         pergunta de esclarecimento do agente, resposta bloqueada (plano, loja, fonte, saldo) e aprovação
proposta          recusada não volta igual: a alternativa é outra (ex.: manter o Google Ads e reduzir só o ritmo
                  diário da Meta Ads)
```

Why:
Crítica de 2026-09-24 (`.impeccable/critique/2026-09-24T02-44-00Z__src-features-agents.md`, P1): toda mensagem depois de uma entrega refazia o documento e cobrava de 8 a 15 créditos sem aviso no gesto ("Qual o CPA da Meta Ads?" devolvia o mesmo plano e gastava 8; "Propor outra divisão", depois de recusar, devolvia a mesma proposta e gastava 8). Decisões do usuário (2026-09-24): a pergunta depois da entrega "responde, 1 crédito", e o crédito na conversa é a primeira correção; a primeira entrega é cobrada "só no botão" (escrever não gasta; a sugestão com preço gera direto).

Impacts:
PD-058 (linha Créditos Superseded) · PD-057 (nota) · screen-contracts.md (06.1) · journeys.md (J5) · v1-scope.md · CLAUDE.md · PRODUCT.md · `mocks/credits.ts` · `features/agents/runtime/respond.ts` · `features/agents/agent-chat-screen.tsx`


> 2026-10-16 (PD-090, implementação): as sugestões da conversa vazia não mostram preço e só mandam o pedido; o agente lê o dado e responde com o botão "Gerar plano · N créditos", que é o gesto com o preço (o princípio segue: só gasta o que mostra o preço). A proposta recusada volta ao modelo como "a pessoa recusou" no histórico da conversa, e o pedido seguinte traz outra divisão, não a mesma.
---

## PD-062 — Achado: decisão que não mexe no número da regra não encerra o achado

Status: Accepted
Date: 2026-09-26
Complementa PD-031 (decisão registrada vira acompanhamento) e PD-058 (a proposta do agente é registrada na prévia do achado).

Decision:
```
regra          registrar uma decisão só passa o achado a Decidido (acompanhamento com verificação · PD-031) quando
               ela mexe no número que a regra lê. Mover verba entre plataformas não muda o total do mês: no achado
               de estouro (B1) a decisão entra no histórico e o achado segue aberto até o total caber no orçamento
na prévia      a proposta do agente mostra o Fechamento do mês, igual antes e depois de mover, e diz que o achado
               segue aberto; o efeito estimado vem com faixa, como toda projeção (PD-034)
uma vez        a proposta é registrada uma vez só: a faixa "sem decisão" sai, a prévia não reabre pela conversa nem
               pelo histórico do navegador, e o cartão da conversa diz "Decisão registrada no histórico do achado"
               com "Ver no achado"; "Desfazer" tira o registro enquanto a nota estiver na tela
não muda       o ajuste de ritmo do próprio achado (PD-038), que muda o fechamento, segue registrando como Decidido
```

Why:
Crítica de 2026-09-24 (`.impeccable/critique/2026-09-24T17-29-44Z__src-features-agents.md`, P1): registrar a proposta de mover R$ 4.200 da Meta Ads para o Google Ads dava o achado de estouro (R$ 66.300 projetados para um orçamento de R$ 45.000) como decidido, sem mudar o total, e "Abrir a prévia" registrava a mesma proposta de novo. Resposta do usuário (2026-09-26): "Não, fica no histórico"; o achado segue aberto até o total caber no orçamento.

Impacts:
PD-031 (nota) · PD-058 (no change: registrar segue sendo na prévia do achado, com a origem) · screen-contracts.md (04.1 · 06.1) · journeys.md (J5) · `app/triage.tsx` e `app/triage-context.ts` (`recordProposal`, `undoProposal`, `proposalOf`) · `features/intelligence/insight-detail-screen.tsx` · `features/intelligence/components/action-preview.tsx` · `lib/adjust-impact.ts` (`monthClose`, faixa na redistribuição) · `features/agents/agent-chat-screen.tsx`

---

## PD-063 — Marketing OS: depois da entrega, só a resposta com dado gasta

Status: Accepted · "O Perguntar à IA segue cobrando cada resposta" Superseded by PD-064
Date: 2026-09-26
Substitui a linha "depois dela" da PD-061, em que toda mensagem depois da entrega custava 1 crédito.

Decision:
```
gasta 1       a resposta com dado, sobre a própria entrega ("O que é dado e o que é hipótese aqui?") ou das fontes
              ("Qual o CPA da Meta Ads?"), como no Perguntar à IA
não gasta     agradecimento ou confirmação ("Obrigado!"), pergunta que as fontes não respondem ("Não encontrei esse
              dado") e pedido de ajuste escrito, que vira "Gerar de novo com o ajuste · N créditos" e cobra no gesto
sem saldo     a pergunta com dado não é respondida; o que não gasta segue respondendo
onde aparece  dica do campo ("Cada resposta com dado custa 1 crédito e não refaz a entrega."), "Como trabalha" e
              Quanto custa, em Créditos de IA
```

Why:
Crítica de 2026-09-24 (25/40, pergunta 2): "Obrigado!" custava 1 crédito e recebia "Não encontrei esse dado", e o ajuste escrito custava 1 + 8 enquanto o mesmo ajuste pelo chip custava 8. Resposta do usuário (2026-09-26): "Só resposta com dado". O Perguntar à IA segue cobrando cada resposta (PD-057).

Impacts:
PD-061 (linha "depois dela" Superseded) · PD-057 (nota) · screen-contracts.md (06.1 · 12) · journeys.md (J5) · PRODUCT.md · CLAUDE.md · `features/agents/runtime/respond.ts` · `features/agents/agent-chat-screen.tsx` · `features/agents/components/agent-about.tsx` · `features/settings/credits-section.tsx` · `mocks/ask.ts` (`semDado`)

---

## PD-064 — Perguntar à IA: a resposta sem dado não gasta

Status: Accepted
Date: 2026-09-26
Leva a regra da PD-063 ao Perguntar à IA. Substitui, na PD-057, o crédito gasto no envio de cada pergunta.

Decision:
```
gasta 1       a resposta com dado, cobrada quando ela chega (antes era no envio da pergunta)
não gasta     a resposta que não acha o dado nas fontes ("Não encontrei esse dado") e a resposta interrompida antes
              do dado
sem saldo     a pergunta não sai, como antes: a resposta pode ter dado
onde aparece  Quanto custa ("1 crédito por resposta com dado; sem o dado nas fontes, não gasta") e o histórico de
              Créditos de IA, que registra só a resposta cobrada
```

Why:
Resposta do usuário (2026-09-26, "A") à pergunta que a PD-063 deixou: o Perguntar à IA cobrava "Não encontrei esse dado" e o Marketing OS não. As duas conversas passam a ter a mesma regra.

Impacts:
PD-057 (nota) · PD-063 (linha do Perguntar à IA Superseded) · screen-contracts.md (05 · 12) · PRODUCT.md · CLAUDE.md · `components/shell/ask-panel.tsx` (cobrança no fim da resposta) · `components/shell/ask-conversation.tsx` · `features/settings/credits-section.tsx`

> 2026-10-01 — PD-084: na empresa real a cobrança é do servidor, quando a resposta com dado chega; a resposta interrompida antes dela não gasta.

---

## PD-075 — E-commerce ganha Produtos, Clientes e Auditoria

Status: Accepted
Date: 2026-09-28
Estende PD-051 (funil da loja) e PD-065 (E-commerce é um dos Dashboards). Só vale para empresa com loja (PD-040).

Decision:
```
abas          Dashboards › E-commerce: Visão geral (o Explorador) · Produtos · Clientes · Auditoria        Q67 A
Visão geral   + Cliques no WhatsApp na faixa (evento do GA4, loja inteira; sai com filtro)                  Q71 A
              + funil por categoria no Funil da loja (taxa por etapa, Δ vs anterior, destaque ≥ 20%)       item 24
Produtos      mais vendidos | mais abandonados (foi ao carrinho e não comprou) numa tabela só              Q68 A
              + Sem estoque, com visita: esgotado (produto ou tamanho) que segue recebendo sessões,
                pelo status da loja e o GA4; o ERP fica para depois (PD-006)
Clientes      da loja, pelos pedidos por cliente: base (compra em 12 meses) e crescimento, novos no mês,   Q69 A
              recompra, tempo entre compras e 5 grupos RFV (Campeões · Fiéis · Novos · Em risco · Parados);
              o CRM não entra nesta aba
Auditoria     verificações da loja com Ok · Problema · Não medido; cada problema é um achado em Achados   Q70 A
              (regras Q3 · Q4 · C7 de detection-rules.md), e a verificação mostra o estado do achado
WhatsApp      sem o evento, "não medido" e a Auditoria aponta o problema                                   Q71 A
```

Why:
Call de 24/09, itens 24–29: funil por categoria, tabela de mais vendidos e abandonados, cliques no WhatsApp, estoque visto e não adicionado, base de clientes e RFV, auditoria da loja "no molde da auditoria de campanhas". O produto não tinha auditoria de campanhas pronta para servir de molde; o molde usado é o do achado (regra, evidência, recomendação). Q67–Q71 A (2026-09-28).

Impacts:
PD-051 (nota) · detection-rules.md (Q4 · C7 · Q3) · information-architecture.md · v1-scope.md · screen-contracts.md (03) · `commerce-screen.tsx` · `products-tab-screen.tsx` · `customers-tab-screen.tsx` · `audit-tab-screen.tsx` · `mocks/commerce.ts` · `mocks/intelligence.ts`

---

## PD-076 — Design system de referência: Geist, pelo estilo Vega do shadcn

Status: Accepted
Date: 2026-09-29
Substitui o estilo Rhea da PD-021. Revê a forma da PD-024 (controles deixam de ser pílula) e o uso das cores da PD-045 (o navy vira o primário; o texto vira tinta).

Decision:
```
referência   Geist (Vercel), executado pelo estilo Vega do shadcn (`components.json` › base-vega); Base UI · Lucide ·
             CSS variables seguem; `src/components/ui/*` regenerado pela CLI, sem sistema paralelo
botão        32px (sm) nas telas · 36px (default) em formulário e diálogo · raio 6px
             primário navy sólido · secundário outline (papel + hairline) · terciário ghost
             sem ícone decorativo à esquerda; ícone só com estado ou função (✓ salvo · ★ · play · voltar · ⋯ · chevron)
cor          texto em tinta #0F1B2D · navy #023759 no primário, na sidebar e no destaque · cobalto só como sinal:
             link (#1D4ED8), foco, seleção e série atual · neutros frios: canvas #F7F8FA · muted #F1F3F5 ·
             hairline #E5E8EC · limite de campo #8A94A3 (3,07:1)
tipo         Inter em tudo, títulos de seção em 600 · Sora só no h1 da tela (24px) e no valor de KPI, com o espaço
             entre palavras reposto (colava: "Precisadeação")
forma        controle 6px · cartão e diálogo 11px (o `rounded-xl` do Vega) · pílula só em status de exceção
ícone        sem ladrilho de ícone em item de lista · sem ✨ em ação de IA · sem linha do tempo com ícone
conversa     a conversa é a página: barra de 48px com o caminho e o nome (h1); vazia, o agente e o campo no centro e as
             sugestões em linhas com o preço à direita; com mensagens, coluna de 720px sem cartão e campo no pé;
             "Como trabalha" numa gaveta ("Sobre o agente")
catálogo     Marketing OS em lista mestre-detalhe (nome · o que resolve · custo) no lugar da grade de cartões com ícone
```

Why:
Decisão do usuário (2026-09-29): "tá com muito AI slop ainda, principalmente nos ícones, nos botões feiosos e na hierarquia… entro numa tela de chat que o principal não é um chat… pega um design system bom por aí". Na rodada A/B/C escolheu Geist, a conversa com o chat primeiro (layout A), o primário navy e o escopo global. O Geist é a origem do shadcn e do AI Elements que o produto já usa: a troca sai pela CLI, sem design system paralelo. A revisão nas telas reais mostrou pílula de 28px em todo controle, ✨ em "Criar dashboard" e "Perguntar à IA", ladrilho de ícone nos 21 agentes, a conversa do agente num cartão vazio com "Como trabalha" do mesmo tamanho ao lado, e o Sora com tracking negativo colando as palavras dos títulos.

Impacts:
PD-021 (nota: estilo) · PD-024 (nota: forma) · PD-045 (nota: uso das cores) · PD-058 (nota: conversa e catálogo) · brand.md · screen-contracts.md (01 · 05 · 06 · 06.1) · information-architecture.md (no change) · journeys.md (no change) · DESIGN.md · `.impeccable/design.json` · PRODUCT.md · CLAUDE.md · `components.json` · `globals.css` · `src/components/ui/*` · `agent-chat-screen.tsx` · `agent-about.tsx` · `agents-screen.tsx` · `ask-conversation.tsx` · `app-header.tsx` · botões com ícone decorativo em `src/features/*`


> 2026-09-30 — PD-086: cor, fonte e raio passam a vir do design system da marca (modo claro, barra lateral no oceano, Geist e Poppins, raio 0,45rem). O resto desta decisão segue.

> 2026-10-20 — PD-140 e PD-141: a primeira tela de Agentes volta a ser grade de cartões, com arte própria por agente e o pedido no centro; a lista mestre-detalhe sai.

---

## PD-077 — Início sem anel de meta nos cartões

Status: Accepted
Date: 2026-09-29
Substitui a parte "ANEL (Início)" da PD-047. O resto da PD-047 segue (valor ÷ alvo, projeção nas cumulativas, régua de Metas, ordem no celular).

Decision:
```
cartão de métrica   rótulo · valor · Δ · status (marca + rótulo na cor) · distância ao alvo, ou projeção nas cumulativas
sai                 o anel à direita com a marca do status no centro
fica                o ícone do cartão de destaque (sem ladrilho, PD-076)
```

Why:
Decisão do usuário (2026-09-29), depois da troca para o Geist (PD-076): "B, tira o anel". Na rodada ele escolheu tirar só o anel (B), e não os dois (C). O status já estava dito duas vezes no cartão: na marca com o rótulo ("✕ acima do teto") e na distância ("+R$ 5 · meta R$ 45"). O anel era a terceira.

Impacts:
PD-047 (nota) · screen-contracts.md (01) · DESIGN.md (Metric Card · Goal Ruler) · `.impeccable/design.json` (no change) · `home-dashboard.tsx` · `goal-ring.tsx` (removido)

---

## PD-078 — Quem gerencia o espaço de trabalho é quem o criou

Status: Accepted
Date: 2026-09-29
Completa PD-053 (perfis por empresa) e PD-057 (o saldo é do espaço).

Decision:
```
gerencia        quem criou o espaço de trabalho: cria empresa (até o limite do plano; acima dele, o adicional),
                e depois troca de plano e compra créditos
Administrador   por empresa (PD-053): pessoas, convites, integrações e configurações daquela empresa
Membro          usa o que a empresa tem
um espaço       cada pessoa cria um espaço de trabalho, enquanto não há cobrança (PD-074); quem entra por
                convite usa o espaço de quem convidou
sem transferir  passar o espaço para outra pessoa fica fora da V1
```

Why:
Q72 A (2026-09-29). O perfil é por empresa, mas o plano e o saldo são do espaço: alguém precisa responder pelos dois. Na agência, o cliente convidado como Administrador da própria empresa não cria empresa nem compra crédito na conta da agência. A regra mora numa função do banco só (`interno.gere_espaco`) e já estava assim, provisória, desde a fundação.

Impacts:
`supabase/migrations/*_fundacao.sql` (comentário) · ADR-002 (Notas de implementação) · screen-contracts.md (12) · `settings-screen.tsx` (Espaço de trabalho) · open-questions.md (Q72 fechada)

---

## PD-079 — Conta na V1: e-mail e senha, telas de conta fora da shell

Status: Accepted
Date: 2026-09-29

Decision:
```
login          e-mail e senha pelo Supabase Auth (ADR-002 · Q47 A); sem Google nem outro provedor na V1   Q73 A
telas          Entrar · Criar conta · Recuperar senha (com Nova senha) · Aceitar convite, fora da shell    20 a 20.3
regras         e-mail confirmado antes do primeiro acesso; senha de 8+ caracteres com letra e número; a
               resposta nunca revela se um e-mail tem conta; sem sessão, toda rota do app vai a
               /entrar?voltar= e, depois de entrar, volta para lá
e-mail         confirmação, senha nova e convite em português, com o domínio do produto (ADR-002 · Q74 A)
sair           menu no cartão da pessoa, no rodapé da barra lateral
fora da V1     trocar a senha com a sessão aberta, sair de todos os aparelhos e excluir a conta (PRD § 8):
               Configurações, com contrato à parte
```

Why:
Q73 A (2026-09-29): o PRD § 8 pede cadastro por nome, e-mail e senha, validação de e-mail, recuperação e aceite dos termos; o login com Google acrescenta configuração e revisão no Google sem ser pedido. Contratos 20 a 20.3 validados pelo usuário no mesmo dia ("Contratos ok").

Impacts:
screen-contracts.md (20 · 20.1 · 20.2 · 20.3 · convenções) · information-architecture.md (rotas fora da shell) · journeys.md · `supabase/config.toml` · `supabase/templates/*` · `src/features/conta/*` · `src/app/conta.tsx` · `app-sidebar.tsx` (Sair) · `router.tsx` · open-questions.md (Q73 fechada)

---

## PD-080 — Depois do login: as empresas de exemplo ao lado da empresa da pessoa

Status: Superseded by PD-087
Date: 2026-09-29
Completa PD-040 e PD-041 (as duas empresas do seed) e PD-036 (o que fica guardado no navegador).

Decision:
```
seletor         Empresas do espaço de trabalho: as da pessoa, do banco, com o perfil em cada uma
                Exemplos: Norte e Clínica Aurora, com "Exemplo" na linha e o resumo de hoje (PD-041)
empresa real    sem fonte conectada, as telas de dado (Início, Dashboards, Desempenho, E-commerce, Achados,
                Metas, Relatórios e Marketing OS) mostram a lacuna de fonte da empresa, com Abrir Integrações;
                Perguntar à IA diz que não há dado para ler, sem gastar; o sino fica vazio
                Integrações: Meta Ads, Google Ads e GA4 "Em breve" até a conexão de verdade (PD-060, fase 2)
                Configurações: Espaço de trabalho, Usuários e perfis, Notificações e Plano; Contexto, IA externa,
                Créditos de IA e Dados de exemplo saem até terem dado de verdade
                Formações, Processos e Serviços: como hoje
exemplo         como hoje: o seed e o que a pessoa faz, guardado neste navegador (PD-036 · PD-042)
primeiro acesso a Configuração inicial é só o passo Empresa (nome, segmento, vendas ou leads) e leva à empresa
sem Supabase    o preview sem as variáveis do banco segue como hoje: sem login, só com os exemplos
```

Why:
Q75 A (2026-09-29). Quem entra vê o produto funcionando nos exemplos e a própria empresa sem número inventado: conta sem histórico nunca finge dado (PD-043). A empresa real fica honesta até a primeira sincronização da Meta Ads (fase 2 do ADR-002).

Impacts:
PD-041 (nota) · PD-036 (nota) · screen-contracts.md (convenções · 11 · 12 · 14) · information-architecture.md · `mocks/companies.ts` · `lib/persist.ts` · `company-menu.tsx` · `app-shell.tsx` · `app-sidebar.tsx` · `ask-panel.tsx` · `app/notifications.tsx` · `onboarding-screen.tsx` · `settings-screen.tsx` · `integrations-screen.tsx` · open-questions.md (Q75 fechada)

> 2026-09-30 — Fase 2: a Meta Ads sai de "Em breve" quando o deploy tem o app da Meta configurado. A lacuna das telas de dado passa a dizer o estado da fonte: nenhuma · importando o histórico da {conta} · sincronizada até {dia} · falhou · pediu nova autorização (com Reconectar Meta Ads) · desconectada, com o último dia. Google Ads, GA4, Loja e CRM seguem "Em breve".

> 2026-10-16 — PD-087: os exemplos saem do seletor e do app; sem as variáveis do banco, o deploy diz que a configuração está pendente, em vez de abrir sem login; o primeiro acesso leva a Comece por aqui; Contexto da empresa, Créditos de IA e a IA do espaço voltam a Configurações e Integrações com dado do banco; cada tela de dado cuida da própria lacuna, com o estado da fonte que já tinha.


---

## PD-081 — Meta Ads de verdade: 13 meses de histórico, sincronização diária e o resultado pelo evento agrupado

Status: Accepted · linha "frequência" Superseded by PD-082
Date: 2026-09-30
Completa PD-060 (Meta Ads primeiro) e PD-048 (vocabulário de resultado).

Decision:
```
histórico    a primeira sincronização importa 13 meses até ontem: cobre "vs mesmo período do ano anterior"
             num período de 30 dias
frequência   uma vez por dia, às 06h de Brasília, reimportando os últimos 28 dias (a Meta ainda corrige o
             dado nesse prazo) · Tentar agora quando falha · a primeira sincronização anda enquanto a tela está aberta
resultado    empresa de vendas: compras de todos os canais (`omni_purchase`), e a receita é o valor dessas compras
             empresa de leads: `lead` (formulário na Meta + site)
             os tipos que a Meta já agrupa nunca se somam ao grupo: contaria duas vezes
```

Why:
Q76 A · Q77 A · Q78 A (2026-09-30, "A em todas"). Treze meses dão a comparação anual que o seletor de período já oferece sem pesar a primeira sincronização (37 meses levariam cerca de 3 vezes mais, no limite de chamadas do nível inicial da Marketing API). Uma vez por dia cabe no plano atual da Vercel, sem custo; de hora em hora pede o Pro ou um agendador externo. O evento agrupado é o que o Gerenciador de Anúncios mostra como "Compras" e "Leads", então o número da The Growth bate com o que a pessoa vê na Meta. O banco guarda todos os tipos de ação por dia: trocar o evento depois não pede sincronizar de novo.

Impacts:
ADR-002 (Notas de implementação · fase 2) · open-questions.md (Q76 a Q78 fechadas) · PD-048 (nota) · PD-060 (nota) · `server/fontes/sincronizar.ts` (`HISTORICO_EM_MESES` · `HORA_DO_JOB_UTC`) · `vercel.json` (crons) · fase 3 (as telas da empresa real lendo as métricas)

> 2026-10-01 — PD-082: a sincronização passa a ser de hora em hora, pelo Supabase Cron, e o dia de hoje entra parcial (a primeira sincronização vai até hoje). Histórico de 13 meses e o evento que vira resultado não mudam.

---

## PD-082 — Pipeline no Supabase: sincronização de hora em hora, com o dia de hoje parcial

Status: Accepted
Date: 2026-10-01
Substitui a linha "frequência" da PD-081.

Decision:
```
banco        o Postgres do Supabase guarda o dado bruto (anúncio × dia, todos os tipos de ação) e as leituras das
             telas são funções SQL sobre ele; sem lake, sem ELT de terceiros, sem n8n no pipeline
agenda       o Supabase Cron (pg_cron + pg_net) chama o job da API no minuto 5 de cada hora; o endereço e o segredo
             ficam no Vault do Supabase; sai o cron da Vercel
rodada       de hora: os últimos 3 dias, até hoje (hoje parcial, atualizado a cada hora)
             revisão: uma vez por dia, os últimos 28 dias (a Meta corrige o dado até 28 dias depois)
             primeira: os 13 meses até hoje (PD-081), em janelas de 30 dias
na tela      fonte em dia diz "atualizada até 14:05 de hoje"; "Este mês" vai até hoje e "últimos 7 e 30 dias"
             terminam ontem, como no Gerenciador de Anúncios da Meta
depois       mais fontes (Google Ads, GA4, loja) ou dezenas de contas: um orquestrador de tarefas (Inngest ou
             Trigger.dev) sobre a mesma fila
```

Why:
Decisão do usuário (2026-10-01): pipeline "A, de hora em hora", depois de descartar um lake (trabalho e custo) e um ELT pronto. O Supabase já guarda o dado bruto e a fila; o extrator da API já cuida do login de cada cliente, das janelas, da retomada e das falhas, com testes. O Supabase Cron tira o limite de uma chamada por dia do plano gratuito da Vercel sem custo extra. Com a rodada de hora, o dia de hoje passa a valer a pena: o investimento do dia aparece no mesmo dia.

Impacts:
PD-081 (nota · linha "frequência") · ADR-002 (Notas de implementação) · open-questions.md (Q77, nota) · screen-contracts.md (convenções · 14) · information-architecture.md · CLAUDE.md · PRODUCT.md · `supabase/migrations/*_hora_em_hora.sql` · `supabase/migrations/*_agenda.sql` · `server/fontes/sincronizar.ts` · `server/rotas/fontes.ts` · `vercel.json` · `lib/conta/periodo.ts` · `empresa-sem-fonte.tsx` · `.env.example` · `scripts/e2e`
---

## PD-083 — Fase 3: Início, Desempenho, Metas e Achados da empresa real leem a Meta Ads

Status: Accepted
Date: 2026-10-01
Completa PD-080 (empresa real), PD-081 (o resultado pelo evento agrupado) e PD-082 (dado de hora em hora).

Decision:
```
Início       um painel só da mídia: frase do ritmo, destaque do resultado (meta e projeção no mês corrente),
             4 cartões (vendas: CPA · ROAS · Investimento · CTR; leads: CPL · CTR · Investimento · CPM) e os
             achados em Precisa de ação, Em acompanhamento e Oportunidades; sem as abas de visão até haver GA4,
             loja ou CRM; sem "O que mudou"
Desempenho   métricas, gráfico por dia, campanha → conjunto → anúncio, filtro por status e o detalhe da
             campanha (métricas, gráfico, conjuntos, achados); sem preset e sem a dimensão Plataforma
Metas        as do mês corrente: Orçamento, o resultado, CPA ou CPL, ROAS, CTR e CPM, com a sugestão pelo
             histórico do mês passado; Administrador e Membro criam, editam e excluem metas e ligam ou desligam
             regras (meta é uso do produto, não configuração da empresa)
Achados      as regras que a Meta Ads sustenta: D1 · D2 · D3, B1 · B2, G1 · G2 · G3 e Q1 · Q2 · Q3, rodando no
             banco a cada sincronização e a cada meta salva; o achado mostra a detecção e o dado
             triagem: adiar 7 dias · resolver · reabrir · registrar decisão (7 dias em acompanhamento, PD-062)
IA           interpretação, hipótese e recomendação no achado e "O que mudou" no Início ficam para a fase 4
período      abre em "Este mês" (até hoje); no dia 1, que ainda não tem dia fechado, nos últimos 7 dias
leitura      cada tela lê a API com um fetch simples (`lib/conta/dados.ts`); biblioteca de cache segue sem decisão
lacuna       Dashboards, E-commerce, Relatórios e Marketing OS seguem na lacuna de fonte até a fase delas
```

Why:
Q79 A · Q80 A · Q81 A · Q82 A · Q83 A, decididas por Claude a pedido do usuário ("Pode decidir. Siga design patterns de mercado", 2026-10-01). Com uma fonte só, abas de visão e a dimensão Plataforma seriam escolhas sem efeito, e as ferramentas de mídia (Gerenciador de Anúncios, Triple Whale, Northbeam) abrem num painel único com o detalhamento campanha → conjunto → anúncio. Texto pronto por regra sem IA parece explicação e não é: o padrão de mercado (alertas do Google Ads, Revealbot) mostra a regra, o valor contra o limite e a série, e deixa a causa para quem investiga. Metas e regras são uso diário do time; restringir ao Administrador travaria o Membro, que é quem opera a mídia. As regras de e-commerce (C1 a C7) e de rastreamento de UTM esperam a loja e o GA4.

Impacts:
open-questions.md (Q79 a Q83 fechadas) · screen-contracts.md (01 · 02 · 02.3 · 04 · 04.1 · 07, Decision log) · information-architecture.md · detection-rules.md (implementação) · ADR-002 (Notas · fase 3) · CLAUDE.md · PRODUCT.md · `supabase/migrations/*_leitura.sql` · `supabase/migrations/*_metas_e_achados.sql` · `server/rotas/midia.ts` · `server/rotas/metas.ts` · `lib/conta/*` · `*-empresa-real.tsx` · `lib/conta/rotas.ts` · `scripts/e2e`

> 2026-10-20 — PD-135 · PD-136 · PD-137: no Início, o destaque do resultado sai para a conversa no topo; os quatro cartões viram cinco números grandes (com o resultado) e o ritmo do mês vai para a cascata da meta.

---

## PD-084 — Fase 4: a IA de verdade na empresa real (Perguntar à IA, leitura do achado, Insights e créditos)

Status: Accepted · linha "modelo" Superseded by PD-088
Date: 2026-10-01
Completa PD-083 (o que ficou para a fase 4), PD-057 e PD-064 (créditos), PD-068 (Insights) e ADR-001 (agentes no Mastra). Substitui, na Q49 do ADR-002, o Claude Opus 5 pelo Claude Opus 5.5.

Decision:
```
escopo        Perguntar à IA com o dado da Meta Ads · leitura da IA no achado · Insights do Início · créditos no
              servidor · medição do custo; os agentes do Marketing OS com dado real ficam para a fase 4b (pedem
              entregável e aprovação, e vários leem GA4 e loja, que ainda não existem)
modelo        Claude Opus 5.5 (`claude-opus-5-5`) em tudo; o custo em créditos só muda depois da medição (Q49 A)
perguntar     agente copiloto-growth no Mastra, com ferramentas que leem o banco com a sessão da pessoa (mídia por
              dia, campanhas, conjuntos e anúncios, metas, achados); a resposta no padrão de evidência que a tela
              já desenha; 1 crédito por resposta com dado, cobrado no servidor quando ela chega (PD-064)
sozinha       a IA que roda sem a pessoa pedir não gasta crédito da conta (como achado e relatório, PD-057):
              uma leitura por achado de Precisa de ação quando ele abre, e os Insights uma vez por dia; o custo é
              da The Growth e entra na medição
créditos      saldo do espaço de trabalho no banco: franquia do plano (300 por mês, renova no dia 1, gasta
              primeiro, não passa para o mês seguinte), recarga que passa, as regras da PD-057 (custo antes, sem
              saldo não roda); Comprar créditos vira um pedido ao time da The Growth, que lança a recarga
conversas     no banco, de quem perguntou, por empresa: só a pessoa vê e retoma, em qualquer aparelho
medição       cada chamada ao modelo grava funcionalidade, modelo, tokens (entrada, cache, saída) e o custo em US$,
              visível só para o time
```

Why:
Q84 A · Q85 A · Q86 A · Q87 A · Q88 A (2026-10-01, "A em todas"). O Perguntar à IA, a leitura do achado e os Insights leem só a Meta Ads, que já tem dado; os agentes do Marketing OS precisam de entregável, aprovação e fontes que ainda não existem. O Opus 5.5 é a mesma linha do Opus 5, 20% mais barato. A IA que roda sozinha seguiria a regra de produto de não cobrar o que a pessoa não pediu. O pedido de créditos ao time evita escolher meio de pagamento antes do piloto. A conversa no banco acompanha a pessoa em qualquer aparelho, e de quem perguntou porque pode ter dúvida que a pessoa não quer mostrar à equipe.

Impacts:
open-questions.md (Q84 a Q88 fechadas) · ADR-001 (nota) · ADR-002 (Q49 · Notas · fase 4) · PD-057 · PD-064 · PD-068 (notas) · screen-contracts.md (01 · 04.1 · 05 · 12, Decision log) · information-architecture.md · CLAUDE.md · PRODUCT.md · `.env.example` · `supabase/migrations/*_ia.sql` · `server/ia/*` · `server/rotas/ia.ts` · `server/rotas/fontes.ts` (job) · `components/shell/ask-panel-empresa-real.tsx` · `features/intelligence/achado-empresa-real.tsx` · `features/home/inicio-empresa-real.tsx` · `features/settings/creditos-empresa-real.tsx` · `scripts/e2e`

> 2026-10-02 — PD-085: os agentes do Marketing OS entram (fase 4b), com a cobrança no servidor e o consumo como "Marketing OS".

> 2026-10-16 — PD-088: a IA passa a vir pelo OpenRouter, com a chave e o modelo do espaço de trabalho (padrão GPT-6.1 Sol; Claude Opus 5.5 segue na lista); a medição grava o custo real que o OpenRouter devolve; a leitura do achado e os Insights usam a IA do espaço de cada empresa e esperam quando não há chave. Créditos, conversas e o que roda sozinho sem gastar não mudam.

---

## PD-085 — Fase 4b: os agentes do Marketing OS com dado real

Status: Accepted
Date: 2026-10-02
Completa PD-058 (catálogo, conversa e ação só com confirmação), PD-061 e PD-063 (o que gasta na conversa) e PD-084 (a IA de verdade na empresa real).

Decision:
```
agentes       os 17 que a Meta Ads sustenta rodam no servidor (Mastra · Claude Opus 5.5), um por conversa, com as
              instruções do catálogo e ferramentas que leem o banco com a sessão da pessoa; Analista de funil e
              Especialista em rastreamento: "precisa de GA4"; Analista de e-commerce: "precisa de loja"; Gestor de CRM
              entrega o modelo sem número (CRM é adicional)
anúncios      a sincronização da Meta Ads passa a trazer o texto de cada anúncio (título, texto e chamada), que os
              agentes de criativos e de variações leem
créditos      as regras de sempre, no servidor: pedir e a pergunta do agente não gastam; a entrega custa o do agente,
              cobrada quando chega, só pelo gesto com o preço; depois dela, só a resposta com dado custa 1; o pedido
              de ajuste vira "Gerar de novo com o ajuste" com o preço; consumo como "Marketing OS"
ação          a proposta de mover orçamento fica; confirmar registra a decisão no achado de origem, ou no achado de
              orçamento aberto, ou, sem nenhum, na própria conversa; nada é aplicado na Meta Ads (a conexão só lê)
conversas     no banco, de quem conversou, por empresa (como a Q88); Salvar e Exportar texto ficam; Relatório espera os
              Relatórios lerem dado real
contexto      Configurações › Contexto da empresa na empresa real (segmento, site, descrição, público, ofertas,
              canais, objetivos), editado pelo Administrador; os agentes leem e, sem ele, perguntam na conversa
imagens       composições como hoje (formato, título, apoio, chamada), sem gerar imagem
```

Why:
Q89 A · Q90 A · Q91 A · Q92 A · Q93 A (2026-10-02, "A em todas"). Os agentes são instruções sobre as mesmas ferramentas do Copiloto: ligar os 17 custa o mesmo que ligar 5, e a lista menor do colega (Q64 A) entra quando chegar, sem refazer a base. A conexão com a Meta Ads só tem leitura (`ads_read`), então a ação proposta vira decisão registrada, como na triagem dos achados. O contexto da empresa evita que cada conversa comece perguntando oferta e público. Gerar imagem pediria outro fornecedor e outro custo.

Impacts:
open-questions.md (Q89 a Q93 fechadas) · PD-058 · PD-084 (notas) · screen-contracts.md (06 · 06.1 · 12 · 14, Decision log) · information-architecture.md · ADR-001 · ADR-002 (Notas) · CLAUDE.md · PRODUCT.md · `supabase/migrations/*_agentes.sql` · `server/fontes/meta.ts` · `server/ia/agentes.ts` · `server/rotas/agentes.ts` · `features/agents/*-empresa-real.tsx` · `features/settings/contexto-empresa-real.tsx` · `lib/conta/rotas.ts` · `scripts/e2e`

> 2026-10-16 — PD-090: os agentes rodam no servidor pelo OpenRouter, com o modelo do espaço (PD-088, no lugar do Claude Opus 5.5 fixo) e imagem na conversa (PD-089); as conversas ficam numa barra lateral (Nova conversa, busca, grupos por data, renomear, fixar, excluir, título gerado pela IA) e o catálogo vira a tela de Nova conversa. Créditos, ação registrada no achado e contexto da empresa não mudam.


> 2026-10-16 (PD-090): "Salvar" sai da entrega (a conversa inteira já fica no banco, com a entrega); "Exportar texto" fica, com o nome da entrega no arquivo.
---

## PD-086 — Design system da marca: tokens do modo claro, barra lateral no oceano

Status: Accepted
Date: 2026-09-30
Renumerada de PD-078 para PD-086 em 2026-10-05, no merge com a branch da Meta Ads, que já usava PD-078 a PD-085 (a PD-078 é "Quem gerencia o espaço de trabalho").
Substitui na PD-076 o que era da Vercel: cor, fonte e raio. Fica o resto (Vega como estilo do shadcn, botões, ícone só com função, conversa ocupa a página, catálogo em lista). Revê a PD-045 no uso das cores: o navy do símbolo fica só no logotipo.

Decision:
```
fonte        design system da marca The Growth, exportado do Claude Design pelo usuário
             (`.claude/skills/thegrowth-design`, sem `uploads/`)
modo         claro (o `.light` do pacote); a barra lateral e o cartão de destaque no oceano #060B18
cor          texto oceano #060B18 · botão primário azul #2563EB · link e foco azul no papel, ciano #34D3EA no
             oceano · neutros "névoa": canvas #F5F8FD, muted #EEF3FB, hairline #D6E0EE ·
             limite de campo #7F8FAA (derivado, 3,28:1: o do pacote dá 1,5:1)
gráfico      atual azul · anterior #6D7D99 · meta oceano · extras ciano #0EA5C6 e violeta #7C3AED
tipo         Geist na interface e nos dados (números tabulares) · Poppins no h1 da tela e no valor de KPI;
             saem Inter e Sora
raio         0,45rem: controle 5,2px · cartão e diálogo 11,2px · cartão de marca 18px
logotipo     o vetor da PD-045 segue (letras pretas, barras navy); os PNGs do pacote ficam para materiais
fica fora    rótulo em caixa alta acima de título, tile de ícone com gradiente, vidro, brilho e grão
do app       (PD-046 · PD-076): valem para slides, relatórios exportados, página de venda e posts
```

Why:
Decisão do usuário (2026-09-30): trouxe o design system da marca, feito a partir da proposta real da The Growth, e escolheu "A · Tokens da marca, modo claro" com a barra lateral no oceano. É o manual que a PD-045 esperava para trocar o que era herdado (cobalto, aqua, cloud, slate, Sora/Inter). O modo escuro do pacote é o das apresentações; o próprio pacote pede o claro para tabelas densas, que é o dia a dia do app.

Impacts:
PD-045 (nota) · PD-076 (nota) · brand.md · CLAUDE.md · PRODUCT.md · DESIGN.md · `.impeccable/design.json` · screen-contracts.md (no change) · information-architecture.md (no change) · `globals.css` · `index.html` (theme-color) · `package.json` (Geist e Poppins no lugar de Inter e Sora) · `bg-brand-navy` → `bg-brand-ocean` em `src/features/*` · `.claude/skills/thegrowth-design`

---

## PD-087 — Fim dos dados de exemplo: login obrigatório, estado no banco, Beta rotulado

Status: Accepted
Date: 2026-10-16
Substitui PD-080 (exemplos ao lado da empresa real), PD-040 (a Clínica Aurora) e PD-036 (a sessão no navegador). Revê PD-041 e PD-042 (a troca vale para as empresas reais), PD-055 (a falha simulada sai) e PD-065 (Beta no lugar de "em breve").

Decision:
```
regra          nenhuma tela mostra número, nome, pessoa, data ou item inventado: sem seed, sem `src/mocks/*` nas telas,
               sem `ScriptedTransport`, sem roteiro por regex, sem navegador fingindo backend
login          obrigatório: a shell só abre com sessão; sem empresa, vai à Configuração inicial; sem as variáveis do
               banco no deploy, diz que a configuração está pendente (o protótipo sem login acabou)
empresas       só as da pessoa, do banco, por espaço de trabalho, com segmento e perfil no seletor; Norte e Clínica
               Aurora saem, e o que o navegador guardava delas é apagado na carga
estado         o de negócio fica no banco: metas, achados e decisões, conversas, dashboards, relatórios, notificações,
               progresso em Formações, créditos; o navegador guarda só preferência de interface (submenu fechado, visão
               escolhida, favoritos, rascunho), no prefixo `growthco:v4:`
sem fonte      cada tela diz o que falta, com o conector e o caminho ("Conecte o GA4 · Em breve"); nunca zero nem
               exemplo (PD-095); a lista de telas liberadas na shell (`lib/conta/rotas.ts`) sai
falha          leitura que falha diz "Não foi possível carregar X." com "Tentar de novo"; sem internet, "Sem conexão
               com a internet." (`FalhaDeLeitura`)
primeiro       criar a empresa leva a Comece por aqui (`/onboarding?passos=1`): Meta Ads, IA, contexto da empresa,
acesso         metas e equipe, com o estado lido do banco; passo que o perfil não permite diz a quem pedir; o Início sem
               dado mostra os passos que faltam no lugar da lacuna
Beta           Análise competitiva e Monitor de GEO seguem com dados de exemplo (`src/mocks/beta/*`), com a faixa
               "Beta · dados de exemplo para você conhecer a área." e "beta" no menu e na paleta; nenhuma ação manda
               dado de exemplo à IA de verdade nem gasta crédito
```

Why:
Decidida por Claude com a autorização do usuário ("tome todas as decisões, eu só reviso", 2026-10-15 à noite), sobre o pedido dele na mesma mensagem: "caçar tudo que tá mocado e desmocar. A única coisa que pode ficar mocada são as duas partes em beta" e "quero começar a usar amanhã". Exemplo ao lado de dado real confunde quem decide pelo número, e o estado no navegador não acompanha a pessoa em outro aparelho nem a equipe. Referência de mercado: ferramentas de dashboard como Databox e HubSpot abrem a conta nova vazia, com uma lista de primeiros passos, em vez de dado de demonstração misturado ao da empresa.

Impacts:
PD-036 · PD-040 · PD-080 (Superseded) · PD-038 · PD-041 · PD-042 · PD-055 · PD-065 · PD-071 (notas) · screen-contracts.md (convenções · 01 · 11 · 12 · 17 · inventário) · information-architecture.md · journeys.md · v1-scope.md · CLAUDE.md · PRODUCT.md · DESIGN.md · ADR-001 (nota) · ADR-002 (Notas · 2026-10-16) · `src/lib/persist.ts` · `src/lib/conta/empresa-aberta.ts` · `src/app/conta.tsx` · `src/app/router.tsx` · `src/components/shell/*` · `src/features/onboarding/comece-por-aqui.tsx` · `src/features/home/comece-por-aqui.tsx` · `src/components/domain/falha-de-leitura.tsx` · `src/mocks/beta/*` · `scripts/e2e`

---

## PD-088 — IA pelo OpenRouter: chave e modelo do espaço de trabalho

Status: Accepted · linhas "fornecedor" e "chave" revistas pela PD-130 (chaves diretas da Anthropic e da OpenAI) · linhas "reserva" e "créditos" Superseded by PD-131
Date: 2026-10-16
Substitui na PD-084 a linha "modelo" (Claude Opus 5.5 em tudo, pela Anthropic). Técnica: ADR-003. Revê ADR-002 › Q49 no fornecedor; "medir antes de mexer em créditos" continua.

Decision:
```
fornecedor     OpenRouter: um provedor para todos os modelos, dentro do Agent do Mastra (ADR-003)
chave          do espaço de trabalho: "Conectar com o OpenRouter" (login na conta do OpenRouter, sem app a cadastrar)
               ou colar a chave, conferida antes de guardar; cifrada no banco, nunca volta à tela; a tela mostra de onde
               vem, desde quando e quem conectou
reserva        sem chave do espaço, a da plataforma (opcional no deploy); sem nenhuma, a IA fica desligada: quem
               gerencia o espaço vê "Conectar o OpenRouter", os outros sabem a quem pedir; nada gasta crédito, e a
               leitura do achado e os Insights daquela empresa esperam
quem           quem gerencia o espaço (PD-078) conecta, troca, desconecta (com confirmação) e escolhe o modelo;
               Administrador e Membro só veem
modelo         escolhido pelo espaço numa lista curta, cada um com "lê imagem": GPT-6.1 Sol (padrão da plataforma) ·
               Claude Opus 5.5 · Claude Sonnet 5.5 · Gemini 3.8 Flash · Claude Haiku 5.5; "Padrão da plataforma (X)"
               acompanha o padrão quando ele mudar
onde           Integrações › Inteligência artificial (linha OpenRouter e Modelo); Configurações › Espaço de trabalho
               mostra o modelo e leva para lá; o rodapé do Perguntar à IA diz qual modelo responde
vale para      Perguntar à IA, leitura do achado, Insights, agentes do Marketing OS, Criar dashboard e Resumos da IA
custo          o real de cada chamada, devolvido pelo OpenRouter, gravado na medição (`interno.custo_da_ia`)
créditos       o preço não muda (PD-057 · PD-059) e é o mesmo em qualquer modelo ("O custo em créditos é o mesmo em
               qualquer modelo."); com a chave do espaço, o modelo é pago na conta do OpenRouter dele e o crédito segue
               como hoje, até a medição dizer outra coisa (Q49)
```

Why:
Decidida por Claude com a autorização do usuário ("tome todas as decisões, eu só reviso", 2026-10-15 à noite); o pedido era "conectar o OpenRouter" e começar a usar no dia seguinte. Um fornecedor só dá acesso aos modelos de OpenAI, Anthropic e Google com uma chave e uma fatura, e o OpenRouter devolve o custo de cada chamada, que a medição da Q49 precisava (antes era estimado pela tabela de preço). O login do OpenRouter (OAuth com PKCE) não pede app cadastrado, então ligar a IA é um clique. GPT-6.1 Sol fica de padrão pelo equilíbrio entre qualidade e preço: metade do Opus 5.5 por token, e lê imagem. Referência de mercado: o "traga a sua chave" das ferramentas de IA (Cursor, Cline), com o login que o próprio OpenRouter oferece para isso.

Impacts:
PD-084 (nota · linha "modelo") · PD-085 · PD-057 (notas) · ADR-003 (novo) · ADR-002 (Notas · 2026-10-16) · ADR-001 (nota) · screen-contracts.md (05 · 11 · 12 · 14) · information-architecture.md (Integrações › Inteligência artificial) · CLAUDE.md · PRODUCT.md · `.env.example` · `supabase/migrations/20261016120000_openrouter_e_anexos.sql` · `server/ia/modelo.ts` · `server/ia/configuracao.ts` · `server/rotas/ia-config.ts` · `server/rotas/ia.ts` · `src/features/integrations/ia-do-espaco.tsx` · `src/lib/conta/ia.ts` · `scripts/e2e/openrouter-falsa.mjs`

---

## PD-089 — Imagem nas conversas com a IA

Status: Accepted
Date: 2026-10-16

Decision:
```
onde           Perguntar à IA, conversa do Marketing OS e Criar dashboard
como           até 4 imagens por mensagem (PNG, JPG, WEBP, GIF), pelo clipe, colando ou soltando em qualquer ponto da
               conversa; miniaturas com ✕ antes de enviar; a imagem aparece no histórico
tamanho        o navegador reduz antes de enviar (lado maior até 1.600 px, JPEG), para caber e manter o número legível
guarda         no banco, de quem enviou, por empresa (até 4 MB cada); a mensagem leva só a referência; só quem enviou vê
               a imagem de novo; imagem que não abre diz "Imagem indisponível"
IA             lê o print e diz quando o número veio dele ("No print: …"); com a Meta Ads conectada, compara com o dado
               dela; número do print não vira dado da fonte
custo          o mesmo da mensagem sem imagem (PD-057 · PD-064)
modelo         o que não lê imagem desliga o clipe, com a dica do porquê (hoje todos os da lista leem)
envio          um por vez: enquanto as imagens sobem, a conversa não aceita outro envio; se falha, o campo guarda o
               texto e as imagens, e tentar de novo reaproveita as que já subiram
```

Why:
Decidida por Claude com a autorização do usuário ("tome todas as decisões, eu só reviso", 2026-10-15 à noite), sobre o pedido "mandar um print das campanhas e ele ler". O print do Gerenciador de Anúncios é o jeito mais rápido de mostrar o que a pessoa está vendo, inclusive de uma conta que ainda não está conectada; dizer de onde veio cada número mantém o padrão de evidência (PD-016). Referência de mercado: ChatGPT e Claude.ai (clipe, colar e arrastar, miniatura antes de enviar, imagem no histórico).

Impacts:
ADR-003 · screen-contracts.md (05 · 06.1 · 16.2) · DESIGN.md (campo da conversa) · `public.anexos` · `server/rotas/anexos.ts` · `server/ia/anexos.ts` · `src/lib/conta/anexos.ts` · `src/components/shell/ask-conversation.tsx` · `src/features/agents/*` · `src/features/dashboards/create-dashboard-screen.tsx` · `scripts/e2e`

---

## PD-090 — Marketing OS de verdade: agentes no servidor e barra lateral de conversas

Status: Accepted
Date: 2026-10-16
Completa PD-085 (os agentes com dado real) e PD-058 (catálogo e conversa). Usa PD-088 (modelo) e PD-089 (imagem).

Decision:
```
agentes        os 17 da PD-085 rodam no servidor pelo OpenRouter, com o modelo do espaço, o contexto da empresa
               (Configurações › Contexto da empresa) e ferramentas que leem o banco com a sessão da pessoa
honestidade    Analista de funil e Especialista em rastreamento dizem "precisa de GA4"; Analista de e-commerce, "precisa
               de loja"; Gestor de CRM entrega o modelo sem número (PD-095)
histórico      barra lateral de conversas: Nova conversa, busca, grupos Hoje · Ontem · 7 dias · 30 dias · Antes;
               renomear, fixar (fica no topo) e excluir, só pela dona; título gerado pela IA
nova conversa  o catálogo de agentes é a tela de "Nova conversa": escolher o agente abre a conversa com ele
chamadas       campanha, achado e documento de Processos abrem a conversa com o item no contexto (`?campanha=`,
               `?achado=`, `?material=`)
créditos       como na PD-085: pedir e a pergunta do agente não gastam; a entrega custa o do agente, cobrada quando
               chega; depois dela, só a resposta com dado custa 1
ação           a proposta de mover verba fica registrada no achado (decisão, ou histórico no de orçamento · PD-062);
               nada é aplicado na Meta Ads (a conexão só lê)
```

Why:
Decidida por Claude com a autorização do usuário ("tome todas as decisões, eu só reviso", 2026-10-15 à noite), sobre o pedido "conversar com o agente, pedir para analisar as campanhas e trazer o resultado". Com o histórico no banco, a lista de conversas cresce, e uma página de "recentes" no Hub não dá conta de achar, retomar e organizar. Referência de mercado: ChatGPT e Claude.ai (barra lateral com Nova conversa no topo, busca, grupos por data, renomear, fixar e excluir, título gerado pelo modelo; a escolha do assistente abre uma conversa nova).

Impacts:
PD-058 · PD-085 (notas) · ADR-001 (nota) · screen-contracts.md (06 · 06.1) · information-architecture.md (Marketing OS · rotas) · journeys.md (J5) · DESIGN.md · `supabase/migrations/20261016130000_marketing_os.sql` · `server/ia/agentes/*` · `server/ia/ferramentas.ts` · `server/rotas/agentes.ts` · `src/features/agents/*` · `src/lib/conta/agentes.ts` · `src/app/agents.tsx` (só os favoritos)

---

> 2026-10-20 — PD-141: a primeira tela de Agentes é o pedido no centro, encaminhado ao agente certo ou ao copiloto; os cartões ficam embaixo.

## PD-091 — Dashboards de verdade: predefinidos da Meta Ads, criar por prompt e link público vivo

Status: Accepted
Date: 2026-10-16
Completa PD-070 (predefinidos, prompt e compartilhar). Revê PD-057 (o débito dos 5 créditos passa ao servidor).

Decision:
```
predefinidos   calculados da Meta Ads no servidor, no período do topo: Marketing · Mídia paga · Geração de demanda ·
               Campanhas que vendem (ou que convertem) · Criativos; os de outra fonte mostram o conector que falta e o
               que vão mostrar, sem número: Meta Ads vs Google Ads · Pago vs orgânico · E-commerce e Produtos (só para
               quem vende) · Vendas
criar          conversa com a IA do servidor (texto e até 4 imagens) que monta com a biblioteca de peças sobre a Meta
               Ads: números (até 4 métricas), barras, série por dia, tabela; até 8 peças; métricas no vocabulário da
               empresa (PD-048); a IA pergunta quando o pedido é vago e diz a fonte que falta, sem pedir que a pessoa
               conecte o que ainda não existe
créditos       5 por prévia, debitados no servidor antes de ela aparecer (sem o débito, só o aviso e nada cobrado);
               pergunta da IA, falta de fonte e salvar não gastam; sem saldo a IA não roda
salvo          no banco, da empresa, visível para quem é dela: pedido, peças, quem criou e quando, última mudança e links
               ativos; Pedir mudança grava nova versão (no predefinido, cria um personalizado); Renomear e Excluir (que
               derruba os links); a conversa de criar não fica guardada
compartilhar   link público com token (o banco guarda só o hash), revogável um a um ou todos; o endereço aparece uma
               vez; mostra o dashboard vivo no período móvel escolhido (últimos 7 dias · últimos 30 dias · este mês ·
               mês anterior) contra o período anterior, com "dados até"; sem login, sem menu, só leitura, sem o nome da
               conta de anúncios; o link só lê o que as peças mostram
limites        100 dashboards e 200 links ativos por empresa; a página do link abre sem cache, fora dos buscadores e com
               limite de aberturas por IP
```

Why:
Decidida por Claude com a autorização do usuário ("tome todas as decisões, eu só reviso", 2026-10-15 à noite), sobre o pedido "construir um dashboard". Cobrar antes de mostrar evita entregar a prévia e depois descobrir que o saldo acabou. O link vivo com período móvel é o que o cliente da agência abre toda semana sem pedir um link novo; o retrato do período fica com o Relatório (PD-092). Referências de mercado: HubSpot e Databox para o dashboard criado por prompt sobre peças prontas; Looker Studio e Databox para o link público que mostra o dado atual num período relativo e pode ser revogado.

Impacts:
PD-070 · PD-057 (notas) · C33 · screen-contracts.md (16 · 16.1 · 16.2 · 16.3) · information-architecture.md · v1-scope.md · `supabase/migrations/20261016140000_dashboards.sql` · `server/dashboards/*` · `server/ia/dashboards.ts` · `server/rotas/dashboards.ts` · `src/features/dashboards/*` · `src/lib/conta/dashboards.ts`

---


> 2026-10-20 — PD-145 · PD-146 · PD-151: a central começa pela conversa, com favoritos e a galeria de 28 modelos (29 para quem vende); o link abre com a leitura do período e pode ter o chat com a IA do dono; o funil por etapa, o tipo de campanha e a taxonomia entram nas peças.

## PD-092 — Relatórios e Resumos da IA de verdade: retrato do dado, agenda no banco, e-mail

Status: Accepted
Date: 2026-10-16
Completa PD-066 (relatório e resumo da IA na mesma lista e na mesma agenda). Revê PD-066 na entrega: WhatsApp passa a "Em breve".

Decision:
```
relatório      gerado do dado no servidor e guardado como retrato de cada execução: o histórico mostra o que foi
               entregue naquele dia, não o número de hoje
agenda         no banco; o Supabase Cron chama a API a cada 15 minutos (com o mesmo segredo da sincronização) e ela
               roda o que venceu, no fuso de Brasília
entrega        no aplicativo sempre (Relatórios e o sino · PD-093); por e-mail, pelo Resend, quando o deploy tem o
               e-mail configurado; WhatsApp aparece "Em breve" (sem provedor)
resumo da IA   roda o Copiloto com o modelo do espaço (PD-088) e gasta 1 crédito por execução, quando a resposta com
               dado chega; na agenda, cobra de quem criou o resumo
não gasta      o relatório (montado do dado · PD-057)
```

Why:
Decidida por Claude com a autorização do usuário ("tome todas as decisões, eu só reviso", 2026-10-15 à noite). O retrato é o que a pessoa enviou ao cliente: refazer o número no dia em que alguém abre o histórico desmentiria o e-mail. O WhatsApp pede um provedor da API oficial e modelos de mensagem aprovados; sem ele, "Em breve" é a regra da PD-087. Na agenda não há ninguém logado, e quem criou o resumo é quem pediu o gasto. Referência de mercado: Reportei e DashThis (relatório agendado por e-mail, histórico de envios, cada envio com o período dele).

Impacts:
PD-066 · PD-057 (notas) · screen-contracts.md (08 · 13 · 15) · information-architecture.md · `supabase/migrations/20261016150000_relatorios.sql` · `server/relatorios/*` · `server/rotas/relatorios.ts` · `server/email.ts` · `src/features/reports/*`

---


> 2026-10-20 — PD-147 · PD-148 · PD-149: criar conversando, para quem lê; o retrato com widgets; a linha abre a última versão, com as versões à vista; relatório só por e-mail.

## PD-093 — Notificações de verdade: geradas no banco, por pessoa

Status: Accepted
Date: 2026-10-16
Completa PD-037 (o sino) e PD-055 (o aviso de falha).

Decision:
```
avisos         uma notificação por pessoa, gerada no banco por quem sabe do fato, sem repetir o mesmo aviso:
                 achado novo em Precisa de ação              quem é da empresa
                 conexão com erro ou autorização expirada    Administradores
                 saldo baixo (até 60) ou esgotado            quem gerencia o espaço
                 convite aceito                              quem convidou e os Administradores
                 relatório pronto · resumo da IA             quem criou, só das execuções da agenda (PD-092)
                 certificado emitido · andamento do pedido   a pessoa (PD-094), como aviso do sistema
                 aviso do sistema                            chega sempre
sino           os da empresa aberta e os do espaço, mais novos primeiro, até 30; lê ao abrir, a cada minuto com a aba
               visível e ao voltar à aba; clicar leva ao fato e marca como lida; "Marcar todas como lidas"; sem empresa,
               abre vazio
preferências   por pessoa e tipo, no banco: "No aplicativo" (ligado) tira o tipo do sino na hora; "Por e-mail" fica
               "Em breve", com a escolha guardada para quando o envio existir
```

Why:
Decidida por Claude com a autorização do usuário ("tome todas as decisões, eu só reviso", 2026-10-15 à noite). Os avisos eram derivados de mocks no cliente e a leitura ficava no navegador; com o fato no banco, o aviso nasce uma vez e acompanha a pessoa em qualquer aparelho. O e-mail das notificações pede modelo por tipo e descadastro, e relatórios e convites já mandam e-mail próprio. Referência de mercado: Linear e Notion (caixa de notificações por pessoa, preferência por tipo e canal, marcar como lida).

Impacts:
PD-037 · PD-055 (notas) · C37 · screen-contracts.md (convenção do header · 12 · 15) · `supabase/migrations/20261016120000_openrouter_e_anexos.sql` (`public.notificacoes`, `interno.notificar_*`) · `supabase/migrations/20261016160000_notificacoes_e_contexto.sql` · `server/rotas/notificacoes.ts` · `src/app/notifications.tsx` · `src/components/shell/notifications-menu.tsx` · `src/features/settings/*`


> 2026-10-16 (implementação): o aviso de relatório pronto ou de resumo da IA vai para quem criou o item, e só das execuções da agenda: "Gerar agora" e "Enviar agora" acontecem com a pessoa na tela, e quem recebe por e-mail pode não ter conta. "Agenda pausada" (quem criou saiu da empresa) vai para os Administradores da empresa. O sino abre `/reports?execucao=<id>`.
---

## PD-094 — Conteúdo de verdade: Formações do banco, Processos e Serviços reais

Status: Accepted
Date: 2026-10-16
Revê PD-035 (Formações), PD-072 (Processos) e PD-073 (Serviços).

Decision:
```
Formações      catálogo no banco, que começa vazio (sem curso inventado); a equipe da The Growth edita em Formações ›
               Editar catálogo (`/learn/editar`, botão só para quem é da equipe): formação (título, descrição,
               categoria, nível, professor, o que vai aprender, destaque, posição), aulas por módulo, publicar e voltar
               a rascunho; publicar pede ao menos uma aula e vídeo em todas
equipe         `EQUIPE_DA_PLATAFORMA` no deploy, por id de pessoa (por e-mail só com a confirmação de e-mail ligada)
vídeo          por URL: YouTube, Vimeo, Panda Video ou arquivo .mp4/.webm, no player do provedor; retoma de onde parou
da pessoa      progresso por aula, posição no vídeo, anotações e certificados, no banco
certificado    emitido ao concluir todas as aulas de formação publicada, com o nome do perfil (pedido na hora se faltar,
               nunca o e-mail); retrato do dia da emissão; código TG- com 8 caracteres; validação pública em
               `/certificados/:codigo`, sem login (nome, formação, carga, data, professor)
Processos      os documentos de `public/materiais` são conteúdo do produto (catálogo em `src/content/materiais.ts`);
               "baixado" por pessoa, no banco
Serviços       catálogo em `src/content/servicos.ts`, "Sob proposta"; Solicitar grava o pedido da empresa no banco (um em
               análise por serviço) e avisa o time por e-mail; "Seus pedidos" mostra o andamento (Em análise · Proposta
               enviada · Fechado · Cancelado), que o time muda no banco, com aviso no sino de quem pediu
```

Why:
Decidida por Claude com a autorização do usuário ("tome todas as decisões, eu só reviso", 2026-10-15 à noite). Sem curso inventado (PD-087), o catálogo precisa de quem publique, e essa pessoa é da The Growth, não da empresa cliente: por isso a edição fica em Formações, para a equipe da plataforma, e não em Administração, que é da empresa (o briefing da noite dizia "Administração › Conteúdo"). Os documentos de Processos e o catálogo de Serviços já eram o material da The Growth: mudam de pasta, não de conteúdo. Referência de mercado: plataformas de curso (Hotmart, Teachable) com vídeo de provedor incorporado, e a validação do certificado por código num endereço público (Alura, Coursera).

Impacts:
PD-035 · PD-072 · PD-073 (notas) · C39 · screen-contracts.md (09/10 · 09.1 · 09.2 · 09.3 · novas 09.4 Editar catálogo e 09.5 Editar formação · 10 · 19 · inventário) · information-architecture.md (rotas) · journeys.md (J6) · `.env.example` · `supabase/migrations/20261016170000_conteudo.sql` · `server/rotas/conteudo.ts` · `server/rotas/servicos.ts` · `src/content/*` · `src/features/learn/*` · `src/features/processes/*` · `src/features/services/*` · `src/lib/conta/conteudo.ts` · `src/app/learn.tsx`

---

## PD-095 — Fontes sem conector: "Em breve" em Integrações e o conector que falta nas telas

Status: Accepted (a regra segue; GA4, Search Console, Nuvemshop, RD Station CRM e HubSpot passam a conectar: PD-122 a PD-127)
Date: 2026-10-16
Mantém a ordem da PD-060 e os adicionais da PD-074. Revê PD-069 (MQL e CRM sem exemplo).

Decision:
```
Integrações    em grupos: Mídia (Meta Ads · Google Ads) · Análise do site (GA4) · E-commerce, adicional (Shopify ·
               Nuvemshop) · CRM, adicional (RD Station CRM · HubSpot · Pipedrive) · Inteligência artificial
               (OpenRouter); o que não tem conector aparece "Em breve", sem botão e sem número; filtro `?categoria=`
               (midia · site · ecommerce · crm · ia)
conecta hoje   Meta Ads (PD-043 · PD-081 · PD-082) e OpenRouter (PD-088)
nas telas      o que depende de fonte sem conector diz qual falta e o que vai mostrar, com "Ver em Integrações":
               E-commerce "Nenhuma loja conectada" (abas e detalhe do produto); predefinidos de Dashboards "Precisa de
               GA4", "Precisa de Google Ads"; agentes de funil, rastreamento e e-commerce (PD-090); MQL "Em breve"
               (precisa de CRM ou de formulário); o Início fica no painel da mídia (PD-083)
nunca          zero, exemplo ou "Conectar" de um conector que não existe
```

Why:
Decidida por Claude com a autorização do usuário ("tome todas as decisões, eu só reviso", 2026-10-15 à noite), dentro da regra da PD-087. Mostrar a fonte que falta diz o que a área vai fazer e não promete número. Referência de mercado: Supermetrics e Windsor.ai (catálogo de conectores por categoria, com o estado de cada um; conectar é autorizar e escolher a conta, como na PD-043).

Impacts:
PD-060 · PD-074 (no change) · PD-069 (nota) · C36 · screen-contracts.md (03 · 03.2 · 06 · 12 · 14 · 16) · information-architecture.md · v1-scope.md · `src/features/integrations/*` · `src/features/commerce/sem-loja.tsx` · `server/dashboards/predefinidos.ts` · `src/lib/mql.ts`

---

## PD-096 — Quem só olha: sem perfil novo; o link do dashboard atende

Status: Accepted
Date: 2026-10-16
Mantém PD-053 (Administrador e Membro por empresa) e PD-078 (quem gerencia o espaço).

Decision:
```
perfis         Administrador e Membro por empresa (PD-053); quem gerencia o espaço é quem o criou (PD-078); sem perfil
               "Leitor" ou "Convidado só leitura" por enquanto
quem só olha   recebe o link público do dashboard (PD-091) ou o relatório por e-mail (PD-092): vê o dado vivo ou o
               retrato, sem conta, sem ocupar vaga do plano e sem ver conversas, metas ou configurações
quando rever   pedido de alguém que precise de várias telas com login, sem poder mudar nada (o cliente da agência que
               quer navegar pelo Desempenho, por exemplo)
```

Why:
Decidida por Claude com a autorização do usuário ("tome todas as decisões, eu só reviso", 2026-10-15 à noite). Um perfil de leitura muda a regra de cada função que grava (hoje o Membro cria metas e faz triagem · PD-083), o convite e a contagem de vagas; o link cobre o caso mais comum, o dono ou o cliente da agência que quer ver o número. Referência de mercado: Notion e Linear têm convidado com acesso limitado como papel à parte; antes disso, o link público (Looker Studio, Databox) resolve quem só olha.

Impacts:
PD-053 (no change) · C38 · screen-contracts.md (12 · 16.3) · v1-scope.md

---

## PD-097 — O resultado é o que a conta otimiza: conversas como terceiro resultado, escolhido sozinho

Status: Accepted
Date: 2026-10-19
Amplia PD-048 (vocabulário por empresa) e PD-081 (o evento que vira resultado). Resolve L-002 e, para conta de mensagens, L-003.

Decision:
```
resultados     venda (Conversões · CPA · compras de todos os canais), lead (Leads · CPL) e, novo, conversa
               (Conversas · Custo por conversa · conversas iniciadas por mensagem: WhatsApp, Direct, Messenger)
automático     por padrão, a empresa segue o que as campanhas otimizam, pesado pelo investimento dos últimos 30 dias:
               a meta de otimização do conjunto (CONVERSATIONS → conversa; LEAD_GENERATION → lead; pixel de compra →
               venda) e, sem ela, o objetivo da campanha com o evento que ela mais gera. Recalcula no fim de cada
               sincronização; trocar refaz os achados com o nome novo e grava o evento
à mão          o Administrador escolhe em Configurações › Contexto da empresa (Automático · Vendas · Leads · Conversas);
               escolher à mão desliga o automático, e "Automático" religa
receita e ROAS só para venda, como antes: conta de conversa ou lead não mostra ROAS
```

Why:
Decidida por Claude ("tem que mostrar o resultado relevante pra aquela conta", Arthur, 2026-10-19). A primeira conta real (Grand Design) anuncia para o WhatsApp: 129 conversas no mês e 1 compra, e a tela dizia "1 conversão, CPA R$ 995", com Achados calado. O Gerenciador de Anúncios resolve com a coluna "Resultados", que segue a meta de otimização de cada conjunto; somar eventos diferentes na conta inteira não faz sentido, então a conta fica com um resultado só, o de maior investimento. Pequena empresa no Brasil vende muito por conversa, e pedir para a pessoa saber o nome do evento seria jogar o problema nela.

Impacts:
PD-048 · PD-081 · `interno.acao_do_resultado` · `interno.vocabulario_da_conta` · screen-contracts.md (11 · 12) · L-002 · L-003 · glossário (PD-023: "Custo por conversa")

---

## PD-098 — Sem prévia de impacto na V1; a decisão registrada é verificada na data

Status: Accepted
Date: 2026-10-19
Supersedes a prévia de PD-034 e PD-038 na tela real (já fora desde PD-087). Resolve L-011; pede L-010.

Decision:
```
prévia         não volta na V1: calcular o efeito de um orçamento novo pede modelo de previsão que não temos
               e um número inventado quebra a confiança (R-01)
no lugar       a decisão do achado guarda o critério e a data; na data, a regra relê a janela e o achado sai
               de acompanhamento (resolvido se dentro do critério; de volta a Precisa de ação, com o sino, se fora)
T4             jobs-to-be-done.md › T4 passa a dizer isso
```

Why:
Decidida por Claude. O gestor (persona G) quer saber se funcionou, não um palpite antes; a verificação na data é o que fecha o ciclo da J2 e hoje não existe (L-010). Ferramentas de mercado que mostram previsão (o "resultados estimados" da própria Meta) têm o dado do leilão; nós não.

Impacts:
PD-034 · PD-038 · jobs-to-be-done.md (T4) · L-010 · L-011

---

## PD-099 — Conta da pessoa: trocar senha e e-mail, sair de todos os aparelhos, excluir a conta

Status: Accepted
Date: 2026-10-19
Fecha o "contrato à parte" da PD-079. Resolve a decisão de L-012 (a implementação segue aberta).

Decision:
```
Configurações › Sua conta   trocar a senha (pede a atual), trocar o e-mail (confirmação no novo endereço),
                            sair de todos os aparelhos, excluir a conta
excluir                     confirma digitando o e-mail; apaga a pessoa e os dados pessoais; o espaço de trabalho
                            que só ela administra precisa de outro Administrador antes, ou é excluído junto, com aviso
quando                      antes de abrir para o primeiro cliente pagante
```

Why:
Decidida por Claude. Excluir a conta é direito do titular na LGPD (art. 18) e a Meta pede o caminho de exclusão no app; trocar senha e e-mail logado é o mínimo de qualquer SaaS (Linear, Notion, RD Station). Tudo existe no Supabase Auth.

Impacts:
PD-079 · screen-contracts.md (12) · L-012

---

## PD-100 — Plano: sem cobrança automática na V1; "Solicitar adicional" no limite

Status: Accepted
Date: 2026-10-19
Resolve a decisão de L-014 (a implementação segue aberta).

Decision:
```
cobrança       fora da V1: contrato e boleto ou Pix fora do produto, como os créditos (PD-057)
no limite      onde hoje o botão some (Adicionar empresa, Convidar), aparece "Solicitar adicional", que manda o pedido
               ao time por e-mail, igual ao pedido de créditos, e avisa a pessoa no sino quando for liberado
```

Why:
Decidida por Claude. Os primeiros clientes chegam pela venda consultiva da Escale, não por cadastro sozinho; cobrança
no cartão é trabalho grande para poucos contratos. Mas beco sem saída no limite é P1 (R-1x da régua): o pedido resolve.

Impacts:
PD-053 · PD-057 · PD-074 · screen-contracts.md (12) · L-014

---

## PD-101 — Operação interna pelo SQL Editor, com roteiro escrito, até 10 clientes

Status: Accepted
Date: 2026-10-19
Resolve L-015.

Decision:
```
V1            recarga de créditos, andamento de serviço e falha de integração seguem pelo SQL Editor do Supabase,
              com um roteiro em docs/operacao.md (o comando, quem pode, o que conferir depois)
rever         com 10 espaços pagantes ou quando alguém fora do time técnico precisar operar
```

Why:
Decidida por Claude. Um painel é uma segunda aplicação para manter; com poucos clientes o custo não se paga, e as funções do banco já conferem e registram tudo.

Impacts:
L-015 · docs/operacao.md (novo)

---

## PD-102 — Sair de uma empresa e arquivar empresa

Status: Accepted
Date: 2026-10-19
Ajusta PD-053 ("remover, não a si mesmo"). Resolve a decisão de L-016 (a implementação segue aberta).

Decision:
```
sair          qualquer pessoa sai de uma empresa em Configurações, menos o último Administrador dela
arquivar      quem gerencia o espaço (PD-078) arquiva uma empresa: some do seletor, a sincronização para, os dados
              ficam 30 dias e voltam com Desarquivar; depois disso são apagados. Arquivar libera a vaga do plano
```

Why:
Decidida por Claude. Agência (persona A) perde cliente e precisa liberar a vaga; arquivar com prazo evita a exclusão por engano, como no Google Ads (conta cancelada pode ser reativada).

Impacts:
PD-053 · PD-078 · screen-contracts.md (12) · L-016

## PD-128 — Configurações sem Plano e Créditos; Sistemas integrados e "Trocar conta da Meta"

Status: Accepted
Date: 2026-10-20
Decidida pelo Arthur e pelo William na reunião de 19/10 ("tira esses dois"); o desenho do canto é do Claude. Revê o contrato 12.

Decision:
```
abas          Espaço de trabalho · Contexto da empresa · Usuários e perfis · Notificações (saem Plano e Créditos de IA;
              /settings?secao=billing|creditos cai em Espaço de trabalho)
espaço        empresas, vagas, modelo de IA (com "Usar no Claude ou no ChatGPT" → /conectar-ia), fuso e moeda
sistemas      cartão "Sistemas integrados" em Espaço de trabalho: cada fonte conectada da empresa, a conta e o estado;
integrados    "Abrir Integrações"; conectar, tentar de novo e desconectar seguem em Integrações
trocar conta  botão "Trocar conta da Meta" (Administrador, com a Meta conectada) abre o mesmo diálogo de Integrações
```

Why:
O William vende a plataforma junto com o serviço e a pessoa usa a própria IA (PD-131): plano e saldo deixaram de ser assunto da tela. Na reunião, o Arthur procurou a troca da conta da Meta primeiro em Configurações; o atalho evita a ida a Integrações para a tarefa mais comum.

Impacts:
screen-contracts.md (12) · information-architecture.md (Configurações) · `src/features/settings/settings-screen.tsx` · `src/features/settings/sistemas-integrados.tsx` · `creditos-empresa-real.tsx` e `creditos.ts` removidos

## PD-129 — O dossiê da empresa: gerado pela IA a partir do site, editável, contexto de toda a IA

Status: Accepted
Date: 2026-10-20
Substitui o Contexto da empresa da PD-093 (os campos de hoje entram no dossiê, menos Canais). Contrato entre frentes do plano de 20/10.

Decision:
```
campos        marca · domínio · site · tipo de negócio (loja virtual, serviços, software por assinatura, negócio local,
              cursos e infoprodutos, indústria ou venda para empresas, outro) · segmento · idioma · onde vende · sobre ·
              principais produtos ou recursos · tópicos (até 15) · vantagem competitiva · clientes-alvo · objetivos;
              sem Canais; nome e resultado da mídia (PD-097) seguem na mesma tela
preencher     "Preencher pelo site": a API lê a página inicial e até duas internas (sobre, produtos, serviços, planos), só
              na internet pública, e a IA preenche o formulário; "Conversar com a IA": uma pergunta por vez, cada resposta
              preenche o formulário; o formulário é o modo guiado. Nada é salvo antes de "Salvar alterações"
quem          o Administrador edita e salva; o Membro lê; qualquer pessoa da empresa pode pedir a geração (não salva)
contrato      GET/PUT /api/empresas/:empresa/dossie · POST …/dossie/gerar { site } · POST …/dossie/conversa;
              no servidor, lerDossie(db, empresa) e dossieEmTexto(d) (server/ia/dossie.ts)
quem lê       o Perguntar à IA e todos os agentes recebem o dossiê no system prompt; o Mercado e o Monitor de GEO leem pelo
              contrato; o conector MCP tem a ferramenta dossie_da_empresa
custo         a IA do espaço (PD-130), medida como "dossie", sem crédito (PD-131)
```

Why:
Pedido do William (19/10): "um grande dossiê já preenchido", como o resumo do negócio do Ubersuggest, e a opção de conversar ("ele vai perguntando"), sem perguntar os canais. Mercado e GEO precisam do mesmo resumo para sugerir concorrentes e prompts, então ele vira um contrato com um dono só. Os campos que já existiam ficam nas colunas de sempre: os agentes de antes continuam lendo sem mudança.

Impacts:
screen-contracts.md (12 › Contexto da empresa) · PD-093 (nota) · `supabase/migrations/20261020140100_ia-config-mcp_dossie_e_ia_da_pessoa.sql` · `server/ia/dossie.ts` · `server/ia/site.ts` · `server/rotas/dossie.ts` · `server/ia/copiloto.ts` · `server/ia/agentes/agente.ts` · `src/features/settings/contexto-da-empresa.tsx` · `src/features/settings/conversa-do-dossie.tsx` · `src/lib/conta/dossie.ts` · `src/lib/conta/empresa.ts`

## PD-130 — A IA da pessoa: chave da Anthropic, da OpenAI ou do OpenRouter

Status: Accepted
Date: 2026-10-20
Revê a PD-088 nas linhas "fornecedor" e "chave" (o OpenRouter deixa de ser o único). Técnica: ADR-003 (nota).

Decision:
```
chaves        três, por espaço, todas cifradas no cofre (CHAVE_DOS_TOKENS, presas ao espaço e ao fornecedor): a da
              Anthropic (modelos Claude), a da OpenAI (modelos GPT) e a do OpenRouter (todos os da lista, por login ou
              colada). A chave direta é conferida no fornecedor antes de guardar; a tela mostra só o final dela
quem responde 1. a chave direta do fornecedor do modelo escolhido; 2. o OpenRouter do espaço; 3. a outra chave direta, com o
              modelo daquele fornecedor (Claude Sonnet 5.5 ou GPT-6.1 Sol); 4. a reserva da plataforma (PD-131)
modelo        a mesma lista curta; cada modelo diz se roda pela chave direta ou só pelo OpenRouter (Gemini)
onde          Integrações › Inteligência artificial: linhas Anthropic, OpenAI, OpenRouter, Modelo (com "Responde agora: …,
              pela chave …") e Claude e ChatGPT (o conector, PD-132)
assinatura    a assinatura do Claude ou do ChatGPT não entra na plataforma: os termos proíbem guardar o login dela
              (pesquisa de 20/10); ela é usada pelo conector MCP, no app da própria IA (PD-132)
```

Why:
Reunião de 19/10: "cada pessoa conecta a própria IA" e a The Growth não paga IA. A pesquisa dos termos (clis.md) mostrou que chave de API é o caminho permitido nos dois fornecedores; quem tem o Claude Max ganha crédito de API por mês e usa pela chave. O OpenRouter fica para quem quer um fornecedor só.

Impacts:
PD-088 (nota) · ADR-003 (nota) · screen-contracts.md (14.1) · `server/ia/modelo.ts` · `server/ia/configuracao.ts` · `server/rotas/ia-config.ts` · `src/features/integrations/ia-do-espaco.tsx` · `src/lib/conta/ia.ts` · migration da PD-129

## PD-131 — Créditos de IA saem do produto; a reserva da plataforma tem limite

Status: Accepted
Date: 2026-10-20
Supersede a PD-057 (créditos, franquia, compra) e, na PD-088, as linhas "reserva" e "créditos". Mantém a medição (Q49 · PD-084). Decisão do Arthur na revisão do plano (20/10).

Decision:
```
créditos      saem: nenhuma tela mostra saldo, custo em créditos ou "Comprar créditos"; o servidor não bloqueia nem
              debita (Perguntar à IA, Agentes, Dashboards, Resumos da IA, dossiê); as tabelas de crédito ficam no banco,
              sem uso
medição       todo uso segue em interno.uso_da_ia, agora com a origem da chave (espaco · anthropic · openai ·
              plataforma); a área é um nome livre no formato ^[a-z][a-z-]{2,30}$ (dossie, geo, mercado…)
reserva       sem chave nenhuma, a IA usa OPENROUTER_API_KEY até US$ 3 por espaço no mês (LIMITE_DA_RESERVA_USD em
              server/ia/modelo.ts), somando tudo, inclusive a leitura do achado e os Insights; passou disso, a IA responde
              ia_limite_da_reserva e a tela leva a Integrações › Inteligência artificial
relatórios    "Gerar agora" abre a execução por relatorio_abrir, sem reserva; a agenda segue em relatorio_iniciar e a
              reserva, quando há saldo, volta na conclusão
```

Why:
"A IA roda na chave da pessoa; sem chave, usa a da plataforma com limite de uso" (Arthur, 20/10). Crédito sem venda de crédito vira só um bloqueio. A reserva deixa o produto funcionar no primeiro dia (Comece por aqui, dossiê pelo site) sem a The Growth pagar a IA de ninguém além de um teto conhecido: US$ 3 por espaço cobre umas 100 perguntas no modelo padrão. Decidida por Claude: o valor do teto.

Impacts:
PD-057 (Superseded) · PD-088 (nota) · PD-064 · PD-085 · PD-090 · PD-091 · PD-092 (o preço de cada uma deixa de valer) · CLAUDE.md (créditos) · screen-contracts.md (05 · 06.1 · 08 · 12 · 16.2: avisos de custo, cada frente tira os seus) · `server/rotas/ia.ts` · `server/rotas/agentes.ts` · `server/rotas/dashboards.ts` · `server/rotas/relatorios.ts` · `server/relatorios/executar.ts` · `src/components/domain/credits-note.tsx` · migration da PD-129

## PD-132 — Conector MCP: a The Growth dentro do Claude e do ChatGPT da pessoa

Status: Accepted
Date: 2026-10-20
Novo. Telas 21 e 21.1.

Decision:
```
servidor      MCP remoto em /api/mcp (HTTP streamable, sem sessão, respostas em JSON), na mesma função da Vercel
login         OAuth 2.1 do próprio Supabase Auth (servidor OAuth do projeto: PKCE e registro dinâmico de cliente); a API
              publica /.well-known/oauth-protected-resource (aponta para <SUPABASE_URL>/auth/v1) e repassa os metadados
              do Supabase em /.well-known/oauth-authorization-server; a tela de consentimento é /autorizar-ia
token         uma sessão da pessoa criada para o app da IA (com client_id): as ferramentas leem o banco com ela e a RLS
              decide, como nas telas; as outras rotas da API recusam esse token (só o MCP o aceita)
ferramentas   só leitura: listar_empresas · dossie_da_empresa · resumo_do_periodo · campanhas · criativos · achados ·
              metas; concorrentes, anúncios e GEO entram quando as frentes Mercado e GEO publicarem os dados
tela          /conectar-ia "Conecte a The Growth à sua IA": endereço do conector, passo a passo para Claude, ChatGPT, Codex
              e Claude Code, o que a IA lê e os apps conectados (desconectar); entra por Integrações › Inteligência
              artificial e por Configurações › Espaço de trabalho; fora do menu
marca         "funciona com o Claude e o ChatGPT" em texto; sem logotipo nem nome deles no nome do produto (termos)
```

Why:
É o que o VK Metrics faz ("Conecte a VK Metrics à sua IA") e o único jeito de a pessoa usar a assinatura dela sem a The Growth guardar o login, que os termos proíbem (pesquisa de 20/10). Não gasta computação nem IA da The Growth. O Supabase Auth já é o login (ADR-002) e tem servidor OAuth 2.1 com registro dinâmico, então não há um segundo sistema de login para manter. Escrita pelo conector fica para depois: ler já atende a pergunta do dia a dia. Limite conhecido: o token é uma sessão da pessoa no Supabase; a API o recusa fora do /api/mcp, mas o PostgREST direto ainda aceitaria escrita pelas funções do banco (próximo passo: as funções que gravam recusarem token com client_id).

Impacts:
screen-contracts.md (21 · 21.1) · information-architecture.md (rotas fora do menu) · ADR-002 (nota: servidor OAuth ligado no projeto) · `server/rotas/mcp.ts` · `server/app.ts` · `vercel.json` · `vite.config.ts` · `src/features/conectar-ia/*` · `src/app/router.tsx` · `scripts/mcp-teste.ts`

---

## PD-157 — Documentos de Conhecimento são POPs, um por cargo

Status: Accepted
Date: 2026-10-20
Revê PD-072 (a lista de documentos da galeria). Decidida por Claude, a partir da reunião de 19/10 (Arthur e William).

Decision:
```
cada documento   um POP que responde a uma pergunta prática, de 5 a 8 páginas, com a mesma estrutura:
                 para que serve e em que momento da empresa usar · passo a passo · exemplo preenchido ·
                 checklist · erros comuns · como fazer na The Growth
formatos         PDF com a identidade da marca (Poppins e Geist embutidas) · DOCX em Arial, para preencher ·
                 XLSX com aba de instruções, exemplo preenchido e fórmulas explicadas
saem             Calendário comercial 2026 · Modelo de relatório mensal (a plataforma já faz em Relatórios)
cargos           um documento por cargo (8), e o Modelo de organograma diz qual time usar em cada momento da
                 empresa e aponta para eles
nomes            Matriz de campanhas → Mapa de campanhas do funil · Calculadora de metas → Calculadora de
                 investimento pela meta
rodapé           "The Growth · Conhecimento · <documento>", com o rótulo numa constante só (`AREA` em marca.py)
```

Why:
Reunião de 19/10: os documentos "começa bem, aí é só isso", "só tá feio"; "dá pra fazer de cinco páginas e valorizar
o conteúdo"; "em vez de ele ter oito cargos, um cargo de cada coisa"; "calculadora de metas, matriz de campanhas, nem
sei o que é isso"; o calendário "não faz sentido"; o relatório "já tem na plataforma". O DOCX em Inter fazia o Pages
avisar fonte não instalada.

Impacts:
PD-072 · screen-contracts.md (10, Decision log) · `src/content/materiais.ts` · `public/materiais/*` · `scripts/materiais/*` (README com o padrão)

---

## PD-122 — Integrações em cartões: estado, frescor, o número de 30 dias e o que cada fonte liga

Status: Accepted
Date: 2026-10-20
Revê a lista da PD-095 (o layout, não a regra do "Em breve"). Reunião de 19/10 ("deixa mais bonitinho", William).

Decision:
```
tela           cada grupo (Mídia · Análise do site · E-commerce e CRM, adicionais) vira uma grade de cartões, um por fonte:
               nome e selo de estado (PD-055) · o que a fonte traz · a conta · o frescor ou a falha · a barra da
               importação do histórico (primeira sincronização) · o número principal dos últimos 30 dias com a
               minilinha da biblioteca de widgets (PD-104) · "Liga: …" (as áreas que ela alimenta) · as ações
grade          1, 2 ou 3 colunas pela largura do conteúdo (container query), não da janela: com o Perguntar à IA
               aberto, cai uma coluna
em breve       o mesmo cartão, quieto, com "Em breve" e sem botão nem número (PD-095); fonte com conector mas sem o
               app configurado no deploy também fica "Em breve"
número         Meta Ads: investimento · GA4: sessões · Search Console: cliques · Nuvemshop: receita · CRM: negócios
               criados; só com a fonte ativa e com dado
IA do espaço   segue em lista própria, abaixo (contrato 14.1), sem mudança
```

Why:
Decidida por Claude. Supermetrics, Windsor.ai e o painel de apps do Ubersuggest mostram o catálogo em cartões com o estado de cada conector; o cartão cabe o que a lista não cabia (o que a fonte liga, o número que prova que ela está entregando). O número de 30 dias responde a pergunta de quem abre a tela ("está funcionando?") sem abrir outra tela.

Impacts:
PD-095 (layout) · screen-contracts.md (14) · `src/features/integrations/*` (`cartao-de-fonte.tsx` · `estado-da-fonte.ts` · `fontes.ts` · `integracoes-empresa-real.tsx`) · `GET /api/empresas/:id/fontes`

---

## PD-123 — GA4 e Search Console por um OAuth do Google

Status: Accepted
Date: 2026-10-20
Antecipa a parte de GA4 da fase 5 (PD-060); Google Ads segue "Em breve". Arthur, 2026-10-20: "Integrações: todas".

Decision:
```
conectar       um cliente OAuth do Google (GOOGLE_CLIENT_ID · GOOGLE_CLIENT_SECRET) serve às duas fontes; cada uma pede
               só o escopo dela (analytics.readonly · webmasters.readonly), com acesso offline: guarda o token de
               renovação, cifrado (server/fontes/cofre.ts); retorno em <APP_URL>/api/fontes/google/retorno
conta          GA4: a propriedade (Admin API, com fuso e moeda dela) · Search Console: o site (domínio ou prefixo; o não
               verificado aparece sem poder escolher); uma por empresa, como na PD-043
GA4            por dia: sessões, sessões engajadas, novos usuários, eventos-chave (conversões), receita e transações,
               no total, por canal (o agrupamento padrão, em português) e por campanha (UTM); usuários ativos ficam de
               fora porque não somam entre dias
Search Console por dia: cliques, impressões e posição (ponderada pelas impressões, para somar), no total e, nos últimos
               90 dias, por consulta e por página; o dia é o do Pacífico, como o Search Console conta
falha          renovação vencida ou revogada (invalid_grant) pede Reconectar; em modo de teste do Google, isso acontece
               em 7 dias
```

Why:
Decidida por Claude. Um cliente OAuth para os dois é o que o Google recomenda e o que o Arthur cadastra uma vez. Pedir o escopo de cada fonte separado mostra à pessoa só a permissão daquilo que ela está ligando.

Impacts:
PD-060 · `server/fontes/google.ts` · `server/rotas/fontes-novas.ts` · `.env.example` · `server/ambiente.ts`

---

## PD-124 — Nuvemshop pelo app de parceiro: a loja é a conta

Status: Accepted
Date: 2026-10-20
Revê PD-074 e PD-095 para a Nuvemshop (Shopify segue "Em breve").

Decision:
```
conectar       app de parceiro (NUVEMSHOP_APP_ID · NUVEMSHOP_CLIENT_SECRET); a loja autoriza e volta em
               <APP_URL>/api/fontes/nuvemshop/retorno; o token não vence e fica cifrado; a loja que autorizou é a
               conta, sem passo de escolha (conectada → primeira sincronização direto)
dado           por dia de criação, no horário de Brasília: pedidos (sem os cancelados), pedidos pagos, receita dos pagos
               e clientes novos; por produto: unidades, receita e pedidos (dos pagos)
E-commerce     com a Nuvemshop conectada, a tela de E-commerce diz isso e leva aos dashboards E-commerce e Produtos;
               as abas próprias (Produtos, Clientes, Auditoria) seguem sem número até ter contrato novo
```

Why:
Decidida por Claude. A conta vir da autorização tira um passo que não tem escolha a fazer (o login da Nuvemshop já é de uma loja). Mostrar a loja nos dashboards prontos entrega o número sem tela nova; as abas do E-commerce pedem contrato e ficam para quando o Arthur pedir.

Impacts:
PD-074 · PD-075 · PD-095 · `server/fontes/nuvemshop.ts` · `src/features/commerce/sem-loja.tsx` · screen-contracts.md (03)

---

## PD-125 — CRM: RD Station CRM pelo token, HubSpot por OAuth

Status: Accepted
Date: 2026-10-20
Revê PD-069 e PD-095 para os dois CRMs (Pipedrive segue "Em breve").

Decision:
```
RD Station CRM o Administrador cola o Token da instância (sem app nem variável); a API confere no RD e a conta é o
               token (o id é um resumo dele, que não o revela; o nome são os funis); token trocado no RD pede
               Reconectar ("Trocar token")
HubSpot        app público (HUBSPOT_CLIENT_ID · HUBSPOT_CLIENT_SECRET), escopos crm.objects.deals.read e
               crm.objects.contacts.read; retorno em <APP_URL>/api/fontes/hubspot/retorno; o portal é a conta; guarda o
               token de renovação, cifrado
dado           por dia: negócios criados (e valor), ganhos (e valor vendido) e perdidos, pela data de fechamento;
               contatos novos (só HubSpot); retrato diário do funil aberto por etapa (quantidade e valor), na ordem
               dos funis
um CRM         a empresa pode ligar os dois; as telas leem o HubSpot primeiro e, sem ele, o RD Station CRM
```

Why:
Decidida por Claude. O token da conta é o caminho que o RD oferece para integração própria e o único que não depende de cadastro de app; o HubSpot só dá token de leitura de portal alheio por app OAuth. O retrato do funil é o que a pessoa de vendas olha primeiro e não sai da soma por dia.

Impacts:
PD-069 · PD-095 · `server/fontes/rdstation.ts` · `server/fontes/hubspot.ts` · `src/features/integrations/conectar-fonte-dialog.tsx`

---

## PD-126 — Fontes novas no mesmo trilho da Meta Ads: `fonte_dias` e a mesma agenda

Status: Accepted
Date: 2026-10-20
Amplia PD-081 e PD-082 para as fontes novas.

Decision:
```
conexão        a mesma tabela `conexoes` (a lista de fontes só cresce), o mesmo token cifrado, os mesmos estados e
               falhas (PD-055), o mesmo "Tentar agora" e o mesmo desconectar (os dados ficam)
agenda         a mesma fila de hora em hora do Supabase Cron (/api/tarefas/sincronizar): 13 meses na primeira
               sincronização, em janelas de 30 dias; de hora, os últimos 3 dias; 1x por dia, os últimos 28
dado           `fonte_dias`: fonte, recorte (total · canal · campanha · consulta · página · produto · etapa), chave e
               dia, com valores somáveis; cada janela troca o que tinha (o que a fonte deixou de mandar sai)
leitura        `fonte_somas` (sessão da pessoa, membro da empresa): soma por dia, por chave, por dia e chave, ou o
               retrato do último dia; as fórmulas (taxas, ticket, posição média) saem no servidor
trocar conta   a anterior sai quando a primeira sincronização da nova termina (Q33 A)
```

Why:
Decidida por Claude. Uma tabela genérica de métricas somáveis serve às cinco fontes sem uma tabela por fonte, e a fila da Meta já resolve concorrência, prazo, falha e aviso. Valor somável é o que deixa qualquer período sair do banco sem reimportar.

Impacts:
PD-081 · PD-082 · `supabase/migrations/20261020140000_integracoes_fontes_novas.sql` · `scripts/db-test/integracoes_fontes_novas.test.sql` · `server/fontes/sincronizar.ts` · `server/fontes/conector.ts` · `server/fontes/conectores.ts`

---

## PD-127 — O que as fontes novas destravam: dashboards prontos, agentes, Perguntar à IA e "Sistemas integrados"

Status: Accepted
Date: 2026-10-20
Revê PD-091 e PD-095 nos predefinidos e PD-090 nos agentes.

Decision:
```
dashboards     com número quando a fonte está conectada: Pago vs orgânico (GA4: canais, campanhas UTM, conversões),
               Busca orgânica (novo; Search Console: consultas e páginas), E-commerce e Produtos (loja), Vendas (CRM:
               negócios, vendas, taxa de ganho e o funil aberto por etapa); peças do mesmo spec, com métricas e
               dimensões da fonte; Meta Ads vs Google Ads segue "Precisa de Google Ads"
por prompt     o criar por prompt segue só com a Meta Ads; pedido de GA4, Search Console, loja ou CRM leva ao pronto
link público   dashboard com peça de GA4, loja ou CRM ainda não abre por link (`link_sem_fonte`): o link lê só a mídia
agentes        Analista de funil, Especialista em rastreamento e Analista de e-commerce rodam com GA4 ou loja
               conectados; o Gestor de CRM lê o CRM quando há; todos com a ferramenta consultar_fontes
Perguntar à IA a mesma ferramenta: responde com GA4, Search Console, loja e CRM quando conectados
API            GET /api/empresas/:id/fontes: as fontes conectadas (nome, categoria, estado, conta, frescor, caminho) e
               o número de 30 dias, para Configurações › Sistemas integrados e para os cartões de Integrações
```

Why:
Decidida por Claude. Os prontos já diziam o que iam mostrar; com o conector, mostrar é cumprir a promessa sem tela nova. O link público fica para depois porque o banco limita o que o anônimo lê à mídia, e abrir as fontes novas pede outra função com grant a `anon`.

Impacts:
PD-090 · PD-091 · PD-095 · screen-contracts.md (16 · 08) · `server/dashboards/fontes.ts` · `server/dashboards/predefinidos.ts` · `server/rotas/dashboards.ts` · `server/ia/ferramentas.ts` · `server/ia/agentes/*` · `server/ia/copiloto.ts`

---

## PD-103 — The Growth OS: menu com Agentes, Mercado e Conhecimento; Formações e Serviços ocultos

Status: Accepted
Date: 2026-10-20
Substitui PD-065 (o menu). Revê PD-044 e PD-023 (os nomes de menu do print: "Marketing OS" sai) e PD-094 (Formações e Serviços seguem no código, fora do produto). Pedido da reunião de 19/10 (README da reunião › O que muda no geral).

Decision:
```
● Início                 /                visões e Insights
● Agentes                /agents          era Marketing OS; sobe para logo abaixo do Início
● Inteligência           abre e fecha
  ○ Dashboards           /dashboards
  ○ Relatórios           /reports
  ○ Metas                /goals
● Mercado                abre e fecha     era Análise competitiva
  ○ Concorrentes         /competitors     beta até a frente Mercado tirar
  ○ Tendências           /trends          página nova, "em breve" até a frente Mercado entregar
● Monitor de GEO         /geo             beta até a frente GEO tirar
● Conhecimento           /processes       era Processos (a galeria de documentos, PD-072)
● Administração          abre e fecha
  ○ Integrações          /integrations
  ○ Configurações        /settings
ocultos                  /learn, /learn/*, /services levam ao Início
```
- O produto aparece como **The Growth OS** no título da página, no Entrar e no título do link público; o logotipo vetorial segue igual (PD-045).
- Formações e Serviços saem do menu, da paleta, dos atalhos (`g f` e `g s` saem; `g o` abre Concorrentes) e de todo link que leva a eles (o "Ver Serviços" do rodapé de Conhecimento). A validação do certificado (`/certificados/:codigo`) continua aberta: é página pública de quem já recebeu um.
- Rótulos novos nas telas: "Agentes" (cabeçalho, contexto do Perguntar à IA, textos que citavam o Marketing OS), "Concorrentes", "Conhecimento" ("Material de Conhecimento" no chip do agente).

Why:
Pedido explícito do Arthur e do William em 19/10 ("é o que a galera mais vai usar"; "a gente botou o nome errado aqui no Marketing OS"). O produto passa a se chamar The Growth OS no domínio os.thegrowthco.com.br.

Impacts:
information-architecture.md (Navegação) · screen-contracts.md (06 Agentes, 08 Conhecimento, 17 e 17M Concorrentes, 18 Tendências) · src/components/shell/nav.ts · router · CLAUDE.md (o menu)

---

## PD-104 — Biblioteca única de widgets: um formato, um renderizador, no chat, nos dashboards, nos relatórios e no link

Status: Accepted
Date: 2026-10-20
Amplia PD-070 e PD-091 (as peças dos dashboards viram widgets da biblioteca). Pedido da reunião de 19/10 (Padrão) e do Arthur em 20/10.

Decision:
```
formato        shared/widgets/esquema.ts (zod, importado pela API e pela tela pelo alias @shared):
               { tipo, titulo, subtitulo, unidade, moeda, periodo, comparacao, fonte, largura, dados }
tipos (30)     numero · numeros · linha · area · area_empilhada · barras · barras_agrupadas · barras_empilhadas ·
               barras_horizontais · combinado · rosca · pizza · funil · cascata_meta · cascata · progresso_meta ·
               medidor · ritmo_meta · mapa_de_calor · dispersao · ranking · tabela · grade_criativos · criativo ·
               comparacao · antes_depois · leitura_ia · insights · lista · sparkline
contas         shared/widgets/calculos.ts (formatar, variação com o sentido da métrica, cascata da meta, ritmo)
texto          shared/widgets/resumo.ts (o widget em uma frase: leitor de tela, IA, copiar)
renderizador   src/components/widgets (WidgetCartao · CorpoDoWidget · GradeDeWidgets), sobre o chart do shadcn
               (Recharts); o que não é eixo (números, criativos, insights, funil, mapa de calor) em HTML com os tokens
galeria        /dev/widgets, só em desenvolvimento
```
- **Cascata da meta** (Arthur, 05/11, no lugar da ordem de notas/c-v4-00-11.md): quatro barras do zero, na ordem em que se lê: Até hoje → Esperado hoje (o ritmo da meta, mais claro) → Meta do mês → Projeção (onde o mês fecha no ritmo atual). A diferença de hoje e a do fim do mês vão para a frase embaixo. Saem a sigla MTD e a dupla Tendência e Previsão, que confundia. Só para metas de volume (resultado, orçamento).
- Número que falta é `null` (nunca zero inventado); miniatura só `https` ou nula; link só caminho interno (no link público a tela não leva para dentro).
- Os dashboards (lista, prévia da conversa e link público) desenham as peças pela biblioteca (`widgetDaPeca`): números → números grandes, série → linha, barras por dia → barras, por entidade → barras horizontais, tabela → tabela.
- Gráfico e cartão visual novo só pela biblioteca (regra 8 do plano de 20/10).

Why:
Decidida por Claude a partir do pedido ("vários componentes de gráfico que sirvam como widget no chat e nos dashboards"; "vou mandar ele botar uns 30"). Um formato só deixa a IA, as telas e o link falarem a mesma língua e o número sair igual em todo lugar.

Impacts:
PD-070 · PD-091 · screen-contracts.md (05, 16.1, 16.2, 16.3) · server/dashboards · src/features/dashboards

---

## PD-105 — Caixa de conversa única, com microfone, e a IA respondendo com widgets

Status: Accepted
Date: 2026-10-20
Amplia ADR-001 e PD-058 (conversa sobre AI Elements) e o contrato 05.

Decision:
```
caixa          src/components/conversa/caixa-de-conversa.tsx, sobre o PromptInput do AI Elements: campo, microfone,
               imagens (clipe, colar, arrastar) e sugestões; quem usa decide o que acontece ao enviar
microfone      ditado em português (Web Speech API, pt-BR); o texto entra no campo enquanto a pessoa fala e não envia
               sozinho; some quando o navegador não tem reconhecimento de fala; erro de permissão dito na caixa
widgets na IA  a ferramenta mostrar_widget (server/ia/widgets.ts): a IA escolhe a forma (tipo, métricas, nível,
               período) e o servidor monta o widget com o dado do banco, inclusive a grade de criativos com miniatura;
               a resposta leva a parte data-widget e a conversa desenha entre a evidência e os números
selo           na grade de criativos da IA, até as regras do William: pouco investimento (< 5% do total) fica cinza;
               entre os outros, o melhor e o pior na métrica pedida ficam verde e vermelho, o resto amarelo
```
- O Perguntar à IA passa a usar a caixa e a ferramenta. As outras telas com conversa (Início, Agentes, Dashboards, Relatórios, Metas, Contexto da empresa, link público) usam a mesma caixa quando forem refeitas.
- A IA nunca escreve número nem endereço de miniatura no widget: o banco dá o dado; o modelo recebe o resumo em texto para citar o mesmo número.

Why:
Pedido da reunião ("um chatzinho aqui", "tem que botar o microfonezinho"; o chat do VK Metrics responde "os 3 criativos com maior ROAS" com cartões de miniatura). Decidida por Claude a forma: a IA pede o widget e o servidor monta, para o número do gráfico ser sempre o do banco.

Impacts:
contrato 05 · ADR-001 · server/rotas/ia.ts · server/ia/copiloto.ts

---

## PD-106 — Perguntar à IA: a resposta só fecha quando chega inteira; saudação e falha sem o rótulo "dado"

Status: Accepted
Date: 2026-10-20
Ajusta PD-016 (padrão de evidência) e PD-064 no Perguntar à IA. Corrige os defeitos 1 e 11 da reunião de 19/10.

Decision:
```
responder      lido campo a campo: número onde o schema pedia texto vira texto, campo torto sai sozinho, a resposta
               só falta sem "dado"; a conversa só para com uma resposta válida (um responder recusado volta ao modelo)
sem resposta   "Não consegui responder agora. Tente de novo." sem o rótulo "dado:" e com o botão Tentar de novo;
               o motivo (passos, ferramentas, se o modelo chamou responder) vai para o log da Vercel
saudação       resposta sem número ("Oi", "obrigado") sai sem o rótulo "dado:"
consulta       o resumo de cada consulta com acento e dinheiro em reais ("Custo por conversa R$ 7,57"), nunca a chave
               crua ("Custo_por_conversa 7.57")
créditos       o Perguntar à IA e os dashboards não bloqueiam por saldo, não cobram e não mostram custo (decisão do
               Arthur de 20/10: créditos saem do produto · PD-131); o uso e o custo seguem medidos no servidor
```

Why:
Os logs da Vercel da reunião (00:48–00:57 UTC de 20/10) já não existiam (o plano Hobby guarda 1 hora). Pelo código, a causa mais provável das quatro falhas é a validação estrita de `responder`: uma célula numérica na tabela ou um KPI torto invalidava a resposta inteira, e a conversa parava no primeiro `responder`, mesmo recusado. Foi assim nas perguntas com tabela e números ("quais criativos foram melhores?", "Como foi o mês"). O log novo confirma ou derruba a hipótese na próxima falha.

Impacts:
contrato 05 · PD-016 · PD-064 · PD-057 (no Perguntar à IA e nos dashboards)

---

## PD-107 — Miniaturas dos criativos: copiadas para o Storage na sincronização

Status: Accepted
Date: 2026-10-20
Amplia PD-081 e PD-085 (a sincronização da Meta Ads e o texto do anúncio). Corrige o defeito 2 da reunião de 19/10.

Decision:
```
busca          na sincronização com campanhas e anúncios (a primeira e a revisão diária): a imagem cheia do anúncio de
               imagem, o quadro do vídeo, a primeira do carrossel, a do link ou, por último, a miniatura da Meta
cópia          bucket público "criativos" do Supabase Storage, em <conexão>/<anúncio>-<criativo>.<ext>, até 2 MB;
               só a chave secreta escreve; até 80 por rodada e 25 s; criativo trocado ou cópia de mais de 25 dias
               copia de novo (o endereço da Meta expira)
banco          midia_entidades.criativo_meta_id · miniatura_url · miniatura_formato · miniatura_em (migration aditiva
               20261020120000_fundacao_miniaturas); leitura por miniaturas_da_empresa (Membro da empresa)
onde aparece   cartão do anúncio em Desempenho (a prévia), a grade de criativos dos widgets e a ferramenta de anúncios
               da IA; sem cópia, o quadro neutro com o ícone
```

Why:
Decidida por Claude. Bucket público porque o link do dashboard abre sem login e a imagem é a do anúncio já veiculado; o caminho leva o id da conexão e do anúncio, e a escrita é só do servidor. O resto da experiência de criativos (selo, cartões e lista, detalhe) é da frente Criativos.

Impacts:
PD-081 · PD-085 · screen-contracts.md (02.3) · server/fontes/sincronizar.ts · server/fontes/meta.ts

---

## PD-108 — Links sempre com o endereço oficial do app

Status: Accepted
Date: 2026-10-20
Ajusta ADR-002 › Q74 A (endereço dos links). Corrige o defeito 3 da reunião de 19/10.

Decision:
```
API            APP_URL; sem ele, em produção, https://os.reven.one (nunca o endereço do deploy, que era o
               projetox-phi.vercel.app); no preview, o da branch; localmente, a origem de quem chama
tela           o link público, o de confirmação do cadastro e o da senha nova saem com o endereço oficial (APP_URL no
               build, ou o domínio oficial no build de produção); só em desenvolvimento e no e2e, a origem da página
```

Why:
O link público saiu com o domínio velho porque a tela e o servidor usavam a origem de onde a pessoa estava. Decidida por Claude, sem variável nova: o APP_URL que já existia vai também para o build.

Impacts:
ADR-002 · .env.example (APP_URL) · server/ambiente.ts · src/lib/endereco-do-app.ts

Atualização 2026-11-09: o endereço oficial passa a ser https://os.reven.one (o domínio ligado ao projeto na Vercel);
os.thegrowthco.com.br saiu do projeto e não resolve mais. APP_URL de Production e o padrão do código trocados juntos.

---

## PD-110 — Mercado › Concorrentes de verdade: projeto pelo site, como o Ubersuggest

Status: Accepted
Date: 2026-10-20
Supersedes a exceção Beta da PD-087 para a Análise competitiva (o Monitor de GEO é da frente GEO).

Decision:
```
projeto        um por empresa: o site e 4 etapas (resumo do negócio pelo dossiê da empresa · concorrentes sugeridos
               pela DataForSEO, marcados, por endereço ou CSV · prompts de IA, que levam ao Monitor de GEO ·
               palavras-chave)
concorrentes   até 10 por empresa, com dossiê escrito pela IA do espaço (site + SEO) e acompanhamento do blog
               (os 5 temas mais novos, por feed ou sitemap)
quem mexe      Administrador e Membro (uso do produto, como as metas); o banco confere a empresa
```

Why:
Decidida por Claude, pelo pedido do Arthur ("copiar o Ubersuggest 100%") e pela reunião de 19/10. Sem exemplo: sem fornecedor, "Configuração pendente".

Impacts:
`supabase/migrations/20261020141000_mercado_concorrentes_e_tendencias.sql` · `server/rotas/mercado.ts` · `server/mercado/*` · `features/competitors/*` · contratos 17M e 17.1 a 17.4

---

## PD-111 — Fornecedores do Mercado: DataForSEO e SearchAPI, sem robô próprio

Status: Accepted
Date: 2026-10-20

Decision:
```
SEO e Trends   DataForSEO (Brasil, location 2076, português), cliente compartilhado com o Monitor de GEO
anúncios       SearchAPI para as bibliotecas da Meta, do Google e do LinkedIn (país BR)
variáveis      DATAFORSEO_LOGIN · DATAFORSEO_PASSWORD · SEARCHAPI_API_KEY (DATAFORSEO_URL só no e2e)
sem variável   a parte dela diz "Configuração pendente", nunca exemplo
```

Why:
Pesquisas de 20/10: o Ubersuggest não tem API; robô próprio é frágil na Meta e proibido pelos termos do LinkedIn.

Impacts:
`server/dataforseo/cliente.ts` · `server/mercado/searchapi.ts` · `server/ambiente.ts` · `.env.example`

---

## PD-112 — Anúncios dos concorrentes: páginas confirmadas, coleta diária, criativo no Storage

Status: Accepted
Date: 2026-10-20

Decision:
```
páginas        a pessoa confirma as páginas que anunciam pelo concorrente (até 3 por plataforma): a marca pode
               anunciar pela página do fundador (VK Metrics)
anunciante     global: dois espaços com o mesmo concorrente leem a mesma coleta
coleta         diária (02:30 de Brasília) e na hora da confirmação; primeira e última vez vistos; o ativo que some
               numa coleta completa sai; criativo copiado para o Storage (o endereço da fonte expira)
indicadores    ativos, novos em 7 dias, mediana no ar, formato que mais usa
```

Why:
Pedido da reunião ("um robozinho") e da nota b-v3; a Meta não guarda o inativo do Brasil, então é preciso ver enquanto está no ar.

Nota (2026-10-21): a busca das contas mudou na PD-190 (a Meta primeiro, um bloco por plataforma, sempre pergunta), na
PD-191 (ranqueada no servidor, com nível e evidência) e na PD-192 (colar o link com prévia). O resto desta PD fica.

Impacts:
`server/mercado/anuncios.ts` · `public.anunciantes` · `public.anuncios_do_mercado` · bucket `mercado-criativos`

---

## PD-113 — Orgânico: as telas do Ubersuggest pela DataForSEO

Status: Accepted
Date: 2026-10-20

Decision:
```
telas          Tráfego (visão geral, palavras-chave, páginas mais visitadas, sites semelhantes) · Palavras-chave
               (visão geral, ideias: sugestões, relacionadas, perguntas, preposições, comparações; ideias de conteúdo)
               · Backlinks (visão geral, oportunidades) · Posições (até 50 palavras, Google Brasil no computador,
               conferidas a cada 7 dias) · Auditoria do site (até 100 páginas, uma por dia)
CPC            em real pela PTAX de venda do Banco Central; sem cotação, em dólar
```

Why:
Decisão do Arthur na revisão do plano ("o Ubersuggest inteiro, com acompanhamento de posição e auditoria").

Impacts:
`server/mercado/seo.ts` · `server/mercado/auditoria.ts` · `src/lib/conta/mercado.ts`

---

## PD-114 — Tendências na própria tela (/trends)

Status: Accepted
Date: 2026-10-20

Decision:
```
termos         até 20 por empresa; Google Trends de até 5 juntos; buscas e assuntos relacionados de um termo
monitorados    sites, perfis e notícias, lidos todo dia; a configuração fica na tela, não em Configurações
```

Why:
Decidida por Claude: o William sugeriu guardar a lista em Configurações; na tela, quem monitora vê e muda no mesmo lugar.

Impacts:
`public.tendencias_termos` · `public.mercado_acompanhamentos` · rotas `/api/empresas/:id/tendencias*`

---

## PD-115 — Custo do Mercado: cache entre espaços, medição e limite por espaço

Status: Accepted
Date: 2026-10-20

Decision:
```
cache          compartilhado entre espaços: 7 dias para posições e domínio, 30 para métricas de palavra, 1 para
               Trends e notícias, 30 para a busca de páginas
medição        cada chamada (e o que veio do cache) em interno.uso_do_mercado; visão interno.custo_do_mercado
limite         US$ por mês por espaço (espacos.limite_mercado_usd, padrão 20, a equipe ajusta pelo SQL); no limite,
               "Limite do mês atingido"; a tela nunca mostra custo
```

Why:
Plano de 20/10 (item 7) e créditos fora do produto (regra 7): o custo é medido por dentro.

Impacts:
`server/mercado/consulta.ts` · `interno.mercado_cache` · `interno.uso_do_mercado`

---

## PD-116 — A IA consulta o Mercado

Status: Accepted
Date: 2026-10-20

Decision:
```
ferramentas    concorrentes · anuncios_dos_concorrentes · seo_de_dominio (só o site da empresa e os concorrentes
               cadastrados, dentro do limite do espaço)
quem usa       o Copiloto do Perguntar à IA e os agentes que planejam, escrevem e analisam criativo e oferta
```

Why:
Reunião de 19/10 ("posso botar ele pra consultar a biblioteca de anúncios?").

Impacts:
`server/mercado/ferramentas.ts` · `server/ia/copiloto.ts` · `server/ia/agentes/agente.ts`

---

## PD-159 — Novo projeto do Mercado como o do Ubersuggest: configuração rápida, passos de verdade e andamento salvo

Status: Accepted
Date: 2026-10-20
Completa a PD-110 (projeto pelo site). Pedido do Arthur: "Usa onboard e delight nos competidores. Era pra fazer igual Ubersuggest".

Decision:
```
painel vazio      "Adicione o site e veja quem disputa o seu público": o campo e os 3 passos numerados (site,
                  concorrentes, anúncios); o site cria o projeto direto, sem repetir o campo
configuração      2 perguntas antes do resumo, puláveis: para quem é o projeto (minha marca, um cliente) e o que ver
rápida            primeiro (anúncios, Google, IAs); a resposta muda o título do resumo e o primeiro botão do projeto pronto
gerando           "Gerando o resumo do negócio" com 3 passos que marcam quando terminam de verdade: ler o site e a IA
                  escrever o resumo (a API responde uma linha por passo, application/x-ndjson) e encontrar os
                  concorrentes (a busca da etapa 2, adiantada); a leitura começa quando o site entra, durante a
                  configuração rápida; terminados os 3, segue sozinho; sem fonte ou com falha, o passo diz o porquê
etapas            1 resumo em cartões (lápis para editar, polegar Útil e Não útil; "Não útil" abre o campo) · 2 sites
                  concorrentes (os 3 mais parecidos já marcados, digitar com validação, CSV, N/10) · 3 prompts de IA
                  dentro do fluxo (temas à esquerda, perguntas da IA com 2 marcadas por tema, pergunta própria, CSV,
                  o limite do espaço; vão para o Monitor de GEO) · 4 palavras-chave; todas puláveis
andamento         no banco (mercado_projetos.etapas, segmentacao e avaliacoes): cada etapa feita ou pulada; o painel
                  mostra a pulada com "Fazer agora"; quem já tem projeto abre onde parou ou no projeto pronto
projeto pronto    a conclusão com as 4 etapas e o que entrou em cada uma, "Revisar" ou "Fazer agora", e o passo que
                  traz os anúncios (confirmar a página que anuncia de cada concorrente)
sinal de trabalho as barras que sobem do símbolo da marca, em azul, enquanto um passo de verdade anda; sobem uma vez
                  no projeto pronto; paradas com movimento reduzido
```

Why:
Decidida por Claude, pelo pedido do Arthur e pelas telas reais do Ubersuggest (capturas de 20/10). A meta é chegar
rápido aos concorrentes e aos anúncios deles: a leitura do site anda enquanto a pessoa responde, os concorrentes vêm
encontrados antes da etapa 2 e nenhuma etapa trava o caminho. A etapa 3 deixa de só levar ao Monitor de GEO, porque
no Ubersuggest os prompts se escolhem dentro do fluxo. O polegar fica no banco, como avaliação do resumo, para a
equipe ver o que a IA erra.

Impacts:
`supabase/migrations/20261020190000_mercado_andamento_do_projeto.sql` · `server/rotas/mercado.ts` (PATCH andamento) ·
`server/rotas/dossie.ts` (passos em NDJSON) · `src/features/competitors/novo-projeto-screen.tsx` ·
`src/features/competitors/etapas-do-projeto.tsx` · `src/features/competitors/competitors-screen.tsx` · contratos 17M e 17.1

---

## PD-160 — Miniaturas na rodada de hora e em todo lugar que mostra criativo

Status: Accepted
Date: 2026-10-21
Amplia PD-107 (miniaturas copiadas na sincronização) e PD-152 a PD-156 (criativos). Corrige a reclamação de 20/10: "as
miniaturas dos criativos não aparecem em lugar nenhum" (221 anúncios e nenhuma miniatura no banco de produção).

Decision:
```
causa          a cópia só rodava na primeira sincronização e na revisão diária; a conta revisada antes de a cópia
               existir ficava até um dia sem nenhuma miniatura
rodada de hora com anúncio da conta atual sem miniatura (fonte_anuncios_sem_miniatura), busca os criativos na Meta e
               copia um lote (até 80, os anúncios no ar primeiro, até 25 s), depois dos dias de todas as conexões da
               fila e só com o tempo que sobrar; sem pendente, nem chama a Meta
tentativa      o anúncio sem imagem na Meta, o que a Meta não lista (arquivado) e o que falhou ao baixar ficam anotados
               (midia_entidades.miniatura_tentada_em) e só voltam depois de 20 h; o formato fica gravado mesmo sem a
               imagem (fonte_marcar_miniaturas_tentadas)
leitura        miniaturas_dos_anuncios (Membro, com o formato do anúncio sem miniatura) e dashboard_publico_miniaturas
               (quem tem o link de um dashboard que lê anúncios, sem login); migration aditiva
               20261020200000_miniaturas_na_rodada_de_hora, com teste
onde aparece   cartões, lista, matriz (a miniatura no lugar do ponto) e detalhe do Desempenho · melhores criativos da
               conta · grade de criativos e criativo dos widgets, nos dashboards (o pronto Criativos ganha os criativos
               em cartões e o ranking do CTR com miniatura), na prévia do Criar dashboard e no link público · tabela,
               ranking e dispersão por anúncio nas respostas do Perguntar à IA, do Início e dos agentes
sem miniatura  o quadro neutro com o ícone e o nome do formato (Imagem, Vídeo, Carrossel) e "sem prévia"; sem o
               formato, "Sem prévia"; nunca um buraco
cartão         a miniatura grande (4:5) sangrada no topo, o selo por cima e a marca do formato no outro canto; o vídeo
               toca mudo ao passar o mouse no app logado (o endereço vem da Meta pela API, GET …/criativos/:id/video),
               com a barra fina do andamento; no link público, a miniatura (direção visual de 20/10 › 3.5)
```

Why:
Decidida por Claude, pelo pedido do Arthur e do sócio para o vídeo de 21/10. A rodada de hora é o único caminho que
conserta a conta já sincronizada sem esperar a revisão do dia, e a anotação da tentativa evita buscar os criativos na
Meta toda hora por um anúncio que não tem imagem. O formato gravado sem a imagem deixa o quadro neutro dizer o que o
criativo é. O vídeo no hover só no app logado porque o endereço vem do token da conexão.

Impacts:
PD-107 · contratos 02.3, 05, 06.1, 16, 16.2 e 16.3 · `server/fontes/sincronizar.ts` · `server/fontes/miniaturas.ts` ·
`server/dashboards/dados.ts` · `server/dashboards/predefinidos.ts` · `server/rotas/criativos.ts` ·
`src/components/widgets/miniatura.tsx` · `scripts/e2e` (a Meta de mentira com imagens de verdade, o Storage e o TLS
no gateway)

---

## PD-161 — Toda conversa pela caixa única, com microfone, na coluna de leitura de 720 px

Status: Accepted
Date: 2026-10-21
Completa PD-105 (caixa de conversa única). Corrige a reclamação de 20/10: o chat do Início ocupava a largura toda.

Decision:
```
caixa única    src/components/conversa/caixa-de-conversa.tsx em todas as conversas, sem caixa própria sobrando:
               Início, Perguntar à IA (painel e expandido), Agentes (a primeira tela e a conversa; o campo próprio
               saiu, com os chips do contexto dentro da caixa), Dashboards (a lista e Criar dashboard), link público
               com IA, Relatórios (criar conversando), Metas (por conversa) e Contexto da empresa (conversa do
               dossiê, que tinha um campo de texto simples). Mercado e Monitor de GEO não têm conversa
microfone      em todas: ditado em português pela Web Speech API, escondido no navegador sem reconhecimento de fala;
               gravando, as três barras da marca reagem ao volume (azul, nunca vermelho) com "Ouvindo…"; Esc para
imagens        onde a IA lê imagem: Início (agora também), Perguntar à IA, Agentes e Criar dashboard
coluna         720 px centralizados (src/components/conversa/coluna.ts) para a caixa e as respostas: Início, Perguntar
               à IA expandido, Agentes, Criar dashboard (a prévia do dashboard fica na largura dele); nos cartões de
               Relatórios, Metas, link público e Contexto da empresa, 720 px alinhados ao título; os widgets de uma
               resposta vão um embaixo do outro, na largura da coluna
acabamento     a caixa é o objeto mais elevado da tela (raio 11,2 px, a sombra de nível 2 tingida de oceano) e, no
               foco, a borda azul com o halo; texto de 15 px na caixa grande e 14 no painel; na conversa vazia, até 4
               sugestões em chips abaixo da caixa; depois de uma resposta, as próximas acima; o envio vira Parar
```

Why:
Decidida por Claude, pelo pedido do Arthur e do sócio e pela direção visual de 20/10 (ponto 3.1: até 720 px, a medida
das conversas do ChatGPT, do Claude e do Gemini). Uma caixa só faz o microfone, as imagens e o acabamento valerem em
toda parte, e a próxima melhoria vale para todas.

Impacts:
PD-105 · contratos 01, 05, 06, 06.1, 07, 08, 12, 16, 16.2 e 16.3 · `src/components/conversa/*` ·
`src/features/agents/conversa.tsx` (sai `components/campo.tsx`) · `src/features/settings/conversa-do-dossie.tsx` ·
`src/styles/globals.css` (só `--shadow-2` e `--shadow-focus`)

> 2026-10-21 — PD-164: no Início a coluna de 720 px alinha à esquerda, na borda do título e dos números; nas outras telas segue centralizada.
> 2026-10-21 — PD-185: no Início a coluna volta a ser centrada, como nas outras telas, com a frase do mês no mesmo eixo.

---

## PD-162 — Tokens da passada visual: texto em três níveis, semântica de dado, elevação tingida, raio, espaço e tipo

Status: Accepted
Date: 2026-10-21
Completa PD-086 (design system da marca) e PD-076 (Vega). A marca não muda: oceano, azul, ciano, névoa, Geist e Poppins
só no h1 e no número.

Decision:
```
texto        três níveis: tinta --foreground (19,7:1) · apoio com peso --ink-2 #3A4760 (9,3:1, linha de dado, célula
             não-chave, segunda linha) · meta --muted-foreground (6,0:1); sem quarto nível (#6D7D99 e #98A9C4 nunca
             são texto no papel)
primário     hover e pressionado em --primary-hover #1D4ED8 (6,7:1 com o branco; o primary/80 dava 3,6:1), por regra
             global; --primary-subtle #EFF4FF para chip ativo, sugestão marcada e "solte para anexar"
semântica    bom --good #047857 · atenção --warn #B45309 (--warn-strong #92400E em fundo âmbar) · ruim --bad #B91C1C,
             cada um com a marca (--*-mark: ícone, ponto, barra, ≥ 3:1) e o fundo (--*-subtle); "sem conclusão" em
             muted com a marca #7F8FAA. Tom = cor + forma (✓ ● ✕ −) + palavra; azul nunca é tom. A marca de atenção
             sai do amber-500 (2,2:1): no tema, o amber-500 e o amber-600 do Tailwind apontam para --warn-mark e
             --warn, para tela antiga não voltar a reprovar. Utilitários: text-good, bg-warn-subtle, fill-bad-mark…
elevação     sombras tingidas de oceano, nunca preto: --shadow-1 (cartão, campo, outline) · --shadow-2 (hover de
             cartão-link, caixa de conversa) · --shadow-3 (popover, menu, gaveta, caixa sobre o oceano) · --shadow-focus
             (halo do foco junto da borda azul); utilitários shadow-e1 a shadow-e3 e shadow-foco; o shadow-xs a
             shadow-xl do Tailwind também tingidos (xs = repouso, md a xl = nível 3)
raio         5,2 controle, tag e miniatura de linha · 7,2 chip, poço, anexo, dica · 11,2 cartão, caixa, popover,
             gaveta · 16 (rounded-2xl, era 18) só no pedido em oceano dos Agentes e na prévia do Criar dashboard;
             concêntrico: raio de dentro = raio de fora menos a folga
espaço       grade de 4px (4, 8, 12, 16, 20, 24, 32, 48); margem da página --margem-pagina 24px, 32 a partir de xl;
             32 entre blocos grandes, 16 na grade de cartões, 12 na faixa de KPI; cartão com 20px (KPI 16)
tipo         src/styles/tipo.ts: número do destaque 40/44, h1 24/32, KPI 28/32 (24 na faixa, 20 compacto), seção
             16/24, título de cartão 14/20, conversa 15/24, corpo 14/20, secundário 13/18, meta 12/16, rótulo 11/14;
             pesos 400, 500 e 600; centavos do valor-chave em 60% e em meta
gráfico      --chart-grid #E6EDF6 (grade só horizontal); dica do gráfico no oceano; o número do topo troca pelo dia
             sob o cursor no lugar da dica
base         cartão com 20px e título em 600; popover e menu em 11,2px com item de 7,2px; tabela densa com
             cabeçalho de 32px fixo ao rolar e linhas de 36px; KPI com Δ em tag de tom; insights em linha-link com
             cabeçalho tingido (sai o border-left de 4px); estado vazio com as barras em névoa e o contorno da tela;
             esqueleto com a forma do widget; cabeçalho de página (CabecalhoDaPagina); barra lateral de 248px
```

Why:
Decidida por Claude, pela direção visual de 20/10 (`docs/reunioes/2026-10-19/direcao-visual/direcao-visual.md` › 2) e
pelo pedido do Arthur para o vídeo dos investidores ("UI bizarra de boa": densidade, peso, hierarquia, contraste). Dois
contrastes reprovavam (hover do primário e marca de atenção) e o texto tinha só dois níveis, o que achatava a leitura do
dado. Tokens no `globals.css` valem para o app inteiro sem editar tela por tela.

Impacts:
`src/styles/globals.css` · `src/styles/tipo.ts` · `src/components/widgets/*` (estilo, tom, cartões, gráficos, widget) ·
`src/components/domain/*` (data-table, metrica-card, kpi-cell, grafico-por-dia, estado-vazio, goal-mark) ·
`src/components/shell/*` (barra lateral, cabeçalho, seletor de empresa, cabecalho-da-pagina) · `src/components/ui/card.tsx`
(anel e padding) · DESIGN.md (Colors, Elevation, Shapes, Typography, Layout, Components) · `.impeccable/design.json`

---

## PD-163 — Movimento: o dado sobe, uma vez, rápido, e para

Status: Accepted
Date: 2026-10-21
Tira a animação da lista de "não decidido" do CLAUDE.md. Biblioteca `motion` (já instalada, v13.4).

Decision:
```
tokens       100 ms instantâneo (pressionar a 0,98, cor) · 160 rápido (hover, dica, chip) · 240 base (popover, menu,
             item que entra) · 360 ênfase (gaveta, widget novo no chat) · 600 dado (número, gráfico, cascata);
             curva de chegada cubic-bezier(0.16, 1, 0.3, 1), saída em 2/3 do tempo com cubic-bezier(0.4, 0, 1, 1);
             mola de 0,25 s sem quique para indicador de aba e da barra lateral; sem quique nem elástico
raiz         ProvedorDeMovimento (MotionConfig reducedMotion="user" + LazyMotion domMax) em src/app/providers.tsx
primitivas   src/components/movimento: Cascata + ItemEmCascata/LinhaEmCascata (40 ms, até 8 itens, só na primeira
             montagem) · TrocaDeRota (180 ms de opacidade e 4 px, sem saída; a chave é a tela) · NumeroQueRola (o
             texto formatado, só os algarismos rolam, do zero ao entrar na tela e do anterior ao trocar o período) ·
             useDesenhoDoGrafico (Recharts: 600 ms, 60 ms entre séries) · BarrasDaMarca e SinalDeTrabalho (as barras
             que sobem e a fase com brilho como a IA trabalhando)
anima        entrada da tela, números, gráficos, cascata, mensagens e widgets do chat, indicador de aba e da barra
             lateral, expandir e recolher, hover e pressionar, IA trabalhando
não anima    número dentro de tabela, rolagem, barra lateral e cabeçalho na troca de rota, foco, nada em loop além de
             "trabalhando", nada no hover do gráfico além do cursor, largura e altura na mão
reduzido     sem transform e layout, com opacidade; número e gráfico direto no final; esqueleto e barras parados
```

Why:
Decidida por Claude, pela direção visual de 20/10 (› 4) e pelo craft floor do Impeccable: um momento autoral por tela, o
resto retorno rápido. O símbolo da marca são barras que sobem; o movimento repete isso (o dado sobe, cresce ou se
desenha da esquerda para a direita) e é o que faz o vídeo parecer outro produto sem sair da marca.

Impacts:
CLAUDE.md (linha "Não decidido": sai a animação) · PRODUCT.md · DESIGN.md (Motion) · `src/components/movimento/*` ·
`src/app/providers.tsx` · `src/components/shell/app-shell.tsx` · `src/components/shell/app-sidebar.tsx` (o fundo do ativo
que desliza) · `src/components/ui/tabs.tsx` (o `Indicator` do Base UI: o sublinhado que desliza) · `src/styles/globals.css`
(`--dur-*`, `--ease-*`, esqueleto, fase com brilho, cresce-x/y, revela-x, movimento reduzido do tw-animate)

---

## PD-173 — Criativos: ordem, filtro por conjunto em chips, grade que sobe e a gaveta com o player

Status: Accepted
Date: 2026-10-21
Amplia a PD-152 (visões) e a PD-154 (filtro pelo conjunto e detalhe), na passada visual para o vídeo de 21/10
(direção visual › 3.5 e 5 › Desempenho com criativos).

Decision:
```
ordem        Maior investimento (o padrão) · Mais <resultado> · Menor <custo por resultado> · Maior CTR · Melhor
             avaliação (acima da média primeiro, do menor custo ao maior; sem avaliação no fim); vale para Cartões e
             Lista e fica guardada por pessoa neste navegador (PD-087)
filtro       os conjuntos com criativo no período em chips (Todos · <conjunto> n), de escolha múltipla, quando a
             campanha tem dois ou mais; abrir um conjunto na tabela de cima continua filtrando (e fechar tira); os chips
             mudam só o filtro, a tabela fica como está; "Mostrar todos" limpa o filtro sem fechar as linhas
visões       Cartões | Lista | Matriz num controle segmentado com o indicador que desliza (ToggleGroup do shadcn)
grade        a mesma dos anúncios do Mercado (PD-178): colunas de 220 px no mínimo, 4 a 1280 px; os cartões entram em cascata e cada miniatura
             sobe de baixo para cima (600 ms), o selo chega no fim; abaixo da dobra, sobe quando a grade entra na tela;
             reordenar e filtrar até 20 cartões desliza cada um ao lugar novo; com movimento reduzido, nada sobe.
             Os melhores criativos da conta usam a mesma grade
gaveta       560 px: o player em oceano (o vídeo da Meta toca mudo e em laço ao abrir, com Pausar e a barra do
             andamento; com movimento reduzido, parado), a avaliação e a saturação com o porquê, investimento,
             resultado e custo que rolam, a análise da IA (resumo em destaque, oferta, gancho, chamada e formato em
             linhas, ângulos, gatilhos e elementos em tags, frente ao cliente ideal e a transcrição recolhida), o
             texto do anúncio, os outros números e os gráficos; "Perguntar à IA sobre este criativo" no pé
por criativo os rankings de resultado e de investimento com a miniatura e a parte de cada um no total (ranking da
             biblioteca, no lugar das barras sem imagem); o quadro de interesse × intenção e "Para parar" com a
             miniatura
```

Why:
Decidida por Claude, pelo pedido do William (ver a prévia dos criativos, o melhor e o pior de cara, filtrar pelo
conjunto) e pela direção visual de 20/10. A ordem por avaliação responde "o melhor e o pior" sem filtro novo; o chip
deixa filtrar sem rolar até a tabela, que segue filtrando como a PD-154 combinou. A miniatura que sobe repete o símbolo
(barras que sobem) e é o momento autoral da tela (PD-163).

Impacts:
screen-contracts.md (02 · 02.3) · `src/features/performance/criativos/*` ·
`src/features/performance/components/controle-segmentado.tsx` · `src/features/performance/campanha-empresa-real.tsx` ·
`src/components/ui/toggle{,-group}.tsx` (shadcn) · `scripts/e2e/conta.e2e.mjs`

---

## PD-167 — Agentes: a arte acende, o pedido vira o momento da tela e o exemplo vai para a caixa

Status: Accepted
Date: 2026-10-21
Completa a PD-140 e a PD-141 com a direção visual de 20/10 (› 5, Agentes) e o movimento da PD-163. Muda uma linha da
PD-140 ("cartão": o exemplo abria o agente com o pedido já enviado).

Decision:
```
abertura      o oceano do pedido acende uma vez: o título sai do desfoque, a constelação se desenha e uma luz azul para
              ciano percorre a borda da caixa (1,4 s, nunca em loop; sem ela com movimento reduzido); brilho do oceano mais
              baixo, caixa com a sombra de nível 3 e foco ciano
encaminhar    ao pedir, a caixa bloqueia e a linha de baixo mostra as barras da marca com "Escolhendo o agente certo…"; com
              a escolha, a arte pequena e "Chamando o {agente}" entram com desfoque e a conversa abre 0,76 s depois, com
              o banner no oceano "A The Growth chamou o {agente} para este pedido."; os pedidos para começar fazem o
              mesmo caminho, sem a escolha da IA
exemplo       o exemplo do cartão leva o pedido para a caixa, com o agente fixado como destino ("Para {agente} ×"), e a
              luz percorre a borda de novo; a pessoa ajusta e envia; tirar o destino devolve a escolha à IA
arte          cada motivo tem o próprio gesto quando acende (a rota chega ao alvo, a verba muda de barra, o funil se
              abre, o calendário se preenche, o leque dos criativos se abre…), no passar do mouse do cartão e na abertura
              da conversa, uma vez; com movimento reduzido, só a luz ciano
cartão        sombra de nível 1, sobe 2 px com a de nível 2 no hover; nome 15/600, rótulo 12, "Entrega:" em tinta com o
              texto em ink-2, o exemplo inteiro (até duas linhas) num chip que acende azul; a estrela aparece no hover
              ou quando favorito; cascata de 40 ms só na primeira montagem; grade de colunas de 15rem
pedidos       os pedidos para começar viram chips de 5,2 px (sai a pílula sobre o oceano)
```

Why:
Decidida por Claude, a pedido do Arthur ("entrar em Nárnia") e pela direção visual de 20/10. O encaminhamento era
invisível: a pessoa via um brilho de texto e caía na conversa. Mostrar a IA escolhendo e o nome do agente chegando explica
o que a primeira tela faz sem uma frase a mais, e é o momento autoral da tela (PD-163). O exemplo que enviava sozinho tirava
da pessoa a chance de ajustar o pedido, e escondia a caixa, que é a porta de entrada.

Impacts:
PD-140 (linha "cartão") · PD-141 · DESIGN.md (Agentes) · screen-contracts.md (06 · 06.1) · `src/features/agents/catalogo.tsx`
· `src/features/agents/components/arte.tsx` · `src/features/agents/conversa.tsx` · `scripts/e2e/conta.e2e.mjs`

---

## PD-168 — A resposta do agente em ordem fixa, com quem responde e o tempo

Status: Accepted
Date: 2026-10-21
Aplica a direção visual de 20/10 (› 3.2) à conversa com o agente (06.1).

Decision:
```
autor         uma linha por resposta: o símbolo da marca e o nome do agente; trabalhando, as barras sobem e a fase
              passa com brilho ("Lendo o contexto da {empresa}…", "Consultando campanhas, conjuntos e anúncios…",
              "Montando a entrega. Pode levar até um minuto."); pronta, as barras param e, se a tela viu a resposta
              chegar, "pronto em 6s" (o desenho da RespostaDaIa · PD-165); a mesma linha aparece assim que o pedido
              sai, antes do primeiro dado
resposta      a resposta com dado (depois da entrega · PD-063) vai inteira pela RespostaDaIa do Perguntar à IA e do
com dado      Início (PD-165), com o nome do agente como autor: o texto que chega por palavra, os widgets, a evidência
              compacta, o próximo passo numerado, onde conferir e as ações; sai o AnswerBlocks da conversa do agente
ordem         a tela desenha a resposta sempre na mesma ordem, seja qual for a ordem em que o servidor mandou as partes:
              o que consultou (✓ Consultou …), o texto (15/24), os widgets, a entrega e os avisos, a proposta e o botão
              de gerar
movimento     a fala nova da pessoa sobe 8 px; o widget novo entra com opacidade e cresce de 0,98 em 360 ms; os números
              da entrega rolam; o que já estava na conversa ao abrir entra parado
ações         copiar vira ✓ por 1,4 s; as ações ficam sempre na última resposta e, nas outras, aparecem no hover ou no
              foco (no toque, sempre)
abertura      a conversa encaminhada já mostra a fala e o agente lendo enquanto o pedido sai, sem piscar a abertura vazia
```

Why:
Decidida por Claude pela direção visual (o "chat zoadinho" do William) e pela régua: a resposta chega como peças na ordem
em que se lê (o número antes do widget que o mostra), e o trabalho da IA aparece num lugar só, em vez de três linhas de
brilho soltas. O modelo pode chamar o widget antes de escrever; a ordem de leitura não deve depender disso.

Impacts:
screen-contracts.md (06.1) · DESIGN.md (Marketing OS › conversa) · `src/features/agents/conversa.tsx` ·
`src/features/agents/components/deliverable.tsx` · `src/features/agents/components/proposta.tsx` ·
`src/features/ask-ai/resposta-da-ia.tsx` (a prop `autor`)

---

## PD-176 — "Configuração pendente" mostra o que vai aparecer, em tracejado, e o que fazer agora

Status: Accepted
Date: 2026-10-21

Decision:
```
onde        Mercado (Concorrentes, Anúncios, Tráfego, Palavras-chave, Backlinks, Posições, Auditoria, Concorrente) ·
            Tendências · Monitor de GEO/AEO: sempre que a DataForSEO ou a SearchAPI não estão ligadas na plataforma
esquerda    as barras da marca paradas em névoa (40 px), "Configuração pendente" (16/600), uma frase em 48ch com a fonte
            que falta e uma ação do agora ("Escolher as perguntas", "Ver as 18 palavras acompanhadas")
direita     a prévia em tracejado de névoa, sem número nenhum: os nomes dos números que chegam com o traço no lugar do
            valor e o desenho do gráfico (SEO), as molduras 4:5 dos anúncios (anúncios), cada IA com o logotipo e a barra
            tracejada (GEO), as linhas de interesse com os termos da empresa (Tendências)
GEO         abaixo, "Perguntas da primeira coleta": as perguntas ligadas, por tema, com a célula de cada IA em tracejado
no fluxo    no Novo projeto (etapas 2 e 4) e numa linha que abre, a faixa curta continua (barras + título + frase)
```

Why:
Decidida por Claude, pelo briefing da passada visual de 21/10 ("esse estado também tem que ficar bonito e orientar,
porque pode aparecer no vídeo") e pelo onboard do Impeccable (o vazio mostra o que vai aparecer e a próxima ação). O
tracejado já é a lacuna de dado (PD-046), então a prévia não finge dado: diz o que falta. A faixa de aviso antiga deixava
a tela vazia e não dizia o que a pessoa ganha nem o que faz enquanto isso.

Impacts:
screen-contracts.md (17M, 18 e 17G: Decision log) · `features/competitors/configuracao-pendente.tsx` ·
`features/competitors/componentes.tsx` (`EstadoDaConsulta`) · `features/geo/geo-screen.tsx` ·
`features/trends/trends-screen.tsx` · DESIGN.md (no change: o tracejado e o vazio já estão lá)

---

## PD-177 — O ícone do site ao lado de concorrente, IA e fonte citada

Status: Accepted
Date: 2026-10-21

Decision:
O favicon de 16 px do domínio (20 px no cartão da IA) acompanha o nome do concorrente (tabelas e cartão de anúncio), de
cada IA no Monitor de GEO/AEO (ChatGPT, Gemini, Google) e de cada fonte citada. Vem do serviço de ícones do DuckDuckGo
(`icons.duckduckgo.com/ip3/<domínio>.ico`, que não rastreia quem pede); sem ícone, a inicial do nome num quadrado de névoa.
Logotipo de terceiro é conteúdo: é a mesma exceção da arte dos agentes (PD-140) à regra do ladrilho de ícone por item.

Why:
Decidida por Claude, pela direção visual (Mercado › "tabela com favicon de 16px"; GEO › "o logotipo de ChatGPT, Gemini e
Google com IA") e pelo Ubersuggest, que reconhece o site pelo ícone. O nome sozinho de dez domínios parecidos não se lê de
relance. O navegador pede só o domínio, que a tela já mostra; nada da empresa vai junto.

Impacts:
`features/competitors/favicon.tsx` · `features/competitors/*` · `features/geo/geo-screen.tsx` · screen-contracts.md (17M e
17G: Decision log)

---

## PD-178 — Concorrentes em tabela e anúncios no molde do cartão de criativo

Status: Accepted
Date: 2026-10-21

Decision:
```
painel        o site no Google numa faixa de 4 números que rolam (tráfego orgânico com o valor, palavras-chave com as
              novas e as da primeira página, autoridade, backlinks com os domínios), o tráfego por mês e "Palavras que
              mais trazem visita" com a barra de proporção; a mesma faixa (6 números) no Tráfego
concorrentes  tabela densa no lugar dos cartões: ícone, nome, domínio e o resumo do dossiê numa linha; anúncios ativos com
              a barra de proporção, novos em 7 dias, mediana no ar, formato e onde anuncia; sem página, "Encontrar a
              página" na linha. No celular, lista
anúncios      cartão de criativo: miniatura 4:5 sangrada (a mesma `Miniatura` da biblioteca), plataforma sobre ela e o
              formato no outro canto, marca com ícone, título, texto, chamada, "No ar há N dias" com a barra de duração
              (régua = o mais antigo da lista, no mínimo 30 dias) e o link da biblioteca; grade auto-fill de 220 px,
              entrada em cascata na primeira vez. Em Anúncios, "Por concorrente" vira tabela e a linha filtra a biblioteca
GEO           no topo, a presença da marca em Poppins 40 com a variação em p.p. e a participação de voz em barra
              empilhada (você no azul, concorrentes nas séries extras); ao lado, um cartão por IA com o logotipo, a
              presença, a variação e a barra; fontes com ícone e barra de contagem
Tendências    período em controle segmentado com o fundo que desliza; o termo marcado leva a cor da linha dele; "Em alta"
              como tag nas buscas e nos assuntos que também sobem
```

Why:
Decidida por Claude, pela direção visual de 20/10 (› 5, Mercado e Monitor de GEO, e › 3.5 e 3.6) e pelas telas do
Ubersuggest e da Foreplay. A tabela compara os concorrentes numa coluna (os cartões obrigavam a ler um por um); o cartão
de anúncio igual ao de criativo faz o vídeo mostrar uma linguagem só para os criativos da conta e os dos concorrentes.
Revisa o cartão de concorrente do contrato 17M (PD-110), sem mudar o que a tela faz.

Impacts:
screen-contracts.md (17M, 18 e 17G: User sees e Decision log) · `features/competitors/competitors-screen.tsx` ·
`features/competitors/anuncios-screen.tsx` · `features/competitors/cartao-de-anuncio.tsx` ·
`features/competitors/trafego-screen.tsx` · `features/geo/geo-screen.tsx` · `features/trends/trends-screen.tsx`

---

## PD-164 — Início: o resultado no oceano entre os números grandes, a conversa na borda do título e os Insights com cabeçalho tingido

Status: Accepted
Date: 2026-10-21
Revê a apresentação da PD-136 (os cinco números e os Insights) e, só no Início, o alinhamento da PD-161. Os cinco
números, os destinos e a cascata da meta (PD-137) seguem iguais.

Decision:
```
coluna        a caixa de conversa na coluna de 720 px alinhada à esquerda, na borda do título, da frase e dos números
              (uma borda só na tela); nas outras telas a coluna segue centralizada (PD-161)
destaque      o resultado (Conversões · Leads · Conversas) sai da faixa e vira o destaque no oceano, 5/12 ao lado dos
              outros quatro em 2 × 2 (7/12): número em Poppins 40 que rola, variação em ciano claro, "55% da meta de
              242, dia 21 de 31", a área ciano do acumulado que desenha da esquerda, a projeção tracejada até o fim do
              mês e "No ritmo atual, 195 no fim do mês"; o cartão leva ao Desempenho na métrica
números       os outros quatro pelo widget numero da biblioteca (PD-104, com o valor que rola, a variação na tag do
              tom, a meta com o alvo escrito e a minilinha), num cartão-link do Início: rótulo 13/500, hover sobe 2 px
              com a sombra de nível 2 e mostra a seta
Insights      três colunas, cada uma num cartão com o cabeçalho tingido do tom (fundo, marca ✕ ● ✓ da biblioteca, nome,
              contagem e, em Precisa de ação, Ver todos) e as linhas-link do widget insights (título 14/600, o dado em
              ink-2 e a ação), não mais um cartão com borda esquerda colorida; "leitura por IA" uma vez, ao lado do
              título da seção; o cabeçalho da tela é o CabecalhoDaPagina e o vazio da cascata, o EstadoVazio da base
entrada       o momento autoral (PD-163): o número do destaque rola enquanto a área desenha e os quatro números entram em
              cascata, cada um rolando do zero; as linhas dos Insights entram em cascata; uma volta de luz do azul ao
              ciano passa uma vez na borda da caixa ao abrir (sem movimento pedido, nada disso)
carregando    o esqueleto com a geometria da tela (destaque, 2 × 2, cascata, três colunas), no lugar do bloco único
```

Why:
Decidida por Claude, pela direção visual de 20/10 (› 5 Início, itens 1 a 5) para o vídeo dos investidores: "a primeira
impressão em 1440 px tem que ser forte". A PD-135 tirou o cartão escuro do topo para a conversa entrar; a direção põe o
destaque de volta na faixa dos números, onde ele não disputa com a caixa e dá o peso que faltava à primeira tela. O
cartão com borda esquerda colorida está na lista do que não fazer (direção › 6, item 4). O número que rola e a tag do
tom vêm do widget numero da biblioteca, o mesmo do chat e dos dashboards; a área no oceano é o único gráfico do Início
fora dela (a biblioteca desenha no papel).

Impacts:
PD-136 (nota) · PD-161 (nota) · screen-contracts.md (01) · `features/home/inicio-empresa-real.tsx` · `destaque.tsx` ·
`numero-grande.tsx` · `insights.tsx` · `luz-na-borda.tsx` · `conversa-do-inicio.tsx` · `scripts/e2e/conta.e2e.mjs`
(foto da abertura em 1440 × 900) · DESIGN.md (no change: Hero Card e Metric Card do Início já descritos)

> 2026-10-21 — PD-185: o topo vira a frase do mês como h1 (sai o CabecalhoDaPagina com "Início"), a caixa volta ao centro
> da coluna, o destaque ganha o gráfico que atualiza o número, a cascata sem meta vira faixa e os Insights param em três
> linhas por coluna.

---

## PD-165 — A resposta da IA na ordem da direção visual, com as barras como sinal de trabalho

Status: Accepted
Date: 2026-10-21
Completa a PD-016 (padrão de evidência) e a PD-104 (widgets) na conversa do Início e do Perguntar à IA (painel e
expandido).

Decision:
```
ordem         trabalho → ferramentas → resposta curta → widgets → evidência compacta → ação proposta → ações da mensagem
trabalho      enquanto anda: as barras da marca que sobem e a fase com brilho ("Lendo a pergunta…", "Consultando Meta
              Ads…", "Montando o gráfico…", "Preparando a resposta…"); pronta, a mesma linha vira o autor (as barras
              que crescem uma vez e "Copiloto de Growth") com "pronto em 6s" na resposta que acabou de chegar
ferramentas   "✓ Consultou Meta Ads e achados", uma linha de 13 px que abre o que cada consulta leu
resposta      o dado é a frase que responde, sem o rótulo "dado:", em 15/24 (14 no painel) e até 65 caracteres por
              linha; chega por palavra, de 2 px de desfoque a nítido; a falha é a mesma linha em vermelho com "Tentar
              de novo"
widgets       esperam a resposta curta e entram depois dela (opacidade e escala de 0,98 a 1 em 360 ms), um embaixo do
              outro; o gráfico desenha em seguida
evidência     interpretação e hipótese com a camada no começo da linha (PD-016, forma compacta)
ação          a recomendação como próximo passo numerado, com os botões de destino
mensagem      onde conferir (fontes) à esquerda; copiar (vira ✓ por 1,4 s), perguntar de novo e Útil / Não útil à
              direita, no hover e sempre na última resposta; a bolha da pessoa sobe 8 px ao entrar
reaberta      a conversa que volta do banco aparece pronta, sem animação; movimento reduzido também
```

Why:
Decidida por Claude, pela direção visual de 20/10 (› 3.2 e › 3.10) e pelo pedido do Arthur para o vídeo ("a resposta
chega como peças visuais, não como texto corrido"). O número primeiro e os widgets logo abaixo respondem antes de a
pessoa ler as camadas; as barras são o único desenho de IA do produto (PD-163) e substituem o brilho no texto de status.
Um componente só (`features/ask-ai/resposta-da-ia.tsx`) desenha a resposta nos dois lugares, para a próxima melhoria
valer nos dois.

Impacts:
PD-016 (nota) · screen-contracts.md (01 · 05) · `features/ask-ai/resposta-da-ia.tsx` · `features/home/conversa-do-inicio.tsx`
· `components/shell/ask-conversation.tsx` (o bloco da resposta e o status) · `AnswerBlocks` segue nos Relatórios e nos
Agentes (no change)

---

## PD-117 — Monitor de GEO/AEO de verdade, fora do Beta

Status: Accepted
Date: 2026-10-20

Decision:
O Monitor de GEO vira "Monitor de GEO/AEO" (menu e h1), sem o rótulo beta e sem dado de exemplo (`src/mocks/beta/geo.ts` saiu). Duas telas: `/geo` (painel) e `/geo/perguntas` (perguntas, marcas, IAs e agenda). Sem a DataForSEO configurada, "Configuração pendente"; a pessoa já monta as perguntas.

Why:
Decidida por Claude, a partir da reunião de 19/10 (README e plano da frente GEO) e da pesquisa `pesquisas/geo.md`. "É o que vira o jogo" (William); "tem que ser monitor de GEO barra AEO" (Arthur). Supera a PD-087 só para esta área.

Impacts:
`shell/nav.ts` · `features/geo/*` · `server/rotas/geo.ts` · screen-contracts.md (17G · 17G.1) · information-architecture.md

---

## PD-118 — Perguntas por tema, sugeridas pela IA, com limite por espaço

Status: Accepted
Date: 2026-10-20

Decision:
Como a etapa "Prompts IA para rastrear" do Ubersuggest: temas com 5 perguntas sugeridas pela IA do espaço a partir do dossiê da empresa e do site, pergunta própria e importação de CSV. Limite de 25 perguntas ligadas por espaço de trabalho (`planos.geo_perguntas`), somando as empresas. Brasil e português. Marcas acompanhadas: a da empresa e até 10 concorrentes, com apelidos e domínios.

Why:
Decidida por Claude, a partir da reunião de 19/10 (README e plano da frente GEO) e da pesquisa `pesquisas/geo.md`. 25 perguntas × 4 IAs × 1 coleta semanal ≈ US$ 1 por espaço por mês.

Impacts:
`geo_adicionar_perguntas` · `server/geo/sugestoes.ts` · `features/geo/perguntas-screen.tsx`

---

## PD-119 — Coleta pela DataForSEO, semanal e "Rodar agora"

Status: Accepted
Date: 2026-10-20

Decision:
Respostas reais dos apps pela DataForSEO, fila padrão: ChatGPT, Gemini, visão geral de IA do Google e Modo IA do Google. Pingback assinado em `/api/geo/retorno`, varredura de hora em hora em `/api/tarefas/geo` (Supabase Cron), coleta toda segunda às 8h e "Rodar agora" uma vez a cada 24 h por empresa. JSON bruto no Storage (`geo-respostas`). O custo fica na rodada; a tela não mostra custo.

Why:
Decidida por Claude, a partir da reunião de 19/10 (README e plano da frente GEO) e da pesquisa `pesquisas/geo.md`. A resposta da API oficial quase não coincide com a do app; a fila padrão custa US$ 0,0012 por pergunta.

Impacts:
`server/geo/coleta.ts` · `server/geo/motores.ts` · migration `20261020150300_geo_monitor.sql`

---

## PD-120 — Extração por apelido e IA, com versão

Status: Accepted
Date: 2026-10-20

Decision:
As marcas acompanhadas são achadas no código (nome, apelidos, domínio); depois uma chamada estruturada à IA do espaço (ou da plataforma) traz as outras marcas, se é recomendada e o tom. O extrator tem versão (`EXTRATOR`); sem IA grava a versão "-apelidos", e `geo_reprocessar` lê de novo do texto guardado sem pagar a coleta.

Why:
Decidida por Claude, a partir da reunião de 19/10 (README e plano da frente GEO) e da pesquisa `pesquisas/geo.md`. O que é certo não depende da IA; mudar a regra não exige coletar de novo.

Impacts:
`server/geo/extrator.ts` · `geo_gravar_extracao` · `geo_reprocessar`

---

## PD-121 — Métricas do GEO sem posição média

Status: Accepted
Date: 2026-10-20

Decision:
Presença (respostas que citam a marca ÷ respostas com texto), participação (aparições da marca ÷ aparições das marcas acompanhadas), fontes citadas (domínios e páginas, e quando o site da marca é a fonte), evolução por IA e recomendações (da IA na rodada; sem IA, por regra). Sem posição média: a menção não guarda ordem. Por pergunta, em cada IA: aparece ou não aparece, e quem aparece.

Why:
Decidida por Claude, a partir da reunião de 19/10 (README e plano da frente GEO) e da pesquisa `pesquisas/geo.md`. "Não existe posição média" (William, 19/10).

Impacts:
`server/geo/metricas.ts` · `features/geo/geo-screen.tsx`

---

## PD-152 — Criativos da campanha: cartões, lista e matriz

Status: Accepted
Date: 2026-10-20
Amplia a PD-107 (a miniatura) no bloco Anúncios e criativos do detalhe da campanha (contrato 02.3). Reunião de 19/10 (`notas/b-v3.md`) e requisitos do William de 20/10 (`requisitos-william-midia.md` › Dashboards de Criativos, 01).

Decision:
```
três visões  trocadas por ícone no canto do bloco, a escolhida guardada por pessoa neste navegador (PD-087):
             Cartões (sintética: prévia, avaliação em tag, "Saturando" quando satura, "No ar desde 12 out · R$ 32 por
             dia", 4 números de destaque e a minilinha de 7 dias) · Lista (analítica: miniatura, avaliação e saturação
             em tag e todos os números do tipo da campanha, ordenável) · Matriz (dispersão com a avaliação em cor e os
             eixos à escolha: CTR × Investimento, CTR × Resultado, Resultado × Investimento)
números      pelo tipo da campanha, como o William listou: performance (cliques, CTR, CPC, frequência, investimento,
             investimento por dia, % do investimento do conjunto, resultado, custo por resultado) · visitas (alcance e
             os mesmos) · videoview (alcance, 25, 50, 75 e 100% do vídeo em quantidade e em % do alcance, cliques, CTR,
             CPC, frequência, investimento e investimento por dia). Frequência é a média por dia (impressões ÷ alcance
             somado dia a dia: a Meta não soma alcance de dias diferentes)
resultado    pela meta de otimização do conjunto que mais investiu na campanha: cadastro, registro, conversa,
             carrinho, inclusão de pagamento, compra, trial, visita ao perfil, visita à página, seguidor, ThruPlay ou
             clique; sem objetivo reconhecido, o vocabulário da conta (PD-097). Mapa em shared/criativos/resultado.ts
peças        CartaoDoCriativo, Tabela com miniatura e Dispersao da biblioteca de widgets (PD-104); a biblioteca ganha
             a cor por ponto na dispersão (com legenda), o segundo aviso no cartão do criativo e a coluna "selo" na
             tabela (até 14 colunas)
clique       cartão, linha e nome levam ao detalhe do criativo (PD-154)
```

Why:
Decidida por Claude a partir do combinado na reunião ("um iconezinho de cards e lista") e do documento do William, que pediu a matriz e os números por tipo de campanha.

Impacts:
screen-contracts.md (02.3) · `src/features/performance/criativos/criativos-da-campanha.tsx` · `shared/criativos/resultado.ts` · `server/criativos/leitura.ts` · `shared/widgets/esquema.ts` · `src/components/widgets/{cartoes,graficos,tabela,estilo}.tsx`

---

## PD-153 — Avaliação e saturação do criativo, com as regras num lugar só

Status: Accepted
Date: 2026-10-20
Do documento do William de 20/10 ("abaixo, na média, acima, sem avaliação"; "destacar criativos que estão saturados"). Substitui a regra que a grade de criativos do chat tinha dentro de `server/ia/widgets.ts`.

Decision:
```
avaliação    Acima da média (verde) · Na média (amarelo) · Abaixo da média (vermelho) · Sem avaliação (cinza, com
             "Ainda não tenho conclusões sobre isso: …"); tag no cartão e na lista, cor na matriz
sem          menos de 3 dias no ar (desde o primeiro dia com investimento) · menos de R$ 20 ou de 5% do investimento da
avaliação    campanha no período · sem resultado e menos que um custo por resultado médio dela · menos de 2 criativos
             avaliáveis · campanha sem resultado no período
comparação   dentro da campanha, no custo por resultado do objetivo dela (PD-152): até 85% da média é acima, a partir
             de 120% é abaixo, entre os dois na média; investimento suficiente sem resultado é abaixo
saturação    "Saturando": a última semana contra a anterior, com 1.000 impressões ou mais nas duas, CTR 20% menor com a
             frequência por dia 10% maior, ou frequência acima de 3 por dia com o CTR caindo
onde mora    shared/criativos/selo.ts (REGRAS, avaliarCriativos, saturacao): a campanha, o detalhe, o histórico dos
             melhores, a grade do chat e a ferramenta `anuncios` dos agentes usam as mesmas funções
```

Why:
Decidida por Claude. O documento traz os rótulos, não os limites: 3 dias, R$ 20, 5%, 85%, 120% e a regra da saturação são o ponto de partida comum em gestão de tráfego, para o William ajustar trocando REGRAS.

Impacts:
`shared/criativos/selo.ts` · `server/criativos/leitura.ts` · `server/rotas/criativos.ts` · `server/ia/widgets.ts` · `server/ia/ferramentas.ts`

---

## PD-154 — Filtro pelo conjunto, detalhe, gráficos e histórico dos criativos; alcance, vídeo e idade na sincronização

Status: Accepted
Date: 2026-10-20
Corrige o defeito 4 da reunião de 19/10 (abrir o conjunto não filtrava os criativos). Requisitos do William › 02 a 06. Contratos 02 e 02.3. Amplia a PD-081 (o que a sincronização da Meta traz).

Decision:
```
filtro       abrir um conjunto na tabela de conjuntos filtra os criativos ("Só os criativos de <conjunto>: 2 de 7." +
             Mostrar todos); vários abertos, a união
detalhe      folha à direita, por ?criativo=<id> na página da campanha (voltar e Esc fecham): prévia, avaliação e
             saturação com o porquê, no ar desde, texto, os números do tipo da campanha, investimento e resultado por
             dia, os últimos 7 dias, idade e gênero, a análise da IA (PD-155) e "Perguntar à IA sobre este criativo"
gráficos     abaixo do bloco: resultado por criativo, investimento por criativo e idade × gênero do investimento e do
             resultado da campanha
histórico    "Melhores criativos da conta" no Desempenho (02): os acima da média da própria campanha nos 13 meses
             importados, do menor custo relativo ao maior, até 8
entradas     cartão, lista e matriz · nome do anúncio na tabela do Desempenho e na de conjuntos · a grade do chat
sincronização  1 alcance por anúncio e dia nas ações cruas (`acoes.reach`, sem coluna nova): a frequência é a média
             por dia (impressões ÷ alcance somado) · 2 o público de cada conjunto, do `targeting` da Meta (idade,
             gênero, locais, públicos personalizados incluídos e excluídos, interesses e comportamentos, Advantage+) em
             midia_entidades.publico, e publicos_da_empresa conta em quantos conjuntos cada público está, do total, e
             quanto do investimento leva · 3 idade × gênero por anúncio e dia, dos últimos 30 dias de cada rodada
             (public.midia_publico_dias) · 4 retenção de vídeo (`acoes.video_p25` a `video_p100` e `video_thruplay`)
             · 5 visitas ao perfil e seguidores já vêm nas ações cruas que a Meta manda (as chaves em
             shared/criativos/resultado.ts). O histórico de antes chega na revisão diária (28 dias); falha no recorte
             de idade ou no público não derruba a rodada. Fica de fora o tamanho estimado do público (a estimativa da
             Meta é uma chamada por conjunto)
API e banco  GET /api/empresas/:empresa/criativos (· /melhores · /publico · /:anuncio); criativos_da_empresa,
             criativo_da_empresa, publico_dos_criativos e publicos_da_empresa (migration aditiva
             20261020180000_criativos)
```

Why:
Decidida por Claude, dos pedidos do William na reunião e no documento. Folha em vez de rota porque a PD-015 não cria rota abaixo da campanha. As chaves das ações de visita ao perfil e de seguidor são as conhecidas da Meta; conferir na primeira conta real com esse objetivo.

Impacts:
screen-contracts.md (02 · 02.3) · `src/features/performance/criativos/*` · `src/features/performance/components/midia-real.tsx` · `src/features/performance/desempenho-empresa-real.tsx` · `src/lib/conta/criativos.ts` · `server/rotas/criativos.ts` · `server/fontes/meta.ts` · `server/fontes/sincronizar.ts`

---

## PD-155 — Análise do criativo pela IA da pessoa, sob demanda e guardada

Status: Accepted
Date: 2026-10-20
Como a "Análise com Odin" do VK Metrics (`notas/b-v3.md` › 1c) e o "Ao clicar em um criativo" do William. Segue a PD-129 (dossiê), a PD-130 (a IA da pessoa) e a PD-131 (sem crédito).

Decision:
```
o quê        dor ou oferta principal, ângulos de copy, formato, gancho, elementos, chamada para ação, gatilhos, a
             comunicação frente ao cliente ideal do dossiê (PD-129), um resumo e a transcrição do vídeo
entrada      o texto do anúncio, o formato, a miniatura (a imagem vai ao modelo) e o dossiê; o vídeo só quando a IA do
             espaço assiste vídeo (Gemini pelo OpenRouter) e a Meta entrega o arquivo (até 3 min); se o vídeo falhar,
             refaz só com imagem e texto, e a tela diz por que não há transcrição
quando       "Analisar com IA" no detalhe; "Refazer" substitui; criativo trocado depois mostra o aviso
onde fica    public.analises_de_criativos (uma por anúncio), por salvar_analise_do_criativo; evento criativo.analisado
custo        registrarUso como "criativos", com a origem da chave; nada de custo ou crédito na tela
```

Why:
Decidida por Claude. Sob demanda e guardada para não gastar a IA da pessoa em todo anúncio a cada sincronização. Os modelos da OpenAI e da Anthropic pelas chaves diretas não recebem vídeo: a transcrição depende do Gemini.

Impacts:
screen-contracts.md (02.3) · `supabase/migrations/20261020180000_criativos.sql` · `scripts/db-test/fundacao_9j_criativos.test.sql` · `server/criativos/analise.ts` · `server/criativos/video.ts` · `src/features/performance/criativos/detalhe-do-criativo.tsx`

---

## PD-156 — O que os criativos dizem: interesse, intenção, o que parar e testar; criativos no chat

Status: Accepted
Date: 2026-10-20
Requisitos do William › Insights. Completa a ferramenta `mostrar_widget` da PD-105 no tipo grade_criativos.

Decision:
```
interesse e  cada criativo avaliado num quadrante pelo CTR (interesse) e por quem clica e vira resultado (intenção)
intenção     contra as médias da campanha, com o que fazer em cada um; em videoview não se aplica
parar        os abaixo da média e os saturando, com o porquê (regra, sem IA)
testar       "Sugerir testes com IA": a IA da pessoa lê os criativos, os conjuntos e o dossiê e sugere tipos novos de
             criativo e cruzamentos de público × criativo (e o que mais pararia); guardada por campanha em
             public.leituras_de_criativos (salvar_leitura_dos_criativos), medida como "criativos"
chat         Perguntar à IA e agentes (que desenham widgets desde a PD-141): grade_criativos com o mesmo cartão
             (CartaoDoCriativo da biblioteca), a avaliação, a minilinha dos 7 dias e o link ao detalhe; a ferramenta
             `anuncios` dos agentes diz a avaliação, a saturação e desde quando está no ar
fora         Dashboards de Públicos, variação por dia e funil ficam com a frente Inteligência; o recorte por MQL
             espera o conceito de lead qualificado
```

Why:
Decidida por Claude. O que parar sai da regra (sem gastar IA); o que testar precisa de leitura e fica sob demanda.

Impacts:
`src/features/performance/criativos/leitura-dos-criativos.tsx` · `server/criativos/sugestoes.ts` · `server/rotas/criativos.ts` · `server/ia/widgets.ts` · `server/ia/ferramentas.ts`
## PD-140 — Agentes com arte própria: exceção à regra do ladrilho de ícone

Status: Accepted
Date: 2026-10-20
Nota (2026-10-21, PD-167): o exemplo do cartão leva o pedido para a caixa, com o agente como destino, em vez de enviar;
a arte acende com um gesto por agente.
Revê a PD-046 (linha "ícone") e a PD-076 (linhas "ícone" e "catálogo") só na área Agentes. Pedido explícito da reunião de 19/10 ("mais bonitos, interessantes, atrativos"; "pro cara entrar e falar, meu Deus, eu estou entrando em Nárnia").

Decision:
```
onde          os cartões dos agentes na primeira tela de Agentes (/agents) e a abertura da conversa vazia (06.1); em
              nenhum outro lugar: item de lista, menu, tabela e as outras telas seguem sem ladrilho de ícone
arte          uma composição por agente em SVG (src/features/agents/components/arte.tsx): o que ele entrega desenhado
              (a rota do plano, o funil, os criativos em leque, as linhas do texto, a régua do briefing), sobre o
              oceano com brilho azul e ciano e a trama de pontos; só tokens da marca (oceano, azul, ciano, névoa e o
              violeta pontual), nada de hex solto; decorativa (aria-hidden), o nome vem em texto ao lado
brilho        o oceano com brilho, que a PD-086 deixa para materiais, entra também no pedido do topo de /agents
cartão        a arte em cima; o nome e a categoria; "Entrega:" com o trabalho concreto; um exemplo de pedido que abre o
              agente com ele já enviado; o que falta na empresa (GA4, loja) ou o modo diferente (sem Meta Ads, lê o
              print; sem CRM, modelo sem número); a estrela de favorito; sem preço (PD-131)
movimento     entrada em cascata curta e a arte que sobe 4px no passar do mouse, só com prefers-reduced-motion livre
```

Why:
Decidida por Claude a partir do pedido explícito. A PD-076 trocou a grade com ladrilho por uma lista mestre-detalhe porque o ladrilho repetia o mesmo ícone genérico em 21 itens e não dizia nada. A arte daqui é outra coisa: cada agente tem um desenho próprio que mostra a entrega, e a tela deixa de ser uma lista de nomes para ser uma vitrine do que dá para pedir. A exceção fica presa a Agentes para o resto do produto não voltar ao slop.

Impacts:
PD-046 (nota) · PD-076 (nota) · PD-058 (catálogo) · DESIGN.md · screen-contracts.md (06 · 06.1) · `src/features/agents/catalogo.tsx` · `src/features/agents/components/arte.tsx` · `server/ia/agentes/catalogo.ts` (`entrega`)

---

## PD-141 — Agentes começa pela conversa: o pedido no centro, encaminhado ao agente certo ou ao copiloto

Status: Accepted
Date: 2026-10-20
Muda a primeira tela do contrato 06 (era o catálogo "Nova conversa", PD-090). Usa a caixa única (PD-105) e a biblioteca de widgets (PD-104).

Decision:
```
primeira tela  /agents abre com "O que vamos resolver hoje?" sobre o oceano, a caixa única grande (com microfone), quatro
               pedidos para começar (os exemplos dos agentes mais pedidos que rodam na empresa), a linha do dossiê e,
               embaixo, "Ou escolha o agente" com busca, abas, favoritos e os cartões (PD-140)
encaminhar     POST /api/empresas/:id/agentes/encaminhar { texto }: a IA do espaço escolhe, entre os agentes que rodam
               na empresa, o que entrega o pedido; pergunta de número ("quanto gastei", "como foi a semana") vai ao
               copiloto; sem resposta do modelo, a escolha sai pelas palavras do pedido (nome, problema, entrega e
               exemplos do agente); a chamada entra na medição como marketing-os, sem cobrança
agente         a conversa abre em /agents/:id com o pedido no estado da navegação (não na URL), enviado sozinho uma vez,
               com a linha "A The Growth chamou o … para este pedido."
copiloto       o Perguntar à IA abre ao lado com a pergunta numa conversa nova (useAskContext › perguntar)
widgets        os agentes têm a ferramenta mostrar_widget quando a Meta Ads tem dado: gráfico ou os criativos em
               cartões com miniatura, montados no servidor com o dado do banco, na parte data-widget, com o mesmo
               renderizador do Perguntar à IA; no histórico do modelo, o widget vira o resumo em texto
```

Why:
Pedido da reunião ("a primeira tela já é conversa: chat no centro, cartões dos agentes embaixo"). Decidida por Claude a forma: quem escolhe o agente é a IA, porque a pessoa descreve o problema e não sabe o nome do agente; pergunta de número não vira conversa com agente porque o copiloto responde na hora, com o gráfico. O pedido não vai na URL para não ficar no histórico do navegador nem em log.

Impacts:
PD-090 (nota) · PD-105 · PD-104 · contrato 06 e 06.1 · `server/rotas/agentes.ts` · `server/ia/agentes/agente.ts` · `src/features/agents/*` · `src/components/shell/ask-context.tsx` · `src/components/shell/ask-panel-empresa-real.tsx` · `scripts/e2e`

---

## PD-142 — "Aplicar com agente" só leva a agente que roda

Status: Accepted
Date: 2026-10-20
Corrige o defeito 10 da reunião de 19/10 (o "Aplicar com agente" de Processos abriu o Analista de funil, que não roda sem GA4).

Decision:
```
regra          o botão de um documento de Conhecimento abre o agente do documento quando ele roda na empresa; sem a
               fonte de que ele depende (GA4, loja), abre o agente que faz o trabalho parecido (catálogo do servidor ›
               alternativa); sem nenhum, vira "Precisa do GA4" ou "Precisa de loja" e leva a Integrações
alternativas   Analista de funil → Planejador de Growth (os experimentos sobre a Meta Ads); Especialista em
               rastreamento e Analista de e-commerce ficam sem alternativa e dizem o que falta
conversa       aberta direto num agente sem a fonte, a conversa diz o que falta, o caminho para conectar e "Fazer com o
               …", que leva à alternativa com o mesmo contexto
contexto       o chip do material diz o nome do documento desde o primeiro instante ("Material: Revisão do funil")
```

Why:
Decidida por Claude. Levar a uma tela que só diz "não roda" é um beco. A alternativa só existe quando o trabalho é de fato parecido: o rastreamento e a loja não têm substituto honesto, e aí a tela diz o que falta.

Impacts:
contrato 06.1 · contrato 10 (Conhecimento) · `src/components/domain/aplicar-com-agente.tsx` · `src/features/processes/processes-screen.tsx` · `src/features/learn/components/material-list.tsx` · `server/ia/agentes/catalogo.ts` · `src/lib/conta/agentes.ts`

---

## PD-143 — Os agentes falam o vocabulário da conta

Status: Accepted
Date: 2026-10-20
Aplica a PD-048 e a PD-097 às instruções dos agentes. Corrige o defeito 9 da reunião de 19/10 (o Planejador falou em 1 conversão e CPA de R$ 1.649 numa conta de conversas, 133 a R$ 7,57).

Decision:
```
regra          numa conta de leads ou de conversas, as instruções de todo agente proíbem "conversão", "CPA", "compra",
               "receita" e "ROAS" para o resultado: leads e CPL, ou conversas e custo por conversa
planejador     o objetivo de campanha proposto é o que casa com o que a conta otimiza: Vendas (compra), Cadastros
               (lead) ou Engajamento com mensagens (conversas no WhatsApp, Messenger ou Direct); a projeção usa o custo
               histórico do mesmo resultado
créditos       as instruções não falam mais de crédito nem de preço (PD-131)
```

Why:
O vocabulário já vinha da conta desde a PD-097, mas o papel do Planejador falava de "objetivo" sem dizer qual, e o modelo voltava ao padrão de quem vende. A conversa vista na reunião provavelmente era anterior à troca automática do vocabulário (o mesmo período de 90 dias com 1 compra), mas a regra explícita fecha o caminho para o modelo cair nisso de novo. Decidida por Claude.

Impacts:
PD-048 · PD-097 · `server/ia/agentes/instrucoes.ts` · `server/ia/agentes/catalogo.ts` (`{objetivo}`)

---

## PD-144 — O contexto da empresa a um clique do agente

Status: Accepted
Date: 2026-10-20
Usa o dossiê da PD-129. Pedido da reunião ("Onde é que a pessoa bota o contexto da empresa aqui?").

Decision:
```
topo           a barra de cima de Agentes troca o saldo (PD-131) por "Contexto da empresa", que leva a Configurações ›
               Contexto da empresa
primeira tela  "Os agentes leem o dossiê da {empresa}, atualizado em {dia}. Ver o dossiê" (ou "ainda não tem dossiê…
               Montar o dossiê")
conversa       a abertura do agente diz que ele lê o dossiê, com a data e o link; "Sobre o agente" ganha a linha Contexto
```

Why:
Decidida por Claude. O William não achou onde o contexto ficava; o dossiê é o que todo agente lê, então o caminho para ele mora onde o agente está.

Impacts:
contrato 06 e 06.1 · `src/features/agents/components/topo.tsx` · `src/features/agents/components/agent-about.tsx` · `src/features/agents/marketing-os.tsx`

---

## PD-135 — Início abre com a conversa; o botão Perguntar à IA sai do topo nele

Status: Accepted
Date: 2026-10-20
Revê a PD-083 (o destaque do resultado sai do Início) e a PD-012 só no Início (o botão do topo). Reunião de 19/10 (README › Início; notas/c-v4-00-11.md).

Decision:
```
topo          título, frase do ritmo, fonte · a caixa de conversa única (PD-105), grande, com as sugestões e o
              microfone, no lugar do cartão escuro do resultado
pergunta      vai ao Copiloto do Perguntar à IA (a mesma rota e a mesma conversa gravada no banco), com o contexto
              "Visão geral" do Início e o período do topo; sem custo nem saldo à vista (PD-131)
resposta      abre ali mesmo, embaixo da caixa: a pergunta, a linha do que a IA consulta, a resposta no padrão de
              evidência e os widgets (PD-104); só a última troca fica à vista
conversa      "Ver a conversa inteira" abre o Perguntar à IA expandido com a mesma conversa (id e mensagens), para
              continuar; a caixa do Início recomeça
topo do app   no Início com dado o botão Perguntar à IA sai (redundante com a caixa); o atalho "/" leva à caixa da
              página; nas outras telas, e no Início sem dado (Comece por aqui), o botão fica
IA desligada  no lugar da caixa, o que falta (Conectar o OpenRouter, ou a quem pedir)
```

Why:
William, 19/10: "deveria ter um chat aqui no início logo", do título até onde terminava o cartão escuro; o Arthur notou o botão "sobrando" na barra de cima. Decidida por Claude: a resposta abre no Início e leva à conversa inteira (o painel já tem histórico, troca de contexto e anexos; repetir isso no Início dobraria o código), e o botão só sai onde a caixa está.

Impacts:
screen-contracts.md (01 · 05) · information-architecture.md (Início) · `features/home/conversa-do-inicio.tsx` · `components/shell/ask-context.tsx` (`conversaNaTela`, `continuarConversa`) · `app-header.tsx` · `ask-panel-empresa-real.tsx` · `shortcuts.ts` (`focusAsk`) · `scripts/e2e/conta.e2e.mjs`

> 2026-10-21 — PD-186 substitui a linha "resposta" e a linha "conversa": perguntar leva a página à conversa (vários turnos, "Voltar ao painel" e Esc), e "Ver a conversa inteira" vira "Abrir no Perguntar à IA", no topo da conversa.

## PD-136 — Início: números grandes com meta e minilinha; Insights em cartões por cor, todos com destino

Status: Accepted
Date: 2026-10-20
Revê a PD-068 (o desenho dos Insights) e a PD-083 (os quatro cartões). Reunião de 19/10 (README › Início; defeitos 5 e 13; notas/b-v3.md).

Decision:
```
números       cinco, pelo widget numero da biblioteca (PD-104): o resultado, o custo dele e três de mídia (quem vende:
              Conversões · CPA · ROAS · Investimento · CTR; quem capta ou conversa: resultado · custo · CTR ·
              Investimento · CPM); cada um com a variação contra a comparação do topo, a meta do mês numa linha
              própria e a minilinha dos dias do período; o cartão leva ao Desempenho na métrica; sem meta, "Definir meta"
meta          escrita com o alvo, nunca junto da variação: "55% da meta de 242" (resultado) · "dentro do teto de R$ 8,00"
              (custo) · "54% do orçamento de R$ 2.000" (investimento)
Insights      três grupos em colunas, cada um com a cor dele: Precisa de ação (vermelho, os achados abertos, até 3, e
              Ver todos os achados) · Pode melhorar (amarelo: oportunidades das regras e a IA) · Indo bem (verde, a IA);
              cada item é um cartão inteiro clicável (widget insights) com o título, o dado e a ação
destino       achado → o achado (04.1) · item da IA sobre uma campanha → a campanha (02.3) · item da IA da conta inteira
              ("CPA do mês 14% menor") → o Desempenho na métrica de que fala (a IA diz a métrica; item antigo, pelo
              texto; sem métrica, o Desempenho geral)
```

Why:
William, 19/10: os Insights "não parece algo que eu vou clicar", grupos mal separados, "alguma coisa verde, alguma coisa amarela [...] ou vermelho"; o "CPA do mês" não abria nada (defeito 5). O cartão de CTR com "−20% vs período anterior · abaixo da meta" parecia dizer 20% abaixo da meta (defeito 13). Decidida por Claude: o destino do item da conta inteira (o Desempenho na métrica, onde a pessoa acompanha o número) e o quinto número (o resultado, que era o destaque).

Impacts:
PD-068 (nota) · PD-083 (nota) · screen-contracts.md (01) · `shared/widgets/esquema.ts` (insights › `rotulos`) · `components/widgets/cartoes.tsx` (a linha da meta) · `server/ia/leituras.ts` (Insights › `metrica`, sem migration: o item é jsonb) · `lib/conta/ia.ts` · `scripts/e2e/openrouter-falsa.mjs`

> 2026-10-21 — PD-164: o resultado vira o destaque no oceano ao lado dos outros quatro números (o widget numero num cartão-link, com o número que rola e a tag do tom); os Insights viram colunas com o cabeçalho tingido e as linhas-link do widget insights, sem a borda esquerda colorida.

## PD-137 — Cascata da meta no Início

Status: Accepted
Date: 2026-10-20
Reunião de 19/10: o "widgetzinho" do Início é a cascata da meta (README › Início; notas/c-v4-00-11.md).

Decision:
```
onde          embaixo dos números grandes; com Em acompanhamento ao lado (7/12 · 5/12), senão a largura toda
o quê         widget cascata_meta (PD-104) do resultado: Até hoje → Esperado hoje → Meta do mês → Projeção (05/11)
tendência     a mesma projeção da frase do topo ("No ritmo atual, 218 no fim do mês"), para os dois números baterem
sem meta      o que a cascata mostra e "Definir meta" (Metas com a métrica)
fora do mês   "A cascata acompanha o mês corrente." e "Ver este mês" (troca o Período do topo)
```

Why:
Arthur, 19/10: o widget de meta em cascata do exemplo do William no Sheets; o README decidiu que é ele o "widgetzinho" do Início. O cartão escuro saiu para a conversa (PD-135) e levava o ritmo do mês: a cascata guarda essa leitura.

Impacts:
screen-contracts.md (01) · `features/home/inicio-empresa-real.tsx` · `shared/widgets/calculos.ts` (no change)

## PD-138 — O Início relê os números ao voltar à aba e a cada 5 minutos

Status: Accepted
Date: 2026-10-20
Defeito 12 da reunião de 19/10: Investimento de R$ 1.006 no Início do domínio novo e R$ 1.007 nos Dashboards.

Decision:
```
relê          as fontes, a mídia, as metas, os achados e os Insights ao voltar à aba (foco ou visibilidade) e a cada
              5 minutos com a aba à vista; no máximo uma vez a cada 15 s; sem esqueleto (o número troca no lugar)
causa         as duas telas somam a mesma tabela do mesmo banco; o Início estava aberto desde antes da sincronização da
              hora (o "atualizada até" também era outro) e só lia os números ao abrir
```

Why:
Uma tela de acompanhamento aberta o dia inteiro não pode ficar uma sincronização atrás das outras. Decidida por Claude.

Impacts:
screen-contracts.md (01) · `features/home/inicio-empresa-real.tsx` (`useRelerAoVoltar`)

## PD-145 — Dashboards começa pela conversa, com favoritos e uma galeria de modelos prontos

Status: Accepted
Date: 2026-10-20
Amplia a PD-070 e a PD-091 (a central e o criar por prompt) e a PD-104 (as peças ganham o visual). Reunião de 19/10 (README › Dashboards; notas/c-v4-00-11.md e e-v4-23-34.md).

Decision:
```
topo          "O que você quer saber?" com a caixa única (PD-105) na própria lista; enquanto a pessoa escreve, os
              "Prontos que respondem" (até 3 modelos, pelo título, para quem e as perguntas de cada um, sem IA);
              enviar abre a conversa de Criar dashboard (16.2) já com o pedido
ao lado       Favoritos: a estrela em cada modelo, em cada dashboard salvo e no topo do dashboard (16.1); guardados no
              navegador por empresa (preferência de interface · PD-087), como os agentes favoritos; Relatórios também
galeria       "Modelos prontos · N" em cartões, por tema (Visão geral · Resultado · Funil · Mídia paga · Públicos ·
              Criativos · Site e busca · Loja · Vendas), com os dois números do período ou o conector que falta
modelos       de 11 para 28, 29 para quem vende (Visão geral, Para a diretoria, Antes e depois, Custo e eficiência, Retorno da mídia, Para
              onde vai a verba, Funil da mídia, Dia a dia, Entrega e leilão, Tráfego para o site, Só o que está rodando,
              Anúncios que trazem resultado, Conjuntos, os três funis, Variação por dia e Públicos, além dos de antes)
visual        a peça ganha `visual` opcional, que muda só o desenho (o cálculo e a leitura do link são os do tipo):
              rosca e ranking (barras por entidade), combinado e área (série), funil e antes e depois (números),
              dispersão, cartões e avaliação (tabela por entidade) e dias da semana (barras por dia); a IA que monta
              dashboards também escolhe o visual
```
- O "Criar dashboard" segue como página (a conversa ocupa a página · PD-076); a lista é a porta de entrada.

Why:
William: "o chat teria que estar aqui", "o cara vai escrevendo e vê se já tem um dashboard", "o que você quer saber? Temos esses três modelos", "favoritar", "tem poucos componentes". Decidida por Claude: a recomendação roda no navegador (instantânea, sem custo de IA) e favorito é preferência de interface, não dado de negócio.

Impacts:
contratos 16 e 16.1 · `features/dashboards/dashboards-screen.tsx` · `features/dashboards/recomendar.ts` · `lib/favoritos.ts` · `server/dashboards/predefinidos.ts` · `server/dashboards/pecas.ts` (`VISUAIS`) · `features/dashboards/widgets-das-pecas.ts` · `server/ia/dashboards.ts`

---

## PD-146 — Link público com a leitura do período e "Compartilhar com acesso à IA"

Status: Accepted
Date: 2026-10-20
Amplia a PD-091 e a PD-096 (o link para quem só olha). Reunião de 19/10 (README › Dashboards; notas/c-v4-00-11.md, f-v4-34-fim.md).

Decision:
```
leitura       o link abre com "Leitura do período": até três frases e três destaques, montados no servidor do mesmo
              dado das peças (os totais, o que mais mudou contra o período anterior, quem puxou o resultado, o melhor
              dia), sem IA: sempre igual ao que o dashboard mostra e sem custo para quem compartilhou
acesso à IA   no Compartilhar, "Compartilhar com acesso à IA" com o limite de perguntas do link (10, 20, 50 ou 100);
              quem recebe vê "Pergunte sobre este dashboard" com a caixa única e quantas perguntas restam
quem paga     a IA do dono do link (a do espaço: chave da Anthropic, da OpenAI, do OpenRouter ou a reserva · PD-130 ·
              PD-131); a API lê a chave com a chave secreta depois de o banco aceitar a pergunta pelo token
limite        o banco conta cada pergunta antes de a IA responder (`dashboard_publico_perguntar`, anon, pelo token) e
              para no limite (`limite_do_link`); mais 10 perguntas por minuto por IP; revogar encerra o chat junto
o que a IA vê só o dado do dashboard no período do link, em texto; responde só com ele, sem outro período, outra
              fonte nem dado da conta; a medição registra o uso como "link-publico"
```

Why:
William: "o ideal seria que viesse já uma análisezinha", "um chatzinho para o cara conversar com a IA e entender"; o Arthur propôs "Compartilhar com acesso à IA". Decidida por Claude (README › Decisão que tomo): a IA do dono, com limite por link; a leitura curta sem IA, para nunca dizer um número diferente do gráfico.

Impacts:
contratos 16.1 e 16.3 · migration `20261020160000_inteligencia_link_com_ia_e_leitor.sql` · `server/dashboards/leitura.ts` · `server/ia/link-publico.ts` · `server/rotas/dashboards.ts` · `features/dashboards/components/compartilhar-dialog.tsx` · `features/dashboards/shared-dashboard-screen.tsx`

---

## PD-147 — Relatório criado conversando, para quem lê; modelos prontos e "Do zero" honesto

Status: Accepted
Date: 2026-10-20
Amplia a PD-092 e a PD-066 (relatórios e resumos da IA). Reunião de 19/10 (README › Relatórios; defeito 6; notas/c-v4-00-11.md, f-v4-34-fim.md).

Decision:
```
conversa      "Criar conversando" no topo de Relatórios, com a caixa única: a IA do espaço pergunta, uma coisa por vez,
              para quem é, a frequência, as informações-chave e o que transmitir, e entrega o rascunho (nome, para
              quem, o que transmite, foco, seções, período e agenda); a pessoa cria pelo botão do rascunho (com os
              e-mails de quem recebe) ou ajusta no diálogo de três passos; a IA nunca grava
para quem     o relatório tem leitor (`relatorios_leitor`: público, objetivo e foco geral, diretoria, mídia ou
              criativos), também no diálogo ("Para quem", "O que transmitir", "Olhar para"); com leitor, a execução
              abre o retrato com "Para {quem}", a leitura que a IA do espaço escreve para aquele leitor com os números
              do retrato; com o foco em criativos, entra o bloco dos anúncios com a miniatura; sem IA, sai sem a
              leitura (o resto não depende dela)
modelos       Resumo do dia, Executivo semanal, Para a diretoria, Resultados do mês para o cliente, Mídia paga do mês,
              Criativos da semana, Metas do mês e Reunião de resultados; a conversa mostra os que respondem ao que a
              pessoa procura; cada um preenche também para quem é
do zero       "Em branco" vira "Do zero": começa sem seção e sai só com as escolhidas no passo 2 (o "Em branco" saía
              com as do padrão)
```

Why:
William: "Pra quem é esse relatório? Qual é a frequência? Quais são as informações chaves? O que você quer transmitir?"; Arthur: "direcione a análise desse relatório", "para o diretor, para o analista de criativos"; "Em vez de ser em branco, fazer conversando com a IA". Decidida por Claude: a conversa só monta o rascunho (quem decide e cria é a pessoa) e a leitura dirigida é um bloco do retrato, gravado como os outros.

Impacts:
contrato 08 · migration `20261020160000_inteligencia_link_com_ia_e_leitor.sql` · `server/ia/relatorios.ts` · `server/relatorios/leitura.ts` · `server/relatorios/executar.ts` · `server/rotas/relatorios.ts` · `features/reports/criar-conversando.tsx` · `features/reports/modelos.ts` · `components/conversa/conversa-na-tela.tsx`

---

## PD-148 — Relatório visual, aberto pela última versão, com as versões à vista

Status: Accepted
Date: 2026-10-20
Amplia a PD-092 e a PD-104. Reunião de 19/10 (README › Relatórios; defeitos 7 e 8).

Decision:
```
visual        cada bloco do retrato leva widgets da biblioteca: os números do período com a variação e a minilinha
              (Resumo executivo), a cascata e o progresso da meta (Indicadores vs meta), cada número antes e depois e o
              resultado por dia contra o período anterior tracejado (O que mudou) e o ranking das campanhas com a
              variação; o e-mail fica com o texto dos blocos
sem meta      sem meta, o indicador diz o mês passado ("sem meta · setembro: R$ 900"); o retrato grava quantas metas
              usou, e o retrato de antes das metas do mês avisa isso, com "Gerar de novo"
abrir         a linha abre a última versão ("Abrir" e o nome); "Gerar agora" vai para o ⋯ (ou fica na linha enquanto
              não há versão); gerar de novo no mesmo minuto abre a versão que acabou de sair, sem o aviso de espera
versões       cada execução é uma versão: a linha diz quantas há, e a execução aberta tem o seletor "Versões · N"
avisos        o aviso de erro some em 10 s e ao trocar de aba (o de limite ficava preso na tela)
por           execução de quem não tem nome no cadastro diz "por alguém da equipe" (o "por" saía sem nome)
créditos      sai o resto dos créditos de Relatórios e do Novo resumo da IA (CreditsNote, "1 crédito por execução" · PD-131)
```

Why:
William: "deveria ter mais artefatos", "Ele compara, ó. Só não é nada visual", "Não faz sentido eu ter que gerar pra ver de novo", "deveria ter versionamentos"; os defeitos 7 e 8 da reunião. Decidida por Claude: o widget vai gravado no retrato (abrir uma versão antiga mostra os gráficos daquele dia) e o "sem meta" passa a dizer algo.

Impacts:
contrato 08 · `server/relatorios/corpo.ts` · `server/relatorios/tipos.ts` · `features/reports/components/corpo-do-relatorio.tsx` · `features/reports/components/execucao-dialog.tsx` · `features/reports/reports-screen.tsx` · `features/reports/textos.ts` · `features/routines/resumo-dialog.tsx`

---

## PD-149 — Relatório vai por e-mail; dashboard se compartilha por link

Status: Accepted
Date: 2026-10-20
Confirma a PD-092 (e-mail) e a PD-091 (link). Reunião de 19/10 (README › Relatórios › Decisão da reunião; notas/f-v4-34-fim.md).

Decision:
- O relatório é uma foto de um período: vai por e-mail (e fica no Histórico do app), sem link público. O WhatsApp "Em breve" sai da entrega de Relatórios e do Novo resumo da IA.
- O dashboard está sempre aberto e se compartilha por link (PD-146). A experiência de criar é a mesma (conversa e modelos prontos).

Why:
William: "O relatório é uma foto, né? Então ele não compartilha, ele só vai no e-mail." Decidida na reunião.

Impacts:
contrato 08 · `features/reports/components/agenda-e-entrega.tsx`

---

## PD-150 — Metas por conversa, aceitando as recomendações, e visuais; as regras de detecção saem da tela

Status: Accepted
Date: 2026-10-20
Revê a PD-020 (o liga e desliga das regras na tela) e amplia a PD-083 e a PD-071 (a sugestão pelo histórico). Reunião de 19/10 (README › Metas; defeito 14; notas/e-v4-23-34.md, f-v4-34-fim.md; transcrição d-v4-11-23 11:49–12:51).

Decision:
```
conversa      "Definir conversando" no topo de Metas, com a caixa única: a pessoa diz o que quer ("300 resultados com
              R$ 3.000") ou pede sugestão, e a IA do espaço propõe as metas, coerentes entre si, com o porquê de cada
              uma (o mês corrente, o passado e a sugestão pelo histórico vão no pedido); cada meta se aceita com um
              clique, ou todas; a IA nunca grava
sugestões     "Sem meta" ganha "Aceitar as N sugestões" (o mês passado com 5% de melhora; o orçamento igual)
visual        a cascata da meta principal (o resultado; sem meta dele, o orçamento), o progresso de cada meta com o
              ritmo do mês e a variação por dia contra a meta (requisitos do William, página 6): o acumulado contra a
              linha reta nas de volume (investimento contra o orçamento, resultado contra a meta) e o valor de cada
              dia contra o alvo nas de custo e taxa
regras        o cartão Regras de detecção sai da tela; a detecção segue rodando no banco com o padrão (as 11 ligadas);
              a regra que alguém desligou antes aparece numa linha com "Voltar ao padrão" (religa todas)
```

Why:
William: "Seria legal se fosse conversacional", "Ele recomenda. Aí sim", "não tem nada visual"; Arthur e William: as regras "pra esse primeiro momento tá sobrando". Decidida por Claude (README › Decisão que tomo): as regras saem da tela e a detecção continua no banco; o "Voltar ao padrão" resolve a regra desligada na demonstração (defeito 14) sem migration que apague dado.

Impacts:
contrato 07 · PD-020 · `server/ia/metas.ts` · `server/rotas/metas.ts` · `features/goals/metas-empresa-real.tsx` · `features/goals/metas-por-conversa.tsx` · `features/goals/visual-das-metas.ts`

---

## PD-151 — Requisitos de mídia do William: funil por etapa, tipo de campanha, taxonomia, públicos e variação por dia

Status: Accepted
Date: 2026-10-20
Amplia a PD-145 com o documento do William de 20/10 (`docs/reunioes/2026-10-19/requisitos-william-midia.md`, páginas 4 a 8). As páginas 1 a 3 (criativos) são da frente Criativos; as 9 a 11 (Google Ads) esperam o conector (PD-095).

Decision:
```
funil         as etapas que a Meta manda nas ações de cada dia viram métricas: page views (CPV), produto visto,
              carrinho, checkout, inclusão de pagamento, compra, lead (CPL) e conversa (custo por conversa), com o custo
              de cada etapa; modelos "Funil de captação de leads", "Funil de conversas" e "Funil do e-commerce" (a
              passagem entre etapas no widget funil); o funil começa nas impressões (CPM)
tipo          cada campanha tem um tipo (leads, vendas, mensagens, tráfego, engajamento, reconhecimento, app, outro): a
              tag da taxonomia ou, sem ela, o do objetivo da Meta; a peça filtra por tipo, e o dashboard (16.1) tem o
              filtro "Tipo de campanha" e a janela "Últimos 3 dias" e "Últimos 7 dias", sem mexer no período do topo
taxonomia     "Taxonomia das campanhas" em Dashboards: a IA propõe um nome no mesmo padrão e a tag do tipo de cada
              campanha; a pessoa confere, ajusta e salva (`campanhas_taxonomia`); os dashboards e o link mostram o nome
              normalizado na leitura por campanha (as outras telas seguem com o nome da Meta)
públicos      o público é o conjunto de anúncios: modelo "Públicos" com cartões (a avaliação e a % da verba), a
              dispersão investimento × resultado, a rosca da verba, o ranking e a tabela de avaliação; avaliação pelo
              custo do resultado contra a média dos outros (até 15% de diferença é "na média"; menos de 5% da verba
              fica "sem avaliação")
variação      modelo "Variação por dia": investimento, resultado e custo por dia e a média de cada dia da semana (o
              padrão dos melhores e dos piores dias); contra a meta, no visual de Metas (PD-150)
leitura       `midia_do_dashboard_com_acoes` (sessão) e `dashboard_publico_midia_com_acoes` (link): o filtro por tipo, a soma de cada
              ação e o nome normalizado; as de antes seguem iguais
```
- Fica de fora até a sincronização da Meta trazer (combinar com a coordenação e a frente Criativos): alcance e frequência; o público de cada conjunto ("em quantos conjuntos o público está XX/total") e a correlação com o tamanho do público; gênero e idade; retenção de vídeo (25 a 100%); visitas ao perfil e seguidores. MQL (CMQL) espera o CRM com o lead qualificado.

Why:
Documento do William de 20/10, repassado pela coordenação como escopo da frente. Decidida por Claude a forma: tudo o que a sincronização já guarda (as ações, o objetivo, o conjunto) vira métrica, filtro e modelo; o que ela não traz fica dito, sem número inventado (PD-087).

Impacts:
contratos 16 e 16.1 · migration `20261020170000_inteligencia_funil_tipo_e_taxonomia.sql` · `server/dashboards/pecas.ts` · `server/dashboards/dados.ts` · `server/dashboards/predefinidos.ts` · `server/ia/taxonomia.ts` · `server/rotas/dashboards.ts` · `features/dashboards/components/taxonomia-dialog.tsx` · `features/dashboards/dashboard-screen.tsx` · `features/dashboards/widgets-das-pecas.ts`

---

## PD-170 — Dashboard aberto: frase de dado no topo, visão que gruda, o dado que se move e a pergunta no pé

Status: Accepted
Date: 2026-10-21
Aplica a PD-162 e a PD-163 a Inteligência › Dashboards (16, 16.1, 16.2 e o link 16.3), pela direção visual de 20/10 (›
3.8, Dashboards). Amplia a PD-145 (a conversa da lista) e a PD-146 (o chat do link).

Decision:
```
topo          embaixo do h1, a frase de dado da primeira peça de números ("Investimento R$ 12.400, conversões 310 e
              CPA R$ 40,00. CPA −11% vs período anterior."), com os números que rolam e a variação que mais pesou na
              cor do sentido da métrica; sem peça de números, o "para quem" no lugar; depois "para quem · fontes,
              dados até"; Compartilhar é a ação primária
visão         Tipo de campanha e Janela na faixa de abas do `CabecalhoDaPagina` (base), que gruda ao rolar, com a
              hairline; caminho, h1, a frase e as ações também pelo `CabecalhoDaPagina`, em toda a frente
peças         o esqueleto tem a geometria das peças e a grade entra por opacidade quando o dado chega: quem se
              move é o dado (o gráfico desenha, o número rola), não o cartão; trocar o período ou a visão deixa o dado que estava na
              tela até o novo chegar ("Atualizando os números…" com as barras), e o número rola de um para o outro;
              na prévia do Criar dashboard, sem esqueleto: a IA trabalhando e depois as peças montando uma a uma
              (360 ms, 80 ms entre elas, de 0,98 a 1)
pé            "Pergunte sobre este dashboard" no pé do 16.1, na coluna de 720 px: a pergunta vai ao Perguntar à IA
              numa conversa nova, com o contexto das peças, e a resposta chega com os widgets no painel; no link, o
              chat de quem recebe desce para o pé, fora de cartão (a conversa não mora em cartão)
link          a mesma pele: barra com o logotipo e "Só leitura", h1 com a frase de dado, a leitura do período, as
              peças e o rodapé "Feito com" e o logotipo; link encerrado com as barras em névoa
lista         a caixa "O que você quer saber?" fora de cartão; modelos em cartões-link (sobem 2 px, sombra 2 e a
              seta), com os dois números em Poppins que rolam ao entrar na tela; favoritos e "Seus dashboards" em
              listas no cartão
```

Why:
Decidida por Claude, pela direção visual de 20/10 e pelo pedido do Arthur para o vídeo dos investidores ("UI bizarra
de boa", animações, densidade): o dashboard aberto é o momento "uau" da frente. A pergunta no pé segue a Perplexity
Finance (KPIs, resumo e a conversa no pé da página) e usa o Perguntar à IA que já existe, sem rota nova nem gasto novo.
A conversa no link desce para o pé para quem recebe ver primeiro o dashboard e a leitura, e perguntar depois.

Impacts:
contratos 16, 16.1, 16.2 e 16.3 · `features/dashboards/dashboard-screen.tsx` · `dashboards-screen.tsx` ·
`shared-dashboard-screen.tsx` · `components/pecas.tsx` · `components/previa.tsx` · `components/topo.tsx` ·
`textos.ts` (`resumoDoTopo`); a variação da frase na `TagDeVariacao`, os esqueletos no `WidgetPendente` com `forma`
e os vazios no `EstadoVazio` (base). Os gráficos e números de dentro dos widgets desenham e
rolam pelo renderizador da biblioteca (frente base, `src/components/widgets`).

---

## PD-171 — Metas em cartões com a régua; a tabela e o widget de progresso saem

Status: Accepted
Date: 2026-10-21
Revê a parte "visual" da PD-150 (o progresso de cada meta) e o item 5 do contrato 07 (a tabela das metas).

Decision:
```
cartão        cada meta do mês num cartão: o nome, o valor em Poppins 28 (rola na entrada), o alvo ("meta R$ 10,00",
              "orçamento R$ 3.000"), a régua (Goal Ruler: o traço do alvo a 2/3, a barra do valor na cor do status;
              nas cumulativas, a barra cheia é o que acumulou e a pontilhada vai até a projeção do mês) e o status em
              cor, forma e palavra com a distância ou a projeção; ⋯ com Editar e Excluir
grade         4 colunas a partir de 1280 px, 2 no tablet, 1 no celular; a barra cresce da esquerda e o número rola
              (600 ms, em cascata de 40 ms)
sai           a tabela das metas e o widget "Progresso de cada meta" (o cartão diz as duas coisas); ficam a cascata
              da meta e a variação por dia contra a meta (o último, em número ímpar, ocupa a linha inteira)
ordem         Definir conversando no topo (fora de cartão), os cartões, os visuais e "Sem meta · N"
```

Why:
Decidida por Claude, pela direção visual de 20/10 (› Metas: "cada meta como cartão: valor em Poppins 28, régua e ritmo
do mês com projeção pontilhada; status em cor, forma e palavra") e pelo craft floor: a tabela e o widget de progresso
repetiam o mesmo dado em dois lugares. O cartão é componente de domínio (como o MetricaCard), não gráfico novo: os
gráficos seguem na biblioteca (PD-104).

Impacts:
contrato 07 · PD-150 · `features/goals/cartao-da-meta.tsx` · `metas-empresa-real.tsx` · `visual-das-metas.ts` ·
`metas-por-conversa.tsx` · `scripts/e2e/conta.e2e.mjs` (o passo de Metas procura a lista de cartões)

---

## PD-179 — Logotipo real das fontes em Integrações: exceção à regra do ladrilho

Status: Accepted
Date: 2026-10-21
Revê a PD-046 (linha "ícone") e a PD-076 só para os logotipos de terceiro, como a PD-140 fez com a arte dos agentes.

Decision:
```
onde          Integrações (cartões das fontes e da IA do espaço, o par do diálogo de conectar) e Configurações ›
              Sistemas integrados; em nenhum outro lugar vira ladrilho decorativo
o quê         o logotipo da própria marca (Meta Ads, Google Ads, GA4, Search Console, Nuvemshop, Shopify, RD Station
              CRM, HubSpot, Pipedrive, Anthropic, OpenAI, OpenRouter) em src/features/integrations/logos/*.svg, com as
              cores da marca de cada um dentro do arquivo (fora dos componentes); a The Growth entra com o símbolo
moldura      papel, 7,2px, anel da elevação 1; 40px com o logotipo de 28 no cartão, 28 com 18 na linha de lista
estado       "Em breve" com o logotipo em cinza; o nome sempre em texto ao lado (o logotipo é decorativo)
fora          o Claude e o ChatGPT na tela do conector MCP seguem sem logotipo (termos, PD-132)
```

Why:
Decidida por Claude, pelo briefing da passada visual de 21/10 ("os logos de terceiros nos cartões de Integrações são
uma exceção aceitável à regra de ladrilho") e pela direção visual › Integrações. O logotipo de terceiro é conteúdo: diz
qual sistema é antes do nome, como em todo diretório de integrações (affectUI, Linear, Vercel). A regra do ladrilho
segue para ícone genérico repetido.

Impacts:
PD-046 (nota) · PD-076 (nota) · DESIGN.md (Diálogo de conectar, Integrações) · screen-contracts.md (12 · 14 · 14.1) ·
`src/features/integrations/logo-da-fonte.tsx` · `src/features/integrations/logos/*`

---

## PD-180 — Telas de conta em duas metades: o painel da marca e o formulário

Status: Accepted · linhas "tela larga" (a arte do painel) e "movimento" Superseded by PD-182
Date: 2026-10-21
Revê o desenho das telas de conta da PD-079 (o cartão centrado no canvas); o comportamento, os textos e os erros ficam.

Decision:
```
tela larga    à esquerda (5/11) o oceano com o logotipo em branco e as três barras do símbolo, grandes, sobre as
              linhas de grade de um gráfico; à direita o formulário no papel, coluna de 24rem centrada, h1 Poppins 24
movimento     as barras crescem da base uma vez, 600 ms cada, 90 ms entre elas, a maior em ciano (o sinal sobre o
              oceano); com movimento reduzido já aparecem inteiras
celular       só o formulário, com o logotipo em cima; sem o painel
vale para     Entrar, Criar conta, Confirme seu e-mail, Recuperar e Nova senha, Aceitar convite e Autorizar a IA
```

Why:
Decidida por Claude: o Entrar é a primeira coisa do vídeo dos investidores de 21/10. O cartão no canvas era correto e
anônimo; o painel põe a marca e o momento autoral do produto (o dado sobe, PD-163) no primeiro segundo, sem frase de
venda e sem número inventado.

Impacts:
PD-079 (nota) · DESIGN.md (Telas de conta) · screen-contracts.md (20) · `src/features/conta/conta-layout.tsx`

---

## PD-181 — Galerias com busca e abas que deslizam: Integrações com as conectadas no topo, Conhecimento em seções

Status: Accepted
Date: 2026-10-21

Decision:
```
cabeçalho     CabecalhoDaPagina da base (h1, o resumo em dado, a busca nas ações) com as categorias nas Tabs da base
              (o sublinhado que desliza, PD-163), que grudam ao rolar; em Conhecimento, a contagem em cada aba;
              vazio de busca no EstadoVazio com a forma de grade e "Limpar busca"
Integrações   em Todas, as fontes conectadas sobem para o grupo "Conectadas"; numa categoria, vêm primeiro; busca pelo
              nome, pelo que traz e pela categoria; a IA aparece na busca por "IA", "OpenRouter", "Claude"…
Conhecimento  em Todos e sem busca, seções por categoria com a contagem e "Ver só …"; com categoria ou busca, uma grade
cascata       a entrada anima uma vez por tela; filtrar e buscar não repetem
```

Why:
Decidida por Claude, pela direção visual de 20/10 (Integrações: "Conectadas no topo", "abas por categoria com sublinhado
que desliza e busca"). O que está ligado é o que a pessoa vem conferir; a galeria de 23 documentos lia como cartões
iguais e ganha hierarquia por seção.

Impacts:
screen-contracts.md (09/10 · 12 · 14 · 21) · `src/features/integrations/*` · `src/features/processes/processes-screen.tsx` ·
`src/features/settings/settings-screen.tsx` (o mesmo cabeçalho, com as abas da página)

## PD-185 — Início em cabine: a frase do mês é o título, a conversa no eixo e o gráfico que atualiza o número

Status: Accepted
Date: 2026-10-21
Revê a PD-164 (o topo e o alinhamento da caixa no Início) e a apresentação da PD-136 e da PD-137. Os cinco números, os
destinos, a cascata com meta e os Insights por tom seguem.

Decision:
```
                         Bom dia, Arthur                                   saudação pela hora e o primeiro nome, ink-2
         100 conversões até hoje. No ritmo, 152 no fim de outubro.          h1 Poppins 26/30, 600; números em tinta
     ✕ 4 achados pedem ação     Meta Ads · Loja, atualizada até 14:05       link para Achados · a fonte
                 ┌ caixa 720, centrada ┐  [sugestões]  GPT-6.1 Sol responde
┌ destaque no oceano ─────┐ ┌ número ┐ ┌ número ┐
│ o cursor segue o dia    │ ├ número ┤ ├ número ┤
└─────────────────────────┘ └────────┘ └────────┘
┌ Sem meta de conversões neste mês. …                     [Definir meta] ┐    faixa, sem meta
```
- **Topo:** a frase do mês vira o h1 (no lugar de "Início"), no vocabulário da conta e no período do topo: "N de M
  conversões até hoje. No ritmo, P no fim de outubro." no mês corrente; fora dele, "N conversões nos últimos 7 dias.". Os
  números rolam dentro da frase; o leitor de tela lê a frase com os valores finais. "N achados pedem ação" leva a Achados.
  A fonte numa linha só, com no máximo dois segmentos "·". Tudo centrado, no eixo da caixa.
- **Caixa:** centrada na coluna de leitura (volta à PD-161 também no Início), com as sugestões e o modelo que responde (o
  do espaço, da configuração) no mesmo eixo.
- **Destaque:** o gráfico atualiza o número (assinatura 3 da direção visual): mouse, dedo ou setas levam um cursor ao
  dia e o número rola até o acumulado dele, com "até 14 out"; ao sair, volta ao de hoje. O ponto de hoje pulsa uma vez;
  a projeção leva o número previsto na ponta. Sem "Definir meta" no cartão escuro (a faixa da cascata diz).
- **Números:** a minilinha da biblioteca vira curva monotônica, com área leve e o ponto do último dia (vale para todo
  widget `numero`); a comparação ("vs período anterior") não se repete nos quatro (o destaque a diz; o leitor de tela
  ouve em cada um); "Definir meta" só no hover ou no foco do cartão (sempre no toque).
- **Cascata sem meta:** uma faixa de uma linha com o que ela mostra e "Definir meta", no lugar do cartão vazio de 300 px.
- **Insights:** até três linhas por coluna (o resto em "Ver mais N" ou, nos achados, "Ver todos"), o dado em até duas
  linhas, colunas sem esticar até a mais alta.
- **Abertura:** uma frase só: a saudação aparece, a frase sobe com os números rolando, a caixa acende a borda, o destaque
  desenha a área e os quatro entram em cascata; o que chega tarde não espera a fila.

Why:
Decidida por Claude, pela direção escolhida pelo Arthur para o vídeo de 21/10 ("Cabine + conversa cinema"): o título
"Início" não dizia nada e a frase do mês, o dado que importa, estava em texto pequeno; a caixa de 720 px alinhada à
esquerda numa página de 7xl deixava o rótulo do modelo desalinhado; as minilinhas em serrote, o "Definir meta" e a
comparação repetidos e o vazio da cascata eram ruído. O scrub é a assinatura 3 da direção visual.

Impacts:
PD-164 (nota) · PD-161 (nota) · screen-contracts.md (01) · `features/home/*` · `components/widgets/mini-linha.tsx`
(curva, área e ponto) · `components/widgets/tom.tsx` (`data-slot="comparacao"`) · `components/movimento/numero-que-rola.tsx`
(`duracao`) · `scripts/e2e/conta.e2e.mjs`

> 2026-10-21 — PD-193: nos quatro números do Início, a minilinha cheia é a média de 7 dias, com o dado do dia leve por
> baixo e o ponto real do último dia. PD-194: Insights com Precisa de ação na coluna larga quando tem duas linhas ou mais,
> e a faixa sem meta com o contorno da cascata e sem a palavra "cascata".

## PD-186 — Conversa cinema no Início: perguntar transforma a página

Status: Accepted
Date: 2026-10-21
Substitui em parte a PD-135: a resposta deixa de abrir embaixo da caixa com "Ver a conversa inteira"; a página vira a
conversa. O resto da PD-135 (a caixa no Início, o Copiloto e a conversa gravada, o botão do topo que sai) segue.

Decision:
```
painel ──pergunta──▶ a frase e os números sobem e saem (2/3 da entrada) ──▶ a caixa desliza (FLIP, layoutId) e
                     assenta no fim da coluna, presa embaixo; a conversa ocupa a página, turno a turno
conversa ──Voltar ao painel (topo) ou Esc──▶ a conversa sai; os números voltam como estavam (montados, sem rolar do zero)
```
- A conversa na página tem vários turnos: a bolha da pessoa, as barras trabalhando, o texto e os widgets (PD-165), as
  próximas perguntas acima da caixa.
- "Voltar ao painel" guarda a conversa: no painel, "Voltar à conversa" a reabre, e a próxima pergunta a continua.
- "Abrir no Perguntar à IA" (no topo da conversa) leva a mesma conversa ao painel expandido, para seguir em outra tela;
  a caixa do Início recomeça. Sai o "Ver a conversa inteira".
- Movimento reduzido: troca direta, só com opacidade. No celular, a conversa ocupa a tela com a caixa presa embaixo.
- O botão Perguntar à IA do topo continua fora no Início (`conversaNaTela`) e o contexto da tela segue o da cabine.

Why:
Decidida por Claude, pela direção escolhida pelo Arthur ("conversa cinema", o momento overdrive do vídeo): a resposta
espremida embaixo da caixa empurrava os números para baixo e levava a outro lugar para continuar. O painel cheio passa a
ser a própria página; o diálogo fica como "Abrir no Perguntar à IA" porque só ele segue a pessoa de tela em tela.

Impacts:
PD-135 (nota) · screen-contracts.md (01 · 05) · information-architecture.md (Início) · `features/home/conversa-do-inicio.tsx`
· `features/home/modo.ts` · `features/home/inicio-empresa-real.tsx` · `scripts/e2e/conta.e2e.mjs` (o passo do Início)

> 2026-10-21 — PD-194: a conversa assenta embaixo, junto da caixa, e a cabine recolhida (os cinco números) fica no topo
> da conversa.

## PD-193 — Minilinha com a média de 7 dias nos números do Início

Status: Accepted
Date: 2026-10-21
Revê o item "Números" da PD-185 (a curva monotônica continua; muda o que ela desenha nos quatro números do Início).

Decision:
```
┌ CPA ─────────────────────┐
│ R$ 64,65  [↓ 35%]         │
│ ╭──────╮___╭───────●      │  linha cheia: a média de 7 dias (com a área leve)
│ ∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿         │  por baixo: o dado do dia, 1 px a 22% (50% no hover do cartão)
│ média de 7 dias  ● último dia │  a legenda, 11 px muted
└──────────────────────────┘
```
- Nos quatro números do Início (custo, ROAS ou CTR, investimento, CTR ou CPM), a minilinha cheia é a média móvel de 7
  dias; ela começa no 4º dia (com menos de metade da janela, a "média" seria o próprio serrote: ali só o dado do dia
  aparece). O dia sem valor quebra as duas linhas. A linha ganha 40 px de altura.
- O ponto continua no valor real do último dia. A escala junta o dado e a média, então nada sai do desenho.
- Rotulada: legenda "média de 7 dias" e "último dia" embaixo; para o leitor de tela e na dica do desenho, "Média de 7 dias
  de cada dia do período; o ponto marca o valor real do último dia.".
- Só com pelo menos 14 dias no período; com menos, a linha é o dado do dia, como antes. O destaque (o acumulado) e as
  outras telas não mudam: a média é pedida pela tela (`ComMediaMovel`), não é o padrão da biblioteca.

Why:
Decidida por Claude, pelo pedido do Arthur no ciclo de referências de 21/10: CPA e ROAS por dia oscilam e a curva suave
ainda serrilhava ("serrote"), o que lia como instabilidade que o número ao lado não confirma. A média mostra a tendência,
como a faixa de KPIs com tendência do affectUI, e o dado do dia por baixo e o ponto real mantêm a honestidade.

Impacts:
PD-185 (nota) · screen-contracts.md (01) · `components/widgets/mini-linha.tsx` (`media`, `ComMediaMovel`) ·
`features/home/inicio-empresa-real.tsx` · `scripts/e2e/conta.e2e.mjs`

## PD-194 — Início: a conversa assentada na caixa, a cabine recolhida e Precisa de ação na coluna larga

Status: Accepted
Date: 2026-10-21
Refina a PD-186 (a conversa cinema) e a apresentação dos Insights e da faixa sem meta da PD-185.

Decision:
```
← Voltar ao painel                         Abrir no Perguntar à IA     topo da conversa, grudado
┌ Conversões ┬ CPA ┬ ROAS ┬ Investimento ┬ CTR ┐                      a cabine recolhida (sm+), com a
│ 100 ▲223%  │ …   │ …    │ …            │ …   │                      variação e a linha da média
│ ╭──╮__╭─   │ …   │ …    │ …            │ …   │
└────────────┴─────┴──────┴──────────────┴─────┘  Linhas: média de 7 dias
                    (o vão fica aqui, no alto)
                                      [como está o mês?]
▮▮▮ Copiloto de Growth  pronto em 1s                                   a conversa assentada embaixo,
CPA R$ 64,65 em 1–21 out …                                             junto da caixa
┌ caixa, presa no fim ┐

Insights
┌ Precisa de ação (7/12) ────────┐ ┌ Pode melhorar (5/12) ┐
│ …                              │ └──────────────────────┘
│ …                              │ ┌ Indo bem ────────────┐
└────────────────────────────────┘ └──────────────────────┘
```
- **Conversa:** a conversa assenta embaixo, junto da caixa, e cresce para cima; a página rola quando passa da tela. A
  caixa continua presa no fim (PD-186).
- **Cabine recolhida:** no topo da conversa, logo embaixo de "Voltar ao painel" (que gruda sozinho; a cabine rola com a
  conversa longa), os cinco números do período numa faixa só: rótulo, valor, a variação no tom e a linha da média de 7
  dias (PD-193, só a média: em 24 px o dado do dia por baixo voltava a serrilhar), com a legenda uma vez para a faixa.
  Só leitura; no celular sai.
- **Insights:** com duas linhas ou mais em Precisa de ação e outro grupo, ela fica na coluna larga (7/12) e Pode melhorar
  e Indo bem empilham ao lado (5/12); senão, as colunas iguais de antes.
- **Faixa sem meta:** o contorno apagado da cascata que vai aparecer (como no estado vazio), "Sem meta de conversões em
  outubro", o que aparece com a meta (sem a palavra "cascata", que a pessoa não vê em lugar nenhum) e "Definir meta";
  plana, sem sombra.

Why:
Decidida por Claude, no ciclo de referências de 21/10: a resposta curta ficava no alto e a caixa no fim, com meia tela
vazia entre elas; a conversa que cresce a partir da caixa é a de um mensageiro, e os números no topo seguem a Perplexity
Finance (os ativos em cima, o chat no pé). As três colunas iguais deixavam a de ação com três linhas e as outras com uma,
com um buraco embaixo; a coluna larga dá peso ao que pede ação. A faixa explicava a tela com uma palavra interna.

Impacts:
PD-186 (nota) · PD-185 (nota) · screen-contracts.md (01) · `features/home/conversa-do-inicio.tsx` ·
`features/home/inicio-empresa-real.tsx` · `features/home/insights.tsx` · `scripts/e2e/conta.e2e.mjs`

---

## PD-182 — O gráfico vira a marca: o momento autoral das telas de conta

Status: Accepted
Date: 2026-10-21
Revê a arte e o movimento do painel da PD-180 (as três barras soltas no canto, com as linhas de grade cortadas).

Decision:
```
composição   o logotipo no alto, à esquerda; uma grade de gráfico que atravessa o painel inteiro (linhas finas em
             branco a 7%, a base a 25%) e a arte na metade de baixo: as barras com ~40% da largura, no lado direito,
             a linha de base a 16% do pé; medida em pixels, a mesma proporção em 1280, 1440 e 1920
o momento    uma linha branca de forma fixa (oscila e sobe; sem número, eixo nem rótulo: não é dado) se desenha da
             esquerda para a direita; ao chegar, os três últimos pontos sobem e viram as três barras do símbolo, que
             sobem de trás da linha de base em sequência, a última em ciano; a linha termina nelas. Curva de chegada,
             cerca de 2,4 s, e tudo para no quadro final
uma vez      por carregamento: trocar entre Entrar, Criar conta e Recuperar senha não repete
reduzido     o quadro final direto
fora         neon, brilho, halo, gradiente, frase de marketing; o ciano só na barra da marca
```

Why:
Decidida por Claude, na direção escolhida pelo Arthur em 21/10 ("o gráfico vira a marca") para o vídeo dos investidores.
O painel tinha um vazio grande e as barras pequenas num canto; agora a primeira coisa que se vê é a tese do produto, o
dado que sobe virando a marca, uma vez e sem fingir dado.

Impacts:
PD-180 (linhas superadas) · DESIGN.md (Telas de conta) · screen-contracts.md (20) ·
`src/features/conta/grafico-da-marca.tsx` · `src/features/conta/conta-layout.tsx`

---

## PD-183 — Entrar abre o app sem recarregar: o painel vira a barra lateral

Status: Accepted
Date: 2026-10-21
Muda o "grava e recarrega" do contrato 20 › Next só no login com senha e com empresa; a troca de empresa continua
recarregando (PD-042).

Decision:
```
quando        o login do Entrar dá certo e a pessoa tem empresa: a conta e a empresa são gravadas como antes e lidas de
              novo no mesmo documento (`abrirNaEntrada` em lib/conta/empresa-aberta.ts: `empresaAberta` e `vocab` são
              valores vivos do módulo), e o Início (ou o `voltar`) abre pela navegação do roteador, com `replace`
transição    View Transition no mesmo documento: o painel oceano encolhe e vira a barra lateral, o logotipo do painel
              vai para o da barra, o formulário sai em opacidade (160 ms) e o Início entra (320 ms); o grupo do painel
              anima em 560 ms na curva de chegada; o quadro novo só é tirado com a barra lateral montada
recarrega     convite, conta que não carregou (`/api/eu`), pessoa sem empresa, já com sessão ao abrir /entrar, e as
              outras telas de conta (Confirmar, Criar conta, Nova senha, Convite): como antes
sem efeito    navegador sem View Transition, movimento reduzido ou tela estreita (sem o painel): a troca normal, também
              sem recarregar
entrando      o botão mostra as barras da marca trabalhando, com "Entrando…" para o leitor de tela
```

Why:
Decidida por Claude, na direção escolhida pelo Arthur em 21/10 (o overdrive funcional da entrada). A recarga deixava a
tela em branco entre o login e o Início; a continuidade do oceano mostra que a pessoa entrou no mesmo produto. Ler a
empresa de novo só na tela de conta é seguro: nada da shell montou ainda, e quem guarda estado da pessoa acima do
roteador (a sessão, os favoritos dos agentes, o sino) lê de novo pelo aviso `quandoAEmpresaAbrir`.

Impacts:
screen-contracts.md (20) · `src/lib/conta/empresa-aberta.ts` · `src/lib/conta/destino.ts` (`prepararEntrada`) ·
`src/features/conta/conta-util.ts` · `src/features/conta/entrada-no-app.ts` · `src/features/conta/entrar-screen.tsx` ·
`src/app/conta.tsx` · `src/app/agents.tsx` · `src/styles/globals.css` (Entrar → Início) ·
`scripts/e2e/conta.e2e.mjs`

---

## PD-190 — Contas que anunciam: a Meta primeiro, um bloco por plataforma, sempre pergunta

Status: Accepted
Date: 2026-10-21
Revê a parte de busca da PD-112 (as 8 primeiras da Meta por nome, sem ranquear, num bloco só); a coleta, o anunciante
global e o limite de 3 por plataforma ficam.

Decision:
```
nome          "Contas que anunciam" (era "Páginas que anunciam"): conta é o que a pessoa procura na Meta, no Google
              e no LinkedIn; "página" fica só para a página do Facebook
Meta          primeiro, com o nome explícito "Meta (Facebook e Instagram)", "N de 3 confirmadas" e estado próprio;
              sem conta da Meta confirmada, a busca já abre perguntando ("Encontrei estas contas que parecem anunciar
              X. Confere?"); com conta, "Procurar contas"
confirmar     sempre pela pessoa, um clique; nada confirma sozinho; a provável vem marcada no topo com a evidência
Nenhuma destas? colar o link (PD-192) ou buscar por outro nome (a dica do fundador é texto fixo, não placeholder)
Google e      uma linha cada, com estado, "Tentar de novo" e "N de 3" próprios; o Google busca pelo nome quando o
LinkedIn      domínio volta vazio
textos        "coletados todo dia" só sobre as confirmadas; as sugestões ficam separadas delas
carregando    as barras da marca (SinalDeTrabalho) dizendo o que procura, sem esqueleto mudo
API           GET .../paginas/sugestoes?plataforma=meta|google|linkedin&q (uma plataforma por pedido); buscar de novo
              com o mesmo nome refaz o pedido
```

Why:
Decidida por Claude, a pedido do Arthur (21/10): "Não consigo achar a marca da Wonderful e não fica claro que ali é só
Meta Ads", com a direção dele ("encontre as contas do Meta para esse concorrente; identifiquei estas, valida ou quer
procurar? Você também pode colar o link") e as decisões "tudo antes do vídeo" e "sempre pergunta". Crítica de 21/10
(14/40, dois P0).

Impacts:
PD-112 (nota) · screen-contracts.md (17M · 17.2) · `src/features/competitors/contas-que-anunciam.tsx` ·
`src/lib/conta/mercado.ts` · `server/mercado/paginas.ts` · `server/rotas/mercado.ts`

---

## PD-191 — A busca das contas ranqueia no servidor, com nível e evidência

Status: Accepted
Date: 2026-10-21

Decision:
```
fontes (Meta, meta_ad_library pelo domínio (frase exata), Brasil, ativos: agrupados por page_id, contando os
em paralelo)  anúncios cujo link (link_url, legenda, cartões) vai ao domínio · meta_ad_library_page_search pelo nome
              (ou pelo termo) no Brasil · os links de Facebook e Instagram do site (web.ts) e o @ dos perfis
              acompanhados · para até 5 candidatas vindas só pelo nome, os anúncios ativos no Brasil por page_id
pesos         anúncio ativo no Brasil com link para o domínio +60 · página linkada no site +40 · Instagram igual ao
              do site +35 · nome igual +15 (contém +5) · algum anúncio no Brasil +10 · criador, mídia ou
              entretenimento −15
nível         sem anúncio no Brasil (ou sem conferir) → fraca; ≥ 50 → provável; o resto → pode ser; as curtidas só
              desempatam
evidência     texto curto, a que decide primeiro ("14 anúncios ativos no Brasil, o link vai para wonderful.com.br",
              "@wonderfulbr é o Instagram do site", "Nenhum anúncio ativo no Brasil")
categorias    em português ou somem (PD-023)
cache         a evidência de anúncio vale 1 dia; a busca por nome, 30; tudo pelo limite e pela medição do Mercado
custo         busca completa: Meta 2 a 9 chamadas (domínio, nome, a raiz do domínio se for outro nome, a página do
              site se faltar, até 5 contagens) + Google 1 ou 2 + LinkedIn 1, de 4 a 12 (o caso comum, 8); antes eram
              4 (2 da Meta, 1 e 1). Repetida no mesmo dia, sai do cache (0)
```

Why:
Decidida por Claude: a busca por nome devolve páginas do mundo todo (criadores de IA, rádio coreana) e a certa costuma ter
outro nome. O anúncio ativo no Brasil que leva ao domínio é a prova mais forte e barata; o cache de 1 dia segura o
custo de quem abre a tela todo dia.

Impacts:
`server/mercado/paginas.ts` · `scripts/mercado-paginas-teste.ts` (`npm run mercado:test`)

---

## PD-192 — Colar o link da conta, com prévia antes de confirmar

Status: Accepted
Date: 2026-10-21

Decision:
```
aceita        o link da página na Biblioteca de Anúncios (view_all_page_id) · facebook.com/<endereço> ·
              profile.php?id= · /pages/<nome>/<id> · instagram.com/<usuário> · @usuário · o ID puro
não aceita    o link de um anúncio só (?id= da Biblioteca: diz para abrir a página do anunciante) e qualquer outro
              link ("não é de uma página do Facebook, de um perfil do Instagram nem da Biblioteca")
prévia        nome, foto, ID e os anúncios ativos no Brasil, "Ver na Biblioteca de Anúncios", "Confirmar esta conta"
              ou "Cancelar"; a conta já confirmada diz que já está
API           POST .../paginas/resolver { link } → { candidata }; a confirmação usa o POST .../paginas de sempre
```

Why:
Decidida por Claude, a pedido do Arthur ("você também pode colar o link deles aqui, da biblioteca de anúncios"): quem
já sabe qual é a conta não depende da busca, e a prévia evita confirmar a errada.

Impacts:
`server/mercado/paginas.ts` (`lerLinkDaPagina`, `resolverLink`) · `server/rotas/mercado.ts` ·
`src/features/competitors/contas-que-anunciam.tsx`

---

## PD-203 — "Configuração pendente" em duas formas: painel e faixa

Status: Accepted
Date: 2026-10-21

Decision:
```
painel   a seção principal da tela (o site no Google no painel de Concorrentes, Tráfego, Monitor de GEO):
         a mensagem à esquerda e a prévia grande à direita (os números e o gráfico em tracejado), como na PD-176
faixa    a seção secundária (o Google no detalhe do concorrente): a geometria exata do dado que vai entrar ali,
         numa linha (as barras paradas, "Configuração pendente", a frase e os rótulos com o tracejado no lugar do
         número); com o dado, a faixa de números entra no mesmo lugar, sem a tela pular
nunca    a prévia de painel dentro de um cartão estreito (o gráfico espremido corta o rótulo) nem cartão dentro de cartão
```

Why:
Decidida por Claude no ciclo de referência de 21/10: no print de 1440 do Arthur, o "No Google" do concorrente dividia
uma coluna de 2/5 com a prévia de painel e cortava "Tráfego orgânico por mês". Em produção a DataForSEO ainda não está
verificada, então o estado sem fonte é o que aparece no vídeo: compacto e claro (Ubersuggest, visão geral; Vercel Geist
e TypeUI, estado vazio).

Impacts:
`src/features/competitors/configuracao-pendente.tsx` (`forma`) · `src/features/competitors/componentes.tsx`
(`EstadoDaConsulta`, `FaixaDoSite`) · `src/features/competitors/concorrente-screen.tsx`

---

## PD-205 — Meta do mês corrente ou do próximo

Status: Accepted
Date: 2026-10-21

Decision:
```
mês          a meta é do mês corrente ou do próximo (Brasília); o passado nunca muda
API          GET e DELETE com `?mes=AAAA-MM-01`, POST com `mes` opcional; sem mês, o corrente; outro mês, dados_invalidos
tela         o diálogo escolhe o mês ("Outubro | Novembro"); as do próximo ficam em "Planejadas para novembro", com
             Editar e Excluir
régua        a régua, a projeção, os visuais, a conversa e a detecção seguem só no mês corrente; a planejada entra no dia 1º
banco        sem migration: `salvar_meta`, `excluir_meta` e `metas_da_empresa` já recebem o mês
```

Why:
Decidida por Claude a pedido do Arthur (21/10, "a meta do próximo mês"): no fim do mês a pessoa quer deixar novembro
pronto, e a PD-054 só deixava o mês corrente. Planejar não pode mexer na leitura do mês que está correndo.

Impacts:
Revê o "período" da PD-054 · contrato 07 (Decision log de 21/10) · `server/rotas/metas.ts` · `src/lib/conta/dados.ts` ·
`src/features/goals/metas-empresa-real.tsx`

---

## PD-206 — Sempre dá para criar ou ajustar uma meta, com bom senso

Status: Accepted
Date: 2026-10-21

Decision:
```
Nova meta    sempre ativo; o diálogo lista todas as métricas que aceitam meta, com o alvo de quem já tem, e diz quais
             aceitam meta no vocabulário da conta; escolher uma com meta vira edição ("Editar meta", o alvo atual,
             "Salvar", "Substitui a meta de outubro"); ⌘K e `?nova=1&metrica=` nunca abrem vazio
nota         "criada" quando é nova, "atualizada" quando substitui, também pela conversa
erros        o código da API vira texto (sessão, permissão, dado inválido, sem conexão, falha), no lugar do clique
salvando     botão desabilitado com aria-busy e "Salvando…"; um clique grava uma vez
sugestão     na cumulativa do mês corrente, nunca abaixo da projeção do ritmo
IA           as propostas ficam na faixa do histórico (0,5× a 2× do mês passado e do mês corrente); fora dela a API
             recusa e a IA propõe de novo; cada proposta mostra "atual X"
```

Why:
Decidida por Claude depois da crítica de 21/10: "Não consigo criar uma meta" (Arthur). A Fronte tinha meta nas 5
métricas e o botão ficava cinza sem explicação; a conversa sobrescrevia dizendo "criada"; a IA propunha CPM de R$ 1.000
numa conta de R$ 30; o "Usar" sugeria orçamento abaixo do já gasto.

Impacts:
contrato 07 · `src/features/goals/metas-empresa-real.tsx` · `metas-por-conversa.tsx` · `server/ia/metas.ts` ·
`server/rotas/metas.ts` · `scripts/e2e/conta.e2e.mjs` · `scripts/e2e/openrouter-falsa.mjs`

---

## PD-207 — Renomear o espaço de trabalho

Status: Accepted
Date: 2026-10-21

Decision:
```
quem         quem gerencia o espaço (quem o criou · `interno.gere_espaco` · PD-078), a mesma regra de criar empresa;
             quem não gerencia lê o nome e "Só quem criou o espaço de trabalho muda o nome."
regra        nome obrigatório, até 80 caracteres, sem espaço nas pontas (a API e o banco aparam)
banco        `public.renomear_espaco(p_espaco, p_nome)`: security definer, grant só a authenticated, grava
             `espaco.renomeado` (nome e nome anterior) e devolve o espaço {id, nome}; migration só aditiva
             (`20261021220000_renomear_espaco.sql`)
API          `PATCH /api/espacos/:espaco` {nome}, com zod; erros `dados_invalidos` (400) e `sem_permissao` (403)
tela         Configurações › Espaço de trabalho: a linha "Espaço de trabalho" vira o campo com Salvar
             ("Salvando…"), Cancelar e Esc desfazem, erro com texto no campo, nota "Espaço de trabalho renomeado
             para {nome}."; a conta é relida (`/api/eu`) e o nome novo aparece sem recarregar
onde aparece o título do grupo no seletor de empresa (sempre, não só com mais de um espaço) e o item
             "{nome} · Espaço de trabalho" no menu da conta, que leva a Configurações › Espaço de trabalho
```

Why:
Decidida por Claude a pedido do Arthur (21/10, "permita mudar o nome da conta. Tá fixado em Fronte."). O espaço nasce
com o nome da primeira empresa (`criar_espaco`) e nada o mudava; o nome da empresa já mudava em Contexto da empresa.
O nome do espaço não aparecia em lugar nenhum com um espaço só, então renomear sem mostrar não resolveria: o seletor
passa a ter o nome no título do grupo e o menu da conta, o atalho para o espaço.

Impacts:
contrato 12 (Decision log de 21/10) · convenção do `Empresa ▾` em `screen-contracts.md` ·
`supabase/migrations/20261021220000_renomear_espaco.sql` · `scripts/db-test/renomear_espaco.test.sql` ·
`server/rotas/equipe.ts` · `src/features/settings/nome-do-espaco.tsx` · `settings-screen.tsx` ·
`src/components/shell/company-menu.tsx` · `app-sidebar.tsx` · `scripts/e2e/conta.e2e.mjs`

---

## PD-208 — Perguntar à IA pelo botão flutuante

Status: Implementado em parte (22/10, F1): a bolinha, o painel flutuante, o cabeçalho sem o botão, o dashboard sem a
caixa do pé e o link público com a bolinha. A bandeja na edição vem com o editor (PD-210, F2); as barras trabalhando
na bolinha fechada, também.
Date: 2026-10-22
Revê a PD-012 (a ação no cabeçalho) e o contrato 05.

Decision:
```
entrada      sai o botão "Perguntar à IA" do cabeçalho; entra a bolinha de 56 px no canto inferior direito, com as
             barras da marca (trabalhando, elas se mexem · PD-163); o atalho `/` continua; no Início, onde a conversa
             já está na tela (PD-135), a bolinha some
painel       flutuante, ~400 × 640 px, por cima da tela e sem empurrar o conteúdo, com os chips de contexto da tela de
             trás; ⤢ expande para a conversa grande (o expandido de hoje); no celular, tela cheia
na edição    em dashboard e relatório em edição (PD-210 · PD-211), a mesma conversa encaixa à direita como bandeja
caixas soltas sai a caixa "Pergunte sobre este dashboard" do pé do dashboard: a bolinha abre com o dashboard como
             contexto; no link público, a mesma bolinha com a IA limitada ao dashboard (PD-146)
```

Why:
Decidida pelo Arthur em 22/10 (Q1 A do plano `docs/planos/2026-10-22-plano-da-rodada.md`), que já tinha pedido "uma bolinha que fica flutuando, no canto direito da tela, embaixo". O botão no cabeçalho competia com o sino e as caixas no pé de cada tela repetiam a mesma conversa com outro desenho.

Impacts:
PD-012 · PD-135 · PD-146 · contratos 05, 16.1 e 16.3 · `app-header.tsx` · `ask-context.tsx` · `ask-panel-empresa-real.tsx` · e2e

---

## PD-209 — Uma caixa de conversa, com anexo em toda conversa e arrastar para a janela

Status: Implementado (22/10, F1), menos o Contexto da empresa: a conversa do dossiê lê o site e não tem rota que leia
imagem; fica para quando o dossiê ganhar o print.
Date: 2026-10-22
Completa a PD-105 (a caixa única).

Decision:
```
anexo        imagem ligada em toda conversa com IA: Agentes (primeira tela), Dashboards (lista), Relatórios, Metas,
             Contexto da empresa e a bolinha (hoje só Início, conversa do agente, Criar dashboard e o painel)
arrastar     arrastar um arquivo para a janela mostra "Solte o arquivo para anexar na conversa" sobre a tela; com a
             bolinha aberta, o arquivo vai para ela
tipos        só imagem (PNG, JPG, WebP, GIF; até 4 de 15 MB · PD-089); outro tipo: "Por enquanto, só imagens".
             PDF e planilha ficam para quando o servidor ler esses arquivos
```

Why:
Pedido do Arthur em 22/10 ("na página inicial tem anexar, nos agentes não tem"). O tipo só imagem é decisão do Claude, revisada pelo Arthur no plano: o servidor só lê imagem hoje.

Impacts:
PD-089 · PD-105 · `components/conversa/caixa-de-conversa.tsx` · `ai-elements/prompt-input.tsx` · `/agentes/encaminhar` (repassar a imagem)

---

## PD-210 — Editar dashboard: a IA muda o conteúdo, a mão ajusta

Status: Implementado (22/10, F2). O número dentro da peça vale só nos números (os chips aparecem na peça
selecionada); a taxonomia segue na lista de Dashboards até a F3 (PD-212).
Date: 2026-10-22
Revê a PD-070 ("sem construtor livre; a mudança é pedida à IA") e a PD-091 (Pedir mudança).

Decision:
```
nome         "Pedir mudança" vira "Editar", na própria tela (16.1 e 16.2 viram o mesmo editor)
editor       o dashboard no meio e a conversa na bandeja à direita (PD-208); clicar numa peça, ou num número dentro
             dela, põe um chip de contexto na conversa (Shift soma); o pedido vale só para o que está no chip
à mão        subir e descer a peça, largura (⅓ · ½ · inteira), remover, renomear o título; arrastar e soltar livre segue fora
rascunho     nada grava até Salvar; Desfazer volta o último passo; Cancelar descarta
predefinido  Editar cria a cópia em Seus dashboards ("{nome} (cópia)") e edita a cópia; o pronto fica intacto
duplicar     ⋯ Duplicar em qualquer dashboard
versões      as 10 últimas guardadas, com Restaurar versão no ⋯ (hoje salvar sobrescreve)
servidor     a peça ganha id fixo (hoje é renumerada e não vai à IA); ferramenta `alterar_pecas` muda só as pedidas
taxonomia    o botão sai da lista de Dashboards e vai para Dados da empresa (PD-212); o filtro "Tipo de campanha"
             ganha "Ajustar a taxonomia"
```

Why:
Decidida pelo Arthur em 22/10 (Q2 A). Hoje a pessoa só pode pedir de novo e sai uma versão inteira nova; quem cuida de vários clientes quer pegar um pronto, duplicar e mexer só no que importa.

Impacts:
PD-070 · PD-091 · PD-145 · contratos 16, 16.1 e 16.2 · `server/ia/dashboards.ts` · `server/dashboards/pecas.ts` · `components/pecas.tsx` · migration de id fixo e versões

---

## PD-211 — Relatório é um documento de blocos, montado conversando e publicado

Status: Implementado (23/10, F4, quatro fatias; fica de fora acrescentar uma peça à mão no editor): o relatório tem blocos (`relatorio_blocos`, validados em
`server/relatorios/blocos.ts`): título, texto fixo, texto da IA (a instrução à vista; a IA escreve todos numa chamada a
cada envio, sobre o retrato montado), uma das seções de sempre e uma peça de dado dos dashboards (calculada pela mesma
conta, no período do retrato, também na agenda, em nome de quem criou · `ia_midia_do_dashboard_com_acoes`). O retrato e
o e-mail seguem a ordem dos blocos (no e-mail, a peça vai em linhas de texto). "Enviar como relatório" cria o relatório
com um texto da IA em destaque no topo e as peças do dashboard. Decidido por Claude: os blocos ficam numa tabela à parte
do relatório, para não mexer na agenda que roda (relatório sem blocos segue pelas seções, sem migrar nada), e a peça
do GA4, da loja ou do CRM fica de fora nesta fatia (o relatório lê só a Meta Ads); sem IA no envio, o bloco sai com o
aviso e o pedido. Segunda fatia (23/10): o **editor** (`/reports/:id/editar`, contrato 08.5): o documento no meio,
numa coluna de leitura, com a prévia do dado do período (`POST /relatorios/:id/previa`, sem gravar nem gastar IA), e a
conversa na bandeja (`POST /relatorios/:id/compor`, a IA devolve o documento inteiro com o id de cada bloco; com blocos
selecionados, só eles mudam, a mesma mescla do editor de dashboard); à mão, subir, descer, editar o texto, destacar,
remover e acrescentar título, texto, texto da IA e seção; Desfazer e Salvar. Decidido por Claude: o relatório sem
blocos abre no editor com as seções que já tinha (cada seção vira um bloco), e só ao salvar passa a ter documento, o que
resolve "os de hoje viram blocos" sem migrar nada; o editor abre pelo ⋯ do relatório ("Editar documento"), e criar
continua pelo diálogo ou pela conversa; a edição à mão não depende da IA. Terceira fatia (23/10): **publicar**. O link
público (`links_de_relatorio`, `/relatorio/:token`, contrato 08.6) e o PDF (`/reports/imprimir/:execucao`). Decidido por
Claude: o link mostra sempre a **última versão gerada** (o retrato mais recente, sem o envio de teste) e não
recalcula, para quem abre não rodar IA nem ler a Meta Ads e para o link seguir a agenda sozinho; quem é da empresa
compartilha (como o dashboard); o banco guarda só o hash, o endereço aparece uma vez e "Parar de compartilhar" desliga
todos na hora. O PDF é a impressão do navegador numa página limpa, que abre sozinha, sem gerar arquivo no servidor: o
PDF sai igual ao que a pessoa vê, com os gráficos. Quarta fatia (23/10): o **Resumo da IA vira um modelo de
relatório**: "Novo resumo da IA" cria um relatório em blocos com um texto da IA só (a instrução da pessoa, em destaque),
que fica na aba Resumos da IA e roda, se edita, se compartilha e vira PDF como os outros; os resumos que já existiam
viram relatórios desse modelo (`20261023030000_resumo_vira_relatorio.sql`: a mesma agenda, os mesmos e-mails; o
histórico fica). Decidido por Claude: para o texto não perder para o Copiloto de antes, o texto da IA de qualquer
documento passa a ler o dado do período (os totais contra o anterior, as campanhas e os achados abertos · `dadoParaIa`
no corpo, que a tela não mostra); a aba Resumos da IA fica, agora com os relatórios desse modelo (quem acrescenta
blocos no editor transforma o resumo num relatório comum); o resumo de antes que sobrar como `resumo_ia` segue
editando e rodando como era. Fica de fora: acrescentar uma peça à mão no editor.
Date: 2026-10-22
Revê a PD-092, a PD-147, a PD-148 e a PD-149.

Decision:
```
documento    blocos: título, texto, peças de dado da biblioteca de widgets (PD-104), destaque, recomendações
editor       o mesmo do dashboard (PD-210): o documento numa coluna de leitura e a conversa na bandeja; clicar no
             bloco põe o chip na conversa
texto        cada bloco de texto é fixo (o que a pessoa escreveu) ou escrito pela IA a cada envio, com a instrução à vista
publicar     agenda e e-mail (como hoje), link público vivo (como o do dashboard · PD-096) e PDF
dashboard    "Enviar como relatório" cria o relatório com as peças do dashboard e um bloco de leitura
resumo da IA deixa de ser outro tipo: vira o modelo de relatório com um bloco só de texto da IA
os de hoje   cada seção vira um bloco; a agenda continua rodando
```

Why:
Decidida pelo Arthur em 22/10 (Q3 A e Q4 A): "o ideal seria que eu conversasse com o chat, criasse uma espécie de artefato e conseguisse publicar ele". O formulário de 3 passos com 8 seções fixas é genérico e a IA só escreve a leitura do topo.

Impacts:
PD-092 · PD-147 · PD-148 · PD-149 · contrato 08 · `server/relatorios/corpo.ts` · migration do corpo com compatibilidade

---

## PD-212 — Dados da empresa: a camada de configuração e parâmetros

Status: Implementado (22/10, F3, oito fatias; o que segue de fora está na PD-213 e abaixo): a página com as quatro abas (Resultado e conversões, Métricas com Suas
métricas, Taxonomia das campanhas e Padrão de nomes) e os atalhos de Metas e de Dashboards. O **padrão de nomes**
(`padroes_de_nomes`, `interno.tipo_pelo_nome`): o separador, o pedaço do nome que tem o tipo e o tipo de cada termo
daquele pedaço, que a tela lista a partir das campanhas da conta; vale na leitura, então a campanha nova da
sincronização já entra classificada. Decidido por Claude: a ordem do tipo é a tag da Taxonomia, depois o nome, depois o
objetivo da Meta Ads; a campanha que não casa com o padrão fica com o tipo do objetivo (é o que a Meta diz, não um tipo
inventado) e só fica "Sem tipo" quando nem o objetivo diz, no lugar de "fica Sem tipo" do texto abaixo; só o
Administrador muda o padrão, como o resultado. Quinta fatia (22/10): "Copiar de outra empresa" (`padroes_do_espaco`:
os padrões das outras empresas do espaço que a pessoa vê, copiados para o rascunho) e o atalho do Início ("N campanhas
fora do padrão de nomes" com padrão, "N campanhas sem tipo" sem ele, só as ativas e sem tag, com Classificar).
Oitava fatia: o resultado por tipo de campanha (PD-213). Ficam de fora: o nome editável das métricas padrão e produto
e etapa na taxonomia.
Date: 2026-10-22
Muda o menu (PD-103): Administração ganha "Dados da empresa".

Decision:
```
onde         Administração › Dados da empresa, uma página com abas, por empresa; Administrador edita, Membro vê
abas         Resultado e conversões (o evento que conta como resultado, automático ou escolhido, e por tipo de
             campanha; o valor da compra) · Métricas (o catálogo da empresa: as padrão com nome editável e as
             personalizadas, com onde cada uma é usada) · Taxonomia das campanhas (a tabela inteira: nome normalizado,
             tipo, produto ou linha, etapa do funil, sugerir com a IA) · Padrão de nomes (o padrão da agência lê o nome
             e classifica a campanha nova; copiar de outra empresa do espaço)
vale em      Desempenho, Metas, Relatórios, Insights, Agentes e Dashboards (hoje a taxonomia só vale nos dashboards)
atalhos      Metas › Gerenciar métricas · Dashboards › Ajustar a taxonomia · Início › "N campanhas sem tipo. Classificar"
casos        trocar o evento de resultado muda o histórico (aviso antes e Insights refeitos, como na PD-097) · campanha
             que não casa com o padrão fica "Sem tipo" · métrica em uso não se exclui, arquiva · fórmula que divide por
             zero mostra "—" · métrica que depende de CRM aparece "Precisa do CRM" (PD-095)
```

Why:
Decidida pelo Arthur em 22/10 (Q5 A): "tinha que ser algo como uma camada de configuração e parametrização... acessível de outras páginas". O "Resultado da mídia" estava perdido em Contexto da empresa e a taxonomia num modal que só os dashboards leem.

Impacts:
PD-048 · PD-097 · PD-103 (menu) · PD-151 · contrato novo · `nav.ts` · `information-architecture.md` · migrations da taxonomia e do catálogo

---

## PD-213 — Métrica personalizada por fórmula, resultado por tipo de campanha e meta por recorte

Status: Implementado em parte (22/10, F3 segunda fatia): a métrica por fórmula (A, A ÷ B ou A − B sobre investimento,
resultado, impressões, cliques, cliques no link e receita, com o filtro por tipo e por nome), criada em Dados da empresa
pelo Administrador e arquivável; a meta por recorte (a métrica padrão num tipo de campanha, ou uma métrica sua), em
`public.metas_por_recorte`, com o valor calculado no servidor pelo cálculo dos dashboards. Decidido por Claude na
implementação: a meta por recorte fica fora de `interno.detectar` (não vira achado) para não mexer na detecção que já
funciona; ela aparece nos cartões de Metas com a régua e o ritmo. Terceira fatia (22/10): a meta **Principal**
(`metas.principal`, uma por empresa e mês, `marcar_meta_principal`), com a estrela no cartão e "Tornar principal" e
"Ver no Desempenho" no ⋯. Decidido por Claude: sem marca, vale a regra de antes (o resultado, depois o orçamento, depois
a primeira), para a tela não mudar para quem nunca escolheu; a cascata só aparece quando a Principal acumula no mês
(orçamento, resultado), porque numa taxa ou num custo médio a projeção não diz nada, e aí a Principal só abre os
gráficos; a meta por recorte não vira Principal (não tem a série por dia na tela); o relatório segue com a sua regra.
No Início (quinta fatia), a cascata segue a Principal marcada quando ela acumula no mês (o orçamento); sem marca, o
resultado, como sempre, e a frase do mês segue no resultado.
Sexta fatia (22/10): a meta por recorte vira achado pelas regras novas G4 (fora da meta) e G5 (atingida ou acima do
ritmo), em `interno.detectar_recortes`, com o mesmo cálculo da leitura dos dashboards; decidido por Claude: regras
próprias no lugar de reusar G1 a G3, para o achado dizer o nome da meta ("Orçamento · só vendas") e não somar com o da
conta toda, e o custo (o que é melhor menor e não soma) lido no mês até ontem, não nos 7 dias da G2, para bater com o
cartão. Sétima fatia (22/10): a métrica sua no Desempenho ("Suas métricas", o valor no período com a comparação, pela
`GET /metricas/valores`) e nos Dashboards (a peça com `formula`: a IA do editor recebe as métricas da empresa e põe uma
numa peça pelo id; a fórmula e o filtro dela vão copiados no spec). Decidido por Claude: copiar a fórmula no spec, no
lugar de guardar só o id, para o link público abrir sem ler a tabela das métricas (o anônimo não lê) e para o dashboard
salvo não mudar sozinho quando a métrica muda; a métrica sua no Desempenho não segue o filtro de status da tabela (é a
conta toda, com o filtro da própria métrica). Oitava fatia (22/10): o **resultado por tipo de campanha**
(`resultado_por_tipo`, em Dados da empresa › Resultado e conversões: o que cada tipo conta, compra, lead, conversa, o da
conta ou nenhum; padrão vendas compra, captação lead, mensagens conversa, tráfego, engajamento, reconhecimento e app
nenhum, outro o da conta). Decidido por Claude: o total da conta segue com o resultado da conta, porque somar compra
com lead não fecha e o Gerenciador de Anúncios também não soma tipos diferentes; o que muda é a linha da campanha no
Desempenho, que mostra "—" no resultado, no custo e na taxa e o resultado dela numa nota ("12 leads", "R$ 8,00 por
lead", "otimiza tráfego"), o que resolve a L-022; os conjuntos e anúncios abaixo, o detalhe da campanha, os dashboards
e as metas por recorte seguem com o resultado da conta nesta fatia.
Date: 2026-10-22
Revê a PD-054 (o indicador personalizado recusado volta, limitado) e as PD-205 e PD-206.

Decision:
```
métrica      fórmula simples (a ÷ b · a − b) sobre as métricas da Meta Ads, com filtro pela taxonomia
             ("Leads de implante" = leads das campanhas tipo Captação com "implante")
resultado    por tipo de campanha (vendas conta compra; captação conta lead), o que resolve a L-022
metas        Nova meta escolhe a métrica no catálogo (agrupado em Resultado, Custo e Mídia, com "Gerenciar
             métricas") e o recorte: a conta toda ou um tipo de campanha; uma meta é a Principal e só ela puxa a
             cascata; cada meta tem o cartão com o ritmo; sem meta, nenhum gráfico solto
banco        a tabela `metas` sai do CHECK das 6 métricas e ganha o recorte; `interno.detectar` lê o recorte
fora         métrica digitada à mão ou de planilha e meta por campanha individual
```

Why:
Decidida pelo Arthur em 22/10 (Q6 A): "eu sinto que eu não tenho controle daquela página... onde é que eu gerencio essas métricas". Hoje a lista é fixa no código e a cascata escolhe a métrica sozinha.

Impacts:
PD-054 · PD-205 · PD-206 · contrato 07 · `server/rotas/metas.ts` · `src/lib/conta/metricas.ts` · migration de metas e detecção

---

## PD-214 — Empresas em tabela, Sua conta em Configurações e o motivo das falhas da fonte

Status: Implementado
Date: 2026-10-22
Revê a PD-128 (as quatro abas de Configurações) e implementa a PD-099 e a PD-102.

Decision:
```
empresas     Configurações › Espaço de trabalho: um cartão "Empresas" com uma linha por empresa (nome cortado e
             inteiro na dica, resultado da mídia, perfil), "Abrir" de largura fixa no lugar de "Trocar para {nome}",
             ⋯ Arquivar empresa para quem gerencia e busca a partir de 6 empresas
sua conta    quinta aba: trocar a senha, trocar o e-mail, sair de todos os aparelhos e excluir a conta (PD-099)
empresa      arquivar e desarquivar (30 dias) para quem gerencia; sair da empresa em Usuários e perfis (PD-102)
link público a pergunta que a IA não respondeu volta ao saldo do link; teto de saída de 4.000 tokens
fonte        DataForSEO sem saldo, conta não verificada e acesso recusado viram códigos separados
             (`fornecedor_sem_saldo` · `fornecedor_nao_verificado` · `fornecedor_recusou`), cada um com o texto certo,
             e a coleta do Monitor de GEO que falha por isso diz o motivo
```

Why:
Pedidos do Arthur em 22/10: os botões "Trocar para {nome}" cresciam com o nome e, com 7 empresas, viravam uma fila de botões de tamanhos diferentes; o chat do link público dava erro (o modelo gastava os 1.200 tokens pensando e a resposta voltava vazia); o Monitor de GEO "não funcionava" sem dizer por quê (a DataForSEO recusa toda tarefa com o 40104, conta não verificada). Sua conta e arquivar vinham prontos do trabalho de 19/10, que ficou parado.

Impacts:
PD-099 · PD-102 · PD-128 · PD-146 · contratos 12, 16.3, 17G, 17M e 18 · `empresas-do-espaco.tsx` · `sua-conta.tsx` · `empresas-arquivadas.tsx` · migrations `20261022120000_link_devolve_pergunta`, `…121000_geo_motivo_da_falha`, `…122000_verificar_decisoes`, `…123000_conta_e_empresa`

---

## PD-220 — Monitor de GEO/AEO vira um ciclo: quatro abas, configuração em gaveta e linguagem de negócio

Status: Accepted (onda 1)
Date: 2026-10-22

Decision:
```
área         /geo com as abas Visão geral · Perguntas · Fontes · Ações, todas sobre a mesma coleta; a aba é rota
             (/geo · /geo/perguntas · /geo/fontes · /geo/acoes), então /geo/perguntas continua valendo
cabeçalho    h1 "Sua marca nas respostas das IAs"; "Monitor de GEO/AEO" fica só no menu, na paleta e na trilha;
             à direita o seletor "Coleta de {data} ▾" (as últimas 12, a comparação é sempre com a coleta anterior),
             Configurar e Rodar agora; o Período e a Comparação do cabeçalho global somem nesta área
Configurar   gaveta com Sua marca, Concorrentes, IAs e Agenda (o que hoje são os painéis de baixo de /geo/perguntas)
Visão geral  três números com o n (Presença, Participação com a posição entre as marcas, Seu site como fonte),
             "O que mudou desde {coleta anterior}" (entrou, saiu, concorrente entrou, fato errado), "Faça esta
             semana" (as 3 ações de maior oportunidade) e a presença por IA com a evolução e as ações feitas anotadas
Perguntas    resultado e gestão na mesma lista: interruptor, pergunta, intenção, uma célula por IA (✓ · − · sem IA),
             "No seu lugar"; filtros "Onde você não aparece" e "Concorrente aparece, você não"; ordem padrão pelo que
             dá para ganhar; seleção em lote (ligar, desligar, mover, excluir com Desfazer); a linha abre o detalhe
Detalhe      a pergunta com a resposta de cada IA lado a lado (marca destacada, recomendada, fontes), o histórico das
             últimas coletas e as ações que levam a aparecer onde falta
primeira vez sem pergunta, a área abre "Preparar a primeira coleta": Sua marca (do dossiê), Concorrentes (do
             Mercado), Perguntas (sugeridas por intenção, 10 marcadas, compra primeiro) e "Começar a primeira coleta",
             que pede a rodada na hora; as respostas aparecem conforme chegam
```

Why:
Decidida por Claude a partir do critique de 22/10 (18/40: GEO é ilha, cadastro em três painéis iguais, o "o que fazer" no
fim) e da pesquisa `docs/qualidade/referencias/geo-aeo.md` (Peec e Profound: o valor está em sair do monitor para a
ação). Linguagem: decisão do Arthur em 22/10 ("GEO/AEO só no menu"). Supera a PD-117 no desenho das duas telas; o
dado, a coleta e as métricas da PD-117 a PD-121 seguem.

Impacts:
contratos 17G a 17G.5 · information-architecture.md · `features/geo/*` · `components/shell/app-header.tsx` ·
`server/rotas/geo.ts` · `server/geo/metricas.ts`

---

## PD-221 — Coleta do GEO com dono: a falha da plataforma é "parada do nosso lado"

Status: Accepted (onda 0)
Date: 2026-10-22

Decision:
```
quando       a DataForSEO recusa a conta, o login ou o saldo (códigos 401xx e 402xx): é falha da plataforma, não da
             empresa
banco        `interno.fontes_da_plataforma` (fonte, parada_desde, motivo, avisada_em, voltou_em); a migration já
             marca a DataForSEO parada se a última tentativa falhou assim (a coleta de 21/10, erro 40104)
coleta       com a fonte parada, as respostas ficam na fila (não viram erro) e o job tenta uma só por hora; a
             primeira que passa tira a parada e a fila anda sozinha; o time recebe um e-mail quando a fonte para,
             com o comando que libera depois de resolver (`select public.geo_fonte_voltou('dataforseo')`): sem coleta
             aberta não há o que sondar, e o Rodar agora bloqueado não abriria uma
tela         a faixa (PD-203) "A coleta está parada do nosso lado desde {data}. As {N} perguntas entram assim que
             ela voltar." no lugar do aviso âmbar; Rodar agora desabilitado com esse motivo (e `coleta_parada` no
             banco); nunca "Nenhuma coleta ainda" quando já houve coleta: a lista "Perguntas da próxima coleta" fica
             no lugar; coleta pronta com respostas que falharam diz "{N} de {M} respostas falharam"
falha nossa  sem retorno da fila ou tarefa recusada seguem como hoje: "A coleta de {data} não trouxe respostas. A
             próxima sai {dia}."
```

Why:
Decidida por Claude. A única coleta da produção (21/10) falhou nas 40 respostas com o erro 40104 (conta da DataForSEO
não verificada) e a tela culpava ninguém, se contradizia ("não trouxe respostas" e "Nenhuma coleta ainda") e oferecia
um Rodar agora que falharia de novo (critique de 22/10, P0). A pessoa não pode resolver; o time pode.

Impacts:
contrato 17G · `server/geo/coleta.ts` · `server/dataforseo/cliente.ts` · `server/rotas/geo.ts` · `server/email.ts` ·
`supabase/migrations/20261022210000_geo_onda_0.sql` · `scripts/db-test/geo_onda_0.test.sql` ·
`features/geo/geo-screen.tsx`

---

## PD-222 — Marcas do GEO a partir do dossiê e do Mercado

Status: Accepted (onda 0)
Date: 2026-10-22

Decision:
```
sua marca    renomear a empresa renomeia a marca do monitor quando ela tinha o nome antigo; sem domínio, ganha o do
             site da empresa ou o do projeto do Mercado; com o nome diferente do da empresa, a tela oferece "Usar
             {nome da empresa}"
concorrentes os do Mercado entram no monitor sozinhos, até o limite de 10, com "do Mercado" na linha
             (`geo_marcas.concorrente_id`); excluir no Mercado tira do monitor; "Tirar" no monitor não tira do Mercado
             e não volta a entrar (`geo_marcas_dispensadas`)
prontidão    acima das marcas, um aviso por falta: sem domínio ("Sem o domínio, o monitor não sabe quando o seu site é
             a fonte.") e sem concorrente ("Sem concorrente, não há participação nem quem aparece no seu lugar.")
```

Why:
Decidida por Claude. Na produção, a Grand Design tinha 2 concorrentes no Mercado e "0 de 10" no GEO, e a marca do monitor
era "Fronte, sem domínio" (o nome antigo): participação e "seu site como fonte" ficavam vazios por padrão (critique de
22/10, P1). Uma lista só de concorrentes é a direção (PD-220); a sincronização é o passo que não muda as telas do Mercado.

Impacts:
contrato 17G.1 · `supabase/migrations/20261022210000_geo_onda_0.sql` · `scripts/db-test/geo_onda_0.test.sql` ·
`server/rotas/geo.ts` · `features/geo/perguntas-screen.tsx` · `lib/conta/geo.ts`

---

## PD-223 — GEO no sino e no Início

Status: Accepted (sino na onda 0; Início na onda 1)
Date: 2026-10-22

Decision:
```
sino         tipo novo "geo" (Configurações › Notificações: "Monitor de GEO/AEO", "Quando uma coleta termina."):
             "Coleta do Monitor de GEO/AEO pronta", "{N} respostas de {M} IAs.", leva a /geo; uma vez por coleta
Início       achados do GEO em Precisa de ação, pela regra, depois de cada coleta pronta: concorrente acompanhado que
             passou a aparecer em 2 perguntas ou mais onde a marca não aparece; presença que caiu 10 p.p. ou mais com
             20 respostas ou mais; fato errado (onda 2). O achado leva à pergunta ou à ação
```

Why:
Decidida por Claude. O gestor da PME vive no Início (PRODUCT.md); uma coleta semanal que muda a presença não aparecia em
lugar nenhum (critique de 22/10, P1).

Impacts:
contrato 17G · contrato 01 (Precisa de ação, onda 1) · Configurações › Notificações · `lib/conta/notificacoes.ts` ·
`supabase/migrations/20261022210000_geo_onda_0.sql`

---

## PD-224 — Ações do GEO com estado, no lugar das Recomendações

Status: Accepted (onda 1)
Date: 2026-10-22

Decision:
```
grupos       Conteúdo do site · Fontes de terceiros · Fato errado (onda 2) · Técnico
cada ação    título, o porquê com o dado (pergunta, IA, concorrente, fonte), oportunidade alta · média · baixa
             (intenção da pergunta × quantas perguntas × distância para o concorrente) e estado: A fazer · Em
             andamento · Feita · Descartada (`geo_acoes`, por empresa, com quem mudou e quando)
de onde vem  a IA escreve as ações da coleta (como as recomendações de hoje), sem repetir uma ação aberta ou feita;
             sem IA, pela regra
agir         "Fazer com agente" abre o agente certo com a pergunta, as respostas, as páginas citadas e o dossiê no
             contexto (encaminhar da PD-141); a ação passa a Em andamento
medir        ação feita vira marca na evolução da presença
fora         "Pedir à The Growth" ainda não (decisão do Arthur, 22/10): volta quando Serviços voltar ao menu
```

Why:
Decidida por Claude, com a pesquisa de 22/10 (Ações do Peec com nota de oportunidade e estado; Action Center do
AthenaHQ, que mede de novo depois). As recomendações de hoje terminam num link genérico para um agente sem contexto.
Supera a parte de recomendações da PD-121.

Impacts:
contratos 17G e 17G.4 · `server/geo/coleta.ts` · `server/rotas/geo.ts` · `server/rotas/agentes*` · migration da onda 1

---

## PD-225 — GEO em Relatórios, Dashboards, Metas e Perguntar à IA

Status: Accepted (onda 1b): espera a F3 (Metas por catálogo de métricas) e a F4 (relatório em blocos) do plano de 22/10
(`docs/planos/2026-10-22-plano-da-rodada.md`) chegarem à produção; a GEO entra no catálogo e como bloco de widget
Date: 2026-10-22

Decision:
```
peças        Presença da marca, Presença por IA, Fontes citadas e O que mudou entram na biblioteca de widgets
             (PD-104) e ficam disponíveis em Relatórios e Dashboards (`features/geo/widgets.ts` já monta as três)
Metas        metas de presença (geral ou por IA) e de participação contra um concorrente, medidas a cada coleta
IA           Perguntar à IA e o conector MCP leem o painel da última coleta e as ações abertas
```

Why:
Decidida por Claude. O módulo vale sozinho, mas a PME decide no Início e reporta ao dono pelo relatório (critique de
22/10, P1).

Impacts:
contratos 07 (Relatórios), 03 (Dashboards), Metas · `shared/widgets` · `server/ia/*` · `/api/mcp`

---

## PD-226 — Fontes por tipo e percepção da marca

Status: Accepted (onda 2)
Date: 2026-10-22

Decision:
```
Fontes       aba com os sites citados por tipo (Seu site · Concorrente · Imprensa · Avaliações · Marketplace ·
             Fórum e comunidade · Vídeo · Referência · Outro), pela lista de domínios conhecidos e, no resto, pela IA
             da extração; filtro "Citam concorrentes e não você"; a página citada mostra as perguntas que a usam
percepção    a extração passa a ler o que a resposta afirma sobre a marca (preço, plano, produto, cidade, fundação) e
             compara com o dossiê: o que diverge vira "fato errado" (ação e achado), com a fonte provável; objeções
             recorrentes (o que a IA diz contra a marca) na Visão geral
```

Why:
Decidida por Claude, com a pesquisa de 22/10 (Peec Fontes, Objeções e Checagem de fatos; Profound Oportunidades de
citação). O dossiê da The Growth já é a verdade da empresa: a checagem sai barata. Hipótese a confirmar no dado: no
Brasil pesam Reclame Aqui, Mercado Livre, YouTube e imprensa.

Impacts:
contratos 17G.3 e 17G · `server/geo/extrator.ts` (nova versão do extrator) · migration da onda 2

---

## PD-227 — Intenção, demanda e amostras nas perguntas

Status: Accepted, exceto a segunda amostra (Proposed, aguarda o Arthur por custo)
Date: 2026-10-22

Decision:
```
intenção     toda pergunta tem intenção: pesquisa · comparação · compra (a IA sugere, a pessoa muda); filtro e ordem
             usam a intenção
demanda      demanda estimada da pergunta pela DataForSEO (AI Keyword Data) quando cobrir o Brasil em português;
             senão "sem estimativa", nunca número inventado
amostras     (proposta) perguntas de compra rodam duas vezes por coleta e ganham "estável" ou "oscila"; ≈ US$ 1 a
             mais por espaço por mês
```

Why:
Decidida por Claude, com a pesquisa de 22/10: listas de IA quase nunca se repetem (SparkToro); o mercado pesa a pergunta
pela demanda e repete as importantes. A amostra a mais tem custo e fica com o Arthur.

Impacts:
contrato 17G.1 · `server/geo/sugestoes.ts` · `server/geo/coleta.ts` · migration da onda 2

---

## PD-228 — Canais separados das marcas no GEO

Status: Accepted
Date: 2026-10-23

Decision:
```
marca        quem disputa o cliente com a empresa (o mesmo tipo de oferta); entra em "As IAs também citam",
             em "No seu lugar", na participação e nas ações
canal        o meio que a resposta cita: rede social, app de mensagem, buscador, assistente de IA de uso geral,
             suíte de escritório, veículo de imprensa, o sistema em que a solução se conecta (WhatsApp, Instagram,
             YouTube, Google, ChatGPT, Excel); fica guardado e aparece só na resposta aberta, numa linha "Também
             citados, sem concorrer"
quem decide  1. marca acompanhada nunca é canal · 2. a lista de canais conhecidos no código vale mais que a IA e
             também filtra a extração antiga · 3. o que a resposta recomenda como opção é concorrente · 4. o resto,
             a IA da extração, com o nome, o segmento e a descrição da empresa; na dúvida, concorrente
reprocessar  extrator "geo-2026-10-23b": as coletas antigas são lidas de novo do texto guardado, sem pagar a DataForSEO
```

Why:
Decidida por Claude, com o pedido do Arthur de 23/10. Na Escale Biz (CRM e agentes de IA para vendas) as IAs citam
WhatsApp, Instagram, YouTube e ChatGPT como meio, e eles tomavam o lugar dos concorrentes de verdade (HubSpot,
Salesforce) na Visão geral e nas perguntas. A primeira versão ("geo-2026-10-23") deixou a IA decidir sozinha e ela
chamou de canal todo software citado, até os que a própria resposta recomendava (HubSpot, Zapier, Copilot Studio):
esconder concorrente é pior que mostrar um canal, daí a regra 3 e o "na dúvida, concorrente".

Impacts:
`server/geo/extrator.ts` · `server/geo/metricas.ts` · `server/geo/coleta.ts` · `src/features/geo/resposta.tsx` ·
migration `20261023100000_geo_canais.sql` · contrato 17G.2

---

## PD-229 — Receita que a conta não mede e o perfil que muda valem na hora

Status: Accepted
Date: 2026-10-24

Decision:
```
receita      venda no período sem valor de compra (o pixel não manda o valor) deixa ROAS e receita atribuída em "—",
             não em 0: na tela, nos dashboards e nos relatórios (os três `valorDe`). Sem venda, 0,0x segue: é verdade.
perfil       a empresa aberta é lida da conta guardada no navegador; quando a /api/eu da carga traz outro perfil, nome
             ou vocabulário para ela (alguém promoveu ou rebaixou a pessoa, a conta mudou o resultado), a página
             recarrega uma vez com a conta nova, e o acesso vale na hora
```

Why:
Decidida por Claude na rodada de lacunas de 24/10. O ROAS 0,0x lia como resultado ruim numa conta que só não manda o
valor da compra (L-003). E o e2e novo de gestão de acesso mostrou que a pessoa promovida só via o perfil novo na segunda
carga, e a rebaixada seguia com os botões de Administrador uma carga a mais (L-020); a API já recusava, a tela não.

Impacts:
`src/lib/conta/metricas.ts` · `server/dashboards/pecas.ts` · `server/relatorios/formato.ts` · `src/app/conta.tsx` ·
`scripts/e2e/conta.e2e.mjs` (5b) · L-003 · L-020

---

## PD-230 — Marca nova: Reven (nome e logotipo)

Status: Accepted
Date: 2026-10-28

Decision:
```
logotipo     "Reven" + três barras que sobem, copiados dos arquivos entregues (logo-reven-black.svg e -white.svg)
             sobre papel   letras #000000 · barras #717171 (--brand-bar)
             sobre escuro  letras brancas · barras #D3D3D3 (--brand-bar-negative)
símbolo      as mesmas barras, centradas num quadrado preto de cantos suaves, barras brancas (favicon, ícone);
             no rail da sidebar o quadrado é branco a 10%
navy         #023759 sai do app (--brand-navy removido)
nome         Reven, no feminino ("a Reven", "na Reven"; "The Growth OS" vira "Reven"): telas, título da aba,
             e-mails, assuntos do Supabase Auth, instruções da IA, conector MCP (nome "reven") e o rótulo no OpenRouter
fica         "The Growth" só para o grupo que vende os Serviços (agência e consultoria) e o time que opera; o domínio
             os documentos de Conhecimento já gerados e as migrations antigas não mudam
e-mails      cabeçalho em preto, botão no azul primário #2563EB (o navy saiu)
```

Why:
Pedido do Arthur em 28/10 ("O produto mudou de logo"), com os dois SVGs, e "Sim, trocar o nome" em seguida. O símbolo não veio no pacote: Claude o
derivou das barras do logotipo novo, no formato do símbolo anterior, e trocou o navy pelo preto do logotipo, já
que o navy não está mais na marca. Decidida por Claude a parte do símbolo; o resto é o arquivo entregue.

Impacts:
`src/components/shell/brand-paths.ts` · `brand-mark.tsx` · `public/favicon.svg` · `globals.css` ·
`src/features/conta/grafico-da-marca.tsx` · os textos em `src/*`, `server/*` (e-mails, IA, MCP), `supabase/config.toml`,
`supabase/templates/*`, `index.html` e `scripts/e2e/*` · glossário da PD-023 · brand.md · DESIGN.md · PRODUCT.md · CLAUDE.md ·
screen-contracts.md (no change: os contratos citam o nome só como histórico) · information-architecture.md (no change)

---

## PD-231 — Conta de demonstração

Status: Accepted
Date: 2026-11-05

Decision:
```
quem vê     só quem entra com o login da demonstração (DEMO_EMAIL): uma empresa de e-commerce inventada, a Brisa Home,
            no banco de produção, com empresas.demonstracao = true; nenhum cliente vê nada dela
exceção     à PD-087: dado inventado só nessa empresa, nunca em conta real; a marca nunca aparece na tela
o dado      scripts/demo/semente.sql: 13 meses até hoje de Meta Ads, Google Ads, GA4, Shopify, Search Console e HubSpot;
            achados da detecção de verdade sobre esse dado, com a leitura escrita; metas, insights, conversas, dashboards,
            relatórios, avisos, Mercado e GEO. Rodar de novo (npm run demo:atualizar) desloca tudo para o novo hoje
os jobs     a sincronização, a agenda dos relatórios e a coleta do GEO ignoram a demonstração; "Tentar agora" não faz nada
as fontes   google_ads e shopify entram no CHECK das conexões e no catálogo, sem conector: "Em breve" para todos, menos
            quem tem a conexão no banco. Google Ads ganha a família de métricas anuncios_google (dashboards, cartão de
            Integrações e o predefinido Meta Ads vs Google Ads); a Shopify entra na família loja
Integrações na demonstração, os cartões sem conexão nem conector ("Em breve") somem
Mercado     concorrentes inventados, com anúncios, blogs, auditoria e acompanhamentos na semente; tráfego, palavras,
            backlinks e Google Trends saem de server/mercado/demonstracao.ts no lugar da DataForSEO, só para esta empresa
            (Arthur, 05/11: "tudo do sistema que eu for acessar é pra estar bem preenchido")
```

Why:
Pedido do Arthur em 05/11 ("mockar dados e não ter nada como beta... vou gravar um vídeo pra investidores"), com
"A" em tudo: conta separada no app publicado, e-commerce, e Google Ads, GA4 e Shopify conectados com número ("pode
mockar"). Decidida por Claude a forma: a marca na empresa em vez de um modo no navegador, porque assim a IA responde de
verdade sobre o dado e as telas não mudam; os achados vêm da detecção de verdade para não sumirem quando alguém edita
uma meta na gravação.

Impacts:
`supabase/migrations/20261105120000_conta_demo.sql` · `scripts/db-test/sincronizacao_conta_demo.test.sql` ·
`scripts/demo/*` · `package.json` (demo:criar · demo:atualizar · demo:apagar) · `src/features/integrations/fontes.ts` ·
`integracoes-empresa-real.tsx` · `conectar-fonte-dialog.tsx` · `src/lib/conta/tipos.ts` · `src/lib/conta/dashboards.ts` ·
`server/dashboards/fontes.ts` · `predefinidos.ts` · `server/fontes/catalogo.ts` · `conector.ts` · `server/rotas/fontes-novas.ts` ·
`server/rotas/dashboards.ts` · `server/ia/ferramentas.ts` · screen-contracts.md (14 e 16) · ADR-002 › Notas · CLAUDE.md ·
information-architecture.md (no change: menu e telas iguais)

---

## Conflitos PRD × decisões

Registro obrigatório. Em conflito, seguir a coluna "Seguir".

| # | PRD diz | Decisão atual | Seguir |
|---|---|---|---|
| C1 | Dashboards pré-configurados; builder só na V2 | PD-003 Explorer guiado | PD-003 |
| C2 | Copilotos como experiências conversacionais próprias | PD-002 + PD-012: Ask contextual, ação global, sem item de nav | PD-012 |
| C3 | Insights / oportunidades proativas = V2 | PD-004 + PD-008: regras detectam, IA interpreta e recomenda | PD-008 · resolvido |
| C4 | V1 com 22 módulos e 9–11 releases | IN só o decidido; resto UNCERTAIN | `v1-scope.md` |
| C5 | Dois ICPs (Growth vs Indústria) como um produto | PD-006: Growth + Commerce; Indústria = vertical futura | PD-006 · resolvido |
| C6 | "Copiloto de E-commerce" como experiência própria | Commerce = domínio de dados; Ask contextual (PD-002) + visão Commerce (Q6) | PD-006 |

PRD v2 (`docs/source/PRD-growth-v2.md`, 2026-09-22). Q18–Q23 respondidas em 2026-09-22 → PD-026..029.

| # | PRD v2 diz | Decisão atual | Seguir |
|---|---|---|---|
| C7 | Marca "The Growth — Demand Intelligence" (The Growth Group) | PD-022 Growth Co. (brand guidelines v1.0) | ~~PD-022 · confirmado 2026-09-22 (Q18 A)~~ → **PD-045** (2026-09-23): a marca real é The Growth, símbolo e logotipo entregues pelo usuário |
| C8 | "Inteligência" = grupo Dashboards · Relatórios · Metas · Rotinas; achados só como "alertas e oportunidades" no Início | PD-004 · PD-008 · PD-011: Inteligência = Feed → Achado → Ação, módulo próprio | ~~PD-026 (Q19 C)~~ → **PD-044** (2026-09-23): menu do PRD; Achados fica como o "ver todos" do Início, fora do menu |
| C9 | Dashboards predefinidos + personalizados + "Dashboard com IA" (builder por comando); sem módulo Desempenho | PD-003 · PD-013 · PD-017: Explorer guiado em Desempenho e E-commerce; builder OUT | **PD-044**: Dashboards = central de predefinidos que abrem os exploradores (Desempenho sai do menu); personalizados e builder em breve (PD-003 segue) |
| C10 | Rotinas (prompts agendados) como sub-área da Inteligência | não existe; Relatórios recorrentes (PD-007) cobrem parte | PD-027 (Q20 B) |
| C11 | Marketing OS = catálogo de agentes com categorias e créditos, item primário de nav | PD-005 (~5 capacidades) · PD-018 (invocação contextual é o acesso principal; Hub secundário) | PD-018 · confirmado 2026-09-22 (Q21 A) · catálogo, categorias e créditos seguem o PRD desde **PD-058** |
| C12 | Formações + Processos (Ferramentas · Playbooks) na nav; Biblioteca não aparece | PD-007 · PD-010: Aprender = Cursos · Biblioteca; Tools secundário | ~~PD-028 (Q22 C)~~ → **PD-044**: Formações item próprio · Processos › Ferramentas (em breve) · Playbooks |
| C13 | Serviços · Integrações · CRM como itens primários de nav | PD-007 (Services secundário) · Conexões dentro de Configurações · CRM = V2 (LATER) | ~~PD-028 (Q22 C)~~ → **PD-044**: CRM e Serviços no menu como áreas em breve; Integrações e Configurações em Administração |
| C14 | Início com visões predefinidas (Marketing · Vendas · Demanda · E-commerce) e personalização de blocos | PD-001 · PD-014: Command Center + Precisa de ação; sem personalização | PD-029 (Q23 B) |
| C15 | Planos (Estruturação · Crescimento · Performance), créditos de IA, "Em breve", análise preditiva por plano | Billing foundation IN sem regras; créditos e planos não modelados no mockup | **PD-053** (2026-09-23): plano Performance com os limites de hipótese do PRD, perfis e convites · **PD-057** (2026-09-23): créditos com saldo da conta, custo por execução (confirmado pelo usuário), consumo, histórico, compra e avisos · **PD-059** (2026-09-23): R$ 0,50 o crédito no pacote de 100; 300 por R$ 135 e 500 por R$ 200 |
| C16 | Copiloto de Growth como botão lateral em todas as páginas | PD-002 · PD-012 Perguntar à IA global e contextual | compatível · resolvido |
| C17 | Roadmap V1 inclui blog, agência/consultoria, add-ons, painel admin | fora do mockup navegável | `v1-scope.md` OUT do protótipo |
| C18 | § 9 Workspaces: cada empresa, marca ou cliente é um workspace; o plano limita workspaces (1 · 1 · 3) | IA: o Espaço de trabalho reúne empresas; a troca é de empresa, com resumo no seletor, e o limite do plano conta empresas | PD-041 · a palavra do PRD vira "empresa" na interface (PD-023) |

PRD Demand Intelligence (`docs/source/PRD-demand-intelligence.pdf` · texto extraído em `.txt`, entregue em 2026-09-23) — **vigente**. Resumo executivo + versão detalhada (as mesmas 40 seções do v2) + menu consolidado. O que muda para o produto em relação ao v2 é o menu — Programação no lugar de Rotinas; Integrações e Configurações dentro de Administração —, agora seguido como no print (PD-044).

| # | PRD Demand Intelligence diz | Decisão anterior | Seguir |
|---|---|---|---|
| C19 | Menu consolidado: Início · Inteligência (Dashboards · Relatórios · Programação · Metas) · E-commerce · CRM · Marketing OS · Formações · Processos (Ferramentas · Playbooks) · Serviços · Administração (Integrações · Configurações) | PD-026 · PD-028: Achados e Desempenho no menu, Aprender com abas, CRM e Serviços fora | **PD-044** (decisão do usuário: "menu e submenu como no print") |
| C20 | "Programação" no menu; o capítulo 2.4 chama a área de "Rotinas" | PD-027 Rotinas | PD-044: a área se chama Programação; cada item segue "rotina" |
| C21 | "Recursos ainda não lançados deverão ser identificados como 'Em breve'" | áreas sem tela ficavam fora da nav (PD-028) | PD-044: CRM · Ferramentas · Serviços · dashboards personalizados marcados "em breve"; as abas "Campanhas" (Desempenho) e "Produtos" (E-commerce) passam a mostrar "em breve" à vista (2026-09-23). Q45 A: Dashboard com IA (Dashboards) e apresentações, imagens e design (Marketing OS) · resolvido |

Cruzamento de 2026-09-23 (PRD vigente × plataforma inteira): o que o PRD pede e uma decisão anterior não cobre. As lacunas sem decisão nenhuma viraram Q36–Q45.

| # | PRD Demand Intelligence diz | Decisão atual | Seguir |
|---|---|---|---|
| C22 | Integrações com e-commerce "previstas" (planos Crescimento e Performance, fora do Estruturação), depois das de marketing | PD-006: Growth + Commerce na V1; Shopify e Nuvemshop no protótipo | PD-006: o E-commerce segue no protótipo; o plano que o libera espera planos modelados (C15) |
| C23 | Playbook = processo: objetivo e contexto, etapas, checklist, materiais · ferramentas · capacitações · agentes relacionados, marcação de progresso (§14) | PD-028 / PD-044: Playbooks = a antiga Biblioteca, modelos para baixar com formação relacionada e "Aplicar com agente" | **PD-050** (Q37 A): playbook é processo; os modelos viram material das etapas · resolvido |
| C24 | Análise preditiva (§11 · §23) nos planos Crescimento e Performance: projeção por meta, intervalo, realizado × projetado × meta, acesso pelos dashboards e pelo Copiloto | sem superfície própria; só o gasto projetado do B1 e o efeito estimado da prévia (PD-034). `detection-rules.md` atribuía "previsão" ao "PRD V2 / PD-008" | **PD-054** (Q42 B): projeção do mês nas metas cumulativas, com faixa e método; intervalo de confiança, horizonte e acesso pelos dashboards ficam fora (atribuição corrigida em `detection-rules.md`) |
| C25 | Cadastro e autenticação (§8) na V1: cadastro, login, senha, logout, termos | PD-021 e CLAUDE.md: auth fora do protótipo; `v1-scope.md` marcava IN sem essa ressalva | IN no produto, fora do protótipo (`v1-scope.md` anotado) |

Respostas de 2026-09-23 ("pode decidir o melhor", Q34–Q45 → PD-047..056): o que o PRD pede e a decisão deixou fora de propósito.

| # | PRD Demand Intelligence diz | Decisão atual | Seguir |
|---|---|---|---|
| C26 | Início com funil, últimas ferramentas, últimas conversas com agentes, relatórios recentes, rotinas recentes e próximas execuções, e personalização dos blocos | PD-029 (Q23 B) · PD-051 (Q38 B): centro de comando sem blocos recentes nem personalização | PD-051: recentes nos módulos, funil da loja no E-commerce |
| C27 | Meta com nome, período livre, fonte escolhida, indicador personalizado, histórico e evolução (§ 17) | PD-054 (Q41 B): meta do mês corrente, tipos = métricas do Início | PD-054 |
| C28 | Relatório personalizado com comentários, reordenar blocos, adicionar ao Início e aviso de falha de envio (§ 18 · 2.2) | PD-052 (Q39 A): sem agenda, modelos e um gráfico; o resto fora | PD-052 |
| C29 | Copiloto gera pauta de reunião; Marketing OS com busca, favoritos, duplicação e avaliação (§ 20 · § 21) | PD-056 (Q44 A): avaliação e "Para aprofundar"; busca, favoritos, duplicar e pauta fora | PD-056 · **PD-058** (2026-09-23): busca, favoritos e duplicar entram com o catálogo do PRD; a pauta de reunião segue fora |

Marketing OS em conversa (2026-09-23, PD-058 · ADR-001).

| # | PRD Demand Intelligence diz | Decisão atual | Seguir |
|---|---|---|---|
| C30 | Cada agente tem "formulário orientado" antes da execução (§ 21) | PD-058: chat puro, o agente pergunta na conversa o que falta | **PD-058** (decisão do usuário, 2026-09-23); as entradas do agente aparecem no Hub (Entrada → Processo → Saída) e viram perguntas na conversa |

Revisão do protótipo de 24/09 (Q50–Q66, respondidas em 2026-09-26 → PD-065..074).

| # | PRD Demand Intelligence diz | Decisão atual | Seguir |
|---|---|---|---|
| C31 | Menu consolidado com E-commerce, CRM, Programação e Processos › Ferramentas · Playbooks | PD-065: E-commerce e CRM viram conector e dashboard; Programação vai para Relatórios; Processos é galeria; Análise competitiva e Monitor de GEO em breve | PD-065 (decisão do usuário) |
| C32 | CRM na V2 (§ 6 · § 15) | PD-069: CRM de exemplo na Clínica Aurora e visão Vendas; o CRM real entra depois de Meta Ads, Google Ads e GA4 | PD-069 no protótipo; PD-060 no produto |
| C33 | Dashboard com IA e dashboards personalizados como recursos futuros (§ 19) | PD-070: criar por prompt, com peças prontas, e compartilhar por link | PD-070 |
| C34 | Planos Estruturação · Crescimento · Performance, com limites por plano (§ 13 · § 29) | PD-074: cobrança por conector (E-commerce e CRM adicionais); aba Plano segue Performance até haver preço | PD-074 |
| C35 | Playbook = processo com etapas, checklist e progresso (§ 14) | PD-072: galeria de documentos para baixar | PD-072 (C23 reaberto e resolvido assim) |

Saída dos dados de exemplo (2026-10-16, PD-087 a PD-096, decididas por Claude com a autorização do usuário). O WhatsApp em Relatórios não entra aqui: vem da call de 24/09 (PD-066), não do PRD, e a mudança está na nota da PD-066.

| # | PRD Demand Intelligence diz | Decisão atual | Seguir |
|---|---|---|---|
| C36 | Integrações de marketing da V1: Google Ads, Meta Ads e Google Analytics (§ 6 · § 15) | PD-095: só a Meta Ads conecta; Google Ads e GA4 aparecem "Em breve" em Integrações e nas telas que dependem deles | PD-095, na ordem da PD-060 |
| C37 | Notificações com canais iniciais Plataforma e E-mail; eventos integração concluída, falha de integração, relatório disponível e relatório enviado (§ 31) | PD-093: só o sino entrega; o e-mail das notificações fica "Em breve", com a preferência guardada; o relatório tem e-mail próprio (PD-092); integração concluída não avisa (Integrações mostra o estado) | PD-093 |
| C38 | Perfis iniciais Administrador e Membro (§ 10) | PD-096: sem perfil de leitura; quem só olha usa o link do dashboard ou o relatório por e-mail | compatível · resolvido |
| C39 | Compartilhar ou validar o certificado na V2 (navegação › Formações › Certificados) | PD-094: validação pública por código em `/certificados/:codigo`, já na V1, sem dado pessoal além do nome | PD-094 |

Frente IA, Configurações e MCP (2026-10-20, PD-128 a PD-132).

| # | PRD Demand Intelligence diz | Decisão atual | Seguir |
|---|---|---|---|
| C40 | Créditos de IA por plano e créditos adicionais (§ 13) | PD-131: créditos saem; a IA roda pela chave da pessoa, com a reserva da plataforma limitada | PD-131 (decisão do usuário, 2026-10-20) |
