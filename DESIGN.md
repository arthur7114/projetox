---
name: The Growth
description: Command center de growth e loja — navy calmo, cobalto só onde há sinal.
colors:
  the-growth-navy: "#023759"
  logo-black: "#000000"
  cobalt-signal: "#2563eb"
  aqua-teal: "#06b6d4"
  cloud: "#f1f5f9"
  slate-quiet: "#94a3b8"
  ink-muted: "#5b6b85"
  hairline: "#e2e8f0"
  cobalt-mist: "#eaf1fb"
  paper: "#ffffff"
  alert-red: "#dc2626"
  sky-soft: "#7dd3fc"
typography:
  display:
    fontFamily: "Sora Variable, Inter Variable, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Sora Variable, Inter Variable, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.025em"
  kpi:
    fontFamily: "Sora Variable, Inter Variable, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.025em"
    fontFeature: "tnum"
  body:
    fontFamily: "Inter Variable, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Inter Variable, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0.05em"
rounded:
  sm: "6px"
  md: "8px"
  lg: "10px"
  xl: "14px"
  pill: "18px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  2xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.cobalt-signal}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
    height: "28px"
  button-outline:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.the-growth-navy}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
    height: "28px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.the-growth-navy}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
    height: "28px"
  input:
    backgroundColor: "{colors.cloud}"
    textColor: "{colors.the-growth-navy}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
    height: "32px"
  badge-outline:
    backgroundColor: "transparent"
    textColor: "{colors.the-growth-navy}"
    rounded: "{rounded.pill}"
    padding: "2px 8px"
    height: "20px"
  sidebar:
    backgroundColor: "{colors.the-growth-navy}"
    textColor: "#c7d2e3"
    width: "256px"
  sidebar-item-active:
    backgroundColor: "rgb(255 255 255 / 0.08)"
    textColor: "{colors.paper}"
    rounded: "{rounded.xl}"
    padding: "8px 12px"
---

# Design System: The Growth

## Overview

**Creative North Star: "A Sala de Comando Tranquila"**

Um cockpit de decisão para quem gere growth todo dia: o sidebar navy ancora a sala, o conteúdo é papel branco com hairlines, e o cobalto aparece apenas onde há sinal — ação primária, série atual do gráfico, ícone da IA. A marca (The Growth · PD-045) são três barras que sobem: no logotipo do topo da sidebar e no símbolo. Nada pisca, nada grita; a densidade é analítica (tabelas, faixas de KPI, linhas de evidência) mas o respiro entre blocos deixa o olho encontrar primário, secundário e grupos em um squint test.

A IA nunca é robô. Ela aparece como texto estruturado (DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO), como linha de gráfico, como um ponto. A tipografia faz o trabalho de personalidade: Sora em títulos e números grandes dá voz contemporânea e confiante; Inter carrega a interface sem chamar atenção.

Rejeições confirmadas (brand guideline): foguetes, robôs, neon exagerado, composição poluída, estética de agência.

**Key Characteristics:**
- Navy como ancoragem lateral; papel branco como superfície de trabalho.
- Cobalto = sinal de ação/atual; semântica de dado (emerald · amber · red) fora da paleta de marca.
- Canvas Cloud em toda a aplicação e o conteúdo em cartões brancos elevados (PD-024); dentro do cartão a superfície é contínua (hairline, sem moldura por célula). Navy marca o cartão de destaque.
- Densidade analítica com rhythm claro: grupos apertados, seções separadas por hairline + 24–32px.
- Rótulos uppercase de 11px marcam camadas de evidência e domínios (COMMERCE · GROWTH).

## Colors

Uma paleta de dois azuis e neutros frios; o cobalto é raro por escolha.

