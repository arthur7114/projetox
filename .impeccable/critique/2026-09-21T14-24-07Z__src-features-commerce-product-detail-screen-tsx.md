---
target: 03.2 Product Detail (src/features/commerce/product-detail-screen.tsx)
total_score: 19
max_score: 40
na_heuristics: 
p0_count: 2
p1_count: 2
target_identity: "file:/home/user/projetox/src/features/commerce/product-detail-screen.tsx"
target_fingerprint: "sha256:5430a357687f6fdc9c677c7a73ec2086e6ef8985c3ace383b1be38b0d9a01161"
target_path: /home/user/projetox/src/features/commerce/product-detail-screen.tsx
timestamp: 2026-09-21T14-24-07Z
slug: src-features-commerce-product-detail-screen-tsx
---
Method: dual-agent (A: design review sub-agent · B: detector + browser sub-agent)

## Design Health Score — SCREEN 03.2 Product Detail

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | sem "dados até 19 Set"; o chart termina no dia 19 sem dizer por quê |
| 2 | Match System / Real World | 3 | o rail dizia "Nenhum item ativo para esta **campanha**" numa tela de produto |
| 3 | User Control and Freedom | 3 | breadcrumb "Commerce" e "Products" apontavam para a mesma rota |
| 4 | Consistency and Standards | 1 | ignora KpiStrip · CommerceStrip · DataTable · Δ da série; meta da loja como meta do produto |
| 5 | Error Prevention | 1 | Δ fabricado ("+8%") e Δ de Revenue reaproveitado em Units/Orders |
| 6 | Recognition Rather Than Recall | 2 | conversão entre etapas exigia conta mental; benchmark da loja no rodapé |
| 7 | Flexibility and Efficiency | 2 | 5 "definir meta" idênticos; lista de campanhas sem ordenação |
| 8 | Aesthetic and Minimalist Design | 1 | a 1280 com o painel Ask aberto os valores colidiam e o rail quebrava |
| 9 | Error Recovery | 2 | 404 limpo; funil sem etapa fraca não dizia nada |
| 10 | Help and Documentation | 2 | "Não é atribuição" é bom; nada dizia a que o % do funil se referia |
| **Total** | | **19/40** | **Poor** |

## Design Specificity Verdict
**LLM:** genérica com uma boa ideia. Tirando a copy, é um template de "detalhe de entidade". A única ideia própria — nomear a etapa do funil onde a perda se concentra — estava pela metade: quatro colunas iguais, todos os percentuais relativos a Sessions e uma regra que na prática era constante (o mesmo limiar disparava para Z, W e K; "Orders" nunca podia ser apontado). O diagnóstico prometido pelo contrato não existia para 7 dos 10 produtos.
**Consistência com os precedentes desta sessão: falha.** Repetia tudo o que a tela irmã tinha acabado de corrigir: grids sem `lg:`/`min-w-0`, meta da conta/loja como meta da entidade, Δ herdado em vez de derivado da série (com `commerceDeltasFromSeries` já pronto e sem uso), componentes compartilhados ignorados.
**Deterministic scan:** 2 advisories, 1 já no ignore.md; a outra é o SKU em 13px `font-mono` — mesma forma já aceita duas vezes. Overlay: 4 `layout-transition` do Sidebar, todos ignorados; **zero achados no conteúdo da tela**.
**Fatos B — cadeia exata do overflow a 390px:** `div.grid.grid-cols-12.gap-10` com 342px de container: 11 gaps × 40px = 440px > 342px, então **todas as 12 trilhas colapsam para 0px**; `col-span-4` termina em x=464 e o título do insight empurra o documento para 553px. Faixa de KPI com 6 trilhas de 37px renderizando células de 53px (valores colidindo). Linha de campanha com a primeira coluna em 0px, pintando por cima da coluna de Spend. Contraste: 0 nós abaixo de 4,5:1. Foco: 30/30 visíveis.

