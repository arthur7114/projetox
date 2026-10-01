# Perguntas abertas

Só o que bloqueia ou altera experiência / escopo. Resposta → vira `PD-NNN` (ou entrada no Decision log, se for de uma tela só) e sai daqui.
Fechadas: Q1 → PD-006 · Q2 → PD-007 · Q3 → PD-008 · Q4 → PD-012 · Q5 → PD-039 · Q6 → PD-009 · Q7 → PD-010 · Q8 → PD-011 · Q9 → PD-013 · Q10 → PD-014 · Q11 → PD-015 · Q12 → PD-017 · Q13, Q14 → Decision log (04, 04.1) · Q15, Q16 → Decision log (05) · Q17 → PD-020 · Q18 → PD-022 confirmada · Q19 → PD-026 · Q20 → PD-027 · Q21 → PD-018 confirmada · Q22 → PD-028 · Q23 → PD-029 · Q24 → PD-030 · Q25 → PD-036 · Q26 → PD-037 · Q27 → PD-038 · Q28 → PD-040 · Q29 → PD-041 · Q30 → PD-042 · Q31, Q32, Q33 → PD-043 · Q34 B → PD-047 · Q35 A → PD-048 · Q36 A → PD-049 · Q37 A → PD-050 · Q38 B → PD-051 · Q39 A → PD-052 · Q40 A → PD-053 · Q41 B, Q42 B → PD-054 · Q43 B → PD-055 · Q44 A → PD-056 · Q45 A → nota no PD-044 · Q46 A, Q47 A → ADR-002 · Q48 A → PD-060 · Q49 A → ADR-002 (notas no PD-057 e PD-059) · Q50 A → PD-065 · Q51 A → PD-066 · Q52 A, Q53 A, Q66 A → PD-067 · Q54 A → PD-068 · Q55 A, Q56 A → PD-069 · Q57 A, Q58 A, Q59 A → PD-070 · Q60 C → PD-071 · Q61 A, Q62 A → PD-072 · Q63 A → PD-073 · Q64 A → nota no PD-058 · Q65 A → PD-074 · Q67 A, Q68 A, Q69 A, Q70 A, Q71 A → PD-075 · Q72 A → PD-078 · Q73 A → PD-079 · Q74 A → ADR-002 (Notas de implementação) · Q75 A → PD-080 · Q76 A, Q77 A, Q78 A → PD-081 (Q77 revista em 2026-10-01: de hora em hora, PD-082) · Q79 A, Q80 A, Q81 A, Q82 A, Q83 A → PD-083. Atualizado 2026-10-01.

Próxima numeração: Q89.

Q34–Q45 foram respondidas em 2026-09-23 com "pode decidir o melhor": as escolhas e o motivo de cada uma estão nas PDs acima. O que o PRD pede e a resposta deixou fora de propósito está em `decisions.md` › Conflitos (C26–C29).

Q46–Q49 (saída dos dados de exemplo) foram respondidas em 2026-09-24 com "pode decidir": valem as recomendações do `docs/adr/ADR-002-saida-dos-dados-de-exemplo.md`, onde estão as opções avaliadas, a estimativa de custo e o que precisa começar já.

Q50–Q66 (revisão do protótipo de 24/09, `docs/source/revisao-2026-09-24.md`) foram respondidas em 2026-09-26 com "A em todas, C na 12". A lista de agentes que ficam no Marketing OS (Q64 A) vem do colega do usuário; até lá o catálogo da PD-058 fica.

Q67–Q71 (conteúdo do E-commerce, itens 24–29 da revisão de 24/09) foram respondidas em 2026-09-28 com "A em todas": PD-075.

Q72–Q75 (fase 1 da saída dos dados de exemplo: gestão do espaço, login, e-mail e exemplos depois do login) foram respondidas em 2026-09-29 com "A em todas", junto com a validação dos contratos 20 a 20.3.

Q76–Q78 (fase 2: histórico, frequência e o evento que vira resultado) foram respondidas em 2026-09-30 com "A em todas": PD-081.

Q79–Q83 (fase 3: as telas da empresa real com a Meta Ads) foram respondidas em 2026-10-01 com "Pode decidir. Siga design patterns de mercado": A em todas, PD-083. O rascunho das telas está nos contratos 01, 02, 02.3, 04, 04.1 e 07 (Decision log).

Fora da lista, sem bloquear: o domínio do produto (ADR-002 › Notas), que a agenda e o login da Meta usam.

## Fase 4: a IA de verdade na empresa real (2026-10-01)

Pedido do usuário ("pode seguir para a fase 4"). ADR-002 › Ordem de trabalho põe aqui o Copiloto e os agentes no Mastra (ADR-001), o débito de créditos no servidor e a medição de custo (Q49 A); a PD-083 deixou para esta fase a leitura da IA no achado e o "O que mudou" do Início. Hoje, na empresa real, o Perguntar à IA diz que não há dado e o Marketing OS fica na lacuna. Rascunho:

