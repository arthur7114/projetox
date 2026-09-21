---
target: 02 Performance / Explorer (src/features/performance/performance-screen.tsx)
total_score: 25
max_score: 40
na_heuristics: 
p0_count: 2
p1_count: 3
target_identity: "file:/home/user/projetox/src/features/performance/performance-screen.tsx"
target_fingerprint: "sha256:8bb889eff94d26c79859c8c127c487901433c8cb51206b20a87aa0acf3f1ef60"
target_path: /home/user/projetox/src/features/performance/performance-screen.tsx
timestamp: 2026-09-21T13-30-09Z
slug: src-features-performance-performance-screen-tsx
---
Method: dual-agent (A: design review sub-agent · B: detector + browser sub-agent)

## Design Health Score — SCREEN 02 Performance / Explorer

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | "Filters 1 ativo" não diz qual; Δ do strip estático (não muda com filtro); sem `aria-sort` |
| 2 | Match System / Real World | 3 | Ad Set/Ad Group corretos, R$ pt-BR; rótulos da toolbar em inglês |
| 3 | User Control and Freedom | 3 | "voltar" ao preset bom; filtro vazio sem "limpar filtros" |
| 4 | Consistency and Standards | 2 | idiomas misturados; sub-nav fora do padrão Tabs Rhea; Paused/Learning em amber (status ≠ risco) |
| 5 | Error Prevention | 3 | Métricas nunca ficam vazias; Platform pode zerar a tela |
| 6 | Recognition Rather Than Recall | 2 | header "Campaign" mesmo em Dimension = Platform; legenda sem nomear períodos |
| 7 | Flexibility and Efficiency | 2 | sem roving na toolbar, sem expand-all, sem salvar visão |
| 8 | Aesthetic and Minimalist Design | 4 | fiel à "Sala de Comando Tranquila"; redundância KPI strip × tabs do chart |
| 9 | Error Recovery | 2 | filtro vazio: KPIs "R$ 0 +8%" e chart com linha fantasma |
| 10 | Help and Documentation | 2 | nada sugere que linhas expandem; "Campaigns" é span morto |
| **Total** | | **25/40** | **Acceptable** |

## Design Specificity Verdict
**LLM:** ~70% autoral. Preset → "Personalizado · voltar", KPI vs meta com ponto, cobalto só na série atual, ⚠ de Intelligence propagado ao Ad Set, rótulo AD SETS / AD GROUPS por plataforma. Genérico: toolbar de 5 dropdowns ghost idênticos em inglês (filter bar de BI qualquer) e tabela sem coluna de comparação — o "comparado a quê" do Purpose só existe no chart.
**Deterministic scan:** 1 advisory (`campaign-header.tsx:35` 13px mono — tela 02.3, fora do escopo). Overlay no browser: 4× `layout-transition` (ignore.md) · `tfoot` `cramped-padding`/`nested-cards` (rodapé shadcn — falso positivo, adicionado ao ignore) · `dark-glow` (auto-detecção do overlay).
**Visual overlays:** injeção funcionou em tab headless; live-server parado. Fatos B: 0 erros de console; contraste pior 5,4:1 (ok); `aria-labelledby="explorer-chart"` sem alvo; `th` sem `scope`/`aria-sort`; a 390px KPI "R$ 42.000" (121px) invade "840" (célula 84px) porque `@max-md` do KpiCell nunca ativa sem `@container`; tabela rola internamente 647→342px sem affordance; toolbar em 4 linhas; a 1280 com Ask AI aberto a tabela ganha scroll horizontal (ROAS cortado); `<Line>` dentro de `<BarChart>` não renderiza (viz Bar sem "anterior").

## Overall Impression
Explorer sólido no desktop: o drill inline com ⚠ propagado conta a história do diagnóstico em dois cliques. Cai em dados (Δ estático que mente sob filtro), em mobile (KPIs sobrepostos, tabela sem affordance) e em a11y semântica. Maior oportunidade: fazer o strip responder ao filtro e ligar o ⚠ ao Insight Detail — o loop Home → Explorer → Insight fecha.

## What's Working
1. Fidelidade ao sistema: tabela sem moldura, Sora nos KPIs, cobalto só onde há sinal, Δ em emerald/red.
2. Drill inline com rótulo de nível e ⚠ propagado — "onde dentro da campanha" sem sair da tela.
3. Fundação a11y acima da média: `aria-label` composto no KpiCell, "Expandir Campanha X (Ad Sets)" + `aria-expanded`.

## Priority Issues
- **[P0] KPI strip quebra a 390px** — 4 colunas de 84px; valor sobrepõe o vizinho. **Fix:** `@container` no MetricStrip + 2 colunas em largura estreita. → `/impeccable adapt`
- **[P0] Δ do strip é estático** — Meta-only mostra "+11%" global; filtro vazio "R$ 0 +8%". **Fix:** Δ calculado da série filtrada (atual × anterior); "—" sem dados. → `/impeccable harden`
- **[P1] ⚠ não leva a Insight Detail** — tooltip sem link; contrato diz Next → Insight Detail (⚠). **Fix:** trigger vira `Link` para `/intelligence/:id`. → `/impeccable clarify`
- **[P1] Estados do contrato: 1 de 7** — só "filtro vazio", sem ação; chart com linha fantasma. **Fix:** estado vazio com "Limpar filtros"; chart/tabela somem. → `/impeccable harden`
- **[P1] Nomes acessíveis** — `aria-label` do dropdown apaga o valor; sem `aria-sort`; `aria-labelledby` órfão; tabs sem tabpanel. **Fix:** remover aria-label, `aria-sort`, `h2` sr-only, botões `aria-pressed`. → `/impeccable audit`
- **[P2] Idioma e semântica** — toolbar em inglês; header "Campaign" em Dimension = Platform; Paused em amber; plataforma herda ⚠. → `/impeccable clarify`

## Persona Red Flags
**Alex:** toolbar sem setas; sem expand-all/atalhos/salvar visão; ⚠ não clicável; Δ estático detectado em 5 min.
**Sam:** dropdowns anunciam só o rótulo; ordenação não exposta; chart sem nome; "Campaigns" invisível.
**Marina (mobile):** KPIs ilegíveis; "1 ativo" opaco; 5 dropdowns antes do primeiro número.

## Minor Observations
- Viz Bar: rótulo "meta" colide com a última barra; `<Line>` em BarChart não renderiza.
- Legenda não nomeia períodos (Set 01–30 / anterior).
- Sub-nav ativo em Cloud em vez de branco sobre pílula Cloud (DESIGN.md Tabs).
- Nome de campanha longo não trunca.
- Rodapé "Total · 1 linha" com 8 linhas visíveis em Dimension Platform.
- Subtítulo cita GA4 sem métrica GA4 na tela.
- A 1024 o painel Ask AI cobre o próprio botão do header (issue de shell → rodada 05).
- "voltar" em muted 24px — abaixo do peso de uma ação de recuperação.

## Questions to Consider
1. Se strip e tabs do chart repetem as mesmas 4 palavras, por que a célula de KPI não é o seletor do chart?
2. Onde está o Δ por linha na tabela? Ordenar por CPL sem Δ esconde quem piorou.
3. "Personalizado" é estado ou visão? Salvar visão (UNCERTAIN) não é o verdadeiro sistema de presets?
