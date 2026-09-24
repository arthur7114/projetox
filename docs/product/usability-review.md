# Análise de usabilidade

Rodada: 2026-09-22 · protótipo navegável (seed Norte, dados até 19 Set; Clínica Aurora entra com a U17). Decisões da rodada: PD-036 · PD-037 · PD-038 · PD-040 · PD-041 · PD-042.
Pergunta da rodada: **cada job (`jobs-to-be-done.md`) termina, com números em que dá para confiar, mesmo sendo mock?**
As critiques anteriores (`.impeccable/critique/`, 29/40) cobriram heurísticas tela a tela. Esta rodada olha a **jornada inteira** e a **coerência do dado entre telas**.
Rodada seguinte: com usuários de fora, nas mesmas jornadas (`user-testing.md`). O que travar lá entra aqui com U-id novo.

## Método

```
1 percorrer cada jornada (journeys.md) no navegador, 1440 e 390px, como G (gestor) · D (diretoria) · A (agência)
2 em cada passo: o que a pessoa quer, o que a tela oferece, onde o caminho acaba ou mente
3 cruzar o mesmo número em telas diferentes (Início × Achado × Produto × Perguntar à IA × Relatório)
4 gravidade:  P0 quebra confiança ou o job · P1 o job termina com esforço ou beco · P2 realismo · P3 detalhe
```

## Placar por jornada

| Jornada | Job | Antes | Agora | O que mudou |
|---|---|---|---|---|
| J1 Rotina da manhã | T1 | ✓ | ✓ | "O que mudou" sem falso alarme (U9); orçamento "acima do ritmo" com achado B1 (U14 · PD-038) |
| J2 Detectar → decidir → verificar | T2–T5 | ⚠ só com ajuste de orçamento | ✓ | decisão em qualquer achado, critério de verificação, agente com volta (U4–U7) |
| J3 Mídia × loja | T3 | ✗ funil contradizia o achado · IA falava de outro produto | ✓ | funil vs período anterior, IA da entidade (U1 · U8) |
| J4 Primeiro valor | T9 T10 | ✓ | ✓ | conectar em 3 passos com escolha de conta; conta nova em primeira sincronização (U18 · PD-043) |
| J5 Produzir | T6 | ⚠ beco depois do resultado | ✓ | "Levar ao achado" (U6 · U19) |
| J6 Prestar contas | T7 | ⚠ relatório genérico | ✓ | fila real, decisões, escopo da origem (U12 · U13) |
| J7 Delegar a vigilância | T8 | ✗ entrega ilegível | ✓ | leitura abre (U10); entrega no aplicativo chega ao sino (U11 · PD-037) |
| J8 Aprender e aplicar | T11 | ⚠ | ✓ | formação → aula no player → certificado (U16 · PD-035) |
| J9 Gerir vários clientes | T12 | ✗ | ✓ | segunda empresa sem loja, seletor com resumo, estado por empresa (U17 · PD-040..042) |

## O que já funciona bem (não mexer)

- Início lido em segundos: frase executiva por visão, hero, 4 metas com status e distância ao alvo.
- Honestidade da interface: prévia diz que nada vai à plataforma; período e fonte fora do ar viram faixa, não número velho (PD-030 · PD-033).
- Prévia calculada do valor digitado, com investimento (conta) separado do efeito (projeção) — PD-034.
- Uma fila de triagem para todas as telas; teclado e foco tratados (PD-025).

## Achados

