---
target: Marketing OS (src/features/agents)
total_score: 24
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/home/user/projetox/src/features/agents"
timestamp: 2026-09-24T02-44-00Z
slug: src-features-agents
closed: true
---
Method: dual-agent (A: revisão de design · B: detector e navegador)

# Crítica: Marketing OS (hub, conversa com o agente e prévia da proposta)

## Nota de saúde do design: 24/40 (Aceitável)

| # | Heurística | Nota | Problema principal |
|---|---|---|---|
| 1 | Visibilidade do status | 3 | Andamento claro, mas o saldo cai no clique da sugestão sem aviso, "Loja · Concluído" na empresa sem loja, foco no body depois de aprovar |
| 2 | Linguagem do usuário | 2 | Pergunta depois da entrega volta como "Refeito com o ajuste: Plano de mídia"; aparecem "Result", "periodo" e "sessoes" |
| 3 | Controle e liberdade | 2 | URL sem `?conversa=`: voltar da prévia ou de Comprar créditos abre conversa vazia; Esc na prévia perde a proposta |
| 4 | Consistência e padrões | 2 | Ferramentas numa linha no Perguntar à IA e em caixas aqui; cadeado para plano, loja e saldo; "Levar para a prévia" não leva |
| 5 | Prevenção de erros | 2 | Sugestão de um toque gasta de 8 a 15 créditos; follow-up em pergunta refaz a entrega paga; validação da prévia exemplar |
| 6 | Reconhecer em vez de lembrar | 3 | Cartão não diz o que o agente resolve; busca não acha "orcamento" |
| 7 | Flexibilidade e eficiência | 2 | Enter no cartão só seleciona (24 Tabs até "Conversar com o agente"); Ctrl+K não acha agentes; campo sem foco ao abrir |
| 8 | Estética e minimalismo | 2 | 3 ou 4 caixas de ferramenta antes de cada resposta; texto do chat repete a interpretação do artefato |
| 9 | Recuperação de erros | 3 | Recusas com saída, mas "Propor outra divisão" devolve a mesma proposta e cobra |
| 10 | Ajuda e documentação | 3 | "as perguntas do agente não gastam" no painel; nada no envio diz o que vira entrega |
| **Total** | | **24/40** | **Aceitável** |

## Especificidade do design
**A (design):** misto. A decisão é autoral (proposta → prévia → registro com a mesma conta, erro limitado ao que a plataforma tem, vocabulário por empresa, recusas que não cobram); a moldura é de categoria (hub como loja de agentes com 21 ladrilhos iguais; conversa com o visual padrão do AI Elements). A exceção do ladrilho (PD-058) diz "cada agente tem o próprio ícone", mas 4 apresentações repetem o ícone e o Diagnóstico executivo repete o do Construtor de relatórios. Cobalto em rótulos não clicáveis, slide dentro de artefato dentro de cartão, cadeado para plano, loja e saldo.
**B (detector):** CLI 0 achados principais e 12 avisos `design-system-font-size` (15px ×6, 13px ×4, 10px ×2): 3 falsos positivos documentados (nome e categoria do cartão, título da proposta), 9 reais (pílulas de Entrada 13px, Processo e Saída 15px, miniatura de anúncio 10px, título e itens de slide). Navegador em 5 telas: salto h1 → h4 no entregável; resposta e evidência com ~100 caracteres por linha; custo e notas de slide em 11px; cartões com borda dentro do contêiner com borda do catálogo. Falsos positivos: transição da sidebar, ícone aqua na recomendação, blocos de ferramenta lidos como cartão aninhado. Sobreposição em Chromium sem janela, sem aba visível.
**Conferido à parte:** "Result" em `src/components/ai-elements/tool.tsx:148`; chaves sem acento em `src/features/agents/runtime/tools.ts`; a 390px a página fica com 448px de largura (faixa de abas com 424px).

## Impressão geral
A prévia da proposta é o melhor momento do produto (PD-016 numa decisão de dinheiro). O que derruba a nota vem antes e depois: cada mensagem pode custar de 8 a 15 créditos sem aviso no gesto, e a volta da prévia cai numa conversa vazia. Maior oportunidade: separar conversar de entregar.

## O que funciona
1. `AgentProposalPreview`: separa conta de estimativa, foco no campo, erro específico, registro com data de verificação.
2. Honestidade que não cobra (Aurora sem loja; saldo 0 "Não executei nada.").
3. Rastreabilidade: chip "Lê sozinho" e fontes que levam aonde conferir.