```
PERGUNTAR À IA (05), empresa real com a Meta Ads: a tela de hoje, com o dado de verdade
┌ Perguntar à IA ─────────────────────────────────────────── Expandir ┐
│ Loja Teste · Meta Ads · Últimos 7 dias · Desempenho                  │
│ Você: por que o CPA subiu?                                           │
│ ✓ Consultou Meta Ads (Loja Teste Principal)                          │
│ ✓ Comparou 24–30 set com 17–23 set   ✓ Buscou metas e achados        │
│ DADO           CPA R$ 160 (+60%), CPM +60%, CTR 1,8% igual           │
│ INTERPRETAÇÃO  o custo subiu com o mesmo volume de compras           │
│ HIPÓTESE       leilão mais caro na Prospecção                        │
│ RECOMENDAÇÃO   revisar o orçamento da Prospecção                     │
│ fontes: Meta Ads · Loja Teste Principal · 24–30 set                  │
│ Conferir na campanha                                                 │
│ 1 crédito por resposta com dado · saldo 287                          │
│ Pergunte sobre a Loja Teste…                                      ↵  │
└──────────────────────────────────────────────────────────────────────┘
servidor: agente copiloto-growth no Mastra, com ferramentas que leem o banco da empresa (mídia por dia,
campanhas e conjuntos, metas, achados) com a sessão da pessoa; a resposta sai no formato que a tela já
desenha (data-answer), então a tela não muda

LEITURA DA IA NO ACHADO (04.1): um bloco abaixo da Detecção
┌ Leitura da IA ───────────────────────────────────────────────────────┐
│ INTERPRETAÇÃO  o CPM subiu 60% e o CTR ficou igual                    │
│ HIPÓTESE       mais concorrência no leilão; o criativo não piorou     │
│ RECOMENDAÇÃO   segurar o orçamento da Prospecção até o CPM voltar     │
│ escrita pela IA com o dado até 14:05 de 1 out · Perguntar sobre ele   │
└───────────────────────────────────────────────────────────────────────┘

INSIGHTS NO INÍCIO (01 · PD-068): Precisa de ação, Pode melhorar e Indo bem, como nos exemplos
┌ Insights · 5 ──────────────────────────────── leitura por IA ┐ ┌ Em acompanhamento ┐
│ Precisa de ação · 3   (os achados abertos, como hoje)        │ │                    │
│ Pode melhorar · 1                                            │ └────────────────────┘
│  ● Remarketing: CPA 37% menor com 38% do investimento        │
│    dado: CPA R$ 100 vs R$ 160 na Prospecção                  │
│ Indo bem · 1                                                 │
│  ✓ CTR estável em 1,8% com o investimento +30%               │
└──────────────────────────────────────────────────────────────┘

CRÉDITOS DE IA (12), empresa real: saldo, franquia do plano, usados no mês, consumo por funcionalidade,
pessoa e empresa, e o histórico, lidos do banco; o débito acontece no servidor, quando a resposta com
dado chega (PD-064)

MEDIÇÃO (Q49 A): cada chamada ao modelo grava modelo, tokens (entrada, cache, saída) e custo em US$; um
resumo por funcionalidade decide o custo em créditos antes do lançamento
```

### Q84 — O que entra na fase 4

```
A — Perguntar à IA, leitura da IA no achado, Insights do Início, créditos no servidor e a medição; os
    agentes do Marketing OS com dado real ficam para a fase 4b (pedem entregável e aprovação, e vários
    leem fontes que ainda não existem: GA4, loja)
B — tudo de uma vez, Marketing OS incluído
C — só o Perguntar à IA, os créditos e a medição
```

### Q85 — Modelo

```
A — Claude Opus 5.5 em tudo, no lugar do Opus 5 da Q49: mesma linha, 20% mais barato (US$ 4 de entrada e
    20 de saída por milhão de tokens, cache a 0,20); a resposta do Perguntar à IA sai por cerca de R$ 0,69
    na conta da Q49, sem o raciocínio do modelo, que a medição inclui; créditos só mudam depois da medição
B — Opus 5.5 nas leituras e nos agentes; Sonnet 5.5 no Perguntar à IA (cerca de R$ 0,36, cabe em 1 crédito)
C — manter o Opus 5
```

### Q86 — A IA que roda sozinha: leitura do achado e Insights do Início

```
A — roda sozinha e não gasta crédito da conta, como achado e relatório hoje (PD-057): uma leitura por
    achado de Precisa de ação quando ele abre, e os Insights uma vez por dia, depois da revisão da
    madrugada; o custo fica com a The Growth (cerca de R$ 30 por empresa por mês na estimativa) e entra
    na medição
B — sob demanda e com custo: "Ler com a IA" no achado e nos Insights, 1 crédito
C — sob demanda, sem crédito
```

### Q87 — Créditos na empresa real

```
A — saldo do espaço de trabalho no banco, com a franquia do plano (300 por mês, renova no dia 1) e as
    regras da PD-057 (custo antes, sem saldo não roda); "Comprar créditos" vira um pedido ao time da The
    Growth, que lança a recarga, até haver meio de pagamento
B — sem limite no piloto: mostra e registra o consumo, sem bloquear
C — franquia e compra com pagamento já (pede escolher um meio de pagamento)
```

### Q88 — Conversas do Perguntar à IA na empresa real

```
A — no banco, de quem perguntou, por empresa: só a pessoa vê e retoma, em qualquer aparelho
B — no banco, da empresa: a equipe toda vê as conversas
C — no navegador, como nos exemplos
```
