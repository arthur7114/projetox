# Perguntas abertas

Só o que bloqueia ou altera experiência / escopo. Resposta → vira `PD-NNN` (ou entrada no Decision log, se for de uma tela só) e sai daqui.
Fechadas: Q1 → PD-006 · Q2 → PD-007 · Q3 → PD-008 · Q4 → PD-012 · Q5 → PD-039 · Q6 → PD-009 · Q7 → PD-010 · Q8 → PD-011 · Q9 → PD-013 · Q10 → PD-014 · Q11 → PD-015 · Q12 → PD-017 · Q13, Q14 → Decision log (04, 04.1) · Q15, Q16 → Decision log (05) · Q17 → PD-020 · Q18 → PD-022 confirmada · Q19 → PD-026 · Q20 → PD-027 · Q21 → PD-018 confirmada · Q22 → PD-028 · Q23 → PD-029 · Q24 → PD-030 · Q25 → PD-036 · Q26 → PD-037 · Q27 → PD-038 · Q28 → PD-040 · Q29 → PD-041 · Q30 → PD-042 · Q31, Q32, Q33 → PD-043 · Q34 B → PD-047 · Q35 A → PD-048 · Q36 A → PD-049 · Q37 A → PD-050 · Q38 B → PD-051 · Q39 A → PD-052 · Q40 A → PD-053 · Q41 B, Q42 B → PD-054 · Q43 B → PD-055 · Q44 A → PD-056 · Q45 A → nota no PD-044 · Q46 A, Q47 A → ADR-002 · Q48 A → PD-060 · Q49 A → ADR-002 (notas no PD-057 e PD-059) · Q50 A → PD-065 · Q51 A → PD-066 · Q52 A, Q53 A, Q66 A → PD-067 · Q54 A → PD-068 · Q55 A, Q56 A → PD-069 · Q57 A, Q58 A, Q59 A → PD-070 · Q60 C → PD-071 · Q61 A, Q62 A → PD-072 · Q63 A → PD-073 · Q64 A → nota no PD-058 · Q65 A → PD-074 · Q67 A, Q68 A, Q69 A, Q70 A, Q71 A → PD-075 · Q72 A → PD-078 · Q73 A → PD-079 · Q74 A → ADR-002 (Notas de implementação) · Q75 A → PD-080 · Q76 A, Q77 A, Q78 A → PD-081 (Q77 revista em 2026-10-01: de hora em hora, PD-082) · Q79 A, Q80 A, Q81 A, Q82 A, Q83 A → PD-083 · Q84 A, Q85 A, Q86 A, Q87 A, Q88 A → PD-084. Atualizado 2026-10-01.

Próxima numeração: Q94.

Q34–Q45 foram respondidas em 2026-09-23 com "pode decidir o melhor": as escolhas e o motivo de cada uma estão nas PDs acima. O que o PRD pede e a resposta deixou fora de propósito está em `decisions.md` › Conflitos (C26–C29).

Q46–Q49 (saída dos dados de exemplo) foram respondidas em 2026-09-24 com "pode decidir": valem as recomendações do `docs/adr/ADR-002-saida-dos-dados-de-exemplo.md`, onde estão as opções avaliadas, a estimativa de custo e o que precisa começar já.

Q50–Q66 (revisão do protótipo de 24/09, `docs/source/revisao-2026-09-24.md`) foram respondidas em 2026-09-26 com "A em todas, C na 12". A lista de agentes que ficam no Marketing OS (Q64 A) vem do colega do usuário; até lá o catálogo da PD-058 fica.

Q67–Q71 (conteúdo do E-commerce, itens 24–29 da revisão de 24/09) foram respondidas em 2026-09-28 com "A em todas": PD-075.

Q72–Q75 (fase 1 da saída dos dados de exemplo: gestão do espaço, login, e-mail e exemplos depois do login) foram respondidas em 2026-09-29 com "A em todas", junto com a validação dos contratos 20 a 20.3.

Q76–Q78 (fase 2: histórico, frequência e o evento que vira resultado) foram respondidas em 2026-09-30 com "A em todas": PD-081.

Q79–Q83 (fase 3: as telas da empresa real com a Meta Ads) foram respondidas em 2026-10-01 com "Pode decidir. Siga design patterns de mercado": A em todas, PD-083. O rascunho das telas está nos contratos 01, 02, 02.3, 04, 04.1 e 07 (Decision log).

Fora da lista, sem bloquear: o domínio do produto (ADR-002 › Notas), que a agenda e o login da Meta usam.