## Problemas prioritários
1. [P1] Crédito gasto sem aviso no gesto e follow-up que refaz a entrega (sugestão −8; "Propor outra divisão" −8 com a mesma proposta; "Qual o CPA da Meta Ads?" −8 com o mesmo plano; custo só no rodapé de 11px). Correção: separar turno de conversa de entrega; entrega com preço no gesto ("Gerar plano · 8 créditos"); "Refazer" com custo; nunca repropor proposta recusada. Muda a regra da PD-058 e precisa de decisão. Comando: /impeccable clarify
2. [P1] A conversa se perde na ida para a prévia (URL sem `?conversa=`; Esc na prévia perde a proposta; "Levar para a prévia" não navega; foco no body depois de aprovar; da 5ª conversa em diante sem caminho abaixo de 1280px). Correção: `replace` com `?conversa=` no primeiro envio; prévia direta; faixa no achado "Proposta do Analista de mídia paga · Revisar · Voltar à conversa"; foco no link; "Ver todas"; Comprar créditos volta à origem. Comando: /impeccable harden
3. [P2] Catálogo esconde o critério de escolha e o celular rola na horizontal (problema só no painel; CTA abaixo da dobra y≈1108 em 900; página com 448px a 390). Correção: título do cartão = problema; um ícone por agente mantendo o ladrilho; subtítulos por tipo; CTA ao lado do nome; Enter abre a conversa; abas com rolagem abaixo de `sm`; busca sem acento. Comando: /impeccable layout
4. [P2] Conversa com o visual padrão do AI Elements (caixas com pílula "Concluído"; "Result" em inglês; chaves sem acento; "Loja · Concluído" sem loja; seta sobre Salvar; h1 → h4). Correção: uma linha "Consultou…" como no Perguntar à IA; traduzir e acentuar; status só na exceção; h2/h3; seta fora do conteúdo. Comando: /impeccable quieter
5. [P2] Camadas de evidência como metacomentário e entrega repetida ("interpretação: Roteiro de 6 slides…"; estimativa como hipótese; "Roteiro" repete os slides; "Achados" citado sem consulta). Correção: interpretação só do dado; estimativa em linha própria; sem "Roteiro" com slides; fonte citada = ferramenta consultada; coluna de 60–75 caracteres. Comando: /impeccable distill

## Personas
- Alex: Enter no cartão só seleciona; Ctrl+K sem agentes; campo sem foco ao abrir; aprovação em dois passos; iterar = regerar e pagar.
- Sam: cartão `button aria-pressed` anunciado como alternância e painel 21 cartões adiante sem aviso; foco no body depois de aprovar e de Esc; "Result" lido em inglês; h1 → h4.
- Jordan: não sabe que "Qual o CPA da Meta Ads?" custa 8; pílulas de Entrada parecem campos obrigatórios mas o Planejador decide "R$ 4.500" sozinho; a prévia abre num alerta vermelho que não pediu.

## Observações menores
- 9 tamanhos de fonte reais fora da escala; 15px e 13px do cartão devem entrar na escala do DESIGN.md (/impeccable typeset).
- Meta do cartão quebra em "Planejamento ·" / "8 créditos".
- Conversa nova "24 de set, 02:23" acima de "hoje, 09:20" (relógio real misturado ao seed).
- "Consulta:" com cadeia de 5 "·"; "Montar apresentação" não é fonte.
- Saldo 0: dois "Comprar créditos"; depois de recusar, "Você recusou. Nada mudou." e "Entendido, nada muda.".
- Celular: conversa vazia abre rolada para o fim; sugestões cortadas.
- "Gerador de imagens para anúncios" entrega composições.
- Aurora, Plano de mídia: "Meta principal: Orçamento R$ 30.000." por casar a palavra da pergunta.
- Registrar "Mover R$ 4.200" dá o estouro do mês como decidido sem reduzir o total projetado; a verificação de 26 set tende a falhar.

## Perguntas para pensar
1. Se cada mensagem pode custar de 8 a 15 créditos, o chat é o contêiner certo para um trabalho pago?
2. O que o gestor ganha com 21 cargos quando chega com um problema? E se o hub abrisse pelo que a conta tem de errado agora?
3. Uma proposta de redistribuição pode "decidir" um alerta de estouro que ela não resolve?
