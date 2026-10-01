# Contratos de tela

Um contrato por tela do escopo IN, com proposta visual em ASCII (hierarquia · densidade · posição · prioridade · relação). Não valida microcopy, ícone, cor ou spacing.
Criou / removeu tela ou mudou responsabilidade → atualizar aqui **e** `information-architecture.md`.
Status: rodadas 1–3 (01 · 02 · 02.3 · 03 · 03.2 · 04 · 04.1 · 05) validadas · 2026-09-19. Revisão de 24/09 (Q50–Q66 · PD-065..074) validada em 2026-09-26: 01 Início, 07 Metas, 08 Relatórios, 10 Processos, 16 Dashboards e as novas 16.1, 16.2, 16.3 e 19 Serviços; 10.1 e 13 absorvidas. Conteúdo do E-commerce (Q67–Q71 · PD-075) validado em 2026-09-28: 03 com as abas Produtos, Clientes e Auditoria. Contas (20 · 20.1 · 20.2 · 20.3, ADR-002 › fase 1 · PD-079) validadas e implementadas em 2026-09-29; empresa real ao lado dos exemplos (PD-080) em 11, 12, 14, 05 e 15.
Governança: decisão local de tela → `Decision log` no fim do contrato. `PD-NNN` só para decisão estrutural (ver `decisions.md`).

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

Convenções (PD-012 · PD-014 · PD-015 · PD-016):
- Header de toda tela: `Company ▾ · Período ▾ · vs período anterior ▾ · [🔔] · [Ask AI]` (sino: PD-037 · SCREEN 15).
- `Empresa ▾` (PD-041): uma linha por empresa com segmento e resumo ("N precisam de ação · M metas fora", a mesma conta do Início e de Metas) + "Gerenciar empresas" → 12 Configurações. Trocar recarrega no mesmo módulo; detalhe volta à lista (PD-042). Abaixo de `md` os separadores do header saem.
- Toda tela lê a empresa ativa. Empresa sem loja (PD-040): o que depende de receita ou loja sai da tela (ROAS · E-commerce · Vendas) em vez de aparecer como zero, e E-commerce diz "nenhuma loja conectada".
- O que a pessoa faz fica guardado neste navegador (PD-036), por empresa (PD-042); "Restaurar dados de exemplo" em 12 Configurações.
- **Conversions** = quantidade · **CVR** = percentual. Nunca "Conv".
- Meta Ads → **Ad Set** · Google Ads → **Ad Group**.
- Leitura de IA sempre `DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO` (só as camadas necessárias); compacto: `dado:` · `hipótese:`.
- Relação Growth × Commerce só com tracking; sem tracking → "relação indisponível" + CTA (PD-019).
- Agente é ação contextual na tela; o Hub (Marketing OS no menu) é secundário (PD-018).
- Menu da PD-065 (revisão de 24/09): Início · Inteligência (Dashboards · Relatórios · Metas) · Análise competitiva · Monitor de GEO · Marketing OS · Formações · Processos · Serviços · Administração (Integrações · Configurações). Tela fora do menu mostra no topo o caminho de volta ao dono (Desempenho e E-commerce → Dashboards · Achados → Início).
- Com login (PD-079 · PD-080): `Empresa ▾` lista as empresas da pessoa (do banco, com o perfil) e, embaixo, **Exemplos** (Norte e Clínica Aurora, "Exemplo · segmento" e o resumo). Na empresa da pessoa, as telas de dado mostram o título da tela e a lacuna de fonte da empresa no lugar do conteúdo, dizendo o estado da Meta Ads (fase 2): "A {empresa} ainda não tem fonte conectada." · "A Meta Ads está importando o histórico da {conta}." · "A Meta Ads está atualizada até {hora} de hoje." (de hora em hora · PD-082; com o dado parado em outro dia, "A Meta Ads está sincronizada até {dia}.") · "A última sincronização da Meta Ads falhou." · "A Meta Ads pediu nova autorização." (com Reconectar Meta Ads) · "A Meta Ads está desconectada. Os dados param em {dia}.", sempre com o link para Integrações; Integrações, Configurações, Formações, Processos e Serviços abrem. Sem banco no deploy, nada muda: protótipo sem login.
- Lacuna de fonte (PD-030) diz o estado da fonte — desconectada · com erro · autorização expirada · **em primeira sincronização** (PD-043) — e "Conectar X" abre o conectar dela (`/integrations?conectar=X`).

---

> **Interface em pt-BR (PD-023).** Os títulos de seção aqui (`SCREEN 01 Home`) são identificador
> do contrato e seguem estáveis; o que o usuário lê na tela usa o glossário de PD-023 e o menu da PD-065 (Início ·
> Inteligência (Dashboards · Relatórios · Metas) · Análise competitiva · Monitor de GEO · Marketing OS · Formações · Processos · Serviços · Administração (Integrações · Configurações); fora do menu: Desempenho · E-commerce · Achados).

## SCREEN 01 Home · PD-001 · PD-011 · PD-014

Purpose: em < 30 s: como estou vs metas, o que precisa de atenção, o que mudou, onde há oportunidade.
Entry: login · logo · nav.
Context: company · período · comparação. Ask AI abre com "visão geral da company" + Indicadores vs meta + itens em atenção.
User sees: 1 **Receita do e-commerce** em cartão de destaque (navy): valor, Δ, pedidos, área acumulada do mês com linha de meta, % atingido e dia do período · 2 quatro **cartões de meta** (ROAS · CPL · Taxa de conversão · Investimento): ícone, valor, Δ, pílula de status e anel de progresso · 3 **Precisa de ação** (top 3 de Inteligência, do mais grave ao menos grave, pílula de severidade) · 4 **Oportunidades** (top 2) · 5 **O que mudou** (IA, padrão de evidência). Tudo em cartões brancos sobre canvas Cloud.
Primary actions: item → Insight Detail · KPI → Commerce / Performance · Ask AI.
Secondary actions: company · período · comparação · trend Growth / Commerce · "ver todos" → Intelligence · KPI sem meta → Goals.
Output: direção — onde olhar agora.
Next: Insight Detail · Intelligence · Commerce · Performance · Goals.
States: sem conexão (CTA conectar) · sync ("dados até dd/mm") · só Growth ou só Commerce (grupo colapsa em CTA) · sem metas (sem ●) · < 7 dias (sem Δ) · nada em atenção ("dentro do esperado"; bloco encolhe) · erro de fonte (badge na conexão).

Decision log
- 2026-09-19 — Implementada (alta fidelidade, seed Acme). Trend à esquerda (7/12) e What changed à direita (5/12). Trend = Revenue × Spend **acumulados** no mês, um eixo (R$), linha de meta de revenue; toggle Growth / Commerce adiado. Needs attention é o único bloco com container (borda); demais seções usam tipografia + separadores. Header ganha Período ▾ e comparação ▾ (visuais, sem persistência).
- 2026-09-21 — Critique Impeccable (24/40) → correções: (a) mobile: trend/What changed empilham abaixo de `lg`, Opportunities em 1 coluna abaixo de `md`, KPIs encolhem em container estreito; (b) contador de Needs attention = itens abertos **que precisam de ação** (não o Feed inteiro) e o resumo executivo cita o mesmo número; (c) KPI sem meta mostra "definir meta" → Goals (ação secundária do contrato); (d) Ask AI recebe KPIs vs meta + itens em atenção como contexto; (e) chart: Spend em aqua sólido (slate tracejado fica reservado a "período anterior"), meta navy pontilhada com % de pacing, eixo derivado dos dados; (f) copy pt-BR: "Investigar", "mudanças", período "Set 01–30", um só label de ação nas oportunidades; `dado:` também nas oportunidades. Estados do contrato ainda não implementados (sem conexão · só Growth/Commerce · < 7 dias · erro de fonte) → passada `harden` transversal após as critiques.
- 2026-09-21 — **Recomposição da tela (versão "H"), decisão do usuário** depois de oito propostas (`?v=a…h`). O usuário rejeitou as versões que só mexiam no topo ("o problema é a página toda") e as que tiravam moldura (E · F · G) e trouxe quatro referências com o mesmo padrão: canvas tingido, cartões brancos elevados, número grande, gráfico dentro do cartão da métrica principal, ícone por métrica, status em pílula com fundo. Mudanças de contrato: (a) a faixa de KPIs vira **cartão de destaque da Receita** + **quatro cartões de meta com anel**; Pedidos entra no cartão da Receita, não tem cartão próprio; (b) o **trend Receita × Investimento sai**: a área acumulada da Receita com linha de meta fica dentro do cartão de destaque e o Investimento vira cartão de meta (orçamento por ritmo) — a comparação das duas curvas fica em Desempenho; (c) **O que mudou** passa para a coluna direita ao lado de Precisa de ação + Oportunidades (7/12 · 5/12); (d) status de meta usa **o mesmo rótulo de Metas** (`goalStatusLabel`: "no ritmo" · "acima do teto" · "acima do ritmo"), anel = progresso do alvo cheio, status = alvo no ponto do período; (e) canvas Cloud só no Início, aplicado pelo shell (`app-shell.tsx`): as demais telas seguem em papel até adotarem cartões. Componentes novos: `GoalRing`, `GoalMark`; removidos: KpiStrip da Home, PerformanceTrend, NeedsAttention, WhatChanged, Opportunities, SectionHeader e as variantes A–G. (f) **"Loja" → "E-commerce"** em toda a interface, decisão do usuário na mesma conversa (PD-023 atualizada).
- 2026-09-22 — Critique da linguagem de painel: "Investigar" volta a ser visível abaixo de `md` (estava `sr-only` e três alertas não tinham pista de toque); a frase executiva deixa de dizer "hoje" (o item mais antigo tinha 7 dias); a contagem de Precisa de ação vira pílula vermelha sólida (a versão a 10% media 4,12:1).
- 2026-09-22 — Critique P1: o **Goal Ring deixa de mostrar "%"** — 90% significava coisas opostas em custo (alvo/atual) e em resultado (atual/alvo) e a cor invertia junto. O centro do anel mostra a marca do status; ao lado do rótulo vai a **distância ao alvo com sinal e unidade** ("+R$ 5 · meta R$ 45", "−R$ 3.000 · meta R$ 45.000"); o nome acessível diz "CPL: acima do teto, +R$ 5 em relação à meta R$ 45". Oportunidades usam o verbo "Abrir" (destino é a entidade).

```
┌───────────────────────────────────────────────────────────────────────┐
│ Acme ▾            Set 01–30 ▾   vs período anterior ▾  Perguntar à IA │
├───────────────────────────────────────────────────────────────────────┤
│ Início                                        Set 01–30 · dados até 19│
│ Receita cresce e ROAS está na meta. 3 pontos precisam de atenção…     │
│ ┏━ RECEITA DO E-COMMERCE (navy) ━━━━━┓ ┌ ◎ ROAS      ┐ ┌ CPL         ┐│
│ ┃ R$ 180.000  +12%     1.240 pedidos ┃ │ 4,3x +6% 108%│ │ R$ 50  90% ││
│ ┃ meta 200k · 90% atingido · dia 19  ┃ │ ✓ no alvo    │ │ ✕ acima teto││
│ ┃ ~~~~~~ área acumulada ~~~~~ ----   ┃ ├──────────────┼─────────────┤│
│ ┃                                    ┃ │ % Taxa conv. │ │ Investimento││
│ ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛ └──────────────┘ └─────────────┘│
│ ┌ Precisa de ação (3)        Ver todos →┐ ┌ O que mudou  [✦ IA] ─────┐│
│ │ ⚠ CVR Produto Z -40% [alta] [Investigar→]│ │ DADO      Receita +12%   ││
│ │ ● CPL +21% Camp. X  [média] [Investigar→]│ │ INTERPR.  Camp. Y…       ││
│ │ ● ROAS 3,4x Camp. K [média] [Investigar→]│ │ RECOMEND. aumentar…      ││
│ └────────────────────────────────────────┘ │ DADO      CPL +21%…      ││
│ ┌ Oportunidades (2) ─────────────────────┐ │ HIPÓTESE  saturação…     ││
│ │ ★ Produto W …      ★ Google Ads …      │ │                          ││
│ └────────────────────────────────────────┘ └──────────────────────────┘│
└───────────────────────────────────────────────────────────────────────┘
canvas Cloud · cartões brancos (sombra + hairline) · 7/12 | 5/12
```

- 2026-09-22 — **Visões (PD-029)**: seletor E-commerce · Marketing · Vendas · Geração de demanda no cabeçalho (`?visao=`, lembrado por navegador). Troca o hero navy (métrica, número secundário, série acumulada, meta) e os quatro cartões de meta; Precisa de ação, Oportunidades e O que mudou não mudam. Hero sem meta (Leads) esconde a linha tracejada e diz "sem meta definida"; custo (Investimento vs orçamento) inverte o sentido do status. Abaixo de 390px a faixa de visões rola na horizontal.
- 2026-09-22 — Critique 01 (visões). **A visão vira ponto de vista**: frase executiva por visão (`summaryFor(view, n)`), Vendas ganha hero próprio (Pedidos + ticket médio; antes era idêntico ao de E-commerce e trocar a pílula não mudava o bloco mais pesado da tela), em custo a linha diz "93% do orçamento usado" em vez de "atingido". **"Sem meta · definir"** leva a `/goals?nova=1&metrica=` no cartão e no hero — o estado do contrato (definir meta → Metas) tinha se perdido na recomposição. Cartões que são link passam ao padrão de link estendido (`after:` sobre o cartão) para o link interno não aninhar `<a>` em `<a>`; gráfico do hero sem `tabIndex`/`role="application"` (`accessibilityLayer={false}`). Abaixo de `sm` as pílulas de visão quebram em duas linhas em vez de rolar escondendo a quarta. Visão vinda por `?visao=` fica lembrada e a lembrada aparece na URL.
- 2026-09-22 — Critique re-run (28/40). **A meta do hero vem de Metas** (mesma conta do Metric Card; `goal` estático saiu de `HOME_VIEWS`): definir uma meta pelo "sem meta · definir" muda o hero e o cartão na hora. Metas passa a aceitar todas as métricas do Início (Pedidos · Leads · Sessões · Ticket médio · Novos clientes · CTR · CPM). Abas de visão em uma linha com rolagem e esmaecimento no celular (quebrar linha afastava o sublinhado da hairline). Bloco secundário do hero alinhado à esquerda no celular.
- 2026-09-22 — **Estado sem conexão (PD-030)**: cartão de meta e hero cuja fonte está fora do ar viram cartão tracejado "Shopify desconectada · sem dado novo desde 19 Set · Conectar" (o hero navy perde número e gráfico). Mapa KPI → fonte em `src/lib/sources.ts`. **Visão como "Visão ▾" no header foi considerada e recusada**: o header é contexto global de todas as telas (Empresa · Período · Comparação); a visão é local do Início e fica como abas.
- 2026-09-22 — Critique geral. **Em acompanhamento (PD-031)**: decisões registradas saem de "Precisa de ação" e ganham bloco próprio com "verificar em 26 Set" — antes o alerta sumia da Home e a contagem caía sem nada ter mudado no mundo.
- 2026-09-22 — **Header que faz efeito (PD-033)**: "sem comparação" esconde todo Δ e a escolha vira o rótulo ao lado do número; período fora do seed mostra a faixa "Sem dado para Ago 01–31" com volta. Achado cuja fonte caiu é marcado em "Precisa de ação" (PD-030 ampliada).
- 2026-09-22 — Critique 2ª rodada. **Frase executiva e "O que mudou" sujeitos à lacuna de fonte (PD-030)**: com Shopify fora, a frase diz o que está sem dado em vez de afirmar "Receita cresce", e a leitura da IA leva a data do último dado.
- 2026-09-22 — Análise de usabilidade (`usability-review.md` U5 · U9). **"O que mudou" só aponta as fontes que as leituras usam** (cada mudança declara as suas): a Nuvemshop desconectada abria o bloco com alerta vermelho sem nenhuma leitura depender dela. **Em acompanhamento mostra o critério** da decisão ("CPL de 7 dias ≤ R$ 52 (limite da regra) · hoje R$ 58") ao lado de "verificar em 26 Set".
- 2026-09-22 — **Orçamento como história (PD-038)**: "Precisa de ação" ganha o B1 "Investimento projetado 47% acima do orçamento" (alta) e passa a 4 itens; a fila segue severidade × recência, então o B1 abre a lista. A **frase executiva cita o item mais grave** ("4 pontos precisam de atenção; o mais grave: …") em vez da cauda fixa "CPL segue acima da meta". A oportunidade do Google diz "79% do ritmo previsto" e "O que mudou" troca a linha do Google pela do estouro da conta. O cartão Investimento ("acima do ritmo") agora tem achado correspondente.
- 2026-09-22 — **Visões por empresa (PD-040)**: sem loja, E-commerce e Vendas saem das abas (não ficam desabilitadas: a clínica não tem o que ligar ali pelo Início), Marketing troca o ROAS por leads e a visão padrão é a da empresa (Geração de demanda na Clínica Aurora); `?visao=ecommerce` numa empresa sem loja cai na padrão. **Oportunidades vazio diz isso** ("Nenhuma oportunidade aberta agora") em vez de um título sem nada embaixo; sem loja, explica que as regras de oportunidade pedem receita ou loja.
- 2026-09-23 — **Conectar de verdade (PD-043)**: cartão e hero com lacuna dizem o estado da fonte ("Meta Ads desconectada" · "… com autorização expirada" · "… em primeira sincronização") e o link abre o conectar daquela fonte (`/integrations?conectar=meta`). Em primeira sincronização não há o que conectar: "Importando o histórico da conta: os números chegam quando a sincronização terminar" + "Ver Integrações". A frase executiva e "O que mudou" usam o mesmo rótulo.
- 2026-09-23 — **Achados fora do menu (PD-044)**: "Ver todos" de Precisa de ação é a porta dos Achados, que acendem Início no menu.
- 2026-09-23 — Limpeza de slop (PD-046) e cruzamento com o PRD: "O que mudou" com evidência em prefixo ("dado: …", PD-016) e a atribuição quieta "leitura por IA" no lugar do selo "IA"; contagem igual nos três blocos ("Precisa de ação · 4" · "Em acompanhamento · 1" · "Oportunidades · 2"; sai a pílula vermelha; bloco vazio sem número); **Oportunidades some quando não há nenhuma** (sai o parágrafo sobre as regras, PD-040) e sai a estrela de cada linha; severidade em caixa de frase; linha do item "{entidade} · {evidência}"; em acompanhamento, "Verificar em 26 set" e o critério em linha própria; destaque "90% da meta de R$ 200.000 · dia 19 de 30" (custo: "93% do orçamento de R$ 45.000"); sem meta, "Definir meta"; fonte fora do ar "Shopify desconectada, sem dado novo desde 19 set. 4 achados precisam de ação."; resumo "N achados precisam de ação. Mais grave: …". "vs mesmo período do ano anterior" (sem dado) esconde o Δ e mostra a `PeriodGap comparison` (PD-033). **Sem mudança** no anel dos cartões, no ícone do destaque e na ordem no celular (versão "H"): vai como Q34.
- 2026-09-23 — **Q34 B · Q35 A · Q38 B · Q42 B, respondidas com "pode decidir o melhor"** (PD-047 · PD-048 · PD-051 · PD-054). Ficam o anel, o ícone do destaque e a marca de status (versão "H"). O **anel lê valor ÷ alvo em toda métrica**: do topo no sentido horário, volta completa = alvo, com um traço no topo; acima do alvo, o excedente corre numa segunda volta mais escura (até +100%). Nas cumulativas, anel e linha leem a **projeção do mês**: "projeção R$ 66.300 · orçamento R$ 45.000" (antes "−R$ 3.000 · meta R$ 45.000" ao lado de "acima do ritmo"); o alvo vem da meta viva, então editar a meta muda o cartão. **Celular**: destaque → Precisa de ação → cartões → Em acompanhamento → Oportunidades → O que mudou (ordem visual; em `lg`+ nada muda). **Norte fala conversões e CPA**: Geração de demanda = "Conversões" com "R$ 50 CPA"; cartões com CPA; frases "…e CPA acima da meta…" e "Conversões crescem e a taxa de conversão está na meta, mas o CPA segue acima dela."; O que mudou "CPA +21% na Prospecção | Coleção Primavera". CTR e CPM abrem Desempenho › Mídia (PD-049). Sem blocos "recentes" (PD-051). A projeção vai ao Perguntar à IA; no destaque fica só na descrição `sr-only`, porque a linha visível já tem dois "·".

```
┌ Investimento ───────────────────────────┐
│ R$ 42.000  +8% vs período anterior   ◯↻ │  anel: volta completa = orçamento;
│ ✕ acima do ritmo                         │  a projeção (147%) passa do traço do
│ projeção R$ 66.300 · orçamento R$ 45.000 │  topo e corre na segunda volta
└──────────────────────────────────────────┘
celular: destaque → Precisa de ação → cartões → Em acompanhamento → Oportunidades → O que mudou
```


**Revisão 2026-09-26 (PD-067 · PD-068 · PD-069, Q52–Q56 · Q66).** Vale sobre o que está acima.

Purpose: em < 30 s: como estou contra o plano, para onde vou no ritmo atual, o que precisa de ação, o que pode melhorar, o que vai bem.
User sees: 1 cabeçalho: título, **frase de ritmo** da visão ("Investimento: R$ 42.000 de R$ 45.000 no dia 19. No ritmo atual, R$ 66.300 no fim do mês.") e a contagem de ação · abas das visões escolhidas + Personalizar · 2 **destaque** navy da visão com a série do mês, a linha da meta e a **projeção pontilhada até o dia 30** · 3 **cartões** da visão (4, ou 6 no Marketing) · 4 **Insights** (Precisa de ação · Pode melhorar · Indo bem) · 5 **painel da visão** (De onde vem · Tráfego por canal · Funil de vendas · Produtos) · 6 Em acompanhamento.
Primary actions: Investigar (achado) · cartão → dashboard de origem · Personalizar visões · Conectar (visão sem conector) · Definir MQL.
States: visão sem conector (CRM · loja): destaque vira "precisa de CRM (adicional)" com o que a visão lê e Conectar, e o painel mostra o funil desenhado sem número · MQL sem critério · CRM sincronizando.

```
┌ Início ─────────────────────────────────────────────────────────────────────────────┐
│ Investimento: R$ 42.000 de R$ 45.000 no dia 19. No ritmo atual,       [Personalizar] │
│ R$ 66.300 no fim do mês. 4 achados precisam de ação.                                 │
│ 1–30 set · dados até 19 set                                                          │
│ Geração de demanda   Marketing   Vendas   E-commerce                                 │
│ ──────────────────────────────────────────────────────────────────────────────────── │
├──────────────────────────────┬──────────────────────────────────────────────────────┤
│ ▓ Conversões          840    │ CPA R$ 50 ✕ acima do teto   Taxa de conv. 2,1% ✓      │
│ ▓ R$ 50 CPA · +11%           │ Investimento R$ 42.000 ✕   MQL · Defina o critério    │
│ ▓ ~~~~~~~~~~~······ meta     │                                                      │
│ ▓ no ritmo: 1.330 em 30 set  │                                                      │
├──────────────────────────────┴───────────────┬──────────────────────────────────────┤
│ Insights · 9                    leitura por IA│ De onde vem                          │
│ Precisa de ação · 4                Ver todos  │ Pago     840  ████████████▌   68%    │
│  ⚠ Investimento projetado 47%…    Investigar  │ Orgânico 400  ██████          32%    │
│ Pode melhorar · 3                             │ Meta Ads 520 · Google Ads 320 ·      │
│  ● Google Ads: orçamento ocioso   Abrir       │ busca orgânica 210 · direto 130 …    │
│    dado: 79% do ritmo, ROAS 5,1x              ├──────────────────────────────────────┤
│ Indo bem · 2                                  │ Em acompanhamento · 1                │
│  ✓ Receita +12%   dado: Busca concentrou…     │                                      │
└───────────────────────────────────────────────┴──────────────────────────────────────┘
Personalizar (diálogo): ☑ Geração de demanda (abre primeiro ◉) ☑ Marketing ☑ Vendas ☑ E-commerce
                        visão sem conector: "precisa de CRM (adicional)" · "precisa de loja (adicional)"
Vendas (Clínica Aurora, CRM):  Leads 465 → MQL 290 → Avaliações 140 → Tratamentos 38 · R$ 133 por avaliação · R$ 489 por venda
Vendas (Norte, sem CRM):       destaque "Vendas precisa de CRM (adicional)" + Conectar CRM; funil desenhado sem número
celular: destaque → Insights → cartões → painel da visão → Em acompanhamento
```

Decision log
- 2026-09-26 — **Revisão de 24/09**. Visões na ordem Geração de demanda (padrão em toda empresa) · Marketing · Vendas · E-commerce; a pessoa escolhe quais aparecem e qual abre primeiro (Personalizar, guardado da pessoa em `home:visoes`); por padrão as quatro, sem E-commerce na empresa sem loja. **Conteúdo por visão**: Demanda = resultado (+custo) · custo · taxa de conversão · investimento · MQL, painel De onde vem (pago × orgânico; Norte: 840 conversões de mídia e 400 pedidos orgânicos, que fecham com os 1.240 pedidos); Marketing = sessões (+visualizações de página) · tempo médio de sessão · seguidores (Instagram pela conexão da Meta) · impressões · CTR · frequência · investimento, painel Tráfego por canal; Vendas = vendas do CRM (+custo por venda) · reuniões · custo por reunião · custo por venda · taxa de lead para venda, painel Funil; E-commerce = receita (+investimento) · ROAS · pedidos · ticket médio · taxa de conversão, painel Produtos (5 que mais vendem e os com oportunidade). **Frase de ritmo** no lugar da frase executiva: a cumulativa principal da visão contra o plano e a projeção do mês (PD-054), mais a contagem de ação; o destaque desenha a projeção pontilhada até o dia 30. **Insights** substitui Precisa de ação, Oportunidades e O que mudou (cada leitura no grupo dela; a que repete achado aberto some). Cartão sem fonte (seguidores sem Instagram, MQL sem critério) diz o que falta e onde resolver, sem número. Degradê da área do destaque sai (preenchimento chapado a 18%).

- 2026-09-26 — Implementação da revisão. **Clínica Aurora, De onde vem**: todos os 465 leads chegam por campanha e o formulário não guarda a origem de quem chega sem UTM, então o orgânico aparece como lacuna dita ("Orgânico não medido: contatos por WhatsApp e ligação não viram evento no GA4" + Ver achado), não como zero. **Vendas sem CRM** não conta como fonte fora do ar na frase do topo (a frase segue o ritmo do investimento). A projeção do destaque usa a de Metas quando há meta cumulativa e o ritmo do mês quando não há. "Definir meta" só aparece em métrica que Metas aceita (as de marca não têm). Na Aurora os nomes das etapas vêm do CRM (avaliação, tratamento).
- 2026-09-29 — **Geist (PD-076)**: anel de meta e ícone do destaque ficam (PD-047), mais quietos: anel de 44px com traço de 3px e a marca do status em 14px; o ícone do destaque sem o ladrilho. "Investigar" e as ações das linhas em texto secundário que acende no hover (o cobalto fica para link). "Personalizar" como botão outline, sem ícone. h1 em Sora 24px.
- 2026-09-29 — **Sem anel (PD-077, decisão do usuário: "B, tira o anel")**: o anel sai dos cartões de métrica; o status fica na marca com o rótulo e na distância ou na projeção. O ícone do destaque continua, sem ladrilho.
- 2026-10-01 — **Empresa real com a Meta Ads (fase 3 · PD-083 · Q79 A · Q80 A)** (`inicio-empresa-real.tsx`). Um painel só da mídia: sem as abas de visão até haver GA4, loja ou CRM, sem "O que mudou" até a IA (fase 4).

```
Início
Conversões: 310 de 400 até o dia 24. No ritmo atual, 400 no fim do mês. 2 achados precisam de ação.
Meta Ads · Loja Teste Principal · atualizada até 14:05 de hoje
┏━ Conversões ━━━━━━━━━━━━━━━━━━━━━━━━━━┓ ┌ CPA ──────────┐ ┌ ROAS ─────────┐
┃ 310  +12% vs período anterior  R$ 39,70 CPA ┃ │ R$ 39,70  Δ   │ │ 3,2x  Δ       │
┃ 78% da meta · dia 24 de 31            ┃ ├ Investimento ─┤ ├ CTR ──────────┤
┃ ▁▂▃▅▆ acumulado  ┄┄ no ritmo atual    ┃ │ R$ 12.300     │ │ 1,4%          │
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛ └───────────────┘ └───────────────┘
┌ Precisa de ação · 2 ───────────────────┐ ┌ Em acompanhamento · 1 ─────────┐
│ ⚠ CPA +38% na Prospecção               │ │ CPA +38% na Prospecção          │
│   Prospecção · desde 28 set            │ │ verificar em 5 out              │
│   dado: CPA R$ 58 nos últimos 7 dias … │ ├ Oportunidades ─────────────────┤
│ Ver todos os achados                   │ │ (B2 com ROAS na meta, D3)       │
└────────────────────────────────────────┘ └─────────────────────────────────┘
```
  Cartões pelo vocabulário (PD-048): quem vende vê CPA · ROAS · Investimento · CTR; quem capta, CPL · CTR · Investimento · CPM. Com meta, o cartão diz o status e a distância (o rótulo de Metas); sem meta, "Definir meta" leva a Metas com a métrica escolhida. Fora do mês corrente o destaque mostra o número do período e, no rodapé, os dias que ele cobre ("24–30 set"), sem meta nem projeção. No dia 1 o período abre nos últimos 7 dias, porque "Este mês" ainda não tem dia fechado. Investimento não ganha cor no Δ: subir ou cair não é bom nem ruim por si (quem diz é o ritmo do orçamento, B1 · B2). Fonte sem dado: a lacuna; fonte em falha com dado: a faixa da fonte acima do conteúdo.
- 2026-10-01 — **Insights com a IA (fase 4 · PD-084 · Q86 A · PD-068)** (`inicio-empresa-real.tsx`). Precisa de ação e Oportunidades viram um cartão **Insights**, como nos exemplos: Precisa de ação (os achados abertos, até 3, e Ver todos os achados), Pode melhorar (as oportunidades das regras e o que a IA leu no dia) e Indo bem (só a IA). A IA escreve uma vez por dia, depois da revisão da madrugada, sem gastar crédito; o item que fala de uma campanha leva a ela. "leitura por IA" só aparece quando a IA escreveu algo do cartão. Em acompanhamento fica ao lado; sem ele, Insights ocupa a largura.

```
┌ Insights · 5 ───────────────────────────────────────────── leitura por IA ┐ ┌ Em acompanhamento · 1 ┐
│ Precisa de ação · 3                              Ver todos os achados     │ │ CPA +60% na Prospecção │
│  ⚠ CPA +60% na Prospecção · dado: CPA R$ 160 vs R$ 100                    │ │ verificar em 8 out     │
│ Pode melhorar · 1                                                         │ └────────────────────────┘
│  Remarketing com o menor CPA          dado: CPA R$ 100 nos últimos 7 dias │
│                                       recomendação: testar mais orçamento │
│ Indo bem · 1                                                              │
│  CTR estável                          dado: CTR parecido nas duas semanas │
└───────────────────────────────────────────────────────────────────────────┘
```

---

## SCREEN 02 Performance / Explorer · PD-003 · PD-013

Purpose: responder "quanto, onde, comparado a quê" sobre mídia + analytics; preset "Visão geral" → visão personalizada na mesma superfície.
Entry: nav · Home KPI Growth · Insight "Investigate" (chega filtrado) · Ask AI.
Context: company · período · comparação · fontes Growth · estado da visão (preset ou controles). Ask AI abre com a visão atual (métricas · dimensão · filtros).
User sees: 1 sub-nav Explorer · Campaigns · 2 controles (preset · métricas · dimensão · filtros · viz) · 3 KPI strip das métricas escolhidas vs meta · 4 chart · 5 tabela por dimensão ordenável, ⚠ de Intelligence, totais, expand inline.
Primary actions: alterar controles (sai do preset) · ordenar · expand ↓ Campaign → Ad Set / Ad Group → Ads · linha → Campaign Detail.
Secondary actions: voltar ao preset · comparação · viz · Ask AI · + Report · salvar visão (UNCERTAIN).
Output: visão respondida · campanha escolhida.
Next: Campaign Detail · Insight Detail (⚠) · Reports.
States: sem conexão Growth · sync parcial ("fonte X até dd/mm") · dimensão sem dados · filtro vazio · métrica indisponível na fonte ("—" + fonte) · muitas linhas (top 50 + "resto") · preset alterado (chip "personalizado · voltar").

Decision log
- 2026-09-19 — Implementada (alta fidelidade, seed Acme; 8 campanhas fecham com os KPIs). Tabela = shadcn Table + TanStack Table **v8** (API que a doc do shadcn usa; v9 muda a API). Sorting em Spend · Conversions · CPL · ROAS; indicador só na coluna ordenada / hover. Colunas numéricas = métricas selecionadas (Metrics faz o papel de column visibility). Filtros (Platform · Status · Attention) em DropdownMenu com checkbox; tabela, KPIs, chart e contexto do Ask AI reagem.
- 2026-09-19 — Chart: uma superfície, métrica selecionável por tabs pequenas (default CPL); atual sólida · anterior tracejada · meta pontilhada; Viz Line ou Bar (barras + linha anterior). Eixo Y de razão (CPL · ROAS) não parte de 0 em linha; volumes e barras partem de 0.
- 2026-09-19 — Drill inline: Campaign → Ad Sets (Meta) / Ad Groups (Google) com rótulo do nível; Dimension Platform → Platform → Campaigns → Ad Sets/Ad Groups. Sem rota para níveis abaixo de campanha (PD-015). Ids de linha estáveis (expansão não "salta" ao filtrar).
- 2026-09-19 — Tabela sem moldura: superfície contínua (header com linha, rows divididas, footer de totais com fundo sutil). ⚠ de Intelligence só nas campanhas com item ativo; sem colorir células fora da meta. Sub-nav "Campaigns" (02.2) visível mas inativa até o contrato.
- 2026-09-19 — Presets seed: Visão geral · Por campanha · Eficiência · Aquisição alteram só o estado da tela; qualquer controle → "Personalizado · voltar". + Report navega para /reports (placeholder).
- 2026-09-21 — Critique Impeccable (25/40) → correções: (a) Δ do KPI strip calculado do conjunto **filtrado** (série diária atual × anterior), não mais os deltas globais; filtro vazio mostra "—" e um estado próprio com "Limpar filtros" (chart e tabela somem); (b) ⚠ da tabela vira link para o Insight Detail (contrato: Next → Insight Detail); linha de plataforma não herda o ⚠ da campanha; (c) toolbar em pt-BR (Preset · Métricas · Dimensão · Filtros · Gráfico) e o valor de Filtros diz **qual** filtro está ativo; (d) KPI strip com container query (2 colunas em largura estreita); tabela com primeira coluna sticky para rolagem horizontal; (e) a11y: `aria-sort`, `scope=col`, `aria-level`, nomes dos dropdowns = rótulo + valor, seletor de métrica do chart como botões `aria-pressed` (não tabs), chart com `title`/`desc`; (f) Viz Bar usa ComposedChart (a linha "anterior" não renderizava em BarChart); status Paused/Learning em muted (status não é risco); sub-nav no padrão Tabs Rhea; rodapé conta campanhas, não linhas; subtítulo cita só as fontes com métrica na tela (Meta · Google). Estados restantes do contrato (sem conexão · sync parcial · métrica indisponível · top 50) → passada `harden` transversal.
- 2026-09-21 — **Linguagem do painel (decisão do usuário, 2026-09-21)**: a tela passa a viver sobre canvas Cloud como o Início — faixa de KPI em cartões (ícone da métrica, valor, Δ, pílula de status com o rótulo de Metas), toolbar do Explorer numa barra branca, sub-nav com item ativo navy, gráfico em cartão com área sob a série atual e métrica selecionada em cobalto, tabela em cartão com cabeçalho Cloud e status como pílula com ponto (ligado · em andamento · parado · sem estoque). O toolbar próprio do Desempenho foi substituído pela gramática compartilhada (`explorer-controls`), que o E-commerce já usava.
- 2026-09-22 — Critique P1: abaixo de `sm` a tabela (`DataTable`) **vira blocos**: nome + estado em cima, métricas rotuladas em 2 colunas embaixo, total no rodapé. A rolagem horizontal escondia justamente a coluna que motivou a visita (CPL) sem nenhuma afordância.

