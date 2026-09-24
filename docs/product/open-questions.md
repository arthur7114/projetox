# Perguntas abertas

Só o que bloqueia ou altera experiência / escopo. Resposta → vira `PD-NNN` (ou entrada no Decision log, se for de uma tela só) e sai daqui.
Fechadas: Q1 → PD-006 · Q2 → PD-007 · Q3 → PD-008 · Q4 → PD-012 · Q5 → PD-039 · Q6 → PD-009 · Q7 → PD-010 · Q8 → PD-011 · Q9 → PD-013 · Q10 → PD-014 · Q11 → PD-015 · Q12 → PD-017 · Q13, Q14 → Decision log (04, 04.1) · Q15, Q16 → Decision log (05) · Q17 → PD-020 · Q18 → PD-022 confirmada · Q19 → PD-026 · Q20 → PD-027 · Q21 → PD-018 confirmada · Q22 → PD-028 · Q23 → PD-029 · Q24 → PD-030 · Q25 → PD-036 · Q26 → PD-037 · Q27 → PD-038 · Q28 → PD-040 · Q29 → PD-041 · Q30 → PD-042 · Q31, Q32, Q33 → PD-043 · Q34 B → PD-047 · Q35 A → PD-048 · Q36 A → PD-049 · Q37 A → PD-050 · Q38 B → PD-051 · Q39 A → PD-052 · Q40 A → PD-053 · Q41 B, Q42 B → PD-054 · Q43 B → PD-055 · Q44 A → PD-056 · Q45 A → nota no PD-044. Atualizado 2026-09-24.

Próxima numeração: Q50.

Q34–Q45 foram respondidas em 2026-09-23 com "pode decidir o melhor": as escolhas e o motivo de cada uma estão nas PDs acima. O que o PRD pede e a resposta deixou fora de propósito está em `decisions.md` › Conflitos (C26–C29).

## Abertas · saída dos dados de exemplo (2026-09-24)

Bloqueiam o produto com dado real; não bloqueiam o protótipo nem o teste com usuários (`user-testing.md`). Opções, prós e contras, estimativa de custo e o que começar já: `docs/adr/ADR-002-saida-dos-dados-de-exemplo.md`.

| # | Pergunta | Opções | Recomendação |
|---|---|---|---|
| Q46 | Backend e hospedagem | A Vercel + Supabase · B Vercel + servidor Node dedicado · C nuvem grande (AWS ou Google Cloud) | A |
| Q47 | Login | A Supabase Auth · B Clerk · C Better Auth | A |
| Q48 | Primeira fonte com dado real | A Meta Ads, com Google Ads e GA4 depois · B Google Ads + GA4 · C loja (Shopify ou Nuvemshop) | A |
| Q49 | Modelo de IA e custo do crédito: com o Claude Opus 5, a resposta do Perguntar à IA custaria cerca do dobro de 1 crédito | A medir antes de fixar · B Opus 5 e custo maior em créditos · C Opus 5 nos agentes, Sonnet 5 no Perguntar à IA e nas rotinas | A |