Q84–Q88 (fase 4: a IA de verdade na empresa real) foram respondidas em 2026-10-01 com "A em todas": PD-084. O rascunho das telas está nos contratos 01, 04.1, 05 e 12 (Decision log).


## Fase 4b: os agentes do Marketing OS com dado real (2026-10-01)

Pedido do usuário ("pode seguir para a fase 4b"). Hoje, na empresa real, o Marketing OS fica na lacuna de fonte; nos
exemplos, os 21 agentes (PD-058) respondem por roteiro. A fase 4b põe os agentes no Mastra como o Copiloto (PD-084):
um agente por conversa, com as instruções do catálogo e ferramentas que leem o banco com a sessão da pessoa, a entrega
cobrada no servidor quando chega (PD-057 · PD-061 · PD-063) e a ação só com confirmação. A lista menor do colega do
usuário (Q64 A) ainda não chegou. Rascunho:

```
MARKETING OS (06), empresa real com a Meta Ads
┌ Marketing OS ─────────────────────────────────────────── Saldo: 299 créditos ┐
│ Buscar agente…   Tipo ▾  Área ▾                                               │
│ Copilotos                                                                     │
│  Analista de mídia paga          Análise · 8 créditos                         │
│  Analista de criativos           Análise · 5 créditos                         │
│  Analista de funil               precisa de GA4                               │
│  Especialista em rastreamento    precisa de GA4                               │
│  Analista de e-commerce          precisa de loja (adicional)                  │
│  Gestor de CRM                   modelo sem número: precisa de CRM (adicional)│
│ Apresentações · Imagens e design  (os de sempre, com o dado da Meta Ads)      │
└───────────────────────────────────────────────────────────────────────────────┘

CONVERSA COM O AGENTE (06.1)
Você: Onde estou desperdiçando orçamento?
Vou comparar investimento e CPA por campanha contra as metas do mês.
[Gerar análise · 8 créditos]  Saldo: 299.
Consultou Meta Ads, metas e achados ▾
┌ Análise de mídia · out ─────────────────────────────── Salvar · Exportar texto ┐
│ DADO  Prospecção R$ 1.120 com CPA R$ 160; Remarketing R$ 700 com CPA R$ 100     │
│ INTERPRETAÇÃO · HIPÓTESE · seções (ou slides, ou peças)                        │
└────────────────────────────────────────────────────────────────────────────────┘
┌ Mover R$ 30 por dia da Prospecção para o Remarketing ───────────┐
│ Estimativa: CPA da conta de R$ 130 para R$ 118                   │
│ [Registrar como decisão]  [Recusar]                              │
└──────────────────────────────────────────────────────────────────┘
Pergunte sobre a entrega…   cada resposta com dado custa 1 crédito e não refaz a entrega
```

### Q89 — Quais agentes rodam com dado real

```
A — os 17 que a Meta Ads sustenta (mídia, criativos, campanhas, Growth, oferta, conteúdo, textos, relatório, as 5
    apresentações e os 4 de imagens e design); funil e rastreamento dizem "precisa de GA4", e-commerce "precisa de
    loja", CRM entrega o modelo sem número; a sincronização passa a trazer também o texto dos anúncios (título, texto
    e chamada), que os de criativos e variações leem
B — só os 5 da PD-039 (mídia, criativos, funil, textos, rastreamento) até a lista do colega (Q64 A)
C — esperar a lista do colega
```

### Q90 — A ação que o agente propõe (mover orçamento)

```
A — o cartão fica; confirmar registra a decisão no achado de origem (ou num achado de orçamento) com a proposta, e
    nada é aplicado na Meta Ads (a conexão só lê · ads_read)
B — sem proposta de ação na fase 4b
```

### Q91 — Conversas e entregáveis

```
A — no banco, de quem conversou, por empresa (como a Q88); Salvar e Exportar texto ficam; Relatório espera os
    Relatórios lerem dado real
B — no banco, da empresa: a equipe toda vê as conversas e os entregáveis
C — no navegador, como nos exemplos
```

### Q92 — O contexto da empresa que os agentes leem (oferta, público, voz)

```
A — a aba Contexto da empresa entra nas Configurações da empresa real (segmento, site, descrição, público, ofertas,
    canais e objetivos, no banco); os agentes leem e, sem ela, perguntam na conversa
B — os agentes perguntam na conversa a cada vez
```

### Q93 — Imagens e design

```
A — composições como hoje: formato, título, apoio e chamada, desenhadas na tela, sem gerar imagem
B — gerar a imagem de verdade com um modelo de imagem (outro fornecedor, custo próprio)
```
