# CLAUDE.md — Plataforma de Growth (projetox)

Fase atual: **fundação de produto**. Não existe código de aplicação. Ver "Fase atual" no fim.

## Fonte de verdade

```
1. Decisão explícita do usuário
        ↓
2. docs/product/*        (decisions.md prevalece entre eles)
        ↓
3. PRD  docs/source/PRD-growth.pdf   (input gerado com IA: hipóteses, não verdade)
        ↓
4. Inferência do Claude
```

- Nunca usar o PRD para sobrescrever silenciosamente uma decisão registrada.
- `PRD ≠ decisão atual` → registrar o conflito em `docs/product/decisions.md` (seção Conflitos) e seguir a decisão atual.
- Inferência própria relevante nunca vira decisão em silêncio → `NEED DECISION` (abaixo).

## Comunicação

- Respostas curtas, objetivas, altamente escaneáveis. Se 5 linhas resolvem, 5 linhas.
- Não repetir contexto já conhecido. Não explicar conceitos básicos sem pedido.
- Decisão → direto ao ponto. Máximo 3–5 opções por vez.
- Perguntas de produto em formato A/B/C. Agrupar dúvidas relacionadas em uma única rodada.
- Português. Termos de produto em inglês quando já são o nome da coisa (Home, Performance, Intelligence, Ask Your Data, Agents, Goals).

## Comunicação visual

Telas, layouts, navegação, arquitetura de informação, jornadas, estados, componentes → **ASCII antes de descrição longa**.

```
┌─────────────────────────────────────────┐
│ Company ▾                 Last 30 days ▾│
├─────────────────────────────────────────┤
│ Revenue   ROAS   CPL   Spend            │
├──────────────────────┬──────────────────┤
│ Performance          │ Needs attention  │
│     chart            │ ⚠ CPL +21%       │
│                      │ → Investigate    │
└──────────────────────┴──────────────────┘
```

```
Home → Insight → Investigate → Performance → Ask AI → Recommendation
```

Decisão visual ambígua → validar em ASCII com o usuário **antes** de implementar.

## Resposta após alterações

```
FEITO
✓ X
✓ Y

DECISÃO
→ Z

ABERTO
? A ou B?
```

Sem relatórios enormes de alterações. Omitir seções vazias.

## Decisões e documentação viva

- Decisão nova ou mudança de decisão (em conversa ou implementação) → atualizar a documentação afetada **NA MESMA TAREFA**. Não esperar pedido.

```
"Performance não terá mais tabs por plataforma"
→ decisions.md                 (nova PD, a antiga vira Superseded)
→ information-architecture.md
→ screen-contracts.md          (se afetado)
```

- Não criar decisão nova silenciosamente durante implementação. Precisa decidir algo relevante:

```
NEED DECISION

A — ...
B — ...
```

e validar com o usuário.

- `PD-NNN` em `decisions.md` **só para decisão estrutural de produto** (módulo, nav, padrão transversal, escopo, regra). Decisão local de tela → `Decision log` no contrato em `screen-contracts.md`. Formato fixo (Status / Date / Decision / Why / Impacts).
- `open-questions.md` só recebe o que bloqueia ou altera experiência/escopo. Resposta → vira PD e sai da lista.

## Product Doc Guard (hooks)

`.claude/settings.json` roda `scripts/product-doc-guard/guard.js` em `PostToolUse` e `Stop`.
Impacto de produto sem doc atualizado → o encerramento é bloqueado com a lista do que falta.

- Impacto = navegação, tela criada/removida/renomeada, responsabilidade de tela, jornada/etapa, escopo, flags. Cosmético (padding, cor, texto) não conta.
- Falso positivo real → `node scripts/product-doc-guard/guard.js ack "<motivo curto>"` e citar o ack no FEITO. Nunca usar ack para pular documentação devida.
- Detalhes: `scripts/product-doc-guard/README.md`.

## Ferramentas

- **Impeccable** (design skill) em `.claude/skills/impeccable`; hooks compartilhados em `.claude/settings.json`. Usar `/impeccable` só quando começar trabalho de UI.

## Fase atual — não implementar

Até validação explícita da fundação de produto pelo usuário:

- não criar React / não escolher framework / não definir banco / não criar componentes / não desenhar UI final.
- permitido: `docs/product`, decisões, jornadas e telas em ASCII, contratos de tela, ajustes no guard.