| # | Gravidade | Job | O que acontecia (evidência) | Correção | Status |
|---|---|---|---|---|---|
| U1 | P0 | T3 | Perguntar à IA respondia sobre **outra entidade**: na Bolsa Tote Couro devolvia o funil do Vestido Midi Linho; na Busca \| Marca e Genérico (CPL **−7%**) "por que o CPL subiu?" respondia com o Lookalike 1% da Meta; qualquer achado recebia a regra G2 de CPL. | contexto com entidade explícita; resposta montada do seed da campanha / produto / achado e do estado vivo; premissa falsa é corrigida ("o CPL não subiu: caiu 7%"); sugestões pela entidade | ✓ feito |
| U2 | P1 | T3 | Conversa nova não entrava em "Conversas" (contrato 05: threads salvas por empresa). | a primeira pergunta cria a conversa na lista | ✓ feito |
| U3 | P2 | T3 | Ações da resposta sem contexto ("Agente: Criativo" → Agentes vazio; "Ver conexões" → Configurações, que perdeu Conexões na PD-028); fonte "detection-rules.md" (nome de arquivo) na interface; "Consultando Meta Ads…" para pergunta sobre a loja. | links com entidade e achado; Integrações; fonte = plataforma · conta · janela; status nomeia a fonte consultada | ✓ feito |
| U4 | P1 | T4 | Só achado com ajuste (orçamento · pausa) chegava a "decidido". O de maior severidade (CVR do Vestido, fricção no pagamento) só podia ser ignorado, adiado ou resolvido. | Status ▾ › **Registrar decisão…** em todo achado com recomendação (PD-031 ampliada) | ✓ feito |
| U5 | P1 | T5 | "Verificar em 26 Set" sem dizer o quê: nada definia sucesso. | critério saído da regra ("CPL de 7 dias ≤ R$ 52 · hoje R$ 58"); painel Acompanhamento com Resolver agora · Reabrir; critério no Início | ✓ feito |
| U6 | P1 | T6 | Achado → Agente → resultado → fim: o agente não sabia de onde vinha e o resultado não voltava. | `?achado=` na execução, objetivo pré-selecionado, "Levar ao achado" grava no histórico e o achado pede a decisão | ✓ feito |
| U7 | P2 | T2 | Rail de Inteligência da campanha/produto lia um snapshot: CPL "alta" no rail × "média" no Início e Achados; decisão registrada seguia como aberta. | rail lê a fila de triagem (severidade e status únicos) | ✓ feito |
| U8 | P0 | T3 | Achado ALTA "pagamento −45%" → Investigar → funil do produto dizia "nenhuma abaixo da média do e-commerce". O funil só comparava com a loja; a detecção compara com o período anterior. | funil com cada etapa vs período anterior e vs loja; destaque = maior queda vs anterior; o mesmo diagnóstico no Perguntar à IA, no agente e no relatório | ✓ feito |
| U9 | P2 | T10 | "O que mudou" abria com alerta vermelho "Nuvemshop está desconectada" — nenhuma leitura do bloco usa Nuvemshop. Alarme falso ensina a ignorar alarme. | só as fontes de que cada leitura depende | ✓ feito |
| U10 | P1 | T8 | Histórico de rotina era uma linha e não abria; "Executar agora" gravava "resultado salvo no espaço de trabalho" sem resultado. | Abrir → leitura entregue (motor do Perguntar à IA); executar agora gera leitura com o estado vivo; execuções anteriores à sessão dizem que guardam só o resumo | ✓ feito |
| U11 | P1 | T2 T8 | Rotinas entregam "Notificação no aplicativo", Configurações liga/desliga notificação no aplicativo, v1-scope tem "alertas in-app" — e não existe lugar no aplicativo onde a notificação chega. | sino no header com achados, leituras de rotina, relatórios prontos e erro de integração; preferências de Configurações passam a valer (Q26 A → PD-037) | ✓ feito |
| U12 | P2 | T7 | Seção "Precisa de ação" do relatório listava as 3 piores campanhas por CPL, não a fila; "Próximas ações" era texto fixo; decisões não apareciam. | fila viva por domínio; Próximas ações = decisões com critério e data | ✓ feito |
| U13 | P2 | T7 | "Relatório" numa campanha criava relatório com o nome dela e o corpo da empresa inteira. | relatório guarda a entidade de origem; corpo, KPIs, níveis, funil e fila só dela; "usar a empresa toda" no passo 1 | ✓ feito |
| U14 | P1 | T1 T2 | Seed de orçamento incoerente: Investimento R$ 42 mil de R$ 45 mil no dia 19 de 30 (projeção ≈ R$ 66 mil, +47%) é "acima do ritmo" no Início, sem achado B1; e a oportunidade B2 do Google ("62% do previsto" no dia 19 = no ritmo) não passa na própria regra (< 80% do esperado). Um gestor percebe. | o estouro é a história: achado B1 alta, metas de orçamento por plataforma (Meta R$ 9 mil · Google R$ 36 mil), B2 em 79% do ritmo, prévia com fechamento do mês, fila por severidade × recência (Q27 A → PD-038) | ✓ feito |
| U15 | P1 | T5 | Recarregar a página apaga decisões, metas, relatórios, rotinas e conversas, sem aviso (memória de sessão, PD-021). Numa sessão de validação, um F5 desfaz o teste. | estado guardado neste navegador + "Restaurar dados de exemplo" em Configurações (Q25 A → PD-036) | ✓ feito |
| U16 | P2 | T11 | "Continuar" uma formação só soma a contagem; a aula não existe. | formação (09.1) e aula no player (09.2) com progresso por aula e certificado (PD-035, branch padrão); o progresso fica guardado no navegador (PD-036) | ✓ feito |
| U17 | P2 | T12 | Seletor de Empresa com uma opção: o job da agência não é demonstrável. | Clínica Aurora (lead, sem loja) como segunda empresa · seletor com "precisa de ação · metas fora" por empresa · tudo por empresa, Aprender por pessoa (Q28 A · Q29 B · Q30 A → PD-040..042) | ✓ feito |
| U18 | P2 | T10 | "Conectar" é instantâneo, sem autorizar nem escolher conta (v1-scope: OAuth + seleção de contas). | diálogo Autorizar · Escolher conta · Sincronizar em Integrações, configuração inicial e "Conectar X" das telas · uma conta por fonte, "Trocar conta" · conta nova fica em primeira sincronização e as telas dizem isso (Q31 A · Q32 A · Q33 A → PD-043) | ✓ feito |
| U19 | P2 | T6 | Agente de página de destino dizia "a maior perda está entre carrinho e pagamento" para qualquer produto; na Bolsa Tote a queda é antes do carrinho. | usa o diagnóstico do funil; hipóteses por etapa | ✓ feito |
| U20 | P3 | — | Seed com inglês na recomendação da Bolsa Tote ("landing", "Agent Landing Page"), contra PD-023. | texto em pt-BR | ✓ feito |

