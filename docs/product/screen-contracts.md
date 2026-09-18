# Contratos de tela

Um contrato por tela do escopo IN. Formato fixo; ASCII quando ajudar.
Criou / removeu tela ou mudou responsabilidade → atualizar aqui **e** `information-architecture.md`.
Status: formato definido · Home e Intelligence como referência · restantes pendentes · 2026-09-18

## Formato

```
SCREEN <nome>
Purpose:   uma frase — o que a tela resolve
Entry:     de onde o usuário chega
User sees: blocos, em ordem de prioridade
User can:  ações (verbos)
Output:    o que sai da tela (decisão · navegação · artefato)
Next:      para onde vai
States:    empty · loading · partial · error · no goals · …
```

---

## SCREEN Home — Command Center + Intelligence · PD-001

Purpose: em < 30 s entender performance vs metas, o que mudou, o que precisa de atenção e onde há oportunidade.
Entry: login · logo · nav

User sees (proposta — validar em ASCII antes do design):

```
┌──────────────────────────────────────────────────────────┐
│ Company ▾                                 Last 30 days ▾ │
├──────────────────────────────────────────────────────────┤
│ Spend     Revenue     ROAS ●meta     CPL ●meta     Conv  │  ← KPIs vs meta · Δ vs período anterior
├───────────────────────────────┬──────────────────────────┤
│ Performance (trend)           │ Needs attention          │
│   chart + linha de meta       │ ⚠ CPL +21% · Campanha X  │
│                               │ ⚠ Meta ROAS em risco     │
│                               │ ★ Oportunidade: …        │
├───────────────────────────────┴──────────────────────────┤
│ What changed  (resumo IA — dado · interpretação)         │
├──────────────────────────────────────────────────────────┤
│ Ask your data ▸  "o que mudou esta semana?"              │
└──────────────────────────────────────────────────────────┘
```

User can: trocar company / período · KPI → Performance · item → Intelligence Detail · perguntar (Ask contextual) · sem meta → Goals
Output: direção (onde olhar agora)
Next: Performance · Intelligence Detail · Ask · Goals
States: sem conexão (CTA conectar) · sync (skeleton + "dados até …") · sem metas (KPIs sem ●, CTA) · dados insuficientes (< 7 dias) · nada em atenção ("dentro do esperado") · erro de fonte (badge por conexão)

---

## SCREEN Intelligence Feed · PD-004

Purpose: lista priorizada de alertas, insights e oportunidades da company.
Entry: nav · Home "needs attention" · notificação
User sees: filtros (tipo · severidade · fonte · status) · itens: tipo · título · Δ · desde quando · fonte / conta
User can: abrir · marcar visto / resolvido · snooze · filtrar
Output: item escolhido
Next: Intelligence Detail
States: vazio ("nada precisa de atenção") · sem metas / regras · loading

---

## SCREEN Intelligence Detail · PD-004

Purpose: explicar um item e levar à ação.
Entry: Feed · Home · link em report

```
┌──────────────────────────────────────────────┐
│ ⚠ CPL +21% · Campanha X · Meta Ads           │
│ Dado: CPL 48 → 58  (7d vs 7d anteriores)     │
│ Interpretação: …      Hipótese: …            │
│ fonte · conta · período · métrica            │
├──────────────────────────────────────────────┤
│ Recommendation                               │
│ → Investigate    → Ask AI    → Agent         │
│ → Ajustar (preview)   Ignorar   Snooze       │
└──────────────────────────────────────────────┘
```

User can: investigar (Performance filtrado) · perguntar · abrir agente · agir com preview → confirmação · ignorar / snooze
Output: ação executada ou decisão registrada
Next: Performance · Ask · Agents · Feed
States: dado insuficiente · fonte com erro · ação indisponível (API) · já resolvido

---

## Pendentes

Escrever quando a decisão / escopo fechar:

- Performance Overview · Performance Explorer · Campaign detail — PD-003
- Ask Your Data (página + painel contextual) — PD-002 · Q4
- Agents hub · Agent run — PD-005 · após Q5
- Goals · Connections · Company context · Onboarding — PRD
- Reports ⚠ — Q2
