---
target: 04.1 Insight Detail (src/features/intelligence/insight-detail-screen.tsx)
total_score: 19
max_score: 40
na_heuristics: 
p0_count: 2
p1_count: 3
target_identity: "file:/home/user/projetox/src/features/intelligence/insight-detail-screen.tsx"
target_fingerprint: "sha256:bef40f66876757c11d31033ca1aeeb1fb2d4f0f9bd74ab574afd57206eb98e73"
target_path: /home/user/projetox/src/features/intelligence/insight-detail-screen.tsx
timestamp: 2026-09-21T14-56-42Z
slug: es-intelligence-insight-detail-screen-tsx-0c0f405d
---
Method: dual-agent (A: design review sub-agent · B: detector + browser sub-agent)

## Design Health Score — SCREEN 04.1 Insight Detail + 04.2 Action Preview

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | Confirmar não dava retorno; nenhuma região `aria-live` na tela |
| 2 | Match System / Real World | 2 | a linha de regra — a parte que sustenta a confiança — estava em inglês |
| 3 | User Control and Freedom | 1 | sem desfazer para ignorar/snooze/resolver nem após confirmar; Cancelar guardava o valor editado |
| 4 | Consistency and Standards | 2 | precedentes do Feed (desfazer, aviso ao vivo, alvos de 32px) não tinham chegado aqui |
| 5 | Error Prevention | 1 | o campo de budget aceitava "abc" e gravava isso no registro |
| 6 | Recognition Rather Than Recall | 3 | "limite" só existia como rótulo do gráfico; meta e período anterior numa string só |
| 7 | Flexibility and Efficiency | 2 | sem item anterior/próximo; `role="toolbar"` sem navegação por setas |
| 8 | Aesthetic and Minimalist Design | 3 | calmo e legível; oito botões numa fileira indiferenciada |
| 9 | Error Recovery | 1 | id inválido = só um h1; estados "fonte com erro" e "ação indisponível" ausentes |
| 10 | Help and Documentation | 2 | "regra G2" impressa mas nunca explicada nem linkada |
| **Total** | | **19/40** | **Poor** |

## Design Specificity Verdict
**LLM:** específica para a Growth Co., genérica para o trabalho *desta* tela. O mundo visual é inconfundível, mas a tela não fazia um único movimento de design que só uma tela de "agir sobre conselho de máquina" precisaria: sem marcas de proveniência, sem confiança declarada, sem distinção entre medido e modelado.
**Visibilidade da tese — falha no teste principal:** DETECÇÃO, EVIDÊNCIA e RECOMENDAÇÃO renderizavam em 11px maiúsculo idêntico. Só a terceira dizia "IA". Então HIPÓTESE (chute de modelo) ficava no mesmo grid, mesmo tamanho, mesma cor que DADO (fato checado), sob um cabeçalho que não nomeia autor. PD-008 estava satisfeito espacialmente e falhava semanticamente.
**Honestidade do Action Preview — não:** a copy dizia "Nada muda na plataforma sem a sua confirmação", que afirma o oposto da verdade — *com* confirmação também não muda nada. A verdade aparecia só depois do clique, numa linha de histórico abaixo da dobra, e sumia ao navegar.
**Deterministic scan:** `src/features/intelligence` + `src/app` → **0 findings** (detector verificado contra outro diretório, que retornou 3 advisories — o zero é real). Overlay: 4 `layout-transition` do shell, todos no ignore.md; **0 atribuíveis a esta tela**.
**Fatos B:** 0 overflow nos três viewports; 0 elementos sem nome acessível; contraste mínimo 5,17:1; foco visível em 30/30; o gráfico de detecção tem `title`/`desc`, resumo `sr-only` e anel de foco; o diálogo prende o Tab e devolve o foco ao gatilho, mas não declarava `aria-modal`; a frase da Home ("3 pontos precisam de atenção") era string fixa e não acompanhava a triagem.

