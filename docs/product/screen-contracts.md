# Contratos de tela

Um contrato por tela do escopo IN, com proposta visual em ASCII (hierarquia · densidade · posição · prioridade · relação). Não valida microcopy, ícone, cor ou spacing.
Criou / removeu tela ou mudou responsabilidade → atualizar aqui **e** `information-architecture.md`.
Status: rodada 1 (01 · 02 · 02.3) em validação · 2026-09-18

## Formato

```
SCREEN <nº nome>
Purpose            uma frase
Entry              de onde chega
Context            company · período · entidade; o que o Ask AI recebe ao abrir
User sees          blocos em ordem de prioridade
Primary actions    o que a tela existe para permitir
Secondary actions  ajustes, atalhos
Output             o que sai (decisão · navegação · artefato)
Next               para onde vai
States             empty · loading · partial · error · …
```

Header comum a toda tela (PD-012): `Company ▾ · Período ▾ · vs período anterior ▾ · [Ask AI]`.

---

## SCREEN 01 Home · PD-001 · PD-011

Purpose: em < 30 s: como estou vs metas, o que mudou, o que precisa de atenção, onde há oportunidade.
Entry: login · logo · nav.
Context: company · período · comparação. Ask AI abre com "visão geral da company no período" + KPIs vs meta.
User sees: 1 KPIs Growth + Commerce vs meta e Δ · 2 trend Revenue × Spend com linha de meta · 3 Needs attention (top 3 de Intelligence) · 4 What changed (resumo IA rotulado) · 5 Opportunities (top 2).
Primary actions: KPI → Performance / Commerce · item → Insight Detail · Ask AI.
Secondary actions: company · período · comparação · alternar trend Growth / Commerce · "ver todos" → Intelligence · KPI sem meta → Goals.
Output: direção — onde olhar agora.
Next: Performance · Commerce · Insight Detail · Intelligence · Goals.
States: sem conexão (CTA conectar, KPIs vazios) · sync ("dados até dd/mm") · só Growth ou só Commerce (bloco ausente colapsa em CTA) · sem metas (sem ●, CTA) · < 7 dias (sem Δ) · nada em atenção ("dentro do esperado") · erro de fonte (badge na conexão).

```
┌───────────────────────────────────────────────────────────────────┐
│ Acme ▾                            Sep 01–30 ▾   vs prev ▾   Ask AI│
├───────────────────────────────────────────────────────────────────┤
│ Home                                                              │
│                                                                   │
│ Revenue      Orders     Spend      ROAS       CPL        Conv     │
│ R$180k ●     1.240      R$42k      4.3x ●     R$50 ●     2.1%     │
│ +12%         +9%        +8%        +6%        -4%        +0.3pp   │
│ meta 200k               budget     meta 4.0   meta 45             │
├────────────────────────────────────┬──────────────────────────────┤
│ Revenue × Spend        Growth ▾    │ Needs attention         3 / 7│
│  ▲                       ─ meta    │ ⚠ CPL +21% · Campanha X      │
│  │        ╭──╮    ╭────            │   7d · Meta Ads → Investigate│
│  │  ╭─────╯  ╰────╯                │ ⚠ ROAS abaixo da meta        │
│  │──╯  ·····spend·····             │   3d · Google Ads → Detail   │
│  └──────────────────────────▶      │ ● Produto Z sem estoque      │
│                                    │   Commerce → Detail          │
│                                    │ ver todos → Intelligence     │
├────────────────────────────────────┼──────────────────────────────┤
│ What changed (IA)                  │ Opportunities              2 │
│ • Receita +12%: Campanha Y  [dado] │ ★ Produto W: tráfego alto,   │
│ • CPL subiu por CPM  [interpret.]  │   conversão baixa → Ask AI   │
│ • Revisar públicos X  [recomend.]  │ ★ Budget ocioso Google → Ask │
└────────────────────────────────────┴──────────────────────────────┘
```

---

## SCREEN 02 Performance / Explorer · PD-003