```
┌───────────────────────────────────────────────────────────────────────┐
│ Acme ▾                                Sep 01–30 ▾   vs prev ▾   Ask AI│
├───────────────────────────────────────────────────────────────────────┤
│ Performance          Explorer · Campaigns                             │
├───────────────────────────────────────────────────────────────────────┤
│ Preset: Visão geral ▾  │ Métricas: Spend · Conversions · CPL · ROAS ▾ │
│ Dimensão: Campaign ▾   │ Filtros (2) ▾ │ Viz: line ▾ │ + Report       │
├───────────────────────────────────────────────────────────────────────┤
│ Spend R$42k +8%   Conversions 840 +11%   CPL R$50 ● -4%   ROAS 4.3x ● │
├───────────────────────────────────────────────────────────────────────┤
│  ▲ CPL                                              ─ meta R$45       │
│  │          ╭───╮                                                     │
│  │    ╭─────╯   ╰────╮      ╭────                                     │
│  │────╯              ╰──────╯          ····· período anterior         │
│  └────────────────────────────────────────────────────────────▶       │
├───────────────────────────────────────────────────────────────────────┤
│ Campaign ▾                  Plat.    Spend    Conv.   CPL ▼    ROAS   │
│ ▾ Campanha X            ⚠   Meta     R$12k    180     R$67     2.9x   │
│    ▸ Ad Set Lookalike 1%    Meta     R$ 5k     60     R$83 ⚠   2.1x   │
│    ▸ Ad Set Interesses      Meta     R$ 4k     70     R$57     3.4x   │
│ ▸ Campanha Y                Google   R$10k    260     R$38     5.1x   │
│    (expand → Ad Groups)                                               │
│ ▸ Campanha Z                Meta     R$ 8k    200     R$40     4.4x   │
│   … 9 campanhas                      R$42k    840     R$50     4.3x   │
└───────────────────────────────────────────────────────────────────────┘
```

- 2026-09-22 — **Estado sem conexão (PD-030)**: `SourceGap` (Meta Ads · Google Ads) sob o cabeçalho: "X desconectada. Os dados abaixo param em 19 Set e não atualizam até reconectar" + Conectar.
- 2026-09-22 — `PeriodGap` (PD-033) sob o cabeçalho. Trocar de preset não reclama mais no console: a ordenação é saneada no render quando a métrica sai das colunas (`Column with id 'spend' does not exist`).
- 2026-09-22 — Critique 2ª rodada. **A comparação do header vale aqui (PD-033)**: "sem comparação" esconde os 4 Δ da faixa, a série anterior, a legenda, a linha do tooltip, o rodapé de fonte e a menção na descrição acessível. Faixa de KPI ganha "sem meta · definir" com a métrica pré-selecionada.
- 2026-09-22 — **Empresa sem receita (PD-040)**: o ROAS sai das métricas, da tabela, do gráfico e da visão Eficiência (que fica só CPL) — 0,0x seria um número falso. Na clínica a conversão se chama Leads. Totais, série e Δ vêm do seed da empresa ativa.
- 2026-09-23 — **Desempenho sai do menu e vira o dashboard de Marketing (PD-044)**: Entry passa a ser Inteligência › Dashboards (Marketing → Visão geral · Geração de demanda → Aquisição, `?visao=<preset>`), KPIs do Início, achados e paleta. "Dashboards" no topo leva de volta; no menu, Dashboards fica aceso. A faixa `SourceGap` ganha o estado de primeira sincronização (PD-043): "Os dados abaixo são da conta anterior e param em 19 Set; os da conta nova chegam quando a sincronização terminar".
- 2026-09-23 — Limpeza de slop (PD-046) e fonte única de meta: breadcrumb "Dashboards › Desempenho"; subtítulo "Meta Ads e Google Ads · dados até 19 set"; sai o rodapé "vs período anterior · fonte"; vazio sem tracejado; controle de visão sem rótulo ("Visão geral ▾", corrige "Visão Visão geral"); Métricas "Todas" / "3 de 4" e Filtros "Todos" / "2 ativos"; grupo **Achados › "Só com achado aberto"** (lê a triagem; era "com item de Intelligence"); "Campanhas" no lugar de "Campaigns"; alerta "Investigar: {alerta}"; "Ativa" em texto quieto (pílula só na exceção); aba Campanhas com "em breve" à vista. **Metas da faixa e do gráfico lidas de Metas** (`lib/kpi-goal`): conta inteira → metas da empresa (Investimento passa a mostrar o orçamento por ritmo; antes "sem meta" com R$ 45.000 definidos); uma plataforma → as metas dela; outro recorte → nota "As metas valem para a conta inteira, não para este recorte."; `PeriodGap comparison`. No celular, a tabela vira duas linhas por campanha (nome e estado · métricas corridas).
- 2026-09-23 — **Métricas de mídia (Q36 A · PD-049) e vocabulário (PD-048)**. Impressões, Cliques, CTR, CPM e Custo por clique entram no seletor de métricas (grupo próprio, com separador), nas colunas, na faixa, no gráfico e nos totais, com drill por plataforma, campanha e conjunto ou grupo; o Δ do CTR vem em pp; métrica de razão não parte de 0 no gráfico de linha; "custo por clique" com centavos (R$ 2,29), CPM em reais inteiros e CTR com uma casa, como no Início. Visão **"Mídia"** (`?visao=midia`): Investimento · Impressões · CTR · CPM · Custo por clique, gráfico em CPM, ordenada por investimento; os cartões CTR e CPM do Início abrem aqui. Totais iguais ao Início: Norte CTR 1,4% e CPM R$ 32; Aurora CTR 1,6% e CPM R$ 24. Métricas "4 de 9" na Visão geral da Norte e "3 de 8" na Aurora. A faixa compõe `KpiCell` direto: acima de 6 métricas, duas linhas equilibradas; "Definir meta" só onde Metas oferece meta (CTR e CPM sim; impressões, cliques e custo por clique não). Norte: coluna e faixa "CPA", alerta "CPA +21% em 7 dias". Os botões de métrica do gráfico quebram linha a 390px.

```
┌ Mídia ▾ │ Métricas 5 de 9 ▾ │ Dimensão Campanha ▾ │ Filtros Todos ▾ │ Gráfico Linha ▾ ┐
│ Investimento   Impressões    CTR     CPM     Custo por clique                  │
│ R$ 42.000      1.312.500     1,4%    R$ 32   R$ 2,29                            │
├────────────────────────────────────────────────────────────────────────────────┤
│ Campanha                        Investimento  Impressões  CTR   CPM   Custo por clique │
│ Prospecção | Coleção Primavera  R$ 12.000     382.799     1,4%  R$ 31 R$ 2,27   │
│ Total · 8 campanhas             R$ 42.000     1.312.500   1,4%  R$ 32 R$ 2,29   │
└────────────────────────────────────────────────────────────────────────────────┘
```
- 2026-10-01 — **Empresa real com a Meta Ads (fase 3 · PD-083 · Q83 A)** (`desempenho-empresa-real.tsx` · `components/midia-real.tsx`). Sem sub-nav, preset, dimensão e Plataforma: uma fonte só.

```
Desempenho                                                       Status: Todas ▾
Meta Ads · Loja Teste Principal · atualizada até 14:05 de hoje
┌ Investimento ┐ ┌ Conversões ┐ ┌ CPA ───────┐   vendas: + ROAS · CTR · CPM
│ R$ 1.820 +30%│ │ 14  0%     │ │ R$ 130 +30%│   leads:  CPL · CTR · CPM · CPC
└──────────────┘ └────────────┘ └────────────┘   Δ pela comparação do topo; com meta, o status
[Investimento] [Conversões] [CPA] [ROAS]   ── atual · Últimos 7 dias  ┄ período anterior  ┈ meta
Campanha              Status     Investimento ↓  Conversões  CPA      ROAS   CTR
▾ Prospecção ⚠        Ativa      R$ 1.120        7           R$ 160   1,2x   1,8%
  ▾ Interesses        Ativa      R$ 1.120        7           R$ 160   1,2x   1,8%
      Vídeo 1         Ativa      R$ 1.120        7           R$ 160   1,2x   1,8%
› Remarketing         (Pausada)  R$ 700          7           R$ 100   1,9x   1,8%
Total · 2 campanhas              R$ 1.820        14          R$ 130   1,5x   1,8%
```
  Status: Todas · Ativas · Pausadas e encerradas. ⚠ = achado aberto da campanha, leva ao detalhe dele. Conjuntos e anúncios carregam ao abrir a linha. Só entram campanhas com investimento no período; sem nenhuma, "Nenhuma campanha com investimento nos últimos 7 dias.". Status em texto e pílula só fora de Ativa (PD-046). Cor do Δ: custo que sobe e resultado que cai em vermelho; investimento sem cor. Gráfico sem animação, como os demais.

---

## SCREEN 02.3 Campaign Detail · PD-003 · PD-015 · PD-016

Purpose: entender uma campanha — resultado vs meta, tendência, onde dentro dela está o problema — e agir.
Entry: tabela do Explorer / Campaigns · Home / Insight · Ask AI.
Context: company · período · comparação · campanha (plataforma · objetivo · budget · landing). Ask AI abre com a campanha + período + insights ativos.
User sees: 1 cabeçalho (breadcrumb · plataforma · status · objetivo · budget · landing) · 2 KPI strip vs meta e Δ · 3 chart da métrica selecionada vs meta · 4 Intelligence da campanha (padrão compacto de evidência) · 5 níveis inline Ad Set / Ad Group → Ads, ordenáveis, com ⚠ · 6 produtos relacionados (UTM / landing; sem atribuição proprietária) · 7 ações.
Primary actions: expand Ad Set / Ad Group → Ads · insight → Detail · Ask AI · Agent (Creative · Landing).
Secondary actions: métrica do chart · comparação · meta da campanha → Goals · + Report · ação assistida (pausar · budget) → Action Preview quando a API permitir.
Output: diagnóstico localizado + ação.
Next: Insight Detail · Conversa com o agente · Action Preview · Product Detail · Explorer.
States: pausada / encerrada (badge, período limitado) · sem meta · tracking insuficiente (bloco 6 → "relação indisponível" + CTA Agent Tracking) · sync parcial · plataforma sem nível intermediário · ação indisponível (API) · id inválido ("Campanha não encontrada" + voltar ao Explorer).

Decision log
- 2026-09-19 — Implementada (alta fidelidade) sobre o seed de Performance (mesmos números do Explorer; Campanha X com Ad Sets explícitos do contrato). Sem toolbar do Explorer: contexto forte → KPI strip (Δ próprios da campanha) → 1 chart (métrica por tabs, default CPL; atual · anterior · meta) + rail de Intelligence (8/4) → tabela Ad Sets / Ad Groups → Ads → produtos relacionados → ações.
- 2026-09-19 — Rail de Intelligence = resumo + entrada (título · desde · DADO · INTERPRETAÇÃO/HIPÓTESE só quando existem · Detail →). Nunca "causa:"; o Insight Detail completo fica em 04.1. Campanha sem itens → "Nenhum item ativo".
- 2026-09-19 — Níveis: shadcn Table + TanStack v8, título e coluna com o nome da plataforma (Ad Set · Ad Group), expand inline até Ads (colunas Spend · Conversions · CPL · CTR; ROAS "—" em ads, CTR "—" em sets). Sem rotas Ad Set / Ad Detail (PD-015). ⚠ de Intelligence também no nível (Lookalike 1%).
- 2026-09-19 — Produtos relacionados só com tracking (PD-019): lista + "Relacionados por landing / tracking. Não é atribuição." · sem tracking → bloco "Tracking insuficiente" + CTA "Melhorar tracking" (→ Agents), sem bloquear a tela. Campanha Y (Google) valida esse estado.
- 2026-09-19 — Ações contextuais (PD-018): "Ask AI sobre esta campanha" abre o Sheet com contexto Campaign · Platform · Metrics · insights ativos; Agent ▾ Creative · Landing Page (→ /agents); Report (→ /reports); More ▾ Adjust budget · Pause campaign desabilitados com aviso "Available when connected actions are enabled" (Action Preview fica para 04.1/04.2).
- 2026-09-19 — Status como único badge (outline); plataforma, objetivo, budget e landing em texto. Breadcrumb Performance › Campaigns › nome.
- 2026-09-21 — Critique Impeccable (24/40) → correções: (a) chart e rail empilham abaixo de `lg` (a tela quebrava a 390px); (b) **meta da conta não é meta da campanha**: o KPI strip da campanha não mostra mais `meta R$ 45` como se fosse da campanha — uma linha única "Sem metas próprias desta campanha · Definir meta da campanha" (→ Goals, ação secundária do contrato) e a linha do gráfico passa a se chamar "meta da conta"; (c) Δ da campanha vem da série dela (campanhas sem Δ próprio não herdam mais os da conta); (d) severidade do rail vem do dado (`CampaignInsight.severity`) e usa o `SeverityMark` compartilhado — antes era derivada da posição na lista e divergia do Feed; (e) status Paused/Learning ganha `statusSince` no badge + nota "série inclui o período antes da pausa" (estado "período limitado"); (f) níveis: totais da campanha no rodapé (referência para julgar um Ad Set), ⚠ vira link para o Insight Detail, `scope`/`aria-sort`/`aria-level`, nomes truncados, estado "sem níveis"; (g) breadcrumb sem o item "Campaigns" duplicado (a aba ainda não tem contrato); (h) ações em pt-BR (Ações assistidas · Ajustar budget · Pausar campanha · Mais ações); (i) foco visível na superfície do Recharts (`globals.css`) e status da meta com texto acessível, não só cor.
- 2026-09-21 — **Linguagem do painel (decisão do usuário, 2026-09-21)**: a tela passa a viver sobre canvas Cloud como o Início — faixa de KPI em cartões (ícone da métrica, valor, Δ, pílula de status com o rótulo de Metas), toolbar do Explorer numa barra branca, sub-nav com item ativo navy, gráfico em cartão com área sob a série atual e métrica selecionada em cobalto, tabela em cartão com cabeçalho Cloud e status como pílula com ponto (ligado · em andamento · parado · sem estoque). Gráfico e rail de Inteligência em cartões de mesma altura; Produtos relacionados em cartão; "Ad Set / Ads" da tabela de níveis viram "Conjunto de anúncios / Anúncios" (PD-015 · PD-023).
- 2026-09-22 — Critique P1: abaixo de `sm` a tabela (`DataTable`) **vira blocos**: nome + estado em cima, métricas rotuladas em 2 colunas embaixo, total no rodapé. A rolagem horizontal escondia justamente a coluna que motivou a visita (CPL) sem nenhuma afordância.

```
┌───────────────────────────────────────────────────────────────────────┐
│ Acme ▾                                Sep 01–30 ▾   vs prev ▾   Ask AI│
├───────────────────────────────────────────────────────────────────────┤
│ Performance › Campaigns › Campanha X              Meta Ads · ● Active │
│ Conversões · Budget R$500/dia · Landing /promo-z                      │
├───────────────────────────────────────────────────────────────────────┤
│ Spend R$12k +15%   Conversions 180 -5%   CPL R$67 ● +21%   ROAS 2.9x ●│
├───────────────────────────────────────────┬───────────────────────────┤
│  ▲ CPL                          ─ meta    │ Intelligence            2 │
│  │                  ╭────────             │ ⚠ CPL +21% em 7d          │
│  │          ╭───────╯                     │   dado: CPM +18%          │
│  │──────────╯                             │   hipótese: CPM pressiona │
│  └─────────────────────────────────▶      │   CPL            → Detail │
│  CPL · Spend · Conversions · ROAS ▾       │ ● Budget subutilizado     │
│                                           │   dado: 62% gasto→ Detail │
├───────────────────────────────────────────┴───────────────────────────┤
│ Ad Sets 4 · Ads 11                                    ordenar: CPL ▾  │
│ ▾ Lookalike 1%              R$5k      60     R$83 ⚠    2.1x           │
│     Ad: Vídeo 15s A         R$3k      30     R$100 ⚠   1.8x           │
│     Ad: Carrossel B         R$2k      30     R$67      2.6x           │
│ ▸ Interesses moda           R$4k      70     R$57      3.4x           │
│ ▸ Remarketing 30d           R$3k      50     R$60      3.8x           │
├───────────────────────────────────────────────────────────────────────┤
│ Produtos relacionados (UTM / landing)          Produto Z · Produto W  │
├───────────────────────────────────────────────────────────────────────┤
│ Ask AI sobre esta campanha  │  Agent: Creative · Landing  │  ⋯        │
└───────────────────────────────────────────────────────────────────────┘
```

- 2026-09-22 — Critique geral. "Relatório" passa contexto (`reportLink`): o wizard abre com nome "<campanha> · Set 01–30", escopo Mídia e as seções da origem — antes caía na lista vazia. O "⋯" com dois itens desabilitados sai: vira uma linha dizendo que ajustar orçamento e pausar chegam com as ações conectadas.
- 2026-09-22 — Análise de usabilidade (U7 · U13). **Rail de Inteligência lê a fila de triagem**: a severidade é a do achado (o rail dizia "alta" para o CPL que o Início e os Achados chamam de "média") e decidido/adiado aparecem como tal ("decidido · verificar em 26 Set"); resolvido e ignorado saem. O `insights` próprio do seed de Desempenho foi removido. **"Relatório" leva a campanha**: o relatório criado fala só dela (KPIs, conjuntos/grupos, fila, próximas ações). Perguntar à IA recebe a campanha como entidade (contrato 05).
- 2026-09-22 — **Página de destino no lugar de Produtos relacionados (PD-040)**: na empresa sem loja o painel mostra o funil da página no GA4 (sessões → formulário iniciado → lead enviado), etapa sobre a anterior e contra o período anterior, destaque a partir de −20% e o envio por dispositivo quando há. Sem funil: rastreamento insuficiente → "Melhorar rastreamento"; campanha de marca → a página inicial não é desta campanha. "Analisar a página" abre o agente com a campanha. O menu Agente ganha Texto (parte da oferta da campanha); níveis sem coluna de ROAS.
- 2026-09-23 — Limpeza de slop (PD-046): subtítulo "Meta Ads · Orçamento R$ 500/dia"; selo ao lado do h1 só em Pausada ou Em aprendizado, com "desde 12 set"; `PeriodGap comparison`; painel lateral **"Achados"** (era "Inteligência") com evidência em prefixo, "Nenhum achado aberto nesta campanha.", "Verificar em 26 set" / "Adiado por 7 dias", sem zero na contagem; níveis sem o selo "ad" e sem "expandir para ver os anúncios", coluna CTR só com nível aberto; faixa de KPIs sem "Definir meta" em cada cartão quando a nota já diz "Sem metas próprias desta campanha" (bug do `hideEmptyGoal`); sai "Ajustar orçamento e pausar chegam com as ações conectadas" (o ajuste existe a partir do achado, PD-034); Página de destino e Produtos relacionados sem "Não é atribuição" ("Relacionados por página de destino (/…) e UTM."; funil "Taxa sobre a etapa anterior · maior queda: …"); id inválido "Esta campanha não existe mais. Voltar a Desempenho".
- 2026-09-23 — **Mídia no detalhe (Q36 A · PD-049)**: faixa e gráfico ganham CTR e CPM; a tabela de conjuntos ganha CTR (em todo nível), CPM, **Alcance** e **Frequência** (Meta Ads; alcance também por anúncio). No Google Ads a célula mostra "—", com "O Google Ads não informa alcance nem frequência desta campanha." no `title` e em `sr-only`. O alcance da campanha não é a soma dos conjuntos (a mesma pessoa aparece em mais de um). Norte (PD-048): "CPA R$ 83 · frequência 3,8" no Lookalike 1%; coluna CPA.
- 2026-10-01 — **Empresa real com a Meta Ads (fase 3 · PD-083 · Q83 A)** (`campanha-empresa-real.tsx`).

```
← Desempenho
Prospecção
Ativa  Objetivo: Vendas  Orçamento: R$ 150 por dia  Meta Ads · atualizada até 14:05 de hoje
[Investimento] [Conversões] [CPA] [ROAS] [CTR] [CPM]   (cartões, Δ pela comparação do topo)
┌ gráfico por dia da campanha ─────────────┐ ┌ Achados da campanha · 3 ──┐
│                                           │ │ ⚠ CPA +60% na Prospecção  │
└───────────────────────────────────────────┘ └───────────────────────────┘
Conjunto          Status   Investimento ↓  Conversões  CPA   ROAS  CTR      (› abre os anúncios)
```
  Campanha que não está na conta: "Campanha não encontrada" e Voltar ao Desempenho. Sem achado, o painel diz "Nada fora do esperado nesta campanha.".

---

## SCREEN 03 Commerce · PD-006 · PD-009 · PD-075

Purpose: responder "quanto a loja vendeu, o que vendeu, quem comprou, comparado a quê, e o que na loja atrapalha a venda"; preset "Visão geral" → visão personalizada (Q12).
Entry: Dashboards › E-commerce · Home KPI Commerce · Insight "Investigate" · Ask AI.
Context: company · período · comparação · lojas (Shopify · Nuvemshop) · GA4. Ask AI abre com a aba e a visão atuais.
User sees: 1 abas Visão geral · Produtos · Clientes · Auditoria (PD-075) · Visão geral: 2 controles (preset · métricas · dimensão Product / Category / Channel / Customer type · filtros · viz) · 3 KPI strip vs meta + Cliques no WhatsApp · 4 chart Revenue × Orders · 5 Funil da loja com a linha por categoria · 6 tabela por dimensão com Δ, ⚠ e expand. Produtos: sem estoque com visita + mais vendidos | mais abandonados. Clientes: base, novos, recompra, tempo entre compras, crescimento e grupos RFV. Auditoria: verificações Ok · Problema · Não medido.
Primary actions: alterar controles · ordenar · linha → Product Detail · problema da auditoria → Achado.
Secondary actions: preset · comparação · viz · Ask AI · + Report.
Output: visão respondida · produto escolhido · problema da loja levado a Achados.
Next: Product Detail · Insight Detail · Reports.
States: sem loja conectada (todas as abas) · sync parcial por loja · sem GA4 (Sessions / CVR "—") · dimensão sem dados · devoluções indisponíveis na fonte ("—") · WhatsApp sem evento em alguma página ("medido só nas …" + Ver auditoria) · verificação que a fonte não expõe (Não medido) · achado da auditoria já tratado em Achados (a verificação diz o estado).

Decision log
- 2026-09-19 — reutiliza a mecânica do Explorer de Performance (preset → métricas + dimensão + filtros → viz → tabela → drill-down); só domínio e métricas mudam. (PD-017)
- 2026-09-19 — Implementada (média fidelidade, mockup) sobre `src/mocks/commerce.ts` (10 produtos; totais fecham com a Home). Presets Visão geral · Produtos · Conversão · Canais; métricas Revenue · Orders · AOV · CVR · Sessions; dimensão Product · Category · Channel (grupos expandem para produtos; Channel usa split por produto); filtros Category · Status. Meta de Revenue no chart = meta do mês / 30 ("meta/dia"). ⚠ e ★ de Intelligence por produto vindos do seed único. Sub-nav "Products" ainda inativa.
- 2026-09-21 — Critique Impeccable (19/40). O diagnóstico foi estrutural: Commerce era um **fork** do Explorer, não uma instância — nenhuma correção da rodada 02 tinha chegado aqui. PD-017 passa a valer no código: os componentes da mecânica são compartilhados em `src/components/domain/` (`explorer-controls.tsx` = controles + barra + sub-nav · `kpi-strip.tsx` = faixa de KPI com container query · `data-table.tsx` = chrome de tabela com `scope`/`aria-sort`/`aria-level`/coluna fixa/rodapé de totais). Performance, Campaign Detail e Commerce instanciam os mesmos componentes; corrigir a gramática agora corrige as três telas de uma vez. Correções desta tela: (a) Δ da faixa vem da série filtrada, "—" sem dados; (b) estado vazio com "Limpar filtros" (chart e tabela somem); (c) **meta da loja não vale para recorte filtrado** → com filtro ativo a meta some da faixa e do chart, com a nota "As metas da loja valem para o total, não para este recorte" (mesma regra de 02.3); (d) toolbar em pt-BR e Filtros nomeiam o filtro ativo; (e) ⚠/★ viram link para o Insight Detail; (f) `sortBy` faz parte do preset, com fallback para a primeira métrica visível (o preset Conversão quebrava a ordenação); (g) status sempre muted (status não é risco); rodapé conta entidades; coluna Δ rotulada "Δ Revenue"; New/Returning/Refunds saem da faixa e dizem "Da loja toda"; (h) chart em ComposedChart com `title`/`desc`, `h2` sr-only e botões `aria-pressed`; meta rotulada "meta/dia da loja".
- 2026-09-21 — Coerência de seed: o Δ de CVR (+0,3pp) era aritmeticamente impossível com Orders +9% e Sessions +8% (CVR = Orders / Sessions). Passa a Sessions +6% · CVR +0,1pp, e a série anterior por produto é calibrada para o agregado sem filtro fechar com os KPIs da loja. O texto de "What changed" na Home acompanha.
- 2026-09-21 — **Linguagem do painel (decisão do usuário, 2026-09-21)**: a tela passa a viver sobre canvas Cloud como o Início — faixa de KPI em cartões (ícone da métrica, valor, Δ, pílula de status com o rótulo de Metas), toolbar do Explorer numa barra branca, sub-nav com item ativo navy, gráfico em cartão com área sob a série atual e métrica selecionada em cobalto, tabela em cartão com cabeçalho Cloud e status como pílula com ponto (ligado · em andamento · parado · sem estoque). Status de meta da faixa passa a sair de `goal-status` (a regra local marcava "em risco" pelo limiar errado em métrica de custo).
- 2026-09-22 — Critique P1: abaixo de `sm` a tabela (`DataTable`) **vira blocos**: nome + estado em cima, métricas rotuladas em 2 colunas embaixo, total no rodapé. A rolagem horizontal escondia justamente a coluna que motivou a visita (CPL) sem nenhuma afordância.

```
┌───────────────────────────────────────────────────────────────────────┐
│ Acme ▾                                Sep 01–30 ▾   vs prev ▾   Ask AI│
├───────────────────────────────────────────────────────────────────────┤
│ Commerce             Explorer · Products                              │
├───────────────────────────────────────────────────────────────────────┤
│ Preset: Visão geral ▾  │ Métricas: Revenue · Orders · AOV · CVR ▾     │
│ Dimensão: Product ▾    │ Filtros (1) ▾ │ Viz: line ▾ │ + Report       │
├───────────────────────────────────────────────────────────────────────┤
│ Revenue R$180k ● +12%   Orders 1.240 +9%   AOV R$145 +3%   CVR 2.1% ● │
│ Sessions 59k +8%  ·  New 68% / Returning 32%  ·  Refunds 2.4%         │
├───────────────────────────────────────────────────────────────────────┤
│  ▲ Revenue                                          ─ meta R$200k     │
│  │            ╭───╮        ╭────                                      │
│  │      ╭─────╯   ╰────────╯                                          │
│  │──────╯     ·······orders·······                                    │
│  └────────────────────────────────────────────────────────────▶       │
├───────────────────────────────────────────────────────────────────────┤
│ Product ▾                    Revenue ▼   Orders   Sessions   CVR   Δ  │
│ ▸ Produto Z              ●   R$38k       310      18k        1.7% -40%│
│ ▸ Produto W                  R$22k       160      21k        0.8%  +5%│
│ ▸ Produto K                  R$19k       140       6k        2.3% +18%│
│   … 84 produtos              R$180k      1.240    59k        2.1%     │
└───────────────────────────────────────────────────────────────────────┘
```

- 2026-09-22 — **Estado sem conexão (PD-030)**: `SourceGap` (Shopify · GA4) sob o cabeçalho, mesma faixa do Desempenho.
- 2026-09-22 — `PeriodGap` (PD-033) e a mesma proteção de ordenação do Desempenho.
- 2026-09-22 — Critique 2ª rodada. Mesma propagação da comparação, incluindo a **coluna Δ Receita**, que sai da tabela em "sem comparação".
- 2026-09-22 — **Empresa sem loja (PD-040)**: em vez de um explorador de zeros, "Nenhuma loja conectada na <empresa>", o que E-commerce lê (Shopify · Nuvemshop) e onde está a conversão dela (Desempenho, pela campanha e pela página) → Ver Desempenho · Conectar loja. Conectar uma loja numa empresa que não tinha vira "primeira sincronização em andamento", não dado pronto. Produto por URL da outra empresa cai em "Produto não encontrado".
- 2026-09-23 — **Primeira sincronização de verdade (PD-043)**: a loja conectada chega como "Sincronizando" (antes virava "Ativa" sem dado) e a tela diz "<fonte> conectada: primeira sincronização em andamento" até o fim — no protótipo não termina. "Conectar loja" abre Integrações já em E-commerce (`?categoria=ecommerce`). Também é o dashboard E-commerce de Dashboards (PD-044).
- 2026-09-23 — Limpeza de slop (PD-046) e fonte única de meta: subtítulo "Shopify e GA4 · dados até 19 set"; sai o rodapé; vazio de filtro sem tracejado; **Receita "no ritmo" como no Início** (a faixa comparava o dia 19 com o alvo cheio e dizia "abaixo da meta"; agora lê Metas com ritmo) e linha do gráfico "meta diária" da mesma meta; "Receita vs anterior" (era "Δ Receita"); "Total · 3 canais" (plural corrigido); linha da loja sob a faixa "Loja Norte: 68% de clientes novos e 2,4% de devolução."; "Ativo" em texto quieto; aba Produtos com "em breve" à vista; `PeriodGap comparison`. Sem loja: sem subtítulo repetido, sem ícone em quadrado e sem tracejado — "Conecte Shopify ou Nuvemshop para ver receita, pedidos e produtos. As conversões da {empresa} estão em Desempenho." (sincronizando: "Shopify sincronizando").
- 2026-09-23 — **Funil da loja (Q38 B · PD-051)**: painel entre o gráfico e a tabela, Sessões → Carrinho → Pagamento → Pedidos, somado sobre os produtos do filtro (fecha com a tabela: 59.000 sessões e 1.240 pedidos), cada etapa sobre a anterior, na régua do funil do produto (`funnelDiagnosis`). "vs anterior" aparece só quando todo produto do recorte tem histórico por etapa (no seed, 2 de 10); sem ele, um recorte compara com a média do e-commerce. Respeita "sem comparação" e some com o filtro vazio. Empresa sem loja: "Os leads da Clínica Aurora estão em Desempenho." (vocabulário, PD-048).
- 2026-09-23 — **Funil com histórico**: a loja inteira compara com o período anterior da própria loja (GA4: 55.660 sessões → 1.138 pedidos, que fecha com o Início, sessões +6% e pedidos +9%); todo produto ganha histórico por etapa, e um recorte soma o dos produtos dele. Antes só 2 de 10 produtos tinham histórico e a loja comparava com a própria média. Loja: Carrinho +2% · Pagamento −7% · Pedidos +9% e "nenhuma etapa caiu 20% ou mais"; Vestuário: Pagamento −31% em destaque (o Vestido Midi Linho). A média do e-commerce fica para o recorte sem histórico, que o seed não tem mais. O Perguntar à IA recebe a etapa de pagamento. Tênis Runner Pro: conversão +0,1pp (era +0,3pp, que não fechava com pedidos +15% e sessões +9%).

```
┌ Funil da loja ──────────── Taxa sobre a etapa anterior · nenhuma etapa caiu 20% ou mais ┐
│ Sessões 59.000     Carrinho 6.204           Pagamento 1.733          Pedidos 1.240      │
│ início do funil    10,5% · +2% vs anterior  27,9% · −7% vs anterior  71,6% · +9% vs ant.│
└──────────────────────────────────────────────────────────────────────────────────────────┘
filtro Vestuário → Pagamento 28,2% · −31% vs anterior (em destaque)
```

- 2026-09-26 — **Fora do menu (PD-065)**: E-commerce vira o dashboard E-commerce. Breadcrumb "Dashboards › E-commerce" no topo e o item Dashboards acende. Sem loja, "Conectar loja" diz que a loja é adicional (PD-074). Degradê da área do gráfico sai (preenchimento chapado).
- 2026-09-28 — **Abas Produtos, Clientes e Auditoria (PD-075 · Q67–Q71 A)**, itens 24–29 da revisão de 24/09. Rotas `/commerce` (Visão geral, o Explorador), `/commerce/produtos`, `/commerce/clientes`, `/commerce/auditoria`; o cabeçalho (caminho de volta, título, fontes, abas e lacunas) é o mesmo nas quatro. Empresa sem loja vê o mesmo "Nenhuma loja conectada" em qualquer aba.
  - Visão geral: **Cliques no WhatsApp** no fim da faixa (1.180 · +14%, evento do GA4 da loja inteira, sem "Definir meta"; sai com filtro) e, na linha da loja, "WhatsApp medido só nas páginas de produto. Ver auditoria". **Funil por categoria** dentro do Funil da loja, na loja inteira: sessões (some no celular), taxa de cada etapa com o Δ vs anterior e o destaque em vermelho na queda de 20% ou mais (Vestuário: pagamento −31%), e a conversão.
  - Produtos: "Sem estoque, com visita" em cima (Sandália Tira Fina, todos os tamanhos desde 11 set, ainda na vitrine Mais vendidos, 780 visitas, Ver achado; Tênis Runner Pro, tamanhos 38 e 39 desde 16 set, 410 visitas). Embaixo, uma tabela com as abas **Mais vendidos** (unidades, pedidos, receita, receita vs anterior) e **Mais abandonados** (carrinhos, sem pedido, taxa de abandono, pedidos), ordenável, com total e a linha em blocos no celular. Abandonado = foi ao carrinho e não comprou, do funil do produto.
  - Clientes (da loja, Q69 A): faixa Clientes na base 6.420 (+3%) · Novos no mês 843 (+12%, os 68% de clientes novos dos 1.240 pedidos) · Taxa de recompra 34% (+2pp) · Tempo entre compras 74 dias, com a definição de base e recompra. "Crescimento da base" em barras (abr a set) e "Quem compra mais e quem parou": uma frase (Campeões 6% da base com 24% da receita; 3.390 em risco ou parados) e a tabela dos cinco grupos RFV com a regra de cada um, clientes, receita em 12 meses e ticket médio.
  - Auditoria: sete verificações, problema primeiro, depois não medido e ok. Três problemas viram achados abertos: banner Coleção Primavera com página não encontrada (Q4, média), Sandália esgotada em destaque (C7, média) e WhatsApp sem evento no carrinho e na página inicial (Q3, para saber). Cada um tem "Ver achado"; tratado em Achados, a verificação diz "decidido", "resolvido", "adiado" ou "ignorado em Achados".

```
Dashboards › E-commerce
[Visão geral]  Produtos  Clientes  Auditoria
┌ Receita ┐┌ Pedidos ┐┌ Ticket ┐┌ Conversão ┐┌ Cliques no WhatsApp ┐
Loja Norte: 68% de clientes novos … WhatsApp medido só nas páginas de produto. Ver auditoria
┌ Funil da loja ────────────────────────────────────────────────┐
│ Sessões 59.000  Carrinho 6.204  Pagamento 1.733  Pedidos 1.240│
│ Por categoria   Sessões  Carrinho    Pagamento     Pedidos  Conv.│
│ Vestuário       24.900   12,5% 0%    28,2% −31% ●  70,6%    2,5% │
└───────────────────────────────────────────────────────────────┘

Produtos                                   Auditoria da Loja Norte   3 com problema, 3 ok e 1 não medida
┌ Sem estoque, com visita ─────────────┐   ⚠ Banners da página inicial  Problema        Ver achado
│ Sandália Tira Fina  780 visitas  Ver achado │ ⚠ Produto esgotado em destaque  Problema     Ver achado
│ Tênis Runner Pro    410 visitas      │   ⚠ Clique no WhatsApp medido  Problema        Ver achado
└──────────────────────────────────────┘   – Frete na página do produto  Não medido
[Mais vendidos] Mais abandonados           ✓ Botão de WhatsApp · Eventos de compra · Pixel da Meta
```

---

## SCREEN 03.2 Product Detail · PD-006 · PD-009 · PD-016

Purpose: entender um produto — venda × tráfego × mídia que o promove — e agir.
Entry: tabela de Commerce · Home / Insight · Campaign Detail (produtos relacionados) · Ask AI.
Context: company · período · comparação · produto (SKU · preço · status · loja). Ask AI abre com o produto + funil + campanhas relacionadas.
User sees: 1 cabeçalho · 2 KPI strip (Revenue · Units · Orders · Sessions · CVR · AOV) vs Δ · 3 chart Sessions × Orders · 4 Intelligence do produto · 5 funil GA4 (Sessions → Add to cart → Checkout → Orders) · 6 campanhas que promovem (UTM / landing; Spend · Clicks; sem atribuição proprietária) · 7 ações.
Primary actions: insight → Detail · Ask AI · Agent (Landing · Copy) · campanha → Campaign Detail.
Secondary actions: métrica do chart · comparação · meta do produto → Goals · + Report.
Output: diagnóstico do gargalo (tráfego · página · oferta) + ação.
Next: Insight Detail · Conversa com o agente · Campaign Detail · Commerce.
States: sem GA4 (funil ausente) · GA4 sem eventos de e-commerce (funil parcial) · tracking insuficiente (bloco 6 → "relação indisponível" + CTA) · produto inativo / esgotado (badge) · variantes (agregado; detalhe UNCERTAIN).

