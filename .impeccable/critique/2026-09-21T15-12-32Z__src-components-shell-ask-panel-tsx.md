---
target: 05 Ask AI (src/components/shell/ask-panel.tsx)
total_score: 16
max_score: 40
na_heuristics: 
p0_count: 3
p1_count: 1
target_identity: "file:/home/user/projetox/src/components/shell/ask-panel.tsx"
target_fingerprint: "sha256:b50c6a58e5f62615b9173f3ecf0aa7d2e80bc724af3c9c0d56de35161a65d805"
target_path: /home/user/projetox/src/components/shell/ask-panel.tsx
timestamp: 2026-09-21T15-12-32Z
slug: src-components-shell-ask-panel-tsx
---
Method: dual-agent (A: design review sub-agent · B: detector + browser sub-agent)

## Design Health Score — SCREEN 05 Ask AI (painel contextual + expanded)

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | os 4 passos de status são bons; "PINNED" descrevia mal o estado real |
| 2 | Match System / Real World | 3 | pt-BR sólido, mas "CONTEXT · PINNED" ao lado de "SUGESTÕES" |
| 3 | User Control and Freedom | 1 | repin, "nova conversa" e retomar thread destroem estado sem desfazer |
| 4 | Consistency and Standards | 2 | dois controles "nova conversa"; camadas sem a autoria que o Insight Detail ganhou |
| 5 | Error Prevention | 1 | "quantos funcionários a Acme tem?" devolvia a resposta de CPL |
| 6 | Recognition Rather Than Recall | 2 | 12 chips crus na Home; o período real precisava ser lembrado da linha de fontes |
| 7 | Flexibility and Efficiency | 2 | sem atalho, sem sugestões de continuação |
| 8 | Aesthetic and Minimalist Design | 2 | bloco de contexto é um despejo de dados; turnos sem separação |
| 9 | Error Recovery | 0 | nenhum estado de "não sei", fonte stale, dado insuficiente ou erro |
| 10 | Help and Documentation | 1 | nada explica o que é contexto fixado nem o que "Atualizar contexto" faz |
| **Total** | | **16/40** | **Poor** |

## Design Specificity Verdict
**LLM:** genérico com uma ideia específica ainda não executada. O grid de evidência e a linha de status operacional são do produto; o resto é uma gaveta de chat padrão.
**Contexto fixado — falhava:** os chips carregavam o período vivo do header e as respostas traziam um período fixo, então chip e linha de fontes se contradiziam na mesma tela. "Atualizar contexto" trocava os chips e mantinha todas as respostas anteriores, renomeando o passado. Retomar uma conversa salva ignorava o contexto guardado nela.
**Deterministic scan:** 2 advisories, ambas do brand mark 15px já no ignore.md → **0 restantes**. Overlay com o painel aberto: 12 achados, dos quais `layout-transition` do Sidebar e `nested-cards` da Home caem no ignore e `text-occlusion` é auto-detecção; ficam `tiny-text` ×7 nos chips do contexto (11px está na rampa do DESIGN.md, mas os textos marcados são frases, não rótulos) e o `transition: padding` do próprio empurrão do painel.
**Fatos B:** 0 overflow em 1440/1280/1024/390; contraste mínimo 5,4:1 no painel; anel de foco visível em todos os focáveis do painel; 0 erros de console. O espaço só era reservado em `xl`, então a 1024 o painel cobria 47% do conteúdo e a 390 cobria 92% sem scrim. Esc só funcionava com o foco dentro do painel. Depois de perguntar, o foco caía no body (o campo fica desabilitado durante o status). Retomar uma conversa salva não adotava o contexto guardado nela. O "Expandir" do painel colidia em nome acessível com o "Expandir Campanha X" da tabela.

## Overall Impression
A promessa — "a pergunta surge onde o dado está" — estava cumprida na forma e furada no conteúdo: o painel dizia estar fixado num contexto e respondia sobre outro período, e qualquer pergunta fora do roteiro voltava como um número confiante. Maior oportunidade: fazer o painel dizer o que não sabe.

