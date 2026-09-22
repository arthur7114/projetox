# Perguntas abertas

Só o que bloqueia ou altera experiência / escopo. Resposta → vira `PD-NNN` e sai daqui.
Fechadas: Q1 → PD-006 · Q2 → PD-007 · Q3 → PD-008 · Q4 → PD-012 · Q5 → PD-039 · Q6 → PD-009 · Q7 → PD-010 · Q8 → PD-011 · Q9 → PD-013 · Q10 → PD-014 · Q11 → PD-015 · Q12 → PD-017 · Q13, Q14 → Decision log (04, 04.1) · Q15, Q16 → Decision log (05) · Q17 → PD-020 · Q18 → PD-022 confirmada · Q19 → PD-026 · Q20 → PD-027 · Q21 → PD-018 confirmada · Q22 → PD-028 · Q23 → PD-029 · Q24 → PD-030 · Q25 → PD-036 · Q26 → PD-037 · Q27 → PD-038. Atualizado 2026-09-22.

Próxima numeração: Q31.

## Q28 — Quem é a segunda empresa do seed (usability-review U17 · T12)

Pedido do usuário (2026-09-22): segunda empresa, para o job da agência (T12) ser demonstrável.

```
A — serviço que vive de lead, sem loja (ex.: clínica odontológica · Meta + Google + GA4):
    Início na visão Geração de demanda · E-commerce "nenhuma loja conectada" (PD-030)   (recomendado)
B — outro e-commerce (ex.: cosméticos · Nuvemshop): mesmas telas, números e achados próprios
```

Muda: `src/mocks/*` (seed por empresa) · Início (visão padrão por empresa) · E-commerce (estado sem loja) · Integrações.

## Q29 — Como a agência enxerga a carteira

```
A — só o seletor Empresa ▾ troca a empresa
B — seletor com resumo: cada empresa mostra "N precisam de ação" e metas fora; sem tela nova   (recomendado)
C — tela nova Carteira (uma linha por cliente) → contrato novo antes (SCREEN 16)
```

Muda: app-header.tsx · information-architecture.md (contexto global) · screen-contracts.md (convenção do header · 12 Configurações).

## Q30 — O que acompanha a troca de empresa

```
A — tudo é da empresa (dados · metas · achados e decisões · relatórios · rotinas · conversas · integrações · notificações);
    Aprender e preferências de tela são da pessoa. A troca fica no mesmo módulo; detalhe de campanha,
    produto ou achado volta para a lista do módulo   (recomendado)
B — igual A, mas a troca sempre leva ao Início
```

Muda: `lib/persist.ts` (estado guardado por empresa · PD-036) · todos os providers de `src/app` · ask-panel.tsx · notifications.