Decision log
- 2026-09-19 — Implementada (média fidelidade). KPIs Revenue · Units · Orders · Sessions · CVR (meta 2,0%) · AOV com Δ do produto; chart reaproveita a gramática do Commerce (Sessions default; Orders · CVR · Revenue); rail de Intelligence reaproveitada da Campaign Detail (itens do seed único filtrados pela entidade). Funil GA4 em 4 etapas com a etapa de maior queda destacada em texto. "Campanhas que promovem" = índice reverso do seed de Performance (só tracking ok); sem relação → estado + CTA Melhorar tracking. Ações: Ask AI sobre este produto · Agent (Landing Page · Copy) · Report.
- 2026-09-21 — Critique Impeccable (19/40) → correções: (a) a tela quebrava a 390px (grid de 12 colunas com 11 gaps de 40px num container de 342px colapsa todas as trilhas para 0) → faixa de KPI compartilhada, `grid-cols-1 lg:grid-cols-12` + `min-w-0`, funil `grid-cols-2 sm:grid-cols-4`, linha de campanha em flex; (b) **Δ vem da série do próprio produto**: Sessions não exibe mais um "+8%" literal e Units/Orders não reaproveitam o Δ de Revenue; (c) **meta da loja não é meta do produto** (mesma regra de 02.3): o KPI de CVR perde a meta e a nota passa a comparar com a **média da loja** ("CVR 1,7% · abaixo da média da loja (2,1%). Sem meta própria deste produto · Definir meta do produto"); (d) **o funil passa a diagnosticar**: a maior queda bruta é sempre a primeira etapa e não diz nada, então cada etapa é comparada com a taxa média da loja para aquela etapa e a que mais fica abaixo (≥ 20%) é destacada; a referência da loja aparece em todas as etapas e, sem etapa fora do padrão, a tela diz isso; (e) sem campanha relacionada → "Relação indisponível" com explicação e CTA (formato da tela irmã); (f) rail de Intelligence deixa de dizer "esta campanha" numa tela de produto (`emptyLabel` e `id` por entidade); breadcrumb sem item duplicado; "dados até" no cabeçalho.
- 2026-09-21 — Deriva do contrato registrada: o bloco 6 do ASCII diz "Clicks", a implementação mostra **Conversions** (PD-014: Conversions = quantidade). Fica Conversions. Estados "sem GA4" e "GA4 sem eventos de e-commerce" seguem não implementados → passada `harden` transversal.
- 2026-09-21 — **Linguagem do painel (decisão do usuário, 2026-09-21)**: a tela passa a viver sobre canvas Cloud como o Início — faixa de KPI em cartões (ícone da métrica, valor, Δ, pílula de status com o rótulo de Metas), toolbar do Explorer numa barra branca, sub-nav com item ativo navy, gráfico em cartão com área sob a série atual e métrica selecionada em cobalto, tabela em cartão com cabeçalho Cloud e status como pílula com ponto (ligado · em andamento · parado · sem estoque). Funil (GA4) e Campanhas que promovem em cartões; gráfico e rail de mesma altura.

```
┌───────────────────────────────────────────────────────────────────────┐
│ Acme ▾                                Sep 01–30 ▾   vs prev ▾   Ask AI│
├───────────────────────────────────────────────────────────────────────┤
│ Commerce › Products › Produto Z                Shopify · R$149 · Ativo│
├───────────────────────────────────────────────────────────────────────┤
│ Revenue R$38k -35%   Units 330   Orders 310 -38%   Sessions 18k +2%   │
│ CVR 1.7% ● -40%      AOV R$122 +4%                                    │
├───────────────────────────────────────────┬───────────────────────────┤
│  ▲ Sessions × Orders                      │ Intelligence            1 │
│  │ ────────────────── sessions            │ ● CVR -40% em 5d          │
│  │ ╲                                      │   dado: sessões estáveis, │
│  │  ╲╲__ orders                           │   checkout -45%           │
│  │     ╲╲___                              │   hipótese: fricção no    │
│  └─────────────────────────────────▶      │   checkout       → Detail │
├───────────────────────────────────────────┴───────────────────────────┤
│ Funil (GA4)   Sessions 18k → Add to cart 2.1k → Checkout 480 → 310    │
│                 100%          11.7%            2.7% ▼        1.7%     │
├───────────────────────────────────────────────────────────────────────┤
│ Campanhas que promovem (UTM / landing)                                │
│ ▸ Campanha X · Meta    Spend R$12k   Clicks 9.8k   → Campaign Detail  │
│ ▸ Campanha K · Google  Spend R$ 3k   Clicks 2.1k   → Campaign Detail  │
├───────────────────────────────────────────────────────────────────────┤
│ Ask AI sobre este produto  │  Agent: Landing · Copy  │  + Report      │
└───────────────────────────────────────────────────────────────────────┘
```

- 2026-09-22 — Critique geral. "Relatório" passa contexto (`reportLink`): nome do produto, escopo E-commerce, seções KPIs · Produtos · Funil · Recomendações.
- 2026-09-22 — Análise de usabilidade (U8 · U7 · U13). **O funil compara com o período anterior**, a comparação que a detecção faz: cada etapa mostra a taxa, o Δ vs anterior e a média do e-commerce; o destaque é a maior queda vs anterior (≥ 20%), e só sem histórico cai para a média da loja. Antes o Vestido Midi Linho (achado ALTA, pagamento −45%) exibia "nenhuma abaixo da média do e-commerce". Diagnóstico único em `funnelDiagnosis` (mocks/commerce), usado também pelo Perguntar à IA, pelo agente de página de destino e pelo relatório. Rail lê a fila de triagem. "Relatório" leva o produto (corpo só dele).
- 2026-09-23 — Limpeza de slop (PD-046): o Δ de receita vem do seed e **é o mesmo da tabela do E-commerce** (o detalhe calculava da série e dava −21% contra −35%); a série de um produto sozinho não leva mais a calibração da loja, e a linha do período anterior bate com o Δ; subtítulo "R$ 149 · SKU VES-MIDI-LIN"; selo só em Esgotado ou Inativo; `PeriodGap comparison`; "Taxa de conversão 1,7%, abaixo da média do e-commerce (2,1%). Sem meta própria."; "Campanhas que levam a este produto" sem "Não é atribuição"; funil "Taxa sobre a etapa anterior · maior queda: Pagamento −45%"; id inválido "Este produto não existe mais."; painel "Achados" com evidência em prefixo.
- 2026-09-23 — **Funil com histórico**: todo produto tem o período anterior por etapa, então o funil mostra "vs anterior" em todos (antes só no Vestido Midi Linho e na Bolsa Tote Couro) e o destaque só aparece onde a queda passa de 20% (Vestido: pagamento −45%; Bolsa: carrinho −20%). Sandália Tira Fina, esgotada no meio do mês: carrinho −15%, sem destaque. Os demais mudam menos de 20% por etapa, porque nenhum tem achado de funil aberto.

---

## SCREEN 04 Intelligence Feed · PD-004 · PD-008 · PD-044 (Achados: fora do menu, "ver todos" do Início)

Purpose: lista priorizada de tudo que precisa de atenção, o que vale saber e onde há oportunidade; histórico e status.
Entry: Home "Ver todos" (Precisa de ação) · notificação · paleta (`g n`) · e-mail. No menu acende Início (PD-044).
Context: company · período · filtros ativos. Ask AI abre com o conjunto filtrado ("resuma o que está aberto").
User sees: 1 resumo (abertos · alta · oportunidades · resolvidos) · 2 filtros (domínio · tipo · severidade · status · fonte) · 3 grupos por prioridade (Q13): Precisa de ação · Para saber · Oportunidades · 4 item: tipo · título · entidade · fonte · desde · `dado:` compacto · status.
Primary actions: item → Insight Detail · resolver · snooze.
Secondary actions: filtrar · ordenar (severidade · recência) · marcar visto · Ask AI · ver resolvidos.
Output: item escolhido · fila triada.
Next: Insight Detail.
States: vazio ("nada precisa de atenção") · sem metas / regras (CTA Goals) · só resolvidos · sync parcial · loading.

Decision log
- 2026-09-19 — organização principal por prioridade (PRECISA DE AÇÃO · PARA SABER · OPORTUNIDADES); alert / insight / opportunity são badge e filtro, não agrupamento. Regras em `detection-rules.md`.
- 2026-09-19 — Implementada (mockup) sobre `src/mocks/intelligence.ts`, mesma fonte da Home (Needs attention = top 3 de "Precisa de ação"; Opportunities = 2 primeiras). Filtros Domínio · Tipo · Status em dropdowns compactos; snooze / resolver inline no hover mudam status local e saem dos abertos; "Resolvidos (N em 30d)" colapsado. Sem paginação (7 itens).
- 2026-09-21 — **Fila de triagem acima das rotas** (`src/app/triage.tsx` + `use-triage.ts`, provider em `app/providers.tsx`): o contrato promete "fila triada" como saída, mas snooze / resolver viviam em `useState` do Feed e o Insight Detail tinha outro estado próprio — abrir um item e voltar reabria tudo. Agora Feed, Insight Detail (04.1) e a Home (Needs attention · Opportunities) leem e escrevem a mesma fila; resolver no Detail some do Feed e da Home. Memória de sessão, sem persistência (PD-021 segue sem decisão de state global/backend). Os filtros do Feed vivem na URL (`?dom=&tipo=&status=`), então voltar do Detail preserva a visão e o link pode ser compartilhado.
- 2026-09-21 — Critique Impeccable (24/40) → correções: (a) o resumo passa a liderar com **"N precisam de ação"**, o mesmo número que a Home mostra em Needs attention (antes liderava com "abertos", que inclui "para saber" e oportunidades); (b) snooze / resolver **deixam de depender de hover** — no toque o hover não existe, então as ações ficam sempre presentes — e cada mudança de status ganha "desfazer" e é anunciada por região `aria-live`; (c) filtros usam o controle compartilhado (o `aria-label` antigo apagava o valor selecionado para leitores de tela) e ganham "limpar filtros"; (d) estado vazio distingue "nenhum item com os filtros atuais" (com recuperação) de "nada precisa de atenção agora"; (e) a lista de resolvidos deixa de ser texto fixo e passa a vir do seed (`resolvedRecent`), com `resolved30d` derivado dela — a tela nunca anuncia um número que não consegue listar; (f) linhas empilham abaixo de `sm` e o link do item ganha anel de foco visível; (g) desfazer sai da linha (que some da lista) e vira faixa persistente sob a barra; (h) linhas não-abertas deixam de usar `opacity` (levava o texto a 2,94:1) — o estado é dito em palavra, com fundo sutil; (i) o filtro de Domínio deriva do seed (oferecia "Data" sem nenhum item Data); (j) `SeverityMark` ganha `role="img"` e amber-600 (amber-500 não passa 3:1), e a Home passa a usar a marca compartilhada em vez de uma cópia; (k) "Detail" vira "Investigar" (mesmo verbo da Home) e os alvos do item e do disclosure vão a 32px de altura.
- 2026-09-21 — **Linguagem de painel (PD-024)**: filtros numa barra branca; cada grupo (Precisa de ação · Para saber · Oportunidades) é um cartão com as linhas dentro; aviso de desfazer e lista de resolvidos em cartão. "Snooze" vira "Adiar" (PD-023).
- 2026-09-22 — Critique P3: ações da linha em caixa inicial maiúscula (Adiar · Resolver · Investigar); "Limpar filtros" e "Desfazer" idem.

```
┌───────────────────────────────────────────────────────────────────────┐
│ Acme ▾                                Sep 01–30 ▾   vs prev ▾   Ask AI│
├───────────────────────────────────────────────────────────────────────┤
│ Intelligence                    7 abertos · 3 alta · 2 oportunidades  │
│ Domínio: Todos ▾ │ Tipo: Todos ▾ │ Severidade ▾ │ Status: Aberto ▾    │
├───────────────────────────────────────────────────────────────────────┤
│ PRECISA DE AÇÃO                                                     3 │
│ ⚠ CPL +21% · Campanha X · Meta Ads · 7d        dado: CPM +18%         │
│   alerta · meta CPL R$45                                snooze │ → ▸  │
│ ⚠ ROAS 3.4x abaixo da meta 4.0 · Google Ads · 3d  dado: CVR -0.4pp    │
│   alerta                                                snooze │ → ▸  │
│ ● CVR do Produto Z -40% · Commerce · 5d        dado: checkout -45%    │
│   insight                                               snooze │ → ▸  │
├───────────────────────────────────────────────────────────────────────┤
│ PARA SABER                                                          2 │
│ ○ Receita +12% vs período anterior · Commerce  dado: Campanha Y +R$14k│
│ ○ Frequência 3.8 em Remarketing 30d · Meta     dado: +0.9 em 14d      │
├───────────────────────────────────────────────────────────────────────┤
│ OPORTUNIDADES                                                       2 │
│ ★ Produto W: sessões +30%, CVR 0.8% · Commerce dado: CVR média 2.1%   │
│ ★ Budget ocioso em Google · R$1.2k/sem          dado: 62% do budget   │
├───────────────────────────────────────────────────────────────────────┤
│ Resolvidos (12 nos últimos 30d) ▸                                     │
└───────────────────────────────────────────────────────────────────────┘
```

- 2026-09-22 — Critique geral. **Grupo "Em acompanhamento" (PD-031)** no fim do Feed, dentro do filtro padrão; status "Em acompanhamento" na lista de filtros; a linha decidida mostra "decidido · acompanhar até 26 Set" e mantém "Resolver". A barra de confirmação própria (com "ok" em minúscula) some: passa a `StatusNote inline`, o mesmo desenho de Metas · Relatórios · Rotinas · Integrações.
- 2026-09-22 — Achado cuja fonte está fora do ar diz "fonte desconectada, sem dado novo desde 19 Set" (PD-030 ampliada). "Investigar" sai da ordem de foco: era um segundo link para o mesmo destino do título, anunciado duas vezes por linha.
- 2026-09-22 — Critique 2ª rodada. **Uma primária por linha**: "Investigar" em pílula; Adiar e Resolver passam ao "⋯", mesmo contrato de menu das telas de CRUD. **Um rótulo por item** (severidade, como no Início; o tipo fica nos filtros e na marca). Contadores enxutos. `h1` passa a "Achados", o nome do item de nav. `PeriodGap` montado.
- 2026-09-22 — **Ordem = severidade × recência** (PD-038 · `byPriority`): o grupo "Precisa de ação" listava a média de CPL antes da alta de CVR porque seguia a ordem do seed. B1 de orçamento entra no topo.
- 2026-09-23 — **Fora do menu (PD-044 · print do usuário)**: Achados é o "alertas e oportunidades" do Início no PRD; "Início" no topo leva de volta e acende no menu. A marca da linha diz o estado da fonte ("Meta Ads em primeira sincronização, sem dado novo desde 19 Set" · PD-043).
- 2026-09-23 — Limpeza de slop (PD-046): breadcrumb "Início › Achados"; grupos com título de seção (Sora 16px) sem número e sem caixa alta; contagem uma vez no resumo ("4 precisam de ação · 2 oportunidades", sem zero); com filtro, "6 de 8" ao lado de "Limpar filtros"; sai a severidade em caixa alta da linha (a marca já diz); linha "{entidade} · há 7 dias" e a lacuna da fonte em linha própria ("Meta Ads desconectada desde 19 set" · "… sincronizando"); estado "Verificar em 26 set" · "Adiado por 7 dias" (era "acompanhar até"); a linha inteira é o link, "Investigar" em ghost + "⋯"; vazio sem tracejado ("Nenhum achado com esses filtros."); "Resolvidos" com chevron do Lucide (era ▸/▾); nota "“X” adiado por 7 dias." flutuando sob o cabeçalho.
- 2026-09-23 — Vocabulário (PD-048): os achados da Norte falam CPA e conversões ("CPA +21%", resolvido "CPA acima da meta"); os da Aurora seguem em CPL e leads.
- 2026-10-01 — **Empresa real com a Meta Ads (fase 3 · PD-083 · Q80 A · Q82 A)** (`achados-empresa-real.tsx` · `components/achado-linha.tsx`). Detecção e dado; interpretação e recomendação chegam com a IA (fase 4).

```
Achados                                                          Abertos ▾
6 abertos · 3 altas
┌ Precisa de ação · 6 ─────────────────────────────────────────────────────┐
│ ⚠ CPA +60% na Prospecção                                               ⋯ │
│   Prospecção · desde 1 out                                               │
│   dado: CPA R$ 160 nos últimos 7 dias vs R$ 100 nos 7 anteriores         │
├──────────────────────────────────────────────────────────────────────────┤
│ ● ROAS −23% na conta                                                   ⋯ │
└──────────────────────────────────────────────────────────────────────────┘
Para saber · Oportunidades: o mesmo desenho
⋯ → Adiar 7 dias · Resolver   (resolvido: Reabrir) · a nota tem Desfazer
```
  Filtro: Abertos (inclui os em acompanhamento) · Em acompanhamento · Adiados · Resolvidos nos últimos 30 dias. Ordem: severidade, depois o mais recente. Regra desligada em Metas tira os achados dela da lista. Nada aberto: "Nada fora do esperado na Meta Ads. As regras rodam a cada sincronização.". Uma linha por regra × entidade (campanha, conta ou fonte); a que volta a disparar em 30 dias conta a vez ("2ª vez em 30 dias").

---

## SCREEN 04.1 Insight Detail · PD-004 · PD-008 · PD-016

Purpose: explicar um item em camadas separadas (detecção → evidência → recomendação) e levar à ação com a evidência à vista.
Entry: Feed · Home · Campaign / Product Detail · link em report · e-mail.
Context: company · item (tipo · entidade · fonte · conta · período da detecção). Ask AI abre com o insight + evidências.
User sees: 1 cabeçalho (tipo · título · entidade · fonte · desde · status) · 2 DETECÇÃO (regra · valor vs limite · mini chart · fonte · conta · período) · 3 EVIDÊNCIA: DADO · INTERPRETAÇÃO · HIPÓTESE · 4 RECOMENDAÇÃO (IA, com evidência citada) · 5 ações · 6 histórico do item (ocorrências · ações anteriores).
Primary actions: Investigate (→ Explorer / Commerce filtrado) · Ask AI · Agent · Ajustar → Action Preview (camada).
Secondary actions: ignorar · snooze · resolver · ajustar regra / meta → Goals · + Report.
Output: ação executada ou decisão registrada (status).
Next: Explorer · Commerce · Conversa com o agente · Action Preview · Feed.
States: dado insuficiente para interpretação (só DETECÇÃO) · fonte com erro · ação indisponível (API) · já resolvido / snoozed · recorrente (badge "3ª vez em 30d").

Decision log
- 2026-09-19 — Action Preview é camada contextual sobre o Detail (estado atual → mudança → confirmar → registro), sem rota própria; a evidência permanece visível ao confirmar. Sem tela 04.2.
- 2026-09-19 — Implementada (alta fidelidade) sobre `src/mocks/intelligence.ts` (7 itens abertos; ids referenciados por Home, Explorer e Campaign Detail). Estrutura vertical: header (severidade · título · tipo e status como badges · entidade linkada · fonte · desde · "Nª vez em 30d") → DETECÇÃO (regra + id · métrica atual vs referência · janela · fonte/conta · mini chart com limite e meta) → EVIDÊNCIA (DADO · INTERPRETAÇÃO · HIPÓTESE; sem interpretação → aviso "dados insuficientes") → RECOMENDAÇÃO em bloco destacado com "evidência:" + ações → Histórico.
- 2026-09-19 — Action Preview = Dialog (shadcn) com estado atual · proposta editável (budget) ou fixa (pause) · impacto estimado · Confirmar registra no histórico ("registrado, sem execução na plataforma"). Ignorar / Snooze 7d / Resolver mudam status local e registram no histórico.
- 2026-09-21 — Critique Impeccable (19/40) → correções: (a) **o registro passa a durar**: decisões (Action Preview, ignorar, snooze, resolver) vivem na fila de triagem compartilhada, não em estado da tela — confirmar, navegar e voltar não apaga mais a linha, e confirmar leva o item a "Visto"; (b) **a copy do diálogo dizia o oposto da verdade** ("Nada muda na plataforma sem a sua confirmação" — com a confirmação também não muda): passa a "Esta ação **não é enviada ao {fonte}**. Confirmar registra a decisão no histórico do item", e o botão vira **"Registrar decisão"**; (c) **autoria das camadas** (PD-008 estava satisfeito espacialmente e falhava semanticamente): "Evidência · dado medido · interpretação e hipótese por IA", "Recomendação · IA, apoiada na evidência acima" e, no diálogo, "projeção da IA sobre o histórico, não um resultado medido"; (d) desfazer + `aria-live` como no Feed; (e) ações divididas em duas linhas — sobre o insight e **Triagem**, esta com "Ajustar meta ou regra" → Goals (ação secundária que o contrato pedia e não existia) e "+ Report"; (f) campo da proposta com `inputMode` numérico, validação e reset ao reabrir (Cancelar guardava o valor editado); diálogo declara `aria-modal`; (g) "Snoozed 7d" vira "Adiado 7d"; alvos de 32px; anel de foco no link da entidade e no "Voltar ao Feed".
- 2026-09-21 — **Severidade sai da regra citada.** O seed marcava CPL +21% como alta, mas G2 só classifica alta a partir de 30% acima da meta (o item está +29%); G1 idem para o ROAS (gap 15% < 20%); C2 é sempre alta e o Produto Z estava como média. As três foram alinhadas às regras de `detection-rules.md` e o texto da regra passou a pt-BR — é a linha de auditoria da tela, a que mais precisa ser lida. A frase executiva da Home deixa de ter o número fixo e passa a derivar da fila (`summaryFor`).
- 2026-09-21 — O feed passa a respeitar o on/off de regra de Goals (PD-020): item cuja regra está desligada não aparece aqui nem na Home. Antes o switch em Goals não tinha efeito observável.
- 2026-09-21 — **Linguagem de painel (PD-024)**: Detecção, Evidência e Histórico em cartões; **Recomendação em cartão navy** (mesma ênfase do cartão da Receita no Início) com as ações e a triagem dentro. "Snooze 7d" → "Adiar 7d".
- 2026-09-22 — Critique P2: **uma primária por achado**. Regra de custo (G2 · D2 · B1) → o ajuste ("Ajustar orçamento"); senão, o agente da hipótese; senão, Investigar. "Perguntar à IA" é a secundária; o resto (Investigar/agente/ajuste não primário, Ajustar meta ou regra, Incluir em relatório) fica em "Mais"; a triagem vira o menu "Status: Aberto ▾" (Ignorar · Adiar 7 dias · Resolver). De 9 ações visíveis para 3 + status.

```
┌───────────────────────────────────────────────────────────────────────┐
│ Acme ▾                                Sep 01–30 ▾   vs prev ▾   Ask AI│
├───────────────────────────────────────────────────────────────────────┤
│ Intelligence › ⚠ CPL +21% · Campanha X          alerta · Meta Ads · 7d│
├───────────────────────────────────────────────────────────────────────┤
│ DETECÇÃO   regra "CPL > meta +15%"  ·  R$48 → R$58  ·  meta R$45      │
│            7d vs 7d anteriores · conta Acme Meta 1123 · métrica CPL   │
│             ▲        ╭────                                            │
│             │────────╯        ─ limite R$52                           │
│             └───────────────▶                                         │
├───────────────────────────────────────────────────────────────────────┤
│ DADO          CPM +18% · CTR estável 1.4% · Conversions -5%           │
│ INTERPRETAÇÃO a alta de CPM coincide com a piora do CPL; o CTR não    │
│               mudou, então o custo por clique subiu                   │
│ HIPÓTESE      o aumento de CPM pode estar contribuindo (saturação do  │
│               público Lookalike 1%: frequência 3.8)                   │
├───────────────────────────────────────────────────────────────────────┤
│ RECOMENDAÇÃO  revisar o Ad Set Lookalike 1% (CPL R$83): reduzir       │
│               budget ou renovar criativos          evidência: ↑ DADO  │
│                                                                       │
│ → Investigate      → Ask AI      → Agent: Creative                    │
│ → Ajustar budget (preview)          Ignorar   Snooze 7d   Resolver    │
├───────────────────────────────────────────────────────────────────────┤
│ Histórico   detectado 11 Set · 2ª ocorrência em 30d · sem ação antes  │
└───────────────────────────────────────────────────────────────────────┘
```

- 2026-09-22 — Critique geral. Confirmar o Action Preview registra `decided` com verificação em 26 Set (era `seen`, o mesmo de "Ignorar"); o rótulo de status "Visto" vira "Ignorado"; confirmação passa a `StatusNote inline` (o slot reservado criava 84px de buraco sob o cabeçalho em telas de detalhe).
- 2026-09-22 — Critique geral. "Incluir em relatório" passa contexto (`reportLink`); "Voltar ao Feed" vira "Voltar aos Achados"; título do Action Preview usa "prévia".
- 2026-09-22 — Faixa `SourceGap` no topo quando a fonte do achado está desconectada (PD-030 ampliada).
- 2026-09-22 — **Prévia que calcula (PD-034)**: o impacto sai do valor digitado, separado em "Investimento" (aritmética) e "Efeito estimado" (projeção com faixa); R$ 500 → R$ 350 passa a dizer "−R$ 1.050 por semana · CPL estimado R$ 47–51". Entrada inválida mostra "—" e o botão valida no clique com foco no campo, em vez de só desabilitar.
- 2026-09-22 — Análise de usabilidade (U4 · U5 · U6 · PD-031 ampliada). **Registrar decisão em qualquer achado com recomendação**: primeiro item do menu "Status ▾", diálogo com o texto pré-preenchido pela recomendação e o critério de verificação; antes o achado de maior severidade (sem ajuste) não tinha como chegar a "decidido". **Painel Acompanhamento** quando decidido: decisão · critério (da regra: "CPL de 7 dias ≤ R$ 52 (limite da regra) · hoje R$ 58") · o que acontece na data · Resolver agora · Reabrir. **Agente com origem**: a ação do agente leva `?achado=`; na volta ("Levar ao achado") o resultado entra no histórico e a tela sugere registrar a decisão. A frase de honestidade nomeia a plataforma (Shopify), não o domínio ("E-commerce"). "Incluir em relatório" leva a entidade.
- 2026-09-22 — **Prévia com fechamento do mês (PD-038)**: no ajuste de ritmo da conta (B1) a prévia mostra, além de Investimento e Efeito estimado, "Fechamento: Mês fecha em R$ 58.500 · +30% sobre o orçamento de R$ 45.000 (cabem R$ 272/dia)" — conta, não projeção, recalculada a cada tecla. Mini gráfico com "limite" à direita e "meta" à esquerda (juntos, no B1, os rótulos se sobrepunham).
- 2026-09-22 — **Detecção sem série (PD-040)**: regra de qualidade de dado (Q3, ex.: WhatsApp sem evento no GA4 na clínica) mostra "Sem série para mostrar: a regra aponta um dado que não chega de nenhuma fonte" no lugar do mini gráfico — um gráfico reto não diria nada.
- 2026-09-23 — Limpeza de slop (PD-046): saem os selos ao lado do h1 (o status está no "Status ▾"; o tipo vai para a linha de meta: "Alerta em {entidade} · Meta Ads, desde 12 set"); "2ª vez em 30 dias"; sai a linha "evidência:" do cartão navy (uma atribuição de IA por bloco: "interpretação e hipótese por IA"); "Sem dados para interpretar. Vale só a detecção."; verificação sem código de regra e sem "Nada foi alterado no Meta Ads…"; nota "Decisão registrada. Verificar em 26 set."; status "Adiado"; sai "Voltar aos Achados" (o breadcrumb leva); o registro da prévia diz o que muda ("Reduzir o orçamento de R$ 500/dia para R$ 400/dia em Meta Ads"). Detecção: sem "regra determinística do produto" (o código vai para o `title`), Fonte e Conta em linhas próprias, mini gráfico sem os rótulos sobrepostos "meta"/"limite" e com legenda de valores ("Limite R$ 52" · "Meta R$ 45"), sem série só a frase. Diálogos: "Registrar guarda a decisão no histórico do achado. Nada muda em {plataforma}.", "Prévia: {ação}", "estimativa da IA pelo histórico".
- 2026-09-23 — Vocabulário (PD-048), achado da Norte: regra "CPA ≥ 15% acima da meta em 7 dias", métrica "CPA", "a alta do CPM acompanha a piora do CPA", "Lookalike 1% (CPA R$ 83)", critério de acompanhamento "CPA de 7 dias em até R$ 52 (limite) · hoje R$ 58", agente com o objetivo "Reduzir CPA"; a prévia estima o CPA. Ids iguais (`mock-cpl-campaign-x`).
- 2026-09-23 — **Prévia da proposta do agente (PD-058, decisão do usuário)**: vinda da conversa do Analista de mídia paga ("Levar para a prévia" → "Revisar na prévia"), a prévia abre com a proposta do agente, não com o ajuste do achado, que mostrava outro número (R$ 2.210 → R$ 1.500/dia contra mover R$ 4.200 entre plataformas). "Prévia: Mover orçamento entre plataformas", com a origem na descrição ("Proposta do Analista de mídia paga."); linhas Estado atual (as duas plataformas no mês), Mover (campo com o valor do agente e "de Meta Ads para Google Ads"), Proposta (a divisão depois de mover) e Efeito estimado ("+R$ 5.553 de receita no mês", estimativa se o ROAS de cada plataforma se mantiver), recalculados a cada tecla, com a mesma conta da conversa (`estimateRedistribution`). Registrar leva o achado a decidido com "Mover R$ 4.200 no mês de Meta Ads para Google Ads, proposta do Analista de mídia paga". "Ajustar orçamento" do próprio achado continua abrindo a prévia do ajuste.
```
┌ Prévia: Mover orçamento entre plataformas    ✕ ┐
│ Proposta do Analista de mídia paga. Registrar   │
│ guarda a decisão no histórico do achado. Nada   │
│ muda em Meta Ads e Google Ads.                  │
│ Estado atual   Meta Ads R$ 24.000 e             │
│                Google Ads R$ 18.000 no mês      │
│ Mover          [R$ 4.200] de Meta Ads para      │
│                Google Ads                       │
│ Proposta       Meta Ads R$ 19.800 e             │
│                Google Ads R$ 22.200             │
│ Efeito est.    +R$ 5.553 de receita no mês      │
│                estimativa da IA, se o ROAS …    │
│                  Cancelar  [Registrar decisão]  │
└─────────────────────────────────────────────────┘
```
- 2026-09-24 — Revisão integrada: as duas linhas de dado da Aurora com três "·" passam a dois (PD-046): "Cliques +2% com CTR estável em 1,8% · formulários iniciados −3% · envios −27%" e "CTR −28% com CPM +3% · frequência 4,6 no conjunto Interesse ortodontia 25–45 · leads −23%". O " · " segue separando o que o Perguntar à IA lê como lista.
- 2026-09-24 — **Faixa da proposta sem decisão**: fechar a prévia (Cancelar ou Esc) não perde a proposta. Enquanto o achado não é decidido, uma faixa sob o cabeçalho diz "Proposta do Analista de mídia paga sem decisão: mover R$ 4.200 de Meta Ads para Google Ads." com "Revisar a proposta" (reabre a prévia com os números do agente) e "Voltar à conversa" (a conversa de onde ela veio, `?conversa=`). Registrar a decisão tira a faixa.
- 2026-09-24 — Polish: a prévia vinda da conversa abre sem gatilho na página, então o foco caía no body ao fechar. Agora Cancelar ou Esc devolvem o foco a "Revisar a proposta", e registrar o leva ao "Desfazer" da nota.
- 2026-09-26 — **A proposta do agente não encerra o achado (PD-062, resposta do usuário · P1 da crítica 25/40)**: registrar dava o achado de estouro como decidido sem mudar o total (R$ 66.300 projetados para R$ 45.000), e "Abrir a prévia" pela conversa registrava de novo. A prévia ganha a linha **Fechamento**, igual antes e depois de mover ("Mês fecha em R$ 66.310, 47% acima do orçamento de R$ 45.000." e "Mover verba entre plataformas não muda o total: o achado segue aberto."), e o efeito estimado ganha faixa ("+R$ 5.331–5.775 de receita no mês", PD-034). Registrar põe a decisão no histórico ("Decisão registrada: mover R$ 4.200 no mês de Meta Ads para Google Ads, proposta do Analista de mídia paga. O total do mês não muda, e o achado segue aberto.") e o status fica **Aberto**; a nota diz "Decisão registrada no histórico. O achado segue aberto." com "Desfazer", que tira o registro, devolve a faixa e leva o foco a "Revisar a proposta". Uma vez por proposta, pelo id dela: a faixa "sem decisão" sai, e a prévia não reabre pela conversa ("Ver no achado") nem pelo histórico do navegador. O ajuste de ritmo do próprio achado segue registrando como decidido.
```
┌ Prévia: Mover orçamento entre plataformas    ✕ ┐
│ Proposta do Analista de mídia paga. Registrar   │
│ guarda a decisão no histórico do achado. Nada   │
│ muda em Meta Ads e Google Ads.                  │
│ Estado atual   Meta Ads R$ 24.000 e             │
│                Google Ads R$ 18.000 no mês      │
│ Mover          [R$ 4.200] de Meta Ads para      │
│                Google Ads                       │
│ Proposta       Meta Ads R$ 19.800 e             │
│                Google Ads R$ 22.200             │
│ Fechamento     Mês fecha em R$ 66.310, 47%      │
│                acima do orçamento de R$ 45.000. │
│                Mover verba entre plataformas    │
│                não muda o total: o achado       │
│                segue aberto.                    │
│ Efeito est.    +R$ 5.331–5.775 de receita       │
│                estimativa da IA, se o ROAS …    │
│                  Cancelar  [Registrar decisão]  │
└─────────────────────────────────────────────────┘
      ↓ Registrar decisão
✓ Decisão registrada no histórico. O achado segue aberto.   ↶ Desfazer
Status: Aberto ▾     Histórico · hoje  Decisão registrada: mover R$ 4.200 …
```

- 2026-09-26 — Foco na prévia do ajuste (P2 da crítica 25/40): aberta pela alternativa da conversa ("Ver o ajuste na prévia"), a prévia não tem gatilho na página, e Esc levava o foco ao body. Agora fechar devolve o foco a "Ajustar orçamento" (ou ao "Mais", quando o ajuste não é a primária), e registrar o leva ao "Desfazer" da nota, como na prévia da proposta do agente.
- 2026-10-01 — **Empresa real com a Meta Ads (fase 3 · PD-083 · Q80 A)** (`achado-empresa-real.tsx`).

```
← Achados
⚠ CPA +60% na Prospecção
Alta, precisa de ação · Prospecção, Meta Ads, desde 1 out
Aberto · 2ª vez em 30 dias
┌ Detecção ────────────────────────────────────────────────────────────────┐
│ Regra   Alta em métrica de custo        Fonte e conta  Meta Ads, Prospecção │
│ Valor   R$ 160 vs R$ 100 antes          Período  24–30 set vs 17–23 set · limite +20% │
│ dado: CPA R$ 160 nos últimos 7 dias vs R$ 100 nos 7 anteriores           │
│ CPA por dia nos 14 dias que a regra leu                                   │
└──────────────────────────────────────────────────────────────────────────┘
┌ Em acompanhamento ┐  (depois de Registrar decisão: o texto, o critério e "Verificar em 8 out")
[Investigar]  [Registrar decisão]  [Adiar 7 dias]  Resolver      (resolvido: Reabrir)
Histórico   1 out  Decisão: reduzir o orçamento da Prospecção, por Arthur Brito
            1 out  Detectado
```
  Investigar leva à campanha (detalhe), à conta (Desempenho) ou à fonte (Integrações). Registrar decisão: "O que foi decidido" e o critério da regra ("CPA de 7 dias ≤ R$ 120 (limite da regra) · hoje R$ 160"); o achado fica 7 dias em acompanhamento e, se a regra ainda disparar depois disso, volta a abrir (PD-062). Achado resolvido há mais de 30 dias: "Achado não encontrado" e Voltar aos Achados. Regras de meta (G) mostram o valor contra a meta; de orçamento (B), o gasto contra o esperado; de qualidade (Q), a fonte e desde quando.