Purpose: responder "quanto, onde, comparado a quê" sobre mídia + analytics; de preset a visão customizada sem trocar de tela.
Entry: nav · Home KPI Growth · Insight "Investigate" (chega filtrado) · Ask AI ("mostrar").
Context: company · período · comparação · fontes Growth · estado da visão (preset ou controles). Ask AI abre com a visão atual (métricas · dimensão · filtros).
User sees: 1 sub-nav Overview · Campaigns · 2 barra de controles (preset · métricas · dimensão · filtros · viz) · 3 KPI strip das métricas escolhidas vs meta · 4 chart · 5 tabela por dimensão, ordenável, com ⚠ de Intelligence e totais.
Primary actions: mudar dimensão / métricas / filtros · ordenar · drill ↓ Platform → Campaign → Ad set → Ad · linha → Campaign Detail.
Secondary actions: preset ▾ · comparação · viz · Ask AI · adicionar a report · salvar visão (UNCERTAIN).
Output: visão respondida · campanha escolhida.
Next: Campaign Detail · Insight Detail (⚠ na linha) · Reports.
States: sem conexão Growth · sync parcial ("fonte X até dd/mm") · dimensão sem dados · filtro sem resultado · métrica indisponível na fonte ("—" + fonte) · muitas linhas (top 50 + "resto").

```
┌───────────────────────────────────────────────────────────────────┐
│ Acme ▾                            Sep 01–30 ▾   vs prev ▾   Ask AI│
├───────────────────────────────────────────────────────────────────┤
│ Performance        Overview · Campaigns                           │
├───────────────────────────────────────────────────────────────────┤
│ Preset: Por campanha ▾ │ Métricas: Spend · Conv · CPL · ROAS ▾    │
│ Dimensão: Campaign ▾   │ Filtros (2) ▾ │ Viz: line ▾ │ + Report   │
├───────────────────────────────────────────────────────────────────┤
│ Spend R$42k +8%    Conv 840 +11%    CPL R$50 ● -4%    ROAS 4.3x ● │
├───────────────────────────────────────────────────────────────────┤
│  ▲ CPL                                          ─ meta R$45       │
│  │         ╭───╮                                                  │
│  │   ╭─────╯   ╰────╮      ╭────                                  │
│  │───╯              ╰──────╯        ····· período anterior        │
│  └────────────────────────────────────────────────────────▶       │
├───────────────────────────────────────────────────────────────────┤
│ Campaign ▾                 Plat.    Spend    Conv   CPL ▼   ROAS  │
│ ▸ Campanha X           ⚠   Meta     R$12k    180    R$67    2.9x  │
│ ▸ Campanha Y               Google   R$10k    260    R$38    5.1x  │
│ ▸ Campanha Z               Meta     R$ 8k    200    R$40    4.4x  │
│   … 9 campanhas                     R$42k    840    R$50    4.3x  │
└───────────────────────────────────────────────────────────────────┘
```

---

## SCREEN 02.3 Campaign Detail · PD-003 · PD-002

Purpose: entender uma campanha — resultado vs meta, tendência, onde dentro dela está o problema — e agir.
Entry: tabela de Performance · Home / Insight (campanha citada) · Ask AI.
Context: company · período · comparação · campanha (plataforma · objetivo · budget · landing). Ask AI abre com a campanha + período + insights ativos.
User sees: 1 cabeçalho (breadcrumb · plataforma · status · objetivo · budget · landing) · 2 KPI strip vs meta e Δ · 3 chart da métrica selecionada vs meta · 4 Intelligence items da campanha · 5 níveis Ad sets → Ads ordenáveis com ⚠ · 6 produtos relacionados (via UTM / landing; sem atribuição proprietária) · 7 ações.
Primary actions: drill Ad set → Ads · insight → Detail · Ask AI · Agent (Creative · Landing).
Secondary actions: métrica do chart · comparação · meta para a campanha → Goals · adicionar a report · ação assistida (pausar · budget) → Action Preview quando a API permitir.
Output: diagnóstico localizado + ação.
Next: Insight Detail · Agent Run · Action Preview · Product Detail · Performance.
States: campanha pausada / encerrada (badge, período limitado) · sem meta · sem UTM / landing (bloco 6 ausente) · sync parcial · plataforma sem nível ad set · ação indisponível (API).

