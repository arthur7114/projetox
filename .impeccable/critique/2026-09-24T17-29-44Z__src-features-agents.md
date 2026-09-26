---
target: Marketing OS (src/features/agents)
total_score: 25
max_score: 40
na_heuristics: 
p0_count: 1
p1_count: 1
target_identity: "file:/home/user/projetox/src/features/agents"
timestamp: 2026-09-24T17-29-44Z
slug: src-features-agents
closed: true
---
Method: dual-agent (A: revisão de design · B: detector e navegador)

# Crítica: Marketing OS (hub, conversa com o agente e prévia da proposta)

## Nota de saúde do design: 25/40 (Aceitável)

| # | Heurística | Nota | Problema principal |
|---|---|---|---|
| 1 | Visibilidade do status | 2 | Depois de qualquer mensagem, "Levar para a prévia" não responde nem avisa; "Parar" deixa a entrega com preço e sem aviso de interrupção |
| 2 | Linguagem do usuário | 3 | Vocabulário por empresa bom; "Base do plano: R$ 42.000 (investimento atual)" trata o gasto até 19 set como verba a mover |
| 3 | Controle e liberdade | 2 | Proposta antiga não aprova nem recusa; a saída é "Gerar de novo" (8 créditos) ou "Nova conversa" |
| 4 | Consistência e padrões | 2 | Prévia do agente sem "Fechamento" (a do ajuste tem); "Levar para a prévia" também onde não há prévia; chip com preço ativo e "Gerar plano" desabilitado para a mesma ação |
| 5 | Prevenção de erros | 2 | Chips com preço ativos sem saldo; agente sem loja oferece gesto com preço; a mesma decisão registra duas vezes |
| 6 | Reconhecer em vez de lembrar | 3 | "Como trabalha" e contexto fixado ajudam; o cartão não diz o que o agente resolve e a prévia não mostra o porquê (ROAS 3,7x × 5,1x) |
| 7 | Flexibilidade e eficiência | 2 | Setas, Enter e Tab no hub funcionam; Ctrl+K não acha agentes ("mídia paga" → 0) e Enter na busca não abre o resultado |
| 8 | Estética e minimalismo | 3 | Composição calma; fontes 3× por entrega, garantia 3× no caminho, 11 marcas cobalto não clicáveis no painel do hub |
| 9 | Recuperação de erros | 3 | Compra volta à conversa; fonte ausente leva a Integrações; "Não encontrei esse dado" cobra 1 crédito e a aprovação falha em silêncio |
| 10 | Ajuda e documentação | 3 | Dica do campo por estado é boa; a Entrada lista "Orçamento do mês, Meta principal, Restrições", que o agente nunca pergunta |
| **Total** | | **25/40** | **Aceitável** |

## Especificidade do design
**A (design):** conteúdo autoral, moldura de categoria (grade de cartões + painel; chat padrão do AI Elements; ambos decisões do usuário, fora da nota). Autoral: preço no gesto, entrega que abre pelo dado no vocabulário de cada empresa, e a costura proposta → prévia do achado → faixa "sem decisão", onde estão o P0 e o P1.
**B (detector):** CLI com 0 achados principais e 4 avisos `design-system-font-size` (agents-screen.tsx:71 nome 15px, :73 categoria e custo 13px, deliverable.tsx:55 título 15px, agent-chat-screen.tsx:405 proposta 15px), todos falsos positivos: documentados no DESIGN.md, mas o detector só lê a escala do frontmatter. Overlay em 5 páginas (Chromium sem janela, sem overlay visível ao usuário): quase tudo falso positivo (título sr-only do Ctrl+K, transições do sidebar do shadcn, "nested-cards" em não-cartões, Sparkles aqua documentado). Verdadeiros pela regra: contêiner do catálogo com cartões de borda dentro (One Card Deep Rule), evidência a ~88 caracteres por linha em 13px, recomendação do achado a ~106.
**Conferido à parte:** o P0 reproduz; o polish tinha tirado a borda de 12 links outline (buttonVariants sem cn), corrigido no PR #11 (ae77934).

## Impressão geral
O polish limpou a superfície; a crítica desceu ao fluxo e achou o buraco que importa: perguntar antes de mover dinheiro mata a proposta. Maior oportunidade: a proposta ser um objeto da tela, com estado próprio, e não um detalhe da última mensagem.