- 2026-10-01 — **Leitura da IA (fase 4 · PD-084 · Q86 A)**. Abaixo da Detecção, o bloco **Leitura da IA**: interpretação, hipótese e recomendação, escritas pelo job quando o achado de Precisa de ação abre (uma vez; não gasta crédito), lendo a série dos 14 dias e o detalhe um nível abaixo (conjuntos da campanha, ou campanhas da conta) para apontar quem puxa a variação. Rodapé: "Escrita em 1 out, com o dado da detecção." e Perguntar sobre ele (abre o Perguntar à IA com o achado no contexto). Sem leitura (achado de qualidade, IA desligada ou ainda não escrita), o bloco não aparece.

```
┌ Leitura da IA ───────────────────────────────────────────────────────────────┐
│ INTERPRETAÇÃO   o investimento subiu e as compras ficaram parecidas          │
│ HIPÓTESE        o conjunto Interesses pode estar pagando mais caro no leilão │
│ RECOMENDAÇÃO    revisar o orçamento de Interesses e acompanhar o CPA 7 dias  │
│ Escrita em 1 out, com o dado da detecção.   Perguntar sobre ele             │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## SCREEN 05 Ask AI · PD-002 · PD-012 · PD-016

Uma capacidade, dois estados: **contextual** (side panel sobre qualquer tela) e **expanded** (conversa completa). Não são dois produtos.

Purpose: perguntar sobre os dados no lugar onde a pergunta surge, com o contexto da tela já carregado; expandir para conversa completa sem perder esse contexto.
Entry: `[Ask AI]` no header de toda tela · atalho · CTAs "→ Ask" em itens e blocos · "Expand" (contextual → expanded) · lista de conversas (Q16).
Context: chips explícitos — `Company · Source · Entity · Period · Filters · Goals` — herdados da tela **no momento da abertura** e então **pinned** à conversa (Home: company + Indicadores vs meta · Explorer: visão atual · Campaign / Product: entidade + insights ativos · Insight: item + evidência · Report: report + período). Se a tela atrás navegar ou mudar seleção, o contexto **não troca sozinho**: aparece `[Atualizar contexto]` ou "nova conversa". Editar / remover chip = mudança explícita registrada na thread.
User sees (contextual): 1 CONTEXT (chips) · 2 sugestões para o contexto · 3 thread curta · 4 resposta em blocos · 5 ações sugeridas · 6 input · Expand. A tela por trás continua visível e clicável.
User sees (expanded): 1 barra CONTEXT · 2 threads da company (retomáveis) · 3 thread completa · 4 blocos ricos: evidência · KPIs · tabela · gráfico · comparação · links de entidade · ações · "abrir no Explorer" · 5 input · Collapse.
Primary actions: perguntar · seguir sugestão · abrir entidade citada (Campaign · Product · Insight) · executar ação sugerida (→ Agent · → Ajustar (preview) · + Report) · Expand / Collapse.
Secondary actions: editar chips (registrado) · [Atualizar contexto] · nova conversa · "abrir no Explorer" · copiar / salvar resposta · mostrar fontes · feedback útil / não · retomar thread.
Output: resposta com **só as camadas necessárias** de DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO + blocos (KPIs · tabela · gráfico · comparação · links · ações) + fontes (fonte · conta · período).
Next: entidade citada · Conversa com o agente · Action Preview · Explorer / Commerce com a visão · Insight Detail.
States: sem contexto (global: sugere perguntas da company) · **contexto desatualizado** (tela atrás mudou: banner "Contexto: Campanha X · tela atual: Campanha Y → [Atualizar contexto] · nova conversa") · dados insuficientes (DADO parcial + aviso) · fonte stale / desconectada (aviso na resposta) · fora dos dados disponíveis (diz o que não sabe; nunca inventa métrica) · **status operacional** ("Consultando Meta Ads…" · "Comparando períodos…" · "Buscando metas…" · "Preparando análise…"; nunca raciocínio interno como conteúdo) · tracking insuficiente (relação indisponível + CTA) · erro.

Regras: nunca inventar métrica · sempre fonte · conta · período · hipótese nunca como causa · resposta que é uma visão oferece "abrir no Explorer" · thread preserva contexto inicial, mensagens, mudanças explícitas de contexto e entidades / fontes / períodos usados.

Contextual (side panel sobre 02.3 Campaign Detail):

```
┌───────────────────────────────────────────────────────────────────────┐
│ Acme ▾                               Sep 01–30 ▾   vs prev ▾  [Ask AI]│
├─────────────────────────────────────┬─────────────────────────────────┤
│ Performance › Campanha X            │ Ask AI                 Expand ⤢ │
│ Spend R$12k · CPL R$67 ● · ROAS 2.9x│ CONTEXT · pinned                │
│  ▲ CPL            ─ meta            │ Acme · Meta Ads · Campanha X    │
│  │        ╭────                     │ Sep 01–30 vs prev · meta CPL 45 │
│  │  ╭─────╯                         │ 1 insight ativo          editar │
│  │──╯                               ├─────────────────────────────────┤
│  └────────────────▶                 │ Sugestões                       │
│                                     │ · por que o CPL subiu?          │
│ Ad Sets 4 · Ads 11                  │ · qual ad set está pior?        │
│ ▸ Lookalike 1%   R$83 ⚠             │ · comparar com Campanha Y       │
│ ▸ Interesses     R$57               ├─────────────────────────────────┤
│ ▸ Remarketing    R$60               │ Você: por que o CPL subiu?      │
│                                     │                                 │
│ (tela continua visível e clicável)  │ DADO  CPM +18% · CTR 1.4% (=)   │
│                                     │       Conversions -5%           │
│                                     │ INTERPRETAÇÃO  o custo por      │
│                                     │   clique subiu; CTR não mudou   │
│                                     │ HIPÓTESE  saturação do Lookalike│
│                                     │   1% (freq. 3.8) pode contribuir│
│                                     │ RECOMENDAÇÃO  revisar Lookalike │
│                                     │   → Agent Creative  → Ajustar   │
│                                     │ fontes: Meta Ads · 7d vs 7d     │
│                                     ├─────────────────────────────────┤
│                                     │ Pergunte sobre Campanha X…   ↵  │
└─────────────────────────────────────┴─────────────────────────────────┘
```

Expanded (conversa completa, mesmo contexto):

```
┌───────────────────────────────────────────────────────────────────────┐
│ Acme ▾                               Sep 01–30 ▾   vs prev ▾  [Ask AI]│
├───────────────────────────────────────────────────────────────────────┤
│ Ask AI                                                    Collapse ⤡  │
│ CONTEXT  Acme · Meta Ads · Campanha X · Sep 01–30 vs prev · meta CPL45│
│          filtros: — · 1 insight ativo                          editar │
├──────────────┬────────────────────────────────────────────────────────┤
│ Conversas    │ Você: por que o CPL subiu?                             │
│ ▸ CPL Camp. X│                                                        │
│   hoje       │ DADO          CPM +18% · CTR 1.4% (=) · Conversions -5%│
│ ▸ Produto Z  │ INTERPRETAÇÃO  o custo por clique subiu; o CTR não     │
│   ontem      │                mudou                                   │
│ ▸ Receita Set│ HIPÓTESE       saturação do Lookalike 1% (freq. 3.8)   │
│   12 Set     │                pode estar contribuindo                 │
│              │ RECOMENDAÇÃO   revisar o Ad Set Lookalike 1%           │
│ + nova       │                                                        │
│              │ Ad Set          CPL      CPM     Freq.   Conversions   │
│              │ Lookalike 1%    R$83 ⚠   R$31    3.8     60            │
│              │ Interesses      R$57     R$24    2.1     70            │
│              │ Remarketing     R$60     R$28    4.2     50            │
│              │                                   abrir no Explorer →  │
│              │                                                        │
│              │ Ações   → Agent: Creative   → Ajustar budget (preview) │
│              │ fontes: Meta Ads conta 1123 · 7d vs 7d anteriores      │
│              ├────────────────────────────────────────────────────────┤
│              │ Você: e se eu pausar o Lookalike?                      │
│              │ ▍Consultando Meta Ads… · Comparando períodos…          │
│              ├────────────────────────────────────────────────────────┤
│              │ Pergunte…                                          ↵   │
└──────────────┴────────────────────────────────────────────────────────┘
```

Decision log
- 2026-09-19 — Ask AI não é rota; side panel contextual + estado expanded da mesma capacidade. Contexto explícito em chips. Resposta usa só as camadas de evidência necessárias e pode ser KPI · tabela · gráfico · comparação · links · ações.
- 2026-09-19 — Contextual = side panel à direita, tela atrás visível e clicável. (ex-Q15)
- 2026-09-19 — Contexto **pinned** na abertura; navegação ou seleção na tela atrás não troca o contexto silenciosamente → `[Atualizar contexto]` ou nova conversa.
- 2026-09-19 — Threads persistidas por company: contexto inicial · mensagens · mudanças explícitas de contexto · entidades / fontes / períodos. Expanded lista e retoma. (ex-Q16)
- 2026-09-19 — Estados de espera são **status operacional observável** (Consultando… · Comparando… · Buscando metas… · Preparando análise…), nunca "passos de raciocínio".
- 2026-09-19 — Chips Company e Período refletem a seleção viva do header (não fazem parte do contexto pinned da tela). Mudar período no header atualiza o chip; só o contexto da tela exige [Atualizar contexto].
- 2026-09-19 — Implementada (mockup). Contextual = painel fixo **não-modal** à direita (360px; a tela recebe padding e continua clicável) — não é Sheet, para honrar "tela atrás visível e clicável". Expanded = Sheet modal largo (~1100px) com lista de threads salvas por company à esquerda e a mesma conversa à direita; Collapse volta ao painel. Contexto **pinned** na abertura; navegar com o painel aberto mostra banner "Tela atual: … → Atualizar contexto · Nova conversa". Respostas roteirizadas por escopo (`src/mocks/ask.ts`) no padrão de evidência, com KPIs · tabela · ações · "abrir no Explorer" · fontes; status operacional em 4 passos antes da resposta. Botão Ask AI no header alterna o painel (estado pressionado).
- 2026-09-21 — Critique Impeccable (16/40) → correções: (a) **o contexto fixado passa a ser verdade**: a linha de fontes da resposta deriva do período vivo do header (chip e resposta se contradiziam: chip "Ago 01–31", resposta "Set 01–19"); (b) **"Atualizar contexto" deixa rastro** — em vez de renomear o passado, insere um turno de sistema ("Contexto atualizado: X → Y. As respostas acima seguem valendo para o contexto anterior"); retomar uma conversa salva passa a fixar o contexto guardado nela; (c) **resposta honesta fora do domínio**: pergunta sem métrica das fontes conectadas devolve "não encontrei esse dado nas fontes conectadas desta company" + caminho para Settings › Connections, em vez de uma resposta pronta com números confiantes; (d) a conversa é `role="log" aria-live="polite"` e o foco volta ao campo depois de enviar (a resposta nunca era anunciada); (e) abrir move o foco para dentro do painel, Esc fecha e fechar devolve o foco ao botão que abriu; (f) rótulos em pt-BR ("Contexto fixado" · "Expandir" · "Recolher" · "Fechar Ask AI"); turnos separados por linha e com hora; painel `w-full max-w-[360px]` com espaço reservado a partir de `lg` (a 1024 ele cobria 47% do conteúdo e a 390, 92%); Esc fecha com o foco em qualquer lugar; retomar conversa salva fixa o contexto guardado nela (`pinContext`, porque `setScreen` + `repin` fixava o contexto antigo); "Expandir conversa" desfaz a colisão de nome com o "Expandir Campanha X" das tabelas; lista de conversas do expanded some abaixo de `sm`.
- 2026-09-22 — Análise de usabilidade (U1 · U2 · U3). **A resposta é da entidade em contexto**: a tela declara `entity` (campanha · produto · achado) e `answerFor` monta dado, interpretação, hipótese, recomendação, tabela e ações a partir do seed dela e do estado vivo (fila de triagem · metas · integrações). Antes eram roteiros fixos: Bolsa Tote Couro recebia o funil do Vestido Midi Linho; "por que o CPL subiu?" na Busca | Marca e Genérico (CPL −7%) respondia com o Lookalike 1% da Meta; todo achado recebia a regra G2. **Premissa falsa é corrigida** numa nota acima da evidência ("O CPL da Busca | Marca e Genérico não subiu: caiu 7%"); período fora do seed também vira nota (PD-033). **Sugestões pela entidade** ("qual grupo de anúncios está pior?" no Google, "comparar com <campanha de melhor CPL>"). Visões sem entidade respeitam o filtro de plataforma/categoria do Explorador. **Conversas novas entram na lista** do expandido (a primeira pergunta cria a conversa). Ações com contexto (agente com entidade e achado; "Ver integrações" em vez de Configurações); fonte = plataforma · conta · janela (saiu "detection-rules.md"); status operacional nomeia a fonte consultada.
- 2026-09-22 — **Conversas guardadas no navegador (PD-036)**: a lista do expandido sobrevive a recarregar a página. Perguntas de orçamento ("vou estourar o orçamento do mês?") respondem com o achado B1 (PD-038); a leitura geral lista as metas fora a partir de Metas, não uma frase fixa sobre o CPL.
- 2026-09-22 — **Respostas da empresa ativa (PD-040 · PD-042)**: conversas salvas são por empresa; na empresa sem loja a leitura geral usa Leads · CPL · Taxa de conversão · Orçamento, pergunta de ROAS diz que não há receita e responde pelo CPL, E-commerce diz que não há loja, e "onde a página perde lead?" (sugestão quando a campanha tem funil de página) separa antes e depois do clique. O "não sei" lista as fontes da empresa.
- 2026-09-23 — Limpeza de slop (PD-046): **evidência em prefixo** ("dado: …" · "interpretação: …", PD-016) em vez da grade de 6,5rem com rótulos em caixa alta, que espremia o texto no painel de 360px; **chips em uma linha** (empresa · tela · período · primeiro detalhe) e o resto em "+N" (Desempenho chegava a 14 chips, ~300px, antes da primeira sugestão); rótulos "Contexto" e "Sugestões" em caixa de frase; sugestões sem o "·" como marcador; **"Nova conversa"** com ícone nos três lugares (era "nova conversa", "Nova conversa" e "+ nova"); "Abrir no Explorador" sem seta; turno de sistema "Contexto trocado para B. As respostas acima são sobre A."; **placeholder** pela entidade ou visão ("Pergunte sobre E-commerce…") — o `\w` não casava letra acentuada e saía "Pergunte sobre Visão: E-commerce…"; abaixo de `sm` o painel ocupa a largura toda (deixava 30px da página à vista a 390px). Respostas do seed reescritas no mesmo padrão (sem travessão, sem cadeia longa, limites com unidade, sem "reconectar" loja que a empresa nunca teve).
- 2026-09-23 — **Avaliação e "Para aprofundar" (Q44 A · PD-056)**: toda resposta termina com **Útil / Não útil** (ghost `icon-xs` com ThumbsUp e ThumbsDown, `aria-pressed`, grupo "Avaliar esta resposta", na linha de "fontes:"); clicar de novo retira; a escolha fica na mensagem e a conversa salva a guarda. Uma linha **"Para aprofundar:"** com um link, quando o assunto casa com o catálogo: criativo → Construção de experimentos; página ou formulário → Revisão do funil; orçamento e eficiência → Estruturação de mídia paga; rastreamento → formação de UTM; conversão da loja → formação de página de destino; custo acima da meta → Diagnóstico de CPL alto (Aurora) ou Análise de performance (Norte); ROAS, visão e metas → Análise de performance; "o que mudou" → Reunião de resultados. Sem link em integrações, canais e perguntas sem resposta. **Norte fala CPA e conversões** (PD-048): "por que o CPA subiu?", "as mesmas conversões custariam…", conversa salva "CPA Prospecção | Coleção Primavera". O campo aceita "Playbook: …" como assunto. Na linha da regra do achado, ", limite X" (era a terceira "·").
- 2026-09-23 — **Créditos de IA (PD-057)**: cada resposta gasta 1 crédito, no envio. Com saldo baixo (até 60) ou esgotado, uma nota acima do campo ("Saldo baixo: 40 créditos de IA. A franquia renova em 1 out." · "Créditos de IA esgotados. A franquia renova em 1 out.") com Comprar créditos; sem saldo, Enviar e as sugestões ficam desabilitados e o texto digitado fica no campo. Uma nota por conversa, não uma por resposta.
- 2026-09-23 — **Conversa sobre AI Elements (ADR-001)**, com o mesmo contrato e o que as entradas acima decidiram. Painel (360px) e expandido usam Conversation, Message, Task, Sources, Suggestion, PromptInput e Shimmer, sobre um `Chat` do AI SDK por conversa guardado no painel: fechar ou expandir no meio da resposta não a interrompe nem a perde, e o `Chat` só carrega quando o painel abre. O status operacional continua sendo as consultas ("Consultando Meta Ads… · Comparando períodos…" até "Preparando análise…"), agora como as ferramentas que o Copiloto chama; terminada a resposta fica o registro recolhido "Consultou Meta Ads, comparação de períodos e metas". Nada de raciocínio como conteúdo. A resposta segue em `AnswerBlocks` (prefixo "dado: …", "Para aprofundar"); a linha de fontes vira "1 fonte consultada" com o link de onde conferir, e à direita dela ficam Copiar e Útil / Não útil (guardado na própria mensagem). As conversas antigas do navegador são convertidas na leitura, sem perder o turno de contexto nem a avaliação. Créditos (PD-057) iguais aos da entrada acima: 1 por resposta no envio, a nota acima do campo com Comprar créditos e, sem saldo, Enviar e as sugestões desabilitados (o Enter respeita o botão, então o texto fica no campo). Correções junto: o "não sei" deixa de responder "previsão do tempo" com dado (o vocabulário casava "visão" dentro de "previsão"); chips do contexto sem repetição (a Demanda da clínica listava o CPL duas vezes).
```
┌ Perguntar à IA                      Expandir  ✕ ┐
│ Contexto                        + Nova conversa │
│ [Norte] [Desempenho] [1–30 set] [Campanha…] +3  │
├─────────────────────────────────────────────────┤
│                        ┌ por que o CPA subiu? ┐ │
│ 🔍 Consultou Meta Ads, comparação de períodos… ▾│
│ dado: CPM +18%, CTR estável em 1,4% …           │
│ interpretação: …   hipótese: …                  │
│ [tabela]  [Agente: Criativo] [Abrir achado]     │
│ Para aprofundar: Playbook de experimentos       │
│ 1 fonte consultada ▾                 ⧉  👍  👎  │
│ ░ Consultando Meta Ads… (enquanto responde)     │
├─────────────────────────────────────────────────┤
│ [qual conjunto…?] [comparar com …]              │
│ [Pergunte sobre Prospecção | Coleção…      ⏎]   │
└─────────────────────────────────────────────────┘
```

- 2026-09-26 — **Só a resposta com dado gasta (PD-064, resposta do usuário)**: o crédito sai quando a resposta chega, e só se ela traz dado (antes saía no envio). "Não encontrei esse dado" e a resposta interrompida antes do dado não gastam, e o histórico de Créditos de IA registra só a resposta cobrada. Sem saldo, a pergunta segue sem sair, porque a resposta pode ter dado.
- 2026-09-29 — **Geist (PD-076)**: sai o ✨ do título do painel, do botão do header e da paleta (o botão diz "Perguntar à IA" com a tecla "/", e "IA" quando estreito); sugestões iniciais em linhas ghost com inicial maiúscula (a pílula larga saía cortada no painel de 360px); próximas perguntas seguem na faixa; envio ↑ redondo; Expandir e Recolher sem ícone.
- 2026-09-29 — **Empresa real sem fonte (PD-080)**: o painel diz "Ainda não há dado da {empresa} para ler." e não gasta crédito (`ask-panel-sem-dado.tsx`).
- 2026-10-01 — **Empresa real com a IA de verdade (fase 4 · PD-084 · ADR-001)** (`ask-panel-empresa-real.tsx` · `server/rotas/ia.ts` · `server/ia/copiloto.ts`). A mesma conversa (AI Elements), o mesmo contrato: contexto fixado na abertura, status operacional, padrão de evidência, Útil · Não útil, conversas no expandido. O Copiloto é um agente do Mastra no servidor (Claude Opus 5.5 · Q85 A) com quatro ferramentas que leem o banco com a sessão da pessoa (mídia por período com a comparação, campanhas, conjuntos e anúncios, metas do mês, achados abertos) e entrega a resposta pela ferramenta `responder`, que a API transforma na `data-answer` de sempre.

```
Você: por que o CPA subiu?
Consultou Meta Ads e achados ▾          (o resumo de cada consulta; o modelo leu o dado inteiro)
dado: CPA R$ 130 em 24–30 set vs 17–23 set, +30%.
interpretação: o investimento subiu mais que o resultado.
CPA R$ 130 · +30%                        fontes: Meta Ads · Loja Teste Principal · 24–30 set vs 17–23 set
1 fonte consultada ▾  ⧉  👍 👎           Conferir em Desempenho
```
  Cobrança (PD-064): 1 crédito do espaço por resposta com dado, no servidor, quando a resposta chega; "fora das fontes" (vendas da loja, GA4, CRM) diz o que falta e não gasta; resposta interrompida não gasta. Sem saldo a pergunta não sai e a nota de créditos leva a Configurações › Créditos de IA. Conversas no banco, de quem perguntou, por empresa (Q88 A): o expandido lista as 30 mais recentes ("hoje, 14:05 · Desempenho") e retoma qualquer uma, em qualquer aparelho; trocar o contexto e o Útil gravam a conversa inteira. O histórico vai ao modelo em texto (pergunta e resposta), sem o raciocínio de outra resposta. Abrir, fechar ou expandir o painel não interrompe a resposta. Sem dado da Meta Ads, a nota de sempre; IA desligada no deploy: "O Perguntar à IA ainda não está disponível para a {empresa}.".

---

## SCREEN 06 Marketing OS · PD-018 · PD-044 · PD-058

```
Marketing OS
21 agentes · 205 créditos de IA
(nota de saldo baixo ou esgotado · PD-057)

Conversas recentes                                            Ver todas (5)
┌──────────────────────────────────────────────────────────────────────────┐
│ 3 variações sugeridas para o Lookalike 1%  Analista de criativos · hoje   Retomar │
│ Frete surpresa no pagamento…              Analista de funil · ontem      Retomar │
└──────────────────────────────────────────────────────────────────────────┘
Todos   Copilotos   Apresentações   Imagens e design
──────────────────────────────────────────────────────────────────────────
[⌕ Buscar agente ou problema…                    ] [Todas as áreas ▾] [☆ Favoritos]
┌──────────────────────────────────────────────┬───────────────────────────┐
│ Planejador de campanhas   Planejamento  8 créd.│ Planejador de campanhas   │
│ Analista de mídia paga ★  Análise       8 créd.│ Marketing · Planejamento  │
│ Analista de funil         Análise       5 créd.│ Estrutura uma campanha…   │
│ Criador de diagnóstico…🔒 Diretoria…   12 créd.│ [Conversar com o agente] ☆│
│ …                                              │ Entrada   • Objetivo …    │
│                                                │           Lê sozinho: …   │
│                                                │ Processo  Estruturar…     │
│                                                │ Saída     1. Objetivo …   │
└──────────────────────────────────────────────┴───────────────────────────┘
celular: linha = nome + custo na primeira linha, o que resolve na segunda; toque abre a conversa
```

Purpose: catálogo dos agentes do PRD e retomada das conversas; a entrada principal de um agente segue contextual (PD-018).
Entry: menu (Marketing OS) · "Voltar ao Marketing OS" da conversa · `?agente=` seleciona.
Context: empresa (plano) · saldo de créditos da conta (PD-057). Perguntar à IA abre com "Marketing OS · N agentes · Saldo de créditos de IA · Selecionado".
User sees: 1 título + "21 agentes · N créditos de IA" (leva a Configurações › Créditos de IA) + nota de saldo (PD-057) · 2 conversas recentes (até 4) · 3 busca · tipo (Todos · Copilotos · Apresentações · Imagens e design) · área · favoritos · 4 cartões (ícone próprio · nome · categoria · custo · ★ · 🔒 plano) · 5 agente selecionado: nome · categoria · o que faz · o que resolve · Conversar com o agente · Entrada (o que a pessoa informa + o que ele lê sozinho) → Processo → Saída · créditos por entrega (pedir não gasta; depois da entrega, 1 por pergunta) · plano / fonte que falta · Instruções e ferramentas · onde mais aparece.
Primary actions: selecionar agente · Conversar com o agente · Retomar conversa.
Secondary actions: buscar · filtrar · favoritar · abrir Créditos de IA (consumo e compra).
Output: agente escolhido ou conversa retomada.
Next: 06.1 Conversa.
States: sem conversas (a seção some) · busca sem resultado (Limpar filtros) · agente bloqueado pelo plano (🔒 + "Plano Crescimento", quando o plano da conta for menor que o do agente; no Performance nada bloqueia) · fonte ausente ("Precisa de loja conectada" · "CRM em breve · entrega modelo") · saldo baixo, insuficiente ou esgotado (nota do PD-057 com Comprar créditos).

Decision log
- 2026-09-19 — Taxonomia inicial = proposta da Q5 (Creative Analysis · Landing Page Analysis · Campaign & Media Planning · Copy & Communication · Tracking & UTM) **assumida até decisão**; trocar nomes não altera a estrutura. Lista em rows, não cards (PD-018: hub é secundário).
- 2026-09-21 — Critique Impeccable (19/40) → correções: (a) **o Hub passa a liderar com as execuções recentes** e o catálogo de capacidades vem depois — PD-018 diz que a invocação contextual é o acesso principal, então o peso visual estava invertido contra a própria decisão; (b) **"Retomar" retoma**: a execução carrega a entidade na query (`/agents/creative?campaign=campaign-x`), em vez de cair num formulário vazio com Gerar desabilitado; (c) **"usado em" vira "Aparece em" com links reais** na língua do usuário (campanhas · produtos · insights · metas · conexões) — era texto cinza inerte nomeando telas que o usuário não encontra na navegação, e é justamente o trabalho do índice devolver ao ponto do problema; (d) cada capacidade diz **o problema que resolve** ("Resolve: criativo saturado ou caro"), porque Q5 segue indecidida e o nome da capacidade não é vocabulário do usuário; (e) `shortName` no seed dá **um vocabulário só** ao Hub e aos menus contextuais (Hub dizia "Creative Analysis", o menu dizia "Creative"); (f) resumos de execução ganham a marca "IA ·" (eram conclusões de máquina como fato puro) e as execuções ganham contagem; (g) a 390px a grade de quatro colunas sobrepunha texto sem gerar overflow de página → grade responsiva; anel de foco visível nas linhas (era a única lista do app sem ele); estado vazio de execuções; a linha da capacidade deixa de ser um link envolvendo outros links (âncora aninhada é HTML inválido).
- 2026-09-21 — **Marca**: o ícone de robô representava a IA em cinco pontos do app (Hub, Agent Run, Insight Detail, Campaign Detail, Product Detail), contra a regra explícita de `brand.md` e `DESIGN.md` ("IA representada por nós, conexões, camadas e movimento — nunca por robôs"). Substituído por `Waypoints` em todos.
- 2026-09-21 — **Linguagem de painel (PD-024)**: Execuções recentes e Capacidades em cartões; ícone da capacidade em cobalto.
- 2026-09-22 — **Taxonomia decidida (PD-039 · Q5 A)**: as cinco capacidades do Hub deixam de ser "assumidas até decisão" e viram o ponto de partida. Textos visíveis sem inglês (PD-023): "Falta de texto para anúncio…", "Textos para anúncios…", fontes "Contexto da empresa · E-commerce" e "Metas", "rastreamento" no lugar de "tracking", status "Lendo contexto da empresa… · Preparando resultado…", estado vazio "…um achado e use o botão Agente". Plano de mídia passa a aparecer em achados (o B1 de orçamento o chama, PD-038).
- 2026-09-23 — **Marketing OS (PD-044, nome do print)**: o título da tela e o item do menu passam a "Marketing OS", com a linha "Agentes de IA para tarefas de marketing · 5 agentes · nada executa sem a sua confirmação". "Aparece em › Playbooks" leva a /playbooks. Estrutura e ordem iguais (execuções primeiro; PD-018).
- 2026-09-23 — Limpeza de slop (PD-046): subtítulo "5 agentes" (sai "Agentes de IA para tarefas de marketing · … · nada executa sem a sua confirmação"); seção **"Agentes"** (era "Capacidades · 5"); sai o ícone Waypoints em cobalto repetido nas cinco linhas; sob o nome, só o problema que o agente resolve (sai o molde "Resolve:"); a linha inteira abre o agente ("Aparece em campanhas, produtos e achados" fica por cima); sai "IA ·" de cada execução — uma atribuição no painel, "Resumos gerados por IA"; "Abrir agente".
- 2026-09-23 — Q45 A (nota no PD-044): depois da lista, a linha quieta "Também: apresentações, imagens e design, em breve" (PRD § 21), sem cartão nem selo.
- 2026-09-23 — **Créditos de IA (PD-057)**: subtítulo "5 agentes · 205 créditos de IA" (o saldo leva a Configurações › Créditos de IA); cada agente com o consumo estimado na linha do nome ("5 créditos por execução", PRD § 10); nota de saldo baixo ou esgotado sob o cabeçalho.

- 2026-09-23 — **Catálogo do PRD e layout do mock do site (PD-058)**: 21 agentes em cartões (ícone em ladrilho cloud · nome · categoria; selecionado em navy) e, ao lado, o agente selecionado em Entrada → Processo → Saída, como no mock "Marketing OS" do site da The Growth. Abaixo de `lg` não há painel: o cartão abre a conversa, que mostra o mesmo "como trabalha" no vazio. "Execuções recentes" vira **Conversas recentes** (retomar = a mesma conversa). Nomes no formato de papel ("Analista de criativos"); o Hub continua dizendo o que cada um resolve.
- 2026-09-23 — **Merge com PD-046..056**: subtítulo com "21 agentes" (PD-046); a linha "Também: apresentações, imagens e design, em breve" (Q45 A) sai, porque os agentes existem; a categoria vai na linha de meta sob o nome (sem eyebrow) e o problema resolvido aparece sem o molde "Resolve:"; "Também aparece em" em prosa ("campanhas e achados"); sai a frase de rodapé que explicava o Marketing OS. Créditos (PD-057): o subtítulo fica "21 agentes · 205 créditos de IA", com o saldo levando a Configurações › Créditos de IA; o custo de cada agente vai na linha da categoria do cartão ("Análise · 8 créditos"); a nota de saldo fica sob o cabeçalho. O consumo por funcionalidade, pessoa e empresa fica em Créditos de IA, sem popover próprio no Marketing OS. Os ladrilhos de ícone do mock do site ficam como exceção à regra de ícone em quadrado (PD-058).
- 2026-09-24 — Revisão integrada: a fileira de tipos (Todos · Copilotos · Apresentações · Imagens e design) rola na horizontal abaixo de ~450px; antes estourava a página a 390px.
- 2026-09-24 — Revisão integrada: a conversa da sessão aparece em Conversas recentes como "agora", como no histórico de créditos e nas rotinas (o relógio do protótipo está parado em 21 set); antes saía a hora real ("24 de set, 02:26") ao lado de "hoje, 09:20" do seed.
- 2026-09-24 — **"Ver todas" nas conversas recentes**: o hub mostra 4 e, com mais, "Ver todas (N)" abre a lista inteira ("Mostrar menos" recolhe). Abaixo de `xl` era o único caminho para as conversas antigas, porque a lista por agente só existe no painel lateral da conversa.
- 2026-09-24 — **Polish (Impeccable)**: a partir de `lg` o cartão é um rádio do grupo "21 agentes": as setas escolhem, Enter abre a conversa do escolhido e o Tab sai direto para "Conversar com o agente" (eram 24 paradas de Tab e o cartão era anunciado como alternância); abaixo de `lg` o cartão é um link para a conversa. Categoria e custo em linhas próprias (o "·" sobrava no fim da linha em 12 dos 21 cartões). Um ícone por agente, como a exceção da PD-058 diz (quatro apresentações, os dois de relatório e as duas de imagem repetiam). "Conversar com o agente" sobe para logo abaixo do que o agente resolve (a 900px ficava fora da primeira dobra). Busca sem acento ("orcamento" acha). "Instruções e ferramentas" lista em prosa só o que o agente consulta (montar a apresentação não é fonte), e a linha de custo diz a regra da PD-061: "Pedir não gasta; depois da entrega, cada pergunta custa 1."

- 2026-09-26 — **Lista e painel juntos (P2 da crítica 25/40)**: ao filtrar, o painel mostra o escolhido se o filtro o mantém, senão o primeiro visível, e só há um rádio marcado (antes o painel seguia com um agente que o filtro tinha tirado). Lista vazia, sem painel. O contêiner passa a `overflow-clip`: com `overflow-hidden` ele virava contexto de rolagem, e o painel não grudava no topo ao rolar. Nas apresentações e nas imagens, em que a categoria repetia o tipo ("Apresentações", "Imagens e design"), o cartão mostra o problema que o agente resolve ("Reunião de resultados sem material", "Designer pedindo briefing e recebendo um áudio"). Agente que não entrega nesta empresa por falta da fonte (Analista de e-commerce na Clínica Aurora) mostra "Precisa de loja conectada", com a tomada, no lugar do preço; o painel tira a linha de preço e fica com o selo.
```
┌────────┐ ┌────────┐ ┌──────────────┐ ┌──────────────┐
│ ▣      │ │ ▣      │ │ ▣            │ │ ▣          ⏚ │
│ Criador│ │ Analis-│ │ Criador de   │ │ Analista de  │
│ de …   │ │ ta de  │ │ apresentação │ │ e-commerce   │
│ Reunião│ │ mídia  │ │ Reunião de   │ │ Análise      │
│ de …   │ │ Análise│ │ resultados…  │ │ Precisa de   │
│ 12 cr. │ │ 8 cr.  │ │ 12 créditos  │ │ loja conect. │
└────────┘ └────────┘ └──────────────┘ └──────────────┘
```
- 2026-09-29 — **Geist (PD-076, decisão do usuário)**: a grade de cartões com ladrilho de ícone (a estrutura que a PD-046 proíbe) vira **lista mestre-detalhe**: nome com as marcas (★ · 🔒 · tomada), o que resolve e o custo à direita; selecionada = fundo muted. O rádio, as setas e o Enter continuam a partir de `lg`; abaixo disso a linha é link para a conversa. Conversas recentes numa lista com hairline (sem ícone por item), "Ver todas" ao lado do título. Tipos em abas sublinhadas acima da barra de busca, área e favoritos. A coluna do meio diz, nas 21 linhas, o problema que o agente resolve (antes misturava categoria e problema); o nome tem coluna de 15rem ou mais e não trunca a 1440px. O nome no painel ao lado desce a 20px, um degrau abaixo do h1. `AgentAbout` sem linha do tempo de ícones: Entrada · Processo · Saída como lista de definição (entradas em lista, "Lê sozinho: …" em texto, saída numerada). "Conversar com o agente" sem seta.

---

## SCREEN 06.1 Conversa com o agente · PD-016 · PD-018 · PD-058 · ADR-001

```
VAZIA
Marketing OS › Analista de mídia paga ★                 Sobre o agente  [Nova conversa]
──────────────────────────────────────────────────────────────────────────────
                         Analista de mídia paga
        Analisa a distribuição entre plataformas e propõe a redistribuição.
                 Leio sozinho: campanhas, metas e ritmo de gasto.
                        Análise · 8 créditos por entrega
      (aviso de fonte ou plano · nota de saldo · PD-057)
      ┌─────────────────────────────────────────────────────────────┐
      │ Contexto fixado  Campanha: …  Origem: achado …               │
      │ Peça ao analista de mídia paga…                              │
      │ Pedir não gasta. A entrega custa 8 créditos. Saldo: 205. (↑) │
      └─────────────────────────────────────────────────────────────┘
      Onde estou desperdiçando orçamento?                 8 créditos
      Redistribuir o orçamento do mês                     8 créditos
      Comparar Meta Ads e Google Ads                      8 créditos

COM MENSAGENS (coluna de 720px, sem cartão; campo no pé)
Marketing OS › Analista de mídia paga ★       Sobre o agente  Duplicar  [Nova conversa]
──────────────────────────────────────────────────────────────────────────────
                                       Quero o plano de mídia do mês  (bolha)
   Vou analisar a distribuição entre plataformas… Leio …
   [Gerar plano · 8 créditos]  Saldo: 205.
   ◌ Pensou por 1 s ▾      ⌕ Consultou contexto da empresa, campanhas… e metas ▾
   ┌ Plano de mídia ─────────────────── Salvar · Exportar texto · Relatório ┐
   │ DADO · INTERPRETAÇÃO · HIPÓTESE · seções/slides/peças                  │
   └────────────────────────────────────────────────────────────────────────┘
   ┌ Mover R$ 4.200 de Meta Ads para Google Ads ─────────────────┐
   │ Estimativa: … [Levar para a prévia] [Recusar]              │
   └─────────────────────────────────────────────────────────────┘
   3 fontes consultadas ▾     ⧉ 👍 👎  [↻ Gerar de novo · 8 créditos]
   (Transformar em plano de 7 dias · 8 créditos) (O que é dado… · 1 crédito)
   ┌ Pergunte sobre a entrega…                                        (↑) ┐
   └ Cada resposta com dado custa 1 crédito e não refaz a entrega. Saldo: 197.┘

