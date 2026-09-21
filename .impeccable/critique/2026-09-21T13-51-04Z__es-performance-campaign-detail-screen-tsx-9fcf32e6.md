---
target: 02.3 Campaign Detail (src/features/performance/campaign-detail-screen.tsx)
total_score: 24
max_score: 40
na_heuristics: 
p0_count: 1
p1_count: 3
target_identity: "file:/home/user/projetox/src/features/performance/campaign-detail-screen.tsx"
target_fingerprint: "sha256:18550285a20490db31c7ce920709358a66b93cafc26bc22209358084a600ee5d"
target_path: /home/user/projetox/src/features/performance/campaign-detail-screen.tsx
timestamp: 2026-09-21T13-51-04Z
slug: es-performance-campaign-detail-screen-tsx-9fcf32e6
---
Method: dual-agent (A: design review sub-agent · B: detector + browser sub-agent)

## Design Health Score — SCREEN 02.3 Campaign Detail

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | legenda diz "atual · Set 01–30" mas a série termina 19 Set; sem "dados até" nesta tela |
| 2 | Match System / Real World | 3 | Ad Set/Ad Group corretos; "Assisted actions", "Adjust budget", "More" em inglês |
| 3 | User Control and Freedom | 3 | expand/sort fora da URL: recarregar perde o drill |
| 4 | Consistency and Standards | 2 | rail reimplementa SeverityMark com 2 das 4 severidades; Δ estáticos aqui × calculados no Explorer |
| 5 | Error Prevention | 2 | meta da **conta** exibida como meta da campanha (Awareness marcada em vermelho contra meta de vendas) |
| 6 | Recognition Rather Than Recall | 2 | CPL de ad sem referência (sem meta, sem média, sem totais); ⚠ só no hover |
| 7 | Flexibility and Efficiency | 3 | drill inline + contexto do Ask AI são rápidos; sem estado compartilhável |
| 8 | Aesthetic and Minimalist Design | 3 | calmo, mas duas colunas todas "—", "sem meta" repetido e vazio sob o chart a 1024 |
| 9 | Error Recovery | 2 | 404 e tracking bons; sem "sem níveis" nem sync parcial |
| 10 | Help and Documentation | 2 | nada explica de onde vem "meta R$ 45" nem o que é "frequência 3,8" |
| **Total** | | **24/40** | **Acceptable** |

## Design Specificity Verdict
**LLM:** específico na linguagem, genérico na composição. O vocabulário é inconfundível (grid de evidência, Ad Set↔Ad Group, "Não é atribuição.", bloco de tracking, chips do Ask AI); tire a copy e o esqueleto (KPI → linha → tabela → botões) é de qualquer ferramenta de analytics. A tese do produto vive num rail de 4 colunas; as outras 8 são dashboard genérico.
**Deterministic scan:** 0 findings após o ignore.md (o único advisory, 13px do landing, já estava listado). Overlay: 3× `layout-transition` do Sidebar (ignorado) + 1 `layout-transition` no `main` (transição do padding do Ask AI, shell) + `dark-glow` auto-detectado.
**Fatos B:** a 390px o documento tem 549px (rail 74px fora da tela, evidência uma palavra por linha); tabela rola 502→342 sem affordance; `th` sem `scope`/`aria-sort`; `tr` sem `aria-level`; svg do Recharts focável, sem nome e sem anel de foco; 0 erros de console; contraste mínimo 4,83:1; breadcrumb "Performance" e "Campaigns" apontam para a mesma rota; expand não é anunciado (sem `aria-live`).

## Overall Impression
O rail de evidência é o produto: camadas rotuladas, hipótese nunca como causa. O resto da tela ainda não fecha o arco diagnóstico → ação: números sem referência, meta emprestada da conta e ações num rodapé cinza a 700px do problema. Maior oportunidade: transformar a tela num diagnóstico (referência + ação no ponto do problema), não num Explorer menor.

## What's Working
1. Rail de evidência honesto: camadas explícitas, "hipótese" nunca "causa" (PD-016).
2. Drill correto: expand inline até Ads, nomenclatura por plataforma, sem rotas extras (PD-015).
3. Ask AI com contexto real: Campaign · Platform · Metrics · "2 insights ativos" e sugestões da campanha.

## Priority Issues
- **[P0] A tela quebra em 390px** — `grid-cols-12` fixo nunca empilha; rail 74px fora da tela; WCAG 1.4.10. **Fix:** `grid-cols-1 lg:grid-cols-12` + `min-w-0`. → `/impeccable adapt`
- **[P1] Os números afirmam mais do que o dado sustenta** — meta da conta exibida como meta da campanha; campanhas sem deltas próprios herdam os da conta; campanha pausada plota 19 dias sem marcar o corte. **Fix:** Δ da série da campanha; meta da campanha fora do KPI + CTA para Goals; `statusSince` no badge. → `/impeccable harden`
- **[P1] Status da meta só por cor** — "● meta R$ 45" idêntico em on-track e below; amber 2,2:1. **Fix:** texto acessível junto do ponto; amber-600. → `/impeccable audit`
- **[P1] Severidade inventada pela posição** — `i === 0 ? alta : média`; item `info` aparece como "média" (severidade diferente da do Feed). **Fix:** `severity` no dado + `SeverityMark` compartilhado. → `/impeccable audit`
- **[P2] Lacuna diagnóstico → ação** — Agent só no rodapé; ⚠ é tooltip, não link; abrir o Ask AI espreme o rail. **Fix:** ⚠ → Insight Detail; totais da campanha na tabela como referência. → `/impeccable clarify`

## Persona Red Flags
**Alex:** drill/sort não linkável; sem totais para julgar um ad set; CTR vazio em todas as linhas visíveis; 34 tab stops até a primeira ação.
**Sam:** status da meta só por cor; alvo do ⚠ de 14×14; `aria-label` do KPI fora da árvore de acessibilidade; superfície Recharts como `role=application`.
**Marina:** inutilizável no celular (P0); a camada RECOMENDAÇÃO — o "o que eu faço" — nunca aparece nesta tela; barra de ações a ~1900px no mobile.

## Minor Observations
- Breadcrumb "Performance" e "Campaigns" levam ao mesmo lugar (a aba Campaigns está desabilitada).
- "sem meta" impresso quatro vezes na faixa.
- Sem estado "sem níveis": a tabela renderizaria só o cabeçalho.
- Sem totais no rodapé, apesar de DESIGN.md prescrever para tabelas.
- Anel de foco do rail 2px/40% vs 3px/30% + borda cobalto do app.
- Nome longo empurra o badge de status para a direita.
- `gap-10` entre chart e rail quebra o ritmo de 24–32px.
- Texto de evidência do rail diverge do mesmo insight em `intelligence.ts`.

## Questions to Consider
1. Se a campanha não tem meta própria, imprimir a meta da conta é conveniência ou mentira?
2. PD-018 diz que o agente vale mais no ponto do problema. Por que "Agent: Creative" está num rodapé e não na linha do Lookalike 1% que a hipótese nomeia?
3. O contrato pede "onde dentro da campanha está o problema". Sem linha de meta, sem média e sem Δ por linha, isto é um diagnóstico ou um Explorer menor?
