# Perguntas abertas

Só o que bloqueia ou altera experiência / escopo. Resposta → vira `PD-NNN` (ou entrada no Decision log, se for de uma tela só) e sai daqui.
Fechadas: Q1 → PD-006 · Q2 → PD-007 · Q3 → PD-008 · Q4 → PD-012 · Q5 → PD-039 · Q6 → PD-009 · Q7 → PD-010 · Q8 → PD-011 · Q9 → PD-013 · Q10 → PD-014 · Q11 → PD-015 · Q12 → PD-017 · Q13, Q14 → Decision log (04, 04.1) · Q15, Q16 → Decision log (05) · Q17 → PD-020 · Q18 → PD-022 confirmada · Q19 → PD-026 · Q20 → PD-027 · Q21 → PD-018 confirmada · Q22 → PD-028 · Q23 → PD-029 · Q24 → PD-030 · Q25 → PD-036 · Q26 → PD-037 · Q27 → PD-038 · Q28 → PD-040 · Q29 → PD-041 · Q30 → PD-042 · Q31, Q32, Q33 → PD-043 · Q34 B → PD-047 · Q35 A → PD-048 · Q36 A → PD-049 · Q37 A → PD-050 · Q38 B → PD-051 · Q39 A → PD-052 · Q40 A → PD-053 · Q41 B, Q42 B → PD-054 · Q43 B → PD-055 · Q44 A → PD-056 · Q45 A → nota no PD-044 · Q46 A, Q47 A → ADR-002 · Q48 A → PD-060 · Q49 A → ADR-002 (notas no PD-057 e PD-059) · Q50 A → PD-065 · Q51 A → PD-066 · Q52 A, Q53 A, Q66 A → PD-067 · Q54 A → PD-068 · Q55 A, Q56 A → PD-069 · Q57 A, Q58 A, Q59 A → PD-070 · Q60 C → PD-071 · Q61 A, Q62 A → PD-072 · Q63 A → PD-073 · Q64 A → nota no PD-058 · Q65 A → PD-074 · Q67 A, Q68 A, Q69 A, Q70 A, Q71 A → PD-075 · Q72 A → PD-076 · Q73 A → PD-077 · Q74 A → ADR-002 (Notas de implementação) · Q75 A → PD-078. Atualizado 2026-09-29.

Próxima numeração: Q79.

Q34–Q45 foram respondidas em 2026-09-23 com "pode decidir o melhor": as escolhas e o motivo de cada uma estão nas PDs acima. O que o PRD pede e a resposta deixou fora de propósito está em `decisions.md` › Conflitos (C26–C29).

Q46–Q49 (saída dos dados de exemplo) foram respondidas em 2026-09-24 com "pode decidir": valem as recomendações do `docs/adr/ADR-002-saida-dos-dados-de-exemplo.md`, onde estão as opções avaliadas, a estimativa de custo e o que precisa começar já.

Q50–Q66 (revisão do protótipo de 24/09, `docs/source/revisao-2026-09-24.md`) foram respondidas em 2026-09-26 com "A em todas, C na 12". A lista de agentes que ficam no Marketing OS (Q64 A) vem do colega do usuário; até lá o catálogo da PD-058 fica.

Q67–Q71 (conteúdo do E-commerce, itens 24–29 da revisão de 24/09) foram respondidas em 2026-09-28 com "A em todas": PD-075.

Q72–Q75 (fase 1 da saída dos dados de exemplo: gestão do espaço, login, e-mail e exemplos depois do login) foram respondidas em 2026-09-29 com "A em todas", junto com a validação dos contratos 20 a 20.3.

## Fase 2: Meta Ads de verdade (2026-09-30)

A opção A de cada uma já está no código, num lugar só, e muda sem refazer a conexão.

### Q76 — Quanto histórico a primeira sincronização importa?

Altera: comparações com o ano anterior e o tempo da primeira sincronização.

```
A — 13 meses                cobre "vs mesmo período do ano anterior" num período de 30 dias   (no código)
B — 37 meses                tudo o que a Meta guarda; a primeira sincronização leva cerca de 3 vezes mais
                            e gasta mais do limite de chamadas do nível inicial da Marketing API
C — 90 dias                 rápida; sem comparação anual até a empresa completar um ano conectada
```
Onde: `server/fontes/sincronizar.ts` › `HISTORICO_EM_MESES`.

### Q77 — Com que frequência a Meta Ads sincroniza?

Altera: o frescor que as telas mostram ("sincronizado há 20 h") e o custo.

```
A — uma vez por dia, 06h de Brasília, + Tentar agora    plano atual da Vercel (Hobby), sem custo   (no código)
B — de hora em hora                                     Vercel Pro (US$ 20 por mês por membro) ou um agendador externo
C — a cada 15 min                                       o dado da Meta muda nesse ritmo; mais chamadas e o Pro
```
Onde: `vercel.json` › `crons` e `server/fontes/sincronizar.ts` › `HORA_DO_JOB_UTC`.

### Q78 — Qual ação da Meta vira o resultado da empresa?

Altera: o número de conversões e leads, o CPA e o CPL das telas (PD-048). Bloqueia a fase 3, não a 2: o banco guarda todos os tipos de ação por dia, então a escolha não pede sincronizar de novo.

```
A — Vendas: compras de todos os canais (`omni_purchase`), com o valor como receita
    Leads: `lead` (formulário na Meta + site); a Meta já agrupa, e somar os tipos contaria duas vezes
B — Vendas: só compra no site (pixel · `offsite_conversion.fb_pixel_purchase`)
    Leads: só formulário na Meta (`onsite_conversion.lead_grouped`)
C — a empresa escolhe o evento em Configurações (ex.: uma conversão personalizada)
```
