# Perguntas abertas

Só o que bloqueia ou altera experiência / escopo. Resposta → vira `PD-NNN` e sai daqui.
Fechadas: Q1 → PD-006 · Q2 → PD-007 · Q3 → PD-008 · Q4 → PD-012 · Q5 → PD-039 · Q6 → PD-009 · Q7 → PD-010 · Q8 → PD-011 · Q9 → PD-013 · Q10 → PD-014 · Q11 → PD-015 · Q12 → PD-017 · Q13, Q14 → Decision log (04, 04.1) · Q15, Q16 → Decision log (05) · Q17 → PD-020 · Q18 → PD-022 confirmada · Q19 → PD-026 · Q20 → PD-027 · Q21 → PD-018 confirmada · Q22 → PD-028 · Q23 → PD-029 · Q24 → PD-030 · Q25 → PD-036 · Q26 → PD-037 · Q27 → PD-038 · Q28 → PD-040 · Q29 → PD-041 · Q30 → PD-042. Atualizado 2026-09-22.

Próxima numeração: Q34.

## Q31 — Onde vive o fluxo de conectar (usability-review U18)

Pedido do usuário (2026-09-23): conectar integração com escolha de conta. Hoje "Conectar" só troca o status.

```
A — diálogo em 3 passos (Autorizar · Escolher conta · Sincronizar) em Integrações, o mesmo na
    configuração inicial e nos CTAs "Conectar X" das telas (abrem direto: ?conectar=<fonte>)   (recomendado)
B — página própria /integrations/:fonte/conectar → contrato novo antes
```

Muda: integrations-screen.tsx · onboarding-screen.tsx · CTAs de lacuna de fonte (PD-030) · screen-contracts.md (14 · 11).

## Q32 — Quantas contas por fonte

```
A — uma conta por fonte em cada empresa; "Trocar conta" numa fonte ativa   (recomendado)
B — várias contas por fonte, somadas (Desempenho ganha filtro por conta)
```

Muda: `Connection` (mocks/misc.ts) · Desempenho (B) · v1-scope.md.

## Q33 — O que aparece depois de conectar uma fonte sem histórico no seed

Ex.: Nuvemshop na Norte, loja na Clínica Aurora. Reconectar uma fonte que já tinha dado (Meta depois de desconectar) volta com o dado nos dois casos.

```
A — fica "Sincronizando" (importando histórico): as telas dizem "primeira sincronização em andamento"
    e a meta segue sem dado — o protótipo nunca finge que o dado chegou   (recomendado)
B — termina "Ativa" em segundos e as telas mostram vazio
```

Muda: `ConnectionsProvider` · SourceGap · E-commerce sem loja · Metas (fonte sem dado).
