# Contratos de tela

Um contrato por tela do escopo IN. Formato fixo; ASCII quando ajudar.
Criou / removeu tela ou mudou responsabilidade → atualizar aqui **e** `information-architecture.md`.
Status: formato definido · Home e Intelligence como referência · inventário v2 em validação · 2026-09-18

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
│ Spend   ROAS ●   CPL ●   │  Revenue ●   Orders   Conv   │  ← Growth | Commerce ⚠Q6 · vs meta · Δ período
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

## SCREEN Insight Detail · PD-004 · PD-008

Purpose: explicar um item em três camadas separadas (detecção · interpretação · recomendação) e levar à ação.
Entry: Feed · Home · link em report

```
┌──────────────────────────────────────────────┐
│ ⚠ CPL +21% · Campanha X · Meta Ads           │
│ DETECÇÃO  regra "CPL > meta +15%" · 48 → 58   │
│           7d vs 7d · fonte · conta · métrica │
│ INTERPRETAÇÃO (IA)  …   Hipótese: …          │
├──────────────────────────────────────────────┤
│ RECOMENDAÇÃO (IA, com evidência)             │
│ → Investigate    → Ask AI    → Agent         │
│ → Ajustar (preview)   Ignorar   Snooze       │
└──────────────────────────────────────────────┘
```

User can: investigar (Performance filtrado) · perguntar · abrir agente · agir com preview → confirmação · ignorar / snooze
Output: ação executada ou decisão registrada
Next: Performance · Ask · Agents · Feed
States: dado insuficiente · fonte com erro · ação indisponível (API) · já resolvido

---

## Inventário de telas (proposta v2 — uma linha por tela; contratos completos depois da validação)

```
01   Home — KPIs Growth + Commerce vs metas, o que mudou, atenção, oportunidades, Ask.
02   Performance — overview de mídia + analytics (Meta · Google Ads · GA4) vs metas.
02.1 Explorer — período · métricas · dimensão · filtros · ordenação · visualização · drill-down.
02.2 Campaigns — campanhas cross-plataforma: status, gasto, resultado, Δ.
02.3 Campaign Detail — uma campanha: métricas, tendência, conjuntos/anúncios, produtos promovidos, Ask, Agent.
03   Commerce ⚠Q6 — overview da loja: receita, pedidos, ticket, conversão vs metas.
03.1 Products — produtos: vendas, tráfego, conversão, crescendo / caindo.
03.2 Product Detail — um produto: venda × tráfego × mídia que o promove, Ask, Agent.
04   Intelligence Feed ⚠Q8 — alertas, insights e oportunidades priorizados; filtros; histórico.
04.1 Insight Detail — detecção · interpretação · recomendação · ação.
04.2 Action Preview — estado atual → mudança proposta → confirmar → registro (quando a API permitir).
05   Ask Your Data — conversa global sobre a company; também painel contextual em 01–04, 08.
06   Agents Hub — ~5 capacidades com a mesma experiência-base; runs recentes.
06.1 Agent Run — inputs + contexto da company → output → refinar → salvar / exportar.
07   Goals — metas por company · conta · canal · período; progresso; criar / editar inline.
08   Reports — lista de reports e agendamentos.
08.1 Report Setup — escopo (company · conta · período) · seções · agenda · destinatários · marca.
08.2 Report View — report gerado: web · PDF · link · enviar · Ask "interprete".
09   Learn ⚠Q7 / Academy — catálogo de cursos e trilhas com progresso.
09.1 Course — módulos, aulas, materiais, progresso, certificado.
09.2 Lesson — conteúdo, vídeo, anexos, materiais da Library, próxima aula.
10   Library — catálogo de templates e frameworks: categorias, busca, filtros.
10.1 Asset Detail — preview, download, cursos relacionados, "aplicar com Agent".
11   Onboarding — company → contexto mínimo → conectar (Growth · Commerce) → metas; progressivo, pulável.
12   Settings — workspace, companies, users & roles, billing.
12.1 Connections — conectar / gerenciar fontes Growth e Commerce; status; último sync; revogar.
12.2 Company Context — segmento, modelo, público, objetivos, canais, ofertas, notas.
12.3 Notifications — canais in-app / e-mail para alertas e reports.
12.4 External AI — acesso de IA externa (API · MCP · tools) e permissões.
──   Secundárias (fora da nav primária, PD-007): Competitors · Services · Tools — sem tela na V1 da IA.
```
