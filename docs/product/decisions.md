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

## Conflitos PRD × decisões

Registro obrigatório. Em conflito, seguir a coluna "Seguir".

| # | PRD diz | Decisão atual | Seguir |
|---|---|---|---|
| C1 | Dashboards pré-configurados; builder só na V2 | PD-003 Explorer guiado | PD-003 |
| C2 | Copilotos como experiências conversacionais próprias | PD-002 Ask contextual | PD-002 |
| C3 | Insights / oportunidades proativas = V2 | PD-004 linguagem comum p/ alertas + insights + oportunidades | PD-004 na experiência · origem → Q3 |
| C4 | V1 com 22 módulos e 9–11 releases | IN só o decidido; resto UNCERTAIN | `v1-scope.md` |
| C5 | Dois ICPs (Growth vs Indústria) tratados como um produto | ICP prioritário não decidido | Q1 |