SOBRE O AGENTE (gaveta à direita)
   nome · categoria · créditos por entrega │ Como trabalha: Entrada · Processo · Saída │ Conversas com este agente
```

Purpose: conversar com um agente como com alguém do time: ele pergunta o que falta, consulta as fontes da empresa, entrega na conversa e propõe ação que só vale com confirmação.
Entry: Hub (Conversar · Retomar) · chamada contextual (`?campaign=` · `?product=` · `?achado=` · `?material=`) · `?conversa=` retoma.
Context: empresa · entidade · origem, fixados ao abrir (chips "Contexto fixado"). Perguntar à IA abre com "Agente: nome · contexto".
User sees: 1 breadcrumb · nome · categoria · créditos por entrega · ★ · 2 contexto fixado · 3 conversa: mensagens · raciocínio (recolhido) · consultas numa linha ("Consultou …", abre com o que cada uma trouxe, sem JSON) · resposta · entregável (Artifact: evidência antes do conteúdo; seções · slides · peças ilustrativas) · ação proposta (Confirmation) · avisos (plano · saldo · fonte) · fontes consultadas · 4 sugestões · 5 campo de mensagem com custo e saldo · 6 (xl) como trabalha + conversas com ele.
Primary actions: enviar mensagem · seguir sugestão · confirmar / recusar ação · Anexar ao achado (quando chamado de um).
Secondary actions: Salvar · Exportar texto · Relatório · Duplicar · Nova conversa · copiar · útil / não útil · refazer · parar.
Output: entregável salvo ou exportado · ação levada à prévia · resultado no histórico do achado.
Next: prévia do achado · Relatórios · entidade · Hub.
States: vazio (o agente se apresenta + sugestões) · pergunta de esclarecimento (sem crédito) · pensando · consultando · entregue · proposta aguardando resposta · levada para a prévia / registrada no achado / recusada, com a alternativa · substituída por uma entrega mais nova · bloqueado pelo plano (campo desabilitado) · sem fonte (não entrega, não cobra) · saldo insuficiente (não executa).

Decision log
- 2026-09-19 — Implementada (média fidelidade, mockup): outputs roteirizados por capacidade em `src/mocks/agents.ts`; output sempre abre com o padrão de evidência antes das seções; hipótese nunca como causa. Rota `/agents/:agentId` (nível abaixo do Hub); query `campaign` / `product` pré-preenche a entidade.
- 2026-09-21 — Corrigido junto com a critique do Hub: a tela estourava a 390px (grid de 12 colunas e grade de saída em 2 colunas, sem variantes responsivas) → empilha abaixo de `lg` e a saída vira uma coluna abaixo de `sm`; breadcrumb com `aria-current` e anel de foco.
- 2026-09-21 — Critique 06.1. **Todo número do output passa a vir do seed da entidade selecionada.** Antes `runAgent` só interpolava o nome: qualquer campanha recebia o pior ad set da Campanha X ("Lookalike 1%, CPL R$ 83"), qualquer produto recebia o funil do Produto Z, e o agente de copy imprimia a CVR do Produto W (0,8% · sessões +30%) sob o produto escolhido. Sem dado para a entidade, o output diz isso em vez de emprestar o número de outra.
- 2026-09-21 — **Entidade incompatível no link é recusada, não adivinhada.** A invocação contextual (PD-018) mandava `?campaign=` para capacidades de produto e vice-versa; o Select exibia um valor fora da própria lista e o link "abrir entidade" caía em rota inexistente. `agentQuery` resolve a query certa na origem (da campanha, só o produto que ela promove — PD-019) e a tela ignora o param de tipo errado com aviso.
- 2026-09-21 — **Os inputs governam o output.** Objetivo, canal, convenção e budget mudam o que é dito; o refino chega ao gerador por parâmetro explícito (chamar `run()` no mesmo tick do `setValues` lia o estado anterior) e aparece no output como "Ajuste pedido". Antes, 1,7s de status devolviam texto idêntico.
- 2026-09-21 — **Salvar deixa rastro real**: `RunsProvider` no mesmo nível da triagem, e o Hub lê as execuções do store. Exportar gera `.md` de verdade; antes chamava a mesma função de salvar e afirmava uma gravação que não existia. A entidade opcional (Tracking & UTM) deixa de bloquear o botão.
- 2026-09-21 — Acessibilidade: região viva anuncia status, output pronto e gravação; o foco vai para o título do output (no mobile o resultado nascia 753px abaixo da dobra, sem aviso); o botão Gerar não se desabilita sob o próprio foco (`aria-disabled` + `aria-busy`). O split usa container query, porque a 1024px com o painel do Ask AI aberto a coluna de texto ficava em ~57px. Output rotulado como gerado por IA, com "dado medido · interpretação e hipótese por IA" (PD-016), e os chips de contexto passam a derivar de Settings › Company Context.
- 2026-09-21 — **Linguagem de painel (PD-024)**: Dados de entrada e Resultado em dois cartões lado a lado (4/12 · 8/12 acima de `@4xl`); o vazio do resultado é uma área tracejada dentro do cartão.

- 2026-09-22 — Critique geral. "Relatório" passa contexto; "Voltar ao Hub" vira "Voltar aos Agentes"; "Exportar .md" vira "Exportar texto".
- 2026-09-22 — Análise de usabilidade (U6 · U19). **Execução chamada de um achado** (`?achado=`): nota "Chamado do achado <título>", objetivo pré-selecionado pelo achado (ex.: "Reduzir abandono no pagamento" para o Vestido) e, no resultado, **"Levar ao achado"** como primária — grava o resultado no histórico do achado e volta para ele. Página de destino usa o diagnóstico do funil: fala da etapa que de fato perde (na Bolsa Tote Couro, antes do carrinho), não sempre "carrinho → pagamento".
- 2026-09-22 — **Empresa sem loja (PD-040 · PD-039 nota)**: Página de destino e Texto pedem a campanha ("Campanha / página" · "Campanha / oferta") em vez de produto; Página de destino lê o funil da página no GA4 e Texto parte do tema e do CPL da campanha. Plano de mídia distribui pelo CPL e Rastreamento aponta também o contato sem evento de conversão (WhatsApp). Execuções recentes são da empresa ativa.
- 2026-09-23 — Breadcrumb e volta dizem "Marketing OS" (PD-044).
- 2026-09-23 — Limpeza de slop (PD-046): a caixa tracejada de ~420px "O resultado aparece aqui…" vira uma frase no cartão ("Traz a evidência das fontes, análise, …", das seções do agente); título "Resultado" com uma atribuição só ("interpretação e hipótese por IA"); saem os ícones antes do h1 e do resultado; "Contexto da empresa" + link "Editar"; "Aberto a partir do achado X."; "Este agente analisa campanhas. Escolha uma abaixo."; "Anexar ao achado" (era "Levar ao achado"); "Ex.: foque em vídeo, tom mais formal"; texto exportado sem "(IA)". Clínica: as sugestões de anúncio não anunciam serviço gratuito, preço, parcelamento nem "antes e depois" (Código de Ética Odontológica).
- 2026-09-23 — **Avaliação do resultado (Q44 A · PD-056)**: o resultado termina com Útil / Não útil (grupo "Avaliar este resultado"), guardado na execução; gerar de novo ou refinar zera. "Playbook: {material}" vira "Material: {material}" (o arquivo é material de uma etapa de playbook · PD-050). Norte (PD-048): "Reduzir CPA", "CPA R$ 45", "(CTR, CPA e frequência)", "Lookalike 1% (CPA R$ 83, …)".
- 2026-09-23 — **Custo antes de gerar (PD-057)**: sob o botão, "Custa 5 créditos. Saldo: 205." (também a descrição acessível do botão e do campo de refino); gerar, gerar de novo e refinar gastam o custo do agente no clique. Sem saldo, Gerar fica `aria-disabled`, Refinar desabilitado, e a nota diz "Saldo insuficiente. Cada geração custa 5 créditos e restam 3." (ou "Créditos de IA esgotados.") com Comprar créditos.
- 2026-09-23 — **Chat puro sobre AI Elements (PD-058 · ADR-001)**: o formulário "Dados de entrada | Resultado" sai. O agente pergunta na conversa o que a capacidade exige (a campanha, o produto) com sugestões das de maior investimento / tráfego; o contexto fixado pela chamada contextual responde isso de saída. Todo número segue vindo do seed da entidade (a regra de 2026-09-21 continua); o param de tipo errado continua recusado. A resposta mostra as ferramentas consultadas (o que um agente Mastra chama) e as fontes com link para a tela onde a pessoa confere. Refinar = continuar a conversa ("Ajuste pedido" no entregável).
- 2026-09-23 — **Ação proposta com confirmação**: o Analista de mídia paga propõe a redistribuição (10% da base, do pior para o melhor retorno, com impacto marcado como estimativa); "Levar para a prévia" abre a prévia do achado de orçamento (B1) já aberta; recusar não muda nada. O agente nunca aplica.
- 2026-09-23 — **A prévia mostra a proposta do agente (decisão do usuário, PD-058)**: a chamada da ferramenta leva os números da proposta (de onde, para onde, quanto, retorno de cada plataforma) e "Revisar na prévia" abre a prévia do achado com eles (contrato 04.1), no lugar do ajuste de ritmo do achado. O cartão da proposta diz "Nada muda nas plataformas. Na prévia você ajusta o valor e registra a decisão." (era "até você aplicar na prévia": na prévia se registra, não se aplica), e a resposta depois de aprovar, "lá você ajusta o valor, vê o efeito estimado e registra a decisão". A estimativa do cartão e a da prévia saem da mesma conta.
- 2026-09-23 — **Créditos na conversa (PD-057)**: o custo do agente vem de `mocks/credits.ts` e aparece antes, na linha de meta ("Análise · 8 créditos por entrega") e no campo ("Cada entrega custa 8 créditos. Saldo: 205."). A resposta do agente confere o saldo antes de executar; só a entrega gasta, registrada em Créditos de IA como "agente · entidade". Pergunta de esclarecimento, resposta bloqueada (plano, loja, fonte, saldo) e aprovação não gastam; refazer gasta de novo (é outra entrega). Com saldo baixo, insuficiente ou esgotado, a nota do PD-057 fica acima do campo ("Saldo insuficiente. Cada entrega custa 8 créditos e restam 5.") com Comprar créditos; o campo segue aberto, porque conversar com o agente não gasta.
- 2026-09-24 — **Conversa sobre a entrega (PD-061, decisões do usuário)**: a crítica de 24/09 mostrou que toda mensagem depois de uma entrega refazia o documento e cobrava o custo do agente. Agora escrever não gasta antes da entrega: o agente diz o que vai fazer ("Vou analisar a distribuição entre plataformas… Leio campanhas, metas e ritmo de gasto.") e só o botão "Gerar plano · 8 créditos" gera, com "Saldo: N." ao lado (desabilitado sem saldo). A sugestão inicial mostra o preço no chip ("· 8 créditos") e gera direto; sem a entidade que o agente pede, ela só monta o pedido e o agente pergunta a campanha (grátis) antes do botão. Depois da entrega, a mensagem custa 1 crédito e não refaz: pergunta sobre a entrega responde com o que está nela ("dado: …", resumo, quando revisar, fontes); pergunta de dado responde no padrão de evidência do Perguntar à IA, pela área do agente (Desempenho, ou E-commerce no Analista de e-commerce); pedido de ajuste ("Deixar só com o Google Ads") vira "Gerar de novo com o ajuste · 8 créditos". Sugestões mostram o preço: ajuste "· 8 créditos", pergunta "· 1 crédito". O ícone "Refazer" sai; "Gerar de novo · 8 créditos" fica na última entrega. A recusa da proposta não devolve a mesma proposta: oferece a alternativa (reduzir só o ritmo diário da plataforma de pior retorno, o ajuste do achado) com "Ver o ajuste na prévia". Dica do campo em 12px por estado: "Pedir não gasta. A entrega custa 8 créditos." ou "Cada pergunta custa 1 crédito e não refaz a entrega.", sempre com o saldo. O histórico de Créditos de IA registra a pergunta como "agente · “pergunta”".
- 2026-09-24 — **Polish (Impeccable)**: as consultas viram uma linha, "Consultou contexto da empresa, campanhas do Meta Ads e do Google Ads e metas", como no Perguntar à IA (eram três caixas com "Concluído"; o estado aparece só na exceção), e abrem com o que cada uma trouxe, em português com acento (saem "Result", "Publico" e "periodo"; lista curta vira frase). Montar a apresentação e compor as peças não contam como consulta. "Pronto: **Plano de mídia**." sem repetir a interpretação que está na entrega. Título da entrega em h2 e seções em h3 (a página pulava de h1 para h4). Texto e evidência com até 65 caracteres por linha. As sugestões quebram a linha em vez de rolar: o preço fica à vista (no celular ele saía cortado). No celular a conversa vazia abre pelo começo, não rolada para o fim; com mouse e teclado o campo já abre com o foco. O painel ao lado vira "Como trabalha" (repetia o nome que já é o h1). Fonte que falta ganha o ícone de tomada; o cadeado fica só para plano. Clínica Aurora: "Meta principal: CPL R$ 42." (a palavra "orçamento" do pedido escolhia a meta de orçamento).
- 2026-09-24 — **A conversa sobrevive à prévia (P1 da crítica de 24/09)**: a URL ganha `?conversa=` no primeiro envio, sem navegar (a tela não remonta no meio da resposta); a conversa é uma por navegação, então "Nova conversa" na mesma URL também recomeça. "Levar para a prévia" leva: terminada a resposta à aprovação, a conversa é gravada e a prévia do achado abre com a proposta; o cartão fica "Levada para a prévia do achado. Abrir a prévia". Voltar do navegador ou "Voltar à conversa" reabre a conversa com a entrega e a aprovação. Na Clínica Aurora, sem achado de orçamento, aprovar fica na conversa com "Em Desempenho você ajusta o orçamento de cada plataforma". Comprar créditos a partir do aviso volta para a conversa depois da compra.
- 2026-09-23 — **Merge com PD-046..056**: a avaliação Útil / Não útil (PD-056) fica em cada entrega da conversa, guardada com ela; "Levar ao achado" vira **"Anexar ao achado"**; o link de contexto da empresa abre `/settings?secao=context`; textos sem travessão nem cadeias de "·" (PD-046); a categoria do agente vai na linha de meta, não acima do título; o saldo é o da conta (PD-057), sem um segundo contador no Marketing OS.
- 2026-09-24 — Revisão integrada: as sugestões seguem o vocabulário da empresa (PD-048). Na Norte, "Por que o carrinho não vira pedido?" (Analista de funil), "Cadência para quem abandonou o carrinho" (Gestor de CRM) e "Plano da campanha de Black Friday"; na Clínica Aurora, formulário, lead e "Plano da campanha de fim de ano", sem data de desconto para a clínica. Sem saldo, a resposta do agente fica numa frase ("Esta entrega custa 5 créditos e restam 0. Não executei nada."): a nota acima do campo já diz que faltou e leva a Comprar créditos, e o aviso aparecia três vezes. Aberta direto pelo endereço, a conversa não gera mais aviso do roteador no console.
- 2026-09-26 — **A proposta responde em qualquer mensagem (P0 da crítica 25/40)**: a aprovação do AI SDK só vale na última mensagem, então "Levar para a prévia" e "Recusar" paravam de responder depois de qualquer pergunta, ajuste ou "Gerar de novo". A resposta à proposta passa a ser da tela: fica gravada no próprio cartão (e na conversa salva), em qualquer mensagem, sem chamar o agente de novo. "Levar para a prévia" grava a conversa e abre a prévia na hora. A recusa mostra no cartão a alternativa que o agente mandou com a proposta ("A alternativa sem mover verba entre plataformas é reduzir só o ritmo diário da Meta Ads, que é o ajuste do achado de orçamento." com "Ver o ajuste na prévia"), e o foco vai para ela. Uma entrega mais nova substitui a proposta que ficou sem resposta ("Substituída pela proposta da entrega mais nova.", sem botões). A proposta chega com as sugestões de pergunta, porque perguntar antes de mover dinheiro é o caminho esperado. Registrada no achado (PD-062), o cartão diz "Decisão registrada no histórico do achado." com "Ver no achado", que não reabre a prévia. Clínica Aurora, sem achado de orçamento: o botão diz o destino real, "Abrir Desempenho" (era "Levar para a prévia", que terminava em "Aprovada. Abrir Desempenho"), a nota diz "Nada muda nas plataformas. Em Desempenho você ajusta o orçamento de cada uma." e, depois do clique, o cartão fica "Você abriu Desempenho para ajustar. Nada mudou nas plataformas.". A estimativa do cartão ganha a faixa da prévia.
```
proposta     pendente     [Levar para a prévia] [Recusar]      Aurora: [Abrir Desempenho] [Recusar]
             substituída  Substituída pela proposta da entrega mais nova.            (sem botões)
             levada       Levada para a prévia do achado. Abrir a prévia
             registrada   Decisão registrada no histórico do achado. Ver no achado   (PD-062)
             recusada     Você recusou. Nada mudou.
                          A alternativa sem mover verba … Ver o ajuste na prévia     ← foco
```
- 2026-09-26 — **Só a resposta com dado gasta (PD-063, resposta do usuário)**: depois da entrega, agradecimento ("Obrigado!" recebe "De nada. Pergunte o que quiser sobre a entrega, ou peça outra versão."), pergunta que as fontes não respondem ("Não encontrei esse dado") e pedido de ajuste escrito não gastam; a resposta com dado, sobre a entrega ou das fontes, custa 1. Dica do campo: "Cada resposta com dado custa 1 crédito e não refaz a entrega."; "Como trabalha": "depois da entrega, cada resposta com dado custa 1". Sem saldo, a pergunta com dado recebe "Esta resposta custa 1 crédito e restam 0. Não respondi." e o que não gasta segue respondendo.

- 2026-09-26 — **Preço só em gesto que roda (P2 da crítica 25/40)**: sem saldo para o preço, a sugestão fica desligada como o botão "Gerar plano" (antes o chip "· 8 créditos" seguia ativo e o agente respondia "Não executei nada"); o motivo está na nota de saldo logo abaixo. Agente sem a fonte de que depende (Analista de e-commerce na Clínica Aurora) abre pelo fato, "Clínica Aurora não tem loja conectada. Sem ela, este agente não entrega nem cobra." com "Abrir Integrações", sem sugestões; a linha de meta diz "Análise · precisa de loja conectada", a dica diz "Sem loja conectada, este agente não entrega nem cobra." e qualquer mensagem recebe o fato na hora, sem consulta e sem botão com preço.
- 2026-09-26 — **Foco e anúncios (P2 da crítica 25/40)**: a sugestão, "Gerar plano" e "Gerar de novo" somem enquanto o agente responde, e o foco caía no body; agora ele vai para o campo (no toque, para a frase de status, sem abrir o teclado). O log da conversa não fala a cada pedaço do texto (`aria-live="off"`): uma frase de status só leitor de tela diz "O agente está respondendo." e, no fim, "Entrega pronta: Plano de mídia." ou "Resposta pronta."; "Consultando …" deixa de ser uma segunda região de status. A proposta vira um grupo rotulado pela ação ("Mover R$ 4.200 de Meta Ads para Google Ads"), no lugar do `role="alert"` do Alert, que anunciava 299 caracteres de forma assertiva.
- 2026-09-26 — **Polish (Impeccable, depois dos PRs #11 e #13)**: Útil / Não útil fica na entrega e na resposta das fontes, como no Perguntar à IA, e sai da cortesia ("De nada.") e da pergunta do agente; os botões da proposta alinham à esquerda, com o texto; o raciocínio abre com o ícone de lista (o cérebro do registry saiu). No celular, Duplicar e Nova conversa viram ícones na linha do breadcrumb, com o nome para leitor de tela, e a conversa vazia abre com o convite e o aviso da fonte antes de "Como trabalha" (na Aurora, "não tem loja conectada" ficava abaixo da dobra). Texto: minúscula depois dos dois-pontos ("Leio sozinho: campanhas, metas e ritmo de gasto."), o campo mantém a sigla ("Peça ao gestor de CRM…") e as mensagens do CRM usam aspas tipográficas. Na prévia, o título não passa sob o ✕ e "R$" não fica sozinho no fim da linha.
- 2026-09-28 — **Parar no meio da resposta**: a frase que anuncia um bloco chega com ele ("Pronto: …" com o documento, "Tenho uma proposta de ajuste:" com a proposta, "escolha uma" com a lista, "Vou …" com o botão), e "Parar" não separa os dois; antes a frase ficava sozinha. A consulta que não voltou sai do registro em vez de seguir "Consultando…" para sempre (também no Perguntar à IA). O documento leva o próprio preço: parar depois dele mantém a entrega e cobra o custo do agente, parar antes não gasta (nota em decisions.md › PD-057).
- 2026-09-29 — **Chat primeiro (PD-076, layout A escolhido pelo usuário)**: "entro numa tela de chat que o principal não é um chat". A conversa ocupa o miolo inteiro, sem cartão; barra de 48px com "Marketing OS › nome" (o nome é o h1) e ★, e à direita "Sobre o agente" (ghost), Duplicar (depois da entrega) e "Nova conversa" (outline); no celular os três viram ícones com o nome para leitor de tela. Vazia: nome em Sora 24px, o que faz e o que lê, a linha de meta, avisos, o campo e as sugestões em linhas com o preço à direita. Com mensagens: coluna de 720px, resposta na largura toda, campo no pé. "Como trabalha" e "Conversas com este agente" saem da lateral para a gaveta "Sobre o agente". Contexto fixado entra no cabeçalho do campo. Envio ↑ navy redondo. O entregável perde os ícones de Salvar · Exportar · Relatório (fica o ✓ de salvo). Revisão final: a linha de meta da conversa vazia fica só com a categoria (o preço já está no campo e em cada sugestão que gera, PD-061); próximas sugestões com raio de 6px, a mesma forma do resto; títulos das seções do entregável em 14px semibold; "Fontes: …" do entregável só quando a mensagem não traz "N fontes consultadas"; na gaveta, a descrição é o que o agente faz e o problema entra como "Quando usar".

---

## SCREEN 07 Goals · PRD · PD-020

Purpose: definir e acompanhar metas por company · conta · canal · período; ligar/desligar regras de detecção.
Entry: nav · Home (KPI sem meta) · Campaign / Product ("meta para…").
Context: company · período. Ask AI abre com "Goals · N metas · M fora da meta".
User sees: 1 resumo (N metas · no alvo · em risco · abaixo) · 2 lista de metas (métrica · escopo · alvo · atual · progresso · status · fonte) · 3 regras de detecção com on/off (produto controla thresholds — PD-020).
Primary actions: nova meta (Dialog: métrica · escopo · alvo · período) · editar inline · ligar/desligar regra.
Secondary actions: abrir métrica no Explorer / Commerce.
Output: meta criada / regra alterada (local).
Next: Performance · Commerce · Intelligence.
States: sem metas (CTA) · meta sem dado da fonte.

Decision log
- 2026-09-19 — Baixa profundidade (mock): progresso em barra fina + %, status como ponto colorido, regras listadas por id da `detection-rules.md`; thresholds não editáveis (PD-020).
- 2026-09-21 — Critique 07. Goals passa a ser o **registro único de metas**: `current` de cada meta é derivado do mesmo seed que Home, Performance e Commerce consomem (antes o CPL de Meta Ads era R$ 50, que é o CPL da company, e o de Google era R$ 42, que não existia em nenhum seed). Status e progresso saem de `src/lib/goal-status.ts`, usado também pelas faixas de KPI — antes a Home dizia "on-track" e Goals "at-risk" para o mesmo budget.
- 2026-09-21 — **Métrica cumulativa é lida por ritmo.** Revenue e budget acumulam no período; comparar com o alvo cheio no dia 19 de 30 chamaria de "abaixo" uma receita adiantada. O status dessas metas usa o alvo proporcional ao período decorrido (mesma leitura das regras G1/B1/B2); a barra continua mostrando o alvo cheio. Métrica de taxa (ROAS · CPL · CVR) compara direto.
- 2026-09-21 — **Rótulo por direção da métrica** (PD-014): custo usa "dentro do teto / no limite / acima do teto"; resultado usa "no alvo / quase no alvo / abaixo da meta"; cumulativa usa a variante de ritmo. "CPL abaixo" com valor maior que o alvo dizia o oposto do fato.
- 2026-09-21 — **O on/off de regra passou a valer** (PD-020): regra desligada deixa de produzir item em Intelligence e na Home, via o mesmo provider das metas. Antes o switch era decorativo e o estado morria ao trocar de rota.
- 2026-09-21 — **"Suprimida pelo produto" ≠ "desligada por você"**: Q3 suprime C6 (`detection-rules.md`), e a tela mostrava os dois casos como o mesmo switch cinza. A regra suprimida segue ligada e exibe o motivo. D3 volta a ligada: o produto exibe um item aberto gerado por ela.
- 2026-09-21 — Estado **"meta sem dado da fonte"** implementado (Nuvemshop desconectada), com link para Connections. Nova meta vira `<form>` com Select de métrica/escopo e alvo numérico validado; antes criava linha vazia classificada "em risco" sem dado nenhum. Abaixo de `sm` a tabela vira blocos: as 7 colunas escondiam todos os números atrás de um scroller sem afordância.
- 2026-09-21 — **Linguagem de painel (PD-024)**: tabela de metas em cartão com cabeçalho Cloud; status como pílula (`GoalStatusPill`, o mesmo do Início e das faixas); Regras de detecção em cartão.
- 2026-09-22 — Critique P1: a coluna **Progresso (%) vira "Distância ao alvo"** ("−R$ 20.000", "+R$ 5", "+0,3x"); a barra continua como proporção do alvo cheio. Mesma função `formatGoalDistance` do Início.

- 2026-09-22 — **CRUD (DESIGN.md › Row actions)**: "⋯" por linha (tabela e blocos) com Editar · Excluir; editar reabre o diálogo preenchido ("Editar meta" · Salvar), mantendo o dado atual quando métrica e escopo não mudam; excluir é imediato com "Desfazer" na `StatusNote` por 8 s. **Métricas = as do Início** (`METRICS` com `kpi` · unidade · sentido · fonte); unidade `int` para contagens; meta de empresa nasce com o dado do Início (`kpiNumber`) e liga ao cartão pelo `kpi`. `?metrica=` pré-seleciona. "conectar" aponta para Integrações. Ids por `Date.now()` (os sequenciais colidiam após excluir).
- 2026-09-22 — **Estado sem conexão (PD-030)**: coluna Fonte diz "desconectada desde 19 Set · conectar" para metas cuja fonte está fora do ar; o atual permanece porque é o último recebido.
- 2026-09-22 — Critique geral. RowActions ganha **Duplicar** (DESIGN.md prometia); excluir devolve o foco ao "Nova meta" (o "⋯" da linha some do DOM); `upsertGoal` casa escopos de empresa ("Empresa", "Empresa · Loja Norte", "Empresa · todas as plataformas" são o mesmo escopo).
- 2026-09-22 — Critique 2ª rodada. `PeriodGap` montado; "Desfazer" devolve o foco ao "Nova meta".
- 2026-09-22 — **Orçamento por plataforma (PD-038)**: metas novas "Orçamento · Meta Ads R$ 9.000" (acima do ritmo) e "Orçamento · Google Ads R$ 36.000" (dentro do ritmo) — é daqui que os achados B1 e B2 tiram o "previsto". Metas persistem no navegador (PD-036).
- 2026-09-22 — **Metas da empresa ativa (PD-040)**: na empresa sem loja "Nova meta" não oferece Receita, ROAS, Pedidos, Ticket médio nem Novos clientes (nasceriam sem dado para sempre), e Taxa de conversão e Sessões são do site (GA4) e levam a Desempenho. O escopo de site/loja é o da empresa ("Loja Norte" · "Site clinicaaurora.com.br").
- 2026-09-23 — **Fonte da meta com o conectar de verdade (PD-043)**: "Nuvemshop · conectar" abre o conectar da Nuvemshop (`?conectar=`); depois de conectar a coluna diz "Nuvemshop · primeira sincronização em andamento" e a meta segue "sem dado da fonte" (Q33 A). Fonte com a conta trocada mostra o último número com a mesma nota.
- 2026-09-23 — Limpeza de slop (PD-046): **régua da meta** no lugar da barra (valor ÷ alvo na mesma escala para toda métrica, traço no alvo; a barra antiga enchia por "progresso" e mostrava um orçamento 2,7× acima do previsto 37% cheio); subtítulo "5 de 10 no alvo · dados até 19 set"; "esperado hoje: R$ X" só nas cumulativas; "maior/menor é melhor" só no diálogo; Fonte "Meta Ads e Google Ads", "Nuvemshop desconectada · Conectar", "Nuvemshop sincronizando", "Sem fonte · Conectar"; regras sem "(PD-020)" e sem código em fonte mono (vai para o `title`); C6 alinhada, "Em espera até o rastreamento melhorar"; **empresa sem loja: as regras de e-commerce viram uma linha** ("Regras de e-commerce valem quando houver loja conectada.", PD-040); diálogo sem "Metas alimentam…", dica "Só o número. Aparece como R$ 42."; métrica "% de clientes novos" (o rótulo do cartão do Início); nota "Regra “nome” desligada." flutuando sob o cabeçalho, sem o buraco de 84px.
- 2026-09-23 — **Metas do mês com projeção (Q41 B · Q42 B · PD-054) e vocabulário (PD-048)**: toda meta é do mês corrente; as métricas seguem a empresa (Norte: Conversões e CPA; Aurora: Leads e CPL), e `metricName()` resolve nome e rótulo de cartão ("CPL" → "CPA", "Investimento" → "Orçamento", "Sessões do site" → "Sessões") em editar, duplicar e `?metrica=`. **Projeção** nas cumulativas: linha "projeção R$ 66.300–68.800" sob Atual (no celular, linha própria), com a faixa entre o ritmo do mês e o dos últimos 7 dias (`lib/projection.ts`); nota sob a tabela "Projeção pelo ritmo do mês e dos últimos 7 dias. É uma estimativa."; o Perguntar à IA recebe as projeções. A régua lê valor ÷ alvo nas taxas e **projeção ÷ alvo nas cumulativas**, com "+R$ 21.300 na projeção" na distância (PD-047): o orçamento da Norte aparecia "−R$ 3.000", sobrando, ao lado de "acima do ritmo".

- 2026-09-26 — **Benchmark (Q60 C · PD-071)**. Bloco **Sem meta · N** abaixo da tabela, com a chamada "Defina sua meta ou use o benchmark": uma linha por métrica de conversão ou custo do Início sem meta (taxa de conversão · CPA/CPL · CTR · CPM · ROAS · custo por reunião · custo por venda · taxa de lead para venda), com a sugestão, de onde ela vem e **Usar** (cria a meta com o valor) ou **Definir** (abre o diálogo). Sugestão **pelo seu histórico** quando a fonte tem o mês anterior fechado (agosto com 5% de melhora, no sentido da métrica); **referência do segmento** quando não tem (CRM conectado este mês, MQL novo): faixa e mediana do segmento (Vestuário · Odontologia), marcada "estimativa de mercado, base de ago 2026". No diálogo, escolhida a métrica, a sugestão aparece sob o alvo com Usar. Investimento, orçamento, receita e volume nunca recebem sugestão.

```
Sem meta · 3                          Defina sua meta ou use o benchmark
CTR            1,4% hoje   sugestão 1,5% · pelo seu histórico (agosto)          [Usar] [Definir]
CPM            R$ 32 hoje  sugestão R$ 29 · pelo seu histórico (agosto)         [Usar] [Definir]
Custo por venda R$ 489     R$ 380–620, mediana R$ 450 · referência do segmento  [Usar] [Definir]
```

- 2026-09-26 — Implementação do benchmark: custo por avaliação, custo por tratamento e lead para tratamento usam a referência do segmento porque o funil de agosto ainda está fechando (avaliação do fim do mês vira tratamento em setembro); as demais métricas têm histórico. "Usar" cria a meta de empresa com o valor sugerido na hora; "Definir" abre o diálogo com a métrica e o escopo Empresa.
- 2026-10-01 — **Empresa real com a Meta Ads (fase 3 · PD-083 · Q81 A · Q82 A)** (`metas-empresa-real.tsx`). As metas são do mês corrente; o período do topo não muda esta tela.

```
Metas                                                             [Nova meta]
2 de 3 no alvo · Meta Ads atualizada até 14:05 de hoje
Métrica      Alvo        Atual       Distância              Status            ⋯
Orçamento    R$ 15.000   R$ 12.300   projeção R$ 15.900     acima do ritmo    ⋯  Editar · Excluir
Conversões   400         310         projeção 400           no ritmo          ⋯
CPA          R$ 45       R$ 39,70    −R$ 5,30               dentro do teto    ⋯
┌ Sem meta · 1 ────────────────────────────────────────────────────────────────┐
│ ROAS   3,2x em outubro, sugestão 3,4x pelo seu histórico (setembro)  [Usar] Definir │
└──────────────────────────────────────────────────────────────────────────────┘
┌ Regras de detecção ──────────────────────────────────────────────────────────┐
│ Queda em métrica de resultado   Variação  [on]   Alta em métrica de custo  Variação [on] │
│ … as 11 regras que a Meta Ads sustenta (D · B · G · Q), em duas colunas      │
└──────────────────────────────────────────────────────────────────────────────┘
```
  Métricas: Orçamento (o investimento do mês), o resultado (Conversões ou Leads), CPA ou CPL, ROAS (só quem vende), CTR e CPM. Nova meta: Métrica e Alvo; Usar cria com a sugestão; Definir abre o diálogo com a métrica. Sugestão pelo seu histórico (PD-071): o mês passado com 5% de melhora no sentido da métrica, e o orçamento igual. Administrador e Membro criam, editam, excluem e ligam ou desligam regras (Q81 A). Salvar ou excluir meta roda as regras na hora: a meta nova já pode abrir um achado G. Dia 1 sem dado: "sem dado ainda".

---

## SCREEN 08 Reports · PRD · PD-007

Purpose: empacotar e distribuir: lista de reports, agendamentos e criação guiada.
Entry: nav · "+ Report" em Explorer / Commerce / Campaign / Product / Insight / Agent.
Context: company · período. Ask AI abre com "Reports · N ativos".
User sees: 1 lista (nome · escopo · seções · agenda · destinatários · última execução · formato) · 2 CTA Novo report.
Primary actions: Novo report (Dialog em 3 passos: escopo → seções → agenda/destinatários) · abrir report (visualização web mock).
Secondary actions: gerar agora · pausar agenda.
Output: report criado / gerado (local).
Next: Report View (mock inline) · Ask AI "interprete".
States: sem reports · geração em andamento.

Decision log
- 2026-09-19 — Baixa profundidade (mock): Report Setup e Report View como Dialogs sobre a lista (sem rotas 08.1/08.2 nesta fase). Seções pré-definidas do PRD; marca do cliente só como campo.
- 2026-09-19 — Lista dividida em "Agendados" e "Execuções recentes" (histórico 30d, abre o mesmo Report View). Preenche a tela e dá rastro de distribuição; sem nova rota.
- 2026-09-21 — Critique 08. **O corpo do relatório passa a ser derivado do escopo e das seções escolhidas** (`src/features/reports/report-body.ts`). Antes era literal fixo: abrir o relatório da loja devolvia ROAS e CPL de mídia, e o de mídia devolvia receita da loja. Seção não escolhida não aparece; os números saem dos mesmos agregados que Início, Desempenho e Loja consomem, com o status de meta lido por ritmo (contrato 07).
- 2026-09-21 — **`ReportsProvider`**: relatório criado, agenda pausada e execução gerada sobrevivem à navegação. "Output: report criado / gerado (local)" quer dizer sem backend, não "some ao trocar de rota".
- 2026-09-21 — **"Gerar agora" gera de verdade**: registra a execução no histórico e atualiza a última execução. Antes abria a mesma visualização que clicar no nome, sem deixar rastro. **"Pausar agenda"** (ação secundária do contrato) passa a existir como switch por linha; pausada some do cálculo da próxima execução.
- 2026-09-21 — **Distribuição deixa de ser prometida**: "Baixar PDF" e "Enviar por e-mail" não tinham ação nenhuma. O rodapé agora diz que envio e PDF entram com o backend. O subtítulo para de prometer "link" e "marca do cliente", que não existem em passo nenhum.
- 2026-09-21 — **Agenda e histórico passam a concordar**: r1 dizia "toda segunda" com execuções em 09 e 16 de setembro, que são quartas; r3 dizia "sexta" e rodava em 05 e 12, que são sábados. As datas agora caem nos dias da agenda e a linha mostra a próxima execução.
- 2026-09-21 — Criação vira `<form>` por passo com validação (nome obrigatório, ao menos uma seção, e-mail válido), `Select` para escopo e agenda, e resumo do que foi escolhido no passo 3. Antes criava relatório sem nome, com zero seções, cujo botão tinha 0px de altura e nenhum nome acessível. Abaixo de `sm` cada campo da lista vira bloco rotulado: a grade de 4 colunas sobrepunha o destinatário na coluna vizinha em 390px. Execução do histórico abre a versão daquela execução, com a data e a nota dela.
- 2026-09-21 — **Linguagem de painel (PD-024)**: Agendados e Execuções recentes em cartões com título e meta no cabeçalho.

- 2026-09-22 — **CRUD (DESIGN.md › Row actions)**: "⋯" por linha com Editar · Duplicar · Excluir; editar e duplicar reabrem os 3 passos preenchidos ("Editar relatório · passo 1 de 3" · Salvar; cópia nasce "Nome (cópia)"); excluir é imediato com "Desfazer" por 8 s; `StatusNote` visível no lugar do `sr-only`; foco volta ao "⋯" ou ao "Novo relatório".
- 2026-09-22 — Critique geral. O wizard aceita contexto pela URL (`?nome=&escopo=&secoes=`) vindo de campanha, produto, achado ou execução de agente; excluir devolve o foco ao "Novo relatório"; "No app" vira "No aplicativo".
- 2026-09-22 — Critique 2ª rodada. `PeriodGap` montado; "Desfazer" devolve o foco ao "Novo relatório".
- 2026-09-22 — Análise de usabilidade (U12 · U13). **"Precisa de ação" = fila viva** do domínio do relatório (antes: as 3 piores campanhas por CPL); **"Próximas ações" = decisões em acompanhamento** com critério e data (antes: texto fixo); o Resumo cita o item de ação aberto ou, se já decidido, a decisão. **Relatório com entidade de origem** (`?entidade=campaign:…` · `product:…`): o passo 1 mostra "Sobre: Campanha · <nome>" com "usar a empresa toda", a lista e a visualização dizem a entidade, e o corpo fala só dela.
- 2026-09-22 — **`?execucao=` abre a visualização da execução** (link do sino, PD-037), mesmo com a tela já aberta; fechar limpa a URL. "Gerar agora" data a execução de hoje (21 Set, com dado até 19 Set) e, com formato "No aplicativo", acende o sino. Relatórios e execuções persistem (PD-036).
- 2026-09-22 — **Relatório da empresa ativa (PD-040)**: sem loja, o assistente não oferece o escopo E-commerce nem as seções Produtos e Funil, e o corpo lê Leads · CPL · taxa de conversão do site em vez de receita e ROAS. Metas citadas vêm de Metas (antes R$ 45, 4,0x e R$ 200.000 eram escritos no corpo) e o rótulo é o de Metas ("dentro do ritmo", "dentro do teto").
- 2026-09-23 — Limpeza de slop (PD-046): subtítulo "Dados até 19 set"; relatório agendado e rotina no mesmo componente (`ScheduledRow`: nome e agenda · "Última" e "Próxima" como cabeçalho de coluna a partir de 48rem · interruptor "Agenda ativa" · ação ghost + "⋯"); linha "Empresa, 1–30 set · 5 seções" com agenda e destinatários embaixo (e-mails quebram só entre endereços); próxima execução calculada pela agenda; execuções "No aplicativo e e-mail" com "pela agenda" / "por Arthur"; **PDF e link saem dos formatos** (não existem no produto; filtrados também de estado antigo) e sai o rodapé "Envio por e-mail e PDF entram com o backend"; visualização "Execução de 21 set · Empresa, 1–30 set", títulos de seção em caixa de frase; assistente "Usar a empresa toda" e resumo "{Nome}, {escopo}. Seções: A, B e C."; seção **"Indicadores vs meta"** (era "KPIs vs meta"); corpo com severidade "para saber", status de meta pelos rótulos de Metas, métricas por vírgula, métrica sem variação omitida, "Produtos relacionados (UTM e página de destino)", Receita e Leads lidos de Metas (era fixo "acima do ritmo").
- 2026-09-23 — **Sem agenda, modelos e gráfico (Q39 A · PD-052)**. Passo 1 de relatório novo sem contexto vira **"Modelo e escopo"**: "Começar de" (RadioGroup) com Executivo semanal · Mídia paga do mês · Metas do mês · E-commerce da semana (só com loja) · Reunião de resultados · Em branco; o modelo preenche nome (enquanto a pessoa não escreveu outro), escopo e seções; vindo de campanha, produto, achado ou agente, a escolha não aparece. Passo 3: agenda com **"Sem agenda (gerar quando quiser)"**; sem agenda, destinatários opcionais ("Agenda e, se quiser, destinatários"; nota "Recebem por e-mail quando você gerar."), e o e-mail só é validado se preenchido. Lista: **Agendados · N** (`ScheduledRow`) e **Salvos · N** (nome, o que cobre, "gerado em 2 set" ou "ainda não gerado", Gerar agora, que grava a execução "por Arthur" e abre a visualização, e ⋯ editar · duplicar · excluir com desfazer); seção vazia some; sem nenhum relatório, "Nenhum relatório ainda." com "Criar o primeiro"; "Execuções recentes" some vazia. Duplicar abre "Duplicar relatório · passo 1 de 3" com Salvar. Visualização: **gráfico** em "Indicadores vs meta" com o acumulado do mês e a linha da meta (Norte Receita × R$ 200.000 · Aurora Leads × 720 · escopo Mídia Investimento × orçamento · E-commerce Receita); relatório de campanha ou produto fica sem gráfico. Seed: um salvo por empresa ("Reunião mensal de resultados" · "Fechamento do mês para a Helena"). O corpo lê o vocabulário da empresa (CPA na Norte) e as metas vivas pelo KPI.

```
┌ Relatórios · Dados até 19 set ───────────────────── [Novo relatório] ┐
│ Agendados · 3        Última    Próxima                               │
│ Executivo semanal    14 set    21 set, 08:00   [●] Gerar agora  ⋯    │
│ Salvos · 1                                                           │
│ Reunião mensal de resultados   gerado em 2 set   Gerar agora  ⋯      │
│ Execuções recentes · 7                                               │
└──────────────────────────────────────────────────────────────────────┘
Novo relatório · passo 1 de 3 · Modelo e escopo
( ) Executivo semanal  ( ) Mídia paga do mês  ( ) Metas do mês  ( ) Em branco
passo 3: Agenda [Sem agenda (gerar quando quiser) ▾]   Destinatários (opcional)
```
- 2026-09-23 — Créditos de IA (PD-057): gerar relatório não gasta crédito. O corpo é montado do dado (`report-body.ts`), e Configurações › Créditos de IA › Quanto custa diz isso.

- 2026-09-26 — **Relatórios absorvem a Programação (Q51 A · PD-066)**. Cabeçalho com **Novo relatório** e **Novo resumo da IA**. Lista: **Agendados** (relatórios e resumos da IA no mesmo `ScheduledRow`; o resumo leva "Resumo da IA" e o custo por execução), **Salvos**, **Histórico** (execuções dos dois; a do resumo abre o resultado em `?resumo=`). Resumo da IA = o diálogo da antiga rotina (nome · instrução · quem escreve · frequência · entrega · destinatários), com Gerar agora (antes "Executar agora") e os créditos da PD-057. **Entrega**: No aplicativo · E-mail · WhatsApp (números com DDD, validados). **Período** no passo 1: Hoje · Ontem · Últimos 7 dias · Mês atual · Mês anterior · Personalizado (calendário de intervalo), mostrado na linha e na visualização. Modelo novo **Resumo do dia** (investimento do dia e resultado, curto, WhatsApp). **Vindo de dashboard** (`?dashboard=`): passo 1 mostra "Sobre: Dashboard · {nome}", o corpo usa as peças dele como seções. `/routines` redireciona para cá; `?nova=1` abre o Novo resumo da IA.

```
┌ Relatórios · Dados até 19 set ────────── [Novo resumo da IA] [Novo relatório] ┐
│ Agendados · 7                      Última    Próxima                          │
│ Executivo semanal                  14 set    21 set, 08:00   [●] Gerar agora ⋯ │
│ Campanhas da manhã [Resumo da IA]  21 set    22 set, 07:30   [●] Gerar agora ⋯ │
│   Diária, 07:30 · WhatsApp para 11 9…, 1 crédito por execução                 │
│ Salvos · 1                                                                    │
│ Histórico · 12                                                                │
└───────────────────────────────────────────────────────────────────────────────┘
Novo relatório · passo 1 de 3: Modelo, escopo e período
Período [Mês atual ▾]  → Personalizado: [calendário de intervalo]
passo 3: Entrega ☐ No aplicativo ☐ E-mail ☐ WhatsApp  [+55 11 9…]
```

---

## SCREEN 09/10 Learn · PRD · PD-007 · PD-035 · PD-044 (menu: Formações · Processos › Playbooks)

Duas páginas desde PD-044 (menu do print): **09 Formações** (`/learn`) e **10 Playbooks** (`/playbooks`). O progresso das formações e os downloads são da pessoa; o progresso de um playbook é da empresa (PD-050).

Purpose: aprender (09 Formações: catálogo em cards · progresso · certificados) e seguir um processo (10 Playbooks: em andamento · todos · detalhe 10.1 com etapas e checklist).
Entry: menu (Formações · Processos › Playbooks) · Insight / Agent ("aprenda mais") · Playbook ↔ formação · CRM em breve ("Formações de Gestão de CRM") · Ferramentas e Serviços em breve ("Ver Playbooks").
Context: pessoa (progresso nas formações) · empresa (progresso dos playbooks). Ask AI abre com "Formações · formação em andamento" ou "Playbooks · 1 em andamento" e o playbook em andamento.
User sees: **09** busca · categorias (Todas · Tráfego Pago · Tráfego Orgânico · Growth · E-commerce · Gestão de CRM) · Continuar de onde parou · Destaque (navy) · Explorar formações · Concluídas e certificados · Progresso por categoria. Card: categoria · nome · descrição · aulas · duração · nível · próxima aula · progresso · Começar/Continuar/Rever. **10** cabeçalho ("1 em andamento" · filtro de categoria) · Em andamento (título · categoria e início · próxima etapa · barra "4 de 12 itens" · Continuar) · Todos os playbooks (título · objetivo · categoria e etapas · duração · Abrir).
Primary actions: abrir formação (card) · começar/continuar (→ aula) · continuar ou abrir playbook (→ 10.1).
Secondary actions: buscar (`?q=`) · filtrar por categoria (`?categoria=`) · ver certificado.
Output: formação/aula aberta · playbook aberto na próxima etapa.
Next: 09.1 Formação · 09.2 Aula · 10.1 Playbook.
States: sem progresso · busca sem resultado (Limpar filtros) · nenhuma concluída · `?aba=playbooks` antigo → /playbooks.

```
┌ Formações · 16/50 aulas · 2 certificados ──────────────────────────┐
│ [🔍 Buscar formação ou aula]   Todas · Tráfego Pago · … · CRM       │
│ Continuar de onde parou   [card][card]                             │
│ ███ Diagnóstico de CPL alto                [Começar] [Ver conteúdo] ███│
│ Explorar formações        [card][card][card] …                     │
│ Concluídas e certificados │ Progresso por categoria                │
└────────────────────────────────────────────────────────────────────┘
Playbooks                  Todas · Planejamento · Mídia · Conversão · Análise · Rotina
1 em andamento
Em andamento
┌ Revisão do funil ──────────────────────────┐
│ Conversão · iniciado em 15 set              │
│ Próxima: 2. Isolar a queda                  │
│ ▓▓▓▓░░░░░░░░ 4 de 12 itens      [Continuar] │
└─────────────────────────────────────────────┘
┌ Todos os playbooks ────────────────────────────────────────────┐
│ Planejamento de campanhas                      1 semana  Abrir │
│ Começar o mês com a verba distribuída e…                        │
│ Planejamento · 6 etapas                                         │
└─────────────────────────────────────────────────────────────────┘
```

Decision log
- 2026-09-19 — Baixa profundidade (mock): Course e Lesson ficam como rows sem rota; Library liga materiais a cursos e a capacidades de Agents (PD-018).
- 2026-09-21 — Critique 09/10. **As ações passam a existir**: "Começar/Continuar" avança o progresso pelo `LearnProvider`, "Refazer" zera, e "Baixar" gera arquivo de verdade. Antes os quatro botões da tela não tinham handler nenhum e a Biblioteca não entregava nada. O rodapé diz que a aula em si entra numa fase seguinte, em vez de prometer navegação que não existe.
- 2026-09-21 — **Trilha órfã removida**: `paths` trazia "Fundamentos de Growth", que nenhum curso referencia, e a tela exibia "0 cursos · 0%" como se fosse trilha real enquanto dois cursos ficavam fora de qualquer trilha. As trilhas agora somam exatamente o que o cabeçalho diz (16/33). "Trilha atual" deixa de ser índice fixo e passa a ser a trilha em andamento.
- 2026-09-21 — **Aplicar com Agentes leva o material** (`?material=`), exibido como contexto na execução; antes abria um formulário vazio sem relação com o que foi clicado. Aba na URL (`?aba=biblioteca`), barra com `role="progressbar"`, nome acessível por item, e as listas ganham régua única de colunas — o grid estava no item, então cada linha tinha colunas em posição diferente. Abaixo de `sm` viram blocos: a 390px a coluna do material imprimia por cima da coluna do curso.
- 2026-09-21 — **Linguagem de painel (PD-024)**: abas brancas com item ativo navy (regra global em `globals.css`); uma trilha por cartão com progresso; Cursos e Materiais em cartão.

- 2026-09-22 — **Renomes do PRD v2 (PD-028)**: aba Cursos → **Formações**, aba Biblioteca → **Playbooks** (`?aba=playbooks`); "materiais" vira "playbooks" no cabeçalho e nas capacidades de Agentes. Estrutura, rotas e dados iguais.
- 2026-09-22 — **Formações viram catálogo em cards com detalhe e player (PD-035, decisão do usuário)**. A lista com "Começar" que só somava 1 ao contador sai; o card abre a formação e o botão abre a aula. Trilhas dão lugar às categorias do PRD v2. Seed ampliado para 9 formações · 50 aulas em módulos (`mocks/learn.ts`), com as 3 formações de Tráfego Pago, uma de Orgânico e uma de CRM que o PRD pede. Filtros e busca na URL para o voltar do navegador manter o recorte.
- 2026-09-22 — **Progresso guardado no navegador (PD-036)**: aulas concluídas, posição no vídeo, anotações e playbooks baixados sobrevivem a recarregar a página; "Restaurar dados de exemplo" (12 Configurações) volta ao progresso do seed.
- 2026-09-23 — **Menu do print (PD-044)**: as abas saem. Formações vira página única de catálogo (título "Formações", cabeçalho sem a contagem de playbooks) e Playbooks vira página própria em Processos (`/playbooks`), com o mesmo conteúdo e a régua única de colunas. `?aba=playbooks` redireciona. "Aplicar com Agentes" vira "Aplicar com agente" (o destino é um agente do Marketing OS). Breadcrumbs de 09.1 e 09.2 dizem "Formações"; "Ver todos os playbooks" leva a /playbooks.
- 2026-09-23 — Limpeza de slop (PD-046 · PD-035): cartão **sem capa falsa** e sem nível ("Tráfego Pago · 8 aulas · 2h"); barra só em formação começada ("5 de 8 aulas"); sai o cartão "Progresso por categoria" — a contagem vai para as abas ("Tráfego Pago 5/19"), só com aula concluída; destaque navy sem os rótulos em caixa alta ("O que você vai aprender" como título normal); subtítulo sem zero ("16 de 50 aulas concluídas · 2 certificados"); busca vazia sem tracejado. Playbooks: subtítulo "2 de 6 baixados por você" (ou "6 playbooks"), sai a contagem inventada de downloads, "Da formação X". Professor único William Brito (PRD § 5.2).
- 2026-09-23 — **Playbook é processo (Q37 A · PD-050)**: /playbooks deixa de ser lista de arquivos. Subtítulo "1 em andamento" ("· N concluído" quando houver; "6 playbooks" sem nenhum começado); filtro de categoria no cabeçalho (`?categoria=`), valendo para a página toda; **Em andamento**: cartão com título, "Conversão · iniciado em 15 set", "Próxima: 2. Isolar a queda", barra "4 de 12 itens" e Continuar (→ `#etapa-n`); **Todos os playbooks**: a linha inteira é o link (título, objetivo, "Planejamento · 6 etapas", duração, Abrir; concluído mostra "✓ Concluído em 21 set"). Os arquivos viram material das etapas: a nota de download diz "Material baixado: X"; em 09.1 a seção é "Materiais desta formação" e, em 09.1 e 09.2, cada arquivo aponta a etapa que o usa ("XLSX · Revisão do funil, etapa 3"). Seed: Revisão do funil em andamento nas duas empresas (Norte 4 de 12 desde 15 set; Aurora 5 de 12 desde 17 set).

