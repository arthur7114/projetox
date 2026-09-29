# Perguntas abertas

Só o que bloqueia ou altera experiência / escopo. Resposta → vira `PD-NNN` (ou entrada no Decision log, se for de uma tela só) e sai daqui.
Fechadas: Q1 → PD-006 · Q2 → PD-007 · Q3 → PD-008 · Q4 → PD-012 · Q5 → PD-039 · Q6 → PD-009 · Q7 → PD-010 · Q8 → PD-011 · Q9 → PD-013 · Q10 → PD-014 · Q11 → PD-015 · Q12 → PD-017 · Q13, Q14 → Decision log (04, 04.1) · Q15, Q16 → Decision log (05) · Q17 → PD-020 · Q18 → PD-022 confirmada · Q19 → PD-026 · Q20 → PD-027 · Q21 → PD-018 confirmada · Q22 → PD-028 · Q23 → PD-029 · Q24 → PD-030 · Q25 → PD-036 · Q26 → PD-037 · Q27 → PD-038 · Q28 → PD-040 · Q29 → PD-041 · Q30 → PD-042 · Q31, Q32, Q33 → PD-043 · Q34 B → PD-047 · Q35 A → PD-048 · Q36 A → PD-049 · Q37 A → PD-050 · Q38 B → PD-051 · Q39 A → PD-052 · Q40 A → PD-053 · Q41 B, Q42 B → PD-054 · Q43 B → PD-055 · Q44 A → PD-056 · Q45 A → nota no PD-044 · Q46 A, Q47 A → ADR-002 · Q48 A → PD-060 · Q49 A → ADR-002 (notas no PD-057 e PD-059) · Q50 A → PD-065 · Q51 A → PD-066 · Q52 A, Q53 A, Q66 A → PD-067 · Q54 A → PD-068 · Q55 A, Q56 A → PD-069 · Q57 A, Q58 A, Q59 A → PD-070 · Q60 C → PD-071 · Q61 A, Q62 A → PD-072 · Q63 A → PD-073 · Q64 A → nota no PD-058 · Q65 A → PD-074 · Q67 A, Q68 A, Q69 A, Q70 A, Q71 A → PD-075. Atualizado 2026-09-28.

Próxima numeração: Q76.

Q34–Q45 foram respondidas em 2026-09-23 com "pode decidir o melhor": as escolhas e o motivo de cada uma estão nas PDs acima. O que o PRD pede e a resposta deixou fora de propósito está em `decisions.md` › Conflitos (C26–C29).

Q46–Q49 (saída dos dados de exemplo) foram respondidas em 2026-09-24 com "pode decidir": valem as recomendações do `docs/adr/ADR-002-saida-dos-dados-de-exemplo.md`, onde estão as opções avaliadas, a estimativa de custo e o que precisa começar já.

Q50–Q66 (revisão do protótipo de 24/09, `docs/source/revisao-2026-09-24.md`) foram respondidas em 2026-09-26 com "A em todas, C na 12". A lista de agentes que ficam no Marketing OS (Q64 A) vem do colega do usuário; até lá o catálogo da PD-058 fica.

Q67–Q71 (conteúdo do E-commerce, itens 24–29 da revisão de 24/09) foram respondidas em 2026-09-28 com "A em todas": PD-075.

## Saída dos dados de exemplo, fase 1: login, espaço de trabalho e e-mail · 2026-09-29

O banco e a API da fundação já existem (ADR-002 › Notas de implementação); as telas de conta estão propostas em
`screen-contracts.md` (20 · 20.1 · 20.2 · 20.3). Estas quatro mudam o que a pessoa vê ao entrar.

- **Q72 · Quem gerencia o espaço de trabalho** (cria empresa; depois, troca de plano e compra de créditos). O perfil é por empresa (PD-053), mas o plano e o saldo são do espaço (PD-057). A — quem criou o espaço (está assim no banco, provisório, numa função só: `interno.gere_espaco`). B — qualquer Administrador de alguma empresa do espaço. C — quem é Administrador em todas as empresas do espaço.
- **Q73 · Entrar com Google.** A — não na V1: só e-mail e senha, como o PRD § 8 pede. B — "Continuar com Google" em Entrar e Criar conta desde o início.
- **Q74 · E-mail do produto** (confirmar conta, recuperar senha, convite). O e-mail padrão do Supabase só chega a quem é da equipe do projeto e manda poucas mensagens por hora. A — Resend, com o domínio do produto. B — Amazon SES em São Paulo (dados no Brasil; configuração e liberação mais demoradas). C — outro que a empresa já usa.
- **Q75 · O protótipo depois do login.** Hoje o preview abre as duas empresas de exemplo sem conta. A — as duas empresas de exemplo aparecem para toda conta, marcadas como exemplo, ao lado da empresa da pessoa, que mostra a lacuna de fonte até a primeira sincronização. B — o protótipo segue aberto sem login num endereço de demonstração, e o app com login começa vazio. C — sem exemplo: a conta começa na configuração inicial.