```
┌───────────────────────────────────────────────────────────────────┐
│ Acme ▾                            Sep 01–30 ▾   vs prev ▾   Ask AI│
├───────────────────────────────────────────────────────────────────┤
│ Performance › Campaigns › Campanha X          Meta Ads · ● Active │
│ Conversões · Budget R$500/dia · Landing /promo-z                  │
├───────────────────────────────────────────────────────────────────┤
│ Spend R$12k +15%   Conv 180 -5%   CPL R$67 ● +21%   ROAS 2.9x ●   │
├───────────────────────────────────────┬───────────────────────────┤
│  ▲ CPL                      ─ meta    │ Intelligence            2 │
│  │                ╭────────           │ ⚠ CPL +21% em 7d          │
│  │        ╭───────╯                   │   causa provável: CPM ↑   │
│  │────────╯                           │   → Detail                │
│  └─────────────────────────────▶      │ ● Budget subutilizado     │
│  CPL · Spend · Conv · ROAS ▾          │   → Detail                │
├───────────────────────────────────────┴───────────────────────────┤
│ Ad sets 4 · Ads 11                                ordenar: CPL ▾  │
│ ▸ Lookalike 1%            R$5k     60    R$83 ⚠   2.1x            │
│ ▸ Interesses moda         R$4k     70    R$57     3.4x            │
│ ▸ Remarketing 30d         R$3k     50    R$60     3.8x            │
├───────────────────────────────────────────────────────────────────┤
│ Produtos relacionados (UTM / landing)      Produto Z · Produto W  │
├───────────────────────────────────────────────────────────────────┤
│ Ask AI sobre esta campanha  │  Agent: Creative · Landing  │  ⋯    │
└───────────────────────────────────────────────────────────────────┘
```

---

## Rascunhos anteriores (reescrever no formato atual na rodada 04)

### 04 Intelligence Feed · PD-004 · PD-011
Lista priorizada de alertas, insights e oportunidades; filtros (tipo · severidade · fonte · status); histórico e resolvidos. Home mostra só os top itens.

### 04.1 Insight Detail · PD-004 · PD-008
Três camadas separadas — DETECÇÃO (regra · dado · fonte · conta · período) · INTERPRETAÇÃO (IA, hipótese) · RECOMENDAÇÃO (IA com evidência) — e ações: Investigate · Ask AI · Agent · Ajustar (preview) · Ignorar · Snooze.

```
┌──────────────────────────────────────────────┐
│ ⚠ CPL +21% · Campanha X · Meta Ads           │
│ DETECÇÃO  regra "CPL > meta +15%" · 48 → 58  │
│           7d vs 7d · fonte · conta · métrica │
│ INTERPRETAÇÃO (IA)  …   Hipótese: …          │
├──────────────────────────────────────────────┤
│ RECOMENDAÇÃO (IA, com evidência)             │
│ → Investigate    → Ask AI    → Agent         │
│ → Ajustar (preview)   Ignorar   Snooze       │
└──────────────────────────────────────────────┘
```

---

## Inventário de telas

```
01   Home — KPIs Growth + Commerce vs metas, o que mudou, atenção, oportunidades.        ✎ rodada 1
02   Performance / Explorer — preset → controles; métricas, chart, tabela por dimensão.  ✎ rodada 1
02.2 Campaigns — campanhas cross-plataforma: status, gasto, resultado, Δ.
02.3 Campaign Detail — KPIs, tendência, insights, ad sets → ads, produtos relacionados.  ✎ rodada 1
03   Commerce — overview da loja: receita, pedidos, ticket, conversão vs metas.
03.1 Products — vendas, tráfego, conversão, crescendo / caindo.
03.2 Product Detail — venda × tráfego × mídia que o promove, Ask, Agent.
04   Intelligence Feed — alertas, insights, oportunidades priorizados; filtros; histórico.
04.1 Insight Detail — detecção · interpretação · recomendação · ação.
04.2 Action Preview — estado atual → mudança proposta → confirmar → registro (quando a API permitir).
05   Ask AI — painel contextual global (header de toda tela), expansível para conversa completa. Não é página de nav.
06   Agents Hub — ~5 capacidades com a mesma experiência-base; runs recentes.
06.1 Agent Run — inputs + contexto da company → output → refinar → salvar / exportar.
07   Goals — metas por company · conta · canal · período; progresso; criar / editar inline.
08   Reports — lista de reports e agendamentos.
08.1 Report Setup — escopo · seções · agenda · destinatários · marca.
08.2 Report View — web · PDF · link · enviar · Ask AI "interprete".
09   Learn › Academy — catálogo de cursos e trilhas com progresso.
09.1 Course — módulos, aulas, materiais, progresso, certificado.
09.2 Lesson — conteúdo, vídeo, anexos, materiais da Library, próxima aula.
10   Learn › Library — templates e frameworks: categorias, busca, filtros.
10.1 Asset Detail — preview, download, cursos relacionados, "aplicar com Agent".
11   Onboarding — company → contexto mínimo → conectar (Growth · Commerce) → metas; progressivo, pulável.
12   Settings — workspace, companies, users & roles, billing.
12.1 Connections · 12.2 Company Context · 12.3 Notifications · 12.4 External AI
──   Fora da nav (PD-007): Competitors · Services · Tools — sem tela na V1.
```