- 2026-09-26 — **Processos é galeria (Q61 A · Q62 A · PD-072)**. A página 10 deixa de ser Playbooks: `/processes`, título **Processos**, subtítulo "14 documentos · 3 baixados por você", busca (`?q=`), filtro por categoria (Todos · Playbooks · Modelos · Planilhas · Ferramentas · Cargos, `?categoria=`), grade de cartões: título, para que serve, categoria, formato e tamanho ("XLSX · 48 KB"), **Baixar** (arquivo de verdade em `public/materiais/`) e, quando há agente, "Aplicar com agente". Baixado mostra "✓ Baixado" com o formato e o tamanho, em emerald (da pessoa). `?item=` destaca e rola até o cartão (é para onde levam /playbooks/:id e o "Para aprofundar"). Em 09.1 e 09.2 os materiais da formação são os mesmos arquivos (sem `.md` gerado na hora).

```
Processos                          [🔍 Buscar documento]
14 documentos · 3 baixados por você
Todos · Playbooks · Modelos · Planilhas · Ferramentas · Cargos
┌ Revisão do funil ────────┐┌ 150 ferramentas de marketing ┐┌ Descrição de cargos ──────┐
│ Achar a etapa que perde… ││ Por categoria, uso e preço   ││ Growth, mídia, CRM, copy… │
│ Playbook · PDF · 180 KB  ││ Ferramentas · XLSX · 40 KB   ││ Cargos · DOCX · 30 KB     │
│ [Baixar]  Aplicar com…   ││ [Baixar]                     ││ [Baixar]                  │
└──────────────────────────┘└──────────────────────────────┘└───────────────────────────┘
```

- 2026-09-26 — Implementação: 18 documentos em 5 categorias, gerados por `scripts/materiais/gerar.py` (o conteúdo dos seis playbooks veio do playbook interativo, em `scripts/materiais/playbooks.json`). O PDF leva o logotipo vetorial (os mesmos contornos de `brand-paths.ts`); DOCX e XLSX levam o nome da marca em texto no cabeçalho. Exemplos de depoimento nos modelos ficam entre colchetes, para preencher com dado real.

---

## SCREEN 09.1 Formação · PD-035

Purpose: ver o que a formação cobre e seguir de onde parou.
Entry: card do catálogo · breadcrumb da aula · link de playbook ("formação: …").
Context: company · usuário. Ask AI abre com "Formação: <nome> · <categoria>".
User sees: breadcrumb · categoria · título · descrição · aulas · duração · nível · instrutor · Conteúdo (módulos → aulas com estado concluída / próxima / a fazer, duração, resumo) · O que você vai aprender · Playbooks desta formação · rail: Seu progresso (barra, próxima aula, Começar/Continuar formação) · Certificado (bloqueado com "faltam N aulas" ou Ver certificado).
Primary actions: começar/continuar formação (→ próxima aula não concluída).
Secondary actions: abrir qualquer aula · refazer formação (concluída) · ver certificado · baixar playbook · aplicar com Agentes.
Output: aula aberta · certificado (Dialog: visualizar · baixar · copiar link de validação).
Next: 09.2 Aula · Conversa com o agente.
States: não iniciada · em andamento · concluída · sem playbook próprio · formação não encontrada.

```
Formações › Estrutura de campanhas na Meta Ads
Estrutura de campanhas na Meta Ads
Tráfego Pago · Intermediário, com William Brito
┌ Conteúdo · 8 aulas · 2h ────────┐ ┌ Seu progresso ────────────┐
│ Módulo 1 · Fundamentos          │ │ ▓▓▓▓▓░░ 5 de 8 aulas      │
│ ✓ 1. Objetivos…         14:00   │ │ Próxima · 6 de 8          │
│ ▶ 6. Fase de aprendizado próxima│ │ [Continuar]               │
│ ○ 7. Aumentar a verba…   16:20  │ │ 🔒 Certificado: liberado  │
└─────────────────────────────────┘ │ ao concluir as 8. Faltam 3│
O que você vai aprender · Playbooks  └───────────────────────────┘
```

Decision log
- 2026-09-22 — Criada (PD-035). Numeração contínua de aulas na formação (a 6ª é "6.", não "3." do módulo 2). Estado da aula por forma e texto (✓ · ▶ · ○ + "próxima"), não só cor.
- 2026-09-23 — **Certificado com a marca real (PD-045)**: o cartão do certificado leva o logotipo The Growth como entregue (letras pretas, barras navy); o arquivo baixado diz "Certificado de conclusão · The Growth" e o código de validação passa a ter o prefixo TG.
- 2026-09-23 — Limpeza de slop (PD-046): a categoria sai de cima do h1 (meta "Tráfego Pago · Intermediário, com William Brito"); "8 aulas · 2h" na meta do Conteúdo; "Playbooks desta formação" some quando vazio; progresso e certificado num cartão só ("Liberado ao concluir as 8 aulas. Faltam 5."); certificado no nome da pessoa logada (era o primeiro usuário da empresa ativa: na Aurora saía "Helena Prado"), sem o rótulo "CERTIFICADO DE CONCLUSÃO" e sem a frase do PDF.

---

## SCREEN 09.2 Aula · PD-035

Purpose: assistir a aula e seguir para a próxima sem sair do contexto da formação.
Entry: Começar/Continuar (catálogo ou formação) · lista de aulas · "Próxima aula".
Context: company · usuário. Ask AI abre com "Formação: <nome> · Aula N: <título>".
User sees: breadcrumb (Aprender › formação › Aula N) · player · "Aula N de M · Módulo · duração" · título · Marcar como concluída / Aula concluída · Anterior · Próxima aula · abas Sobre a aula · Materiais (slides + playbooks da formação) · Anotações · rail: formação com progresso e lista de aulas (atual destacada).
Player (`<video>` real com controles próprios · PD-035 revisão): vídeo de exemplo único para todas as aulas, cortado na duração da aula · quadro-título navy antes do primeiro play · tocar/pausar · ±10 s · busca · velocidade 1–2x · legenda (começa desligada) · tela cheia · teclado (Espaço/K · J/L/← → · C · F) · retoma de onde parou (posição por aula guardada no navegador · PD-036).
Primary actions: reproduzir · próxima aula.
Secondary actions: marcar como concluída · anterior · baixar slides/playbook · aplicar com Agentes · salvar anotação.
Output: aula concluída (fim do vídeo ou marcação) · progresso atualizado em todas as telas · anotação salva.
Next: próxima aula · aula pendente · certificado (última aula com formação completa) · 09.1.
States: parada · tocando · carregando (spinner) · vídeo indisponível (aviso; marcar como concluída continua) · fim (A seguir: … · Falta concluir: … · Formação concluída → Ver certificado) · concluída · anotação não salva · aula não encontrada.

```
Aprender › Estrutura de campanhas… › Aula 6
┌──────────── player ─────────────┐ ┌ Estrutura de campanhas… ┐
│ Aula 6                           │ │ ▓▓▓▓▓░░ 5 de 8 aulas     │
│                                  │ │ ✓ 5. Criativos…          │
│ Fase de aprendizado     ( ▶ )    │ │ ▶ 6. Fase de aprendizado │
│ ━━━━○────  ▶ ⟲ ⟳ 4:12/14:50 1x ⛶│ │ ○ 7. Escalar…            │
└──────────────────────────────────┘ └──────────────────────────┘
Fase de aprendizado: o que não mexer
Aula 6 de 8 · 14:50
[✓ Marcar como concluída]           ‹ Anterior  [Próxima aula ›]
Sobre a aula · Materiais · Anotações
```

Decision log
- 2026-09-22 — Criada (PD-035). Levar o cursor ao fim equivale a assistir até o fim (conclui a aula), como o evento "ended" de um vídeo real. "Próxima aula" vira primária só com a aula concluída. Abaixo de `@md` o quadro-título esconde categoria, instrutor e legenda: a 390px o título caía sobre o botão de play.
- 2026-09-22 — **Vídeo de verdade (PD-035 revisão, decisão do usuário B)**: o relógio simulado sai e o player toca `public/media/aula-exemplo.webm` (mp4 como alternativa). O vídeo tem a faixa de baixo livre para a barra de controles; por isso a legenda começa desligada (cobria o slide). O fim é a duração da aula, não a do arquivo.
- 2026-09-23 — Limpeza de slop (PD-046 · PD-045): "Aula 6 de 8 · 14:50" vai para baixo do título; "Com William Brito"; "Texto · aula 6" (o arquivo é texto, não PDF); o quadro-título do player perde "CATEGORIA · MÓDULO" e sobe para o topo; no véu de fim, "Aula concluída" é o título; "Não foi possível carregar o vídeo."; **vídeo de exemplo refeito com a marca The Growth** (o antigo mostrava o logotipo Growth Co., o navy antigo, rótulos em caixa alta e a linha "vídeo de demonstração do protótipo"): os mesmos oito slides e tempos, 18 min, webm 0,6 MB · mp4 1,1 MB.
---

## SCREEN 09.3 Validação do certificado · PD-035

Não é tela da shell: é a página que abre quem recebe o link de validação (sem sidebar nem header).

Purpose: confirmar que um certificado foi emitido e para qual formação.
Entry: link copiado no certificado (09.1 · diálogo "Copiar link de validação") · `/certificados/<código>`.
Context: o código da URL · o progresso de Formações (PD-036).
User sees: logotipo The Growth · cartão com ✓ **Certificado válido** (concluída por · formação · categoria e nível · carga · data · professor · código) ou ✕ **Certificado não encontrado** (código sem formação concluída) · "Ir para Formações".
Primary actions: nenhuma (leitura).
Secondary actions: ir para Formações.
Output: confirmação.
Next: 09/10 Formações.
States: válido · não encontrado (código inexistente ou formação ainda em curso).

```
The Growth
┌──────────────────────────────────────────────┐
│ ✓ Certificado válido                         │
│   Emitido por The Growth ao fim de uma       │
│   formação concluída.                        │
│ Concluída por   Arthur Brito                 │
│ Formação        Diagnóstico de CPL alto      │
│ Carga           2h · concluída em 12 set     │
│ Professor       William Brito                │
│ Código          TG-C1-…                      │
└──────────────────────────────────────────────┘
[Ir para Formações]
```

Decision log
- 2026-09-23 — Criada no cruzamento com o PRD (Formações › certificados: "compartilhar/validar"): o diálogo do certificado copiava um link para uma rota que não existia. Rota fora da shell, porque é a página de quem recebe o link; valida contra o progresso guardado (PD-036), o mesmo que libera o certificado.
---

## SCREEN 10.1 Playbook · PRD § 14 · PD-050

Purpose: seguir um processo de marketing do começo ao fim, marcando o que já foi feito, com o material, o agente e a tela de cada etapa à mão.
Entry: Playbooks (Em andamento · Continuar → próxima etapa; linha → topo) · Formações (material de uma etapa: "Revisão do funil, etapa 3") · Perguntar à IA ("Para aprofundar", PD-056) · link direto `/playbooks/<id>#etapa-n`.
Context: empresa (o progresso é da empresa ativa · PD-042). Ask AI abre com "Playbook: <título>" e "4 de 12 itens".
User sees: breadcrumb "Playbooks › <título>" · h1 · meta "Conversão · 5 etapas em 1 semana" · Objetivo · Quando usar · cartão de progresso (não iniciado · "iniciado em 15 set" · "Concluído em 21 set"; barra "4 de 12 itens"; "Próxima etapa · 2 de 5"; Começar · Continuar · Recomeçar), fixo ao rolar na tela larga e acima das etapas no celular · Etapas (lista numerada com âncora `#etapa-n`: título, "✓ Concluída" quando todos os itens estão marcados, o que fazer, checklist, e os botões da etapa: baixar o material, "Aplicar com <agente>", abrir a tela da etapa) · Relacionados (formação · agente).
Primary actions: marcar item (checkbox) · continuar (→ próxima etapa).
Secondary actions: baixar material · aplicar com agente (`/agents/<agente>?material=`) · abrir a tela da etapa (Metas · Desempenho · E-commerce · Relatórios · Integrações · Programação) · recomeçar (com Desfazer por 8 s) · abrir formação ou agente relacionado.
Output: progresso da empresa atualizado (início no primeiro item, conclusão no último) · StatusNote ("Item marcado · 4 de 12", "Revisão do funil concluído", "Progresso zerado").
Next: Agent Run · a tela da etapa · 09.1 Formação · 10 Playbooks.
States: não iniciado · em andamento · concluído · empresa sem loja (etapas sem link de E-commerce, texto da clínica) · playbook não encontrado ("Playbook não encontrado" + volta a Playbooks) · chegada por âncora (rola até a etapa e foca o título; sem animação com movimento reduzido).

```
Playbooks › Revisão do funil
Revisão do funil
Conversão · 5 etapas em 1 semana
Objetivo     Achar a etapa entre a sessão e o pedido em que…
Quando usar  Quando a taxa de conversão cai com o tráfego estável…
┌ Etapas ─────────────────────────────────────┐ ┌ Progresso · iniciado em 15 set ┐
│ 1. Medir cada etapa              ✓ Concluída │ │ ▓▓▓▓░░░░░░ 4 de 12 itens       │
│ Monte o funil da sessão ao pedido e…         │ │ Próxima etapa · 2 de 5         │
│ ☑ Sessões, carrinho, pagamento e pedidos…    │ │ Isolar a queda                 │
│ [Abrir E-commerce]                           │ │ [Continuar] [↺ Recomeçar]      │
│ 2. Isolar a queda                            │ └ fixo ao rolar; no celular, acima┘
│ ☐ …                                          │
│ 3. Testar como cliente                       │
│ [↓ Checagem de página de destino] [Aplicar com Análise de página de destino] │
└──────────────────────────────────────────────┘
Relacionados: formação · agente
```

Decision log
- 2026-09-23 — Criada (Q37 A · PD-050). As etapas têm o mesmo número e a mesma ordem nas duas empresas, então `#etapa-n` aponta a mesma etapa em cada uma; na Clínica Aurora muda o texto e some o link de E-commerce. Revisão do funil relaciona a formação de página de destino na Norte e Diagnóstico de CPL alto na Aurora. Meta "{categoria} · {N etapas} em {duração}" (a forma com três "·" quebrava a regra de dois segmentos). Desmarcar o último item volta o playbook a "não iniciado", sem contagem zero. Recomeçar é ghost em andamento e outline depois de concluído. Checkbox com borda `muted-foreground/80` sobre o cartão (~3,5:1) e trilho da barra com borda slate, como em Formações. Sem busca, favoritos e histórico (6 playbooks).

- 2026-09-26 — **Removida (PD-072)**. O playbook vira documento da galeria de Processos (objetivo, quando usar, etapas e checklist dentro do arquivo). `/playbooks/:id` leva a `/processes?item=<id>`. O progresso por empresa sai.

---

## SCREEN 11 Onboarding · PRD · PD-019

Purpose: primeiro valor em 4 passos progressivos e puláveis: Company → Contexto → Conectar → Metas → Home populada.
Entry: primeiro acesso · Settings "refazer onboarding".
Context: workspace. Ask AI indisponível até conectar (estado).
User sees: stepper de 4 passos · formulário curto por passo · resumo do que já está pronto.
Primary actions: avançar · pular passo · conectar fonte (mock) · concluir → Home.
Secondary actions: voltar.
Output: company com contexto mínimo + conexões + metas.
Next: Home.
States: sem conexão · só Growth ou só Commerce · sem meta. Sem etapa de tracking (PD-019).

Decision log
- 2026-09-19 — Baixa profundidade (mock): rota `/onboarding` fora da nav; estado local por passo; "Conectar" só alterna status.
- 2026-09-21 — Critique 11. **O que se digita passa a ser capturado**: os campos eram `defaultValue` dentro de um passo que desmonta, então um Voltar apagava tudo. As metas do passo 4 viram metas de verdade em Metas ao concluir; a função de criar meta existia e nunca era chamada. As conexões do passo 3 são as mesmas de Configurações.
- 2026-09-21 — **"Pular" deixa de ser igual a "Avançar"**: marca o passo como pulado, e o resumo final diz o que ficou pronto e o que ficou pendente. Antes preencher tudo e pular tudo davam exatamente a mesma Home. Passo com `aria-current`, rótulos de verdade em vez de `aria-label` divergente, e foco movido para o título a cada troca.
- 2026-09-21 — **Linguagem de painel (PD-024)**: passos, formulário e navegação dentro de um cartão centrado (`max-w-3xl`); resumo final em cartão.

- 2026-09-22 — Critique geral. **Refazer a configuração inicial deixa de duplicar metas**: `upsertGoal` ajusta o alvo da meta de empresa que já existe (medido 8 → 8, era 8 → 11), o passo 4 marca "já definida · ajusta" e o resumo diz quantas foram criadas e quantas ajustadas. A fonte da meta passa a ser "Metas", sem link "conectar" para uma fonte que não existe.
- 2026-09-22 — **Metas sugeridas pela empresa (PD-040)**: na empresa sem loja o passo Metas sugere Leads / mês · CPL · Orçamento / mês em vez de ROAS e Receita. Contexto e conexões são os da empresa ativa.
- 2026-09-23 — **Conectar = o diálogo de Integrações (PD-043 · Q31 A)**: o passo Conectar abre autorizar · escolher conta · sincronizar (deixa de só alternar o status). Fonte em primeira sincronização mostra "conectada · primeira sincronização" e conta como conectada no "N de 5". Fechar o diálogo leva o foco ao Avançar quando o botão da fonte some.
- 2026-09-23 — Limpeza de slop (PD-046): título "Configuração inicial" (era "Vamos deixar o Início útil em 4 passos"); "Todos os passos podem ser pulados." (sai "Passo 1 de 4: Empresa.", que repetia a régua); canais com vírgula; "Receita do mês" · "Leads do mês" · "Orçamento do mês"; unidade dentro do campo ("R$" antes, "x" depois do ROAS, nada nas contagens — corrige "720 x"); "Já existe: o alvo será atualizado."; "sincronizando"; resumo sem zero; "Ficou pendente: Conectar e Metas. Retome em Configurações."; empresa sem loja: a mesma linha "Loja" e a mesma contagem de Integrações.
- 2026-09-23 — Vocabulário (PD-048): na Norte as metas sugeridas são ROAS · CPA · Receita do mês, e o passo acha a meta "CPA" que já existe em vez de criar uma "CPL" nova; na Aurora seguem Leads · CPL · Orçamento.
- 2026-09-29 — **Primeiro acesso (PD-080)**: com login e sem empresa, a Configuração inicial é só o passo Empresa (nome, segmento e "Como a empresa chama o resultado da mídia": Vendas ou Leads · PD-048) e **Criar empresa** cria o espaço de trabalho e a empresa (`POST /api/espacos`), com a pessoa como Administrador, e abre a empresa. Numa empresa real aberta, `/onboarding` leva a Configurações › Espaço de trabalho. Nos exemplos, os 4 passos de sempre.

---

## SCREEN 12 Settings · PRD

Purpose: operar a plataforma: workspace & companies · connections · company context · users & roles · notifications · external AI · billing · créditos de IA (PD-057).
Entry: menu (Administração › Configurações · PD-044) · "Gerenciar empresas" no seletor · `g c`.
Context: workspace · company. Ask AI abre com "Settings · seção".
User sees: tabs por seção; Connections com status · conta · último sync · ações; Company Context editável; Users com roles; Notifications por canal; External AI (tools autorizadas · clientes · último acesso); Billing foundation (plano · limites).
Primary actions: conectar / reconectar / revogar · editar contexto · convidar usuário · alternar notificação · autorizar tool.
Secondary actions: refazer onboarding.
Output: configuração alterada (local).
Next: Home · Onboarding.
States: conexão com erro / autorização expirada · plano no limite.

