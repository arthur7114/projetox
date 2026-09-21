---
target: 04 Intelligence Feed (src/features/intelligence/intelligence-screen.tsx)
total_score: 24
max_score: 40
na_heuristics: 
p0_count: 1
p1_count: 2
target_identity: "file:/home/user/projetox/src/features/intelligence/intelligence-screen.tsx"
target_fingerprint: "sha256:60c70616af13a5d2f90813f499fd010b6488e48c1863cae5a2c0b9d0c54965fb"
target_path: /home/user/projetox/src/features/intelligence/intelligence-screen.tsx
timestamp: 2026-09-21T14-40-23Z
slug: src-features-intelligence-intelligence-screen-tsx
---
Method: dual-agent (A: design review sub-agent · B: detector + browser sub-agent)

## Design Health Score — SCREEN 04 Intelligence Feed

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | a linha some ao snoozar e só uma região `sr-only` reporta |
| 2 | Match System / Real World | 3 | "Detail" em copy pt-BR; a Home diz "Investigar" para o mesmo salto |
| 3 | User Control and Freedom | 2 | desfazer inalcançável de onde a ação aconteceu; triagem perdida ao navegar |
| 4 | Consistency and Standards | 3 | a Home mantinha um SeverityMark duplicado; título 14px vs 16px na Home |
| 5 | Error Prevention | 2 | "resolver" é um clique sem confirmação ao lado de "snooze", em toda linha |
| 6 | Recognition Rather Than Recall | 3 | os três números do topo contradizem a lista sob filtro ativo |
| 7 | Flexibility and Efficiency | 2 | sem ordenação, sem filtro de severidade/fonte, 4 tab stops por linha |
| 8 | Aesthetic and Minimalist Design | 3 | calmo e denso; o agrupamento que faz o trabalho é cinza de 11px |
| 9 | Error Recovery | 2 | faltam "sem metas/regras → Goals", sync parcial e loading |
| 10 | Help and Documentation | 2 | nunca diz quais itens trazem leitura de IA nem a regra por trás |
| **Total** | | **24/40** | **Acceptable** |

## Design Specificity Verdict
**LLM:** competente, educada e honesta — mas é *uma lista*. Tire o português e é qualquer inbox. A tese da tela (PD-008: detecção determinística vs leitura de IA) fica invisível até você sair dela; a arquitetura que carrega a tela (PRECISA DE AÇÃO · PARA SABER · OPORTUNIDADES) está em 11px cinza, abaixo de qualquer título de linha.
**Consistência com os precedentes: forte.** A tela já adotava o controle compartilhado, o SeverityMark compartilhado, filtros nomeados, anel de foco visível, empilhamento a 390px e contadores que dizem a verdade (o topo lidera com "3 precisam de ação", que **bate com o 3/3 da Home**). As regressões estavam onde o precedente ainda não tinha chegado: desfazer, persistência de estado e opacidade.
**Deterministic scan:** `src/features/intelligence` → **0 findings**. No `src` inteiro, 5 advisories, todos já no ignore.md. Overlay: `layout-transition` do Sidebar e auto-detecção descartados; sobra `nested-cards` nos três `<ul>` (mesma forma já aceita para a Home) e o `transition: padding` do shell.
**Fatos B:** 0 overflow nos três viewports; 0 elementos sem nome acessível; os 3 `aria-labelledby` resolvem; contraste mínimo 5,4:1; a marca de severidade média estava em amber-500 a **2,13:1** (falha 1.4.11) e passou a amber-600 a 3,2:1; foco visível em 30/30; o filtro de Domínio oferecia "Data" com **zero itens Data** no seed; ao voltar do Detail a triagem sobrevivia mas os filtros não.

## Overall Impression
A tela é honesta e calma, e agora conta a mesma história que a Home. O que faltava era memória: a fila triada que o contrato promete como saída evaporava a cada navegação, e o desfazer só existia onde a linha já não estava. Maior oportunidade: mostrar, na própria lista, quais itens têm leitura de IA esperando — hoje o único motivo de clicar é invisível.

## What's Working
1. Contadores honestos e verdadeiros entre telas: Feed e Home concordam sobre o que "precisa de ação".
2. Ações que funcionam no toque: a armadilha do hover foi removida e o `aria-label` nomeia o item.
3. Dois estados vazios distintos, separando "você filtrou tudo" de "nada está errado", com caminho de volta.

## Priority Issues
- **[P0] A triagem não sobrevivia à jornada que a tela existe para servir** — status local no Feed e outro no Detail: snoozar, abrir o item e voltar reabria tudo. **Fix:** fila de triagem acima das rotas (`src/app/triage.tsx`), consumida por Feed, Detail e Home. → `/impeccable harden`
- **[P1] O desfazer nunca ficava onde a ação aconteceu** — a linha sai da lista e leva o botão junto. **Fix:** faixa persistente sob a barra, com desfazer e dispensar. → `/impeccable clarify`
- **[P1] Linhas esmaecidas falhavam AA** — `opacity-70` levava o texto secundário a 2,94:1. **Fix:** sem opacidade; o estado é dito em palavra e com fundo sutil. → `/impeccable audit`
- **[P2] Os contadores do topo ignoravam os filtros logo acima deles.** **Fix:** o total continua sendo total, e uma frase diz quantos estão sendo exibidos com os filtros atuais.
- **[P2] O filtro oferecia um valor impossível** — "Data" sem nenhum item Data. **Fix:** opções derivadas do seed.
- **[P3] Lacunas de contrato** — filtros de severidade e fonte, ordenação, "marcar visto" e os estados sem metas / sync parcial / loading seguem ausentes.

## Persona Red Flags
**Alex:** sem ordenação e sem filtro de severidade/fonte; `role="toolbar"` sem navegação por setas; quatro tab stops por linha, dois para a mesma URL.
**Sam:** a marca de severidade era um `<svg aria-label>` sem `role="img"`; amber-500 a 2,13:1; linhas esmaecidas a 2,94:1; alvo "Detail" de 57×16.
**Marina:** "resolver" a um toque sem confirmação em toda linha do celular; notícia boa e ruim com o mesmo peso; nenhum sinal de "você está em dia".

## Minor Observations
- A Home definia o próprio SeverityMark — removido, agora usa o compartilhado.
- Rótulos divergentes ("alta" vs "severidade alta") unificados.
- `<ul>` sem `overflow-hidden`: o hover quadrava os cantos arredondados.
- "Detail" em inglês contradizia o "Investigar" da Home.
- A linha inteira tem hover, mas só a coluna do meio é link.
- O cabeçalho de grupo e sua contagem são 11px/12px — a IA principal da tela menor que tudo que ela organiza.
- `mock-revenue-up.summary` é interpretação exibida sob `dado:`.
- DESIGN.md promete `shadow-xs` nos cards do Feed; não estava aplicado.

## Questions to Consider
1. Se a detecção é determinística e a interpretação é IA, por que não dá para ver quais linhas têm leitura esperando — não é esse o único motivo de clicar?
2. O verbo padrão da tela é "resolver". O que o usuário aprendeu antes de apertar, e o que acontece se a regra disparar de novo amanhã?
3. Se o Feed esquecia cada decisão de triagem ao abrir um item, o que era exatamente a "fila triada" que o contrato promete como saída?
