# Documentação viva de produto

> Marca do produto: **The Growth** (PD-045 · `brand.md`; antes Growth Co.). `projetox` é o nome do repositório.

Fonte de verdade do produto entre a decisão do usuário e a implementação. Curta, escaneável, ASCII para o visual.

## Fluxo

```
PRD  (docs/source/PRD-demand-intelligence.pdf vigente · PRD-growth-v2.md v2 · PRD-growth.pdf v1 — input gerado com IA)
 ↓ interpretação / validação      hipóteses viram PD-NNN ou perguntas abertas
Product Docs  (docs/product/*)
 ↓                                telas e jornadas em ASCII, contratos
Design
 ↓
Implementation
```

## Hierarquia de verdade

```
1. Decisão explícita do usuário
2. docs/product/*   (decisions.md prevalece)
3. PRD
4. Inferência do Claude
```

PRD nunca sobrescreve decisão. Conflito → `decisions.md` › Conflitos, e segue a decisão.

## Índice

| Arquivo | Responde | Muda quando |
|---|---|---|
| `product-thesis.md` | por quê, para quem, o que é | tese, ICP, princípios |
| `v1-scope.md` | IN / OUT / LATER / UNCERTAIN | escopo |
| `information-architecture.md` | navegação, módulos, hierarquia, relações | navegação ou módulo |
| `jobs-to-be-done.md` | para quem, que trabalho, quando está pronto | persona, job ou critério de pronto |
| `journeys.md` | jornadas essenciais, por job, com os pontos de quebra | etapa ou jornada |
| `usability-review.md` | onde cada jornada quebra hoje, por gravidade, e o que foi feito | nova rodada de análise de usabilidade |
| `user-testing.md` | teste com usuários: quem, roteiro por jornada, onde fica o registro e como o achado volta ao produto | rodada nova, tarefa do roteiro ou número do seed citado muda |
| `screen-contracts.md` | contrato por tela + Decision log local | tela criada / removida / responsabilidade / decisão de tela |
| `decisions.md` | PD-NNN estruturais + conflitos com o PRD | decisão de produto (módulo, nav, padrão, escopo, regra) |
| `detection-rules.md` | regras determinísticas que alimentam Intelligence | regra entra, sai ou muda |
| `open-questions.md` | só o que bloqueia | pergunta surge ou é respondida |

## Regras de manutenção

- **Mesma tarefa**: decisão nova ou mudada → `decisions.md` + todos os docs afetados. Sem esperar pedido.
- `decisions.md`: só decisões **estruturais** de produto. Decisão local de UI/UX → `Decision log` no contrato da tela. Nunca reescrever uma `Accepted`; criar nova e marcar a antiga `Superseded by PD-NNN`.
- `open-questions.md`: resposta vira PD e sai da lista. Não é backlog.
- Escopo: requisito claro do PRD entra como `PRD`; decisões confirmam, alteram, removem ou adiam. Nem todo IN precisa de PD; hipótese sem decisão é `⚠ UNCERTAIN`.
- Guard automático (`PostToolUse` + `Stop`) cobra a consistência: `scripts/product-doc-guard/README.md`.

## Protótipo (nível de prototipação, não release)

Estamos construindo um **mockup navegável para validação**. V1 do produto ≠ primeira release de engenharia.
Stack (PD-021): React · TypeScript · Vite · React Router · shadcn/ui Vega sobre Base UI, com o Geist como referência (PD-076). Conversas com agentes: AI SDK + AI Elements; backend de agentes = Mastra (`docs/adr/ADR-001`); backend geral, login, primeira fonte real e modelo de IA no `docs/adr/ADR-002`. Código em `src/` (features por área; shell em `src/components/shell`).

```
ALTA FIDELIDADE     Home · Performance · Campaign Detail · Intelligence Feed · Insight Detail · Ask AI
MÉDIA FIDELIDADE    Commerce · Product Detail · Agents
BAIXA PROFUNDIDADE  Goals · Reports · Learn · Settings
```
