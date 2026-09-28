# Perguntas abertas

Só o que bloqueia ou altera experiência / escopo. Resposta → vira `PD-NNN` (ou entrada no Decision log, se for de uma tela só) e sai daqui.
Fechadas: Q1 → PD-006 · Q2 → PD-007 · Q3 → PD-008 · Q4 → PD-012 · Q5 → PD-039 · Q6 → PD-009 · Q7 → PD-010 · Q8 → PD-011 · Q9 → PD-013 · Q10 → PD-014 · Q11 → PD-015 · Q12 → PD-017 · Q13, Q14 → Decision log (04, 04.1) · Q15, Q16 → Decision log (05) · Q17 → PD-020 · Q18 → PD-022 confirmada · Q19 → PD-026 · Q20 → PD-027 · Q21 → PD-018 confirmada · Q22 → PD-028 · Q23 → PD-029 · Q24 → PD-030 · Q25 → PD-036 · Q26 → PD-037 · Q27 → PD-038 · Q28 → PD-040 · Q29 → PD-041 · Q30 → PD-042 · Q31, Q32, Q33 → PD-043 · Q34 B → PD-047 · Q35 A → PD-048 · Q36 A → PD-049 · Q37 A → PD-050 · Q38 B → PD-051 · Q39 A → PD-052 · Q40 A → PD-053 · Q41 B, Q42 B → PD-054 · Q43 B → PD-055 · Q44 A → PD-056 · Q45 A → nota no PD-044 · Q46 A, Q47 A → ADR-002 · Q48 A → PD-060 · Q49 A → ADR-002 (notas no PD-057 e PD-059) · Q50 A → PD-065 · Q51 A → PD-066 · Q52 A, Q53 A, Q66 A → PD-067 · Q54 A → PD-068 · Q55 A, Q56 A → PD-069 · Q57 A, Q58 A, Q59 A → PD-070 · Q60 C → PD-071 · Q61 A, Q62 A → PD-072 · Q63 A → PD-073 · Q64 A → nota no PD-058 · Q65 A → PD-074. Atualizado 2026-09-26.

Próxima numeração: Q72.

Q34–Q45 foram respondidas em 2026-09-23 com "pode decidir o melhor": as escolhas e o motivo de cada uma estão nas PDs acima. O que o PRD pede e a resposta deixou fora de propósito está em `decisions.md` › Conflitos (C26–C29).

Q46–Q49 (saída dos dados de exemplo) foram respondidas em 2026-09-24 com "pode decidir": valem as recomendações do `docs/adr/ADR-002-saida-dos-dados-de-exemplo.md`, onde estão as opções avaliadas, a estimativa de custo e o que precisa começar já.

Q50–Q66 (revisão do protótipo de 24/09, `docs/source/revisao-2026-09-24.md`) foram respondidas em 2026-09-26 com "A em todas, C na 12". A lista de agentes que ficam no Marketing OS (Q64 A) vem do colega do usuário; até lá o catálogo da PD-058 fica.

## Conteúdo do E-commerce (revisão de 24/09, itens 24–29) · 2026-09-28

Só a Norte tem loja; a Clínica Aurora segue com "nenhuma loja conectada" (PD-040).

```
Dashboards › E-commerce
[ Visão geral ]  Produtos  Clientes  Auditoria
Receita · Pedidos · Ticket médio · Conversão · Cliques no WhatsApp
Funil da loja  ▸ por categoria (Vestuário · Acessórios · Calçados)
```

- **Q67 · Onde entra o conteúdo novo.** A — sub-abas no E-commerce: Visão geral (a de hoje) · Produtos · Clientes · Auditoria. B — tudo numa página só, em seções. C — Clientes e Auditoria viram dashboards predefinidos à parte.
- **Q68 · Produtos (itens 25 e 27).** A — duas listas, mais vendidos e mais abandonados (foi ao carrinho e não comprou), e um bloco de estoque: produto esgotado com as visitas que teve enquanto estava sem estoque (GA4 + status da loja). O ERP fica para depois. B — só mais vendidos e abandonados; estoque espera o ERP. C — uma tabela única com colunas de abandono e estoque.
- **Q69 · Clientes / RFV (item 28).** A — da loja (pedidos por cliente): tamanho da base e crescimento, cinco grupos (Campeões · Fiéis · Novos · Em risco · Parados) e taxa de recompra. B — do CRM, quando houver. C — A agora, e o CRM completa quando for conectado.
- **Q70 · Auditoria da loja (item 29).** O produto não tem uma auditoria de campanhas pronta para servir de molde. A — lista de verificações (botão de WhatsApp presente e medido, banner quebrado, eventos do GA4, produto esgotado na vitrine) com Ok · Problema · Não medido, e cada problema vira achado em Achados. B — a mesma lista sem achados. C — a auditoria vira um agente do Marketing OS (gasta créditos).
- **Q71 · Cliques no WhatsApp (item 26).** A — evento do GA4 no botão; sem o evento, "não medido" e a Auditoria aponta o problema. B — só aparece quando medido.

