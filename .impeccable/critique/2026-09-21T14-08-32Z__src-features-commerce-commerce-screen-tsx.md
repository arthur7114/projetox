---
target: 03 Commerce (src/features/commerce/commerce-screen.tsx)
total_score: 19
max_score: 40
na_heuristics: 
p0_count: 3
p1_count: 3
target_identity: "file:/home/user/projetox/src/features/commerce/commerce-screen.tsx"
target_fingerprint: "sha256:0b14ceee9d9dcfb5e6b0d8f332299dd5f8778554ce1232da6840c8375b9a25ac"
target_path: /home/user/projetox/src/features/commerce/commerce-screen.tsx
timestamp: 2026-09-21T14-08-32Z
slug: src-features-commerce-commerce-screen-tsx
---
Method: dual-agent (A: design review sub-agent · B: detector + browser sub-agent)

## Design Health Score — SCREEN 03 Commerce

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | Δ nunca reflete o conjunto filtrado; "Filters 3 ativos" esconde quais |
| 2 | Match System / Real World | 2 | toolbar em inglês num produto pt-BR; "3 linhas" para 3 categorias; coluna Δ sem rótulo |
| 3 | User Control and Freedom | 2 | sem "Limpar filtros"; "voltar" em ghost muted; expand se perde ao trocar dimensão |
| 4 | Consistency and Standards | 1 | fork do Explorer: nenhuma correção da rodada 02 chegou aqui; status em amber quebra a semântica de dado |
| 5 | Error Prevention | 1 | esvaziar filtros é um clique e produz "R$ 0 · abaixo da meta · +3%" |
| 6 | Recognition Rather Than Recall | 2 | "meta R$ 6.667/dia" (chart) e "meta R$ 200.000" (faixa) na mesma tela |
| 7 | Flexibility and Efficiency | 3 | presets, dimensão, sort e expand funcionam; sort não segue o preset |
| 8 | Aesthetic and Minimalist Design | 3 | calmo; a linha "Sessions/New/Refunds" é órfã |
| 9 | Error Recovery | 1 | estado vazio = uma linha cinza, sem ação, com zeros apresentados como dado |
| 10 | Help and Documentation | 2 | nada explica Δ, meta/dia, nem por que "Products" está morto |
| **Total** | | **19/40** | **Poor** |

## Design Specificity Verdict
**LLM:** emprestado, não próprio. A tela parece certa porque copia uma tela boa, mas nada nela foi decidido *para Commerce*: Revenue/Orders/AOV/CVR entram no chassi feito para Spend/CPL/ROAS, e a leitura nativa de loja (mix de canal, refunds, new vs returning) vive numa linha órfã de 12px.
**PD-017 — veredito estrutural:** Commerce é um **fork** do Explorer, não uma instância. Todas as correções da rodada 02 estavam ausentes: rótulos em inglês, resumo de filtros por contagem, Δ fixo, sem estado vazio, sem `@container`, tabela sem `scope`/`aria-sort`/coluna fixa, ⚠ sem link, chart com `aria-labelledby` órfão e `role=tablist` sem tabpanel, status em amber, rodapé contando "linhas", meta em `--muted-foreground`, faixa de risco 0,90 vs 0,95.
**Deterministic scan:** 1 advisory (13px `font-mono` do SKU em 03.2 — mesma forma já aceita no ignore.md). Overlay: nada novo (sidebar, tfoot e auto-detecção do overlay, todos já no ignore).
**Fatos B:** `aria-labelledby="commerce-chart"` sem alvo; `scope`/`aria-sort` nulos nos 7 `th`; `tr` sem `aria-level`; svg do chart com `<title>`/`<desc>` **vazios**; a 390px a faixa mantém 4 colunas de 67px e "R$ 180.000" colide com "1.240"; tabela rola 565→342 sem affordance; conjunto vazio mostra "Revenue R$ 0 +12% meta R$ 200.000 (abaixo da meta)"; ordenar não atualiza `aria-sort`; preset Conversão quebrava a ordenação (coluna `revenue` inexistente).