## Overall Impression
A tela acerta a voz e erra a aritmética. O momento bom é real: em Produto Z a hipótese do rail e a etapa do funil se confirmam. O momento ruim é pior: Units e Orders dividiam um Δ, Sessions exibia "+8%" que não vinha de lugar nenhum, e a meta de CVR da loja era apresentada como meta do produto quatro linhas acima de um `showGoal={false}` que afirma o contrário. Maior oportunidade: fazer o funil diagnosticar de verdade.

## What's Working
1. PD-016 respeitado: DADO · INTERPRETAÇÃO · HIPÓTESE, nunca "causa".
2. A etapa fraca é dita em palavras, não só em cor (passa 1.4.1); vermelho sobre papel a 4,83:1.
3. Contexto do Ask AI genuinamente contextual: SKU, números do funil e contagem de insights.

## Priority Issues
- **[P0] O layout nunca empilha** — `grid-cols-6`, `grid-cols-12 gap-10`, `col-span-8/4`, funil em 4 colunas, linha de campanha em grid fixo. **Fix:** faixa compartilhada, `grid-cols-1 lg:grid-cols-12` + `min-w-0`, funil `grid-cols-2 sm:grid-cols-4`, linha de campanha em flex que quebra. → `/impeccable adapt`
- **[P0] Números fabricados e emprestados** — Sessions "+8%" literal; Units/Orders com o Δ de Revenue; meta da loja como meta do produto. **Fix:** `commerceDeltasFromSeries` da série do produto; nota única com a média da loja como referência e "Definir meta do produto". → `/impeccable harden`
- **[P1] O diagnóstico do funil era uma constante** — a maior queda bruta é sempre a primeira etapa. **Fix:** comparar cada etapa com a taxa média da loja e destacar a que mais fica abaixo (limiar de 20%); mostrar a referência da loja em todas as etapas. → `/impeccable clarify`
- **[P1] Estado vazio diagnosticava errado** — "sem campanha" e "tracking ruim" viravam a mesma mensagem. **Fix:** "Relação indisponível" com explicação e CTA, no formato da tela irmã. → `/impeccable harden`
- **[P2] Deriva do contrato não registrada** — bloco 6 diz Clicks, o código mostra Conversions; estados "sem GA4" e "GA4 parcial" não existem. → registrar no Decision log.

## Persona Red Flags
**Alex:** Δ que ele não consegue reproduzir destrói a credibilidade da tela mais rápido que qualquer funcionalidade faltando.
**Sam:** cinco links "definir meta" idênticos; rail anunciado como "esta campanha"; `aria-labelledby` de campanha numa tela de produto.
**Marina:** no celular a página era inutilizável — glifos sobrepostos, nome de campanha com largura zero, 553px de rolagem horizontal.

## Minor Observations
- Breadcrumb com dois links para o mesmo destino.
- "vs média da loja 2,1%" hardcoded dentro de um `role="toolbar"`.
- Sem procedência ("dados até") no cabeçalho.
- `stage()` dividia por `f.sessions` sem guarda de zero.
- `data-state="tracking-insufficient"` aplicado mesmo quando o tracking está bom.
- "Units" e "Orders" diferem 6% e dividiam um Δ.
- Chart sem título visível; os botões de métrica carregavam o rótulo inteiro.
- AOV R$ 123 com preço R$ 149 e 1,06 unidade por pedido — inexplicado no seed.

## Questions to Consider
1. Se a meta da loja não vale para o gráfico, por que valia para o KPI — e o que é a meta de um produto?
2. A tela promete diagnóstico de gargalo e entregava para 3 de 10 produtos. O bloco deveria se calar ou a regra deveria ficar boa o bastante para sempre falar?
3. "Campanhas que promovem" é o único lugar onde Growth e Commerce se encontram. Por que é uma lista estática no rodapé e não o destino para onde o funil aponta?
