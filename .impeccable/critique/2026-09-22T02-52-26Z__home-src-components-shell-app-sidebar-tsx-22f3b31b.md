---
target: "telas novas: Rotinas · Integrações · Início (visões) · sidebar em grupos"
total_score: 27
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:/home/user/projetox/src/features/routines src/features/integrations src/features/home src/components/shell/app-sidebar.tsx"
timestamp: 2026-09-22T02-52-26Z
slug: home-src-components-shell-app-sidebar-tsx-22f3b31b
---
# Critique · telas novas (Rotinas · Integrações · Início com visões · sidebar em grupos) — 2026-09-22

Method: dual-agent (A: revisão de design em browser · B: detector + evidência de browser). Escopo: src/features/routines · src/features/integrations · src/features/home · src/components/shell/app-sidebar.tsx (+ nav.ts).

## Design Health Score — 27/40 (Acceptable) · todos os 10 heurísticos aplicáveis

| # | Heurística | Score | Problema-chave |
|---|---|---|---|
| 1 | Visibilidade do status | 3 | Executar agora / Criar rotina / Conectar / Desconectar só confirmam em sr-only |
| 2 | Mundo real | 3 | "orçamento · 93% atingido" lê como conquista ao lado de "acima do ritmo"; "Copiloto (Perguntar à IA)" |
| 3 | Controle e liberdade | 3 | Foco cai no body ao fechar o diálogo (Esc e Cancelar); sem editar rotina |
| 4 | Consistência | 3 | Ghost xs para ação segura e para a destrutiva Desconectar |
| 5 | Prevenção de erros | 3 | Executar agora ativo em rotina pausada |
| 6 | Reconhecimento | 2 | Colunas de data sem cabeçalho em desktop (Field sm:hidden) |
| 7 | Flexibilidade | 3 | g o, paleta, ?nova=1, ?visao= lembrada; prompt truncado sem expandir |
| 8 | Minimalismo | 3 | 3 switches cobalto competem com o primário; filtro para 5 linhas |
| 9 | Recuperar de erros | 2 | Criar rotina disabled nativo sai do Tab e não explica; Enter silencioso; e-mail inválido sem mensagem |
| 10 | Ajuda | 2 | "Salvo no espaço de trabalho" sem destino; Rotina × Relatório agendado não é dito |

## Especificidade
Início autoral (status em língua de negócio, anel com marca, grade de evidência). Rotinas e Integrações sistêmicas e quase intercambiáveis. Vendas e E-commerce com hero idêntico. Sidebar shadcn com um rótulo.

Detector: 1 achado CLI (text-[28px] Metric Card — documentado; registrar no ignore). Browser: nested-cards em Card dentro de <a> e em cartões de lista (falsos positivos), text-overflow no sr-only da paleta (falso), layout-transition sidebar (ignore). Reais: line-length 189 chars na nota de Integrações; a 390px 3 linhas de Precisa de ação truncam 230–267px. Sem overflow, 0 textos <11px, 0 botões sem nome, 0 erros de console; único contraste <4,5:1 = ponto da marca sobre navy (3,14:1).

## Problemas prioritários
- [P1] Foco perdido ao fechar o diálogo de Nova rotina (routines-screen.tsx) — devolver foco ao botão; mesmo no diálogo de desconexão. /impeccable harden
- [P1] "Sem meta definida" sem caminho para Metas (home-dashboard.tsx, visões Demanda/Vendas/Marketing) — "sem meta · definir" → /goals?nova=1&kpi=. /impeccable harden
- [P1] Rotinas não responde ao gesto: datas sem cabeçalho em desktop; sem confirmação visível; "próxima —" em pausada — rótulos ÚLTIMA/PRÓXIMA visíveis, faixa de status visível 4 s, linha nova do Histórico destacada. /impeccable clarify + polish
- [P2] A visão não muda o ponto de vista: frase executiva fixa; "93% atingido" em custo; Vendas = E-commerce no hero — summaryFor(view), "do orçamento usado", heros distintos. /impeccable clarify
- [P2] Formulário mudo: disabled nativo, Enter silencioso, e-mail sem mensagem, lista vazia sem estado, executar pausada sem aviso. /impeccable harden
- [P3] SVG do hero focável (tabIndex 0, role application) dentro do link. /impeccable audit

## Personas
Alex: sem editar/duplicar; prompt cortado; URL não reflete visão lembrada. Sam: foco perdido; submit inalcançável; SVG focável. Riley: "todas sincronizando" com 2 desconectadas; proxima() por lista fixa; 4ª pílula cortada a 390 sem máscara; Desconectar ghost a 390 parece rótulo. Marina: "salvo no espaço de trabalho" sem destino; Inteligência contendo Metas e Relatórios é modelo do PRD.

## Observações menores
Badge Ativa + switch redundantes · "Copiloto" fora do glossário PD-023 · frescor ("há 40 min") sem destaque · meta do Histórico longe do título · rótulo "Inteligência" parece clicável (caixa alta 11px) · ignore.md: design-system-font-size 28px em home-dashboard.tsx.

## Perguntas
1. Frase executiva por visão? 2. Histórico é a entrega (detalhe clicável) ou log? 3. Grupo "Achados · Rotinas" com Metas e Relatórios na raiz?
