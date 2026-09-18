# Documentação viva de produto

Fonte de verdade do produto entre a decisão do usuário e a implementação. Curta, escaneável, ASCII para o visual.

## Fluxo

```
PRD  (docs/source/PRD-growth.pdf — input gerado com IA)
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
| `journeys.md` | jornadas essenciais | etapa ou jornada |
| `screen-contracts.md` | contrato por tela | tela criada / removida / responsabilidade |
| `decisions.md` | PD-NNN + conflitos com o PRD | qualquer decisão |
| `open-questions.md` | só o que bloqueia | pergunta surge ou é respondida |

## Regras de manutenção

- **Mesma tarefa**: decisão nova ou mudada → `decisions.md` + todos os docs afetados. Sem esperar pedido.
- `decisions.md`: uma entrada por decisão. Nunca reescrever uma `Accepted`; criar nova e marcar a antiga `Superseded by PD-NNN`.
- `open-questions.md`: resposta vira PD e sai da lista. Não é backlog.
- Escopo: requisito claro do PRD entra como `PRD`; decisões confirmam, alteram, removem ou adiam. Nem todo IN precisa de PD; hipótese sem decisão é `⚠ UNCERTAIN`.
- Guard automático (`PostToolUse` + `Stop`) cobra a consistência: `scripts/product-doc-guard/README.md`.