## O que funciona
1. Preço antes de gastar em cada gesto (nome acessível com preço, dica do campo por estado, compra volta à mesma conversa com o saldo novo).
2. Proposta → prévia → faixa: foco no valor, recálculo a cada tecla, teto validado; Esc não perde a proposta; "Voltar à conversa" reabre tudo.
3. Evidência no vocabulário da empresa: dado antes das seções, "Consultou …" em chave → valor, Aurora em leads e CPL.

## Problemas prioritários
1. [P0] A proposta para de responder depois de qualquer mensagem (pergunta, ajuste, Gerar de novo): "Levar para a prévia" e "Recusar" visíveis e mortos. Causa: aprovação só vale na última mensagem (AI SDK) e respond.ts:115-117 só lê a última. Correção: aprovar vira ação da tela (prévia com o modelo do próprio cartão, resposta gravada nele); entrega nova marca a anterior como substituída. Comando: /impeccable harden
2. [P1] A decisão registrada não resolve o achado e a prévia esconde isso: estouro de R$ 66.300 × R$ 45.000; mover R$ 4.200 não muda o total mas registrar dá o achado como decidido; "Abrir a prévia" registra de novo (dois registros); Aurora promete prévia e termina em "Aprovada. Abrir Desempenho" sem registro. Correção: "Fechamento" na prévia do agente, estimativa com faixa, cartão "Decisão registrada · Ver no achado", rótulo com o destino real na Aurora; se a proposta encerra o achado é regra de produto. Comando: /impeccable clarify
3. [P2] Preço num gesto que não pode rodar: chips "· 8 créditos" ativos sem saldo ("Gerar plano" desabilitado); Aurora, Analista de e-commerce abre prometendo ler a loja com chips "· 5 créditos"; "Obrigado!" custa 1 para "Não encontrei esse dado". Correção: chip com motivo, agente sem fonte abre pelo fato e o cartão do hub mostra a fonte que falta, não cobrar resposta sem dado. Comando: /impeccable harden
4. [P2] Hub: lista e painel se desencontram (escolhido fora do filtro no painel, painel no vazio, sticky anulado pelo overflow-hidden, 9 cartões repetem o tipo na categoria). Correção: primeiro visível ao filtrar, sem painel no vazio, overflow-clip, categoria vira o problema resolvido nesses 9. Comando: /impeccable layout
5. [P2] Foco e anúncio na conversa: foco no body depois de Enter na sugestão, "Gerar plano", "Recusar" e Esc na prévia do ajuste; proposta com role="alert" (299 caracteres assertivos). Correção: foco no campo depois de enviar, região de status com uma frase, proposta como grupo rotulado, foco na alternativa depois de recusar, finalFocus na prévia do ajuste. Comando: /impeccable audit

## Personas
- Alex: Ctrl+K sem agentes; Enter na busca não abre; pergunta de 1 crédito sem o número pedido e aprovação morta logo depois.
- Sam: foco no body em 4 gestos; proposta como alerta; cartão do hub lido duas vezes.
- Jordan: pares de agentes que se confundem sem o problema no cartão; agente de loja na Aurora; "Cada pergunta custa 1" e "Obrigado!" também custa.

## Observações menores
- "Peça ao gestor de crm…" (minúsculas quebram a sigla).
- Ícone de cérebro no raciocínio (símbolo óbvio de IA).
- Saldo baixo e esgotado na mesma faixa neutra; DESIGN.md fala em borda âmbar.
- "Parar" deixa "Tenho uma proposta de ajuste:" solto.
- Celular: título da prévia no ✕; cabeçalho de 236px deixa 434px de leitura; recentes truncados sem o título inteiro.
- Depois de recusar, a única sugestão é "Quando revisar o resultado?", sem resultado.

## Perguntas para pensar
1. Uma proposta que não mexe no total do mês pode encerrar um achado de estouro do total?
2. Se toda mensagem custa 1, "Obrigado!" custa o mesmo que uma resposta com número; ajuste escrito custa 1 + 8 e pelo chip 8. Essa assimetria protege a confiança no preço?
3. Com a chamada contextual como acesso principal (PD-018), o hub precisa vender 21 papéis ou devia se organizar pelo problema?
