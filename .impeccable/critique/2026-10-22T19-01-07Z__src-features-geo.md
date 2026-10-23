---
target: Monitor de GEO/AEO (/geo e /geo/perguntas)
total_score: 18
max_score: 40
na_heuristics: 
p0_count: 1
p1_count: 3
target_identity: "file:C:\\Users\\kbrit\\Documents\\The Growth\\projetox\\src\\features\\geo"
timestamp: 2026-10-22T19-01-07Z
slug: src-features-geo
---
# Critique: Monitor de GEO/AEO (/geo e /geo/perguntas), 2026-10-22

Method: dual-agent (A: design review isolado · B: detector + navegador). Nota: o relatório de B chegou ao contexto principal antes do de A; A rodou isolado e não viu B.

## Nota de saúde: 18/40 (Ruim)
| # | Heurística | Nota | Problema |
|---|---|---|---|
| 1 | Status do sistema | 1 | Falha da coleta aparece duas vezes e se contradiz ("não trouxe respostas" + "Nenhuma coleta ainda"); salvamentos de switch/checkbox/agenda silenciosos |
| 2 | Linguagem do mundo real | 2 | "GEO/AEO", "participação de voz", "p.p." sem explicação; o assistente diz "Prompts de IA", o módulo diz "Perguntas" |
| 3 | Controle e liberdade | 2 | Excluir pergunta, tema e concorrente sem Desfazer (contra DESIGN.md › Row actions) |
| 4 | Consistência | 2 | Seletor global de período em módulo por coleta; /geo/perguntas sem CabecalhoDaPagina; lista de concorrentes separada do Mercado |
| 5 | Prevenção de erro | 1 | Rodar agora habilitado com a fonte quebrada (40104); nada avisa marca sem domínio e 0 concorrentes |
| 6 | Reconhecer em vez de lembrar | 2 | "25 de 500 ligadas no espaço de trabalho" ao lado das 10 da empresa |
| 7 | Flexibilidade | 2 | Sem ação em lote, busca, histórico de coletas ou exportação; menu com 8 "Mover para" |
| 8 | Estética e minimalismo | 3 | Calmo e no sistema; frases que explicam o produto (perguntas-screen.tsx:79 e :526) |
| 9 | Recuperação de erro | 1 | "não trouxe respostas" sem causa, dono nem próximo passo; `rodada.erro` nunca é lido |
| 10 | Ajuda | 2 | Dicas pontuais; nenhuma explicação de presença vs participação |

## Especificidade
O painel com dados é autoral (presença em Poppins, barra de participação, cartão por IA com logotipo, célula que abre a resposta real com a marca destacada). /geo/perguntas é CRUD genérico copiado do Ubersuggest em três painéis iguais. O maior problema não é visual: o módulo é uma ilha (nada no Início, no sino, nos Relatórios, Dashboards ou Agentes; `widgets.ts` sem uso).
Detector: 0 achados em src/features/geo, configuracao-pendente.tsx e etapas-do-projeto.tsx (também com --no-config). Overlay bloqueado pelo navegador (ERR_BLOCKED_BY_CLIENT). Medição: contraste ok; switches das perguntas 24x14 px; temas cortados sem title em 390 px.

## Problemas prioritários
- [P0] A coleta que falhou parece erro da pessoa, se contradiz e convida a tentar de novo. Única rodada (21/10): 40/40 respostas com DataForSEO 40104 (conta não verificada). geo-screen.tsx:299-306 + 336-343; Rodar agora não bloqueia (130-148). Fix: erro com dono, estado "parado do nosso lado", bloquear Rodar agora, sino, nunca "Nenhuma coleta ainda" depois de uma coleta.
- [P1] Marca e concorrentes desligados do dossiê e do Mercado: "Fronte, sem domínio" na Grand Design e "0 de 10 concorrentes" tornam participação e "seu site como fonte" vazios. Fix: marca e domínio do dossiê, concorrentes do Mercado, aviso de prontidão.
- [P1] GEO é ilha: sem achado no Início, sem sino, sem peça em Relatórios/Dashboards, recomendações terminam num link genérico para um agente sem contexto. Fix: achado semanal, peças, "Fazer com agente" com contexto, Metas.
- [P1] /geo/perguntas: três painéis iguais, sem hierarquia de tarefa, escritas silenciosas e sem desfazer; contador do espaço; menu com 8 "Mover para"; no celular o toque no tema parece não fazer nada. Fix: resultado e gestão na mesma lista, configurar em gaveta, StatusNote com Desfazer.
- [P2] Período global "1–22 out vs período anterior" num módulo por coleta. Fix: seletor de coleta.
- [P2] O "o que fazer" está no fim, depois de uma tabela de 25 x 4. Fix: 3 ações logo após os números.

## Personas
- Jordan: "GEO/AEO" nunca definido; depois de configurar, vê falha sem motivo e aperta Rodar agora, que falha ou bloqueia por 24 h.
- Alex: sem lote, busca, histórico, exportação; Rodar agora uma vez a cada 24 h.
- Sam: aria-label do switch alterna entre "Ligar"/"Desligar"; salvamentos não anunciados; último checkbox de IA desabilitado sem motivo; tema com aria-current em botão comum.
- Gestor de marketing de PME: não abre /geo toda semana; precisa do sinal no Início e no relatório para o dono; concorrentes do Mercado não estão aqui.

## Observações menores
Placeholder "Escale, Escale Biz" parece marca real; "Visão geral do Google" não é o nome em pt-BR do recurso; "Nenhuma marca" vs "Não aparece" sem explicação; aviso âmbar improvisado (geo-screen.tsx:302); placeholder cortado no celular.

## Perguntas
- /geo/perguntas precisa ser uma tela, ou é uma lista de prontidão na primeira visita e uma gaveta depois?
- Por que o GEO tem a própria lista de concorrentes?
- E se a unidade do GEO for "o que mudou nesta semana", entregue no Início, com /geo como lugar de investigar?
- Se a DataForSEO falha, a pessoa deveria ver um estado de alerta por algo que só a The Growth resolve?
