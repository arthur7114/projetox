# Perguntas abertas

Só o que bloqueia ou altera experiência / escopo. Resposta → vira `PD-NNN` (ou entrada no Decision log, se for de uma tela só) e sai daqui.
Fechadas: Q1 → PD-006 · Q2 → PD-007 · Q3 → PD-008 · Q4 → PD-012 · Q5 → PD-039 · Q6 → PD-009 · Q7 → PD-010 · Q8 → PD-011 · Q9 → PD-013 · Q10 → PD-014 · Q11 → PD-015 · Q12 → PD-017 · Q13, Q14 → Decision log (04, 04.1) · Q15, Q16 → Decision log (05) · Q17 → PD-020 · Q18 → PD-022 confirmada · Q19 → PD-026 · Q20 → PD-027 · Q21 → PD-018 confirmada · Q22 → PD-028 · Q23 → PD-029 · Q24 → PD-030 · Q25 → PD-036 · Q26 → PD-037 · Q27 → PD-038 · Q28 → PD-040 · Q29 → PD-041 · Q30 → PD-042 · Q31, Q32, Q33 → PD-043 · Q34 B → PD-047 · Q35 A → PD-048 · Q36 A → PD-049 · Q37 A → PD-050 · Q38 B → PD-051 · Q39 A → PD-052 · Q40 A → PD-053 · Q41 B, Q42 B → PD-054 · Q43 B → PD-055 · Q44 A → PD-056 · Q45 A → nota no PD-044 · Q46 A, Q47 A → ADR-002 · Q48 A → PD-060 · Q49 A → ADR-002 (notas no PD-057 e PD-059) · Q50 A → PD-065 · Q51 A → PD-066 · Q52 A, Q53 A, Q66 A → PD-067 · Q54 A → PD-068 · Q55 A, Q56 A → PD-069 · Q57 A, Q58 A, Q59 A → PD-070 · Q60 C → PD-071 · Q61 A, Q62 A → PD-072 · Q63 A → PD-073 · Q64 A → nota no PD-058 · Q65 A → PD-074 · Q67 A, Q68 A, Q69 A, Q70 A, Q71 A → PD-075 · Q72 A → PD-078 · Q73 A → PD-079 · Q74 A → ADR-002 (Notas de implementação) · Q75 A → PD-080 · Q76 A, Q77 A, Q78 A → PD-081 (Q77 revista em 2026-10-01: de hora em hora, PD-082). Atualizado 2026-10-01.

Próxima numeração: Q84.

Q34–Q45 foram respondidas em 2026-09-23 com "pode decidir o melhor": as escolhas e o motivo de cada uma estão nas PDs acima. O que o PRD pede e a resposta deixou fora de propósito está em `decisions.md` › Conflitos (C26–C29).

Q46–Q49 (saída dos dados de exemplo) foram respondidas em 2026-09-24 com "pode decidir": valem as recomendações do `docs/adr/ADR-002-saida-dos-dados-de-exemplo.md`, onde estão as opções avaliadas, a estimativa de custo e o que precisa começar já.

Q50–Q66 (revisão do protótipo de 24/09, `docs/source/revisao-2026-09-24.md`) foram respondidas em 2026-09-26 com "A em todas, C na 12". A lista de agentes que ficam no Marketing OS (Q64 A) vem do colega do usuário; até lá o catálogo da PD-058 fica.

Q67–Q71 (conteúdo do E-commerce, itens 24–29 da revisão de 24/09) foram respondidas em 2026-09-28 com "A em todas": PD-075.

Q72–Q75 (fase 1 da saída dos dados de exemplo: gestão do espaço, login, e-mail e exemplos depois do login) foram respondidas em 2026-09-29 com "A em todas", junto com a validação dos contratos 20 a 20.3.

Q76–Q78 (fase 2: histórico, frequência e o evento que vira resultado) foram respondidas em 2026-09-30 com "A em todas": PD-081.

## Fase 3: telas da empresa real com a Meta Ads (2026-10-01)

Banco e API de leitura prontos (`midia_dias_da_empresa` · `midia_por_entidade` · `GET /api/empresas/:id/midia`). As
quatro telas leem hoje os mocks com texto pronto e período fixo; na empresa real elas ganham versões próprias, como
Integrações e Configurações (PD-080), sobre os mesmos componentes. Rascunho, com o vocabulário de quem vende (quem
capta: Leads · CPL · CTR · CPM no lugar de Conversões · CPA · ROAS):

