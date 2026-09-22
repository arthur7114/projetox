---
target: "telas novas: Rotinas · Integrações · Início (visões) · sidebar em grupos · abas sublinhadas"
total_score: 28
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:/home/user/projetox/src/features/routines src/features/integrations src/features/home src/components/shell/app-sidebar.tsx"
timestamp: 2026-09-22T13-33-50Z
slug: home-src-components-shell-app-sidebar-tsx-22f3b31b
---
# Critique · re-run (Rotinas · Integrações · Início · sidebar · abas sublinhadas) — 2026-09-22

Method: dual-agent (A: revisão de design em browser · B: detector + evidência de browser). Escopo igual ao da rodada anterior (27/40), após duas rodadas de correção + abas sublinhadas.

## Design Health Score — 28/40 (Acceptable) · 10 heurísticos aplicáveis
1 Visibilidade 3 (nota desloca a página 60px) · 2 Mundo real 3 (4 vocábulos de status) · 3 Controle 2 (rotina sem editar/excluir; "definir" sem métrica em Metas) · 4 Consistência 3 (aba inativa 500 × 400; ghost × outline) · 5 Prevenção 3 (switch desloca lista) · 6 Reconhecimento 3 · 7 Flexibilidade 3 (visões sem setas) · 8 Minimalismo 3 (status 3×) · 9 Recuperar 3 · 10 Ajuda 2 (promessa de lacuna não cumprida).

## Especificidade
Início assinado; Rotinas/Integrações admin list genérica; abas sublinhadas perdem a hairline ao quebrar linha a 390px.
Detector: 1 CLI (ignorado). Browser: 0 overflow, 0 <11px, 0 sem nome, 0 erros; contraste <4,5 só o ponto da marca. Falsos positivos novos: card-header (Precisa de ação/O que mudou), sr-only da paleta.

## Prioritários
- [P1] "sem meta · definir" para 7 métricas que Metas não aceita → Metas aceita as métricas do Início (unidade inteira). /impeccable harden
- [P1] StatusNote desloca a página → slot reservado, texto por opacidade. /impeccable polish
- [P1] Integrações promete lacuna que Início/E-commerce não mostram → copy honesta agora; estado "sem conexão" do contrato 01 fica ABERTO. /impeccable harden
- [P2] Abas quebram linha a 390px e perdem a hairline → uma linha, rolagem horizontal com esmaecimento + scroll-snap. /impeccable adapt
- [P2] Rotina não se edita nem se exclui → CRUD (Editar · Duplicar · Excluir com Desfazer). /impeccable shape

## Personas
Alex: sem setas nas visões, filtro fora da URL. Sam: "Perguntar à IA (sem agente)" como executor. Riley: outline 1,23:1 (decorativo), alvos 24px. Marina: metade "sem meta" em Vendas/Demanda; Início imóvel após desconectar.

## Menores
Hero secundário desalinhado no celular · "Quem executa" quebra em 6rem · "21 Set · agora" não envelhece · filtro Mídia não muda subtítulo · aba inativa 500 × 400.

## Perguntas
Visão como "Visão ▾" no header? Anel acrescenta algo? Diferença perceptível Rotina × Relatório recorrente?