Decision log
- 2026-09-19 — Baixa profundidade (mock): 12.1–12.4 e Billing como tabs de uma rota `/settings` (sem sub-rotas nesta fase).
- 2026-09-21 — Critique 12. **`ConnectionsProvider` compartilhado com a configuração inicial**: conectar e desconectar sobrevivem à navegação e as duas telas passam a ver o mesmo estado. Antes cada uma partia do mesmo seed em estado local e o alterava em direções opostas. As notificações entram no mesmo registro.
- 2026-09-21 — **Desconectar pede confirmação** dizendo o que para de atualizar; era ação destrutiva a um clique, com quatro botões idênticos empilhados. Seção na URL (`?secao=`), rótulo acessível com o nome da fonte, aviso ao vivo, e cada linha vira bloco abaixo de `sm`, onde a conta do provedor imprimia sobre a coluna de status.
- 2026-09-21 — Inglês removido (PD-023): "Workspace", "Companies", "Tools", "sync", "in-app", "Reports prontos". "Contexto da empresa" passa a dizer que a edição entra com o backend, em vez de exibir uma nota sobre campos que não existem.
- 2026-09-21 — Corrigido junto com a critique 07: as 7 abas estouravam a página na horizontal em 390–820px (TabsList `w-fit` de 675px) → abas quebram em linhas; o switch próprio foi trocado pelo primitive `switch` do shadcn (CLAUDE.md), e o Button que renderiza `<Link>` declara `nativeButton={false}`, o que elimina o erro de console do Base UI.
- 2026-09-21 — **Linguagem de painel (PD-024)**: abas brancas com item ativo navy; cada seção em cartão; status das conexões como `StatusBadge` (ponto + texto).

- 2026-09-22 — **Conexões saiu para Integrações (PD-028)**: a aba deixa de existir; a aba inicial passa a ser Espaço de trabalho e o cabeçalho liga para `/integrations`. O `ConnectionsProvider` é o mesmo.
- 2026-09-22 — **"Restaurar dados de exemplo" (PD-036)**: cartão "Dados deste protótipo" em Espaço de trabalho diz o que fica guardado neste navegador; o botão pede confirmação ("Não dá para desfazer") e volta ao Início com o seed. **Notificações**: "no app" vira "no aplicativo" (PD-023) e uma linha diz que no aplicativo = o sino do header (PD-037) — ligar e desligar aqui muda o que chega lá.
- 2026-09-22 — **Empresas (PD-041 · PD-042)**: Espaço de trabalho lista as empresas com segmento e o papel da pessoa em cada uma (Proprietário na Norte · Administrador na Clínica Aurora); a ativa tem selo, a outra tem "Trocar para …". "2 de 3 empresas do plano · adicionar entra com o backend". É o destino de "Gerenciar empresas" no seletor. Contexto, usuários e plano são da empresa ativa; preferências de notificação são da pessoa. Restaurar apaga as duas empresas e volta à Norte.
- 2026-09-23 — **Administração › Configurações (PD-044)**: sai do rodapé da sidebar e entra no submenu Administração, ao lado de Integrações; a configuração inicial acende este item. O cabeçalho conta como conectada a fonte em primeira sincronização (PD-043).
- 2026-09-23 — Limpeza de slop (PD-046): subtítulo só o link "4 de 5 fontes conectadas"; papel em coluna própria; saem as três frases "entra com o backend"; "Fuso e moeda: Horário de Brasília · Real (R$)"; seção **"Dados de exemplo"** (era "Dados deste protótipo") — o único lugar que diz que os dados são de exemplo —, restaurar sem travessão; objetivos um por linha, canais e clientes com vírgula e "e"; consultas autorizadas por nome legível ("Métricas, campanhas, metas, produtos e achados", não `get_*` em mono); notificações "“No aplicativo” chega ao sino, no topo da tela. Cada rotina tem a própria entrega."; Plano com uma linha por limite ("Usuários na Norte: 4 de 10", "Integrações: 4 de 6") — números e papéis sem mudança até Q40.
- 2026-09-23 — **Plano, perfis e convites (Q40 A · PD-053) e Simular falha (Q43 B · PD-055)**. Aba **"Usuários e perfis"** (era "Usuários e papéis"): uma lista com pessoas e convites pendentes; convidar (e-mail validado e perfil Administrador ou Membro), reenviar, cancelar, trocar perfil (não na própria linha) e remover com confirmação (não a si mesmo; o diálogo diz se a vaga volta, porque a pessoa pode seguir na outra empresa); "4 de 5 pessoas do plano, somando as duas empresas" (+ "e os convites pendentes"); no limite, "Solicitar pessoa adicional", que vira "Pessoa adicional solicitada em 21 set". Convidar quem já está na outra empresa não ocupa vaga. **Plano**: Performance · Empresas 2 de 3 · Pessoas 4 de 5 · Créditos de IA 300 por mês; "Inclui" e "Em breve"; Adicionais (empresa · pessoa · créditos) com Solicitar → "Solicitado em 21 set". Saem "The Growth · mensal", "Usuários na Norte: 4 de 10", "Integrações: 4 de 6", "Histórico: 13 meses" e "1.240 de 5.000 consultas no mês". Perfis: saem Proprietário e Leitor; o perfil de cada empresa vem da equipe. **Dados de exemplo › Simular falha**: fonte (só as ativas) + tipo (Autorização expirada · Erro de sincronização) + Simular. A confirmação passa à `StatusNote` no cabeçalho (era só `sr-only`).
- 2026-09-23 — **Créditos de IA (PD-057)**: aba nova **Créditos de IA** (`?secao=creditos`), depois de Plano, como no PRD (Configurações › Créditos de IA). **Saldo**: "205 de 300 créditos", barra, "Saldo baixo" ou "Esgotado" só na exceção, Comprar créditos; Franquia ("300 por mês no plano Performance, para as 2 empresas. Renova em 1 out."), Usados em setembro, Ajuste de saldo (só com ajuste), Comprados e a regra "A franquia é gasta primeiro. O que sobrar dela não passa para o mês seguinte; crédito comprado passa." **Consumo em setembro** por funcionalidade, por pessoa ("Rotinas agendadas" para o que roda pela agenda) e por empresa. **Histórico** (12 e "Mostrar todos (68)"): quando · o que · funcionalidade, empresa e quem · valor (+300 · −5). **Quanto custa**: Perguntar à IA, os 5 agentes, rotina e o que não gasta. **Comprar**: diálogo com 100 · 300 · 500 ("O saldo passa a 305."), "O valor entra na fatura do plano Performance.", confirmação "100 créditos adicionados. Saldo: 305."; `?comprar=1` abre direto (as notas de saldo das outras telas). **Plano**: "Créditos de IA: 300 por mês, saldo 205" com link; o adicional de créditos vira Comprar ("Pacotes de 100, 300 ou 500, que passam para o mês seguinte."). **Notificações**: preferência nova "Saldo baixo ou créditos esgotados". **Dados de exemplo › Simular saldo**: Saldo baixo (40) · Créditos esgotados (0) + Simular; o histórico mostra "Ajuste de saldo · Dados de exemplo".

```
┌ Saldo ─────────────────────────────────────────────────────────────┐
│ 205  de 300 créditos                             [Comprar créditos] │
│ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░               │
│ Franquia          300 por mês no plano Performance, para as 2 …     │
│ Usados em set.    95                                                │
│ Comprados         Nenhuma compra este mês                           │
├ Consumo em setembro ───────────────────────────────────────────────┤
│ Por funcionalidade    │ Por pessoa               │ Por empresa      │
│ Rotinas           62  │ Rotinas agendadas    62  │ Norte         59 │
│ Marketing OS      21  │ Arthur Brito         13  │ Clínica A.    36 │
│ Perguntar à IA    12  │ Helena Prado  8 · …      │                  │
├ Histórico · 68 ────────────────────────────────────────────────────┤
│ hoje, 09:20   Análise de criativo · Prospecção | …             −5   │
│               Marketing OS · Norte · Agência Norte                  │
│ 1 set         Franquia de setembro                            +300  │
├ Quanto custa ──────────────────────────────────────────────────────┤
│ Perguntar à IA 1 por resposta com dado · agentes 3 a 15 por entrega │
│ Rotina: o custo de quem executa · Não gastam: relatórios, achados … │
└─────────────────────────────────────────────────────────────────────┘
```
- 2026-09-23 — **Preço do crédito (PD-059)**: cada pacote mostra o preço à direita do rótulo e, na nota, o valor por crédito e o saldo novo ("R$ 0,50 por crédito. O saldo passa a 305."); o botão leva o total ("Comprar 100 créditos por R$ 50"). A recarga no histórico diz quanto foi pago ("Arthur Brito · R$ 50"); Quanto custa ganha "Crédito comprado: R$ 0,50 no pacote de 100, R$ 0,45 no de 300 e R$ 0,40 no de 500"; o adicional do Plano diz "A partir de R$ 50 por 100 créditos, que passam para o mês seguinte.". O resto da plataforma segue em créditos.
- 2026-09-24 — **A compra volta à origem**: "Comprar créditos" nos avisos de saldo de outras telas leva `?voltar=` com o caminho de onde veio (na conversa com o agente, com `?conversa=`); depois da compra, a tela volta para lá, com o saldo novo. Cancelar a compra fica em Créditos de IA.

```
┌ Comprar créditos de IA ───────────────────────────────── ✕ ┐
│ Entram na hora e passam para o mês seguinte.                │
│ Saldo atual: 205 créditos.                                  │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ ◉ 100 créditos                                   R$ 50  │ │
│ │   R$ 0,50 por crédito. O saldo passa a 305.             │ │
│ ├─────────────────────────────────────────────────────────┤ │
│ │ ○ 300 créditos                                  R$ 135  │ │
│ │   R$ 0,45 por crédito. O saldo passa a 505.             │ │
│ ├─────────────────────────────────────────────────────────┤ │
│ │ ○ 500 créditos                                  R$ 200  │ │
│ │   R$ 0,40 por crédito. O saldo passa a 705.             │ │
│ └─────────────────────────────────────────────────────────┘ │
│ O valor entra na fatura do plano Performance.               │
│                 Cancelar   [Comprar 100 créditos por R$ 50] │
└─────────────────────────────────────────────────────────────┘
```
- 2026-09-24 — Revisão integrada: em Créditos de IA › Quanto custa, os 21 agentes ficam nos três tipos do catálogo (Copilotos · Apresentações · Imagens e design), lado a lado a partir de `lg`; numa coluna só a lista passava de 450px.
- 2026-09-26 — Quanto custa diz a regra da conversa (PD-063): "Por entrega. Refazer ou ajustar é outra entrega, e depois dela cada resposta com dado custa 1. As perguntas do agente não gastam." (antes não citava a resposta depois da entrega).
- 2026-09-26 — Quanto custa, Perguntar à IA (PD-064): "1 crédito por resposta com dado; sem o dado nas fontes, não gasta".

- 2026-09-26 — **Critério de MQL (PD-069)** em Contexto da empresa: "Lead qualificado (MQL)" com a origem (Formulário do site · CRM) e a regra em uma frase; Salvar. Clínica Aurora vem com "Formulário: escolheu o tratamento e a unidade"; Norte vem sem. Salvo um critério novo, o Início diz "conta a partir do próximo lead" em vez de um número.
- 2026-09-29 — **Empresa real (PD-078 · PD-080)** (`configuracoes-empresa-real.tsx` · `equipe-real.tsx`): quatro abas. **Espaço de trabalho**: as empresas da pessoa no espaço, com perfil, Ativa ou "Trocar para"; "N de 3 empresas do plano."; **Adicionar empresa** só para quem criou o espaço (nome, segmento, Vendas ou Leads). **Usuários e perfis**: pessoas e convites do banco, com o mesmo desenho da equipe de exemplo; convidar manda o e-mail pelo Resend; sem e-mail configurado o convite não é criado ("O envio de e-mail não está ativo."); criado sem o e-mail sair, a linha fica pendente com "Use Reenviar"; convite vencido aparece como "convite vencido"; Membro vê a equipe sem ações. **Notificações** (as da pessoa, o mesmo componente dos exemplos). **Plano**: Performance com empresas, pessoas e créditos por mês. Cabeçalho: "Nenhuma fonte conectada" leva a Integrações. Contexto, IA externa, Créditos de IA e Dados de exemplo ficam só nos exemplos.
- 2026-09-30 — **Empresa real no Geist (PD-076) e com a Meta Ads de verdade (fase 2)**: o cabeçalho conta as fontes da empresa ("1 de 5 fontes conectadas" ou "Nenhuma fonte conectada"), como nos exemplos; "Convidar pessoa" e "Adicionar empresa" sem ícone; título no h1 do Geist.
- 2026-10-01 — **Créditos de IA na empresa real (fase 4 · PD-084 · Q87 A)** (`creditos-empresa-real.tsx` · `supabase/migrations/*_ia.sql`). A aba Créditos de IA entra nas Configurações da empresa real, lendo o banco: saldo do espaço, franquia do plano (gasta primeiro, renova no dia 1, o que sobra não passa), comprados, consumo do mês por funcionalidade, pessoa e empresa, histórico (franquia do mês, consumo, recargas com o valor) e Quanto custa. **Comprar créditos** é de quem gerencia o espaço (PD-078) e vira um pedido ao time da The Growth: o diálogo de pacotes de sempre (PD-059), "Pedir 100 créditos por R$ 50", a nota "Pedido de 100 créditos enviado. Os créditos entram no saldo quando o pagamento for confirmado." e a linha Pedido no saldo até a recarga ser lançada. Um pedido pendente por vez. `?comprar=1` abre o pedido, como nos exemplos.

---

## SCREEN 13 Rotinas · PRD v2 · PD-027 · PD-044 (menu: Inteligência › Programação)

Purpose: agendar leituras e entregas da IA sem que ninguém pergunte: uma instrução, uma frequência, uma forma de entrega.
Entry: menu (Inteligência › Programação) · paleta "Nova rotina" (`?nova=1`) · `g p`.
Context: company. Ask AI abre com "Rotinas · N ativas · próximas execuções".
User sees: 1 cabeçalho (ativas de N · próxima execução) + Nova rotina · 2 lista em cartão: nome + estado, instrução (2 linhas), frequência · entrega · quem executa; última e próxima execução; interruptor ativa/pausada; Executar agora · 3 Histórico (flat): quando · rotina · resultado em uma linha.
Primary actions: criar rotina (nome · instrução · quem executa: Copiloto ou agente · frequência · entrega · destinatários se e-mail) · pausar/ativar · executar agora.
Secondary actions: editar · duplicar · excluir (com desfazer).
Output: rotina criada/editada (próxima execução calculada) · execução registrada no histórico.
Next: Relatórios (relatório agendado é outra coisa) · Conversa com o agente (quando a rotina usa um agente; fora desta fase).
States: sem rotinas · rotina pausada (próxima "—") · e-mail sem destinatário (botão desabilitado).

```
┌ Rotinas                                   [+ Nova rotina] ┐
│ 3 ativas de 4 · próxima: 21 Set · 08:00                    │
├────────────────────────────────────────────────────────────┤
│ Leitura das campanhas pela manhã  ● Ativa                  │
│ Compare CPL e ROAS…               21 Set 07:30  22 Set 07:30 [●] ▷ Executar agora │
│ Diária · 07:30 · Notificação no app · Copiloto             │
├────────────────────────────────────────────────────────────┤
│ Histórico · 5                                              │
│ 21 Set · 07:30   Leitura das campanhas · CPL da Prospecção +21%… │
```

Decision log
- 2026-09-22 — Baixa profundidade (mock): estado local da tela (uma tela consome); criação em um passo, sem passos como em Relatórios porque são cinco campos. "Executar agora" gera uma entrada no histórico com resultado genérico. Datas coerentes com Relatórios (hoje 21 Set, segunda).

- 2026-09-22 — Critique 13. **Fechar o gesto**: rótulos ÚLTIMA / PRÓXIMA sempre visíveis (em desktop as datas ficavam lado a lado sem cabeçalho); confirmação visível por 4 s (`StatusNote`, o mesmo texto do `aria-live`) e linha nova do Histórico destacada em Cobalt Mist; "pausada" no lugar de "—". **Foco devolvido** ao botão "Nova rotina" ao fechar o diálogo (Esc, Cancelar, criar). **Formulário fala**: botão sempre habilitado, validação no submit com mensagem por campo (`aria-invalid` + `aria-describedby`) e foco no primeiro erro; estado vazio com "Criar a primeira"; executar uma rotina pausada a reativa ("Ativar e executar"). "Copiloto" sai: quem executa sem agente é o Perguntar à IA (PD-023). Badge de estado só quando pausada (o switch já diz "ativa"). Descrição do diálogo diz que relatório agendado fica em Relatórios.
- 2026-09-22 — Critique re-run. **Estado no `RoutinesProvider`** (sobrevive à navegação) e **CRUD**: "⋯" com Editar · Duplicar · Excluir; o diálogo serve a criar, editar ("Salvar", "Próxima execução") e duplicar ("Nome (cópia)"); excluir com "Desfazer" por 8 s; foco volta ao "⋯". `StatusNote` com slot reservado (a nota deslocava a lista 60px sob o cursor). Rótulo do formulário em 7rem ("Quem executa" quebrava). Secondary actions do contrato: editar · duplicar · excluir.
- 2026-09-22 — Critique 2ª rodada. `PeriodGap` montado; "Desfazer" devolve o foco; o histórico guarda o nome da rotina na execução (excluir deixava de dizer o que rodou); "próxima" ignora horário já passado; "no app" vira "no aplicativo".
- 2026-09-22 — Análise de usabilidade (U10). **A leitura entregue abre**: cada linha do Histórico tem "Abrir" → diálogo com instrução, entrega, quem executou e a leitura no padrão de evidência (mesmo motor do Perguntar à IA, `routineReading`). "Executar agora" gera a leitura com o estado vivo e a nota oferece "Abrir leitura"; a linha do histórico passa a ser a interpretação da leitura. Execuções anteriores à sessão dizem que o protótipo guarda só o resumo. Entrega "Notificação no aplicativo" sem lugar no aplicativo → Q26.
- 2026-09-22 — **Leitura na URL (`?leitura=`)**: o sino (PD-037) abre a leitura direto, mesmo com a tela aberta. Execução guarda a entrega do momento; "Notificação no aplicativo" acende o sino. Histórico do "Alerta de orçamento" coerente com PD-038 (avisou em 12 Set e foi pausada). Rotinas e execuções persistem (PD-036).
- 2026-09-23 — **Programação (PD-044, nome do print)**: o título da tela e o item do menu passam a "Programação"; o subtítulo abre com "Rotinas ·" e cada item segue "rotina" (Nova rotina · Editar rotina), como no capítulo 2.4 do PRD.
- 2026-09-23 — Limpeza de slop (PD-046): subtítulo "3 de 4 ativas · próxima em 21 set, 08:00" (sai "Rotinas ·"); "Nova rotina" do tamanho dos outros primários; linha no desenho comum de item agendado (`ScheduledRow`, igual a Relatórios): "Última" e "Próxima" como cabeçalho de coluna, "—" na próxima da pausada (sai o "pausada" repetido), agente em Badge, "Diária, 07:30 · Notificação no aplicativo"; **"Ver resultado"** (era "Abrir leitura"; "leitura" → "resultado" no texto); "Perguntar à IA" (sai "(sem agente)"); saem a tríade "uma instrução, uma frequência, uma forma de entrega", "Cada execução guarda a leitura entregue…" e a nota do protótipo; entrega **"Só no histórico"** (era "Salvo no espaço de trabalho", que gravava na empresa); rotinas "Campanhas da manhã" / "Leads da manhã" com "…e aponte a hipótese.".
- 2026-09-23 — Vocabulário (PD-048), Norte: "Compare CPA e ROAS…", notas "CPA da Prospecção | Coleção Primavera +21%…", placeholder com o custo da empresa. A pergunta interna da rotina de metas passa a "…meta de custo?", que vale nas duas empresas.
- 2026-09-23 — **Créditos de IA (PD-057)**: a linha diz o custo ("Diária, 07:30 · Notificação no aplicativo · 1 crédito por execução"; "a cada hora", "por aviso"); o diálogo soma a conta do mês ("Cada execução gasta 1 crédito, cerca de 30 no mês." · "Confere o dado a cada hora e gasta 1 crédito só quando avisa."). Executar agora gasta o custo de quem executa; sem saldo não roda, e a nota sob o cabeçalho diz "Saldo insuficiente. “Produtos com queda no funil” custa 5 créditos e restam 3." com Comprar créditos.

- 2026-09-26 — **Absorvida por 08 Relatórios (Q51 A · PD-066)**. A rotina vira o tipo "Resumo da IA" em Relatórios, com o mesmo diálogo, a mesma leitura e os mesmos créditos; `/routines` redireciona para `/reports` (`?leitura=` vira `?resumo=`, `?nova=1` segue). Programação sai do menu.

---

## SCREEN 14 Integrações · PRD v2 · PD-006 · PD-019 · PD-043 · PD-044 (menu: Administração › Integrações)

Purpose: conectar, acompanhar e desconectar as fontes de dado (Mídia: Meta Ads · Google Ads · GA4; E-commerce: Shopify · Nuvemshop), uma conta por fonte na empresa.
Entry: menu (Administração › Integrações) · Configurações (cabeçalho) · "Conectar X" de telas com lacuna (`?conectar=<fonte>` abre o diálogo) · "Conectar loja" (`?categoria=ecommerce`) · sino (erro de integração) · Onboarding passo 3 (mesmo diálogo).
Context: empresa. Ask AI abre com "Integrações · N de M conectadas · status e conta por fonte".
User sees: 1 cabeçalho (conectadas de N, contando a primeira sincronização · com problema · em primeira sincronização · desconectadas, ou "todas em dia") + filtro Todas · Mídia · E-commerce · 2 lista em cartão: fonte + categoria · frescor e conta ("sincronizado há 12 min · Norte Meta · 1123" · "primeira sincronização em andamento · …" · "nenhuma conta selecionada") · `StatusBadge` · ações · 3 nota: sem a fonte, as telas apontam para cá.
Primary actions: conectar / reconectar (diálogo em 3 passos) · trocar conta (mesmo diálogo, passo 2) · desconectar (com confirmação dizendo o que para de atualizar).
Secondary actions: filtrar por categoria.
Output: fonte com conta escolhida e status (`ConnectionsProvider`, compartilhado com Onboarding e com as lacunas das telas).
Next: tela de origem do CTA · Metas (metas por fonte).
States: desconectada (sem conta) · autorização expirada / erro (Reconectar) · **Sincronizando = primeira sincronização** (conta nova, sem dado ainda; no protótipo não termina) · nenhuma conta da empresa no login (diálogo explica e não conecta).

```
┌ Conectar Meta Ads ──────────────────────────────── ✕ ┐
│ ✓ Autorizar   2 Escolher conta   3 Sincronizar        │
│ Contas que o seu login enxerga. A Norte usa uma conta │
│ de anúncios por fonte: a escolhida alimenta as telas. │
│ (•) Norte Meta · 1123        conta de anúncios · BRL  │
│ ( ) Norte Outlet · 7781      conta de anúncios · BRL  │
│ (–) Aurora Meta · 5520       Conta da Clínica Aurora: │
│                              conecte na empresa dela. │
│                          [Voltar]  [Conectar conta]   │
└───────────────────────────────────────────────────────┘
① Autorizar: o que The Growth lê (só leitura) · "Continuar com a Meta" (simulado)
③ Sincronizar: conta com histórico → "está ativa, dados até 19 Set" · conta nova → "Importando o histórico… as telas dizem primeira sincronização em andamento"
```

Decision log
- 2026-09-22 — Extraída da aba Conexões de Configurações (PD-028) sem mudar o estado: mesmo provider, mesmo diálogo de confirmação. Categorias CRM não aparecem: CRM segue V2.

- 2026-09-22 — Critique 14. Subtítulo passa a contar desconectadas (dizia "todas sincronizando" com 2 de 5 fora); confirmação visível (`StatusNote`); foco volta ao botão da linha após o diálogo de desconexão; frescor ("sincronizado há 40 min") em primeiro plano e id da conta atrás; ações em `outline` (o ghost "Desconectar" a 390px parecia rótulo solto); nota de rodapé em `max-w-prose` (189 caracteres por linha).
- 2026-09-22 — Critique re-run. Nota de rodapé deixa de prometer o que as outras telas não fazem ("Sem uma fonte, os dados dela param de atualizar nas telas que a usam"); o estado "sem conexão · conectar" do contrato 01 segue ABERTO. `StatusNote` com slot reservado.
- 2026-09-22 — **Integrações da empresa ativa (PD-040)**: cada empresa tem as suas contas; na clínica Shopify e Nuvemshop nunca foram conectadas. ~~Conectar a primeira loja de uma empresa nomeia a conta "loja principal" (a segunda é "secundária").~~ → substituído em 2026-09-23 pela escolha de conta.
- 2026-09-23 — **Conectar em 3 passos (PD-043 · Q31 A · Q32 A · Q33 A)**: `ConnectDialog` (Dialog + RadioGroup do shadcn) com passos à vista. ② lista as contas que o login da pessoa enxerga (`mocks/accounts.ts`, as mesmas nas duas empresas): a da outra empresa aparece com "Conta da <empresa>: conecte na empresa dela" e a conta de administrador do Google com "escolha uma conta de anúncios dentro dela" — nenhuma das duas se escolhe; o motivo fica em texto quieto, sem opacidade. ③ conta com histórico no seed desta empresa → Ativa na hora; qualquer outra → Sincronizando (primeira sincronização), que não termina no protótipo. Linhas Ativa e Sincronizando ganham **Trocar conta** (abre no ②, a conta atual marcada "· atual", "Conta atual" desabilitado) ao lado de Desconectar. `?conectar=` abre o diálogo e sai da URL ao fechar; o foco volta a quem abriu (ou à linha, quando o botão mudou). A conta Shopify da Norte passa a ter nome de loja (Loja Norte · lojanorte.myshopify.com). Resumo do cabeçalho: "todas sincronizando" vira "todas em dia" — "Sincronizando" agora é o status da primeira sincronização.
- 2026-09-23 — **Administração › Integrações (PD-044)**: item do submenu Administração, ao lado de Configurações.
- 2026-09-23 — Limpeza de slop (PD-046): resumo "4 de 5 conectadas" + uma exceção só ("N com problema" ou "N sincronizando"); sai a nota de rodapé; linhas numa grade comum (a desconectada não desloca as colunas), frescor e conta em duas linhas ("sincronizado há 12 min" / "Norte Meta (1123)"); "Conectar" e "Reconectar" primários; **empresa sem loja**: Shopify e Nuvemshop saem da contagem ("3 de 3 conectadas") e viram uma linha "Loja · nenhuma conectada" com o menu "Conectar loja" (→ o conectar em 3 passos da loja escolhida). Conectar: saem as duas notas "No protótipo…"; "The Growth pede à Meta acesso para ler:" e uma garantia só ("Nada é publicado, pausado ou alterado no Meta Ads"); "Escolha a conta de anúncios da Norte."; títulos "Meta Ads sincronizando" / "Trocar conta de Meta Ads"; resultado "X conectada. Dados até 19 set." / "Importando o histórico de X. Os números aparecem quando terminar."; sem conta livre, aviso em texto. Desconectar: "Os dados de X param de atualizar em todas as telas. Dá para reconectar depois.".
- 2026-09-23 — **Falha explicada (Q43 B · PD-055)**: na linha em falha, a frase da falha toma o lugar do frescor. Autorização expirada: "A Meta Ads pediu nova autorização. Os dados param em 19 set." + Reconectar (conectar em 3 passos; com a conta de antes volta a Ativa: "Meta Ads reconectada: Norte Meta (1123)."). Erro: "A última sincronização falhou às 07:40. Nova tentativa às 08:10." + Tentar agora (volta a Ativa, "sincronizado agora"). O relógio do protótipo está parado em 21 set, 07:45, por isso as horas são fixas. O foco volta à linha; `?conectar=` abre o diálogo mesmo com a tela aberta (clique no sino). Reconectar e desconectar limpam a falha.

- 2026-09-26 — **CRM e adicional (PD-069 · PD-074)**. Categorias Mídia · E-commerce · **CRM**; as de E-commerce e CRM levam "adicional" no cabeçalho do grupo e no filtro. CRM: RD Station CRM · HubSpot · Pipedrive, uma conta por empresa, o mesmo conectar em 3 passos (PD-043). Clínica Aurora com RD Station CRM ativo; Norte com as três desconectadas (conectar = sincronizando, sem número). `?categoria=crm` filtra; `/crm` leva aqui.
- 2026-09-29 — **Empresa real (PD-080)** (`integracoes-empresa-real.tsx`): "Nenhuma fonte conectada na {empresa}." e as fontes Meta Ads, Google Ads, GA4, Loja e CRM com o que trazem e "Em breve", até a conexão de verdade (PD-060, fase 2 do ADR-002).
- 2026-09-30 — **Meta Ads de verdade na empresa real (fase 2 do ADR-002 · PD-043 · PD-055 · PD-060)** (`conectar-meta-dialog.tsx` · `conexoes-dados.ts`). Com o app da Meta configurado no deploy, a linha Meta Ads usa os estados dos exemplos; sem ele, segue "Em breve". Os outros quatro seguem "Em breve".

```
① Autorizar        "Continuar com a Meta" abre o login da Meta nesta aba; volta a /integrations?conectar=meta_ads
                   Cancelar na Meta → o diálogo reabre no ① com "A autorização foi cancelada na Meta."
② Escolher conta   contas de anúncios do login (a primeira ativa vem marcada) · conta parada na Meta aparece com
                   o motivo ("Conta encerrada na Meta.") · conta de outra empresa do espaço: "Conta da X: conecte
                   na empresa dela." · nenhuma conta: o diálogo explica e não conecta
③ Sincronizar      "Importando o histórico de {conta}. Os números aparecem quando terminar." · a linha fica
                   Sincronizando ("importando o histórico, já até 12 mar") e a tela lê de novo até ficar Ativa
```
  Estados na linha: Ativa ("sincronizado há 3 h" + conta) · Autorização expirada ("A Meta Ads pediu nova autorização. Os dados param em 28 set." + Reconectar) · Erro ("A última sincronização falhou às 06:10. Nova tentativa às 07:10." + Tentar agora) · Desconectada. Reconectar com a mesma conta volta direto para Integrações com "Meta Ads reconectada. A sincronização recomeça em instantes.", sem o passo ②. Desconectar: a confirmação de sempre ("… O que já foi importado fica, e dá para reconectar depois."); o token sai, o dado fica e não é revogado na Meta, porque isso derrubaria as outras empresas conectadas pelo mesmo login. Trocar conta: primeira sincronização da nova; o dado da conta anterior sai quando ela termina. Conectar, escolher, trocar, tentar agora e desconectar são do Administrador; o Membro vê o estado, sem botões.
- 2026-10-01 — **De hora em hora (PD-082)**: a linha Ativa diz "sincronizado há 12 min" ao longo do dia (a agenda roda a cada hora); "Os dados param em" passa a poder ser hoje. Nada muda nos botões.

---

## SCREEN 15 Notificações (sino) · PD-037

Não é rota: popover do header, como o Perguntar à IA não é rota.

Purpose: receber o que é entregue "no aplicativo" sem a pessoa procurar, e levar ao item.
Entry: 🔔 no header de toda tela (contagem de não lidas).
Context: empresa · preferências de Configurações › Notificações · entrega de cada rotina.
User sees: cabeçalho (Notificações · N não lidas · Marcar todas como lidas) · lista do mais recente ao mais antigo: ícone do tipo (achado · resultado de rotina · relatório pronto · integração; alta severidade em vermelho) · título com a data à direita ("hoje, 07:30") · detalhe em 2 linhas · ponto de não lida · rodapé "Ajustar notificações".
Primary actions: abrir item (marca como lida) → achado · leitura (`/routines?leitura=`) · execução (`/reports?execucao=`) · Integrações.
Secondary actions: marcar todas como lidas · ir às preferências.
Output: item aberto · contagem zerada.
Next: 04.1 · 13 · 08 · 14 · 12.
States: nada por ler ("Tudo lido") · vazio (preferências desligadas) · fonte com erro (item de Integração).

```
                                           [🔔 3] [Perguntar à IA]
                          ┌ Notificações · 3 não lidas   ✓ Marcar todas ┐
                          │ ◷ Campanhas da manhã ●         hoje, 07:30 │
                          │   CPL da Prospecção +21%; ROAS 4,3x        │
                          │ ✦ Investimento projetado 47%… ●     17 Set │
                          │   Conta Norte · R$ 66.300 no mês           │
                          │ ▤ E-commerce · produtos             18 Set │
                          ├────────────────────────────────────────────┤
                          │ Ajustar notificações                       │
                          └────────────────────────────────────────────┘
```

Decision log
- 2026-09-22 — Implementado (PD-037, Q26 A). Leitura do estado que já existe (fila de triagem pelas preferências "no aplicativo", execuções de rotina com entrega no aplicativo, execuções de relatório "No aplicativo", integrações com erro ou autorização expirada), máx. 20, mais recente primeiro. Do seed chegam como não lidas só o B1, e as duas leituras da manhã (21 e 20 Set); o que a sessão gera chega não lido. "Lida" persiste no navegador (PD-036). Contagem em pílula Cobalt ("azul como sinal"); o sino nunca sai do header, nem a 390px.
- 2026-09-22 — **O sino é da empresa (PD-042)**: notificações e "lidas" são da empresa ativa; o que chega por ler no seed também (na clínica, o CPL da página de implante e as leituras de "Leads da manhã").
- 2026-09-23 — Erro de integração abre o reconectar da própria fonte (`/integrations?conectar=<fonte>` · PD-043), não a lista.
- 2026-09-23 — Limpeza de slop (PD-046): sai o rótulo em caixa alta acima de cada título ("LEITURA DE ROTINA", "ACHADO · ALTA · DECIDIDO"), que repetia o ícone e o título; o tipo fica no ícone e no nome acessível ("Achado, alta, decidido: …") e a data sobe para a linha do título. "Leitura de rotina" → "Resultado de rotina". Rodapé "O que chega aqui: Configurações › Notificações e a entrega de cada rotina" → link "Ajustar notificações". Vazio: "Nenhuma notificação. Achados, rotinas e relatórios entregues no aplicativo aparecem aqui." Erro de integração: "Sem dado novo até reconectar."
- 2026-09-23 — **Falha de integração (Q43 B · PD-055)**: fonte em falha vira notificação não lida, no topo, com a hora ("Meta Ads com autorização expirada" · "A Meta Ads pediu nova autorização. Os dados param em 19 set." → `/integrations?conectar=meta`; "Google Ads com erro de sincronização" · "A última sincronização falhou às 07:40. Nova tentativa às 08:10." → `/integrations`); cada nova falha chega não lida; segue a preferência "Erro de sincronização ou conexão". Só a autorização expirada abre o conectar; o erro abre a lista, onde está "Tentar agora".
- 2026-09-23 — **Saldo de créditos (PD-057 · PRD § 31)**: "Saldo baixo de créditos de IA" ("Restam 40 de 300 créditos. A franquia renova em 1 out.") e "Créditos de IA esgotados" ("Perguntas, agentes e rotinas param até 1 out ou até uma compra.", ícone em destaque), com o ícone de moedas, levam a Configurações › Créditos de IA. Preferência "Saldo baixo ou créditos esgotados". O saldo é da conta: o aviso aparece nas duas empresas, fica no topo enquanto durar, e cair de novo depois de uma compra é outro aviso.
- 2026-09-29 — **Empresa real sem fonte (PD-080)**: o sino fica vazio.

---

## SCREEN 16 Dashboards · PRD Demand Intelligence › 2.1 · PD-003 · PD-044

Purpose: central dos dashboards da empresa (menu: Inteligência › Dashboards) — os predefinidos por área, com os números de hoje e o estado das fontes, cada um abrindo o explorador certo; personalizados em breve.
Entry: menu · `g d` · breadcrumb "Dashboards › Desempenho".
Context: empresa · fontes. Ask AI abre com "Predefinidos: N" e o que cada um abre.
User sees: 1 cabeçalho (h1 · "Dados até 19 set") · 2 **Predefinidos**, uma lista (PD-046): cada linha é o link — nome, o que mostra, fontes, lacuna da fonte em vermelho (PD-030/043), dois números do próprio dashboard e "Abrir": **Marketing** (investimento · ROAS; sem receita, CPL → Desempenho · Visão geral) · **Geração de demanda** (conversões ou leads · CPL → Desempenho · Aquisição) · **E-commerce** (receita · pedidos → E-commerce; só com loja) · 3 linha "Também:" com o que não abre: Vendas, em breve (precisa de CRM) · Personalizados, em breve · na empresa sem loja, "E-commerce, sem loja conectada (Conectar loja)" ou "Shopify sincronizando".
Primary actions: abrir um dashboard.
Secondary actions: conectar loja (empresa sem loja).
Output: explorador aberto já no preset do assunto (`/performance?visao=aquisicao`).
Next: 02 Desempenho · 03 E-commerce · 14 Integrações.
States: fonte fora do ar ou sincronizando (linha vermelha, Abrir continua) · empresa sem loja (E-commerce vai para "Também") · nenhum personalizado (sempre, nesta versão).

