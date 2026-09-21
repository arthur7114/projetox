---
target: 01 Home (src/features/home/home-screen.tsx)
total_score: 24
max_score: 40
na_heuristics: 
p0_count: 2
p1_count: 2
target_identity: "file:/home/user/projetox/src/features/home/home-screen.tsx"
target_fingerprint: "sha256:30aaabc8479d5f42107d70bc2f212e62683708762580917870634d9ecb4cec57"
target_path: /home/user/projetox/src/features/home/home-screen.tsx
timestamp: 2026-09-21T13-11-41Z
slug: src-features-home-home-screen-tsx
---
Method: dual-agent (A: design review sub-agent · B: detector + browser sub-agent)

## Design Health Score — SCREEN 01 Home

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | "dados até 19 Set" só dentro do trend; resumo diz "2 pontos", lista diz "3 / 7" |
| 2 | Match System / Real World | 3 | "Sep 01–30" / "Investigate" misturam idiomas em copy pt-BR |
| 3 | User Control and Freedom | 2 | sem snooze/ignorar na Home; seletores do header não filtram |
| 4 | Consistency and Standards | 2 | slate tracejado = "anterior" no DESIGN.md, mas aqui é Spend atual; `dado:` só em alertas; 2 labels de ação para oportunidades |
| 5 | Error Prevention | 3 | superfície de leitura, nada destrutivo |
| 6 | Recognition Rather Than Recall | 3 | "3 / 7" sem explicação; CPL −4% verde ao lado de alerta "CPL +21%" |
| 7 | Flexibility and Efficiency | 2 | chart é tab stop morto; sem Ask AI/Agent por item |
| 8 | Aesthetic and Minimalist Design | 4 | calma real; hierarquia passa no squint test |
| 9 | Error Recovery | 1 | nenhum estado de erro/conexão implementado |
| 10 | Help and Documentation | 2 | sem tooltips de definição (CPL, ROAS, ●) |
| **Total** | | **24/40** | **Acceptable** |

## Design Specificity Verdict
**LLM:** autoral (~75%). Faixa COMMERCE | GROWTH com ● de meta, frase-resumo, Needs attention como único bloco com borda, grid de evidência com só as camadas presentes — nenhum template faz isso. Genérico em três pontos: chart Recharts default (eixo fixo 250k), Opportunities (estrela + texto) e header shadcn puro. Desktop e 1024 honram o contrato; **mobile não sobrevive**.
**Deterministic scan:** 4 advisories (`design-system-font-size`): needs-attention.tsx:29 (15px, real), brand-mark.tsx:9/:21 e evidence-line.tsx:19 (falsos positivos — documentados no DESIGN.md). Overlay no browser: 4× `layout-transition` (transições de largura do Sidebar shadcn — aceito) · 1× `nested-cards` na lista de Needs attention (falso positivo: a section não é card).
**Overlays:** injeção funcionou em tab headless (não há browser do usuário nesta sessão); live-server parado.

## Overall Impression
Home autoral e calma no desktop; a hierarquia "KPIs → Needs attention → mudanças → oportunidades" funciona. Cai em mobile (overflow 555>390, KPIs sobrepostos, coluna de evidência de 44px) e em acessibilidade estrutural (4 `aria-labelledby` apontando para ids inexistentes, focus ring a 40%). Maior oportunidade: fazer a tela sobreviver a 390px sem perder a hierarquia.

## What's Working
1. Um só bloco com borda (Needs attention) torna o herói inconfundível.
2. Disciplina do cobalto: só linha de Revenue, Sparkles e ponto da marca.
3. Grid de evidência com hipótese hedgeada ("pode estar contribuindo") — PD-016 respeitado.

## Priority Issues
- **[P0] Mobile colapsa (390px)** — header não quebra (Ask AI em x=555), KPIs 3 colunas sobrepostos, grid 12 colunas fixo, Opportunities em 2 colunas. **Fix:** grids responsivos (`grid-cols-1 lg:grid-cols-12`), KPI 2 colunas/valor menor em container estreito, esconder Comparação abaixo de md, Opportunities 1 coluna. → `/impeccable adapt`
- **[P0] Nomes e foco acessíveis** — `SectionHeader` nunca define `id` no h2 (4 sections sem nome); ring a 40% (~1.9:1); svg do chart `role=application` sem label; ● de meta `aria-hidden` sem texto equivalente; Circle de severidade média some para leitor de tela. **Fix:** prop `id`; ring sólido; `title`/`desc` + resumo sr-only no chart; status da meta no `aria-label` do KPI. → `/impeccable audit`
- **[P1] Estados do contrato: 2 de 7 existem** — sem conexão, só Growth/Commerce, <7 dias, erro de fonte e "KPI sem meta → Goals" ausentes. **Fix agora:** "sem meta" vira link "definir meta →" para Goals. Restante → passada `/impeccable harden` transversal.
- **[P1] Contexto do Ask AI mais fino que o contrato** — só "Visão geral"; contrato pede KPIs vs meta + itens em atenção. **Fix:** `details` com KPIs vs meta e itens em atenção.
- **[P2] Semântica do chart** — linha de meta em `--border` (1.2:1, invisível); Spend em slate tracejado lê "período anterior"; domínio fixo. **Fix:** meta navy pontilhada, Spend aqua sólido, domínio derivado. → `/impeccable colorize`
- **[P2] Coerência de copy/dados** — resumo "2" vs "3 / 7"; "Investigate" em copy pt-BR; "movimentos"; 2 labels de ação; sem `dado:` nas oportunidades. → `/impeccable clarify`

## Persona Red Flags
**Alex (power user):** chart é tab stop sem dados; sem atalho Ask/Agent por item; seletores do header não mudam nada; período do Δ indefinido.
**Sam (acessibilidade):** 4 sections sem nome; ring abaixo de 3:1; status da meta silencioso; chart sem label.
**Marina (gestora PME, mobile, 15 min):** rola lateralmente para achar Ask AI; não lê Spend/ROAS; What changed ilegível; 6 KPIs antes dos 3 itens que ela veio ver; alvos de 16–28px.

## Minor Observations
- `text-[15px]` fora da rampa (needs-attention.tsx:29).
- "IA · 4 movimentos" → "mudanças".
- Título da oportunidade é a entidade ("Google Ads"); o insight está na evidência — invertido.
- What changed c1 e a oportunidade 2 recomendam a mesma coisa (budget de Y / Google).
- h2 quiet em Sora 14px perde caráter da fonte.
- Dark mode com tokens shadcn neutros (não decidido — PD-021).
- `resolved30d = 12` existe no mock e nunca aparece (reforço positivo desperdiçado).

## Questions to Consider
1. Se Needs attention é o herói, por que Marina encontra seis números e um parágrafo antes dos três itens? Mobile deveria reordenar?
2. O que "7" promete? Se dois são boas notícias, o contador mente sobre urgência.
3. Revenue × Spend num eixo só achata o Spend — o slot 7/12 diz algo que o KPI ROAS não diz? Pacing vs meta diria mais?