```
INÍCIO
┌ Início ──────────────────────────────────────── 1–24 out ▾ · vs período anterior ▾ ┐
│ Conversões: 310 de 400 no dia 24. No ritmo atual, 400 no fim do mês. 2 achados precisam de ação. │
│ ┏━ CONVERSÕES ━━━━━━━━━━━━━━━━━━━━━━┓  ┌ CPA ─────────┐ ┌ ROAS ────────┐            │
│ ┃ 310  +12%          R$ 39,70 CPA   ┃  │ R$ 39,70     │ │ 3,2x  sem meta│            │
│ ┃ 78% da meta de 400 · dia 24 de 31 ┃  ├ Investimento ┤ ├ CTR ─────────┤            │
│ ┃ ~~~ acumulado do mês ~~~ ┄ ritmo  ┃  │ R$ 12.300    │ │ 1,4%         │            │
│ ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛  └──────────────┘ └──────────────┘            │
│ ┌ Precisa de ação · 2 ─────────── Ver todos ┐  ┌ Em acompanhamento · 1 ──────────┐ │
│ │ Alta   Prospecção · CPA +38% em 7 dias    │  │ CPA da Prospecção · verificar … │ │
│ └───────────────────────────────────────────┘  └──────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────────────────┘

DESEMPENHO
┌ Desempenho ─ Meta Ads · Loja Teste Principal · atualizada até 14:05 ───────────────┐
│ [Investimento] [Conversões] [CPA] [ROAS] [CTR] [CPM]      valor · Δ · status da meta │
│ ┌ por dia: Investimento · Conversões · CPA · ROAS        ── atual  ┄ anterior ─────┐ │
│ └─────────────────────────────────────────────────────────────────────────────────┘ │
│ Campanha          Status  Investimento  Conversões  CPA     ROAS   CTR     ⚠        │
│ ▸ Prospecção      Ativa   R$ 8.100      190         R$ 42   3,0x   1,3%    ⚠        │
│   ▸ Interesses    conjunto                                                          │
│       Vídeo 1     anúncio                                                           │
│ Total                     R$ 12.300     310         R$ 39   3,2x   1,4%             │
└────────────────────────────────────────────────────────────────────────────────────┘
campanha → detalhe: status · objetivo · orçamento por dia · métricas · gráfico · conjuntos → anúncios · achados dela

METAS
┌ Metas ─ 2 de 3 no alvo · atualizada até 14:05 ───────────────────────── [Nova meta] ┐
│ Métrica      Alvo        Atual       Distância                Status               │
│ Orçamento    R$ 15.000   R$ 12.300   projeção R$ 15.900       acima do ritmo       │
│ Conversões   400         310         projeção 400             no ritmo             │
│ CPA          R$ 45       R$ 39,70    −R$ 5,30                 dentro do teto       │
│ Sem meta · 1  ROAS 3,2x hoje · sugestão 3,4x pelo seu histórico (setembro) [Usar]   │
│ Regras de detecção   Variação [on] · Orçamento [on] · Metas [on] · Dados [on]       │
└────────────────────────────────────────────────────────────────────────────────────┘

ACHADOS
┌ Achados ─ 2 abertos · 1 alta ──────────────────────────────────────────────────────┐
│ Precisa de ação                                                                    │
│  Alta   CPA +38% na Prospecção          Meta Ads · desde 28 set · dado: R$ 58 vs R$ 42 │
│  Média  Investimento 22% acima do ritmo do orçamento                               │
│ Para saber                                                                         │
│  Info   Conversões +24% no Remarketing                                             │
└────────────────────────────────────────────────────────────────────────────────────┘
detalhe: detecção (regra · valor vs limite · 14 dias · conta · período) · dado · Investigar → Desempenho
         · Adiar 7 dias · Resolver · Registrar decisão
```

### Q79 — O Início da empresa real, só com a Meta Ads

```
A — um painel só da mídia (o rascunho): destaque do resultado do mês e 4 cartões, sem as abas de visão até haver
    GA4, loja ou CRM
B — as abas de sempre (Geração de demanda · Marketing · E-commerce · Vendas), com as visões sem fonte na lacuna
```

### Q80 — A IA nos achados e no "O que mudou"

```
A — fica para a fase 4 (IA de verdade): o achado mostra detecção e dado; o Início sai sem "O que mudou"
B — texto pronto por regra já agora, sem IA ("CPA subiu porque o CPM subiu 30%")
```

### Q81 — Quem cria e edita metas e liga ou desliga regras na empresa real

```
A — Administrador e Membro
B — só o Administrador; o Membro vê
```

### Q82 — Quais regras de detecção entram na fase 3

```
A — as que a Meta Ads sustenta: variação 7 dias vs 7 (D1 · D2 · D3), orçamento (B1 · B2), metas (G1 · G2 · G3) e
    qualidade do dado (Q1 · Q2 · Q3); as de e-commerce esperam a loja
B — começar só com variação e orçamento
```

### Q83 — O Desempenho da empresa real

```
A — o rascunho: métricas, gráfico por dia, campanhas → conjuntos → anúncios, filtro por status e o detalhe da
    campanha; sem preset, sem dimensão Plataforma (uma fonte só)
B — o Desempenho inteiro dos exemplos (presets, dimensões, filtros), mesmo com uma fonte
```