### Primary
- **Cobalt Signal** (#2563EB, herdado da marca anterior): botão primário, foco sobre papel (outline 2px + ring), série "atual" nos charts, ícone Sparkles do Ask AI. É o único azul que pede clique.
- **The Growth Navy** (#023759, o do símbolo da marca real · PD-045): sidebar, texto principal (`--foreground`), cartões navy, série de meta/ênfase. 12,4:1 com branco. Antes `#0A1F44` (Growth Co.).
- **Preto do logotipo** (#000000, `--brand-black`): só nas letras do logotipo sobre papel. Nunca em texto de interface.

### Secondary
- **Aqua Teal** (#06B6D4): terceira série de gráfico e destaques pontuais de "movimento". Nunca como texto.

### Neutral
- **Paper** (#FFFFFF): fundo e cards.
- **Cloud** (#F1F5F9): superfícies de apoio (`--muted`, `--secondary`), fundo de inputs, tabs e blocos de recomendação/agente.
- **Cobalt Mist** (#EAF1FB): hover/accent em menus.
- **Hairline** (#E2E8F0): bordas e divisores.
- **Ink Muted** (#5B6B85): texto secundário e rótulos (4.9:1 sobre papel).
- **Slate Quiet** (#94A3B8): scrollbar, marcas terciárias, ponto de estado "parado". Nunca texto — e desde 2026-09-22 também não é série de gráfico: a linha tracejada do período anterior media 2,56:1 sobre papel e passou para `ink-muted` (`--chart-2`).
- **Sky Soft** (#7DD3FC): quarta série de gráfico.
- **Alert Red** (#DC2626): destrutivo e "abaixo da meta".

### Named Rules
**The Blue Is Signal Rule.** Cobalto só em elementos acionáveis ou na série atual. Se algo é cobalto e não pede ação nem é "agora", está errado. O seletor de métrica do gráfico é cobalto porque a métrica escolhida *é* a série atual; a área sob a linha é o mesmo cobalto a 18%.
**The Data Semantics Rule.** Bom/risco/ruim = emerald-700 / amber-600 / red. (amber-500 dava 1,95:1 contra o trilho e foi corrigido na critique 07.) Azul nunca significa bom nem ruim.
**The Slate Never Speaks Rule.** #94A3B8 não passa 4.5:1 sobre papel; use `ink-muted` para qualquer texto.

## Typography

**Display Font:** Sora Variable (fallback Inter Variable, sans-serif)
**Body Font:** Inter Variable (sans-serif)
**Mono:** apenas para SKU, ids e paths (`font-mono`), nunca como costume.

**Character:** Sora geométrica e confiante nos títulos e números; Inter neutra e legível no resto. Ambas via fontsource, sem CDN.

### Hierarchy
- **Display / h1** (Sora 600, 1.875rem, tracking -0.02em): título da tela. Um por tela, sem subtítulo explicando a tela.
- **Headline / h2** (600, 1.125rem): seções com ênfase (Needs attention).
- **Title / h2** (Sora 600, 1rem, navy): título de cartão e de seção (Panel). `h1–h3` e `[data-slot="card-title"]` herdam Sora por regra global.
- **KPI** (Sora 600, 1.5rem, tabular-nums, nowrap): valores em faixas de KPI. Variante 1.25rem em rails.
- **Body** (400, 0.875rem, line-height 1.5): texto, tabelas. Medida máx. 60–75ch em parágrafos.
- **Label** (500, 0.6875rem, tracking 0.05em, UPPERCASE, `ink-muted`): só em dois lugares — cabeçalho de coluna e rótulo das camadas na grade de evidência de largura cheia (DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO). Nunca acima de um título (PD-046).

### Named Rules
**The Evidence Rule.** Toda leitura de IA separa as camadas (PD-016). Em largura cheia (detalhe do achado, resultado do agente) é um grid rótulo (6.5rem) + texto, rótulo uppercase 11px; em espaço compacto (Início, painéis laterais, Perguntar à IA) é prefixo em linha, "dado: …", em `ink-muted` 500. Sem parágrafos livres.

## Layout

Shell fixo: sidebar 256px (colapsa para 48px em ícones) + header 56px + `main` com padding 24px. O conteúdo vive em um container `max-w-6xl` (1152px) centrado — na prática, largura total a 1440px; o onboarding usa `max-w-3xl`.

Rhythm: seções separadas por `gap` de 24px e hairline entre blocos principais; dentro de um bloco, `gap` de 4–12px. Faixas de KPI em grid de 3–6 colunas com `gap` 24px; tabelas sem moldura (superfície contínua, linhas divididas por hairline). Toolbars em uma linha que quebra em duas quando o painel Ask AI (360px, fixo à direita) reduz o conteúdo. O Início é grid de 12 colunas com `gap` 16px: cartão de destaque 5/12 + metas 7/12 (2×2, uma coluna abaixo de `sm`), depois ação + oportunidades 7/12 e O que mudou 5/12; tudo empilha abaixo de `lg`. Sem scroll horizontal a partir de 1024px.

## Elevation & Depth

Um regime só (PD-024, decisão do usuário em 2026-09-21): canvas Cloud (`bg-muted/70`, aplicado pelo shell) e **cartões brancos elevados** — `shadow-sm` + `ring-1 ring-foreground/5`, raio 24px (Card do Rhea) — como unidade de leitura em toda tela: faixa de KPI, gráfico, tabela, lista, formulário, rail. Toolbars e barras de filtro são barras brancas (`rounded-2xl`, mesma sombra); abas e sub-navs sobre o canvas são brancas com item ativo navy. **Navy** é o cartão de destaque: Receita no Início, Recomendação no detalhe do achado. Dentro do cartão a superfície continua contínua: linhas por hairline, header de tabela em Cloud/40, sem moldura por célula e nunca cartão dentro de cartão. Sombra real aparece em popover, dropdown, dialog e no painel Ask AI (`shadow-xl`).

### Shadow Vocabulary
- **Card rest** (`box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05)`): cards de lista (Feed).
- **Painel** (`shadow-sm` + `ring-1 ring-foreground/5`, sobre Cloud): cartões do Início.
- **Overlay** (`box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)`): painel Ask AI, dialogs, menus.

### Named Rules
**The One Card Deep Rule.** O cartão é a unidade de leitura e a elevação é hierarquia, não overlay: um nível só. Dentro do cartão nada tem sombra nem moldura — tabela, lista e formulário seguem contínuos por hairline. Cartão dentro de cartão é erro; um bloco interno se distingue por Cloud (fundo) ou por tracejado (vazio), nunca por outra elevação.

## Shapes

Forma Rhea: controles em pílula (raio 18px em alturas de 28–32px: botões, inputs, badges, tabs); containers com cantos de 10–14px (`--radius` 0.625rem; **cards em 14px** por regra global sobre `[data-slot="card"]` — os 24px do Rhea liam como template; itens do sidebar `rounded-xl`); marca em quadrado de cantos 7px com o ponto circular. Bordas de 1px em `hairline`; nunca `border-left` colorido como decoração. Linhas de tabela sem raio (superfície contínua).

## Components

### Buttons
- **Shape:** pílula (18px) · altura 28px (`sm`) padrão nas telas, 32px em formulários, 24px (`xs`) em tabelas.
- **Primary:** Cobalt Signal com texto branco; hover reduz para 80% de opacidade; uma ação primária por bloco. **Desabilitado** = Cloud + `ink-muted` (regra global; a opacidade 50% do Rhea dava 2,14:1). **Destrutivo** = vermelho sólido + branco (o vermelho a 10% dava 4,1:1). Estado ocupado ("Gerando…") mantém a cor plena com spinner e `aria-busy`.
- **Outline:** papel com hairline, hover Cloud — ações secundárias (Report, Ask AI sobre…).
- **Ghost:** transparente, hover Cloud — ações em tabelas e cabeçalhos.
- **Focus:** outline 2px cobalto sólido com `outline-offset` 2px (regra global em `globals.css`, fora de `@layer`), sobre o `ring-3` cobalto a 30% do Rhea. O outline é o indicador que responde por WCAG 2.4.11: 5,17:1 no papel. **Sobre navy** (sidebar e cartões `bg-brand-navy`) o outline e o ring são **brancos** (`--sidebar-ring`, 12,4:1): o cobalto dá 2,4:1 contra o navy da marca real. **Active:** `translate-y-px`.
- **Ícones:** Lucide 16px (`data-icon="inline-start|inline-end"`), Sparkles em cobalto quando é IA.
- **Link com cara de botão:** `<Link className={cn(buttonVariants({ variant, size }))}>`, que continua link para o leitor de tela. Sempre dentro de `cn()`: a base do Rhea traz `border-transparent` e o `outline` só fica com a borda depois do merge das classes (sem ele o link outline perde a borda). Nunca `Button` com `nativeButton={false}` e `render={<Link />}`: o Base UI põe `role="button"` no `<a>` e a navegação é anunciada como botão (polish de 2026-09-24, 32 casos).

### Chips / Badges
- **Style:** pílula 20px de altura, texto 12px médio; `outline` (hairline + navy) para status e contexto; `secondary` (Cloud) para desligado/neutro; `destructive` suave (vermelho a 10%) para erro.
- **Context chips (Ask AI):** outline, 11px, `gap` 4px, sob o rótulo "Contexto" (12px, caixa de frase). Uma linha: empresa · tela · período · primeiro detalhe, e o resto em "+N" (botão de texto que abre "Mostrar menos").
- **Conversa do Perguntar à IA (ADR-001):** AI Elements no painel de 360px: pergunta em bolha Cloud à direita; resposta sem bolha, na largura toda, com `AnswerBlocks` (evidência · KPIs · tabela · ações); acima dela o registro recolhido "🔍 Consultou Meta Ads, comparação de períodos e metas" (Task, 12px `ink-muted`) e, enquanto responde, o status em Shimmer ("Consultando Meta Ads…"); abaixo, na linha das fontes, "1 fonte consultada ▾" (com o link de onde conferir) à esquerda e Copiar + Útil / Não útil (`AnswerFeedback`) à direita. Sugestões iniciais em pílulas que quebram linha; próximas perguntas em faixa horizontal acima do campo. Campo = PromptInput `rounded-xl` com "Enter envia; Shift+Enter quebra a linha".

### Cards / Containers
- **Corner:** 14px (`--radius-xl`) em todo cartão (decisão do usuário, 2026-09-21).
- **Background:** papel; blocos de recomendação/agente e placeholders em Cloud; cartão de destaque do Início em Navy com texto branco e Δ em emerald-300.
- **Shadow:** `shadow-xs` em listas, `shadow-sm` + ring no painel; ver Elevation.
- **Border:** hairline 1px.
- **Padding:** 16px; itens de lista 12–16px vertical.

### Inputs / Fields
- **Style:** pílula 32px, fundo `input/50` (Cloud), sem borda visível em repouso, placeholder `ink-muted`.
- **Focus:** borda cobalto + `ring-3` cobalto a 30%, com o mesmo outline 2px sólido de todos os focáveis.
- **Disabled:** 50% opacidade, sem pointer.

### Tables
- **Style:** dentro de um cartão do painel (`DataTable`): header 36px em `ink-muted` 12px sobre Cloud/40; linhas 36px divididas por hairline; números `tabular-nums` alinhados à direita; totais em tfoot com fundo Cloud/50; primeira coluna fixa na rolagem horizontal.
- **Celular (< `sm`):** a `DataTable` vira lista de duas linhas — nome + estado na primeira, métricas numa linha corrida na segunda ("Investimento R$ 12.000 · Conversões 180 · CPL R$ 67", rótulo 12px `ink-muted` + valor 14px), total no rodapé em Cloud/50. Nunca rolagem horizontal escondendo a coluna que motivou a visita, nem bloco de 210px por linha.
- **Status:** `StatusBadge` — o estado normal (Ativa · Ativo) é texto 14px `ink-muted`, sem pílula; a exceção é pílula outline com ponto: cobalto (Em aprendizado · Sincronizando), slate (Pausada · Inativo · Desconectada), vermelho (Esgotado · Erro · Autorização expirada). Estado operacional, não semântica de meta; o texto sempre acompanha.
- **Interação:** linha expansível (chevron + `aria-label="Expandir …"`), ícone de sort só no hover/ativo, ⚠ vermelho com tooltip para itens em alerta.

### Navigation
- **Sidebar:** Navy, texto #C7D2E3, item 40px `rounded-xl`; ativo = branco sobre `white/8`, hover idem; ícones Lucide 16px; colapsa para ícones com tooltip. Footer: só o bloco do usuário (iniciais em `white/10`). **Menu da PD-065**, um `SidebarMenu` só: raiz com ícone (Início · Análise competitiva · Monitor de GEO · Marketing OS · Formações · Processos · Serviços) e dois pais de submenu no mesmo nível e com o mesmo desenho de item — **Inteligência** (Dashboards · Relatórios · Metas) · **Administração** (Integrações · Configurações). O pai é botão (Collapsible do shadcn) com chevron à direita que gira 90° aberto; os filhos são `SidebarMenuSub` sem ícone, recuados com a hairline à esquerda do Rhea (o ○ do print). Tudo aberto por padrão; fechado, o pai acende quando a pessoa está num filho. Item em breve leva "em breve" 11px à direita em `sidebar-foreground/70`. No rail de ícones o pai abre um DropdownMenu ao lado (rótulo + filhos). Rota fora do menu acende o dono (Desempenho · E-commerce · Dashboard → Dashboards · Achados → Início · configuração inicial → Configurações). No celular a folha fecha ao escolher um destino.
- **Caminho de volta** (tela fora do menu · PD-044 · PD-046): o breadcrumb dos detalhes — 12px `ink-muted`, `ChevronRight` 12px entre os níveis, página atual em foreground com `aria-current` —, ex.: "Dashboards › Desempenho", "Início › Achados". O nome do grupo do menu não vai para o subtítulo.
- **Header:** 56px, papel, hairline inferior, fora do `<main>` (landmark `banner`); Company ▾ · Período ▾ · Comparação ▾ como botões ghost; separadores de 16px; **Perguntar à IA** outline à direita (secondary quando aberto), `aria-keyshortcuts="/"`. À esquerda dele, o **sino** (PD-037): ghost `icon-sm`, contagem de não lidas em pílula Cobalt 16px (`9+` acima de nove), nome acessível "Notificações, N não lidas"; abre popover de 24rem (`p-0`) com cabeçalho (título · "N não lidas" · "Marcar todas como lidas"), lista rolável de linhas-link (ícone do tipo — Sparkles, CalendarClock, FileText, Plug; alta severidade em destructive —, título 14px semibold (Inter) com a data 12px à direita na mesma linha, detalhe 12px em duas linhas, ponto Cobalt = não lida; o tipo fica no ícone e no nome acessível, sem rótulo em caixa alta acima do título) e rodapé com o link "Ajustar notificações". Os dois nunca saem do header, nem a 390px.
- **Seletor de empresa** (PD-041): o Company ▾ é um DropdownMenu com grupo "Empresas do espaço de trabalho" — uma linha-rádio por empresa, sem ícone (era o mesmo em todas), nome 14px medium, segmento 12px muted e o resumo 12px ("N precisam de ação · M metas fora", em foreground quando há ação, muted quando não), check à direita na ativa — separador e "Gerenciar empresas" (Settings2). Largura `min(20rem, 100vw − 1.5rem)`; o gatilho trunca em 14rem. Abaixo de `md` os separadores do header saem para o nome mais longo ("Clínica Aurora") caber a 390px.
- **Empresa sem loja** (PD-040 · PD-046): E-commerce vira um estado vazio sem moldura e sem ícone em quadrado (título 16px semibold, texto em `max-w-prose`, Ver Desempenho primário + Conectar loja outline); Integrações mostra uma linha "Loja · nenhuma conectada" com o menu "Conectar loja"; Dashboards põe o E-commerce na linha "Também". No detalhe da campanha, **Página de destino (GA4)** repete o desenho do funil do produto em três etapas (hairline em cima, destructive na etapa destacada) com a linha de dispositivo e "Analisar a página" outline. Detecção sem série troca o mini gráfico por uma caixa tracejada de 112px com a frase do porquê.
- **Teclado (PD-025):** "Pular para o conteúdo" é o primeiro focável (sr-only até receber foco, então cartão flutuante no canto). `Ctrl/Cmd+K` abre a paleta (`Command` do Rhea, título "Ir para"); `/` foca a pergunta do Ask; `g` + letra navega, com a letra mostrada como atalho na paleta. Nenhum atalho de uma tecla fora do acorde `g` e do `/` (PD-032: o `keydown` de tema do template trocava o modo escuro na tecla "d" e quebrava o `g d`). Letras (menu da PD-065): i Início · d Dashboards · r Relatórios · m Metas · e E-commerce · a Marketing OS · f Formações · b Processos · s Serviços · t Integrações · c Configurações · n Achados. Na paleta, o subitem mostra o pai em muted ("Dashboards · Inteligência"); Desempenho, E-commerce e Achados entram como destinos fora do menu; área em breve não entra nem tem letra.
- **Tabs e sub-navs:** **abas sublinhadas** (decisão do usuário, 2026-09-22 — a pílula branca com item navy incomodava): texto 14px `muted-foreground`, hover navy, item ativo navy 500 com sublinhado cobalto de 2px colado numa hairline que corre sob a faixa toda; sem fundo, sem caixa. Regra global em `globals.css` para `[data-slot="tabs-list"]`/`[data-slot="tabs-trigger"]` (reaproveita o `after:` do Rhea) e `SUBNAV_ITEM` / `SUBNAV_ACTIVE` para as sub-navs dos Explorers, as visões do Início e os filtros de Integrações — um desenho só. Inativa 400, ativa 500. **Uma linha só**: abaixo de `sm` a faixa rola na horizontal (`scroll-snap`, sem barra) com esmaecimento de 32px na borda direita e padding para o último item — quebrar linha afastava o sublinhado da hairline (29–90px).

### KPI Card (assinatura · faixas de Desempenho, E-commerce e detalhes)
Cartão `size="sm"`: rótulo 14px `ink-muted` que quebra em vez de truncar; valor Sora 26px (20px em container < 176px); Δ 12px colorido + status (`GoalStatusPill`: Goal Mark + rótulo de `goalStatusLabel` na cor do status, sem fundo) + alvo em `ink-muted`. Sem ícone: o ícone-em-quadrado por métrica era a assinatura de template que a revisão de 2026-09-21 removeu. Com `to`, o cartão inteiro é link e revela a seta no hover. A faixa é um grid 2 → 3 → N colunas por container query, `gap` 16px; em Desempenho, acima de 6 métricas, duas linhas equilibradas (9 = 5 + 4 · PD-049). **A meta vem de Metas** (`lib/kpi-goal.ts`), a mesma do Início, com leitura por ritmo nas métricas que acumulam: conta inteira → metas da empresa; uma plataforma → as metas dela; outro recorte (status, atenção) ou campanha → nota única sob a faixa, sem "Definir meta" em cada cartão. Sem meta, o link é "Definir meta", só onde Metas oferece meta (impressões, cliques e custo por clique não têm).

### Chart Card (assinatura · Explorers e detalhes)
Cartão com a linha de controle (métrica selecionada em pílula Cobalt Mist + texto cobalto — o botão ativo é a própria série atual — e legenda) e o gráfico: série atual cobalto com área em gradiente 18%→0, série anterior slate tracejada, meta navy pontilhada. Altura 240px; no detalhe (`className="h-full"`) o cartão acompanha a altura do rail de Inteligência ao lado.

### Metric Card (assinatura · Início)
Cartão branco: rótulo 14px `ink-muted`; valor Sora 28px (24px em container < 320px); Δ 12px colorido + "vs período anterior"; linha de meta = status (Goal Mark + rótulo de Metas na cor) + **distância ao alvo com sinal e unidade** + alvo ("✓ no alvo · +0,3x · meta 4,0x"); nas métricas que acumulam no mês a distância dá lugar à **projeção** ("projeção R$ 66.300 · orçamento R$ 45.000", PD-054). **Goal Ring** 56px à direita (PD-047): trilho `stroke-border`, arco na cor do status que mede **valor ÷ alvo em toda métrica** (projeção ÷ alvo nas cumulativas), do topo no sentido horário; a volta completa é o alvo, marcado por um traço no topo; acima do alvo o anel fica cheio e o excedente corre numa segunda volta mais escura (até +100%). **Marca do status no centro** (nunca um "%"). O anel antigo enchia por "progresso" (alvo ÷ atual em custo): cheio era "ótimo" no ROAS e "estourou" no Investimento. Cartão inteiro é link; hover eleva para `shadow-md` e revela a seta.

### Hero Card (assinatura · Início)
Cartão Navy, `--card-spacing` 24px: ícone em `white/10`, rótulo `white/70`, valor Sora 36px, Δ com tom por direção (emerald-300 · red-300 · `white/80` neutro), número secundário à direita (pedidos · ROAS · CPL conforme a visão), linha "90% da meta de R$ 200.000 · dia 19 de 30" (em custo, "93% do orçamento de R$ 45.000") e área acumulada em Aqua com gradiente 45%→0 e linha de meta `white/35` tracejada, sem eixos. A métrica vem da visão do Início (PD-029); sem meta, a linha diz "Dia 19 de 30 · Definir meta" (link estendido para Metas) e a referência tracejada some. O gráfico não é focável (`accessibilityLayer={false}`): a descrição vive no `sr-only`.

### Evidence Line (assinatura)
Duas formas (PD-016 · PD-046). **Largura cheia** (detalhe do achado, resultado do agente): grid `6.5rem + 1fr`, rótulo uppercase 11px (DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO) + texto 14px; a régua não encolhe (em 5,5rem "RECOMENDAÇÃO", 97px, invadia o vão). **`compact`** (Início, painéis laterais, Perguntar à IA): uma frase 13px com o prefixo em linha, "dado:" · "interpretação:" · "hipótese:" · "recomendação:" em `ink-muted` 500 — a grade espremia o texto numa coluna de ~190px e punha 11 rótulos em caixa alta num só cartão. `strong` deixa o DADO em peso 500.

### Goal Mark (assinatura)
Marca de status de meta em faixas de KPI: `Check` emerald-600 (on-track) · `Circle` cheio amber-600 (at-risk) · `X` destructive (below) · `Minus` ink-muted (sem meta). Mesmo contrato da `SeverityMark`: a forma muda junto com a cor. Sozinha, `role="img"` com o rótulo de `goalStatusLabel` como nome acessível; ao lado do rótulo visível (`GoalStatusPill`) é decorativa — quem ouve recebe as mesmas palavras que aparecem.

### Goal Ruler (assinatura · Metas)
Régua de 96×6px (`bg-muted`, pílula): o traço vertical `foreground/70` marca o alvo a 2/3 do trilho e a barra mostra o valor **na mesma escala para toda métrica** (valor ÷ alvo, a mesma leitura do Goal Ring · PD-047; nas métricas que acumulam, **projeção ÷ alvo**, com "+R$ 21.300 na projeção" ao lado), na cor do status; o que passa do alvo fica à direita do traço (até 1,5×). Ao lado, a distância com sinal e unidade ("+R$ 15.000"). Nome acessível "R$ 24.000 de R$ 9.000". A barra anterior enchia por progresso (alvo ÷ valor em custo): um orçamento 2,7× acima do previsto aparecia 37% cheio, e um abaixo do ritmo, cheio.

### Recommendation Card (assinatura · detalhe do achado)
Cartão Navy com título quieto em `white/70` + Sparkles em Aqua, recomendação em Sora 18px branco (sem repetir a evidência: o título já diz "apoiada na evidência acima"); **uma primária** derivada da regra (custo → ajuste; hipótese → agente; senão Investigar) em botão branco, "Perguntar à IA" em `white/10` com borda `white/20`, o resto em "⋯ Mais"; a triagem é o menu "Status: … ▾" alinhado à direita. É a única IA "falando" na tela e por isso ganha o mesmo destaque do cartão da Receita.

### Status Note (assinatura · confirmação de ação)
Uma variante (PD-046): mora **dentro do cabeçalho da tela** (`<header className="relative …">`) e flutua logo abaixo dele, alinhada à direita, sobre o conteúdo (`absolute top-full`, `shadow-md` + ring, `rounded-xl`, papel). Não ocupa altura: aparecer e sumir não desloca a página (o clique seguinte caía em outra linha) e a lista não começa com a faixa vazia de 84px que o espaço reservado criava. `role="status" aria-live="polite"` sempre montado. Com mensagem, entra por opacidade com ✓ emerald-700 e o texto da ação por 4 s ("Rotina criada. Primeira execução 22 Set · 07:30."); com "Desfazer" (ghost `xs` + Undo2) fica 8 s; a ação pode ser outra quando não há o que desfazer ("Ver resultado" no resumo da IA, com ícone próprio, sem devolver o foco ao botão de criar). O mesmo texto que o leitor de tela recebe é o que quem vê recebe — sem toast (não decidido). A linha que a ação criou (ex.: nova execução no Histórico) ganha `bg-accent` (Cobalt Mist) que esmaece em 1 s.

### Source Gap (assinatura · fonte fora do ar · PD-030)
Faixa tracejada (`border-dashed border-brand-slate/60`, fundo `card/60`, `role="status"`) com ícone Plug, "**Shopify desconectada.** Os dados abaixo param em 19 Set e não atualizam até reconectar." e botão outline `xs` "Conectar Shopify" → o conectar da fonte (`/integrations?conectar=shopify` · PD-043). No Início, o cartão de meta dependente vira o mesmo tracejado (rótulo, "Shopify desconectada", "sem dado novo desde 19 Set", link Conectar) e o hero navy troca número e gráfico por título + frase + botão outline branco. O título diz o estado (`lib/sources.ts › gapTitle`): desconectada · com erro de sincronização · com autorização expirada · **sincronizando** — neste último a frase é "Importando o histórico da conta. Os números chegam ao fim da sincronização." (na faixa: "Os dados abaixo são da conta anterior, até 19 Set…") e o botão vira "Ver Integrações", porque não há o que conectar. Com erro de sincronização a frase diz a próxima tentativa ("Os dados abaixo param em 19 set. Nova tentativa às 08:10." · PD-055). Nada renderiza com as fontes ativas. Tracejado = "falta algo aqui", nunca decoração (One Card Deep Rule).

### Diálogo de conectar (assinatura · PD-043)
Dialog `sm:max-w-lg` do Rhea. Título "Conectar Meta Ads" (Reconectar · "Trocar conta de Meta Ads" · no fim "Meta Ads conectada" / "Meta Ads sincronizando"); sob o título, os três passos em linha 12px — número tabular, atual em foreground medium, feito com ✓ (e "Concluído:" para leitor de tela). ① "The Growth pede à Meta acesso para ler:" + lista com marcador + **uma** garantia, "Nada é publicado, pausado ou alterado no Meta Ads"; primária "Continuar com a Meta". ② "Escolha a conta de anúncios da Norte." + RadioGroup do shadcn dentro de um contêiner `rounded-xl border` com linhas divididas: rádio · nome 14px medium (+ "· atual" muted) · detalhe 12px muted; conta que não se escolhe tem o rádio desabilitado e o **motivo no lugar do detalhe**, com o nome em muted normal — sem opacidade no texto, para o motivo ser lido. Sem conta disponível: aviso em texto com o que fazer. ③ `role="status"`: ✓ emerald + "<conta> conectada. Dados até 19 set." ou "Importando o histórico de <conta>. Os números aparecem quando terminar."; primária "Concluir". Sem nota de protótipo (PD-046). O foco volta a quem abriu.

### Área em breve (assinatura · PD-044)
`components/domain/soon-area.tsx`: h1 + uma frase em `max-w-prose` que abre com "**Em breve.**" em foreground medium (sem selo ao lado do h1: a sidebar já marca o item); abaixo, direto no canvas (`max-w-3xl`, sem moldura — tracejado é só lacuna de dado), duas seções `Panel flat` com título Sora 16px: **Planejado** (lista com marcador) e **Enquanto isso** (primeiro botão primário, o resto outline). Sem ilustração e sem número inventado.

### Linha de dashboard (assinatura · Dashboards · PD-044 · PD-046)
Um `Panel` "Predefinidos" com uma linha por dashboard; **a linha inteira é o link** (`rounded-xl`, hover Cloud/60, anel de foco inset): nome Sora 16px + o que mostra 14px muted + fontes 12px muted (lacuna da fonte em destructive embaixo) · dois números do próprio dashboard em colunas de largura fixa (valor 14px semibold tabular + rótulo 12px muted: "R$ 42.000 investimento · 4,3x ROAS") · "Abrir" 12px cobalto. Sem ícone em quadrado, sem botão primário por linha. O que não abre fica numa linha 12px muted abaixo do painel: "Também: Vendas (precisa de CRM), Personalizados e Dashboard com IA, em breve" (PRD 2.1 · Q45 A), com o E-commerce e "Conectar loja" antes na empresa sem loja. "Mídia paga" (PD-049) é um predefinido como os outros, com CTR e CPM.

### Action Preview (assinatura · decisão · PD-034)
Diálogo "Prévia: {ação}" de 4 linhas em grade `7rem + 1fr`: **Estado atual** (leitura), **Proposta** (campo), **Investimento** (aritmética exata, peso 500, tabular) e **Efeito estimado** (projeção com faixa + a nota "estimativa da IA pelo histórico" em 12px `ink-muted`). As duas últimas linhas recalculam a cada tecla. A frase de honestidade fica na descrição, **antes** do clique: "Registrar guarda a decisão no histórico do achado. Nada muda em Meta Ads." Nunca misturar medido e estimado na mesma linha.
**Proposta de agente** (`AgentProposalPreview` · PD-058): vinda da conversa do Analista de mídia paga, "Prévia: Mover orçamento entre plataformas" com a origem na descrição ("Proposta do Analista de mídia paga."); **Estado atual** (as duas plataformas no mês), **Mover** (campo com o valor sugerido + "de Meta Ads para Google Ads"), **Proposta** (a divisão depois de mover, conta) e **Efeito estimado** (projeção com a condição "se o ROAS de cada plataforma se mantiver"). Plataforma e valor não quebram linha.

### Period Gap (assinatura · período sem dado · PD-033)
Mesmo desenho do Source Gap, com ícone de calendário: "**Sem dado para Ago 01–31.** Os números abaixo são de Set 01–30." e botão outline `xs` "Voltar para Set 01–30". Não renderiza no período do seed. Com `comparison` (telas que mostram variação: Início · Desempenho · E-commerce · detalhes de campanha e produto), a mesma faixa avisa a comparação sem dado: "**Sem dado do mesmo período de 2025.** Os números abaixo aparecem sem variação." + "Comparar com o período anterior". A **Comparação** do header vale de verdade, via `useComparison()`: "sem comparação" e "vs mesmo período do ano anterior" (sem série no seed) escondem todo Δ, a série anterior e sua legenda, a linha do tooltip e a coluna de variação; "vs período anterior" vira o rótulo ao lado do número. O `PeriodGap` monta em toda tela que imprime um período.

### Row actions (assinatura · CRUD)
Toda entidade que o usuário cria (meta · relatório · rotina) tem no fim da linha um "⋯" (`RowActions`, ghost `icon-sm`, nome acessível "Mais ações: <entidade>") com **Editar · Duplicar · Excluir** (destrutivo, separado por hairline). Editar e Duplicar reabrem o **mesmo diálogo de criação** preenchido — título "Editar meta" / "Duplicar rotina", botão "Salvar"; a cópia nasce "Nome (cópia)". Excluir é **imediato e reversível**: sem diálogo de confirmação, a `StatusNote` diz o que saiu e oferece "Desfazer" por 8 s (o item volta à mesma posição). Confirmação só quando a volta não está a um clique (desconectar uma fonte). Fechar o diálogo devolve o foco ao "⋯" que o abriu; **excluir** devolve o foco ao botão de criar da tela, porque o "⋯" da linha some junto com ela. O estado vive em provider (`GoalsProvider` · `ReportsProvider` · `RoutinesProvider`): sobrevive à navegação.

### Item agendado (assinatura · `ScheduledRow` · relatórios e resumos da IA, em Relatórios)
`components/domain/scheduled-row.tsx` (`ScheduledList` + `ScheduledRow`): o mesmo desenho para relatório agendado e rotina — nome e agenda à esquerda; **Última** e **Próxima** em colunas de largura fixa, com o rótulo como cabeçalho de coluna quando o cartão tem 48rem ou mais (container query) e rótulo 12px na própria linha abaixo disso — a data nunca fica anônima e a linha pausada não empurra as colunas; interruptor rotulado ("Agenda ativa" · "Ativa") com o nome da linha no nome acessível; ação da linha em ghost (Gerar agora · Executar agora) + "⋯". Pausada = interruptor desligado e "—" em Próxima, sem selo e sem repetir "pausada".

### Link estendido
Cartão que é link e tem um link interno ("Definir meta"): o cartão é `relative`, o link principal ocupa o cartão por `after:absolute after:inset-0` e o interno fica em `relative z-10`. Nunca `<a>` dentro de `<a>`. O foco do principal desenha o anel no `after:`.

### Course Card (assinatura · Formações · PD-035)
Cartão `size="sm"` **sem capa** (o bloco Cloud de 80px com a categoria em caixa alta e um ícone era capa falsa · PD-046): título Sora 16px (link estendido para a formação), descrição em 2 linhas, meta "Tráfego Pago · 8 aulas · 2h", "Próxima: …" quando em andamento, e rodapé com progresso **só em formação começada** (barra cobalto + "5 de 8 aulas") ou "✓ Concluída · data" em emerald-700 e o botão **Continuar** (primário, só em andamento) · Começar · Rever (outline) acima do `after:`. O progresso por categoria vai nas abas de categoria ("Tráfego Pago 5/19", só com aula concluída). O destaque do catálogo é o cartão Navy (mesma regra do Início), sem rótulo em caixa alta: botão branco + "Ver conteúdo" em `white/10`, "O que você vai aprender" como título normal, resultados com ✓ Aqua.

### Lesson Player (assinatura · Aula · PD-035)
Palco 16:9 Navy `rounded-xl` com container query e `<video>` real ao fundo (vídeo de exemplo com slides da marca e o terço de baixo livre para os controles); antes do primeiro play, quadro-título no topo ("Aula N", título Sora, instrutor — sem a linha de categoria e módulo em caixa alta), play central em `white/15` com anel `white/25`, legenda em faixa navy/85 e barra de controles sobre degradê navy: Slider do Rhea com trilho `white/25` e faixa Aqua, botões ghost brancos (tocar · ±10 s · tempo tabular · velocidade · legenda · tela cheia). Fim = véu navy/95 com "Aula concluída" como título, "A seguir: …" como texto, o próximo passo em botão branco e "Assistir de novo". Abaixo de `@md` somem instrutor e legenda. O vídeo de exemplo (18 min, oito slides, sem áudio; webm + mp4 em `public/media`) leva a marca The Growth (PD-045): navy da marca, logotipo em negativo, sem rótulo em caixa alta nem "vídeo de demonstração". Focável (`role="group"`, `aria-roledescription="player de vídeo"`) com atalhos Espaço/K · J/L/←/→ · C · F.

### Documento (assinatura · Processos · PD-072)
Galeria (`/processes`) em grade de cartões `size="sm"` (1 · 2 · 3 colunas): título Sora 16px, para que serve em 14px muted (2 linhas), linha de meta 12px "{categoria} · {FORMATO} · {tamanho}", e embaixo **Baixar** (outline `sm` com Download; é `<a download>` para o arquivo em `public/materiais/`) e, quando houver, "Aplicar com {agente}" ghost. Baixado: "✓ Baixado · {FORMATO}, {tamanho}" no lugar da categoria, em emerald-700. Filtro de categoria nas abas sublinhadas do cabeçalho, busca à direita. Sem capa, sem ícone de formato em quadrado, sem pílula. `?item=` rola até o cartão e dá `ring-2 ring-primary` por 2 s.

### Avaliação da resposta (assinatura · Perguntar à IA e Marketing OS · PD-056)
Dois botões ghost `icon-xs` (ThumbsUp · ThumbsDown), nome acessível "Útil" e "Não útil", `aria-pressed`, num grupo "Avaliar esta resposta" (ou "este resultado") na linha de "fontes:", à direita. Marcado = `bg-accent text-primary`, como as alternâncias do Explorador; clicar de novo retira. Sem frase de agradecimento. Acima dela, quando o assunto casa com o catálogo, uma linha 12px "Para aprofundar: {título}" com o link do documento de Processos ou da formação, uma por resposta.

### Item salvo e gráfico do relatório (assinatura · Relatórios · PD-052)
`SavedRow` (`features/reports/components/saved-row.tsx`): o relatório sem agenda na mesma régua de colunas do `ScheduledRow`, sem interruptor e sem "Próxima": nome e o que cobre, "gerado em 2 set" ou "ainda não gerado", Gerar agora (ghost) e "⋯". Na visualização, "Indicadores vs meta" ganha `ReportChart`: área cobalto do acumulado do mês até o dia do dado, linha de meta pontilhada, eixo do mês inteiro (1–30 set) só com rótulos de dia, sem eixo Y nem tooltip, `accessibilityLayer={false}` e descrição `sr-only`.

### Funil da loja (assinatura · E-commerce · PD-051)
`Panel` "Funil da loja" entre o gráfico e a tabela: quatro etapas em grade (2 colunas no celular, 4 a partir de `sm`), cada uma com rótulo 12px muted, valor Sora tabular e a taxa sobre a etapa anterior; hairline no topo de cada etapa, destructive na etapa destacada (a maior queda a partir de −20%, a mesma régua do funil do produto). A meta do painel diz a régua ("Taxa sobre a etapa anterior · …"). Some com o filtro vazio.

### Pessoas e convites (assinatura · Configurações · PD-053)
Uma lista em cartão: linha de contagem ("4 de 5 pessoas do plano, somando as duas empresas") com **Convidar pessoa** primário à direita (no limite, "Solicitar pessoa adicional" outline); cada pessoa com nome ("(você)" muted), e-mail 12px, perfil em `Select` `sm` (texto quieto na própria linha) e "Remover" ghost; convite pendente com "convidado em 21 set", Reenviar e Cancelar. Remover confirma em diálogo e diz se a vaga volta. Sem pílula de perfil.

### Linha de fonte com falha (assinatura · Integrações · PD-055)
Na linha da fonte, a frase da falha toma o lugar do frescor, em foreground ("A Meta Ads pediu nova autorização. Os dados param em 19 set." · "A última sincronização falhou às 07:40. Nova tentativa às 08:10."), com a conta embaixo em muted; o `StatusBadge` da exceção; a ação que resolve é a primária da linha (Reconectar · Tentar agora). Em Configurações › Dados de exemplo, "Simular falha" é uma linha de dois `Select` (fonte · tipo) e um botão outline, no mesmo cartão de Restaurar.

### Aviso de saldo (assinatura · créditos de IA · PD-057)
`CreditsNote` (`components/domain/credits-note.tsx`): faixa sólida `bg-muted/60` com ícone de moedas muted, a frase em duas vozes (o fato em `font-medium`, o resto muted) e **Comprar créditos** outline `xs` à direita, que abre Configurações › Créditos de IA com a compra aberta. Três casos, nesta ordem: esgotado ("Créditos de IA esgotados. A franquia renova em 1 out."), insuficiente para a ação da tela ("Saldo insuficiente. Cada geração custa 5 créditos e restam 3.") e baixo, até 60 ("Saldo baixo: 40 créditos de IA."). Com saldo folgado não renderiza. `compact` (12px, `px-3 py-2`) no painel do Perguntar à IA e sob o botão do agente. Nunca tracejado: tracejado é lacuna de dado. O custo sem aperto é uma linha muted 12px ("Custa 5 créditos. Saldo: 205."), sem faixa.

### Créditos de IA (assinatura · Configurações · PD-057)
Quatro cartões: **Saldo** (rótulo 12px, número Sora 30px tabular, "de 300 créditos" muted, "Saldo baixo" amber ou "Esgotado" destructive só na exceção, Comprar créditos outline que vira primário na exceção, barra de 8px com o trilho de limite visível dos playbooks e a `DL` Franquia · Usados · Ajuste · Comprados); **Consumo** em três colunas (por funcionalidade · por pessoa · por empresa: nome e número tabular à direita, sem barra); **Histórico** em linhas (quando 12px muted · o que em até duas linhas · funcionalidade, empresa e quem em 12px · valor tabular à direita, entrada em `font-medium`, saída muted com sinal de menos tipográfico), 12 e "Mostrar todos"; **Quanto custa** em `DL`, com os agentes numa lista de número à direita. Comprar: diálogo com os pacotes numa lista de rádio em cartão, como a escolha de conta do conectar; o preço fica à direita no rótulo (tabular), o valor por crédito e o saldo novo na nota de 12px, e o botão diz o total ("Comprar 100 créditos por R$ 50"). Real só na compra, na recarga do histórico e em Quanto custa (PD-059).

### Panel (assinatura · genérico)
`components/domain/panel.tsx`: Card com cabeçalho opcional — título Sora 16px navy à esquerda, meta 12px `ink-muted` à direita — e `CardContent`. `flat` mantém o título e tira o cartão: seções secundárias (Oportunidades, Agentes, Regras, Execuções recentes, Histórico, Produtos relacionados, Campanhas que levam a este produto, Planejado · Enquanto isso das áreas em breve) ficam no canvas para a página não virar pilha de caixas iguais. Com título vira `role="region"` nomeado. É o cartão de lista/seção de Achados, Marketing OS, Metas (regras), Relatórios, Formações, Playbooks, Dashboards (Predefinidos), detalhe de campanha e produto.

### Marketing OS · catálogo e conversa (PD-058 · ADR-001)
**Cartão de agente** (`features/agents/agents-screen.tsx`, o mock do site): `rounded-2xl` com hairline, altura mínima 160px, ladrilho do ícone 40px `rounded-xl` Cloud com ícone Lucide navy de linha 1,75 (`AgentIcon`), **um ícone por agente**; nome em Sora 15px `text-balance` e, no pé, categoria e custo em linhas próprias, 13px `ink-muted` (juntos, o "·" sobrava no fim da linha); nas apresentações e nas imagens, em que a categoria repetia o tipo, o problema que o agente resolve (`text-pretty`); sem a fonte de que depende, "Precisa de loja conectada" no lugar do preço. Selecionado = borda cobalto/50 + fundo cobalto/5 + ladrilho navy com ícone branco. ★ cobalto preenchido = favorito · 🔒 = plano · tomada âmbar = fonte que falta. O contêiner da grade e do painel é `overflow-clip` (com `hidden` o painel `sticky` não grudava); ao filtrar, o painel segue o primeiro visível, e lista vazia não tem painel. A partir de `lg` o cartão é um rádio (`RadioGroup` + `RadioGroupItem` escondido num `<label>`, foco no cartão por `has-focus-visible`): setas escolhem, Enter abre a conversa; abaixo de `lg` é um link para a conversa. **Agente selecionado** (`AgentAbout`): nome Sora 24px, categoria na linha de meta, o que faz e o que resolve, e logo abaixo "Conversar com o agente" (primária) e ☆; na conversa o painel se chama "Como trabalha" e não repete o nome do h1; linha do tempo Entrada → Processo → Saída com marcadores 36px `rounded-xl` hairline e fio cobalto/40; entradas como pílulas Cloud, o que ele lê sozinho como pílula de borda cobalto/30 com Layers; saída com chevrons cobalto. **Com pouco espaço** (menos de 24rem na lista, por container query: o celular e o desktop de 1024 com o painel ao lado; decisão do usuário para o celular, 2026-09-29) o cartão vira linha: ladrilho à esquerda, nome em uma ou duas linhas e, embaixo, a categoria (ou o problema) à esquerda e o preço à direita, com as marcas no canto; no celular as linhas ficam direto na página, sem a moldura do catálogo. As colunas seguem a largura da lista, não a da tela (mínimo 10rem por cartão: 2 a 768, 3 a 1280, 4 a 1440); a 1024 eram três colunas de 95px e o nome quebrava em quatro linhas. **Conversas recentes**: duas colunas só com 36rem de lista; título em até duas linhas; na linha de meta o nome do agente corta e a data não.
**Conversa** (`agent-chat-screen.tsx`): AI Elements sobre o card do app (`rounded-2xl`), coluna de leitura `max-w-3xl`; fala da pessoa em bolha Cloud à direita, a do agente sem bolha; raciocínio recolhido, com lista em árvore (`ListTree`) no gatilho, nunca o cérebro do registry; Útil / Não útil na entrega e na resposta das fontes, nunca na cortesia nem na pergunta do agente; no celular, Duplicar e Nova conversa viram ícones na linha do breadcrumb, com o nome para leitor de tela, e a conversa vazia abre com o convite e o aviso da fonte antes de "Como trabalha"; **consultas** = uma linha `Task` do AI Elements, "Consultou contexto da empresa, campanhas do Meta Ads e do Google Ads e metas", como no Perguntar à IA, com o estado só na exceção ("Consultando …" com shimmer enquanto roda; erro em vermelho); aberta, cada consulta com a saída chave → valor (nunca JSON; lista curta em prosa, frase em linha própria). Texto do agente em `max-w-prose`. **Entregável** = Artifact `rounded-xl` com cabeçalho Cloud/60, título h2 Sora 15px e ações (Anexar ao achado primária quando existe; Salvar · Exportar texto outline; Relatório ghost); evidência (EvidenceLine) em `max-w-prose` antes das seções (h3 12px muted); slides como cartões hairline numerados (título h3 Sora 14px, itens 12px com marcador navy/40); peças como composições na proporção real (1:1 · 4:5 · 9:16 · 1,91:1) em navy · aqua/15 · Cloud com "Prévia ilustrativa". **Ação proposta** = Confirmation cobalto/5 com borda cobalto/30: a ação em Sora 15px, o detalhe, a estimativa com faixa e "Nada muda nas plataformas…" em 12px; primária "Levar para a prévia" (sem achado, o destino real: "Abrir Desempenho"), Recusar outline; é um grupo rotulado pela ação (`role="group"`), não o `role="alert"` do Alert. A resposta fica no cartão, em qualquer mensagem: "Levada para a prévia do achado. Abrir a prévia", "Decisão registrada no histórico do achado. Ver no achado", ou "Você recusou. Nada mudou." com a alternativa do agente e o link dela (o foco vai para ele); proposta sem resposta sob uma entrega mais nova vira "Substituída pela proposta da entrega mais nova." em 12px muted, sem botões. Aviso de plano e de fonte em âmbar-50, com cadeado só para plano e tomada (`Unplug`) para fonte que falta; agente sem a fonte abre a conversa com esse aviso, sem sugestões. O saldo tem a própria nota, e a sugestão com preço que o saldo não cobre fica desligada. O log da conversa é `aria-live="off"`; uma frase de status só leitor de tela diz "O agente está respondendo." e "Entrega pronta: …", e depois de um gesto que some o foco vai para o campo. **Créditos** = o saldo da conta no subtítulo ("21 agentes · 205 créditos de IA", link cobalto) e a nota `CreditsNote` sob o cabeçalho e acima do campo da conversa (PD-057), sem contador próprio, no formato do Aviso de saldo (faixa `bg-muted/60`, sem borda âmbar). **No celular** (decisão do usuário, 2026-09-29) as sugestões rolam com a conversa, depois da última mensagem (no vazio, logo depois do convite), e só o campo fica fixo: presas acima dele tomavam 166px e a leitura ficava com 308px. O balão da pessoa quebra link ou código longo (`wrap-anywhere`) em vez de cortar na borda. **Resposta parada** ("Parar"): a mensagem termina em "Você parou a resposta." em 12px muted, com "Nada foi cobrado." quando a entrega não chegou; mensagem sem texto não tem Copiar nem Útil / Não útil, as sugestões da resposta anterior (ou as iniciais) voltam e o status para leitor de tela diz "Você parou a resposta.".
**Gesto com preço** (PD-061): o que gasta mostra o preço no próprio controle. Botão primário "Gerar plano · 8 créditos" com "Saldo: N." em 12px muted ao lado (desabilitado sem saldo); sugestão com o preço em muted dentro do chip ("· 8 créditos", "· 1 crédito"; o nome acessível leva o preço), e as sugestões quebram a linha em vez de rolar, para o preço nunca sair cortado; "Gerar de novo · 8 créditos" outline `xs` com ↻ na linha de ações da última entrega, no lugar do ícone "Refazer". A dica do campo, em 12px, diz o que o envio faz: "Pedir não gasta. A entrega custa 8 créditos." antes da entrega, "Cada resposta com dado custa 1 crédito e não refaz a entrega." depois. A resposta de dado usa `AnswerBlocks`, a mesma do Perguntar à IA.

### Brand Mark (assinatura · marca real The Growth · PD-045)
`components/shell/brand-mark.tsx`, vetores em `brand-paths.ts` (medidos e traçados dos arquivos do usuário — nunca redesenhar nem trocar por fonte parecida). **Logotipo** (`BrandWordmark`): "The Growth" + três barras, proporção ≈ 8,1 : 1, altura manda (18px na sidebar, 20px no certificado); sobre papel letras `brand-black` e barras navy; `negative` sobre navy = tudo branco. **Símbolo** (`BrandSymbol`): quadrado de cantos 6,4% com as três barras brancas; `onLight` quadrado navy (favicon e ícone), `onNavy` quadrado `white/10` (rail de ícones da sidebar). Sidebar aberta mostra só o logotipo (ele já traz as barras); recolhida, só o símbolo. Sem tagline.

## Do's and Don'ts

### Do:
- **Do** manter cobalto raro: ação primária, série atual, ícone IA.
- **Do** separar seções com hairline + 24–32px e agrupar internamente com 4–12px.
- **Do** escrever IA como evidência em grid (DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO) com fonte · conta · período.
- **Do** usar Sora só em h1–h3, marca e valores de KPI; Inter em todo o resto.
- **Do** usar `tabular-nums` e `whitespace-nowrap` em qualquer número que fique em coluna ou faixa.
- **Do** manter contraste ≥ 4.5:1 (WCAG 2.2 AA): texto secundário em `ink-muted`, nunca em `slate-quiet`.

### Don't:
- **Don't** representar IA com robôs, foguetes, chips de circuito ou brilho neon.
- **Don't** aninhar cards nem emoldurar células; dentro do cartão a superfície é contínua.
- **Don't** colocar sombra em superfícies de trabalho; só overlays.
- **Don't** usar azul para "bom" ou "ruim"; semântica de dado é emerald/amber/red.
- **Don't** escrever hex em componentes; toda cor passa por `src/styles/globals.css`.
- **Don't** usar "causa" ou "causa provável"; a camada é HIPÓTESE.
- **Don't** seta "→" em link de texto, ícone-em-quadrado por métrica, subtítulo explicando a tela, nem nome de exemplo ("Campanha X", "Produto Z", "Acme") no seed: são as marcas de template que a revisão de 2026-09-21 tirou.
- **Don't** deixar status só na cor: severidade e meta mudam de forma também, e sempre têm nome acessível (WCAG 1.4.1).
- **Don't** (PD-046) rótulo pequeno em caixa alta acima de título (eyebrow), capa falsa em cartão, o mesmo ícone repetido em cada item de uma lista, grade de cartões iguais "ícone em quadrado + título + texto" como estrutura de página, caixa tracejada para vazio ou "em breve" (tracejado é lacuna de dado), pílula em todo status, selo ao lado do h1 repetindo o que outro controle já diz, desfoque atrás de diálogo, glifo no lugar de ícone (▸ ▾ + "·" como marcador).

## Estado de componente (critique 11/12 · 2026-09-21)

Limite de componente exige 3:1 (WCAG 1.4.11) e os defaults do Rhea não alcançavam sobre papel:
campo sem borda dava 1,11:1, switch desligado 1,21:1 e a borda do badge `outline` 1,23:1 — o estado
normal ficava mais apagado que a exceção. Reforço por regra global em `globals.css`, usando
`--brand-slate` como cor de limite, sem editar `components/ui`.

## Interface em português (PD-023)

Todo texto visível em pt-BR, incluindo o que só aparece em aba fechada, diálogo e leitor de tela —
e incluindo os seeds de `src/mocks`, que são a origem da maior parte da microcópia da aplicação.
Exceção: marca de terceiro, a marca The Growth (PD-045), sigla de mercado (ROAS · CPL · CPA · CPM · CTR · UTM · SKU) e os
dois nomes de menu do print, "Dashboards" e "Marketing OS" (PD-044).
Glossário em `docs/product/decisions.md` › PD-023.

## Voz (PD-046)

A interface fala como um analista que respeita o tempo de quem lê. Frase curta, sujeito + verbo, o
número antes do adjetivo.
- Sem travessão em frase; sem cadeia "·" com mais de dois segmentos; lista em prosa com vírgula e "e". Item que já
  tem "e" próprio não encosta no "e" da lista: fecha com "além de" ("metas e funil do GA4, além de formações e Processos").
- "dados até …" uma vez por tela; contagem uma vez; zero não aparece; o vazio não repete o título.
- Sem metacomentário ("no protótipo", "entra com o backend", código de regra na frase): o que não
  existe some ou fica "Em breve". O único aviso de dado de exemplo mora em Configurações › Dados de exemplo.
- Sem frase que explica o produto ou se justifica; uma garantia só, onde decide ("Nada é publicado,
  pausado ou alterado").
- IA: uma atribuição por bloco. Hipótese com "pode" + verbo ("pode afastar"), nunca causa afirmada.
- Ação em caixa inicial maiúscula e com o verbo do destino (Investigar → achado · Abrir → entidade).
- "R$" e o número não se separam na quebra de linha: espaço sem quebra (`\u00a0` no texto e no seed, `&nbsp;` no JSX;
  o Intl de `lib/format.ts` já sai assim). O lint barra "R$" com espaço comum antes do número.
