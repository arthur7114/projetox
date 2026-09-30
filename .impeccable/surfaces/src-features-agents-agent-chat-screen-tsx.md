---
version: 1
slug: "src-features-agents-agent-chat-screen-tsx"
primary_target: "src/features/agents/agent-chat-screen.tsx"
related_targets: ["src/features/agents/agents-screen.tsx","src/components/shell/ask-conversation.tsx","src/styles/globals.css"]
---

# Surface brief: aplicação inteira (Geist) · conversa com o agente como superfície-guia

Mode: Operate. Público: gestor de growth de PME, uso diário, desktop primeiro, celular para consulta.
Job: ler o que mudou, decidir e agir; nas conversas (Marketing OS e Perguntar à IA), pedir e receber a entrega.
Constraints: PRODUCT.md, decisões em docs/product/decisions.md (PD-076 é esta rodada), marca PD-045, voz PD-046, pt-BR PD-023, WCAG 2.2 AA.

## Direction contract

THESIS: o produto adota o Geist (Vercel) pelo estilo Vega do shadcn, a categoria-padrão executada com rigor, por escolha do usuário. Recusa o SaaS de template: pílulas em todo controle, ✨ em toda ação de IA, ladrilho de ícone em cada item, conversa espremida num cartão.

OWN-WORLD: tinta quase preta (#0F1B2D) sobre papel e canvas frio (#F7F8FA); navy sólido no primário e na sidebar; cobalto só como sinal (link, foco, série atual). Controles de 32–36px com raio 6px, cartões de 11px com hairline, Inter em tudo e Sora só no h1 e no valor de KPI. Ícone só com função.

STORY: quem abre um agente vê o agente e o campo no centro, entende o que ele faz e o preço, e pede. Com mensagens, a conversa ocupa a página, o campo fica no pé e os detalhes ficam a um clique ("Sobre o agente").

FIRST VIEWPORT: barra de 48px com "Marketing OS › nome do agente" (h1 14px) e ★ à esquerda, "Sobre o agente" ghost e "Nova conversa" outline à direita. Centro vertical: nome em Sora 24px, uma frase do que faz e o que lê, a linha de meta (categoria · créditos), o campo de 672px com a dica de custo e o envio ↑ navy redondo, e abaixo as sugestões em linhas com o preço à direita.

FORM: canon pinned pelo usuário ("pega um design system bom"), Geist, sem rolagem de conceito; posição 1 da lista; seed key: n/a (user-pinned canon, AskUserQuestion 2026-09-29).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