```
Dashboards
Dados até 19 set

Predefinidos
┌──────────────────────────────────────────────────────────────────────┐
│ Marketing                                   R$ 42.000    4,3x   Abrir│
│ Investimento, resultado e custo por …       investimento ROAS        │
│ Meta Ads e Google Ads                                                │
├──────────────────────────────────────────────────────────────────────┤
│ Geração de demanda                          840          R$ 50  Abrir│
│ De onde vem a demanda e quanto custa …      conversões   CPA         │
├──────────────────────────────────────────────────────────────────────┤
│ Mídia paga                                  1,4%         R$ 32  Abrir│
│ Impressões, cliques, CTR e CPM por campanha CTR          CPM         │
├──────────────────────────────────────────────────────────────────────┤
│ E-commerce                                  R$ 180.000   1.240  Abrir│
│ Receita, pedidos, ticket médio e conversão  receita      pedidos     │
│ Shopify e GA4 · Shopify desconectada                                 │
└──────────────────────────────────────────────────────────────────────┘
Também: Vendas (precisa de CRM), Personalizados e Dashboard com IA, em breve
```

Decision log
- 2026-09-23 — Criada com o menu do print (PD-044). Os predefinidos **não são telas novas**: abrem os exploradores guiados (PD-003 · PD-017), um preset por assunto — Desempenho deixou o menu e é o dashboard de Marketing. Sem construtor: "Criar dashboard" e personalizados em breve; "Dashboard com IA" (PRD › 19) fica fora. Busca, filtro por área e recentes (PRD › 2.1) entram quando houver personalizados — com quatro cartões não têm o que filtrar. "Adicionar ao Início" e "Gerar relatório" dentro do dashboard: não nesta fase.
- 2026-09-23 — Limpeza de slop (PD-046): a grade de quatro cartões iguais (ícone em quadrado · nome · descrição · três "Abrir" primários) vira **uma lista** em que a linha inteira é o link, com dois números do próprio dashboard (os totais que o explorador mostra ao abrir). O que não abre sai dos cartões e vai para uma linha "Também": Vendas (precisa de CRM), Personalizados e, na empresa sem loja, o E-commerce com "Conectar loja" (PD-040). Sai o painel de Personalizados com "0" e botão desabilitado. Subtítulo só "Dados até 19 set" (o grupo do menu e a empresa já estão na sidebar e no header); as fontes não repetem a data em cada linha.
- 2026-09-23 — **Mídia paga (Q36 A · PD-049) e Dashboard com IA em breve (Q45 A)**: predefinido novo "Mídia paga" ("Impressões, cliques, CTR e CPM por campanha.", números 1,4% CTR e R$ 32 CPM, abre Desempenho (Mídia)); "Geração de demanda" com o vocabulário da empresa (Norte "840 conversões · R$ 50 CPA"; Aurora "465 leads · R$ 40 CPL"); a linha quieta vira "Também: Vendas (precisa de CRM), Personalizados e Dashboard com IA, em breve" (na empresa sem loja, "E-commerce, sem loja conectada (Conectar loja)" vem antes). O Perguntar à IA recebe Mídia paga e "Dashboard com IA: em breve".


**Revisão 2026-09-26 (PD-070 · PD-074, Q57–Q59).** Vale sobre o que está acima.

Purpose: a central dos dashboards: os prontos, com o que mostram e para quem servem; os que a pessoa pediu à IA; compartilhar e enviar como relatório.
User sees: 1 cabeçalho (h1 · "Dados até 19 set" · **Criar dashboard**) · 2 **Predefinidos**: nome, o que mostra, "Para quem …", fontes, dois números, Abrir; os quatro de antes abrem os exploradores, os novos abrem 16.1 · 3 **Personalizados · N** (nome, o pedido que o criou, criado em, Abrir, ⋯ Compartilhar · Enviar como relatório · Excluir) ou, sem nenhum, a linha "Descreva o que quer ver e a IA monta. 5 créditos." com Criar dashboard · 4 linha "Também": o que precisa de conector ("Vendas precisa de CRM (adicional)", "E-commerce sem loja conectada (adicional)").
Primary actions: abrir · criar dashboard · compartilhar · enviar como relatório.
States: sem saldo (Criar mostra o custo e leva a Comprar créditos) · fonte fora do ar (linha vermelha) · Vendas sem CRM · CRM sincronizando.

```
Dashboards                                                   [Criar dashboard]
Dados até 19 set
Predefinidos
┌──────────────────────────────────────────────────────────────────────────────┐
│ Marketing                                         R$ 42.000   4,3x     Abrir │
│ Investimento, resultado e custo por plataforma e campanha.                   │
│ Para quem acompanha a verba da mídia · Meta Ads e Google Ads                 │
├──────────────────────────────────────────────────────────────────────────────┤
│ Meta Ads vs Google Ads                            R$ 24.000   R$ 18.000 Abrir│
│ As duas plataformas lado a lado: investimento, conversões, CPA e ROAS.       │
│ Para quem decide para onde vai a próxima verba · Meta Ads e Google Ads       │
├──────────────────────────────────────────────────────────────────────────────┤
│ Criativos                                         1,4%        3,8      Abrir │
│ Anúncios por CTR, CPA e frequência: os que cansaram e os que seguram.        │
│ Para quem cuida dos criativos · Meta Ads e Google Ads                        │
└──────────────────────────────────────────────────────────────────────────────┘
Personalizados · 1
│ Leads por unidade          "leads e CPL por campanha da Meta"  26 set   Abrir ⋯ │
Também: Vendas precisa de CRM (adicional) · Conectar CRM
```

Decision log
- 2026-09-26 — **Revisão de 24/09**. Cada predefinido ganha "Para quem …" ao lado das fontes. Predefinidos novos, montados com as peças da biblioteca (`features/dashboards/widgets`, dados de `mocks/dashboards.ts`): **Meta Ads vs Google Ads** · **Pago vs orgânico** · **Campanhas que vendem** (Norte, por receita atribuída) ou **Campanhas que convertem** (Aurora, por leads) · **Criativos** · **Produtos que mais vendem** (com loja) · **Vendas** (com CRM: Clínica Aurora). **Personalizados** da empresa, criados em 16.2; o seed tem um por empresa, para a lista não nascer vazia na demonstração. Sai "Personalizados e Dashboard com IA, em breve".

---

## SCREEN 17 Áreas em breve · CRM · Ferramentas · Serviços · PRD Demand Intelligence · PD-044

Purpose: itens do menu do print cuja área ainda não existe; dizer o que vem (pelo PRD) e levar ao que resolve hoje, sem fingir dado nem função.
Entry: menu (CRM · Processos › Ferramentas · Serviços, marcados "em breve") · Dashboards › Vendas ("Ver CRM").
Context: empresa. Ask AI abre com "<área> · Em breve".
User sees: 1 título + uma frase que abre com "Em breve." e diz o que a área faz · 2 **Planejado** (lista curta do PRD) · 3 **Enquanto isso** (1–2 botões para telas que existem). Direto no canvas, sem moldura (PD-046).
Primary actions: ir ao caminho útil de hoje.
Output: navegação.
Next: CRM → Desempenho (leads por campanha) · Formações (Gestão de CRM) · Ferramentas → Playbooks · Marketing OS · Serviços → Formações · Playbooks.
States: um só (em breve). Sem atalho `g` e fora da paleta.

```
CRM
Em breve. Leads, oportunidades e vendas do seu CRM, por campanha e canal.

Planejado
• Integração com RD Station CRM, HubSpot e Pipedrive
• Leads, oportunidades e vendas por campanha e canal
• Dashboard de Vendas e metas de vendas com dado do CRM

Enquanto isso
[Ver leads por campanha] [Formações de Gestão de CRM]
```

Decision log
- 2026-09-23 — Criada com o menu do print (PD-044 · PRD: "recursos ainda não lançados deverão ser identificados como Em breve"). Um componente de domínio (`SoonArea`) para as três; textos do PRD: CRM lê o CRM e não o substitui; Ferramentas = catálogo de ferramentas práticas (campos → resultado); Serviços = agência (execução e implantação) e consultoria (acompanhamento estratégico) do grupo The Growth (PD-045; antes "da Growth Co.") Cada área ganha contrato próprio antes de ser construída.
- 2026-09-23 — Limpeza de slop (PD-046): sai o selo "Em breve" ao lado do título (a frase abre com "Em breve.") e sai a caixa tracejada com rótulos em caixa alta (O QUE VEM · HOJE, USE → títulos de seção **Planejado** · **Enquanto isso**, no canvas); tracejado fica só para lacuna de dado. Frases sem justificativa: CRM "Leads, oportunidades e vendas do seu CRM, por campanha e canal." (sai "não o substitui"), Ferramentas com os exemplos do PRD § 13 (calculadoras, diagnósticos, matrizes, modelos de planejamento), Serviços "Agência e consultoria do grupo The Growth…".
- 2026-09-26 — **Menu da revisão (PD-065)**: as áreas em breve passam a ser **Análise competitiva** (`/competitors`: anúncios e presença dos concorrentes, comparação de investimento estimado e criativos) e **Monitor de GEO** (`/geo`: onde a marca aparece nas respostas de ChatGPT, Gemini, Perplexity e Google com IA, e o que é citado). CRM vira conector (`/crm` → Integrações › CRM), Ferramentas vira categoria de Processos, Serviços vira catálogo (contrato 19).

---

---

## SCREEN 16.1 Dashboard · PD-070

Purpose: um dashboard montado com as peças da biblioteca (predefinido novo ou personalizado), com o dado da empresa e a fonte de cada peça.
Entry: Dashboards (linha) · 16.2 (Salvar) · link de Personalizados.
Context: empresa · período do seed. Ask AI abre com o nome do dashboard e o resumo de cada peça.
User sees: 1 breadcrumb "Dashboards › {nome}" · título, para quem serve (predefinido) ou o pedido que o criou (personalizado), "Dados até 19 set" · ações **Compartilhar** · **Enviar como relatório** · (personalizado) **Pedir mudança** (volta a 16.2 com o pedido) · 2 peças em grade de 12 colunas: números (até 4), barras por dimensão, série do mês, tabela, divisão (pago × orgânico), funil; cada peça com título e a fonte embaixo.
Primary actions: ler · compartilhar · enviar como relatório.
Secondary actions: pedir mudança · excluir (personalizado, com desfazer na lista).
Output: link de compartilhamento · relatório.
Next: 16.3 · 08 Relatórios · 02 Desempenho (da peça de campanha) · 03 E-commerce (da peça de produto).
States: fonte fora do ar (faixa da lacuna, PD-030) · peça que precisa de conector ausente (tracejado, "precisa de CRM") · dashboard de outra empresa pela URL → "Dashboard não encontrado".

```
Dashboards › Meta Ads vs Google Ads
Meta Ads vs Google Ads                           [Compartilhar] [Enviar como relatório]
Para quem decide para onde vai a próxima verba · Dados até 19 set
┌ Investimento ─┐┌ Conversões ──┐┌ CPA ─────────┐┌ ROAS ────────┐
│ Meta  24.000  ││ Meta  400    ││ Meta  R$ 60  ││ Meta  3,6x   │
│ Google 18.000 ││ Google 440   ││ Google R$ 41 ││ Google 5,1x  │
└───────────────┘└──────────────┘└──────────────┘└──────────────┘
┌ Investimento por campanha (barras) ────────┐┌ Tabela: campanhas ──────────────┐
└ Meta Ads e Google Ads ──────────────────────┘└─────────────────────────────────┘
```

Decision log
- 2026-09-26 — Criada com a PD-070. Peças: `numeros` · `barras` · `serie` · `tabela` · `divisao` · `funil`, cada uma lendo `mocks/dashboards.ts` (que lê os mesmos seeds de Desempenho, E-commerce, Início e CRM: os números fecham). Sem arrastar nem editar peça: a mudança é pedida à IA.

---

## SCREEN 16.2 Criar dashboard · PD-070 · PD-057 · ADR-001

Purpose: pedir um dashboard em texto e sair com ele pronto.
Entry: Dashboards › Criar dashboard · 16.1 › Pedir mudança (`?de=<id>`).
Context: empresa · fontes conectadas · saldo de créditos.
User sees: breadcrumb "Dashboards › Criar dashboard" · conversa (AI Elements): sugestões de pedido ("Leads e CPL por campanha da Meta", "Produtos que mais vendem e a receita do mês", "Criativos com CTR baixo") · a IA diz o que entendeu, as peças que escolheu e as fontes, e mostra a **prévia** do dashboard na conversa · nome editável · **Salvar dashboard** · campo "Cada dashboard gerado custa 5 créditos. Saldo: N."
Primary actions: pedir · salvar.
Secondary actions: pedir de novo (gasta de novo) · descartar.
Output: dashboard salvo em Personalizados → 16.1.
States: sem saldo (a IA não monta; nota com Comprar créditos) · pedido sem peça possível ("não tenho dado de CRM nesta empresa: conecte o CRM") · pedido vazio.

```
Dashboards › Criar dashboard
┌──────────────────────────────────────────────────────────────┐
│ [Leads e CPL por campanha da Meta] [Criativos com CTR baixo]  │
│ você: quero ver leads e CPL por campanha da meta e a série    │
│ IA:  Montei com 3 peças, só Meta Ads:                         │
│      • números: leads, CPL, investimento                      │
│      • barras: leads por campanha                             │
│      • série: leads no mês                                    │
│      ┌ prévia ──────────────────────────────────────────┐    │
│      └──────────────────────────────────────────────────┘    │
│      Nome [Leads da Meta por campanha]   [Salvar dashboard]   │
│ [Descreva o dashboard…                              ] Enviar  │
│ Cada dashboard gerado custa 5 créditos. Saldo: 205.           │
└──────────────────────────────────────────────────────────────┘
```

Decision log
- 2026-09-26 — Criada com a PD-070. A conversa fala com a tela pelo `ScriptedTransport` (`lib/scripted-stream.ts`); o "modelo" é um roteiro que lê o pedido (métricas, dimensão, plataforma, período) e escolhe peças da biblioteca (`features/dashboards/runtime/compose.ts`). Gasta 5 créditos na entrega da prévia (a pergunta de esclarecimento não gasta); salvar não gasta de novo. Carrega sob demanda (rota `lazy`).

- 2026-09-26 — Regras do roteiro: plataforma pelo nome (Meta · Google); assunto por palavra (criativo · produto · orgânico ou canal · CRM, reunião ou venda); "vs", "comparar" ou "por plataforma" separam por plataforma; "série", "mês" ou "evolução" acrescentam a série do mês (sempre das duas plataformas, e o título diz isso). Barras de custo ordenam do menor ao maior; as de volume, do maior ao menor. Pedido sem nada reconhecível pergunta e sugere; pedido de CRM ou loja que a empresa não tem diz o que falta e leva a Integrações, sem gastar.
- 2026-09-29 — **Chat primeiro (PD-076)**: o mesmo desenho da conversa com o agente. A conversa ocupa a página, sem cartão; barra de 48px com "Dashboards › Criar dashboard" (o título é o h1). Vazia: título em Sora 24px, o que a IA faz e como pedir, o campo com o custo e o envio ↑, e as sugestões em linhas abaixo dele. Com mensagens: coluna de 896px (a prévia do dashboard precisa da largura) e campo no pé. As sugestões mostram o preço de uma geração à direita e ficam desligadas sem saldo (PD-061), nas duas posições.

---

## SCREEN 16.3 Dashboard compartilhado · PD-070

Purpose: quem recebe o link vê o dashboard, só para ler.
Entry: link `/compartilhado/:token`.
Context: a empresa e o dashboard vêm do link.
User sees: fora da shell: logotipo The Growth, nome do dashboard, empresa, período e "dados até", as mesmas peças de 16.1, sem ações; rodapé "Compartilhado por {pessoa} em {data}".
States: link inválido ou compartilhamento encerrado → "Este link não está mais disponível."

Decision log
- 2026-09-26 — Criada com a PD-070. O link carrega o dashboard (empresa e peças, codificados no próprio endereço): abre em qualquer navegador sem backend. "Parar de compartilhar" marca o token como encerrado neste navegador; com o backend o encerramento vale para todos.

---

## SCREEN 19 Serviços · PD-073

Purpose: ver os serviços do grupo The Growth e pedir um.
Entry: menu · Formações e Processos ("Precisa de ajuda para aplicar?").
Context: empresa (os pedidos são da empresa).
User sees: título · subtítulo "Agência e consultoria do grupo The Growth" · filtro Todos · Agência · Consultoria · cartões: nome, o que entrega (3 itens), prazo e formato, "sob proposta", Solicitar · **Seus pedidos · N** (serviço, data, "Em análise").
Primary actions: Solicitar (diálogo: o que precisa · melhor contato · Enviar).
Output: pedido registrado; nota "Pedido enviado. A equipe responde em até 1 dia útil."
States: sem pedidos (a seção some) · filtro sem item (não acontece com o catálogo atual).

```
Serviços                                     Todos · Agência · Consultoria
Agência e consultoria do grupo The Growth
┌ Implantação de rastreamento ┐┌ Auditoria de contas de mídia ┐┌ Gestão de mídia paga ┐
│ GA4, pixel e UTMs no ar      ││ …                            ││ …                    │
│ Agência · projeto · 2 semanas││                              ││                      │
│ Sob proposta     [Solicitar] ││                              ││                      │
└──────────────────────────────┘└──────────────────────────────┘└──────────────────────┘
Seus pedidos · 1
Implantação de CRM · 26 set · Em análise
```

Decision log
- 2026-09-26 — Criada com a PD-073; substitui a área em breve de Serviços (contrato 17). Oito serviços de exemplo (`mocks/services.ts`) até a lista definitiva; pedidos guardados por empresa (PD-036 · PD-042).

---

## SCREEN 20 Entrar · PRD § 8 · ADR-002 · PD-079

> **Contas (20 · 20.1 · 20.2 · 20.3)**, validadas em 2026-09-29 (PD-079). Banco e API: `supabase/migrations` e `server/`.

Convenções das telas de conta:
- Fora da shell, como 09.3 e 16.3: sem menu, sem seletor de empresa, sem Perguntar à IA. Logotipo The Growth (`brand-mark.tsx`) no topo; um cartão centrado com o formulário; rodapé com os links **Termos de uso** e **Política de privacidade**, as páginas publicadas no domínio do produto.
- Rotas em português, como `/compartilhado` e `/certificados`: `/entrar` · `/criar-conta` · `/recuperar-senha` · `/nova-senha` · `/convite/:token`.
- Login do Supabase Auth (ADR-002 · Q47 A). Senha com pelo menos 8 caracteres, com letra e número (`supabase/config.toml`). E-mail confirmado antes do primeiro acesso (PRD § 8).
- Sem sessão, qualquer rota do app leva a `/entrar?voltar=<caminho>`; depois de entrar, volta para lá. Sessão vencida faz o mesmo.
- A resposta nunca revela se um e-mail tem conta (entrar, criar conta e recuperar senha falam igual para os dois casos).
- Depois de entrar: sem empresa → 11 Configuração inicial, cujo passo Empresa cria o espaço de trabalho e a primeira empresa (`POST /api/espacos`), com a pessoa como Administrador; com empresa → Início da última empresa ativa.
- **Sair**: o cartão da pessoa no rodapé da barra lateral vira um menu com **Sair** (hoje não abre nada). Sair → `/entrar`.

Purpose: entrar com e-mail e senha.
Entry: link direto · rota do app sem sessão (`?voltar=`) · Sair · 20.3 (convite, `?convite=`) · link de confirmação do e-mail.
Context: nenhum (fora da empresa).
User sees: título "Entrar" · E-mail · Senha (com mostrar) e o link **Esqueci a senha** ao lado do rótulo · **Entrar** · "Não tem conta? Criar conta". Vindo de convite, uma linha acima do título: "Entre para aceitar o convite da Norte."
Primary actions: entrar.
Secondary actions: esqueci a senha → 20.2 · criar conta → 20.1.
Output: sessão.
Next: `voltar` · 20.3 (convite) · 11 Configuração inicial (sem empresa) · 01 Início.
States: enviando (botão "Entrando…") · e-mail ou senha errados → "E-mail ou senha incorretos." (um texto só para os dois) · e-mail não confirmado → "Confirme o e-mail antes de entrar." + **Reenviar e-mail** · muitas tentativas → "Muitas tentativas. Tente de novo em alguns minutos." · sem conexão → "Não foi possível entrar agora. Tente de novo."

```
                    ▮▮▮ The Growth
┌──────────────────────────────────────────────┐
│ Entrar                                        │
│                                               │
│ E-mail                                        │
│ [arthur@norte.com                          ]  │
│ Senha                          Esqueci a senha│
│ [••••••••                              👁 ]  │
│                                               │
│ [                 Entrar                   ]  │
│                                               │
│ Não tem conta? Criar conta                    │
└──────────────────────────────────────────────┘
          Termos de uso    Política de privacidade
```

Decision log
- 2026-09-29 — Proposta (ADR-002 › fase 1); validada no mesmo dia.
- 2026-09-29 — **Implementada** (`features/conta/*` · `app/conta.tsx` · `lib/conta/*`). Rotas carregam ao abrir; sem banco no deploy, levam ao Início (`app/so-com-login.tsx`). A shell (`app-shell.tsx`) espera o Supabase dizer se há sessão e, sem ela, vai a `/entrar?voltar=`; `voltar` só aceita caminho deste site. Os links do e-mail voltam à origem de quem pediu com o `token_hash`, e a tela confirma com `verifyOtp` (ADR-002 › Q74 A): `/confirmar` não tem tela própria, confirma e segue. "Esqueci a senha" e "Criar conta" levam o e-mail digitado. Reenviar espera 60 s entre envios. **Sair** no cartão do rodapé da barra lateral, com nome e e-mail da conta; o perfil é o da empresa aberta (o do exemplo, num exemplo).

---

## SCREEN 20.1 Criar conta · PRD § 8 · PD-079

Purpose: criar a conta com nome, e-mail e senha, aceitando os termos.
Entry: 20 Entrar · 20.3 (convite: e-mail já preenchido e travado) · link direto.
Context: nenhum.
User sees: título "Criar conta" · Nome · E-mail · Senha com a regra embaixo ("Pelo menos 8 caracteres, com letra e número.") · caixa "Li e aceito os Termos de uso e a Política de privacidade." com os dois links · **Criar conta** · "Já tem conta? Entrar". Depois de enviar, o mesmo cartão vira **Confirme seu e-mail**.
Primary actions: criar conta · confirmar o e-mail (link no e-mail).
Secondary actions: reenviar o e-mail (espera de 60 s entre envios) · "E-mail errado? Voltar" (volta ao formulário com os campos).
Output: conta criada, com nome e aceite dos termos gravados na hora do cadastro (`pessoas.termos_aceitos_em` · `termos_versao`).
Next: o link do e-mail abre a sessão → 20.3 (se veio de convite) · 11 Configuração inicial.
States: campo vazio ou e-mail inválido (erro no campo, ao sair dele ou ao enviar) · senha fora da regra (a regra fica vermelha) · termos sem aceite (**Criar conta** diz "Aceite os termos para continuar." embaixo) · enviando · e-mail que já tem conta → o mesmo "Confirme seu e-mail", com "Já tem conta? Entrar" (não revela a conta) · link de confirmação vencido → 20 com "Este link não vale mais. Entre para receber outro."

```
┌──────────────────────────────────────────────┐        ┌──────────────────────────────────────────────┐
│ Criar conta                                   │        │ Confirme seu e-mail                          │
│                                               │        │                                               │
│ Nome                                          │  ───►  │ Enviamos um link para arthur@norte.com.      │
│ [Arthur Brito                              ]  │        │ Abra o link para ativar a conta.             │
│ E-mail                                        │        │                                               │
│ [arthur@norte.com                          ]  │        │ [Reenviar e-mail]                             │
│ Senha                                         │        │ E-mail errado? Voltar                         │
│ [••••••••                              👁 ]  │        └──────────────────────────────────────────────┘
│ Pelo menos 8 caracteres, com letra e número.  │
│ ☐ Li e aceito os Termos de uso e a Política   │
│   de privacidade.                             │
│ [               Criar conta                ]  │
│ Já tem conta? Entrar                          │
└──────────────────────────────────────────────┘
```

Decision log
- 2026-09-29 — Proposta (ADR-002 › fase 1); validada no mesmo dia.
- 2026-09-29 — **Implementada.** Campo vazio acusa no envio; valor errado (e-mail inválido, senha fora da regra), ao sair do campo. Assim o erro não empurra o botão no meio do primeiro clique. O foco abre no Nome. "Aceite os termos para continuar." fica acima do botão. Nome e versão dos termos vão nos metadados do cadastro e o banco grava a hora do aceite. Com convite, o e-mail vem dele, travado ("O convite é para este e-mail."), e a confirmação leva ao convite. Sem os endereços dos termos no deploy, o aceite aparece sem link.

---

## SCREEN 20.2 Recuperar senha · PRD § 8 · PD-079

Purpose: criar uma senha nova sem falar com o suporte.
Entry: 20 Entrar › Esqueci a senha (o e-mail digitado vem junto).
Context: nenhum.
User sees: **Recuperar senha** (`/recuperar-senha`): E-mail · **Enviar link** · "Voltar para Entrar". Enviado: "Se houver conta com arthur@norte.com, o link chega em alguns minutos." + Reenviar (60 s). **Nova senha** (`/nova-senha`, aberta pelo link do e-mail): Nova senha com a regra · **Salvar senha**.
Primary actions: pedir o link · salvar a senha nova.
Output: senha trocada; a sessão fica aberta.
Next: 01 Início, com a nota "Senha alterada." (ou 11, se a pessoa ainda não tem empresa).
States: e-mail inválido · enviando · link vencido ou já usado → "Este link não vale mais." + **Enviar outro** · senha fora da regra.

```
┌──────────────────────────────────────────────┐        ┌──────────────────────────────────────────────┐
│ Recuperar senha                               │        │ Nova senha                                    │
│                                               │        │                                               │
│ E-mail                                        │  e-mail│ Nova senha                                    │
│ [arthur@norte.com                          ]  │  ───►  │ [••••••••                              👁 ]  │
│                                               │        │ Pelo menos 8 caracteres, com letra e número.  │
│ [              Enviar link                 ]  │        │ [              Salvar senha                ]  │
│ Voltar para Entrar                            │        └──────────────────────────────────────────────┘
└──────────────────────────────────────────────┘
```

Decision log
- 2026-09-29 — Proposta (ADR-002 › fase 1); validada no mesmo dia. Trocar a senha com a sessão aberta, sair de todos os aparelhos e excluir a conta (PRD § 8) ficam para Configurações (12), num contrato à parte.
- 2026-09-29 — **Implementada.** "Senha alterada." aparece uma vez no topo do Início e some em 5 s (`?aviso=senha-alterada`, retirado da URL). Senha igual à atual: "A senha nova precisa ser diferente da atual." O link usado não vale de novo.

---

## SCREEN 20.3 Aceitar convite · PRD § 10 · PD-053 · PD-079

Purpose: entrar na empresa para a qual a pessoa foi convidada, com o perfil do convite.
Entry: link do e-mail de convite (`/convite/:token`), enviado por Configurações › Usuários e perfis (12).
Context: o convite (empresa, quem convidou, perfil, e-mail), lido pelo token antes do login (`POST /api/convites/ver`).
User sees: "Arthur Brito convidou você para a Norte como Membro." · "Convite para helena@norte.com" · as ações do caso: sem sessão, **Criar conta** (20.1 com o e-mail do convite) e **Entrar** (20 com `?convite=`); com sessão do mesmo e-mail, **Aceitar convite**.
Primary actions: aceitar (`POST /api/convites/aceitar`).
Output: a pessoa entra na empresa com o perfil do convite; a empresa passa a ser a ativa.
Next: 01 Início da empresa do convite.
States: sessão de outro e-mail → "Você entrou como arthur@norte.com. Este convite é para helena@norte.com." + **Sair e entrar com outro e-mail** · vencido (7 dias) → "Este convite venceu. Peça a Arthur Brito um convite novo." · cancelado, empresa arquivada ou link inválido → "Este convite não está mais disponível." · já aceito por esta pessoa → "Você já está na Norte." + **Abrir a Norte**.

```
┌──────────────────────────────────────────────┐
│ Arthur Brito convidou você para a Norte       │
│ como Membro.                                  │
│ Convite para helena@norte.com                 │
│                                               │
│ sem sessão   [Criar conta]  [Entrar]          │
│ com sessão   [Aceitar convite]                │
└──────────────────────────────────────────────┘
```

Decision log
- 2026-09-29 — Proposta (ADR-002 › fase 1); validada no mesmo dia. As regras já estão no banco: o convite vale 7 dias, só a conta do e-mail convidado, já confirmado, aceita; reenviar troca o link; aceitar de novo o mesmo convite segue para a empresa.
- 2026-09-29 — **Implementada.** Sem nome de quem convidou: "Há um convite para você entrar na {empresa} como {perfil}." O perfil aparece pelo nome (Administrador ou Membro), sem flexão, porque a conta não diz o gênero. "Abrir a {empresa}" (já aceito) aceita de novo, o que só devolve a empresa para quem aceitou. O e-mail do convite sai pela API com o Resend (`server/email.ts`).

---

## Inventário de telas

Legenda: ✓ rN contrato validado · ⧉ placeholder implementado (rota + título, sem conteúdo) · sem marca = não iniciado

```
01   Home — visões escolhidas pela pessoa (PD-067): ritmo, destaque com projeção, cartões e painel por visão; Insights (PD-068).  ✓ r1 ✓ implementada (alta fidelidade)
02   Performance / Explorer (Desempenho = dashboard Marketing, fora do menu · PD-044) — única superfície: preset "Visão geral" → controles; expand inline; `?visao=` (aquisicao · midia); métricas de mídia (PD-049).       ✓ r1 ✓ implementada (alta fidelidade)
02.2 Campaigns — campanhas cross-plataforma: status, gasto, resultado, Δ.
02.3 Campaign Detail — KPIs, tendência, insights, Ad Set / Ad Group → Ads inline, produtos relacionados. ✓ r1 ✓ implementada (alta fidelidade · variantes Meta/Google)
03   Commerce (dashboard E-commerce, fora do menu · PD-065) — mesma mecânica do Explorer (PD-017); Revenue · Orders · AOV · CVR; Product / Category / Channel.   ✓ r2 ⧉ ✓ implementada (média fidelidade)
03.2 Product Detail — venda × tráfego × mídia, funil GA4, campanhas que promovem (se tracking), Ask, Agent.   ✓ r2 ⧉ ✓ implementada (média fidelidade)
04   Intelligence Feed (Achados: fora do menu, "ver todos" do Início · PD-044) — PRECISA DE AÇÃO · PARA SABER · OPORTUNIDADES; filtros; resolvidos.   ✓ r2 ⧉ ✓ implementada (mockup)
04.1 Insight Detail — DETECÇÃO · DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO · ações · histórico.        ✓ r2 ⧉ ✓ implementada (alta fidelidade · Action Preview como camada)
04.2 Action Preview — camada (Dialog) sobre 04.1: estado atual → proposta → impacto → confirmar → registro. ✓ implementada como mock
05   Ask AI — side panel contextual em toda tela + estado expanded; chips de contexto; padrão de evidência.  ✎ r3 ⧉ Sheet placeholder (Ask AI · Context — · input) ✓ implementada (mockup · painel não-modal + expanded)
06   Marketing OS (PD-044 · PD-058) — catálogo do PRD (21 agentes) em cartões + agente selecionado (Entrada → Processo → Saída) · conversas recentes · créditos; invocação principal segue contextual (PD-018). ⧉ ✓ implementada (média fidelidade)
06.1 Conversa com o agente — chat puro (AI Elements · ADR-001): pergunta o que falta → fontes → entrega → ação com confirmação → refinar / salvar / exportar / duplicar. ✓ implementada (média fidelidade · /agents/:agentId)
07   Goals — metas do mês por empresa · conta · canal; régua; projeção nas cumulativas (PD-054); criar / editar. ⧉ ✓ implementada (baixa profundidade)
08   Reports — relatórios e resumos da IA (PD-066), agendados e salvos, modelos, período, e-mail · WhatsApp · no aplicativo. ⧉ ✓ implementada (baixa profundidade · Setup/View como Dialog)
08.1 Report Setup — escopo · seções · agenda · destinatários · marca.
08.2 Report View — web · PDF · link · enviar · Ask AI "interprete".
09   Formações (item do menu · PD-044) — catálogo em cards: busca, categorias, continuar, destaque, certificados, progresso por categoria. ⧉ (rota /learn) ✓ implementada (mock · PD-035)
09.1 Formação — módulos, aulas, materiais, progresso, certificado. ✓ implementada (mock · /learn/:courseId · PD-035)
09.2 Aula — player, sobre, materiais, anotações, próxima aula. ✓ implementada (mock · /learn/:courseId/:lessonId · PD-035)
09.3 Validação do certificado — certificado válido ou não encontrado, fora da shell. ✓ implementada (mock · /certificados/:codigo · PD-035)
10   Processos (PD-072) — galeria de documentos para baixar: busca, categoria, arquivos de verdade. ✓ implementada (/processes)
10.1 Playbook — removida (PD-072); /playbooks/:id → /processes?item=
11   Onboarding — company → contexto mínimo → conectar (Growth · Commerce) → metas; progressivo, pulável. ✓ implementada (baixa profundidade · /onboarding)
12   Settings (menu: Administração › Configurações · PD-044) — espaço de trabalho e empresas, contexto, usuários e perfis com convites, notificações, IA externa, plano (PD-053), créditos de IA com consumo, histórico e compra (PD-057), dados de exemplo com simular falha (PD-055) e simular saldo. ⧉ ✓ implementada (baixa profundidade)
12.1 Connections → virou SCREEN 14 · 12.2 Company Context · 12.3 Notifications · 12.4 External AI
13   Rotinas — absorvida por 08 como "Resumo da IA" (PD-066); /routines → /reports
14   Integrações (menu: Administração › Integrações) — fontes de dado: status, conta, último sync, conectar em 3 passos com escolha de conta, trocar conta, desconectar, filtro por categoria (PD-043). ✓ implementada (baixa profundidade · /integrations)
15   Notificações (sino no header) — achados, leituras de rotina, relatórios prontos, erro de integração (PD-037), saldo de créditos baixo ou esgotado (PD-057). ✓ implementada (popover · sem rota)
16   Dashboards (menu: Inteligência › Dashboards) — predefinidos com "para quem", personalizados, criar, compartilhar (PD-070). ✓ implementada (/dashboards)
16.1 Dashboard — peças da biblioteca · Compartilhar · Enviar como relatório. ✓ implementada (/dashboards/:dashboardId)
16.2 Criar dashboard — conversa (AI Elements) → prévia → salvar, 5 créditos. ✓ implementada (/dashboards/novo)
16.3 Dashboard compartilhado — fora da shell, só leitura. ✓ implementada (/compartilhado/:token)
17   Áreas em breve (menu: Análise competitiva · Monitor de GEO · PD-065) — o que vem e o que usar hoje. ✓ implementada (em breve · /competitors · /geo)
19   Serviços (PD-073) — catálogo de agência e consultoria com Solicitar e pedidos. ✓ implementada (/services)
20   Entrar — e-mail e senha; fora da shell (ADR-002). ✓ validado ✓ implementada 2026-09-29 (/entrar)
20.1 Criar conta — nome, e-mail, senha e aceite dos termos → confirmar o e-mail. ✓ validado ✓ implementada 2026-09-29 (/criar-conta)
20.2 Recuperar senha — link por e-mail → nova senha. ✓ validado ✓ implementada 2026-09-29 (/recuperar-senha · /nova-senha)
20.3 Aceitar convite — empresa, quem convidou e perfil → criar conta, entrar ou aceitar. ✓ validado ✓ implementada 2026-09-29 (/convite/:token)
──   Fora do menu: Desempenho (02) · E-commerce (03) · Achados (04) · Dashboard (16.1) · Criar dashboard (16.2) · Compartilhado (16.3).
──   Fora da shell: Validação do certificado (09.3) · Compartilhado (16.3) · Contas (20 · 20.1 · 20.2 · 20.3).
```