## Decididas (2026-09-22)

```
U15 · Q25 A → PD-036   o protótipo guarda a sessão no navegador · "Restaurar dados de exemplo" em Configurações
U11 · Q26 A → PD-037   sino no header · achados · leituras de rotina · relatórios prontos · erro de integração
U14 · Q27 A → PD-038   o estouro do orçamento é a história · achado B1 · B2 recalibrado · prévia com fechamento do mês
U17 · Q28 A → PD-040   Clínica Aurora: lead, sem loja · o que depende de receita ou loja sai da tela
U17 · Q29 B → PD-041   seletor de empresa com "precisa de ação · metas fora" · sem tela de carteira
U17 · Q30 A → PD-042   tudo é da empresa, Aprender é da pessoa · a troca fica no mesmo módulo
U18 · Q31 A · Q32 A · Q33 A → PD-043   conectar em 3 passos · uma conta por fonte · primeira sincronização sem fingir dado (2026-09-23)
```

Menu (2026-09-23, decisão do usuário → PD-044): o menu passa a ser o do print do PRD. Efeito nas jornadas: Achados e Desempenho saem do menu mas seguem a um clique (Início › Ver todos · Dashboards › Marketing), com o caminho de volta no topo; CRM · Ferramentas · Serviços aparecem "em breve" e dizem o que usar hoje.

## LATER

Busca de entidades na paleta (campanha · produto · achado).
