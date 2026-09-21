---
target: 06 Agents Hub (src/features/agents/agents-screen.tsx)
total_score: 19
max_score: 40
na_heuristics: 
p0_count: 2
p1_count: 2
target_identity: "file:/home/user/projetox/src/features/agents/agents-screen.tsx"
target_fingerprint: "sha256:dd9e13e64fab5d85de7c1ecc052f20572ef016d8810d63e1a5f3f41fabf48f5b"
target_path: /home/user/projetox/src/features/agents/agents-screen.tsx
timestamp: 2026-09-21T15-26-59Z
slug: src-features-agents-agents-screen-tsx
---
Method: dual-agent (A: design review sub-agent · B: detector + browser sub-agent)

## Design Health Score — SCREEN 06 Agents Hub

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | sem status de execução e sem estado de fonte desconectada |
| 2 | Match System / Real World | 2 | "usado em: Campaign Detail" nomeia telas que o usuário não acha na navegação |
| 3 | User Control and Freedom | 2 | "Retomar" não retomava: a entidade era descartada |
| 4 | Consistency and Standards | 1 | única lista do app sem anel de foco; nomes divergem dos menus contextuais |
| 5 | Error Prevention | 2 | nada impede entrar numa capacidade com fonte desconectada |
| 6 | Recognition Rather Than Recall | 2 | dois nomes por capacidade; uma tagline é toda a base para escolher entre cinco |
| 7 | Flexibility and Efficiency | 2 | não dá para abrir uma capacidade **com** uma entidade a partir do Hub |
| 8 | Aesthetic and Minimalist Design | 3 | contenção real; a coluna "usado em" era o único aperto |
| 9 | Error Recovery | 1 | nenhum estado vazio ou indisponível existia |
| 10 | Help and Documentation | 2 | nada explica o que é um "agente" |
| **Total** | | **19/40** | **Poor** |

## Design Specificity Verdict
**LLM:** corretamente discreto, porém indiferenciado. A tela recusa virar dashboard — sem faixa de KPI, sem cards, linhas em vez de cartões — e isso cumpre o contrato. Mas contenção não é especificidade: nada ali só poderia ser da Growth Co., e não havia cobalto nenhum no corpo, então a tela não tinha sinal de ação.
**Índice secundário — estruturalmente sim, funcionalmente não:** o trabalho de um índice sob PD-018 é devolver o usuário ao ponto do problema. "usado em" era texto morto nomeando telas inexistentes na navegação, e "Retomar" levava ao formulário vazio com o botão Gerar desabilitado. Era um índice que terminava em beco sem saída.
**Violação de marca (corrigida nesta rodada, em todo o app):** o ícone de robô representava a IA em cinco pontos, contra a regra explícita do `brand.md` ("IA representada por nós, conexões, camadas e movimento — nunca por robôs").
**Fatos:** a 390px a grade de quatro colunas sem variante responsiva fazia o texto se sobrepor sem gerar overflow de página — invisível para o detector, visível na captura. O Agent Run (06.1) estourava a 390px pela mesma causa (grid de 12 colunas fixo).

## Overall Impression
A tela sabia ser secundária e não sabia ser útil: listava cinco nomes em inglês sem dizer o que cada um resolve, e o único caminho de volta ao contexto era texto cinza inerte. Maior oportunidade: inverter o peso — as execuções recentes, que carregam contexto, vêm antes do catálogo.

## What's Working
1. Sabe que é secundária: sem KPI, sem gráfico, linhas em vez de cards, onde a maioria construiria um marketplace.
2. O contexto do Ask AI é honesto e o contador bate com a lista.
3. Disciplina tipográfica e de cor: sem slate como texto, sem hex solto.

## Priority Issues
- **[P0] Mobile quebrado: texto sobre texto a 390px** — grade de quatro colunas sem variante; a coluna "usado em" pintava sobre a tagline. **Fix:** grade responsiva, coluna de entradas abaixo do texto até `lg`. → `/impeccable adapt`
- **[P0] Linhas sem anel de foco** — foco pintava o mesmo tom do hover; era a única lista do app fora do padrão. **Fix:** `focus-visible:ring-2 focus-visible:ring-ring`. → `/impeccable audit`
- **[P1] "Retomar" não retomava e faltavam os dois estados do contrato** — sem entidade na URL, sem estado vazio, sem capacidade indisponível. **Fix:** execuções carregam a entidade na query; estado vazio explicando onde os agentes aparecem.
- **[P1] "usado em" era texto morto e no idioma errado** — nomes internos de contrato em cinza de 12px. **Fix:** viram links reais na língua do usuário ("Aparece em campanhas · insights").
- **[P2] Uma capacidade, dois nomes** — o Hub dizia "Creative Analysis" e o menu contextual dizia "Creative". **Fix:** `shortName` no seed alimenta os dois.
- **[P3] Saída de máquina sem rótulo e contador ausente** — resumos de execução eram conclusões de IA como fato puro. **Fix:** marca "IA ·" e contagem nas execuções.

## Persona Red Flags
**Alex:** não conseguia lançar uma capacidade contra uma campanha a partir do Hub; sem filtro, sem detalhe de execução.
**Sam:** as linhas eram invisíveis sob foco de teclado — bloqueio total.
**Marina:** texto sobreposto no celular, cinco nomes em inglês, nenhuma definição de "agente" e uma coluna nomeando telas que ela não encontra.

## Minor Observations
- Asserção não-nula ao casar execução com capacidade: um id obsoleto derrubava a tela.
- A introdução tinha duas frases onde o contrato pede uma linha.
- Linhas de execução não eram links; só o texto "Retomar" de 64×16 era.
- Lista sem borda inferior ficava visualmente inacabada.
- Alturas de linha saltavam quando a tagline quebrava em duas linhas.
- Três formatos de data na mesma coluna ("hoje 09:20" · "ontem" · "12 Set").
- O Agent Run (06.1) estourava a 390px — mesma causa, corrigido junto.

## Questions to Consider
1. Se PD-018 é verdade, por que o Hub listava capacidades primeiro em vez das execuções recentes? O peso visual estava invertido contra a própria decisão.
2. Q5 segue indecidida, mas cinco nomes em inglês eram exibidos como se fossem definitivos. O Hub deveria mostrar **o que cada agente resolve** em vez do que ele é?
3. A tela não tinha cobalto nenhum. Se é o único lugar onde se vê toda a superfície de Agents, "nenhum sinal" é a leitura certa de "azul é sinal"?