## Overall Impression
Esta é a tela onde o produto se joga: o usuário decide agir sobre o conselho de uma máquina. Ela era honesta na linguagem e desleixada no contrato — o registro que o produto promete ("nada executa, mas tudo fica registrado") evaporava ao navegar, e o botão principal prometia efeito na plataforma. Maior oportunidade: atribuir autoria às camadas, para que o usuário veja o que é medido e o que é chute.

## What's Working
1. A disciplina do grid de evidência é real e sistêmica, e a linha "evidência:" sob a recomendação é honestidade rara.
2. A triagem compartilhada funciona: resolver aqui tira o item do Feed e da Home.
3. O bloco de detecção é sólido: regra + valor vs referência + janela + fonte/conta, com gráfico rotulado.

## Priority Issues
- **[P0] A decisão confirmada não deixava rastro durável** — o histórico vivia em estado local: confirmar, navegar e voltar apagava a linha. **Fix:** registros na fila de triagem, compartilhados com o Feed e a Home; confirmar passa o item para "Visto". → `/impeccable harden`
- **[P0] A copy do diálogo afirmava o oposto da verdade.** **Fix:** "Esta ação **não é enviada ao Meta Ads**. Confirmar registra a decisão no histórico do item." e o botão vira "Registrar decisão". → `/impeccable clarify`
- **[P1] Camadas separadas, mas sem autoria** — nada dizia qual linha é fato e qual é leitura de IA. **Fix:** proveniência nos cabeçalhos ("dado medido · interpretação e hipótese por IA"; "IA, apoiada na evidência acima") e no impacto do diálogo ("projeção da IA, não um resultado medido"). → `/impeccable clarify`
- **[P1] Sem desfazer e sem anúncio** — resolver tirava o item do Feed e da Home em silêncio. **Fix:** faixa de desfazer e região `aria-live`, como no Feed.
- **[P1] O seed contradizia a regra que a própria tela cita** — G2 classifica ≥30% como alta e o item (+29% sobre a meta) aparecia como alta; G1 idem; C2 (sempre alta) aparecia como média. **Fix:** severidades derivadas das regras, com o motivo em comentário no seed.
- **[P2] Campo e fileira de ações** — o input aceitava texto livre e guardava a edição cancelada; oito ações numa fileira. **Fix:** `inputMode` numérico com validação, corpo do diálogo remontado a cada abertura, e ações divididas em "sobre o insight" e "triagem" (com "Ajustar meta ou regra" → Goals, que o contrato pedia e não existia).

## Persona Red Flags
**Alex:** sem navegação item a item; não dá para ver a aritmética do limite; não alcançava Goals/regra a partir daqui.
**Sam:** nenhuma região viva; mudanças de status só visuais; botões desabilitados sem motivo declarado; "Snoozed" em voz pt-BR.
**Marina (decidindo se confia):** quatro fileiras de ações a 28px; "Confirmar" com consequências ditas só depois; o registro dela sumia; a severidade dizia alta enquanto a regra legível dizia média.

## Minor Observations
- Rótulos "limite" e "meta" colidem na borda do mini gráfico.
- Ticks do eixo x renderizam "6"/"13" (mês cortado).
- "Histórico" em 14px contra três irmãos de 11px maiúsculo.
- "Snoozed 7d" em inglês ao lado do botão "Snooze 7d" — virou "Adiado 7d".
- Link da entidade sem token de anel de foco.
- Deep link do agente emitia `campaign=` vazio sem `entity.to`.
- "Report" ia para /reports sem contexto do item; o contrato pede "+ Report".
- Todo item do seed tem interpretação, então o ramo "dados insuficientes" é código morto.

## Questions to Consider
1. Se Confirmar nunca toca no Meta ou no Google, por que era um botão cobalto de commit sob uma copy prometendo mudança na plataforma?
2. A tela imprime "regra G2" como sua alça de auditoria, mas G2 classificaria este item como *média*. Qual é a verdade do produto, e quem percebe quando elas divergem?
3. Se o usuário rejeita a premissa ("meta R$ 45 não é meu alvo"), as saídas honestas são Goals e as regras. Discordar é ação de primeira classe aqui?