## What's Working
1. Não-modal de verdade a partir de 1280: a tela continua clicável, que é a parte difícil do contrato.
2. As respostas seguem PD-016 com rigor: grid de evidência, hipótese nunca como causa, status operacional sem vazar raciocínio.
3. O banner de contexto desatualizado aparece na hora certa ao navegar por trás do painel.

## Priority Issues
- **[P0] O painel cobria a aplicação abaixo de 1280px** — o próprio botão de Ask AI e os seletores do header ficavam inalcançáveis. **Fix:** espaço reservado a partir de `lg`; painel `w-full max-w-[360px]`; foco entra no painel ao abrir, Esc fecha com o foco em qualquer lugar e o foco volta ao gatilho. → `/impeccable adapt`
- **[P0] Respostas cegas a período e a pergunta** — a linha de fontes ignorava o header e qualquer pergunta fora do roteiro devolvia uma resposta pronta. **Fix:** período derivado da seleção viva e uma resposta honesta de "não encontrei esse dado nas fontes conectadas", com caminho para Settings › Connections. → `/impeccable harden`
- **[P0] Quem usa leitor de tela nunca ouvia a resposta** — sem região viva; enviar uma pergunta derrubava o foco. **Fix:** `role="log" aria-live="polite"` na conversa e foco de volta ao campo depois de enviar. → `/impeccable audit`
- **[P1] Retomar uma conversa salva não adotava o contexto dela** — os chips seguiam descrevendo a tela atual sobre mensagens de outra. **Fix:** `pinContext` fixa tela e pin no mesmo passo (fazer `setScreen` seguido de `repin` fixava o contexto antigo).
- **[P1] Trocar o contexto reescrevia o passado** — "Atualizar contexto" mantinha as respostas antigas sob chips novos. **Fix:** a troca deixa um turno de sistema na conversa ("Contexto atualizado: X → Y. As respostas acima seguem valendo para o contexto anterior") e retomar uma thread fixa o contexto dela.
- **[P2] Lacunas de contrato** — sem editar chips, copiar/salvar, útil/não útil, e sem os estados de fonte stale, dado insuficiente e erro; "abrir no Explorer" leva à rota nua, não à visão.

## Persona Red Flags
**Alex:** sem atalho de teclado; sem sugestões de continuação; "abrir no Explorer" perde a visão dele.
**Sam:** resposta nunca anunciada; foco perdido a cada sugestão; "PINNED" anunciado enquanto os chips descreviam outra tela.
**Marina:** o painel cobria 92% do celular sem scrim; controles do header inalcançáveis; a linha de fontes de 11px era a única procedência.

## Minor Observations
- "CONTEXT · PINNED" em inglês ao lado de "SUGESTÕES" — virou "Contexto fixado".
- Botões de sugestão liam "· pergunta" para leitor de tela.
- Título do painel em Inter 14px onde todas as outras superfícies usam Sora.
- Colisão de nome acessível: "Expandir" do painel vs "Expandir Campanha X" da tabela — resolvido com "Expandir conversa".
- `aria-pressed` no gatilho onde `aria-expanded` seria mais verdadeiro.
- Fundo não fica inerte com o Sheet expandido aberto.
- Espaço morto entre sugestões e campo no painel vazio.
- Threads não são filtradas por company apesar do título "Conversas · Acme".

## Questions to Consider
1. Se os chips podem dizer "Ago 01–31" enquanto a resposta diz "Set 01–19", o que exatamente estava fixado?
2. "Atualizar contexto" deveria valer retroativamente para respostas já na tela, ou sempre começar um turno novo carimbado com o contexto novo?
3. No celular, o painel contextual é a forma certa, ou a resposta honesta é uma folha de tela cheia que nomeia a tela de onde veio?
