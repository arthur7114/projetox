# Decisões de produto

Decisão explícita > PRD. Uma entrada por decisão, `PD-NNN` sequencial.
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

---

## PD-002 — Ask Your Data contextual, não só página isolada

Status: Accepted
Date: 2026-09-18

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

Status: Accepted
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

## Conflitos PRD × decisões

Registro obrigatório. Em conflito, seguir a coluna "Seguir".

| # | PRD diz | Decisão atual | Seguir |
|---|---|---|---|
| C1 | Dashboards pré-configurados; builder só na V2 | PD-003 Explorer guiado | PD-003 |
| C2 | Copilotos como experiências conversacionais próprias | PD-002 Ask contextual | PD-002 |
| C3 | Insights / oportunidades proativas = V2 | PD-004 + PD-008: regras detectam, IA interpreta e recomenda | PD-008 · resolvido |
| C4 | V1 com 22 módulos e 9–11 releases | IN só o decidido; resto UNCERTAIN | `v1-scope.md` |
| C5 | Dois ICPs (Growth vs Indústria) como um produto | PD-006: Growth + Commerce; Indústria = vertical futura | PD-006 · resolvido |
| C6 | "Copiloto de E-commerce" como experiência própria | Commerce = domínio de dados; Ask contextual (PD-002) + visão Commerce (Q6) | PD-006 |