## Overall Impression
A tela lê bem parada e mente em movimento: filtrar move os números e não os Δ; esvaziar o filtro mantém metas, Δ verdes e um gráfico sobre nada. A causa raiz não é a tela, é a duplicação: PD-017 diz que o Explorer é um padrão, mas havia duas implementações. Maior oportunidade: instanciar o padrão, não copiá-lo.

## What's Working
1. Composição e contenção mantêm o mundo Rhea/Growth: tabela contínua, sem cards aninhados, cobalto só na série atual.
2. Drill-down real: Category → produtos agrega certo (86k/52k/42k = 180k) e o split por canal é uma ideia de design própria.
3. Contexto do Ask AI exemplar: dimensão, loja, métricas e preset fixados automaticamente.

## Priority Issues
- **[P0] Δ decorativo** — a faixa afirma "+12%" para qualquer filtro, inclusive zero linhas. **Fix:** Δ da série filtrada, "—" sem dados. → `/impeccable harden`
- **[P0] Sem estado vazio** — zeros, metas e Δ verdes sobre nada, sem recuperação. **Fix:** bloco com "Limpar filtros"; esconder chart e tabela. → `/impeccable harden`
- **[P0] Faixa de KPI colide a 390px** — 4 colunas fixas; valores sobrepostos. **Fix:** faixa compartilhada com container query. → `/impeccable adapt`
- **[P1] Tabela sem semântica e sem coluna fixa** — `scope`, `aria-sort`, `aria-level`, nome acessível e truncagem ausentes. **Fix:** chrome de tabela compartilhado. → `/impeccable audit`
- **[P1] Chart sem nome e com papel errado** — `aria-labelledby` órfão, `role=tablist` sem tabpanel, `<title>`/`<desc>` vazios. **Fix:** `h2` sr-only, `aria-pressed`, `title`/`desc` reais. → `/impeccable audit`
- **[P1] Preset "Conversão" quebrava a ordenação** — coluna `revenue` fora da visão. **Fix:** `sortBy` no preset com fallback para a primeira métrica visível.
- **[P2] `aria-label` do dropdown apaga o valor** e status em amber = risco indevido. → `/impeccable clarify`

## Persona Red Flags
**Alex:** Δ que não acompanha o filtro inutiliza a tela para a única tarefa que ela tem; a ordenação quebra entre presets; coluna Δ sem sentido em Category/Channel.
**Sam:** tabela anuncia como grid sem nome, sem colunas ordenáveis e sem hierarquia; ⚠ era span focável sem destino; chart `role=application` sem nome.
**Marina:** a faixa de KPI — a única coisa que ela lê — é texto sobreposto a 390px; a tabela exige rolagem que apaga o nome do produto.

## Minor Observations
- Rodapé "Total · 10 linhas" deveria contar entidades.
- "meta R$ 6.667/dia" é falsa precisão e contradiz a meta do mês na faixa.
- Legenda sem rótulo de período.
- `BarChart` + `<Line>`: a série anterior dependia de um comportamento que o Performance já abandonou.
- Sub-nav fora do padrão Tabs; "Products" morto sem `aria-disabled`.
- Subtítulo com "Shopify · GA4" hardcoded em vez de `store.connections`.
- `-mt-2` como hack de espaçamento contra o ritmo do DESIGN.md.
- Δ do CVR do seed (+0,3pp) era aritmeticamente impossível com Orders +9% e Sessions +8%.

## Questions to Consider
1. Se o Explorer é um padrão só (PD-017), por que eram dois códigos? Componentes genéricos fazem a próxima critique corrigir as duas telas de uma vez.
2. O que é uma *meta* em Commerce? Meta do mês dividida por 30 não é meta diária, e não é meta de "só Acessórios". A meta deveria sumir quando há filtro?
3. O contrato pede "quem comprou". New/Returning é hoje uma linha cinza de 12px que não reage a filtro. Customer type é uma quarta dimensão ou sai do contrato?
