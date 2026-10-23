---
target: Tendências
total_score: 21
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 4
target_identity: "file:/home/user/projetox/src/features/trends/trends-screen.tsx"
target_fingerprint: "sha256:568011f983837bc3f4fc9d3ffc9bdba09114513889bedf6951d90f5c8abadeef"
target_path: /home/user/projetox/src/features/trends/trends-screen.tsx
timestamp: 2026-10-23T20-40-14Z
slug: src-features-trends-trends-screen-tsx
---
Method: dual-agent (A: design review · B: detector). Browser skipped: the shell needs a Supabase session.

Nielsen: 1 Status 2 · 2 Linguagem 1 · 3 Controle 3 · 4 Consistência 2 · 5 Prevenção 3 · 6 Reconhecer 2 · 7 Eficiência 2 · 8 Minimalismo 2 · 9 Erro 2 · 10 Ajuda 2 = 21/40 (Aceitável)
Especificidade: visual da marca, estrutura de Google Trends genérico; nada liga ao negócio (dossiê, Meta, Concorrentes).
Detector: 0 achados (trends-screen.tsx e compartilhados).
Carga cognitiva: 7 de 8 itens falham.

P1 Hierarquia invertida: configuração (20 chips, campo) antes do gráfico; sem manchete de dado no h1. Fix: gráfico primeiro, termos como legenda, "Gerenciar termos" em Sheet, resumo com dado, "Em alta para você". /impeccable layout
P1 Duas ferramentas numa tela com nomes que colidem: Termos monitorados · Monitorar · Monitorados · três "Termo". Fix: Sites e Perfis para Concorrentes, Notícias por termo, "Acompanhar". /impeccable distill + clarify
P1 Índice 0 a 100 lido como volume ("Média no período 23") e relativo à seleção; cor muda quando outro termo sai (:199). Fix: direção e variação por termo, link para volume em Palavras-chave, cor pela posição na lista. /impeccable clarify
P1 Fonte fora vira pilha de avisos: dois EstadoDaConsulta iguais (:335, :418), rodapé "Disparou" no erro (:465), notícias com outro motivo. Fix: um estado só, controles desligados. /impeccable harden
P2 Primeira vez: caixa tracejada (proibida no DESIGN.md), formulário de Monitorados e três vazios "0"; dossiê não sugere termos. /impeccable onboard

Personas: Jordan (não entende índice, Monitorar vs Monitorados, motivo do 5º chip só em title) · Alex (um termo por vez, termo relacionado não entra no gráfico, foco só pelo Select, botões xs de 24 px) · dona de loja sem SEO (sem "quando começa a temporada", sem ação a partir de uma alta).
