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
- `Empresa ▾` (PD-041 · PD-087): as empresas da pessoa, do banco, agrupadas por espaço de trabalho (o nome do espaço é o título do grupo, mesmo com um espaço só, e muda na hora quando quem gerencia renomeia · PD-207), cada linha com segmento e perfil ("Clínica · Administrador"); sem nenhuma, "Criar a sua empresa"; embaixo, "Gerenciar empresas" → 12 Configurações › Espaço de trabalho. Sem empresas de exemplo e sem o resumo por empresa ("N precisam de ação · M metas fora" lia o seed; volta quando houver leitura no servidor). Trocar recarrega no mesmo módulo; detalhe volta à lista (PD-042). Abaixo de `md` os separadores do header saem.
- Toda tela lê a empresa aberta (`lib/conta/empresa-aberta.ts`). O que depende de fonte sem conector (Google Ads, GA4, loja, CRM) diz qual falta e o que vai mostrar, com "Ver em Integrações", em vez de zero ou exemplo (PD-095); E-commerce diz "Nenhuma loja conectada"; receita e ROAS só para quem vende (PD-048).
- O estado de negócio fica no banco e acompanha a pessoa em qualquer aparelho (PD-087): metas, achados, conversas, dashboards, relatórios, progresso em Formações, créditos. O navegador guarda só preferência de interface (submenu fechado, visão escolhida, favoritos, rascunho), no prefixo `growthco:v4:`. "Restaurar dados de exemplo" saiu.
- **Conversions** = quantidade · **CVR** = percentual. Nunca "Conv".
- Meta Ads → **Ad Set** · Google Ads → **Ad Group**.
- Leitura de IA sempre `DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO` (só as camadas necessárias); compacto: `dado:` · `hipótese:`.
- Relação Growth × Commerce só com tracking; sem tracking → "relação indisponível" + CTA (PD-019).
- Agente é ação contextual na tela; o Hub (Marketing OS no menu) é secundário (PD-018).
- Menu da PD-065 (revisão de 24/09): Início · Inteligência (Dashboards · Relatórios · Metas) · Análise competitiva · Monitor de GEO · Marketing OS · Formações · Processos · Serviços · Administração (Integrações · Configurações). Tela fora do menu mostra no topo o caminho de volta ao dono (Desempenho e E-commerce → Dashboards · Achados → Início).
- ~~Com login (PD-079 · PD-080): `Empresa ▾` com **Exemplos** embaixo e a lacuna de fonte da shell no lugar das telas de dado; sem banco no deploy, protótipo sem login.~~ → substituída pela PD-087 (2026-10-16), na linha abaixo.
- **Shell com login obrigatório (PD-079 · PD-087 · `app-shell.tsx`)**. A shell só abre com sessão; sem ela, `/entrar?voltar=<caminho>`. Com sessão e sem empresa, só `/onboarding` abre (Configuração inicial, depois Comece por aqui). Deploy sem as variáveis do banco: a página **Configuração pendente** no lugar do app, sem menu nem login ("Este endereço da The Growth ainda não tem o banco ligado. Quem cuida do deploy precisa definir SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY e publicar de novo."); o protótipo sem login acabou. Com sessão, se a conta (`/api/eu`) não carrega e não há conta guardada no navegador, a shell mostra **Não foi possível abrir sua conta** com "Tentar de novo" e "Sair", em vez de abrir vazia; o Entrar segue para a shell mesmo assim (a sessão já vale), sem pedir a senha de novo (2026-10-19). **Sem a lacuna genérica**: a shell não troca mais a tela de dado pela lacuna de fonte; cada tela cuida da própria, com a `LacunaDaFonte` (tracejada, `empresa-sem-fonte.tsx`) e o estado da Meta Ads: "A {empresa} ainda não tem fonte conectada." · "A Meta Ads está importando o histórico da {conta}." · "A última sincronização da Meta Ads falhou." · "A Meta Ads pediu nova autorização." (com Reconectar Meta Ads) · "A Meta Ads está desconectada. Os dados param em {dia}.", sempre com o caminho para Integrações. **Perguntar à IA** abre em toda tela com empresa, inclusive sem a Meta Ads conectada (responde com o print e a pergunta e avisa que os números da conta entram ao conectar · contrato 05); sem empresa, diz para criar a primeira.

```
sem variáveis do banco        sem sessão                 sessão, sem empresa        sessão e empresa
┌─────────────────────────┐   /entrar?voltar=/goals      /onboarding (só ela)       shell: menu · header · tela
│ Configuração pendente   │   (20 Entrar)                Configuração inicial       a tela cuida da lacuna dela
│ Este endereço da The    │                              → Comece por aqui          Perguntar à IA em toda tela
│ Growth ainda não tem o  │
│ banco ligado. …         │
└─────────────────────────┘
```
- Lacuna de fonte (PD-030) diz o estado da fonte — desconectada · com erro · autorização expirada · **em primeira sincronização** (PD-043) — e "Conectar X" abre o conectar dela (`/integrations?conectar=X`).

---

> **Interface em pt-BR (PD-023).** Os títulos de seção aqui (`SCREEN 01 Home`) são identificador
> do contrato e seguem estáveis; o que o usuário lê na tela usa o glossário de PD-023 e o menu da PD-065 (Início ·
> Inteligência (Dashboards · Relatórios · Metas) · Análise competitiva · Monitor de GEO · Marketing OS · Formações · Processos · Serviços · Administração (Integrações · Configurações); fora do menu: Desempenho · E-commerce · Achados).

## SCREEN 01 Home · PD-001 · PD-011 · PD-014 · PD-135 a PD-138 · PD-164 · PD-165 · PD-185 · PD-186 · PD-193 · PD-194

Purpose: em < 30 s: perguntar sobre a conta, ver como a mídia está contra o plano do mês, para onde vai no ritmo atual e o que precisa de ação; sem dado da Meta Ads, o que falta para começar.

**Vigente desde 2026-10-22 (PD-212 · PD-213)** · acrescenta: na linha de baixo da frase do mês, ao lado de "N achados
pedem ação", "N campanhas fora do padrão de nomes. Classificar" (com padrão de nomes) ou "N campanhas sem tipo.
Classificar" (sem ele), só as ativas e sem tag, que leva a Dados da empresa; e a cascata da meta segue a meta Principal
de Metas quando ela acumula no mês (o orçamento), senão o resultado.
Entry: login (abre a empresa aberta) · logo · menu Início · trilha dos Achados.
Context: empresa aberta · período · comparação. A pergunta da caixa do Início (e o Perguntar à IA) leva a frase do ritmo, os números grandes e até 3 achados de Precisa de ação; sem dado, os passos de Comece por aqui e o estado de cada um.
User sees: 1 **cabine** (PD-185): a saudação pela hora com o primeiro nome, a **frase do mês como h1** ("100 conversões até hoje. No ritmo, 152 no fim de outubro.", os números rolando; fora do mês, o resultado do período), "N achados pedem ação" (→ Achados) e "Meta Ads · {conta}, {frescor}", tudo centrado · 2 **conversa** (PD-135 · PD-186): a caixa única com sugestões e microfone, centrada na coluna de 720 px, com o modelo que responde embaixo; perguntar leva a página à **conversa cinema** (a frase e os números saem, a caixa desliza e fica presa no fim, a conversa assentada junto dela e crescendo para cima, os cinco números recolhidos numa faixa no topo · PD-194, vários turnos na ordem da PD-165, "Voltar ao painel" e Esc, "Abrir no Perguntar à IA") · 3 **cinco números grandes** (PD-136 · PD-164 · PD-185; quem vende: Conversões · CPA · ROAS · Investimento · CTR; quem capta ou conversa: resultado · custo · CTR · Investimento · CPM): o resultado em destaque no oceano (número que rola, a meta com o dia, a área do acumulado que atualiza o número no hover, no toque e nas setas, e a projeção com o previsto na ponta) e os outros quatro em 2 × 2, cada um com a variação numa tag do tom, a minilinha da média de 7 dias com o dado do dia leve por baixo, o ponto real do último dia e a legenda (PD-193) e a meta numa linha própria, levando ao Desempenho na métrica · 4 **cascata da meta** do resultado (PD-137; sem meta, uma faixa de uma linha com o contorno apagado da cascata · PD-194) e, ao lado, Em acompanhamento · 5 **Insights** em colunas com o cabeçalho tingido do tom (Precisa de ação vermelho · Pode melhorar amarelo · Indo bem verde), até três linhas-link por coluna; com duas linhas ou mais em Precisa de ação, ela fica larga (7/12) e as outras empilham ao lado (PD-194). Sem dado da Meta Ads: **Comece por aqui** no lugar de tudo isso.
Primary actions: perguntar na caixa (→ conversa cinema; Voltar ao painel; Abrir no Perguntar à IA → 05 expandido) · N achados pedem ação → 04 · arrastar no gráfico do destaque · número grande → 02 Desempenho na métrica · insight → achado 04.1, campanha 02.3 ou Desempenho na métrica (o da conta inteira) · Ver todos os achados → 04 · passo de Comece por aqui → o lugar que o resolve.
Secondary actions: Definir meta (→ 07 com a métrica) · Ver este mês (cascata fora do mês) · período · comparação. Sem o botão Perguntar à IA no topo enquanto o Início com dado está aberto ("/" leva à caixa da página).
Output: direção (onde olhar agora), uma resposta sobre a conta ou o próximo passo para ter dado.
Next: 02 · 02.3 · 04 · 04.1 · 05 · 07 · 14 Integrações · 12 › Contexto da empresa.
States: sem dado da Meta Ads (Comece por aqui; importando, com o progresso; o botão Perguntar à IA do topo fica) · fonte em falha com dado (faixa da fonte acima da conversa) · carregando (a frase e Precisa de ação não afirmam nada antes de os achados chegarem) · falha de leitura ("Não foi possível carregar os números da Meta Ads." + Tentar de novo; a conversa segue) · IA desligada (no lugar da caixa, Conectar o OpenRouter ou a quem pedir) · resposta em andamento (a linha do que a IA consulta; Parar) · fora do mês corrente (números sem meta; cascata "acompanha o mês corrente" + Ver este mês) · sem meta (Definir meta no número e na cascata, só depois de as metas chegarem) · nada precisa de ação ("Nada fora do esperado na Meta Ads.") · sem Em acompanhamento (cascata na largura toda) · aba aberta por muito tempo (relê ao voltar e a cada 5 min · PD-138).
Vigente desde 2026-10-20 (PD-135 a PD-138), sobre a base de 2026-10-16 (PD-087): só a empresa da pessoa e só a Meta Ads. As visões, o Personalizar e os painéis por visão da revisão de 26/09 voltam quando houver GA4, loja ou CRM (Q79 A · PD-095).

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


**Revisão 2026-09-26 (PD-067 · PD-068 · PD-069, Q52–Q56 · Q66).** Valeu sobre o desenho de 19/09 até 2026-10-16; a versão vigente está no topo do contrato (PD-087).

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
  Cartões pelo vocabulário (PD-048 · PD-097): quem vende vê CPA · ROAS · Investimento · CTR; quem capta, CPL · CTR · Investimento · CPM; quem conversa, Custo por conversa · CTR · Investimento · CPM. O resultado é o que a conta otimiza (automático, PD-097). Com meta, o cartão diz o status e a distância (o rótulo de Metas); sem meta, "Definir meta" leva a Metas com a métrica escolhida. Fora do mês corrente o destaque mostra o número do período e, no rodapé, os dias que ele cobre ("24–30 set"), sem meta nem projeção. No dia 1 o período abre nos últimos 7 dias, porque "Este mês" ainda não tem dia fechado. Investimento não ganha cor no Δ: subir ou cair não é bom nem ruim por si (quem diz é o ritmo do orçamento, B1 · B2). Fonte sem dado: a lacuna; fonte em falha com dado: a faixa da fonte acima do conteúdo.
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

- 2026-10-16 — **Só dado real (PD-087)** (`home-screen.tsx` · `inicio-empresa-real.tsx` · `metrica-card.tsx` · `falha-de-leitura.tsx`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: a rota só abre a empresa aberta, lendo a Meta Ads; o ramo de exemplo (visões, painéis por visão, seed) saiu do código. Um painel só da mídia: frase do ritmo, destaque do resultado, quatro cartões, Insights e Em acompanhamento. No destaque, o resultado com o custo por resultado ao lado e, para quem vende, a receita atribuída pela Meta Ads; o ROAS fica só no cartão, que traz a meta dele. Cada cartão é link para o Desempenho na visão e no gráfico da métrica (`/performance?visao=…&metrica=…`). A frase e Precisa de ação não dizem "Nada precisa de ação" antes de os achados chegarem, e "Definir meta" só aparece depois que as metas chegam. Leitura que falha diz "Não foi possível carregar os números da Meta Ads." (no bloco, "os achados") com Tentar de novo; sem internet, "Sem conexão com a internet." (`FalhaDeLeitura`).
  - Why: PD-087 (nenhuma tela com número inventado). Na revisão da frente, o ROAS aparecia duas vezes (destaque e cartão) e uma leitura que falhava deixava a tela carregando para sempre.
  - Impacts: `visoes.ts` (`desempenhoDaMetrica`) · 02 (chega com `?visao=&metrica=`) · 07 (Definir meta) · `FalhaDeLeitura` vale também em 02, 02.3, 04, 04.1 e 07.
  - 2026-10-19 — Acabamento da auditoria (L-005 a L-007 · L-009), decidido por Claude: **Período e comparação do topo vão na URL** (`?periodo=7d|30d|mes|mes_passado&comparar=anterior|ano|nenhum`, em toda tela, gravados por `replace`); link mandado e recarga abrem no mesmo período. Publicado em 22/10 com um ajuste: no padrão (o período de hoje contra o anterior), o endereço fica limpo e só a escolha diferente vai para a URL. **Comparação sem base diz por quê**: "sem resultado no período anterior" (ou "sem investimento", ou "no mesmo período do ano anterior"; "sem resultado neste período" quando é o atual que não tem) no destaque, nos cartões e no custo ao lado do número, nos três vocabulários (venda, lead e conversa), em vez de a linha sumir. **O cartão abre o Desempenho sempre com `visao` e `metrica`** (`/performance?visao=geral&metrica=cpl`; `cpl` é o id interno do custo por resultado, o rótulo da tela segue o vocabulário).

```
Início
Conversões: 182 de 250 até o dia 16. No ritmo atual, 352 no fim do mês. 2 achados precisam de ação.
Meta Ads · Loja X · atualizada até 14:05 de hoje
┏━ ◎ Conversões (oceano) ━━━━━━━━━━━━━━━━━━━━┓ ┌ CPA ─────────┐ ┌ ROAS ────────┐
┃ 182  +12% vs período anterior   R$ 48 CPA  ┃ │ R$ 48  Δ     │ │ 3,1x  Δ      │
┃                     R$ 9.120 receita atrib.┃ │ meta e status│ │ Definir meta │
┃ 73% da meta de 250 · dia 16 de 31          ┃ ├ Investimento ┤ ├ CTR ─────────┤
┃ ▁▂▃▅▆▇ acumulado  ┄┄┄ no ritmo atual       ┃ │ R$ 8.700     │ │ 1,4%         │
┃ No ritmo atual, 352 no fim do mês          ┃ └──────────────┘ └──────────────┘
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛  cartão → /performance?visao=…&metrica=…
┌ Insights · 5 ────────────────────────── leitura por IA ┐ ┌ Em acompanhamento · 1 ┐
│ Precisa de ação · 2               Ver todos os achados │ │ CPA +40% na Prospecção │
│  ⚠ CPA +40% na Prospecção BR · dado: …                 │ │ Verificar em 23 out    │
│ Pode melhorar · 2                                      │ └────────────────────────┘
│ Indo bem · 1                                           │
└────────────────────────────────────────────────────────┘
quem capta: destaque Leads com CPL; cartões CPL · CTR · Investimento · CPM
falha:  ┌ Não foi possível carregar os números da Meta Ads.        [Tentar de novo] ┐
```

- 2026-10-16 — **Comece por aqui no lugar da lacuna (PD-087)** (`home/comece-por-aqui.tsx` · `lib/conta/empresa.ts` › `contextoPreenchido`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: sem dado da Meta Ads, o Início mostra **Comece por aqui** com quatro passos e o estado real de cada um, lido da API: Meta Ads (Conectar a Meta Ads · Escolher a conta de anúncios · Reconectar · Importando o histórico, com a barra do que já chegou), IA (Ligar a IA, ou "IA ligada" com Ajustar), metas do mês e contexto da empresa. O cabeçalho diz "A {empresa} ainda não tem dado de mídia. Quatro passos para começar." ou, importando, "A {empresa} está quase pronta: a Meta Ads está importando o histórico.". O primeiro passo com ação tem o botão principal; os outros, contorno. Passo que o perfil não permite diz a quem pedir, sem botão ("Peça ao Administrador" para a Meta Ads e o contexto; "Peça a quem criou o espaço" para a IA), e "Ajustar" só aparece para quem pode. O contexto conta como feito com público, ofertas e objetivos preenchidos (o mesmo critério do 11.1); Preencher e Ajustar abrem `/settings?secao=context`. Até as três leituras responderem, a lista fica em esqueleto. O Perguntar à IA recebe o estado de cada passo.
  - Why: PD-087. As funções `fonte_*` e `salvar_empresa` só aceitam o Administrador, e a chave da IA é de quem gerencia o espaço (PD-078 · PD-088).
  - Impacts: 11.1 (a lista completa, com a equipe) · 12 › Contexto da empresa · 14 e 14.1 (`?categoria=midia` · `?categoria=ia`) · 07.
- 2026-10-19 — **Projeção pelos dias fechados (L-008).** A projeção do mês e o ritmo usam só os dias fechados (até ontem), como a detecção (`interno.detectar`), e não o tempo até agora: a Meta Ads atribui com atraso e a sincronização é de hora em hora, então o dia de hoje entra parcial. No gráfico, hoje e ontem aparecem como "ainda chegando" e a meta repartida por dia vira a linha de referência. Decidida pelo Claude a partir de `docs/qualidade/referencias/inicio-de-midia-paga.md`. **Implementado em 22/10, em parte** (o código de 19/10 ficou parado e o Início foi refeito na PD-193): a projeção da frase do mês usa só os dias fechados (`fechadosDoMes` · `metricas.ts`); no dia 1, sem projeção. Falta no Início refeito: hoje e ontem como "ainda chegando" no gráfico e a meta repartida por dia. A leitura da meta nos números, Metas (07) e Desempenho (02) seguem com `decorridoDoMes`.

```
Início
A Loja X ainda não tem dado de mídia. Quatro passos para começar.
┌ Comece por aqui ───────────────────────────────────── 1 de 4 feitos ┐
│ ○ Conectar a Meta Ads                          [Conectar a Meta Ads] │
│   Início, Desempenho, Metas e Achados leem a conta de anúncios.      │
│   A importação traz 13 meses de histórico.                           │
│ ✓ IA ligada                                                 Ajustar  │
│ ○ Definir as metas do mês                            (Definir metas) │
│ ○ Contar sobre a empresa                                 (Preencher) │
└──────────────────────────────────────────────────────────────────────┘
[ ] botão principal · ( ) contorno
importando:  ◌ Importando o histórico da Meta Ads
               Loja X Ads: já até 12 mar. Os números aparecem aqui quando terminar.
               ▓▓▓▓▓▓░░░░
Membro:      ○ Conectar a Meta Ads                     Peça ao Administrador
             ○ Ligar a IA                         Peça a quem criou o espaço
```

- 2026-10-20 — **Início com a conversa no topo (PD-135 a PD-138, reunião de 19/10)** (`inicio-empresa-real.tsx` · `conversa-do-inicio.tsx`)
- 2026-10-21 — **A conversa na coluna de leitura (PD-161) e os criativos na resposta (PD-160).** A caixa e a resposta saem da largura da página para 720 px centralizados (a reclamação de 20/10: o chat "bizarro" de ponta a ponta); os widgets da resposta vão um embaixo do outro na coluna. A caixa ganha as imagens (o print, como no painel), o microfone com as barras da marca reagindo à voz e o acabamento da direção visual (sombra de nível 2, borda azul no foco, 15 px); na conversa vazia, até 4 sugestões em chips abaixo da caixa. Pergunta sobre criativos volta com os cartões e a miniatura de cada um.
  - Status: Accepted
  - Date: 2026-10-20
  - Decision: o cartão escuro do resultado sai e o topo vira a conversa: a caixa única (PD-105), com a resposta ali mesmo (a pergunta, a linha do que a IA consulta, a resposta no padrão de evidência e os widgets) e "Ver a conversa inteira", que abre o Perguntar à IA expandido com a mesma conversa e recomeça a caixa. O botão Perguntar à IA do topo sai enquanto o Início com dado está aberto. Os quatro cartões viram cinco números grandes pelo widget `numero` (o resultado entra), com a meta numa linha própria e com o alvo escrito ("55% da meta de 242", "dentro do teto de R$ 8,00", "54% do orçamento de R$ 2.000") e a minilinha dos dias. A cascata da meta do resultado entra embaixo, com a tendência igual à projeção da frase. Os Insights viram três colunas com a cor do grupo e cartões inteiros clicáveis (widget `insights`, sem repetir o nome do grupo em cada cartão); o item da IA da conta inteira leva ao Desempenho na métrica de que fala. A tela relê os números ao voltar à aba e a cada 5 minutos. Nenhum crédito, saldo ou custo.
  - Why: pedidos do William e do Arthur na reunião de 19/10 (chat no topo; insights com cor e cara de clicável; o "CPA do mês" não abria nada) e os defeitos 12 (R$ 1.006 contra R$ 1.007: o Início aberto antes da sincronização) e 13 (o CTR com "−20% vs período anterior · abaixo da meta").
  - Impacts: 05 (abre expandido com a conversa do Início; o botão some só no Início) · 02 (chega com `?metrica=` também pelos Insights) · 07 (Definir meta na cascata) · biblioteca de widgets (`insights.rotulos`, a linha da meta do `numero`).

```
Início
Conversas: 133 de 242 até o dia 19. No ritmo atual, 218 no fim do mês. 2 achados precisam de ação.
Meta Ads · GD · atualizada até 14:05 de hoje
[Como está o mês até agora?] [Qual campanha tem o melhor custo por conversa?] [O que mudou…]
┌──────────────────────────────────────────────────────────────────────┐
│ Pergunte sobre a sua conta…                                   🎙  ↑ │
└──────────────────────────────────────────────────────────────────────┘
┌ Você perguntou: como está o mês? ────────────────────────────────────┐
│ Custo por conversa R$ 7,57 em 1–19 out vs R$ 6,90 …   [widgets]     │
│ [Ver a conversa inteira]                                              │
└──────────────────────────────────────────────────────────────────────┘
┌Conversas────┐┌Custo/conversa┐┌CTR──────────┐┌Investimento─┐┌CPM───────┐
│133          ││R$ 7,57       ││2,9%         ││R$ 1.007     ││R$ 5,80   │
│−12% vs ant. ││+4% vs ant.   ││−20% vs ant. ││+8% vs ant.  ││          │
│55% da meta  ││dentro do teto││97% da meta  ││Definir meta ││          │
│de 242  ~~~~ ││de R$ 8 ~~~~  ││de 3,0% ~~~~ ││        ~~~~ ││     ~~~~ │
└─────────────┘└──────────────┘└─────────────┘└─────────────┘└──────────┘
┌ Meta de conversas de outubro ──────────────┐ ┌ Em acompanhamento · 1 ┐
│ Atual 133 │ Meta 242 │ MTD −15 │ Tend. 218 │ │ CPA +40% na Prospecção │
│ │ Previsão −24   (cascata)                 │ │ Verificar em 23 out    │
└────────────────────────────────────────────┘ └────────────────────────┘
┌ Insights · 4 ─────────────────────────────────────────── leitura por IA ┐
│ ● Precisa de ação · 1  Ver todos │ ● Pode melhorar · 2 │ ● Indo bem · 1  │
│ ┃ CPA +60% na Prospecção          │ ┃ Remarketing com o  │ ┃ CTR estável   │
│ ┃ Prospecção · dado …             │ ┃ menor CPA …        │ ┃ CTR parecido… │
│ ┃ Abrir o achado →                │ ┃ Abrir a campanha → │ ┃ Ver no Desemp.│
└──────────────────────────────────────────────────────────────────────────┘
borda à esquerda: vermelho · amarelo · verde · cada cartão é um link inteiro
celular: conversa → números (2 colunas) → cascata → Em acompanhamento → Insights (um grupo embaixo do outro)
```

- 2026-10-21 — **Passada visual para o vídeo (PD-164 · PD-165 · direção visual de 20/10 › 5 Início)** (`inicio-empresa-real.tsx` · `destaque.tsx` · `numero-grande.tsx` · `insights.tsx` · `luz-na-borda.tsx` · `conversa-do-inicio.tsx` · `features/ask-ai/resposta-da-ia.tsx`)
  - Status: Implementado
  - Date: 2026-10-21
  - Decision: uma borda só na tela (o título, a frase do ritmo em `ink-2`, a caixa de 720 px e os números começam na mesma linha); o resultado vira o destaque no oceano (5/12) ao lado dos outros quatro em 2 × 2 (7/12), com o número em Poppins 40 que rola enquanto a área ciano desenha, e os quatro entram em cascata, cada um rolando do zero; os quatro números seguem no widget numero da biblioteca (que ganhou o número que rola, a tag da variação e a minilinha) dentro do cartão-link; o cabeçalho é o CabecalhoDaPagina da base; a cascata sem meta é o EstadoVazio da base (as barras em névoa sobre o contorno do gráfico) com Definir meta; os Insights viram três cartões com o cabeçalho tingido (fundo, marca, nome, contagem e Ver todos) e as linhas-link do widget insights, sem a borda esquerda colorida; a resposta da caixa sai do cartão e segue a ordem da PD-165 (a pergunta na bolha à direita); a falha da pergunta fica dentro da resposta, em vermelho, com "Tentar de novo"; a caixa desligada mostra as barras em névoa e o que falta; uma volta de luz do azul ao ciano passa na borda da caixa ao abrir, uma vez; o esqueleto tem a geometria da tela.
  - Why: o Início é a primeira tela do vídeo dos investidores (21/10): a primeira impressão em 1440 px precisa de peso, hierarquia e movimento com propósito, sem sair da marca.
  - Impacts: 05 (a mesma resposta) · e2e (a foto `01-inicio-abertura-1440.png`, o destaque e as colunas dos Insights) · biblioteca de widgets (no change: o Início usa os dados e as contas dela; o widget numero e o insights seguem para chat e dashboards).

```
Início
Conversões: 132 até o dia 21. No ritmo atual, 195 no fim do mês. 2 achados precisam de ação.       ink-2
Meta Ads · Loja X · atualizada até 14:05 de hoje
┌ Pergunte sobre Loja X: campanhas, criativos, metas… ─────────┐   720 px, na borda do título
│ 📎 🎙                                                     (↑) │   a luz passa na borda uma vez
└───────────────────────────────────────────────────────────────┘
[Como está o mês até agora?] [Qual campanha tem o melhor CPA?] [O que mudou…]
┏ Conversões (oceano) ──── ↑12% vs ant. ┓ ┌ CPA ────────── ↗ ┐ ┌ ROAS ──────────┐
┃ 132                                    ┃ │ R$ 7,57          │ │ 3,2x           │
┃ 55% da meta de 242, dia 21 de 31       ┃ │ [↑ 4%] vs ant.   │ │ [↓ 8%] vs ant. │
┃ ░░▒▒▓▓ área ciano · · · projeção       ┃ │ ▁▂▃▅▆ minilinha  │ │ ▁▂▂▃▄          │
┃ No ritmo atual, 195 no fim do mês      ┃ │ ✓ dentro do teto │ │ ✕ abaixo da meta│
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛ ├ Investimento ───┤ ├ CTR ───────────┤
                                            └──────────────────┘ └────────────────┘
┌ Meta de conversões de outubro ─────────────┐ ┌ Em acompanhamento  1 ┐
Insights 7                                                     leitura por IA
┌▓ ✕ Precisa de ação [3]  Ver todos ┐ ┌▓ ● Pode melhorar [2] ┐ ┌▓ ✓ Indo bem [2] ┐
│ CPA +60% na Prospecção          → │ │ Remarketing com o    │ │ CTR estável      │
│ Prospecção · CPA R$ 31 vs R$ 19   │ │ menor CPA            │ │ CTR parecido…    │
└───────────────────────────────────┘ └──────────────────────┘ └──────────────────┘
▓ cabeçalho no fundo do tom · cada linha é um link, a seta aparece no hover
celular: conversa → destaque → números (2 colunas) → cascata → Em acompanhamento → Insights
```
- 2026-10-21 — **Polimento final: a meta dos números com a marca e a palavra do status.** Status: Implementado. Nos quatro números, a linha da meta do mês ganha a marca e a palavra do status, a mesma régua e o mesmo texto de Metas ("✓ no ritmo", "abaixo do ritmo", "dentro do teto"), e ao lado a leitura ("55% da meta de 242"); nas métricas que acumulam, a leitura é pelo ritmo do mês (o widget `numero` recebe `ritmo`, a fração do mês que passou). Why: direção visual › 3.3 ("✓ no ritmo, meta R$ 45 mil"); antes só o percentual, sem dizer se estava bem. Impacts: `inicio-empresa-real.tsx` · `components/widgets/cartoes.tsx` (`UmNumero`) · `shared/widgets/esquema.ts` (`ritmo` opcional no número).
- 2026-10-21 — **Cabine e conversa cinema (PD-185 · PD-186), a direção do Arthur para o vídeo.** Status: Implementado. Date: 2026-10-21. Decision: o topo vira a frase do mês como h1 (Poppins 26/30, 600, em ink-2 com os números em tinta, rolando), com a saudação pela hora e o primeiro nome acima, "N achados pedem ação" (link para Achados, com a marca do tom ruim) e a fonte numa linha ("Meta Ads · {conta}, atualizada até 14:05 de hoje", dois segmentos), tudo centrado; a caixa volta ao centro da coluna de 720 px, com as sugestões e o modelo que responde no mesmo eixo; o destaque ganha o gráfico que atualiza o número (mouse, dedo e setas; "até 14 out"; o ponto de hoje pulsa uma vez; o previsto na ponta da projeção) e perde o "Definir meta"; as minilinhas viram curva monotônica com área e o ponto de hoje (na biblioteca, para todo widget `numero`); a comparação não se repete nos quatro números e "Definir meta" aparece só no hover ou no foco do cartão; a cascata sem meta vira uma faixa de uma linha; os Insights param em três linhas por coluna ("Ver mais N"), o dado em duas linhas, sem esticar a coluna vazia. Perguntar transforma a página (a frase e os números sobem e saem, a caixa desliza com `layoutId` e assenta no fim, presa embaixo; vários turnos; "Voltar ao painel" no topo e Esc; "Voltar à conversa" no painel; "Abrir no Perguntar à IA" no lugar de "Ver a conversa inteira"). Movimento reduzido: troca direta, só opacidade. Why: o título "Início" não dizia nada, a caixa à esquerda desalinhava o rótulo do modelo, as minilinhas em serrote, a repetição e o vazio de 300 px eram ruído; a conversa espremida embaixo da caixa empurrava os números e mandava continuar em outro lugar. Impacts: `features/home/*` (`modo.ts` novo) · `components/widgets/mini-linha.tsx` · `components/widgets/tom.tsx` · `components/movimento/numero-que-rola.tsx` · `scripts/e2e/conta.e2e.mjs` (os quadros da abertura, o scrub, a conversa cinema, Voltar ao painel, movimento reduzido e as fotos finais).
- 2026-10-21 — **Ciclo de referências (PD-193 · PD-194).** Status: Implementado. Date: 2026-10-21. Decision: rodada 1: as minilinhas dos quatro números viram a média de 7 dias com o dado do dia leve por baixo, o ponto real do último dia e a legenda "média de 7 dias · último dia" (rótulo também no leitor de tela e na dica); a conversa cinema assenta embaixo, junto da caixa, e ganha a cabine recolhida (os cinco números) no topo; Insights com Precisa de ação na coluna larga (7/12) e as outras empilhadas quando ela tem duas linhas ou mais; a faixa sem meta com o contorno apagado da cascata, o mês pelo nome e sem a palavra "cascata". Rodada 2: a média começa no 4º dia (os primeiros dias ainda serrilhavam), o dado do dia de 30% para 22%, a legenda quebra em duas linhas no cartão estreito em vez de cortar "média de 7…", a cabine sai do topo grudado (rola com a conversa) e ganha a linha da média em cada número (só a média: em 24 px o dado do dia serrilhava), com a legenda uma vez. Why: o pedido do Arthur no ciclo de 21/10 (minilinhas de CPA e ROAS em serrote, o meio vazio da conversa com resposta curta, a faixa "Sem meta" e as colunas de Insights desequilibradas), pelas referências affectui-faixa-de-kpis-com-tendencia, perplexity-finance-kpis-resumo-e-chat-no-pe, vercel/typeui (estado vazio, rótulo e dado). Impacts: `features/home/inicio-empresa-real.tsx` · `features/home/conversa-do-inicio.tsx` · `features/home/insights.tsx` · `components/widgets/mini-linha.tsx` · `scripts/e2e/conta.e2e.mjs` (a média nas minilinhas, a cabine e a resposta junto da caixa; o texto da faixa sem meta).

```
                           Bom dia, Arthur
          100 conversões até hoje. No ritmo, 152 no fim de outubro.
     ✕ 4 achados pedem ação     Meta Ads · Loja X, atualizada até 14:05 de hoje
              ┌ Pergunte sobre Loja X: campanhas, criativos, metas… ┐   720 px, centrada
              │ 📎 🎙                                           (↑) │
              └─────────────────────────────────────────────────────┘
                 [Como está o mês?] [Melhor CPA?] [O que mudou?]
                            GPT-6.1 Sol responde
┏ Conversões (oceano) ──── ↑12% vs ant. ┓ ┌ CPA ── Definir meta ┐ ┌ ROAS ──────┐
┃ 87  ← o cursor no dia 14              ┃ │ R$ 7,57  [↑ 4%]     │ │ 3,2x [↓ 8%] │
┃ até 14 out                            ┃ │ ╭─╮╭──● área leve   │ │ ╭──╮╭─●     │
┃ ░░▒▒▓▓│ área ciano · · · · 152 no fim ┃ ├ Investimento ───────┤ ├ CTR ────────┤
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛ └─────────────────────┘ └─────────────┘
┌ Sem meta de conversões neste mês. Com a meta, a cascata mostra…  [Definir meta] ┐
Insights 7                                                       leitura por IA
┌▓ ✕ Precisa de ação 3 ┐ ┌▓ ● Pode melhorar 4 ┐ ┌▓ ✓ Indo bem 1 ┐   até 3 linhas, sem esticar
│ …                    │ │ …  Ver mais 1      │ └───────────────┘
└──────────────────────┘ └────────────────────┘

conversa cinema (depois do Enter):
[← Voltar ao painel]                                  [Abrir no Perguntar à IA]
                                     ┌ como está o mês? ┐
▮▮▮ Copiloto de Growth · pronto em 4s
Conversões 100 até hoje…  [widgets]
            [Qual campanha puxou o custo?] [Como está o mês?]
              ┌ Continue a conversa…                    (↑) ┐   presa no fim da tela
                            GPT-6.1 Sol responde
```

---

## SCREEN 02 Performance / Explorer · PD-003 · PD-013

Purpose: responder "quanto, onde, comparado a quê" sobre a Meta Ads da empresa: três visões da mesma conta, o gráfico por dia e a tabela campanha → conjunto → anúncio.

**Vigente desde 2026-10-22 (PD-213)** · acrescenta: com métrica sua na empresa, embaixo da faixa, o cartão **Suas
métricas** (cada uma com o valor no período do topo e a variação contra a comparação, e "Gerenciar métricas", que leva a
Dados da empresa › Métricas). Lê a conta toda com o filtro de cada métrica, não o filtro de status da tabela. Na
tabela, a campanha de um tipo que conta outro resultado (Dados da empresa › Resultado › Por tipo de campanha) mostra "—"
no resultado, no custo e na taxa, com o resultado dela numa nota ("12 leads", "R$ 8,00 por lead", "otimiza tráfego");
o total da faixa segue com o resultado da conta (L-022).
Entry: cartões do Início (`?visao=&metrica=`) · Investigar de achado da conta · trilha do detalhe da campanha · E-commerce sem loja (Ver Desempenho) · paleta (Dashboards › Desempenho) · Perguntar à IA. Fora do menu: acende Dashboards, e a trilha "Dashboards › Desempenho" leva de volta (PD-044).
Context: empresa · período · comparação · visão · filtro de status. Perguntar à IA abre com a conta, o período, a visão, o filtro e os números da faixa.
User sees: 1 trilha, título, a frase de dado do período ("Investimento de R$ 2.435 e 20 conversões a R$ 122 cada (CPA +22% vs período anterior). 1 campanha pede ação.") e "Meta Ads · {conta} · {frescor}" · 2 visões **Visão geral · Mídia · Aquisição** (abas com o traço que desliza) + Status ▾ + Colunas ▾ · 3 faixa com as métricas da visão (Δ pela comparação do topo; meta só no mês corrente e com Todas) · 4 gráfico por dia (alterna entre as métricas da faixa; segue o filtro de status) · 5 tabela de campanhas com status, ⚠ do achado aberto e as colunas escolhidas; abrir a linha lê os conjuntos e, deles, os anúncios (o anúncio abre o detalhe do criativo); rodapé com o total · 6 **Melhores criativos da conta** (o histórico dos acima da média da própria campanha · PD-154).
Primary actions: trocar a visão · filtrar o status · escolher colunas · ordenar · abrir a linha · campanha → 02.3 · ⚠ → 04.1.
Secondary actions: período · comparação · métrica do gráfico · Perguntar à IA.
Output: pergunta respondida · campanha escolhida.
Next: 02.3 · 04.1 · 16 Dashboards.
States: sem dado da Meta Ads (título e a lacuna da fonte com o estado e o caminho para Integrações) · fonte em falha com dado (faixa da fonte) · carregando · falha ("Não foi possível carregar os números da Meta Ads." + Tentar de novo) · nenhuma campanha com investimento no período · filtro vazio ("Nenhuma campanha ativa …" · "Todas as campanhas com investimento … estão ativas.") · linha abrindo ("Carregando conjuntos de anúncios…") ou falhando ("… Feche e abra a linha de novo.") · fora do mês ou com filtro (sem meta na faixa).
Vigente desde 2026-10-16 (PD-087): uma fonte só, a Meta Ads, sem preset, dimensão nem Plataforma; Google Ads e GA4 aparecem como o conector que falta (PD-095).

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

- 2026-10-16 — **Visões, colunas e só dado real (PD-087)** (`performance-screen.tsx` · `desempenho-empresa-real.tsx` · `visoes.ts` · `components/midia-real.tsx` · `public.midia_dias_por_status`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: a rota só abre a empresa aberta; o explorador de exemplo (presets, dimensão, plataformas, seed) saiu do código. Três visões por `?visao=`, cada uma com faixa, gráfico e colunas próprias: **Visão geral** (Investimento · resultado · custo por resultado · ROAS para quem vende ou custo por clique para quem capta · CTR · CPM; gráfico em Investimento), **Mídia** (Investimento · Impressões · Cliques · CTR · CPM · custo por clique; gráfico em CPM) e **Aquisição** (Investimento · Cliques no link · resultado · Taxa de conversão · custo por resultado · Receita atribuída para quem vende; gráfico no resultado). `?metrica=` abre o gráfico na métrica (os cartões do Início chegam assim); trocar de visão tira a métrica da URL. **Colunas ▾** vale para a visão aberta, sem salvar; trocar de visão volta às colunas dela. **Status**: Todas · Ativas · Não ativas (pausadas, em análise, com problema e arquivadas); a faixa e o gráfico seguem o filtro (série por status no banco). Conjuntos e anúncios só são lidos quando a linha abre. Meta na faixa e no gráfico só no mês corrente com Todas (toda meta é do mês e da conta · PD-054). Trilha Dashboards › Desempenho. Falha com Tentar de novo.
  - Why: contrato 02 e PD-044 (as visões eram presets do exemplo). Ler conjuntos e anúncios de toda campanha na carga eram 8 leituras por visita; com o filtro ligado, o gráfico mostrava a conta inteira.
  - Impacts: 01 (cartão → `?visao=&metrica=`) · `GET /api/empresas/:id/midia?status=` (recusa `status` e `campanha` juntos) · `metricas.ts` (cliques, cliques no link, taxa de conversão e receita atribuída).
  - 2026-10-19 — Acabamento da auditoria (L-005 · L-006 · L-009): período e comparação na URL (ver 01); **gráfico de custo por resultado com menos de 2 dias calculáveis não desenha linha nem eixo**: "Poucos dias com resultado para calcular {CPA|CPL|Custo por conversa} por dia (N de M)", e a descrição acessível diz o mesmo; os cartões da faixa sem base de comparação dizem "sem resultado no período anterior".

```
Dashboards › Desempenho
Desempenho
Meta Ads · Loja X · atualizada até 14:05 de hoje
[Visão geral] (Mídia) (Aquisição)                          (Status: Todas ▾) (Colunas ▾)
┌ Investimento ┐┌ Conversões ┐┌ CPA ──────┐┌ ROAS ─┐┌ CTR ─┐┌ CPM ──┐
│ R$ 8.700 +9% ││ 182 +12%   ││ R$ 48 −3% ││ 3,1x  ││ 1,4% ││ R$ 31 │   meta: só no mês e com Todas
└──────────────┘└────────────┘└───────────┘└───────┘└──────┘└───────┘
┌ Por dia: [Investimento] Conversões CPA ROAS CTR CPM   ── atual  ┄ anterior  ┈ meta ┐
Campanha                  Status      Investimento ↓  Conversões  CPA     ROAS   CTR
▾ Prospecção BR ⚠         Ativa       R$ 5.100        96          R$ 53   2,8x   1,5%
    ▾ Interesses 25–45    Ativa       R$ 3.200        61          R$ 52   2,9x   1,6%
        Vídeo 15s A       Ativa       R$ 1.900        38          R$ 50   3,0x   1,7%
    › Lookalike 1%        Pausada     …   (abrir: "Carregando anúncios…")
› Remarketing             Pausada     R$ 3.600        86          R$ 42   3,5x   1,3%
Total · 2 campanhas                   R$ 8.700        182         R$ 48   3,1x   1,4%
Status ▾: Todas · Ativas · Não ativas      Colunas ▾: as da visão, com caixa de marcar
```

---
- 2026-10-20 — **Anúncio leva ao detalhe do criativo; melhores criativos da conta (PD-154)**
  Status: Implementado
  Date: 2026-10-20
  Decision: na tabela de campanhas, o nome do anúncio (campanha → conjunto → anúncio) vira link para o detalhe do criativo na página da campanha (`/performance/campaigns/<campanha>?criativo=<anúncio>`). Abaixo da tabela, **Melhores criativos da conta**: até 8 cartões dos criativos acima da média da própria campanha nos 13 meses importados, do menor custo relativo ao maior, cada um levando ao detalhe; sem nenhum, "Ainda não há criativo acima da média da campanha no histórico da conta.".
  Why: pedido do William (19/10) de chegar ao criativo de onde a pessoa estiver, e o "histórico de melhores criativos, consolidado da conta" do documento dele de 20/10.
  Impacts: `components/midia-real.tsx` (`TabelaDeMidia`) · `criativos/melhores-criativos.tsx` · `GET /api/empresas/:empresa/criativos/melhores` · 02.3.
- 2026-10-21 — **Passada visual para o vídeo (PD-162 · PD-163 · PD-173)**
  Status: Implementado
  Date: 2026-10-21
  Decision: embaixo do h1, a frase de dado do período (investimento, resultado, custo de cada um e o custo contra a comparação; quantas campanhas pedem ação) em `--ink-2`, e a fonte e o frescor em 12 muted. As visões viram abas com o traço de tinta que desliza (controle segmentado sobre o ToggleGroup do shadcn), na mesma linha de Status ▾ e Colunas ▾, sobre a hairline. 32 px entre blocos. Carregando com a geometria da tela (seis cartões, gráfico e tabela). Vazios com as barras paradas, título e uma frase ("Nenhuma campanha com investimento"; com o filtro, "Nenhuma campanha ativa" ou "Todas estão ativas" + Ver todas). Os melhores criativos da conta na grade da campanha (PD-173), com a miniatura que sobe ao entrar na tela. Cabeçalho pelo `CabecalhoDaPagina` da base (caminho, h1, resumo e as abas que grudam ao rolar) e vazios pelo `EstadoVazio` com a forma da tabela.
  Why: direção visual de 20/10 › 3.8 e 5 (o que aparece nos primeiros segundos se entende sozinho; a frase é dado, nunca explicação da tela).
  Impacts: `desempenho-empresa-real.tsx` · `midia-real-textos.ts` (`resumoDoPeriodo`) · `components/controle-segmentado.tsx` · `shell/cabecalho-da-pagina.tsx` e `domain/estado-vazio.tsx` (da base).

```
Dashboards › Desempenho
Desempenho
Investimento de R$ 8.700 e 182 conversões a R$ 48 cada (CPA −3% vs período anterior). 1 campanha pede ação.
Meta Ads · Loja X · atualizada até 14:05 de hoje
Visão geral   Mídia   Aquisição                                   (Status: Todas ▾) (Colunas ▾)
━━━━━━━━━━━──────────────────────────────────────────────────────────────────────────────────
```


## SCREEN 02.3 Campaign Detail · PD-003 · PD-015 · PD-016

Purpose: entender uma campanha da Meta Ads (resultado, tendência, onde dentro dela está o problema, que anúncio roda) e agir: perguntar à IA, pedir ao agente ou levar para um relatório.
Entry: tabela do Desempenho · Investigar de achado de campanha · item da IA sobre uma campanha no Início · tabela de um dashboard · Perguntar à IA.
Context: empresa · período · comparação · campanha. Perguntar à IA abre com a campanha como entidade (`campaign`), os números da faixa e os achados dela.
User sees: 1 trilha Desempenho › {campanha}, título, status, objetivo, orçamento por dia, fonte e frescor, e as ações · 2 faixa com as 6 métricas da empresa (Δ pela comparação; sem meta, porque a meta é da conta) · 3 gráfico por dia (8/12) e **Achados da campanha** (4/12) · 4 **Conjuntos de anúncios** (abrir → anúncios) · 5 **Anúncios e criativos**: até 50, em Cartões, Lista ou Matriz, na ordem escolhida (maior investimento, mais resultado, menor custo, maior CTR ou melhor avaliação), com a avaliação e a saturação, filtrados pelos chips de conjunto ou pelo conjunto aberto na tabela · 6 gráficos por criativo e por idade e gênero · 7 **O que os criativos dizem** (interesse × intenção, para parar, o que testar); o criativo abre o detalhe em folha (`?criativo=<id>`) com a análise da IA (PD-152 a PD-156).
Primary actions: Perguntar à IA (abre o painel com a campanha) · Pedir ao agente ▾ (Analista de mídia paga · Analista de criativos → `/agents/<id>?campanha=<id>`) · Criar relatório (→ 08 com a campanha) · achado → 04.1 · abrir conjunto (filtra os criativos) · Cartões, Lista ou Matriz · abrir o criativo · Analisar com IA · Sugerir testes com IA.
Secondary actions: período · comparação · métrica do gráfico.
Output: diagnóstico localizado, pedido ao agente ou relatório.
Next: 04.1 · 06.1 Conversa com o agente · 08 Relatórios · 02.
States: id recusado ou fora da conta ("Campanha não encontrada. Ela pode ser de outra conta ou ter saído da Meta Ads." + Voltar ao Desempenho) · sem dado da Meta Ads (lacuna) · carregando, vazio e falha em cada bloco (série, achados, conjuntos, anúncios), com Tentar de novo · sem achado ("Nada fora do esperado nesta campanha.") · sem conjunto ou anúncio com investimento no período · anúncio sem texto ("A Meta Ads não mandou o texto deste anúncio.").
Vigente desde 2026-10-16 (PD-087 · PD-090): só leitura da Meta Ads; pausar e mudar orçamento não existem (a conexão só lê); página de destino e produtos relacionados voltam com GA4 e loja (PD-095).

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

- 2026-10-16 — **Ações, criativos e só dado real (PD-087 · PD-090)** (`campaign-detail-screen.tsx` · `campanha-empresa-real.tsx` · `midia-real-textos.ts` › `AGENTES_DA_MIDIA` · `server/rotas/midia.ts` › `/midia/anuncios` e `chamadaLegivel`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: a rota só abre a campanha da empresa aberta; o detalhe de exemplo (ações assistidas, produtos relacionados, página de destino, seed) saiu do código. Cabeçalho com status, objetivo, orçamento por dia e frescor. Ações: **Perguntar à IA** com a campanha no contexto; **Pedir ao agente ▾** (Analista de mídia paga ou Analista de criativos, para `/agents/<id>?campanha=<id>`); **Criar relatório**. Faixa de métricas, gráfico por dia e Achados da campanha; conjuntos com os anúncios ao abrir. Bloco novo **Anúncios e criativos**: até 20 anúncios com investimento, do maior ao menor, com título, texto e a chamada em português (cerca de 40 chamadas da Meta traduzidas; a que não tem tradução não aparece). Cada bloco tem carregando, vazio e falha. Id que a API recusa ou não acha é "Campanha não encontrada".
  - Why: contrato 02.3 e o pedido do dono ("pedir para analisar as campanhas e trazer o resultado"): da campanha ao agente, com ela no contexto (PD-090). PD-023: a chamada da Meta em código cru não vai à tela.
  - Impacts: 06.1 (lê `?campanha=` e manda `contexto.campanha` ao servidor) · 08 (relatório com a campanha) · `GET /api/empresas/:id/midia/anuncios`.

```
Desempenho › Prospecção BR
Prospecção BR                       (Perguntar à IA) (Pedir ao agente ▾) Criar relatório
Ativa  Objetivo: Vendas  Orçamento: R$ 200 por dia  Meta Ads · atualizada até 14:05 de hoje
┌ Investimento ┐┌ Conversões ┐┌ CPA ┐┌ ROAS ┐┌ CTR ┐┌ CPM ┐      Δ pela comparação do topo
┌ Por dia (8/12) ────────────────────────────┐ ┌ Achados da campanha · 1 (4/12) ┐
│ alterna entre as métricas da faixa         │ │ ⚠ CPA +40% na Prospecção BR     │
└────────────────────────────────────────────┘ └─────────────────────────────────┘
Conjunto              Status   Investimento ↓  Conversões  CPA    ROAS   CTR    (› abre os anúncios)
vazio: "Nenhum conjunto com investimento nos últimos 7 dias."
┌ Anúncios e criativos ─────────────────── 12 com investimento, do maior ao menor ┐
│ ┌ Vídeo 15s A      Ativa ┐ ┌ Carrossel B     Pausada ┐ ┌ …                       │
│ │ Título                 │ │ Título                  │                           │
│ │ Texto do anúncio, até  │ │ Texto…                  │                           │
│ │ 4 linhas…              │ │                         │                           │
│ │ Chamada: Comprar agora │ │ Chamada: Saiba mais     │                           │
│ │ Invest. Conv. CPA CTR ROAS                        │                           │
└──────────────────────────────────────────────────────────────────────────────────┘
Pedir ao agente ▾ → Analista de mídia paga · Analista de criativos
```
- 2026-10-20 — **Prévia do criativo no cartão do anúncio (PD-107)**
  Status: Implementado
  Date: 2026-10-20
  Decision: o cartão de Anúncios e criativos ganha a miniatura do criativo (a imagem, o quadro do vídeo com a marca de vídeo, ou a primeira do carrossel), copiada para o Storage na sincronização; sem cópia, o quadro neutro com o ícone. O selo, a lista, o filtro por conjunto e o detalhe do criativo são da frente Criativos.
  Why: defeito 2 da reunião de 19/10 ("o cartão é só texto").
  Impacts: `campanha-empresa-real.tsx` · `server/rotas/midia.ts` · `server/fontes/sincronizar.ts`.


---
- 2026-10-20 — **Criativos: cartões, lista e matriz, avaliação e saturação, filtro pelo conjunto, gráficos, o que os criativos dizem, detalhe e análise da IA (PD-152 a PD-156)**
- 2026-10-21 — **Miniaturas em todo lugar (PD-160).** A rodada de hora passa a copiar as miniaturas que faltam (a conta de 20/10 tinha 221 anúncios e nenhuma). Cartões com a miniatura grande (4:5) sangrada no topo, o selo por cima e a marca do formato no outro canto; o vídeo toca mudo ao passar o mouse, com a barra do andamento; a lista com a miniatura na primeira coluna; a matriz com a miniatura no lugar do ponto (anel na cor da avaliação) e na dica; o detalhe com a miniatura grande e o vídeo. Sem miniatura, o quadro neutro com o formato (Imagem, Vídeo, Carrossel) e "sem prévia", nunca um buraco. Os melhores criativos da conta, no Desempenho, seguem o mesmo cartão.
  Status: Implementado
  Date: 2026-10-20
  Decision: o bloco Anúncios e criativos passa a ler `GET /api/empresas/:empresa/criativos` (números montados no servidor pelo tipo da campanha e o resultado pelo objetivo dela) e ganha três visões trocadas por ícone: **Cartões** (o padrão: prévia, avaliação em tag, "Saturando", "No ar desde · investimento por dia", 4 números e a minilinha de 7 dias), **Lista** (todos os números, ordenável, avaliação e saturação em tag) e **Matriz** (dispersão com a avaliação em cor e os eixos CTR × Investimento, CTR × Resultado ou Resultado × Investimento). O conjunto aberto na tabela de conjuntos filtra ("Só os criativos de …" + Mostrar todos). Abaixo: **gráficos** de resultado e de investimento por criativo e de idade × gênero, e **O que os criativos dizem** (interesse × intenção, Para parar e O que testar, este pela IA da pessoa, sob demanda e guardado). Cartão, linha e nome do anúncio na tabela de conjuntos abrem o **detalhe do criativo** numa folha à direita (`?criativo=<id>`): prévia, avaliação e saturação com o porquê, no ar desde, texto, números do tipo da campanha, investimento e resultado por dia, os últimos 7 dias, idade e gênero, **Análise do criativo** (dor ou oferta, ângulo, formato, gancho, elementos, CTA, gatilhos, frente ao cliente ideal, resumo e transcrição) e "Perguntar à IA sobre este criativo". Nenhum custo ou crédito à vista.
  Why: reunião de 19/10 (William: prévia, melhor e pior de cara, cartões e lista, filtrar pelo conjunto, detalhe com vigência e por dia, a "Análise com Odin") e o documento de requisitos dele de 20/10 (matriz, avaliação em quatro níveis, saturação, números por tipo de campanha, insights, gráficos, idade e gênero).
  Impacts: `campanha-empresa-real.tsx` · `features/performance/criativos/*` · `components/midia-real.tsx` (linhas abertas controladas) · `server/rotas/criativos.ts` · `server/criativos/*` · migration `20261020180000_criativos`.
  States novos: nenhum criativo do conjunto ("Nenhum anúncio deste conjunto teve investimento no período.") · matriz sem os dois eixos ("Nenhum criativo com … no período.") · idade e gênero ainda não sincronizados ("A Meta Ads ainda não mandou idade e gênero deste período …") · interesse e intenção sem dois criativos avaliados, ou em campanha de vídeo · detalhe carregando, falha com Tentar de novo e "Este anúncio não está na conta da Meta Ads ou não teve dado no período." · IA rodando ("Analisando o criativo…", "Lendo os criativos de …"), sem IA (o texto e o link para Integrações › Inteligência artificial), análise desatualizada (criativo trocado) · vídeo sem transcrição (o modelo não assiste vídeo, ou a Meta não entregou o vídeo).

```
┌ Anúncios e criativos   7 com investimento · resultado: conversas         [▦][≡][⋰] ┐
│ Só os criativos de Fortaleza 40 km: 3 de 7.  ✕ Mostrar todos                         │
│ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐                                 │
│ │● Acima   │ │● Na média│ │● Abaixo  │ │● Sem     │   tags sobre a prévia           │
│ │● Saturando│ │  [prévia]│ │  [prévia]│ │ avaliação│                                │
│ │ Vídeo V2 │ │ Carrossel│ │ Foto 3   │ │ Teste V3 │                                 │
│ │ No ar desde 12 out · R$ 32 por dia                                                 │
│ │ Investimento  Conversas  Custo por conversa  CTR   ~~~ 7 dias                      │
└──────────────────────────────────────────────────────────────────────────────────────┘
Lista: Criativo | Avaliação | Saturação | Cliques | CTR | CPC | Frequência por dia | Investimento | Investimento por dia | % do investimento do conjunto | Conversas | Custo por conversa
Matriz: Eixos [CTR × Investimento ▾]  · pontos coloridos pela avaliação, com legenda
┌ Conversas por criativo ┐ ┌ Investimento por criativo ┐
┌ Idade e gênero: investimento ┐ ┌ Idade e gênero: conversas ┐
┌ O que os criativos dizem ───────────────────────────────────────────────┐
│ Chamam atenção e convertem │ Chamam atenção, convertem pouco             │
│ Chamam pouca atenção, mas convertem │ Nem chamam atenção nem convertem    │
│ Para parar: Foto 3 (custo 40% acima da média) · Vídeo V1 (saturando)     │
│ O que testar  (Sugerir testes com IA) → tipos novos · público × criativo │
└──────────────────────────────────────────────────────────────────────────┘

folha ?criativo=<id>
┌ Vídeo V2                                                      ✕ ┐
│ Ativa  Conjunto: Fortaleza 40 km                                 │
│ [prévia]  ● Acima da média  Custo por conversa 25% abaixo…       │
│           ● Saturando  CTR 22% menor na última semana…           │
│           No ar desde 12 out · título · texto · Chamada          │
│ Números do período (os do tipo da campanha)                      │
│ [Investimento e conversas por dia]  [Os últimos 7 dias ~~~]      │
│ [Idade: investimento e resultado]  Gênero                        │
│ Análise do criativo                                   Refazer    │
│ Dor ou oferta · Ângulo · Formato · Gancho · Elementos · CTA ·    │
│ Gatilhos · Frente ao cliente ideal · Resumo | Transcrição        │
│ (Perguntar à IA sobre este criativo)                             │
└──────────────────────────────────────────────────────────────────┘
```

- 2026-10-21 — **Passada visual: grade que sobe, ordem, chips de conjunto e a gaveta com o player (PD-162 · PD-163 · PD-173)**
  Status: Implementado
  Date: 2026-10-21
  Decision: cabeçalho com a frase de dado da campanha (investimento, resultado e custo de cada um, o custo contra a comparação e quantos achados abertos) em `--ink-2`; status, objetivo, orçamento e frescor em 12 muted; 32 px entre blocos. **Anúncios e criativos**: Cartões | Lista | Matriz no controle segmentado com o indicador que desliza; segunda linha com os chips de conjunto (Todos · cada conjunto com a contagem, escolha múltipla, a partir de dois conjuntos) e **Ordenar** (Maior investimento · Mais <resultado> · Menor <custo> · Maior CTR · Melhor avaliação, guardada por pessoa); abrir um conjunto na tabela segue filtrando e fechar tira; "Mostrar todos" limpa o filtro sem fechar as linhas. Grade de colunas de 220 px no mínimo (4 a 1280), a mesma dos anúncios do Mercado (PD-178), cartões em cascata e a miniatura que sobe de baixo para cima com o selo chegando no fim; reordenar até 20 desliza. Trocar a visão cruza por opacidade. Os gráficos por criativo viram rankings com a miniatura e a parte no total; idade e gênero seguem. **O que os criativos dizem**: o quadro 2 × 2 com o tom de cada quadrante e a miniatura de cada criativo; Para parar com a miniatura; O que testar com as barras e a fase enquanto a IA lê. **Gaveta** de 560 px: player em oceano (vídeo mudo em laço ao abrir, Pausar, barra do andamento em ciano; imagem e carrossel na prévia grande), avaliação e saturação com o porquê, investimento, resultado e custo que rolam, **Análise do criativo** (resumo em 15/24, Dor ou oferta, Gancho, Chamada para ação e Formato em linhas, Ângulos, Gatilhos e Elementos em tags, Frente ao cliente ideal no poço, transcrição recolhida, a leitura da IA com a data), texto do anúncio, os outros números, por dia, os últimos 7 dias e idade e gênero (investimento e resultado); "Perguntar à IA sobre este criativo" fixo no pé.
  Why: pedido do William (ver a prévia, o melhor e o pior de cara, filtrar pelo conjunto) e direção visual de 20/10 › 3.5 e 5; o momento autoral da tela é a grade que sobe (PD-163).
  Impacts: `campanha-empresa-real.tsx` · `criativos/*` · `components/controle-segmentado.tsx` · `CabecalhoDaPagina`, `EstadoVazio` (forma grade e gráfico) e o `Selo` de `widgets/tom.tsx` da base · `scripts/e2e/conta.e2e.mjs` (a ordem, o controle, o player e as fotos depois da subida).
  States novos: carregando com a geometria da grade (miniatura 4:5, nome e números) · vazio do bloco ("Nenhum anúncio com investimento") · filtro sem criativo ("Nenhum criativo neste conjunto" + Mostrar todos) · matriz sem pontos ("Nenhum ponto para a matriz") · vídeo que a Meta não entrega (fica a prévia) · movimento reduzido (vídeo parado com Tocar; nada sobe) · IA lendo o criativo ("Lendo o criativo, o texto do anúncio e o dossiê da empresa…").

```
┌ Anúncios e criativos   7 com investimento · resultado: conversas   [▦ Cartões][≡ Lista][⋰ Matriz] ┐
│ Conjunto [Todos 7] [Fortaleza 40 km 3] [Lookalike 4]                  [Maior investimento ▾]        │
│ Só os criativos de Fortaleza 40 km: 3 de 7.  ✕ Mostrar todos                                         │
│ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐   a miniatura sobe de baixo para cima, em cascata        │
└──────────────────────────────────────────────────────────────────────────────────────────────────────┘
gaveta 560
┌ Vídeo V2                                             ✕ ┐
│ Ativa  Conjunto: Fortaleza 40 km  No ar desde 12 out   │
│ ┌──────────── player na névoa ─────────────┐          │
│ │  vídeo mudo em laço     [Pausar]  Sem som │          │
│ └───────────────────────────────────────────┘          │
│ [● Acima da média] Custo por conversa 25% abaixo…     │
│ Investimento │ Conversas │ Custo por conversa          │
│ Análise do criativo                         Refazer   │
│ resumo · linhas · tags · frente ao ICP · transcrição  │
│ Texto do anúncio · os outros números · gráficos       │
├────────────────────────────────────────────────────────┤
│                  (Perguntar à IA sobre este criativo)  │
└────────────────────────────────────────────────────────┘
```
- 2026-10-21 — **Polimento final: ações pelo cabeçalho da base e o cartão do criativo.** Status: Implementado. As três ações (Perguntar à IA, Pedir ao agente, Criar relatório) saem do limite de largura próprio: o `CabecalhoDaPagina` põe as ações embaixo do resumo quando não cabem ao lado e quebra a linha dentro da tela. Cartão do criativo (o do widget, em Cartões): nome 14/500, detalhe e rótulos em 12, no hover sobe 2 px com a sombra de nível 2; na Lista, a miniatura tem 40 px. Why: em 390 px a busca e as ações ficavam entre o h1 e o resumo, e com três ações o grupo estourava a largura; direção visual › 3.5. Impacts: `campanha-empresa-real.tsx` · `components/shell/cabecalho-da-pagina.tsx` · `components/widgets/cartoes.tsx` · `components/widgets/tabela.tsx`.
- 2026-10-21 — **Ciclo de referência (duas rodadas, Motion · Foreplay · typeUI · affectUI).** Status: Implementado. Rodada 1: o cartão do criativo na grade do Desempenho ganha respiro (corpo de 10 para 14 px, 12 px entre nome, números e minilinha, como `motion-grade-de-criativos-com-metricas`), só na grade da tela, sem mexer no widget (PD-104); os melhores criativos da conta mostram os mesmos quatro números da campanha e a minilinha, com o detalhe curto ("Custo 40% abaixo da campanha") que não corta em 220 px; o player da gaveta sai do palco em oceano com faixas pretas e vira o criativo recortado no raio, com sombra de nível 1 e o contorno de 1 px a 6%, sobre a névoa (`typeui-contorno-de-imagem`); a campanha carregando mostra a geometria final (cabeçalho, seis números, gráfico e achados, conjuntos e grade) no lugar de um bloco único. Rodada 2: os esqueletos da grade e dos melhores seguem o cartão novo (4:5, quatro números em 2 × 2 e a minilinha), a gaveta chega em 360 ms na curva de chegada e sai em 240 ms (direção visual › 4, ênfase), e ao abrir pelo mouse ou pelo endereço o foco vai ao título (o Fechar com anel de foco só pelo teclado). Why: comparação lado a lado com as referências da direção visual de 20/10 para o vídeo de 21/10. Impacts: `criativos/grade-de-criativos.tsx` · `criativos/melhores-criativos.tsx` · `criativos/detalhe-do-criativo.tsx` · `criativos/criativos-da-campanha.tsx` · `campanha-empresa-real.tsx` · `scripts/e2e/conta.e2e.mjs` (`E2E_ATE=desempenho` e as fotos do ciclo). Fica para a biblioteca de widgets: rótulo "7 dias" na minilinha do cartão e a faixa de KPI que escolhe a métrica do gráfico (pede `aoMudar` no `GraficoPorDia`).


---

## SCREEN 03 Commerce · PD-006 · PD-009 · PD-075

Purpose: sem conector de loja, dizer com honestidade que não há loja conectada, o que a área vai mostrar com uma loja e onde estão os números de hoje; com loja, responder "quanto a loja vendeu, o que vendeu, quem comprou e o que na loja atrapalha a venda" (o desenho de 28/09, no Decision log).
Entry: paleta (Dashboards › E-commerce) · predefinido E-commerce em Dashboards (mostra o conector que falta) · endereços `/commerce/*`.
Context: empresa. Perguntar à IA abre com "Loja: nenhuma conectada" e "Shopify e Nuvemshop: em breve".
User sees (sem loja, em todas as abas e no detalhe do produto): 1 trilha Dashboards › E-commerce, título e "**Nenhuma loja conectada.** Com uma loja conectada, receita, pedidos e produtos da {empresa} aparecem aqui, ao lado da mídia. As conversões (ou Os leads) da {empresa} estão em Desempenho." · 2 **Com a loja conectada**: uma linha por aba (Visão geral · Produtos · Clientes · Auditoria) · 3 **Lojas**: Shopify e Nuvemshop, "Em breve" · 4 **Enquanto isso**: Ver Desempenho · Abrir Integrações (`?categoria=ecommerce`).
Primary actions: Ver Desempenho · Abrir Integrações.
Secondary actions: Perguntar à IA.
Output: a pessoa sabe o que falta e onde estão os números de hoje.
Next: 02 · 14.
States: sem loja (o único estado até haver conector · PD-095). Com loja (contrato de 28/09): sync parcial por loja · sem GA4 · devoluções indisponíveis na fonte · verificação não medida · achado da auditoria já tratado.
Vigente desde 2026-10-16 (PD-087 · PD-095): nenhuma loja tem conector; o explorador e as abas com número voltam quando Shopify ou Nuvemshop conectarem.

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

- 2026-10-16 — **E-commerce sem loja (PD-087 · PD-095)** (`commerce-screen.tsx` e as três abas · `sem-loja.tsx`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: nenhuma loja tem conector, então `/commerce`, `/commerce/produtos`, `/commerce/clientes`, `/commerce/auditoria` e o detalhe do produto mostram o mesmo estado: "Nenhuma loja conectada.", o que a área vai mostrar com loja (uma linha por aba), Shopify e Nuvemshop "Em breve", Ver Desempenho e Abrir Integrações (`?categoria=ecommerce`). Trilha Dashboards › E-commerce. Texto no canvas, sem moldura, sem ícone em quadrado e sem tracejado (não é a lacuna de uma fonte que existe · PD-046). Os componentes que liam `mocks/commerce` saíram; o desenho com loja (acima) fica como contrato para quando houver conector. A tela é dela mesma: a shell não a troca pela lacuna da Meta Ads.
  - Why: PD-095 e PD-087; E-commerce mostrava receita, pedidos e clientes de exemplo.
  - Impacts: 03.2 (mesmo estado) · 16 (predefinido E-commerce com o conector que falta) · 14 (categoria E-commerce "Em breve").

```
Dashboards › E-commerce
E-commerce
Nenhuma loja conectada. Com uma loja conectada, receita, pedidos e produtos da Loja X
aparecem aqui, ao lado da mídia. As conversões da Loja X estão em Desempenho.

Com a loja conectada
 • Visão geral: receita, pedidos, ticket médio e conversão por dia, por produto, categoria ou canal.
 • Produtos: o que mais vende, o que parou de vender e o que esgotou ainda recebendo visita.
 • Clientes: a base com compra, a recompra e quem parou de comprar.
 • Auditoria: vitrine, eventos de compra e pixel da Meta conferidos; cada problema vira um achado.
Lojas
 Shopify ................................................ Em breve
 Nuvemshop .............................................. Em breve
Enquanto isso
 [Ver Desempenho] (Abrir Integrações)
```

- 2026-10-20 — **Com a Nuvemshop conectada (PD-124)**
  Status: Implementado
  Date: 2026-10-20
  Decision: a tela de E-commerce lê as conexões. Com a Nuvemshop conectada: "Nuvemshop conectada." no cabeçalho, "Os números da loja" com Abrir o dashboard E-commerce e Produtos que mais vendem, e a lista de lojas com o estado e a conta. Sem loja, segue o estado vazio, com "Conectar a Nuvemshop" quando o app está configurado (senão, "Abrir Integrações"). As abas próprias (Produtos, Clientes, Auditoria, detalhe do produto) seguem sem número até ter contrato novo.
  Why: a loja conectada não pode continuar dizendo "nenhuma loja"; os números já existem nos dashboards prontos (PD-127).
  Impacts: `src/features/commerce/sem-loja.tsx`

---

## SCREEN 03.2 Product Detail · PD-006 · PD-009 · PD-016

Vigente desde 2026-10-16 (PD-087 · PD-095): sem conector de loja, `/commerce/products/:id` mostra o mesmo estado do 03 ("Nenhuma loja conectada"); o contrato abaixo vale quando houver loja.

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

- 2026-10-16 — **Sem loja, o mesmo estado do 03 (PD-087 · PD-095)** (`product-detail-screen.tsx` · `sem-loja.tsx`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: sem conector de loja não há produto para abrir: o detalhe mostra "Nenhuma loja conectada", o que a área vai mostrar, as lojas "Em breve", Ver Desempenho e Abrir Integrações. O detalhe de exemplo (funil, campanhas que levam ao produto, seed) saiu do código; o desenho acima vale quando houver loja.
  - Why: PD-095 e PD-087.
  - Impacts: 03 · 02.3 (sem produtos relacionados).

---

## SCREEN 04 Intelligence Feed · PD-004 · PD-008 · PD-044 (Achados: fora do menu, "ver todos" do Início)

Purpose: lista priorizada do que as regras encontraram na Meta Ads (precisa de ação, para saber, oportunidades), com a triagem e o que foi resolvido nos últimos 30 dias.
Entry: Início (Ver todos os achados) · sino (achado novo em Precisa de ação) · trilha do 04.1 · paleta. No menu acende Início (PD-044).
Context: empresa · filtro. Perguntar à IA abre com "N abertos" e os 5 primeiros títulos.
User sees: 1 trilha Início › Achados, título, resumo ("N abertos · M altas"; nada aberto, "Nada precisa de atenção.") e o filtro · 2 grupos **Precisa de ação · Para saber · Oportunidades** (grupo vazio não aparece) · 3 linha: marca de severidade, título (link), "{entidade} · desde {dia}", `dado:`, nota (em acompanhamento e a data · adiado até · Nª vez em 30 dias) e "⋯".
Primary actions: linha → 04.1 · "⋯" Adiar 7 dias · Resolver · Reabrir (no resolvido), com Desfazer.
Secondary actions: filtro (Abertos · Em acompanhamento · Adiados · Resolvidos nos últimos 30 dias) · Perguntar à IA.
Output: achado escolhido · fila triada, no banco.
Next: 04.1.
States: sem dado da Meta Ads (lacuna da fonte) · fonte em falha com dado (faixa) · carregando · falha ("Não foi possível carregar os achados." + Tentar de novo) · nada aberto ("Nada fora do esperado na Meta Ads. As regras rodam a cada sincronização.") · filtro vazio ("Nenhum achado em {filtro}.") · triagem que falha ("Não foi possível agora. Tente de novo." · "Este achado já voltou a abrir.").
Vigente desde 2026-10-16 (PD-087): só os achados da empresa aberta, gerados no banco (`interno.detectar`); domínio, tipo e fonte saem dos filtros (uma fonte só).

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

- 2026-10-16 — **Só dado real e a trilha (PD-087)** (`intelligence-screen.tsx` · `achados-empresa-real.tsx` · `components/achado-linha.tsx`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: a rota só abre os achados da empresa aberta; o feed de exemplo (seed e a fila de triagem no navegador) saiu do código. Trilha Início › Achados no topo. Filtro Abertos (inclui os em acompanhamento) · Em acompanhamento · Adiados · Resolvidos nos últimos 30 dias. Grupos Precisa de ação · Para saber · Oportunidades, por severidade e depois o mais recente; grupo vazio não aparece. Triagem pelo "⋯" (Adiar 7 dias · Resolver · Reabrir), com a nota "Adiado até {dia}." e Desfazer por 8 s. Falha com Tentar de novo.
  - Why: Achados mora fora do menu, abaixo do Início (PD-044), e a tela real não tinha o caminho de volta; PD-087.
  - Impacts: 01 (Ver todos os achados) · 04.1 · 15 (achado novo leva ao detalhe).

```
Início › Achados
Achados                                                        (Abertos ▾)
3 abertos · 1 alta
┌ Precisa de ação · 2 ──────────────────────────────────────────────────┐
│ ⚠ CPA +40% na Prospecção BR                                         ⋯ │
│   Prospecção BR · desde 14 out                                        │
│   dado: CPA R$ 70 nos últimos 7 dias vs R$ 50 nos 7 anteriores        │
│   2ª vez em 30 dias                                                   │
└───────────────────────────────────────────────────────────────────────┘
┌ Para saber · 1 ┐        (Oportunidades: some quando vazio)
⋯ → Adiar 7 dias · Resolver   (resolvido: Reabrir)   nota "Adiado até 23 out."  Desfazer
```

---

## SCREEN 04.1 Insight Detail · PD-004 · PD-008 · PD-016

Purpose: explicar um achado em camadas (detecção, dado, leitura da IA) e levar à ação com a evidência à vista: investigar, pedir ao agente, registrar a decisão ou triar.
Entry: 04 · Insights do Início · Achados da campanha (02.3) · ⚠ do Desempenho · sino · relatório.
Context: empresa · achado (regra · entidade · conta · período da detecção). Perguntar à IA abre com o achado como entidade (`insight`), o título e o dado.
User sees: 1 trilha Início › Achados › {título}, marca e título, "{Severidade}, {grupo} · {entidade}, Meta Ads, desde {dia}", o estado (Aberto · Visto · Adiado até · Em acompanhamento · Resolvido) e "Nª vez em 30 dias" · 2 **Detecção**: regra, fonte e conta, valor contra a referência (antes ou meta), período e limite, `dado:` e a série por dia que a regra leu · 3 **Leitura da IA**: interpretação, hipótese, recomendação, "Escrita em {dia}, com o dado da detecção." e Perguntar sobre ele · 4 **Em acompanhamento** (decidido: o texto, o critério, "Verificar em") · 5 ações · 6 **Histórico** (o que aconteceu e quem fez).
Primary actions: Investigar (campanha → 02.3 · conta → 02 · fonte → 14) · Pedir ao {agente} (→ `/agents/<id>?achado=<id>`) · Registrar decisão (diálogo: o que foi decidido e o critério; 7 dias em acompanhamento).
Secondary actions: Adiar 7 dias · Resolver · Reabrir · "⋯": Criar relatório e Ajustar a meta (regras G e B) ou Ver as regras de detecção (→ 07).
Output: decisão ou status registrados no banco, com histórico. Nada é aplicado na Meta Ads: a conexão só lê (PD-090).
Next: 02.3 · 02 · 14 · 06.1 · 08 · 07 · 04.
States: abrir achado aberto o marca como Visto · achado não encontrado ("Ele pode ter sido resolvido há mais de 30 dias." + Voltar aos Achados) · sem dado da Meta Ads (lacuna) · carregando · falha (Tentar de novo) · sem leitura da IA (o bloco não aparece) · achado de fonte ou de qualidade (sem agente) · decidido (sem Registrar decisão) · adiado (sem Adiar) · resolvido (só Reabrir) · recorrente ("2ª vez em 30 dias").
Vigente desde 2026-10-16 (PD-087 · PD-090): a prévia de ajuste e a proposta do agente na prévia (04.2) não existem na tela real; a proposta do agente fica registrada no achado.

Decision log
- 2026-09-19 — Action Preview é camada contextual sobre o Detail (estado atual → mudança → confirmar → registro), sem rota própria; a evidência permanece visível ao confirmar. Sem tela 04.2.
- 2026-09-19 — Implementada (alta fidelidade) sobre `src/mocks/intelligence.ts` (7 itens abertos; ids referenciados por Home, Explorer e Campaign Detail). Estrutura vertical: header (severidade · título · tipo e status como badges · entidade linkada · fonte · desde · "Nª vez em 30d") → DETECÇÃO (regra + id · métrica atual vs referência · janela · fonte/conta · mini chart com limite e meta) → EVIDÊNCIA (DADO · INTERPRETAÇÃO · HIPÓTESE; sem interpretação → aviso "dados insuficientes") → RECOMENDAÇÃO em bloco destacado com "evidência:" + ações → Histórico.
- 2026-09-19 — Action Preview = Dialog (shadcn) com estado atual · proposta editável (budget) ou fixa (pause) · impacto estimado · Confirmar registra no histórico ("registrado, sem execução na plataforma"). Ignorar / Snooze 7d / Resolver mudam status local e registram no histórico.
- 2026-09-21 — Critique Impeccable (19/40) → correções: (a) **o registro passa a durar**: decisões (Action Preview, ignorar, snooze, resolver) vivem na fila de triagem compartilhada, não em estado da tela — confirmar, navegar e voltar não apaga mais a linha, e confirmar leva o item a "Visto"; (b) **a copy do diálogo dizia o oposto da verdade** ("Nada muda na plataforma sem a sua confirmação" — com a confirmação também não muda): passa a "Esta ação **não é enviada ao {fonte}**. Confirmar registra a decisão no histórico do item", e o botão vira **"Registrar decisão"**; (c) **autoria das camadas** (PD-008 estava satisfeito espacialmente e falhava semanticamente): "Evidência · dado medido · interpretação e hipótese por IA", "Recomendação · IA, apoiada na evidência acima" e, no diálogo, "projeção da IA sobre o histórico, não um resultado medido"; (d) desfazer + `aria-live` como no Feed; (e) ações divididas em duas linhas — sobre o insight e **Triagem**, esta com "Ajustar meta ou regra" → Goals (ação secundária que o contrato pedia e não existia) e "+ Report"; (f) campo da proposta com `inputMode` numérico, validação e reset ao reabrir (Cancelar guardava o valor editado); diálogo declara `aria-modal`; (g) "Snoozed 7d" vira "Adiado 7d"; alvos de 32px; anel de foco no link da entidade e no "Voltar ao Feed".
- 2026-09-21 — **Severidade sai da regra citada.** O seed marcava CPL +21% como alta, mas G2 só classifica alta a partir de 30% acima da meta (o item está +29%); G1 idem para o ROAS (gap 15% < 20%); C2 é sempre alta e o Produto Z estava como média. As três foram alinhadas às regras de `detection-rules.md` e o texto da regra passou a pt-BR — é a linha de auditoria da tela, a que mais precisa ser lida. A frase executiva da Home deixa de ter o número fixo e passa a derivar da fila (`summaryFor`).
- 2026-09-21 — O feed passa a respeitar o on/off de regra de Goals (PD-020): item cuja regra está desligada não aparece aqui nem na Home. Antes o switch em Goals não tinha efeito observável.
- 2026-09-21 — **Linguagem de painel (PD-024)**: Detecção, Evidência e Histórico em cartões; **Recomendação em cartão navy** (mesma ênfase do cartão da Receita no Início) com as ações e a triagem dentro. "Snooze 7d" → "Adiar 7d".
- 2026-09-22 — Critique P2: **uma primária por achado**. Regra de custo (G2 · D2 · B1) → o ajuste ("Ajustar orçamento"); senão, o agente da hipótese; senão, Investigar. "Perguntar à IA" é a secundária; o resto (Investigar/agente/ajuste não primário, Ajustar meta ou regra, Incluir em relatório) fica em "Mais"; a triagem vira o menu "Status: Aberto ▾" (Ignorar · Adiar 7 dias · Resolver). De 9 ações visíveis para 3 + status.
- 2026-10-19 — **Verificação da decisão na data (L-010 · PD-098).** Na data em `decisao.verificarEm`, a rodada de sincronização relê a regra (`interno.verificar_decisoes`, depois de `interno.detectar`): se parou de disparar, o achado vira Resolvido; se ainda dispara, volta a Precisa de ação (`aberto`), a decisão sai do achado, o histórico guarda a decisão e o resultado, e o sino avisa quem é da empresa (uma vez por achado e data). O critério escrito fica para a pessoa: quem confere é a regra.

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

- 2026-10-16 — **Visto ao abrir, Pedir ao agente e só dado real (PD-087 · PD-090)** (`insight-detail-screen.tsx` · `achado-empresa-real.tsx` · `achado-texto.ts` › `agenteDoAchado` · `public.triar_achado`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: a rota só abre o achado da empresa aberta; o detalhe de exemplo (prévia de ajuste, proposta do agente, fila no navegador) saiu do código. Abrir um achado aberto o marca como **Visto** uma vez (o histórico registra "Marcado como visto" e quem viu); o banco só aplica o visto em achado aberto, então ele não desfaz um Adiar ou Resolver que chegue antes. Ações: Investigar; **Pedir ao {agente}** (regra do CTR vai ao Analista de criativos; custo, resultado e ritmo, ao Analista de mídia paga; achado de fonte ou de qualidade não tem agente); Registrar decisão; Adiar 7 dias; Resolver (resolvido: Reabrir). No "⋯": **Criar relatório** e "Ajustar a meta" (regras G e B) ou "Ver as regras de detecção". Trilha Início › Achados › título. Falha com Tentar de novo.
  - Why: revisão da frente (o visto chegando depois do Adiar reabria o achado); PD-031 (a triagem); PD-090 (o agente parte do achado, com ele no contexto).
  - Impacts: 06.1 (lê `?achado=` e manda `contexto.achado` ao servidor) · 08 (relatório com a entidade) · `triar_achado` (quem redefinir a função mantém a regra do visto).

```
Início › Achados › CPA +40% na Prospecção BR
⚠ CPA +40% na Prospecção BR
Alta, precisa de ação · Prospecção BR, Meta Ads, desde 14 out
Visto · 2ª vez em 30 dias
┌ Detecção ─────────────────────────────────────────────────────────────────┐
│ Regra   Alta em métrica de custo      Fonte e conta  Meta Ads, Prospecção BR│
│ Valor   R$ 70 vs R$ 50 antes          Período  8–14 out vs 1–7 out · limite +20% │
│ dado: CPA R$ 70 nos últimos 7 dias vs R$ 50 nos 7 anteriores              │
│ ▁▂▃▅▆▇ CPA por dia nos dias que a regra leu                               │
└───────────────────────────────────────────────────────────────────────────┘
┌ Leitura da IA ────────────────────────────────────────────────────────────┐
│ INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO                                    │
│ Escrita em 14 out, com o dado da detecção.   Perguntar sobre ele          │
└───────────────────────────────────────────────────────────────────────────┘
[Investigar] (Pedir ao Analista de mídia paga) (Registrar decisão) (Adiar 7 dias) Resolver  ⋯
                                         ⋯ → Criar relatório · Ajustar a meta (G e B) ou Ver as regras de detecção
Histórico   15 out  Marcado como visto, por {pessoa}
            14 out  Detectado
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
States: sem contexto (global: sugere perguntas da company) · **contexto desatualizado** (tela atrás mudou: banner "Contexto: Campanha X · tela atual: Campanha Y → [Atualizar contexto] · nova conversa") · dados insuficientes (DADO parcial + aviso) · fonte stale / desconectada (aviso na resposta) · fora dos dados disponíveis (diz o que não sabe; nunca inventa métrica) · **status operacional** ("Consultando Meta Ads…" · "Comparando períodos…" · "Buscando metas…" · "Preparando análise…"; nunca raciocínio interno como conteúdo) · tracking insuficiente (relação indisponível + CTA) · erro · **desde 2026-10-16** (PD-087 · PD-088 · PD-089): sem a Meta Ads conectada (responde com o print e a pergunta e avisa) · IA desligada no espaço (Conectar o OpenRouter ou a quem pedir) · leitura do painel falhou (Tentar de novo) · sem empresa (Criar empresa) · imagens subindo (um envio por vez) · a conta do OpenRouter recusou (chave, saldo, modelo: o motivo e Abrir Integrações).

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
- 2026-10-16 — **Só dado real, imagem na pergunta e a IA do espaço (PD-087 · PD-088 · PD-089)**
  Status: Implementado
  Date: 2026-10-16
  Decision:
  - Um painel só, o real (`ask-panel-empresa-real.tsx`). Saem o painel de exemplo (`ask-panel.tsx`), o roteiro por regex (`features/ask-ai/runtime/*`) e o `ScriptedTransport`. Saldo, custo e modelo vêm de `useIa`; as sugestões são por tela, sem número, no vocabulário da empresa (`lib/ia/sugestoes.ts`); o status é lido das consultas que chegam ("Consultando Meta Ads…", "Lendo a imagem…", "Preparando a resposta…").
  - Abaixo do campo, discreto: "{modelo} responde · 1 crédito por resposta com dado". Resposta sem dado mostra "Onde conferir" no lugar de "1 fonte consultada".
  - **Imagem (PD-089)**: até 4 por pergunta, pelo clipe, colando ou soltando em qualquer ponto da conversa (fora do painel o navegador segue o padrão), com miniaturas que dá para tirar. Sobem para o banco e a mensagem leva só a referência; o histórico mostra a imagem, ou "Imagem indisponível" quando ela não abre. Modelo que não lê imagem desliga o clipe com a dica "O modelo que responde neste espaço não lê imagem.". Pergunta só com imagem ganha o título "Imagem anexada".
  - **Um envio por vez**: enquanto as imagens sobem, sugestões, próximas perguntas, Nova conversa e a lista de conversas ficam desligadas; depois do upload o envio confere de novo a conversa, a resposta em andamento e o saldo. Se não sai, o campo guarda texto e imagens, e tentar de novo reaproveita as que já subiram.
  - **Sem a Meta Ads conectada** (ou na primeira sincronização), a conversa abre do mesmo jeito: a IA lê o print e a pergunta e diz em uma frase que os números da conta entram ao conectar. Nota acima do campo: "A Meta Ads ainda não está conectada nesta empresa. A IA responde com o que você mandar, como o print do Gerenciador de Anúncios, e passa a ler os números da conta quando ela estiver conectada." com o link "Conectar a Meta Ads" (Integrações › Mídia). Substitui "Ainda não há dado da {empresa} para ler." (2026-09-29).
  - **IA desligada** (sem chave do espaço nem da plataforma · PD-088): quem gerencia o espaço vê "Conecte o OpenRouter para a IA responder." com Conectar o OpenRouter (→ Integrações › Inteligência artificial); os outros leem "A IA ainda não foi ligada neste espaço. Peça a {nome de quem gerencia} para conectar o OpenRouter.". O 503 `ia_sem_configuracao` no meio da conversa mostra o mesmo aviso, compacto. Substitui "O Perguntar à IA ainda não está disponível para a {empresa}.".
  - **Leitura do painel falhou** (`/conexoes` ou `/ia`): "Não foi possível abrir a conversa agora." com Tentar de novo, que relê as duas; reabrir o painel e voltar à janela também releem. **Sem empresa** (`AskPanelSemEmpresa`): "A IA responde sobre os dados de uma empresa. Crie a primeira empresa do espaço para perguntar." com Criar empresa (some em /onboarding).
  - **Painel e expandido são a mesma conversa montada**: ela é desenhada uma vez e muda de lugar entre os dois, então expandir, recolher e fechar não perdem o rascunho, as imagens escolhidas, o envio em andamento nem o erro dele. O expandido tem um X só (fecha o painel) e Recolher, e abre com o foco no campo.
  Why: PD-087 (nada inventado), PD-088 (a IA é a do espaço, pelo OpenRouter) e PD-089 (o print das campanhas é o jeito mais rápido de mostrar o que a pessoa vê, inclusive de uma conta ainda não conectada). A revisão mostrou que dois envios ao mesmo tempo cobravam duas vezes ou mandavam a pergunta para uma conversa fora da tela, que o navegador abria o arquivo solto fora do campo, que uma falha da API deixava o esqueleto para sempre, que o que a pessoa ainda não tinha enviado sumia ao mudar de tamanho e que o segundo X do expandido só recolhia.
  Impacts: `ask-panel-empresa-real.tsx` · `ask-conversation.tsx` · `ask-panel-sem-dado.tsx` · `app-shell.tsx` (só a troca do painel) · `lib/ia/*` · `lib/conta/ia.ts` · `lib/conta/anexos.ts` · `server/rotas/ia.ts` · `server/ia/copiloto.ts`; saem `ask-panel.tsx` e `features/ask-ai/runtime/*`.

```
┌ Perguntar à IA                      Expandir  ✕ ┐
│ Contexto                          Nova conversa │
│ [Loja Teste] [Desempenho] [1–16 out] +2         │
├─────────────────────────────────────────────────┤
│                   ┌ [img] campanhas.png      ┐  │
│                   └ o que este print diz?    ┘  │
│ Consultou Meta Ads ▾                            │
│ dado: No print, investimento R$ 1.234 …         │
│ Na Meta Ads, CPA R$ … no mesmo período.         │
│ 1 fonte consultada ▾                 ⧉  👍  👎  │
├─────────────────────────────────────────────────┤
│ (sem Meta) A Meta Ads ainda não está conectada… │
│            Conectar a Meta Ads                  │
│ [Qual conjunto…?] [Comparar com…]               │
│ ┌ [mini][mini] ✕                             ┐  │
│ │ Pergunte sobre Desempenho…                 │  │
│ │ 📎 Enter envia; Shift+Enter quebra    (↑)  │  │
│ └────────────────────────────────────────────┘  │
│   GPT-6.1 Sol responde · 1 crédito por resposta │
│   com dado                                      │
└─────────────────────────────────────────────────┘

IA desligada (quem gerencia)    Leitura falhou                Sem empresa
┌ Perguntar à IA          ✕ ┐   ┌ Perguntar à IA          ✕ ┐   ┌ Perguntar à IA          ✕ ┐
│ Conecte o OpenRouter para │   │ Não foi possível abrir a  │   │ A IA responde sobre os    │
│ a IA responder.           │   │ conversa agora.           │   │ dados de uma empresa. …   │
│ [Conectar o OpenRouter]   │   │ [Tentar de novo]          │   │ [Criar empresa]           │
└───────────────────────────┘   └───────────────────────────┘   └───────────────────────────┘
```

- 2026-10-16 — **Revisão: a resposta que chega, o motivo do OpenRouter e as fontes lidas** (`server/ia/copiloto.ts` · `server/rotas/ia.ts` · `server/ia/modelo.ts`)
  Status: Implementado
  Date: 2026-10-16
  Decision:
  - A resposta do `responder` é lida por `lerResposta`, que aceita null nos opcionais e corta no limite ("…" no texto; KPIs, sugestões, colunas e linhas além do limite saem). Antes, com o GPT-6.1 Sol (o padrão), quase toda resposta virava "Não consegui responder agora.", e um nome de campanha com mais de 40 caracteres na tabela derrubava a resposta em qualquer modelo.
  - Quando o OpenRouter recusa a chamada pela conta, a resposta diz o motivo no lugar de "Tente de novo em instantes." e o link de baixo vira "Abrir Integrações" (→ Integrações › Inteligência artificial): chave recusada ("O OpenRouter recusou a chave da IA. Quem gerencia o espaço conecta de novo em Integrações › Inteligência artificial."), conta sem crédito ("A conta do OpenRouter está sem crédito. Quem gerencia o espaço põe saldo no OpenRouter ou troca a chave em Integrações › Inteligência artificial.") e modelo indisponível ("O modelo escolhido não está disponível no OpenRouter agora. Quem gerencia o espaço troca o modelo em Integrações › Inteligência artificial."). Nada é cobrado.
  - A linha de fontes sai do que a API viu ler: "Meta Ads · conta · período" só quando uma ferramenta leu a conta com dado, ", com print anexado" quando a pergunta trouxe imagem, "Print anexado · período" quando a resposta veio só do print, e "Contexto da conversa" quando nada foi lido.
  Why: revisão de 2026-10-16 (o custo do OpenRouter era gasto e nada era entregue; a pessoa repetia a pergunta sem saber que a causa era a conta do OpenRouter; "fontes: Meta Ads" aparecia sem a Meta Ads conectada).
  Impacts: 06.1, 16.2 e 08 (o mesmo motivo do OpenRouter) · `motivoDoOpenRouter` e `TEXTO_DO_OPENROUTER` em `server/ia/modelo.ts`.
- 2026-10-16 — **Revisão: a nota sem Meta Ads separa importando e quem conecta** (`ask-panel-empresa-real.tsx` · `server/ia/copiloto.ts`)
  Status: Implementado
  Date: 2026-10-16
  Decision: a nota acima do campo sem dado da Meta Ads tem três casos. **Importando o histórico** (primeira sincronização): "A Meta Ads está importando o histórico da {conta}. Até terminar, a IA responde com o que você mandar, como o print do Gerenciador de Anúncios.", sem link. **Não conectada, Administrador**: o texto de sempre com "Conectar a Meta Ads". **Não conectada, Membro**: "A Meta Ads ainda não está conectada nesta empresa. A IA responde com o que você mandar, como o print do Gerenciador de Anúncios; peça ao Administrador da empresa para conectá-la em Integrações.", sem link. A resposta da IA segue o mesmo caso: importando, diz que os números entram quando a importação terminar. O contexto da tela vai cortado nos limites da API (escopo de 60 caracteres, 12 detalhes de 200), e a API corta em vez de recusar; a central de Dashboards junta numa linha os predefinidos que precisam de conector.
  Why: revisão de 2026-10-16. Durante a importação a nota dizia "ainda não está conectada" e oferecia conectar (a J12 pede "importando o histórico", como o Marketing OS já fazia); o Membro era levado a Integrações, onde não há botão para ele. Na central de Dashboards, 13 detalhes faziam toda pergunta voltar "Encurte o texto", e encurtar não resolvia.
  Impacts: `useAskScreenContext` (`ask-context.tsx`) · `ContextoDaTela` (`server/rotas/ia.ts`) · 16 (contexto da central).
- 2026-10-20 — **Caixa de conversa única, widgets na resposta e os defeitos da reunião de 19/10 (PD-104 · PD-105 · PD-106)**
  Status: Implementado
  Date: 2026-10-20
  Decision: o campo vira a caixa única (`components/conversa/caixa-de-conversa.tsx`): texto, microfone com ditado em português (some sem a Web Speech API; "Ouvindo…" enquanto dita; o texto entra no campo e não envia sozinho), imagens e as próximas perguntas. A IA pode chamar `mostrar_widget`: o servidor monta o widget da biblioteca com o dado do banco (números com minilinha, linha com o anterior, ranking, tabela, rosca, funil, dispersão, grade de criativos com a miniatura, cascata e progresso da meta) e a conversa o desenha entre a evidência e os números; o Copiar leva o widget em texto. Saudação e falha saem sem o rótulo "dado:"; a falha tem **Tentar de novo** (a mesma pergunta). O detalhe da consulta sai com acento e reais ("Custo por conversa R$ 7,57"), nunca a chave crua. Sai a nota de créditos e o custo do rodapé (fica "<modelo> responde"); a pergunta não é bloqueada por saldo.
  Why: pedidos da reunião (microfone, mais visual, miniatura no chat) e os defeitos 1 e 11. A resposta que falhava tinha um campo torto em `responder` e a conversa parava ali; agora só para com resposta válida.
  Impacts: `ask-conversation.tsx` · `ask-answer.tsx` · `ask-panel-empresa-real.tsx` · `server/rotas/ia.ts` · `server/ia/copiloto.ts` · `server/ia/widgets.ts`.


- 2026-10-20 — **Conversa vinda do Início (PD-135; desde 21/10, "Abrir no Perguntar à IA" no topo da conversa cinema · PD-186).** A caixa do Início pergunta pela mesma rota e grava a mesma conversa; "Ver a conversa inteira" abre este painel expandido com o id e as mensagens dela (sem esperar a gravação no banco) e o contexto do Início, para continuar. No Início com dado o botão Perguntar à IA do topo sai e o "/" leva à caixa da página; nas outras telas nada muda.
- 2026-10-21 — **Coluna de leitura no expandido e criativos com miniatura (PD-160 · PD-161).** O expandido passa de 768 para 720 px, a coluna de todas as conversas; o painel segue na largura dele. A caixa ganha o acabamento da direção visual e o microfone com as barras da marca (nunca vermelho; Esc para). Resposta sobre criativos traz a grade com a miniatura; tabela, ranking e dispersão por anúncio também levam a miniatura.
- 2026-10-21 — **A resposta na ordem da direção visual, com as barras trabalhando (PD-165).** Status: Implementado. A resposta (`features/ask-ai/resposta-da-ia.tsx`, a mesma do Início) segue: trabalho (as barras que sobem e a fase com brilho; pronta, a linha vira "Copiloto de Growth" e "pronto em 6s"), "✓ Consultou …" que abre o detalhe, a frase do dado sem o rótulo (14 px no painel, 15 no expandido), os widgets depois dela (entram com opacidade e escala), interpretação e hipótese com o prefixo, a recomendação como próximo passo numerado com os botões, e as ações da mensagem (fontes à esquerda; copiar que vira ✓, perguntar de novo, Útil e Não útil à direita, no hover e sempre na última). A pergunta saindo já mostra o trabalho no lugar da resposta (sai a linha de status solta no fim da conversa). A conversa reaberta aparece pronta. Why: direção visual de 20/10 › 3.2 e 3.10; o chat "zoadinho" do William. Impacts: `ask-conversation.tsx` (só o bloco da resposta e o status) · 01.
- 2026-10-21 — **Polimento final: Parar com as barras, conversa que reabre no fim e o véu sólido.** Status: Implementado. Na caixa única, enquanto a IA trabalha o envio vira Parar no mesmo lugar: as barras da marca sobem em branco no lugar da seta (sai o ícone que girava) e o quadrado do Parar aparece no hover e no foco, por escala e opacidade; subindo imagens, só as barras. A conversa reaberta (outra da lista, a que veio do Início, expandir e recolher) abre rolada até o fim, sem rolar até lá. A gaveta do expandido e os diálogos escurecem o fundo com o véu sólido de oceano a 36%, sem desfoque, e o título do diálogo fica em 600. Why: direção visual › 3.1 e 3.10 (nada de spinner) e DESIGN.md › Elevation (sem vidro). Impacts: `components/conversa/caixa-de-conversa.tsx` (todas as conversas) · `ask-conversation.tsx` · `ask-panel-empresa-real.tsx` · `components/ui/dialog.tsx` e `sheet.tsx` · `globals.css` (`--veu`).
- 2026-10-22 — **A bolinha flutuante (PD-208 · PD-209).** Status: Implementado. O botão "Perguntar à IA" sai do cabeçalho; entra a bolinha de 56 px no canto inferior direito (oceano, as barras da marca em branco), que some com o painel aberto e no Início (PD-135). O painel contextual flutua por cima da tela (400 × até 640 px, raio de 16, sombra de nível 3; no celular, a tela inteira) e não empurra mais o conteúdo (saiu o `lg:pr-[360px]`); "Expandir" segue abrindo a conversa grande. Com o painel aberto, um arquivo arrastado para a janela mostra "Solte o arquivo para anexar na conversa" e vai para ele; fechado, vai para a caixa da tela. A pergunta que outra tela manda ao painel leva as imagens junto (a primeira tela de Agentes).

---

## SCREEN 06 Agentes · PD-018 · PD-058 · PD-090 · PD-140 · PD-141

Purpose: a porta de entrada dos agentes. A pessoa diz o que quer resolver e a The Growth chama o agente certo (ou o copiloto, para pergunta de número); embaixo, os 21 agentes em cartões com arte própria, dizendo o que cada um entrega e o que falta na empresa. A barra guarda as conversas da pessoa na empresa.
Entry: menu (Agentes, logo abaixo do Início · PD-103); atalho `g a`; Nova conversa, na barra; "Trocar de agente", na conversa (06.1), que traz junto o contexto ainda não enviado (`?campanha=`, `?achado=`, `?material=`).
Context: empresa aberta e a pessoa (as conversas são de quem conversou); a IA do espaço (`useIa`); a Meta Ads e as outras fontes da empresa, pelo catálogo lido com a empresa; o dossiê da empresa (PD-129), pela data da última atualização. Perguntar à IA abre com "Agentes" e "21 agentes".
User sees: 1 **barra de conversas** à esquerda, de 260px (no celular, painel lateral aberto pelo botão "Abrir as conversas" do topo): Nova conversa, Buscar conversas, a seção Fixadas e as outras por data (Hoje, Ontem, Últimos 7 dias, Últimos 30 dias e Antes); cada item com o título, "{agente} · {há quanto tempo}" e ⋯ (Renomear, Fixar ou Desafixar, Excluir); a conversa aberta fica marcada. 2 topo de 48px com "Agentes" (h1) e, à direita, "Contexto da empresa" (leva a Configurações › Contexto da empresa · PD-144); sem saldo (PD-131). 3 **o pedido**, num bloco no oceano com brilho (PD-140): "O que vamos resolver hoje?", "Conte o problema do jeito que falaria com o time. A The Growth chama o agente certo.", "A conversa leva" com o contexto que veio na URL, a caixa única grande (microfone, enviar · PD-105; com o destino "Para {agente} ×" quando veio do exemplo de um cartão · PD-167), a linha de status (as barras da marca com "Escolhendo o agente certo…", depois "Chamando o {agente}" com a arte pequena, ou o aviso), até quatro pedidos para começar em chips (o primeiro exemplo do Planejador de campanhas, do Analista de mídia paga, do Analista de criativos e do Redator, quando rodam na empresa) e "Os agentes leem o dossiê da {empresa}, atualizado em {dia}. Ver o dossiê" (ou "…ainda não tem dossiê… Montar o dossiê"). 4 o aviso da IA desligada. 5 **"Ou escolha o agente"**, com "Cada um entrega um trabalho pronto, com os números da {empresa}.", a busca, Favoritos, as abas Todos, Copilotos, Apresentações e Imagens e design, e os cartões (PD-140): a arte do agente, o nome, o rótulo, "Entrega: …", o exemplo de pedido (leva o pedido para a caixa, com o agente como destino · PD-167), o que falta ("Falta conectar o GA4. Conectar", com o agente que faz o trabalho parecido quando há) ou o modo diferente (sem Meta Ads, trabalha com o print; sem CRM, modelo sem número) e a estrela; sem preço.
Primary actions: fazer o pedido (a API escolhe o agente que roda na empresa e a 06.1 abre com o pedido já enviado, ou o Perguntar à IA abre ao lado com a pergunta · PD-141); um pedido para começar (abre o agente com ele enviado); o exemplo de um cartão (vai para a caixa com o agente como destino; enviar abre o agente direto, tirar o destino devolve a escolha à IA · PD-167); escolher o agente (abre a 06.1 vazia, com o contexto); abrir uma conversa da barra (06.1 com `?conversa=`).
Secondary actions: ditar o pedido; Ver o dossiê; buscar conversas; renomear no lugar; fixar e desafixar; excluir (confirma); buscar agente pelo nome, pelo problema ou pela entrega; filtrar por categoria; favoritar; Conectar (a fonte que falta, em Integrações).
Output: conversa aberta com o pedido enviado, ou a pergunta no Perguntar à IA; conversa renomeada, fixada ou excluída; agente escolhido.
Next: 06.1; 05 (Perguntar à IA, pergunta de número); 12 › Contexto da empresa; 14 (a fonte que falta); 14.1 (IA desligada).
States: barra carregando (esqueleto) ou sem leitura ("Não foi possível carregar as conversas."); nenhuma conversa ("Nenhuma conversa ainda. Escolha um agente para começar."); busca sem resultado ("Nenhuma conversa encontrada."); gesto da barra que falhou (nota no topo da lista: "Não foi possível renomear a conversa.", "Não foi possível fixar a conversa." ou "Não foi possível excluir a conversa. Tente de novo."); conversa nova que o servidor ainda não gravou (entra no topo da barra com o título provisório); procurando o agente (a caixa bloqueada e "Escolhendo o agente certo…" com as barras da marca) e o agente escolhido ("Chamando o {agente}", 0,76 s antes de a conversa abrir · PD-167); pergunta que foi ao copiloto ("Pergunta de número vai ao Perguntar à IA, que responde ao lado com o dado da conta."); pedido que não saiu (o texto fica na caixa, com "A IA do espaço não está conectada…", "A IA da plataforma chegou ao limite do mês…", "Sem conexão com a The Growth…" ou "Não foi possível encaminhar o pedido agora. Tente de novo."); empresa sem dossiê ("…ainda não tem dossiê… Montar o dossiê"); catálogo carregando (esqueleto com a geometria do cartão) ou com erro ("Não foi possível carregar os agentes", com Tentar de novo); busca de agente sem resultado ("Nenhum agente para esta busca", com Limpar filtros); Favoritos vazio ("Nenhum agente favorito ainda", "Toque na estrela de um agente para guardar aqui.", com Ver todos); agente sem a fonte (arte apagada, sem o exemplo clicável, "Falta conectar o GA4." ou "Falta conectar uma loja." com Conectar); IA desligada (a caixa bloqueada, sem pedidos para começar e o aviso "Os agentes ainda não estão disponíveis para a {empresa}.", com Conectar a IA para quem gerencia o espaço); sem empresa aberta ("Abra uma empresa para conversar com os agentes." com Ir para o Início).
Vigente desde 2026-10-20 (PD-140 · PD-141): a primeira tela é o pedido no centro, encaminhado pela IA ao agente certo ou ao copiloto, e os cartões ganham arte própria, a entrega e um exemplo, sem preço. A barra de conversas segue (PD-090). Nenhum agente bloqueia por plano.

```
┌ conversas ─┐┌ Agentes ─────────────────────────── Contexto da empresa ┐
│ + Nova     ││ ███████████████ oceano com brilho █████████████████████ │
│ Hoje       ││        O que vamos resolver hoje?                       │
│  …         ││  [Peça algo ou descreva o problema…           🎙  ↑]    │
│ Ontem      ││  Planejar a campanha… · Onde estou desperdiçando…      │
│  …         ││  Os agentes leem o dossiê da Fronte, de 20 out. Ver     │
│            ││ ──────────────────────────────────────────────────────  │
│            ││ Ou escolha o agente        [Buscar…] [☆ Favoritos]      │
│            ││ Todos  Copilotos  Apresentações  Imagens e design       │
│            ││ ┌─(arte)──┐ ┌─(arte)──┐ ┌─(arte)──┐                     │
│            ││ │Planejad.│ │Analista │ │Analista │                     │
│            ││ │Entrega: │ │Entrega: │ │Entrega: │                     │
│            ││ │“exemplo”│ │“exemplo”│ │Falta GA4│                     │
└────────────┘└─────────────────────────────────────────────────────────┘
```

Decision log
- 2026-10-20 — **Agentes começa pela conversa (PD-140 a PD-144)**: o nome da tela vira Agentes; o catálogo "Nova conversa" dá lugar ao pedido no centro, no oceano com brilho, com a caixa única e o encaminhamento pela IA (POST `/agentes/encaminhar`; sem resposta do modelo, pelas palavras do pedido); os cartões voltam à grade, agora com arte própria por agente em SVG com os tokens da marca, "Entrega: …", um exemplo de pedido e o que falta, sem preço (sai o saldo do topo e o custo dos cartões · PD-131); o topo leva ao Contexto da empresa e o bloco do pedido diz quando o dossiê foi atualizado. A lista mestre-detalhe da PD-076 sai daqui.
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

  Desenho de 29/09, que valeu até 16/10 (a versão vigente está no topo do contrato e no desenho de 2026-10-16 abaixo):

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

- 2026-10-16 — **Moldura com a barra de conversas (PD-090)** (`marketing-os.tsx`, `barra-de-conversas.tsx`, `components/topo.tsx`, `lib/conta/agentes.ts`, `server/rotas/agentes.ts`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: o padrão do ChatGPT e do Claude. A moldura ocupa o miolo inteiro (a conversa é a página, PD-076): a barra de conversas à esquerda e, ao lado, a Nova conversa (`/agents`) ou a conversa (`/agents/:id`), as duas carregadas sob demanda. A barra lista as conversas da pessoa nesta empresa, até 200: as fixadas primeiro e as outras pela data da última mensagem (Hoje, Ontem, Últimos 7 dias, Últimos 30 dias e Antes); cada item diz o agente e o tempo relativo, que anda sozinho. A busca vai ao servidor um instante depois de a pessoa parar de digitar, sem acento, no título, nos textos e no título das entregas (`%` e `_` valem como letra). Renomear é no lugar: Enter ou sair do campo salva uma vez só, e Esc desiste. Excluir confirma ("“{título}” e as imagens anexadas nela serão apagadas. Não dá para desfazer.", com "Excluindo…" e os botões desligados) e, se era a conversa aberta, volta à Nova conversa. Só a dona renomeia, fixa e exclui, e cada gesto grava evento sem o título. A conversa nasce com o título provisório (a primeira mensagem, até 60 caracteres) e entra no topo da barra no primeiro envio; o título da IA, de 4 a 6 palavras, toma o lugar do provisório só se a pessoa não renomeou: chega junto da resposta quando fica pronto em até 4 segundos, senão a barra o vê na releitura. A barra relê a lista no fim de cada resposta e de novo 5 segundos depois; saindo da conversa, a releitura pendente para. No celular, a barra é um painel lateral aberto pelo botão "Abrir as conversas" do topo, e escolher uma conversa fecha o painel.
  - Why: PD-090. Com as conversas no banco, a lista cresce, e Conversas recentes no Hub não dava conta de achar, retomar e organizar. Toda conversa fica guardada, então não existe "Salvar"; quem quer destacar, fixa.
  - Impacts: 06.1 (a conversa ganha id no primeiro envio e entra na barra); `public.conversas_com_agentes`, `renomear_conversa`, `fixar_conversa`, `excluir_conversa` e `titular_conversa` (`supabase/migrations/20261016130000_marketing_os.sql`); eventos `conversa.renomeada`, `conversa.fixada`, `conversa.solta` e `conversa.excluida`; saem Conversas recentes e "Ver todas".

```
┌──────────────────────┬────────────────────────────────────────────────────────┐
│ [Nova conversa]      │ Marketing OS                      Saldo: 120 créditos  │
│ [Buscar conversas  ] ├────────────────────────────────────────────────────────┤
│ Fixadas              │ Nova conversa                                          │
│  Plano de outubro  ⋯ │ Escolha o agente. Pedir e responder às perguntas dele  │
│  Analista… · 2 dias  │ não gastam; a entrega mostra o custo antes de gerar.   │
│ Hoje                 │ A conversa leva [Achado: CPA +40% na Prospecção]       │
│  Desperdício na BF ⋯ │ [Buscar agente ou problema                           ] │
│  Analista… · agora   │ Todos | Copilotos | Apresentações | Imagens e design   │
│ Ontem                │                                            [Favoritos] │
│ Últimos 7 dias       │ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐     │
│ Últimos 30 dias      │ │Analista de  ☆│ │Planejador de☆│ │Analista de  ☆│     │
│ Antes                │ │mídia paga    │ │conteúdo      │ │funil         │     │
│                      │ │o que faz     │ │o que faz     │ │o que faz     │     │
│                      │ │8 créditos ·  │ │5 créditos    │ │5 créditos ·  │     │
│                      │ │Sem Meta Ads: │ │              │ │Precisa de GA4│     │
│                      │ │lê o print    │ │              │ │              │     │
│                      │ └──────────────┘ └──────────────┘ └──────────────┘     │
└──────────────────────┴────────────────────────────────────────────────────────┘
⋯ do item: Renomear (no lugar), Fixar ou Desafixar, Excluir (confirma, com "Excluindo…")
celular: a barra vira painel lateral, aberto pelo botão "Abrir as conversas" do topo
```

- 2026-10-16 — **Catálogo como Nova conversa, com o que falta na empresa (PD-090 · PD-095)** (`catalogo.tsx`, `src/app/agents.tsx`, `GET /api/agentes?empresa=`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: o catálogo é a tela de começar. Busca pelo nome ou pelo problema, sem acento; abas Todos, Copilotos, Apresentações e Imagens e design; o botão Favoritos mostra só os agentes com estrela, guardados por pessoa neste navegador. O cartão inteiro é o link, e a estrela fica por cima, como botão próprio. A linha de baixo diz o custo da entrega e o que falta na empresa: "Precisa de GA4" e "Precisa de loja" bloqueiam (em destaque); "Sem Meta Ads: lê o print" e "Sem CRM: modelo sem número" só avisam. O contexto que veio na URL aparece em "A conversa leva" e segue para a conversa do agente escolhido. Saem o painel do agente ao lado (Entrada, Processo e Saída foram para "Sobre o agente", na 06.1), o filtro de área, o cadeado de plano e o botão "Conversar com o agente".
  - Why: PD-090 (escolher o assistente abre uma conversa nova) e PD-095 (dizer o que falta, sem prometer número). Pela PD-087, favorito é preferência de interface.
  - Impacts: 06.1 (o mesmo aviso de fonte na conversa); `lib/conta/agentes.ts` (`precisa`, `semMidia`, `semNumero`); `src/app/agents.tsx` (só os favoritos).
- 2026-10-20 — **Marketing OS vira Agentes (PD-103)**
- 2026-10-21 — **A caixa do pedido na coluna de 720 px (PD-161)**, com o microfone e o acabamento da caixa única.
  Status: Implementado
  Date: 2026-10-20
  Decision: o item do menu, o cabeçalho, a barra ("Conversas com os agentes"), o contexto do Perguntar à IA e os textos que citavam "Marketing OS" passam a dizer "Agentes"; o item sobe para logo abaixo do Início. A rota segue `/agents`. A primeira tela de conversa e os cartões novos são da frente Agentes.
  Why: pedido da reunião de 19/10 ("a gente botou o nome errado aqui no Marketing OS").
  Impacts: `features/agents/*` · `shell/nav.ts` · `lib/ia/sugestoes.ts`.
- 2026-10-21 — **Passada visual: o oceano acende e o encaminhamento aparece (PD-167)** (`catalogo.tsx`, `components/arte.tsx`)
  - Status: Implementado
  - Date: 2026-10-21
  - Decision: ao abrir, o título sai do desfoque, a constelação se desenha e uma luz percorre a borda da caixa, uma vez; o
    brilho do oceano baixa e a caixa ganha a sombra de nível 3 e o foco ciano. Pedir bloqueia a caixa e mostra as barras da
    marca com "Escolhendo o agente certo…"; o agente escolhido entra com desfoque ("Chamando o {agente}") e a conversa abre
    em seguida. O exemplo do cartão vai para a caixa com o destino fixado. Os cartões ganham sombra, sobem no hover, a arte
    faz o gesto do agente, o exemplo aparece inteiro e a estrela só no hover ou quando favorito; as abas mostram quantos
    agentes cada uma tem; vazios e erro com título, frase e ação.
  - Why: pedido do Arthur para o vídeo de 21/10 ("entrar em Nárnia") e a direção visual de 20/10 › Agentes.
  - Impacts: 06.1 (o banner do encaminhamento); `scripts/e2e/conta.e2e.mjs` (o exemplo na caixa, fotos em 1440 e 390 px).
- 2026-10-21 — **Polimento final: a fase com brilho no oceano.** Status: Implementado. "Escolhendo o agente certo…" usa a variante `.fase-com-brilho-no-oceano` (branco, a 62% no repouso da máscara; parada e em `sidebar-foreground` com movimento reduzido), no lugar de forçar o branco por cima da classe. Why: o texto da fase sobre o oceano não pode depender de `!important`. Impacts: `catalogo.tsx` · `globals.css`.
- 2026-10-21 — **Ciclo de referências: a primeira dobra mostra os agentes e o encaminhamento tem o palco** (`catalogo.tsx`, `components/conversa/caixa-de-conversa.tsx`)
  - Status: Implementado
  - Date: 2026-10-21
  - Decision: o oceano fica mais baixo (subtítulo numa linha, menos respiro em cima e embaixo) e, em 1440 × 900, o nome dos
    três primeiros agentes entra na dobra; o brilho do oceano baixa mais um pouco e os pontos da constelação saem de trás
    do título, da caixa e das sugestões. Ao pedir, as sugestões saem de cena (o lugar fica reservado) e a linha "Chamando
    o …" cresce, com a arte maior. No celular, duas sugestões em vez de quatro. Na caixa única, Enviar fica em névoa com a
    caixa vazia e azul quando há texto ou imagem (vale para toda caixa: Início, Perguntar à IA, Dashboards, Relatórios).
  - Why: ciclo de referências para o vídeo de 21/10 (`affectui-galeria-de-agentes`, `affectui-troca-com-desfoque`,
    `affectui-caixa-de-conversa-com-ferramentas`, `perplexity-caixa-com-modos`; direção visual › 3.1 e › Agentes).
  - Impacts: `scripts/e2e/conta.e2e.mjs` (`E2E_ATE=agentes`, a foto do encaminhamento e da conversa em 1440 e 390 px).


---

## SCREEN 06.1 Conversa com o agente · PD-016 · PD-018 · PD-058 · ADR-001

Purpose: conversar com um agente como com alguém do time. Ele roda no servidor (PD-090), pergunta o que falta, lê a Meta Ads, as metas, os achados e o dossiê da empresa (ou o print, sem a Meta Ads), mostra o gráfico ou os criativos em cartões quando ajuda (PD-141), entrega na conversa e propõe a ação que só vale com confirmação; a conversa fica guardada na barra. Nada mostra custo (PD-131).
Entry: o pedido da primeira tela de Agentes, encaminhado (o pedido vai no estado da navegação e sai sozinho · PD-141); o exemplo de um cartão; cartão da 06; item da barra (`?conversa=`); Campanha › Pedir ao agente (`?campanha=`); Achado › Pedir ao {agente} (`?achado=`); Conhecimento › Aplicar com agente (`?material=`; sem a fonte do agente, abre o que faz o trabalho parecido · PD-142); Monitor de GEO › Abrir no Marketing OS (Planejador de conteúdo).
Context: empresa, agente e o contexto fixado na abertura (campanha, achado, material, este pelo nome do documento), gravado com a conversa; o modelo do espaço (se ele lê imagem); o dossiê da empresa (PD-144). Perguntar à IA abre com "Agente: {nome}" e os chips do contexto.
User sees: 1 topo de 48px: o nome do agente como menu (o que ele faz, Sobre o agente, Favoritar agente ou Tirar dos favoritos, Nova conversa com este agente, Trocar de agente) e, à direita, "Contexto da empresa"; sem custo nem saldo. 2 conversa vazia: a abertura do agente num cartão (a arte dele · PD-140, o nome, "Entrega: …", "Aberto a partir do achado “…”." quando veio de um, "Lê sozinho: …" e "Lê o dossiê da {empresa}, atualizado em {dia}. Ver o dossiê"), os avisos (fonte que falta, com o agente que faz o trabalho parecido e "Fazer com o …" quando há · PD-142; sem Meta Ads; IA desligada), o campo alto e as sugestões para começar. 3 com mensagens, numa coluna de 768px: "A The Growth chamou o {agente} para este pedido." quando veio encaminhada; a mensagem da pessoa com as imagens; "Consultou …", que abre com o que cada leitura trouxe; o texto do agente; os widgets (gráfico ou criativos em cartões com miniatura, pela biblioteca · PD-104); o botão "Gerar …"; a entrega; a resposta com dado no padrão de evidência; a proposta de verba; os avisos; "N fontes consultadas"; as ações da mensagem (Copiar, Útil e Não útil e, na última entrega, "Gerar de novo"). 4 no pé: as sugestões, os avisos e o campo (contexto, clipe para até 4 imagens, enviar e Parar).
Primary actions: pedir; Gerar; perguntar sobre a entrega; Registrar decisão ou Recusar a proposta; Anexar ao achado (quando veio de um).
Secondary actions: anexar imagem; seguir uma sugestão; Gerar de novo; Exportar texto; Copiar; Útil e Não útil; Parar; Sobre o agente (gaveta à direita); favoritar; Nova conversa com este agente; Trocar de agente.
Output: entrega guardada na conversa; decisão registrada no achado ou na conversa; nota no histórico do achado; arquivo `.md` com o nome da entrega.
Next: 04.1 (Ver no achado); Desempenho, Metas, Achados ou Contexto da empresa (as fontes "Conferir em …"); 12 › Contexto da empresa (o dossiê); 14 (fonte que falta); 14.1 (IA desligada); a 06.1 de outro agente ("Fazer com o …").
States: carregando o agente ou a conversa (esqueleto); agente não encontrado (Escolher um agente); conversa não encontrada ("Ela pode ter sido excluída, ou é de outra pessoa." com Começar uma conversa nova) ou que não abriu ("Não foi possível abrir a conversa. Confira a conexão e tente de novo.", com o mesmo link); vazia; aberta com o pedido encaminhado (sai sozinho uma vez; sem a fonte ou com a IA desligada, o pedido fica no campo); o agente pergunta; lendo e consultando (na linha de quem responde, com as barras da marca: "Lendo o contexto da {empresa}…", "Consultando {fonte}…", "Montando a entrega. Pode levar até um minuto." · PD-168); entregue ("Pronto: {título}.", ou "Nova versão" e "Refeito com o ajuste" quando já havia entrega); proposta pendente, registrada, recusada ou substituída; sem GA4 ou loja (o aviso com Abrir Integrações e, quando há, "Fazer com o …"; sem sugestões e com o campo desligado); sem a Meta Ads ou importando (trabalha com o print, com o aviso, e sem widgets); IA desligada ou a reserva da plataforma no limite; gravação que falhou; conversa longa (com Nova conversa); erro no envio ("Não foi possível responder agora. Tente de novo." com Tentar de novo); modelo que não lê imagem (o clipe some; colar ou soltar imagem no campo recebe o aviso); mensagem acima de 4.000 caracteres ("Divida em duas.").
Vigente desde 2026-10-16 (PD-090): o agente roda no servidor pelo OpenRouter, com o modelo do espaço, e o histórico é o do banco. Saem Salvar, Duplicar, Relatório e "Levar para a prévia" (a proposta vira Registrar decisão); "Conversas com este agente" sai da gaveta, porque a barra faz isso.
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
States: vazio (o agente se apresenta + sugestões) · pergunta de esclarecimento (sem crédito) · pensando · consultando · entregue · proposta aguardando resposta · levada para a prévia / registrada no achado / recusada, com a alternativa · substituída por uma entrega mais nova · bloqueado pelo plano (campo desabilitado) · sem fonte (não entrega, não cobra) · saldo insuficiente (não executa) · a conta do OpenRouter recusou (chave, saldo, modelo: aviso com o motivo e Abrir Integrações, não cobra).

Decision log
- 2026-10-21 — **Ciclo de referências: a conversa com o agente** (`conversa.tsx`, `components/proposta.tsx`, `components/deliverable.tsx`)
  - Status: Implementado
  - Date: 2026-10-21
  - Decision: o símbolo de quem responde nasce de novo a cada modo (trabalhando, pronto, parado) e termina com as três
    barras em pé (antes, a chegada herdava o ciclo do trabalho e o símbolo virava um ponto; o e2e mede as barras); a
    conversa se dissolve no papel acima da caixa do pé; as sugestões com inicial maiúscula; a proposta de verba vira o
    cartão da recomendação (proposta em cima, rodapé com filete: o que acontece ao confirmar à esquerda, Recusar e
    Registrar decisão à direita; respondida, a linha com o ✓ e o registro); os passos numerados da entrega ("O que fazer",
    "Próximos passos") em linhas com o número num disco de oceano.
  - Why: ciclo de referências para o vídeo de 21/10 (`affectui-conversa-com-agente-e-painel`,
    `affectui-recomendacao-com-alternativas`, `affectui-pedido-de-aprovacao`, `triplewhale-moby-resposta-em-passos`).
  - Impacts: nenhum contrato muda; a proposta segue registrando só na conversa ou no achado.
- 2026-10-20 — **Agentes (PD-140 a PD-144)**: saem a nota de créditos, "Entrega: N créditos" e o saldo do topo, o preço das sugestões, os créditos da resposta e o preço de "Gerar de novo" (PD-131); a abertura ganha a arte do agente, a entrega e a linha do dossiê; a resposta pode trazer widgets (`mostrar_widget`, só com a Meta Ads com dado); o pedido encaminhado pela primeira tela sai sozinho, com a linha "A The Growth chamou…"; o agente sem a fonte oferece o que faz o trabalho parecido; o chip do material diz o nome do documento (o "Material de Processos" que sumia, defeito 10); as instruções seguem o vocabulário da conta (PD-143).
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

  Desenho de 29/09, que valeu até 16/10 (a versão vigente está no topo do contrato e nos desenhos de 2026-10-16 abaixo):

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

- 2026-10-16 — **A conversa na moldura, com o agente do servidor (PD-090)** (`conversa.tsx`, `components/campo.tsx`, `components/agent-about.tsx`, `server/rotas/agentes.ts`, `server/ia/agentes/*`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: a conversa ocupa a área ao lado da barra (06). O topo de 48px tem o nome do agente como menu (o que ele faz, Sobre o agente, Favoritar agente, Nova conversa com este agente, Trocar de agente), "Entrega: N créditos" e o saldo; Duplicar e Nova conversa saem do topo, porque a barra cuida das conversas. Vazia: o nome, de onde veio, o que faz e o que lê sozinho, os avisos, a nota de créditos, o campo alto e as sugestões para começar, que mandam o pedido sem preço: o agente responde (não gasta) e mostra o botão "Gerar … · N créditos" quando tem o que precisa. Com mensagens: coluna de 768px e campo no pé, com a dica do momento ("Pedir não gasta. A entrega custa N créditos." antes da entrega; "Cada resposta com dado custa 1 crédito e não refaz a entrega." depois). As sugestões que chegam com cada resposta dizem o preço ("· 8 créditos" para gerar, "· 1 crédito" para perguntar; pedir não mostra preço), e as de gerar ficam desligadas sem saldo. "Sobre o agente" é uma gaveta à direita com Quando usar, Para quem, Entrada (com "Lê sozinho"), Processo, Saída e Custo. No servidor, um `Agent` do Mastra por mensagem, com as ferramentas do momento (antes da entrega, a entrega, depois dela) e as leituras compartilhadas com o Copiloto; cada mensagem registra o uso do modelo na medição como "marketing-os".
  - Why: PD-090 (os agentes no servidor, um por pedido) e PD-061 (o preço aparece no gesto que gasta, e só nele).
  - Impacts: 06 (a moldura); `server/ia/agentes/agente.ts`, `instrucoes.ts`, `entrega.ts` e `catalogo.ts`; `server/ia/ferramentas.ts`; saem o roteiro de exemplo (`runtime/*`) e o `ScriptedTransport` da área.

```
VAZIA (antes do primeiro envio)
┌──────────────────────┬────────────────────────────────────────────────────────┐
│ (barra de conversas) │ Analista de mídia paga ▾    Entrega: 8 créditos  Saldo │
│                      ├────────────────────────────────────────────────────────┤
│                      │                 Analista de mídia paga                 │
│                      │  Aberto a partir do achado “CPA +40% na Prospecção”.   │
│                      │  {o que faz} Lê sozinho: campanhas, metas, achados…    │
│                      │  (sem Meta Ads) A Meta Ads não está conectada nesta    │
│                      │  empresa. O agente trabalha com o print… Abrir Integr. │
│                      │  (nota de créditos, quando o saldo pede)               │
│                      │  ┌ Contexto [Achado: CPA +40% ×]                     ┐ │
│                      │  │ Peça ao analista de mídia paga…                   │ │
│                      │  │ clipe                                         (↑) │ │
│                      │  └ Pedir não gasta. A entrega custa 8 créditos.      ┘ │
│                      │  Onde estou desperdiçando orçamento?                   │
│                      │  Redistribuir o orçamento do mês                       │
└──────────────────────┴────────────────────────────────────────────────────────┘
sem GA4 ou loja: o aviso com Abrir Integrações, sem sugestões, campo desligado
Sobre o agente (gaveta à direita): Quando usar, Para quem, Entrada, Processo, Saída e Custo

COM MENSAGENS (coluna de 768px, campo no pé)
┌──────────────────────┬────────────────────────────────────────────────────────┐
│ (barra de conversas) │ Analista de mídia paga ▾    Entrega: 8 créditos  Saldo │
│                      ├────────────────────────────────────────────────────────┤
│                      │              [print.png] Analise minhas campanhas      │
│                      │ Consultou Meta Ads e campanhas, conjuntos e anúncios ▸ │
│                      │ Vou ler as 5 campanhas de maior investimento.          │
│                      │ [Gerar plano · 8 créditos]  Saldo: 120 créditos.       │
│                      │                                           Gerar plano  │
│                      │ Pronto: Plano de outubro.                              │
│                      │ ┌ Plano de outubro [Exportar texto][Anexar ao achado]──┐
│                      │ │ Interpretação e hipótese por IA · 8 créditos        ││
│                      │ │ dado, interpretação, hipótese e recomendação        ││
│                      │ │ slides, peças ou seções; próximos passos            ││
│                      │ └─────────────────────────────────────────────────────┘│
│                      │ ┌ Mover R$ 300 por dia de A para B ───────────────────┐│
│                      │ │ motivo   Estimativa: …                              ││
│                      │ │ Nada muda na Meta Ads. Confirmar registra a decisão ││
│                      │ │ no achado “…”; o ajuste do orçamento é feito no …   ││
│                      │ │ [Registrar decisão] [Recusar]                       ││
│                      │ └─────────────────────────────────────────────────────┘│
│                      │ 2 fontes consultadas   Copiar  Útil  Não útil          │
│                      │                           [Gerar de novo · 8 créditos] │
│                      │ (Deixar em 5 slides · 8 créditos)                      │
│                      │ (Por que o CPA subiu? · 1 crédito)                     │
│                      │ ┌ Contexto [Achado: CPA +40%]                        ┐ │
│                      │ │ Pergunte sobre a entrega ou peça um ajuste…        │ │
│                      │ │ clipe                                          (↑) │ │
│                      │ └ Cada resposta com dado custa 1 crédito e não refaz ┘ │
│                      │   a entrega.                                           │
└──────────────────────┴────────────────────────────────────────────────────────┘
conversa longa: "Esta conversa chegou ao tamanho máximo. …" com Nova conversa, acima do campo
```

- 2026-10-16 — **Histórico no servidor (PD-090)** (`public.gravar_turno`, `public.contexto_do_marketing_os`, o transporte em `conversa.tsx`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: a tela manda só a mensagem nova (texto e as referências das imagens, até 200 KB); o servidor conversa a partir do histórico gravado e acrescenta o turno (a mensagem e a resposta) antes de o stream terminar; tentar de novo a mesma mensagem troca o fim da conversa. Ao modelo vão as últimas 40 mensagens, em texto, e a última entrega inteira mesmo que tenha ficado antes delas. Se a gravação falhar, a conversa avisa "Esta resposta não ficou guardada na conversa. Copie o que precisar antes de sair da página.". O banco guarda até 200 mensagens ou 2 MB por conversa; a API recusa com `conversa_longa` (antes de rodar o modelo e de cobrar) quando o turno faria a conversa passar de 198 mensagens, ou quando ela já passa de 1,7 MB, e a tela diz "Esta conversa chegou ao tamanho máximo. Continue numa conversa nova com este agente; esta fica guardada na barra." com Nova conversa. Duas abas na mesma conversa podem intercalar turnos; o banco serializa a gravação e nada se perde.
  - Why: revisão da frente (itens 4, 5 e 6): o histórico mandado pelo navegador permitia burlar a cobrança, e regravar a conversa inteira podia apagar um turno.
  - Impacts: sai o `PUT` que regravava a conversa e a fila de gravação da tela; código `conversa_longa` (409) em `server/banco.ts`.

- 2026-10-16 — **Cobrança no servidor, uma vez por mensagem (PD-057 · PD-063)** (`server/rotas/agentes.ts`, `server/ia/agentes/agente.ts`, `instrucoes.ts`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: a entrega custa o do agente e só sai pelo gesto com o preço (o botão ou a sugestão de gerar); depois dela, a resposta com dado custa 1. Cada cobrança vale uma vez por mensagem, e a entrega e a resposta com dado só aparecem depois de cobradas. Sem saldo antes de gerar: "Esta entrega custa N créditos e restam M. Não executei nada."; saldo que acabou durante a entrega: "Esta entrega custa N créditos e o saldo do espaço acabou antes de ela ficar pronta. Nada foi cobrado."; os dois com o aviso "Saldo insuficiente." e Comprar créditos. Outra falha na cobrança: "Não consegui registrar a cobrança, então a entrega não saiu. Nada foi cobrado: tente de novo em instantes.". Na resposta com dado, o mesmo: "A resposta com dado custa 1 crédito e o saldo do espaço acabou. Nada foi cobrado." (com o aviso de saldo) ou "Não consegui registrar a cobrança, então a resposta não saiu. Nada foi cobrado: tente de novo em instantes.". Depois da entrega, a resposta que leu uma ferramenta com número e veio em texto solto (o modelo não seguiu a instrução) também custa 1, cobrada no fim, depois de o texto chegar: se essa cobrança falhar, a resposta fica sem cobrar; o botão de gerar, a pergunta do agente com opções e a proposta de verba não gastam. Sem saldo depois da entrega, o agente fica sem as leituras com número. A mensagem mostra os créditos que gastou, e a entrega diz o custo no cabeçalho.
  - Why: PD-057, PD-063 e PD-085. Revisão da frente (itens 1, 3 e 4): duas chamadas na mesma mensagem cobravam duas vezes, uma falha na cobrança entregava de graça e a resposta com dado podia sair sem cobrança.
  - Impacts: `public.cobrar_entrega` e `public.cobrar` (`marketing-os`); 12 › Créditos de IA (o consumo como "{agente}: {título}").

- 2026-10-16 — **Imagem na conversa e o agente sem a Meta Ads (PD-089 · PD-090)** (`conversa.tsx` › `AvisoSemMidia`, `server/ia/anexos.ts`, `server/ia/agentes/instrucoes.ts`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: até 4 imagens por mensagem, pelo clipe, colando ou soltando, como no Perguntar à IA; sobem antes do envio, e a mensagem leva só a referência. Em toda mensagem vão ao modelo as imagens da mensagem nova e, depois delas, as mais recentes da conversa (até 4), inclusive no toque em Gerar; a linha de fontes diz "print anexado". Modelo que não lê imagem: "O modelo de IA escolhido pelo espaço não lê imagens. Envie o texto, ou troque o modelo em Integrações.". Sem a Meta Ads com dado, os agentes que leem campanhas conversam e entregam com o print e com o que a pessoa contar, pelo mesmo custo: as ferramentas de mídia saem, e a conversa vazia avisa "A Meta Ads não está conectada nesta empresa. O agente trabalha com o print das campanhas que você anexar e com o que contar; os números da conta entram quando ela estiver conectada." com Abrir Integrações (importando: "A Meta Ads ainda está importando o histórico. Até lá, o agente trabalha com o print das campanhas que você anexar e com o que contar."). Sem print nem números na conversa, o agente pede o print do Gerenciador de Anúncios antes de oferecer a entrega.
  - Why: PD-089 e o caso de uso do usuário (mandar o print das campanhas e pedir a análise), o mesmo comportamento do Perguntar à IA (contrato 05). Revisão da frente (itens 2 e 7): o print não chegava ao modelo no passo pago, e os agentes de mídia ficavam travados sem a Meta Ads.
  - Impacts: mais tokens por mensagem (até 4 imagens voltam ao modelo em cada uma); 06 (o cartão "Sem Meta Ads: lê o print").

- 2026-10-16 — **Fonte que bloqueia: GA4 e loja; CRM não (PD-090 · PD-095)** (`conversa.tsx` › `AvisoDeFalta`, `server/rotas/agentes.ts`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: sem GA4 (Analista de funil, Especialista em rastreamento) ou sem loja (Analista de e-commerce), a conversa abre pelo fato: "Este agente lê o funil do site no GA4, que ainda não está conectado (o conector chega em breve). Até lá, ele não roda nem cobra." ou "Este agente lê a loja (pedidos, receita e produtos), e nenhuma loja está conectada. Até lá, ele não roda nem cobra.", com Abrir Integrações no grupo da fonte, sem sugestões e com o campo desligado; se uma mensagem chegar mesmo assim, o servidor responde sem o modelo e sem cobrar. CRM não bloqueia: sem ele, o Gestor de CRM entrega o modelo sem número, e a conversa vazia diz "Sem CRM conectado, este agente entrega o modelo sem número.".
  - Why: PD-085, PD-090 e PD-095 (o conector que falta, nunca zero nem exemplo).
  - Impacts: 06 (o cartão diz "Precisa de GA4", "Precisa de loja" ou "Sem CRM: modelo sem número"); 14 (`?categoria=site` e `?categoria=ecommerce`).

- 2026-10-16 — **Proposta de verba registrada, nunca aplicada (PD-062 · PD-090)** (`components/proposta.tsx`, `public.decidir_proposta`, `POST /api/empresas/:id/agentes/propostas`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: só o Analista de mídia paga propõe, e só com a Meta Ads com dado, depois da primeira entrega ou junto dela (antes, e sem saldo depois da entrega, a ferramenta não está com ele). O cartão "Mover R$ {valor} por dia de {origem} para {destino}" traz o motivo, a estimativa e "Nada muda na Meta Ads. Confirmar registra a decisão no achado “{título}”; o ajuste do orçamento é feito no Gerenciador de Anúncios.", com Registrar decisão e Recusar. O achado é o de origem da conversa, se ainda aberto; sem ele, o achado de orçamento aberto (regra B), mesmo que a conversa não tenha vindo dele; sem nenhum dos dois, "… registra a decisão nesta conversa; …". A resposta fica gravada no cartão pelo banco, numa transação, e não se repete ("Esta proposta já tinha resposta. A conversa mostra como ficou."). No achado de orçamento (regra B), a proposta confirmada é anotada no histórico e o achado segue aberto; nos outros achados vira decisão, em acompanhamento; sem achado, fica na conversa. Uma proposta mais nova substitui a pendente. "Levar para a prévia" e a prévia do achado saem.
  - Why: a conexão da Meta Ads só lê (PD-085). Pela PD-062, mover verba entre campanhas não muda o total do mês, então a decisão não resolve o achado de orçamento: ele fica aberto até o ritmo voltar. É um desvio justificado do pedido original, que falava em decidir; revisão da frente (itens 5 e 15).
  - Impacts: 04.1 (o histórico do achado; a prévia não existe na tela real); eventos `proposta.registrada`, `proposta.recusada` e `achado.anotado`.

```
proposta  pendente     [Registrar decisão] [Recusar]
          substituída  Substituída por uma proposta mais nova.                   (sem botões)
          registrada   achado de orçamento: Proposta anotada no histórico do achado, que segue
                         aberto até o orçamento voltar ao ritmo. Ver no achado
                       outro achado: Decisão registrada no histórico do achado. Ver no achado
                       sem achado: Decisão registrada nesta conversa. Nada mudou na Meta Ads.
          recusada     Você recusou. Nada mudou.
```

- 2026-10-16 — **Entrega com Exportar texto e Anexar ao achado, sem Salvar (PD-090)** (`components/deliverable.tsx`, `exportar.ts`, `public.anexar_entrega_ao_achado`, `public.avaliar_mensagem`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: a entrega abre pela conclusão e pela evidência (dado, interpretação, hipótese e recomendação), com "Interpretação e hipótese por IA · N créditos" no cabeçalho, e depois slides, peças (composições na proporção real, não imagem gerada), seções e próximos passos. "Exportar texto" baixa um `.md` com o nome da entrega. Aberta de um achado, "Anexar ao achado" manda a entrega como nota ao histórico dele, uma vez só e sem mudar o estado, e o botão vira "Ver no achado" (achado fechado: "O achado de origem não está mais aberto."). Útil e Não útil ficam na entrega e na resposta com dado, gravados na própria mensagem. O que a tela muda sem o modelo (Útil, a proposta, a entrega no achado) muda só aquela parte da mensagem, no banco. Saem Salvar (toda conversa fica guardada; quem quer destacar, fixa), Duplicar e Relatório.
  - Why: PD-090; U6 (a entrega volta ao achado de onde veio); revisão da frente (item 5): regravar a conversa para guardar um Útil podia apagar um turno.
  - Impacts: 04.1 (a nota no histórico); `journeys.md` › J5.
- 2026-10-16 — **Revisão: a resposta depois da entrega e o motivo do OpenRouter** (`server/rotas/agentes.ts`): a resposta com dado passa por `lerResposta`, como no 05 (antes, com o GPT-6.1 Sol, sumia e aparecia "Não entendi o pedido."). Quando o OpenRouter recusa a chamada pela conta (chave, saldo, modelo), a conversa mostra o aviso com o motivo do 05 e "Abrir Integrações" (→ Integrações › Inteligência artificial) no lugar de "Não consegui responder agora." ou "Não consegui montar a entrega agora."; na entrega, com "Nada foi cobrado.".

- 2026-10-20 — **Agentes que dependem de GA4, loja e CRM (PD-127)**
- 2026-10-21 — **O campo próprio do agente sai (PD-161).** A conversa usa a caixa única, com o microfone que faltava, as imagens (soltar em qualquer ponto da página) e os chips do contexto fixado dentro da caixa; a primeira tela e a conversa na coluna de 720 px. Os cartões de criativo da resposta com a miniatura e o vídeo no hover (PD-160).
- 2026-10-21 — **Resposta em ordem fixa, com quem responde (PD-167 · PD-168)** (`conversa.tsx`, `components/deliverable.tsx`, `components/proposta.tsx`)
  - Status: Implementado
  - Date: 2026-10-21
  - Decision: cada resposta abre com o símbolo e o nome do agente; trabalhando, as barras sobem com a fase ("Lendo o contexto
    da {empresa}…", "Consultando …", "Montando a entrega. Pode levar até um minuto."), no lugar das três linhas de brilho;
    pronta, "pronto em Ns". A resposta com dado (depois da entrega) vai inteira pela `RespostaDaIa` do Perguntar à IA e do Início (PD-165), com o nome do agente como autor, no lugar do AnswerBlocks. A tela desenha sempre consultas, texto (15/24), widgets, entrega, proposta e o botão de gerar,
    nessa ordem. A conversa encaminhada abre com o banner no oceano e a arte acesa, e mostra a fala e o agente lendo enquanto
    o pedido sai. A abertura vazia ganha a arte que acende e o nome em Poppins 24. Widget novo cresce de 0,98; a fala nova
    sobe 8 px; os números da entrega rolam; copiar vira ✓; as ações só no hover, menos na última resposta.
  - Why: direção visual de 20/10 › 3.2 e o "chat zoadinho" da reunião.
  - Impacts: `scripts/e2e/conta.e2e.mjs` (a linha de quem responde e o tempo).
  Status: Implementado
  Date: 2026-10-20
  Decision: o Analista de funil e o Especialista em rastreamento rodam com o GA4 conectado; o Analista de e-commerce, com a Nuvemshop; o Gestor de CRM lê o HubSpot ou o RD Station CRM quando há (sem CRM, segue entregando o modelo sem número). Os quatro (e o Perguntar à IA) ganham a leitura `consultar_fontes` (site, busca, loja, CRM). O aviso de falta diz "Conecte o GA4 em Integrações para ele rodar" (ou a Nuvemshop), sem "chega em breve".
  Why: o conector existe; o agente bloqueado pela fonte agora tem como ser destravado pela pessoa.
  Impacts: `server/ia/agentes/catalogo.ts` · `server/ia/agentes/instrucoes.ts` · `server/ia/ferramentas.ts` · `src/features/agents/conversa.tsx`

---

## SCREEN 07 Goals · PRD · PD-020

**Vigente desde 2026-10-22 (PD-213)** · acrescenta: Nova meta tem "Gerenciar métricas" (leva a Dados da empresa ›
Métricas), as métricas suas no grupo "Suas métricas" e, para a métrica padrão, **Campanhas**: "A conta toda" (a meta de
sempre, que vira achado) ou "Só {tipo}" (pela taxonomia; vira achado pelas regras G4 e G5). A seção **Por tipo de
campanha e suas métricas** mostra essas metas no mesmo cartão das outras (valor até ontem, régua, ritmo, Editar e
Excluir), e as do próximo mês numa lista; o rodapé diz que contam só as campanhas do recorte e que, fora da meta, ela
vira achado como as outras. A meta **Principal**: a
estrela com "Principal" no cartão; o ⋯ tem Editar, Tornar principal, Ver no Desempenho (`/performance?metrica=`) e
Excluir. A Principal abre o visual: a cascata, quando ela acumula no mês, e o gráfico dela antes dos outros. Sem
escolha, o resultado, depois o orçamento, depois a primeira; o rodapé dos cartões diz o que a estrela faz. A cascata
do Início segue a Principal marcada (contrato 01).

**Vigente desde 2026-10-20 (PD-150)** · prevalece sobre o que vem abaixo onde divergir.
Purpose: definir as metas do mês conversando ou aceitando as recomendações, e ver onde o mês vai fechar.
User sees: 1 h1, resumo e Nova meta · 2 faixa ou lacuna da fonte · 3 **Definir conversando**: a caixa única com três pedidos prontos ("sugira as metas pelo meu histórico", "quero gastar até R$ 3.000 este mês"…); a IA propõe as metas com o porquê de cada uma, e cada uma se aceita (Aceitar · "Aceitar as N metas"); IA desligada: o que falta, com o caminho · 4 o visual: a **cascata da meta** principal (Atual → Meta → MTD → Tendência → Previsão), o **progresso de cada meta** com o ritmo, e a variação por dia contra a meta (o acumulado contra a linha reta nas de volume; o valor do dia contra o alvo nas de custo e taxa) · 5 a tabela das metas · 6 **Sem meta · N**, com "Aceitar as N sugestões", Usar e Definir · 7 só quando alguém desligou uma regra antes: "A regra de detecção “…” foi desligada antes nesta empresa. Voltar ao padrão". O cartão Regras de detecção sai: a detecção segue rodando no banco com o padrão.

```
Metas                                                         [Nova meta]
2 de 3 no alvo · Meta Ads atualizada até 14:05 de hoje
┌ Definir conversando ───────────────────────────────────────────────────┐
│ [quero 300 conversas gastando até R$ 3.000                     🎙 ↑]   │
│ IA: Para 300 conversas com R$ 3.000, o custo fica em R$ 10.            │
│ Conversas 300   o mês passado teve 242           [Aceitar]             │
│ Orçamento R$ 3.000                               [Aceitar]             │
│ [Aceitar as 2 metas]                                                   │
└────────────────────────────────────────────────────────────────────────┘
┌ Conversas: cascata da meta ┐ ┌ Progresso de cada meta ────────────────┐
│ Atual · Meta · MTD · Tend. │ │ Orçamento ███████░░ · Conversas ████░░  │
└────────────────────────────┘ └────────────────────────────────────────┘
┌ Orçamento por dia, contra a meta ┐ ┌ Custo por conversa por dia, contra… ┐
(tabela das metas · Sem meta · N [Aceitar as 3 sugestões])
```

Purpose: definir e acompanhar as metas do mês da empresa sobre a Meta Ads, e ligar ou desligar as regras de detecção.
Entry: menu (Inteligência › Metas) · Início (Definir meta, `?nova=1&metrica=`) · Comece por aqui (Definir metas) · 04.1 (Ajustar a meta · Ver as regras de detecção).
Context: empresa · mês corrente (o período do topo não muda esta tela). Perguntar à IA abre com "N metas em {mês}" e o status de cada uma.
User sees: 1 título, resumo ("N de M no alvo" ou "Nenhuma meta em {mês}") com o frescor da Meta Ads, e Nova meta · 2 faixa da fonte (com dado) ou lacuna da fonte (sem dado) · 3 tabela Métrica · Alvo · Atual · Distância · Status · ⋯, com a nota da projeção nas cumulativas · 4 **Sem meta · N**: o atual do mês e a sugestão pelo seu histórico, com Usar e Definir · 5 **Regras de detecção** (as 11 que a Meta Ads sustenta), com interruptor.
Primary actions: Nova meta (diálogo: Métrica e Alvo) · Editar · Excluir (com Desfazer) · Usar a sugestão · ligar ou desligar regra.
Secondary actions: Definir (o diálogo com a métrica e a sugestão preenchidas) · Perguntar à IA.
Output: meta e regra no banco; salvar ou excluir meta roda as regras na hora.
Next: 01 · 04.
States: sem dado da fonte (a tela abre: lacuna, atual vazio e "sem dado ainda", sem sugestão) · carregando · falha das metas ou dos números da Meta Ads (Tentar de novo) · toda métrica com meta (Nova meta segue ativo e abre na edição · PD-206) · dia 1 sem dado.
Vigente desde 2026-10-16 (PD-087): sem benchmark de segmento (era inventado; da PD-071 fica só a sugestão pelo histórico) e sem as métricas de site, loja e CRM até haver conector (PD-095).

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

- 2026-10-16 — **Sem benchmark inventado e aberta sem fonte (PD-087)** (`goals-screen.tsx` · `metas-empresa-real.tsx`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: a rota só abre as metas da empresa aberta; as metas de exemplo e o benchmark do segmento saíram do código. Métricas: Orçamento, o resultado (Conversões ou Leads), CPA ou CPL, ROAS (só quem vende), CTR e CPM. **Sem meta** sugere pelo seu histórico: o mês passado com 5% de melhora no sentido da métrica, e o orçamento igual; sem o mês passado, sem sugestão. Sem dado da Meta Ads a tela abre do mesmo jeito, porque definir a meta é um dos primeiros passos: a lacuna da fonte no topo, a tabela sem atual ("sem dado ainda") e a linha "A sugestão pelo seu histórico aparece depois da primeira sincronização.". Falha das metas ou dos números da Meta Ads com Tentar de novo.
  - Why: PD-087: o benchmark do segmento era um número inventado e não há base real; Comece por aqui manda definir metas antes de a Meta Ads terminar a importação.
  - Impacts: PD-071 (fica a sugestão pelo histórico) · 01 · 11.1 · 04.1 (Ajustar a meta).

```
Metas                                                                 [Nova meta]
2 de 3 no alvo · Meta Ads atualizada até 14:05 de hoje
Métrica      Alvo        Atual       Distância              Status            ⋯
Orçamento    R$ 15.000   R$ 8.700    projeção R$ 16.900     acima do ritmo    ⋯  Editar · Excluir
Conversões   400         182         projeção 352           no ritmo          ⋯
CPA          R$ 50       R$ 48       −R$ 2                  dentro do teto    ⋯
Projeção: o que acumulou até agora, esticado para o mês (16 de 31 dias). É estimativa, não garantia.
┌ Sem meta · 3 ───────────────────────────────────────────────────────────────────────┐
│ ROAS   3,1x em outubro, sugestão 3,3x pelo seu histórico (setembro)   (Usar) Definir │
│ CTR    1,4% em outubro, sugestão 1,5% pelo seu histórico (setembro)   (Usar) Definir │
└─────────────────────────────────────────────────────────────────────────────────────┘
┌ Regras de detecção: as 11 da Meta Ads, em duas colunas, com interruptor ┐
sem fonte: lacuna da Meta Ads no topo · Atual vazio · "sem dado ainda" ·
           "A sugestão pelo seu histórico aparece depois da primeira sincronização."
```

---

- 2026-10-20 — **Metas por conversa, visual e regras fora da tela (PD-150)**
- 2026-10-21 — **Metas por conversa na coluna de leitura (PD-161)**: 720 px alinhados ao título do cartão; as sugestões da conversa vazia em chips abaixo da caixa; o microfone com as barras da marca.
  - Status: Accepted
  - Date: 2026-10-20
  - Decision: a conversa no topo propõe as metas (a IA nunca grava; a pessoa aceita); "Aceitar as N sugestões" no Sem meta; a cascata, o progresso e a variação por dia contra a meta pela biblioteca de widgets; o cartão Regras de detecção sai, a detecção segue no banco com o padrão e a regra desligada antes volta por "Voltar ao padrão".
  - Why: reunião de 19/10 (README › Metas; defeito 14; requisitos do William, página 6).
  - Impacts: PD-020 · `metas-empresa-real.tsx` · `metas-por-conversa.tsx` · `visual-das-metas.ts` · `server/ia/metas.ts` · `server/rotas/metas.ts`.

- 2026-10-21 — **Metas em cartões com a régua (PD-171 · passada visual PD-162 · PD-163)**
  - Status: Accepted
  - Date: 2026-10-21
  - Decision: cada meta do mês vira um cartão (o nome, o valor em Poppins 28 que rola na entrada, o alvo, a régua com o traço do alvo a 2/3 e, nas cumulativas, a projeção pontilhada, e o status em cor, forma e palavra com a distância ou a projeção; ⋯ Editar e Excluir), numa grade de 4 colunas a partir de 1280 px; a barra cresce da esquerda em cascata. Saem a tabela e o widget "Progresso de cada meta"; ficam a cascata da meta e a variação por dia (o último, em número ímpar, na linha inteira). "Definir conversando" fica no topo, fora de cartão; "Sem meta · N" vira lista no cartão, com a sugestão em tinta. Esqueleto na geometria dos cartões.
  - Why: direção visual de 20/10 (› Metas) e vídeo dos investidores; a tabela e o widget repetiam o mesmo dado.
  - Impacts: `cartao-da-meta.tsx` · `metas-empresa-real.tsx` · `visual-das-metas.ts` · `metas-por-conversa.tsx` · `scripts/e2e/conta.e2e.mjs`.

- 2026-10-21 — **"Não consigo criar uma meta": Nova meta sempre age, a meta do próximo mês e os erros com texto (PD-205 · PD-206)**
  - Status: Accepted
  - Date: 2026-10-21
  - Decision: "Nova meta" fica sempre ativo; o diálogo tem o **Mês** (o corrente ou o próximo, "Outubro | Novembro"), lista **todas** as métricas que aceitam meta, com o alvo de quem já tem ("CPA · meta R$ 10,00"), e diz quais aceitam meta no vocabulário da conta. Escolher uma com meta vira edição: o campo com o alvo atual, "Editar meta", "Salvar" e "Substitui a meta de outubro (R$ 10,00)." O ⌘K e `?nova=1&metrica=` nunca abrem vazio; com meta, abrem na edição. As metas do próximo mês aparecem em **Planejadas para novembro** (lista compacta com Editar e Excluir), fora da régua e da detecção até o dia 1º. Erros pelo código da API (`sem_sessao`, `sem_permissao`, `dados_invalidos`, `sem_conexao`, `erro_interno`) em Criar, Salvar, Usar, Aceitar as N sugestões, Aceitar da conversa, Excluir e Desfazer, no lugar do clique. Salvando: o botão desabilitado, `aria-busy` e "Salvando…", sem clique duplo. Bom senso: na cumulativa do mês corrente a sugestão nunca fica abaixo da projeção do ritmo ("pelo ritmo de outubro"); a IA só propõe dentro da faixa do histórico (0,5× a 2× do mês passado e do mês corrente) e cada proposta mostra "atual X". A nota diz "atualizada" quando substitui, também pela conversa; o erro velho some a cada abertura e no Cancelar; o CTR pede "Em %, ex.: 1,5 para 1,5%"; no celular a nota entra no fluxo, abaixo do botão, sem cobrir o título "Definir conversando".
  - Why: crítica de 21/10 (21/40): a Fronte tinha meta de outubro nas 5 métricas, "Nova meta" ficava cinza sem explicação, o ⌘K abria lista vazia e só a conversa funcionava, sobrescrevendo e dizendo "criada"; a IA propunha CPM de R$ 1.000 numa conta de R$ 30; o "Usar" sugeria orçamento abaixo do já gasto.
  - Impacts: PD-054 (o período vira corrente ou próximo) · `metas-empresa-real.tsx` · `metas-por-conversa.tsx` · `src/lib/conta/dados.ts` (`useMetasReais` com mês) · `server/rotas/metas.ts` (`mes`) · `server/ia/metas.ts` (faixa e atual) · `scripts/e2e/conta.e2e.mjs` · `scripts/e2e/openrouter-falsa.mjs`. Sem migration: `salvar_meta`, `excluir_meta` e `metas_da_empresa` já recebem o mês.

```
Nova meta
Meta de outubro, sobre a Meta Ads. Aceitam meta: orçamento, conversas, custo por conversa, CTR e CPM.
Mês      [Outubro | Novembro]
Métrica  [Custo por conversa · meta R$ 8,54 ▾]
Alvo     [8,54]   Substitui a meta de outubro (R$ 8,54).
                                   Cancelar  [Salvar]

Planejadas para novembro
Custo por conversa   meta R$ 8,00                      Editar  Excluir
Entram na régua e na detecção no dia 1º de novembro.
```

## SCREEN 08 Reports · PRD · PD-007

**Vigente desde 2026-10-20 (PD-147 · PD-148 · PD-149 · PD-131)** · prevalece sobre o que vem abaixo onde divergir.
User sees: 1 cabeçalho (h1, frescor da Meta Ads, Novo resumo da IA e Novo relatório) · 2 faixa ou lacuna da fonte · 3 **Criar conversando**: a caixa única com três pedidos prontos; a IA pergunta para quem é, a frequência, o que não pode faltar e o que transmitir, uma coisa por vez, com respostas prontas, e entrega o **rascunho** (para quem, o que transmite, olha para, período, agenda, seções, os e-mails de quem recebe, Criar relatório e Ajustar antes de criar); embaixo, "Ou comece de um modelo pronto" com a busca (os modelos que respondem) · 4 abas Agendados, Salvos, Resumos da IA e Histórico: a linha diz "Para {quem} · {o que cobre}" e quantas versões há; o nome e a ação **Abrir** abrem a última versão (sem versão ainda, Gerar agora); Gerar agora fica no ⋯; a estrela de favorito ao lado do nome (os favoritos vêm primeiro) · sem nota de créditos nem custo por execução.
Desde a PD-211 (F4, primeira fatia), o relatório pode ter **blocos** no lugar das seções: o retrato segue a ordem deles
(título, texto fixo, texto da IA com "Escrito pela IA", seção de sempre, peça de dado no widget dos dashboards); o texto
que a IA não escreveu no envio aparece como "A IA não escreveu este texto neste envio. Pedido: “…”.". Vindo de um
dashboard, o passo 2 vira **Blocos** ("O relatório leva, nesta ordem:" o texto da IA que lê o período e as peças) e o
resumo do passo 3 diz "Blocos: texto da IA e N peças do dashboard.".
No rodapé da versão aberta (08.2), desde a PD-211: **Compartilhar link** e **Baixar PDF** (contrato 08.6).
Execução aberta (08.2): o seletor "Versões · N" (a mais nova marcada) · "Gerado {quando} por {pessoa}" (sem nome no cadastro: "por alguém da equipe") · com leitor, "Para {quem}: {objetivo}" e o bloco **Para {quem}** (a leitura da IA) no topo · os blocos com os widgets (números com variação e minilinha, cascata e progresso da meta, antes e depois e o resultado por dia contra o anterior, ranking das campanhas; com foco em criativos, a grade dos anúncios) · o retrato de antes das metas do mês avisa "Este retrato é de antes das metas do mês: por isso diz “sem meta”." com Gerar de novo · sem "Gastou N créditos".
Novo relatório (08.1): os modelos (Resumo do dia, Executivo semanal, Para a diretoria, Resultados do mês para o cliente, Mídia paga do mês, Criativos da semana, Metas do mês, Reunião de resultados, Do zero); no passo 1, **Para quem**, **O que transmitir** e **Olhar para** (o panorama, o resultado do negócio, a operação da mídia, os criativos); entrega no aplicativo e por e-mail, sem WhatsApp. Do zero começa sem seção e sai só com as escolhidas.
States (acréscimos): IA desligada (Criar conversando diz e leva a Integrações; o diálogo segue) · o aviso de erro some em 10 s e ao trocar de aba · gerar de novo no mesmo minuto abre a última versão com a nota "foi gerado há menos de um minuto: abrindo a última versão.".

```
Relatórios                                      [Novo resumo da IA] [Novo relatório]
┌ Criar conversando ──────── Para quem é, a frequência, o que não pode faltar … ┐
│ IA: Para quem é o relatório?  [Diretoria] [Cliente] [Analista de criativos]  │
│ ┌ Rascunho: Resultados do mês para a diretoria ─────────────────────────────┐ │
│ │ Para quem Diretoria · Olha para O resultado do negócio · Semanal, seg 08h │ │
│ │ Quem recebe por e-mail [ana@empresa.com]   [Criar relatório] [Ajustar]    │ │
│ └───────────────────────────────────────────────────────────────────────────┘ │
│ [Descreva o relatório…                                                🎙 ↑] │
│ Ou comece de um modelo pronto   [Procurar modelo]                            │
└──────────────────────────────────────────────────────────────────────────────┘
Agendados 2 · Salvos · Resumos da IA · Histórico 5
☆ Executivo semanal   Para Diretoria · Empresa, últimos 7 dias, 3 versões   [Abrir] ⋯
```

Purpose: empacotar e entregar o dado da empresa. Relatórios montados no servidor com a Meta Ads, as metas e os achados, guardados como retrato de cada execução, e resumos da IA que seguem uma instrução; os dois com agenda no banco e entrega no aplicativo e por e-mail (PD-092).
Entry: menu (Inteligência › Relatórios); atalho `g r`; paleta (Novo relatório e Novo resumo da IA); Campanha e Achado › Criar relatório (`?novo=1` com nome, escopo, seções e a campanha); sino (`?execucao=` para relatório e resumo; `?aba=` em "Agenda pausada" e na saída da lista); `?resumo=` também abre a execução (a tela usa no resumo, e o antigo `/routines?leitura=` chega assim); `/routines`, que redireciona.
Context: empresa aberta; estado da Meta Ads; saldo e IA do espaço; se o envio por e-mail está ligado no ambiente. Perguntar à IA abre com "Relatórios", quantos agendados, salvos e resumos da IA há, e cada resumo ativo com a agenda.
User sees: 1 cabeçalho: h1, "Meta Ads {frescor}", Novo resumo da IA (contorno) e Novo relatório. 2 a faixa da fonte, ou a lacuna quando a Meta Ads não tem dado. 3 abas **Agendados**, **Salvos**, **Resumos da IA** e **Histórico**, com a contagem; abre na primeira que tem item, e a escolhida vai na URL (`?aba=`). Agendados e Resumos da IA usam a linha agendada: o nome (abre a última execução), o que cobre ou a instrução, a agenda e para quem vai, Última e Próxima, Agenda ativa, Gerar agora e ⋯; o resumo diz "{agenda}, dados de {período} · {para quem}, 1 crédito por execução". Salvos: o nome, o que cobre, "gerado em {dia}" ou "ainda não gerado", Gerar agora e ⋯. Histórico: as execuções dos dois, a mais nova primeiro, com o estado só na exceção (Gerando, Erro, Sem créditos), a nota, quando, a entrega, por quem e Abrir. Na aba Resumos da IA, a nota de créditos e o aviso da IA desligada.
Primary actions: Novo relatório (08.1); Novo resumo da IA (08.3; desde a PD-211, um relatório com um texto da IA só, que abre também no editor 08.5); Gerar agora (entrega no aplicativo e abre o resultado, 08.2); abrir uma execução (08.2).
Secondary actions: Agenda ativa (pausar e retomar); ⋯ com Editar, Duplicar, Enviar agora para N e-mails (08.4), Enviar teste para mim e Excluir (confirma; o Histórico fica).
Output: relatório ou resumo no banco; execução gravada como retrato; e-mail enviado; agenda pausada ou retomada.
Next: 08.2; 12 › Créditos de IA; 14 e 14.1 (a fonte e a IA).
States: carregando (esqueleto); leitura falhou ("Não deu para carregar os relatórios." com Tentar de novo; no Histórico, "Não deu para carregar o histórico." com Tentar de novo); aba vazia (Agendados: "Nenhum relatório agendado." com Criar relatório; Salvos: "Nenhum relatório salvo."; Resumos da IA: "Nenhum resumo da IA." com Criar resumo da IA; Histórico: "Nada gerado ainda."); Meta Ads sem dado (a lacuna; dá para criar, e Gerar agora responde "A Meta Ads ainda não tem dado nesta empresa: conecte a conta em Integrações ou espere a primeira sincronização.", sem abrir execução); Meta Ads com dado que não chega ao período (Gerar agora abre a execução, que fica com erro no Histórico, e responde "A Meta Ads ainda não tem dado do período deste item. Espere a sincronização ou mude o período."); e-mail não ligado no ambiente (a linha diz "no aplicativo (e-mail não ligado)", e Enviar agora e o teste somem do ⋯); IA desligada (aviso na aba Resumos da IA, com Abrir Integrações); sem saldo para o resumo (a nota de créditos; Gerar agora, Enviar agora e o teste do resumo não rodam); gerando ("Gerando {nome}…"; com execução rodando, o Histórico relê a cada 8 segundos); quem criou saiu da empresa (selo "Quem criou saiu da empresa"; a agenda pausa); quem não criou e não é Administrador (sem Editar, Enviar agora e Excluir; Agenda ativa responde com o motivo); erro de uma ação (alerta com o texto do código e Fechar); sem empresa aberta ("Abra uma empresa para ver e criar relatórios.").
Vigente desde 2026-10-16 (PD-087 · PD-092): tudo do banco e da API, sem relatório de exemplo. WhatsApp fica "Em breve", "Gerar agora" não manda e-mail, e excluir pede confirmação em vez de "Desfazer".
Purpose: empacotar e distribuir: lista de reports, agendamentos e criação guiada.
Entry: nav · "+ Report" em Explorer / Commerce / Campaign / Product / Insight / Agent.
Context: company · período. Ask AI abre com "Reports · N ativos".
User sees: 1 lista (nome · escopo · seções · agenda · destinatários · última execução · formato) · 2 CTA Novo report.
Primary actions: Novo report (Dialog em 3 passos: escopo → seções → agenda/destinatários) · abrir report (visualização web mock).
Secondary actions: gerar agora · pausar agenda.
Output: report criado / gerado (local).
Next: Report View (mock inline) · Ask AI "interprete".
States: sem reports · geração em andamento · resumo da IA recusado pela conta do OpenRouter (chave, saldo, modelo: o motivo no aviso e na execução).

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

- 2026-10-16 — **Relatórios do banco, em quatro abas; gerar não manda e-mail (PD-087 · PD-092)** (`reports-screen.tsx`, `components/acoes-da-linha.tsx`, `components/historico.tsx`, `lib/conta/relatorios.ts`, `server/rotas/relatorios.ts`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: a tela lê e muda tudo pela API; saem o corpo montado no navegador (`report-body.ts`), os providers de exemplo e o armazenamento da área no navegador. Quatro abas: Agendados, Salvos, Resumos da IA e Histórico. "Gerar agora" roda na hora, entrega só no aplicativo e abre o resultado; o e-mail para a lista sai por "Enviar agora", com a confirmação dos destinatários (08.4), e só para quem criou ou um Administrador. Qualquer pessoa da empresa gera, duplica e pede "Enviar teste para mim", que vai só para o e-mail dela. Editar, pausar e excluir são de quem criou ou de um Administrador. A agenda de quem saiu da empresa pausa sozinha, com o selo na linha e um aviso no sino para a empresa; o Administrador que retoma passa a ser o dono ("Agenda retomada: {nome}. Agora ela é sua"). Excluir confirma ("A agenda para e o item sai da lista. As execuções já geradas continuam no Histórico."; no Salvo, "O item sai da lista. …"). Quando é a pessoa que pede, a mesma ação (gerar, enviar ou teste) roda no máximo uma vez por minuto no mesmo relatório ("Você fez o mesmo há menos de um minuto. Espere um minuto para repetir."); gerar para conferir e logo enviar não espera (revisão de 2026-10-16, `20261016220000_relatorio_enviar_depois_de_gerar.sql`).
  - Why: PD-087 (fim dos dados de exemplo) e PD-092. Gerar para ver não pode mandar e-mail ao cliente, e a lista do cliente e a cota de e-mail do espaço são de quem responde pelo relatório. Reportei e DashThis separam gerar de enviar.
  - Impacts: 08.1 a 08.4; 15 (os avisos do sino); `supabase/migrations/20261016150000_relatorios.sql` (tabelas `relatorios` e `relatorio_execucoes`, com RLS de leitura por membro); eventos `relatorio.criado`, `editado`, `pausado`, `retomado`, `excluido`, `gerado` e `teste`.

```
Relatórios                                       [Novo resumo da IA] [Novo relatório]
Meta Ads atualizada até 14:05 de hoje
(faixa da fonte; sem dado da Meta Ads, a lacuna da fonte)
Agendados 3   Salvos 1   Resumos da IA 2   Histórico 14
┌────────────────────────────────────────────────────────────────────────────────┐
│ Executivo semanal                       Última    Próxima                      │
│ Empresa, últimos 7 dias · 5 seções      hoje      seg, 08:00                   │
│ Toda segunda, 08:00 · a@cliente.com, b@cliente.com   [● Agenda ativa]          │
│ [Quem criou saiu da empresa] (selo, só quando é o caso)   [Gerar agora]  ⋯     │
└────────────────────────────────────────────────────────────────────────────────┘
⋯ Editar*, Duplicar, Enviar agora para 2 e-mails*, Enviar teste para mim, Excluir*
  (* só quem criou ou um Administrador; os dois envios só com o e-mail ligado no ambiente)

Resumos da IA   (nota de créditos)
                A IA ainda não está ligada no espaço. Conecte o OpenRouter para os
                resumos rodarem.                                 [Abrir Integrações]
                Leads de ontem   “Quantos leads vieram ontem…”   [●] Gerar agora  ⋯
                Diária, 07:30, dados de ontem · no aplicativo, 1 crédito por execução
Histórico       Executivo semanal  [Erro]       hoje, 08:00   Não entregue      Abrir
                A Meta Ads tem dado até 14 out, antes do…     pela agenda
                Leads de ontem  Resumo da IA    ontem, 07:30  No aplicativo e   Abrir
                                                              2 e-mails, por Ana
```

- 2026-10-16 — **08.1 Novo relatório: três passos, só com o que a Meta Ads sustenta (PD-092 · PD-095)** (`components/relatorio-dialog.tsx`, `components/agenda-e-entrega.tsx`, `rascunho.ts`, `lib/report-link.ts`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: o mesmo diálogo cria, edita ("Salvar") e duplica ("{nome} (cópia)", com "Criar cópia"). Passo 1, "Modelo, escopo e período" ("Escopo e período" quando vem com contexto, ao editar e ao duplicar): Começar de Resumo do dia, Executivo semanal, Mídia paga do mês, Metas do mês, Reunião de resultados ou Em branco (marcado); o modelo preenche nome (enquanto a pessoa não escreveu outro), escopo, seções, período e agenda (Reunião de resultados vem sem agenda). O modelo E-commerce da semana (PD-052) não está no diálogo: sem conector de loja, ele não tem dado (PD-095). Escopo Empresa ou Mídia paga; vindo de uma campanha, "Sobre: {campanha} (campanha)" com "Usar a empresa toda". Período só com dias fechados: Ontem, Últimos 7 dias, Mês atual (do dia 1 até ontem), Mês anterior ou Personalizado (calendário nos 13 meses que a Meta Ads guarda); "Hoje" sai. Embaixo, uma frase diz como o período anda a cada execução. Passo 2: as 8 seções que a Meta Ads sustenta (Resumo do dia, Resumo executivo, Indicadores vs meta, O que mudou, Precisa de ação, Campanhas, Recomendações e Próximas ações), cada uma com o que traz, e "Produtos e Funil entram quando houver loja conectada.". Passo 3: Agenda (Diária, Semanal com o dia, Mensal do dia 1 ao 28, ou "Sem agenda (gerar quando quiser)", que deixa o relatório em Salvos), a hora de meia em meia hora, em Brasília; Entrega: No aplicativo (sempre), Por e-mail (até 10 endereços, separados por vírgula; sem agenda, "Recebem quando você usar “Enviar agora”, no ⋯ da linha."; com o e-mail desligado no ambiente, a lista fica guardada e a nota diz que, até lá, o relatório fica no aplicativo) e WhatsApp "Em breve"; por fim, o resumo do que foi escolhido, com a primeira execução por extenso ("Próxima" ao editar; sem agenda, "Sem agenda: fica em Salvos e gera quando você pedir."). Campanha e Achado › Criar relatório abrem o passo 1 já preenchido: o nome (a campanha com o período, ou o título do achado), Mídia paga, as seções da origem, Últimos 7 dias e sem agenda; a campanha vai junto quando o achado é de campanha.
  - Why: o corpo sai do servidor só com dado real, e a agenda roda no banco a cada 15 minutos (PD-092). Produtos e Funil pedem loja (PD-095). O período é relativo ao dia em que roda, como no Reportei e no DashThis.
  - Impacts: 02.3 e 04.1 (Criar relatório); `server/relatorios/corpo.ts` (as seções, sempre na mesma ordem); o e-mail só é validado quando marcado, com a mesma regra na tela, na API e no banco.

```
┌ Novo relatório · passo 1 de 3 ──────────────────────────┐
│ Modelo, escopo e período                                │
│ Começar de                                              │
│ ( ) Resumo do dia          Investimento de ontem e …    │
│ ( ) Executivo semanal      Resumo, indicadores e o que… │
│ ( ) Mídia paga do mês      ( ) Metas do mês             │
│ ( ) Reunião de resultados                               │
│ (•) Em branco              Você escolhe o escopo e …    │
│ Nome     [Executivo semanal                ]            │
│ Escopo   [Empresa ▾]                                    │
│ Período  [Últimos 7 dias ▾]                             │
│ Os 7 dias antes de cada execução, comparados com os 7   │
│ anteriores.                                             │
│                                 [Cancelar] [Avançar]    │
└─────────────────────────────────────────────────────────┘
passo 2  Seções incluídas: as 8 da Meta Ads, cada uma com o que traz
         Produtos e Funil entram quando houver loja conectada.
passo 3  Agenda   [Semanal ▾]   Quando [Toda segunda ▾] [às 08:00 ▾]
         Entrega  [x] No aplicativo   Sempre: cada execução fica no Histórico desta tela.
                  [ ] Por e-mail   [ana@empresa.com, bruno@empresa.com]
                  [ ] WhatsApp   Em breve
         Executivo semanal, a empresa toda, últimos 7 dias. Seções: …
         Primeira execução segunda, 20 out, às 08:00.
                                        [Voltar] [Criar relatório]
vindo de uma campanha: Sobre  Prospecção BR (campanha)  Usar a empresa toda  (sem "Começar de")
```

- 2026-10-16 — **08.2 Execução: o retrato daquele dia (PD-092)** (`components/execucao-dialog.tsx`, `components/corpo-do-relatorio.tsx`, `components/report-chart.tsx`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: diálogo aberto pelo nome na linha, por Abrir no Histórico, por Gerar agora, pelo sino e pelo "Abrir na The Growth" do e-mail (`?execucao=`, nos dois tipos; a tela abre o resumo com `?resumo=`, que também vale; fechar limpa a URL). Mostra o retrato gravado, sem recalcular: "{sobre}, {período} vs {comparação}", "Gerado {quando} {por quem} · dados até {dia}" e as seções escolhidas (evidência, indicadores com o gráfico do mês e a meta, listas e tabelas); no resumo da IA, a instrução e a resposta no padrão de evidência. Enquanto roda, "Gerando agora. O resultado aparece aqui quando terminar." (relê a cada 4 segundos); com erro ou sem créditos, "Não gerado." com a nota. Embaixo, a entrega: "No aplicativo, no Histórico de Relatórios." e, por endereço, "enviado", "não saiu" ou "e-mail não ligado", e os créditos gastos. Não sai relatório de zeros nem resumo sobre nada: sem dado nenhum da Meta Ads, "Gerar agora" recusa antes de abrir a execução, e a da agenda fica com erro ("Sem dado da Meta Ads: conecte a conta em Integrações ou espere a primeira sincronização."); com dado que não chega ao período, a execução fica com erro pela agenda e também pelo "Gerar agora", com a nota "A Meta Ads tem dado até {dia}, antes do período ({período})."; com dado que para antes do fim do período, o retrato sai com o aviso "A Meta Ads tem dado até {dia}.". O resumo executivo omite o custo por resultado quando não há resultado e o ROAS quando não há investimento. Execução de relatório excluído continua abrindo, com o nome daquele dia.
  - Why: o histórico diz o que eram os números no dia em que foram entregues (PD-092); refazer o número desmentiria o e-mail. Toma o lugar da antiga visualização do relatório.
  - Impacts: 15 (os links do sino); o Histórico de 08.

```
┌ Executivo semanal ────────────────────────────────────────────┐
│ Empresa, {período} vs {comparação}                            │
│ Gerado hoje, 08:00 pela agenda · dados até 15 out             │
│ Resumo executivo      dado: a frase do período                │
│ Indicadores vs meta   indicadores e o acumulado com a meta    │
│ Campanhas             tabela                                  │
│ ───────────────────────────────────────────────────────────── │
│ Entrega                                                       │
│ No aplicativo, no Histórico de Relatórios.                    │
│ Por e-mail: a@cliente.com (enviado), b@cliente.com (não       │
│ saiu).                                                        │
│ Gastou 1 crédito de IA.                      (só no resumo)   │
│                                                     [Fechar]  │
└───────────────────────────────────────────────────────────────┘
rodando:       Gerando agora. O resultado aparece aqui quando terminar.
erro:          Não gerado. {nota}
sem créditos:  Não gerado: sem créditos de IA. {nota}
resumo da IA:  Instrução: … e a resposta no padrão de evidência
```

- 2026-10-16 — **08.3 Novo resumo da IA: o Copiloto do servidor numa agenda (PD-064 · PD-092)** (`features/routines/resumo-dialog.tsx`, `server/relatorios/resumo.ts`, `server/relatorios/leitor.ts`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: o diálogo da antiga rotina (13), para criar, editar e duplicar: Nome, Instrução (até 1.000 caracteres), Dados de (Ontem, Últimos 7 dias, Mês atual ou Mês anterior), Agenda (diária, semanal ou mensal; o resumo sempre tem agenda) e Entrega, como no 08.1. Roda o Copiloto do servidor, pelo OpenRouter e com o modelo do espaço; a escolha de agente sai. Custa 1 crédito por execução, só quando a resposta traz dado (PD-064): o crédito é reservado ao abrir a execução, confirmado com a resposta com dado e devolvido em qualquer outro fim. Na agenda, a leitura é feita em nome de quem criou, e o crédito sai em nome dela; sem saldo, a execução fica "sem créditos" no Histórico. No "Gerar agora", no "Enviar agora" e no teste, em nome de quem pediu; sem saldo, a tela recusa antes de abrir a execução e mostra a nota de créditos. Antes de salvar: "Primeira execução {quando}. Cada execução gasta 1 crédito do espaço, cerca de N no mês. Sem resposta com dado, não gasta." e a nota de créditos.
  - Why: PD-066 e PD-092. A reserva impede que duas execuções ao mesmo tempo usem o mesmo crédito.
  - Impacts: 13 (absorvida); 12 › Créditos de IA (enquanto a execução roda, cerca de 2 minutos, a reserva aparece como consumo e some se for devolvida); `interno.reservar_credito`, `relatorio_iniciar` e `relatorio_concluir`.

```
┌ Novo resumo da IA ───────────────────────────────────────┐
│ A IA segue a instrução com o dado da Meta Ads na         │
│ frequência escolhida. Cada resposta fica no Histórico.   │
│ Nome       [Leads de ontem                      ]        │
│ Instrução  [Quantos leads vieram ontem e …      ]        │
│ Dados de   [Ontem ▾]                                     │
│ Agenda     [Diária ▾]   Quando [às 07:30 ▾]              │
│ Entrega    (como no 08.1)                                │
│ Primeira execução amanhã, às 07:30. Cada execução gasta  │
│ 1 crédito do espaço, cerca de 30 no mês. Sem resposta    │
│ com dado, não gasta.                                     │
│ (nota de créditos)                                       │
│                           [Cancelar] [Criar resumo]      │
└──────────────────────────────────────────────────────────┘
```

- 2026-10-16 — **08.4 Enviar agora, com os destinatários à vista (PD-092)** (`reports-screen.tsx`, `POST /api/relatorios/:relatorio/gerar` com `enviar`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: "Enviar agora para N e-mails" fica no ⋯ só para quem pode mudar o relatório e com o e-mail ligado no ambiente; no resumo, o item diz o custo. A confirmação "Enviar “{nome}” agora?" diz "Gera agora, com o dado do período, e envia por e-mail. Cada pessoa recebe a sua cópia." (no resumo, "…; gasta 1 crédito se a resposta trouxer dado."), lista os endereços e tem Cancelar e "Enviar para N e-mails" ("Enviando…"). Depois: "Enviado para N e-mails: {nome}", ou o aviso "O e-mail não saiu. Confira o domínio de envio no Resend e tente de novo; o resultado está no Histórico." ou "Não saiu para {endereços}. Os outros receberam; o resultado está no Histórico.". Limite do espaço: 200 e-mails a cada 24 horas, com 50 reservados à agenda, então o envio à mão para nos 150 ("O espaço chegou ao limite de e-mails enviados à mão nas últimas 24 horas. A agenda segue entregando; o envio à mão volta em até um dia.").
  - Why: mandar ao cliente pede confirmação explícita, e a reserva protege a entrega agendada de um excesso de envios à mão.
  - Impacts: `interno.limite_de_envios` e `interno.reserva_da_agenda`; código `limite_de_envios` (429) em `server/banco.ts`.

```
┌ Enviar “Executivo semanal” agora? ───────────────────┐
│ Gera agora, com o dado do período, e envia por       │
│ e-mail. Cada pessoa recebe a sua cópia.              │
│ ┌ a@cliente.com                                 ┐    │
│ └ b@cliente.com                                 ┘    │
│                   [Cancelar] [Enviar para 2 e-mails] │
└──────────────────────────────────────────────────────┘
```

- 2026-10-16 — **E-mail do relatório e a página Sair da lista, fora do app (PD-092)** (`server/email.ts`, `server/relatorios/executar.ts`, `server/relatorios/sair.ts`, `GET` e `POST /api/relatorios/sair`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: um e-mail por pessoa, para ninguém ver o endereço do outro, num lote só por execução, com nova tentativa que não reenvia. O e-mail traz o corpo da execução, "Abrir na The Growth" e o rodapé "Você recebe este e-mail porque {quem configurou} pôs {endereço} na entrega de “{nome}”, da {empresa}." com o link "Sair da lista" (e o cabeçalho de saída com um clique); a resposta vai para quem configurou. A página de saída, com a marca, pede a confirmação ("Parar de receber este relatório por e-mail em {endereço}?" e o botão Sair da lista), porque o leitor de links do provedor de e-mail abre os links sozinho; confirmar tira o endereço, grava evento e avisa quem criou. Depois: "Você saiu da lista", "Pronto" (o relatório não existe mais) ou "Link inválido". O link é assinado com uma chave só para isso.
  - Why: o limite do Resend e o padrão de lista de e-mail (RFC 8058).
  - Impacts: o deploy precisa de `APP_URL`, `CHAVE_DOS_TOKENS`, `RESEND_API_KEY` e `EMAIL_REMETENTE` com domínio verificado; trocar `CHAVE_DOS_TOKENS` invalida os links já enviados; evento `relatorio.saiu_da_lista`.

```
The Growth
Executivo semanal
{empresa}, {período}          (aviso, quando a Meta Ads tem dado só até um dia antes)
o corpo da execução, seção por seção
[Abrir na The Growth]
─────
Você recebe este e-mail porque Ana pôs b@cliente.com na entrega de “Executivo semanal”,
da Clínica X. Sair da lista

┌ The Growth ───────────────────────────┐
│ Sair da lista                         │
│ Parar de receber este relatório por   │
│ e-mail em b@cliente.com?              │
│ [Sair da lista]                       │
└───────────────────────────────────────┘  depois: "Você saiu da lista" ou "Link inválido"
```

- 2026-10-16 — **Agenda no banco: falhas e avisos (PD-092 · PD-093)** (`server/relatorios/agenda.ts`, `GET /api/tarefas/relatorios`, `relatorios_a_rodar`, `interno.encerrar_paradas`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: o Supabase Cron chama a API a cada 15 minutos, com o `CRON_SECRET`; a fila devolve as execuções já abertas, e a API roda até 3 de cada vez, até o prazo da função. A vez que não abre vira uma execução com erro no Histórico ("Não deu para abrir a execução."), com o evento `relatorio.falhou`, e a fila segue com as outras. A execução parada há mais de 15 minutos é encerrada com erro ("A execução não terminou."), devolve o crédito reservado e, se era da agenda, avisa quem criou. Os avisos da agenda vão a quem criou: pronto, "E-mail não saiu" ou "E-mail não saiu para todos", sem créditos e erro; o e-mail não configurado não gera aviso, porque a linha da tela já diz isso. Acima do limite diário de e-mails do espaço (08.4), a agenda entrega só no aplicativo, e o e-mail fica como "não saiu" (com o aviso "E-mail não saiu"). A agenda de empresa arquivada pausa sem aviso.
  - Why: nenhuma vez da agenda se perde sem rastro, e quem criou fica sabendo quando a entrega ao cliente falhou.
  - Impacts: 15 (os textos dos avisos); o pg_cron "relatorios" e o Vault com `app_url` e `cron_secret`.
- 2026-10-16 — **Revisão: o Resumo da IA e o OpenRouter** (`server/relatorios/resumo.ts` · `executar.ts`): a resposta passa por `lerResposta`, como no 05 (antes, com o GPT-6.1 Sol, virava `ia_sem_resposta`). Quando o OpenRouter recusa a chamada pela conta, a execução termina com `ia_chave_recusada`, `ia_sem_saldo_openrouter` ou `ia_modelo_indisponivel` (502), e o aviso e a nota da execução dizem o motivo do 05 no lugar de "Não deu para gerar agora."; o crédito reservado volta.

---

- 2026-10-20 — **Criar conversando, para quem lê, visual, versões e só por e-mail (PD-147 · PD-148 · PD-149)**
- 2026-10-21 — **Criar conversando na coluna de leitura (PD-161)**: 720 px alinhados ao título do cartão; as sugestões da conversa vazia em chips abaixo da caixa; o microfone com as barras da marca.
  - Status: Accepted
  - Date: 2026-10-20
  - Decision: a conversa no topo monta o rascunho (a IA nunca grava); o relatório tem leitor e foco, e a execução abre com a leitura para quem lê; o retrato ganha widgets e a comparação com o período anterior em gráfico; a linha abre a última versão e as versões ficam à vista; "Em branco" vira "Do zero"; o aviso de limite some; "por" sem nome vira "por alguém da equipe"; sem créditos (PD-131); a entrega é no aplicativo e por e-mail (o WhatsApp sai).
  - Why: reunião de 19/10 (README › Relatórios; defeitos 6, 7 e 8).
  - Impacts: `reports-screen.tsx` · `criar-conversando.tsx` · `modelos.ts` · `relatorio-dialog.tsx` · `execucao-dialog.tsx` · `corpo-do-relatorio.tsx` · `agenda-e-entrega.tsx` · `resumo-dialog.tsx` · `server/relatorios/*` · `server/ia/relatorios.ts`.

- 2026-10-21 — **Relatório aberto como documento (passada visual PD-162 · PD-163)**
  - Status: Accepted
  - Date: 2026-10-21
  - Decision: a execução abre numa coluna de 880 px com o cabeçalho do documento (o nome, "{empresa} · {o que cobre}" e "Gerado … · dados até …"); a leitura para quem lê no topo em 15 px com a atribuição da IA e as barras da marca; os indicadores numa faixa em poço muted com os números em Poppins que rolam ao abrir (centavos menores no dinheiro); o gráfico do mês se desenha e o ponto do último dia entra depois; a tabela com o cabeçalho em muted e linhas de 36 px. Gerando: as barras que sobem e a fase ("Lendo a Meta Ads e montando o relatório…") no lugar do aviso parado; "Não gerado." em vermelho. Na lista, "Criar conversando" sai do cartão (a conversa não mora em cartão), com as sugestões "Relatório semanal para o cliente", "Fechamento do mês para os sócios" e "Criativos da semana para o analista"; os modelos prontos viram cartões-link com "Para …"; o vazio de cada aba com as barras em névoa, o título e a próxima ação.
  - Why: direção visual de 20/10 (› Relatórios) e vídeo dos investidores.
  - Impacts: `execucao-dialog.tsx` · `corpo-do-relatorio.tsx` · `report-chart.tsx` · `reports-screen.tsx` · `criar-conversando.tsx`.

- 2026-10-21 — **Ciclo de referências: o relatório aberto como documento executivo**
  - Status: Accepted
  - Date: 2026-10-21
  - Decision: o cabeçalho do documento com o nome em 22 px e as versões à direita, na linha do nome; a leitura da IA em destaque, num cartão em `primary-subtle` com o autor no topo ("Leitura da IA", uma atribuição) e o "O que transmitir" no pé (sai a linha "Para …" que repetia o título); o resumo executivo como texto corrido, o dado em 15/600 sem rótulo e a interpretação e a recomendação com o prefixo em minúscula (sai a coluna de rótulos em caixa alta); a faixa de indicadores com tantas colunas quantos indicadores (até 4; com 5, cinco colunas na largura do documento; sem indicador órfão), hairline entre eles quando cabem numa linha e a nota com a tag do tom e a seta (variação) ou a marca ✓ ✕ − (meta); o que mudou com as frases primeiro, em linhas, e depois os gráficos na largura toda, o antes e agora em três colunas; as listas em linhas com hairline, o que pede ação com a marca da severidade e as próximas ações numeradas; o resumo da IA com a instrução em cima e a resposta num cartão; o Histórico com o cabeçalho das colunas e o destaque com respiro; "Entrega" no passo 3 no tamanho dos outros rótulos. Estrutura, contratos e comportamento iguais.
  - Why: ciclo de referências de 21/10 (affectUI › resposta com fontes, o que mudou, total e partes; TypeUI › rótulo e dado, sinal de status; Mercury › tabela de transações).
  - Impacts: `execucao-dialog.tsx` · `corpo-do-relatorio.tsx` · `historico.tsx` · `agenda-e-entrega.tsx` · `scripts/e2e/conta.e2e.mjs` (o passo dos Relatórios virou `relatorios(a)`, com `E2E_SO=relatorios` e `E2E_ATE=relatorios`, e as fotos `08c-*`).

## SCREEN 08.5 Editor do relatório · PD-211 · PD-210

Purpose: montar o relatório como um documento: ver cada bloco com o dado do período e mudar conversando ou à mão.
Entry: Relatórios › ⋯ do relatório › Editar documento (`/reports/:id/editar`) · só quem pode mudar o relatório.
Context: a empresa aberta e o período do relatório (não o do topo).
User sees: a barra de 48 px (Relatórios › o nome do relatório, "Documento", "Editando" ou "Salvo"; Desfazer, Descartar
ou Fechar, Salvar) · no meio, numa coluna de 880 px, a nota "Prévia com o dado de {período}. Clique num bloco para pedir
a mudança só nele (Shift soma outro).", o documento num cartão (cada bloco com a moldura: selecionar para a conversa,
subir, descer, editar o título ou o texto, destacar o texto, remover; o texto da IA mostra "Texto da IA, escrito a cada
envio" e o pedido) e a barra "Acrescentar" (Título, Texto, Texto da IA, Seção ▾ com as que faltam) · à direita, a
bandeja "Editar com a IA" (a conversa, o chip "Muda só …" dos selecionados, a caixa com anexo de imagem).
States: carregando (esqueleto) · falha com Tentar de novo · relatório que não existe ou é resumo da IA · sem permissão
("Só quem criou o relatório ou um Administrador muda o documento.") · sem dado na Meta Ads (a prévia avisa; salva do
mesmo jeito) · IA desligada (a conversa avisa; a mão segue) · salvo ("Documento salvo: o próximo envio sai assim.").

```
Relatórios › Executivo semanal   Documento          Desfazer  Descartar  Salvar
┌──────────────────────────────────────────────┬────────────────────────┐
│ Prévia com o dado de 16–22 out. Clique num   │ Editar com a IA        │
│ bloco para pedir a mudança só nele.          │                        │
│  ┌ documento (880 px) ───────────────────┐   │  (conversa)            │
│  │ # A semana                 [↑ ↓ ✎ 🗑] │   │                        │
│  │ Texto da IA, escrito a cada envio     │   │                        │
│  │ Pedido: “explique o que puxou…”       │   │                        │
│  │ Resumo executivo (prévia)             │   │ Muda só: Texto da IA × │
│  │ [peça: CPA por campanha]              │   │ [O que muda?]          │
│  └───────────────────────────────────────┘   │                        │
│  Acrescentar  + Título  + Texto  + Texto da IA  + Seção ▾              │
└──────────────────────────────────────────────┴────────────────────────┘
```

Decision log
- 2026-10-23 — Criada com a PD-211 (F4, segunda fatia). O relatório sem blocos abre com as seções dele como blocos; só
  ao salvar ele passa a ter documento. A prévia não gasta IA (o texto da IA mostra o pedido; ela escreve no envio).

## SCREEN 08.6 Relatório compartilhado e PDF · PD-211 · PD-096

Purpose: entregar o relatório para quem não tem login (o cliente, a diretoria) e em PDF.
Entry: a versão aberta (08.2) › Compartilhar link (cria o link e mostra o endereço uma vez) e Baixar PDF (abre a página
de impressão numa aba) · o link `/relatorio/:token`, sem login · `/reports/imprimir/:execucao`, com login.
User sees (link): fora da shell, a marca e "Baixar PDF"; o nome do relatório (h1), a empresa e o período, "Gerado em …
· dados até …" e o retrato (os mesmos blocos de 08.2); no rodapé, "Compartilhado por …. Só leitura; mostra sempre a
última versão.". Sem versão ainda: "Este relatório ainda não foi gerado. Volte depois do próximo envio.".
User sees (PDF): a página branca com a marca, o nome, o período e o retrato; "Voltar aos relatórios" e "Imprimir ou
salvar em PDF" somem na impressão; a impressão do navegador abre sozinha quando o retrato chega.
Compartilhar (diálogo): o que o link mostra, o endereço com Copiar ("Guarde o link agora: por segurança, ele só aparece
aqui."), os links ativos, Criar link ou Criar outro link e Parar de compartilhar.
States: link parado, inválido ou de empresa arquivada ("Este link não está mais disponível.") · muitas aberturas
seguidas · limite de links da empresa · PDF de versão sem retrato · sem login no PDF.

```
[The Growth]                                        [Baixar PDF]
CPA por campanha
Loja Teste · 16–22 out
Gerado em 23 out · dados até 22 out
┌ retrato ─────────────────────────────────────────────┐
│ Escrito pela IA: o período em duas frases…            │
│ [Resumo do período]  [CPA por campanha]  …            │
└───────────────────────────────────────────────────────┘
Feito com The Growth      Compartilhado por Arthur. Só leitura; mostra sempre a última versão.
```

Decision log
- 2026-10-23 — Criada com a PD-211 (F4, terceira fatia): o link segue a última versão gerada (sem recalcular) e o PDF
  é a impressão do navegador.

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

**Revisão 2026-10-16 (PD-087 · PD-094): Formações do banco, Processos com o "baixado" no banco.** Vale sobre o que está acima.

**09 Formações** (`/learn`)
Purpose: aprender com as formações publicadas pela equipe da The Growth, com o progresso e os certificados da pessoa.
Entry: menu (Formações) · paleta · breadcrumb de 09.1 e 09.2 · sino (certificado emitido).
Context: pessoa (progresso e certificados, no banco). Perguntar à IA abre com "Formações", a formação em andamento (ou "Nenhuma formação em andamento"), quantas estão publicadas e as aulas concluídas.
User sees: 1 cabeçalho: h1 e o resumo sem zero ("5 de 12 aulas concluídas · 1 certificado"; sem aula concluída, "3 formações · 12 aulas"; catálogo vazio, nada) e, só para a equipe da The Growth, **Editar catálogo** (09.4) · 2 busca e categorias (só as que têm formação) · 3 Continuar de onde parou · Destaque no oceano (escolhido pela equipe: Começar formação ou Continuar formação, O que você vai aprender) · Explorar formações · 4 Concluídas e certificados (Ver certificado).
Primary actions: abrir formação (cartão) · começar ou continuar (→ aula).
Secondary actions: buscar (`?q=`) · categoria (`?categoria=`) · ver certificado · Editar catálogo (equipe).
Output: formação ou aula aberta.
Next: 09.1 · 09.2 · 09.4 (equipe).
States: carregando (esqueleto) · **catálogo vazio** ("Nenhuma formação publicada ainda." e "As formações da The Growth aparecem aqui quando forem publicadas, com o seu progresso e o certificado de cada uma."; para a equipe, Criar a primeira formação → 09.5) · busca sem resultado · falha ("Não foi possível carregar as formações." com Tentar de novo) · equipe vê também os rascunhos, com "· rascunho" no cartão.

**10 Processos** (`/processes`)
Purpose: baixar os documentos da The Growth (playbooks, modelos, planilhas, ferramentas, cargos) e aplicá-los com um agente.
Entry: menu (Processos) · "Documentos para aplicar" de 09.1 e 09.2 · `/playbooks/:id` (→ `?item=`).
Context: pessoa (o "baixado" é dela, no banco). Perguntar à IA abre com "Processos", o resumo e a contagem por categoria.
User sees: h1 · "{N} documentos · {M} baixados por você" (sem baixado, só "{N} documentos") · busca · Todos · Playbooks · Modelos · Planilhas · Ferramentas · Cargos · grade de cartões: título, para que serve, "{categoria} · {formato}, {tamanho}" ou "✓ Baixado · {formato}, {tamanho}", **Baixar** (ou Baixar de novo) e, quando há agente, Aplicar com agente.
Primary actions: baixar (arquivo de `public/materiais/`; registra o "baixado" e conta as vezes).
Secondary actions: buscar (`?q=`) · categoria (`?categoria=`) · aplicar com agente (`/agents/<agente>?material=<id>`).
Output: arquivo baixado · nota "Documento baixado: {título}".
States: busca sem resultado · `?item=` rola até o documento e o destaca.

```
Formações                                              [Editar catálogo]*
5 de 12 aulas concluídas · 1 certificado
[Buscar formação ×]  Todas · Tráfego Pago · Growth …
Continuar de onde parou   ┌ cartão ┐ ┌ cartão ┐
┌ Destaque (oceano) ──────────────────────────────────┐
│ Título · categoria         [Começar formação] [Ver]  │
│ O que você vai aprender  ✓ … ✓ …                     │
└──────────────────────────────────────────────────────┘
Explorar formações  ┌cartão┐ ┌cartão┐ ┌cartão · rascunho*┐
Concluídas e certificados   Título · 16 out   [Ver certificado]
vazio: Nenhuma formação publicada ainda.
       As formações da The Growth aparecem aqui quando forem publicadas…
       [Criar a primeira formação]*
* só para a equipe da The Growth

Processos                                   [Buscar documento]
18 documentos · 3 baixados por você
Todos · Playbooks · Modelos · Planilhas · Ferramentas · Cargos
┌ Revisão do funil ─────────┐┌ 150 ferramentas de marketing ┐
│ Achar a etapa que perde…  ││ Por categoria, uso e preço   │
│ ✓ Baixado · PDF, 180 KB   ││ Ferramentas · XLSX, 40 KB    │
│ [Baixar de novo] Aplicar… ││ [Baixar]                     │
└───────────────────────────┘└──────────────────────────────┘
```

Decision log
- 2026-10-16 — **09 Formações do banco, começando vazio (PD-087 · PD-094)**
  Status: Implementado
  Date: 2026-10-16
  Decision: o catálogo publicado vem do banco (`/api/formacoes`), com o progresso da pessoa, e começa vazio: nada de formação inventada (sai o seed de `mocks/learn.ts` da tela, o `SAMPLE_VIDEO` e `public/media/*`). Mantém busca, categorias, Continuar de onde parou, destaque editorial, Explorar formações e Concluídas e certificados (`/api/certificados`). Quem é da equipe da The Growth vê também os rascunhos e o botão Editar catálogo, que só aparece com a chave secreta configurada no deploy. Falha de carga mostra Tentar de novo. O `LearnProvider` fica só com a nota da última ação.
  Why: PD-087 (sem curso inventado) e PD-094 (o catálogo é da The Growth, editado pela equipe dela). O subtítulo não mostra zero (PD-046).
  Impacts: `learn-screen.tsx` · `components/course-card.tsx` · `lib/conta/conteudo.ts` · `server/rotas/conteudo.ts` · `supabase/migrations/20261016170000_conteudo.sql` · `app/learn.tsx`.
- 2026-10-16 — **10 Processos com o "baixado" no banco (PD-094)**
  Status: Implementado
  Date: 2026-10-16
  Decision: os documentos de `public/materiais/` são conteúdo do produto, com o catálogo em `src/content/materiais.ts` (sai `mocks/misc`). O "baixado" é da pessoa, no banco (`registrar_download`, `materiais_baixados`), e conta as vezes; o subtítulo diz quantos ela baixou. Busca, categoria e `?item=` seguem na URL.
  Why: PD-072 e PD-094: o material já era da The Growth; muda de pasta, não de conteúdo. O "baixado" no navegador não acompanhava a pessoa em outro aparelho (PD-087).
  Impacts: `processes-screen.tsx` · `src/content/materiais.ts` · `/api/materiais/*` · `components/material-list.tsx` (09.1 e 09.2).
- 2026-10-20 — **10 Os documentos viram POPs, um por cargo (PD-157)**
  Status: Implementado nos arquivos; a tela não muda nesta entrega (o nome Conhecimento e o fim do "Ver Serviços" são da frente Fundação)
  Date: 2026-10-20
  Decision: 23 documentos em vez de 18. Cada um responde a uma pergunta prática, com a mesma estrutura (em que momento da empresa usar, passo a passo, exemplo preenchido, checklist, erros comuns, como fazer na The Growth). Saem o Calendário comercial 2026 e o Modelo de relatório mensal; a Descrição de cargos vira 8 documentos (`cargo-*`), apontados pelo Modelo de organograma; Matriz de campanhas vira Mapa de campanhas do funil e Calculadora de metas vira Calculadora de investimento pela meta. A descrição do cartão passa a ser a pergunta que o documento responde. Estruturação de mídia paga aplica com o Analista de mídia paga (o Especialista em rastreamento depende do GA4).
  Why: reunião de 19/10 (PD-157).
  Impacts: `src/content/materiais.ts` · `public/materiais/*` · `scripts/materiais/*`.
- 2026-10-20 — **Formações fica oculta; Processos vira Conhecimento (PD-103)**
  Status: Implementado
  Date: 2026-10-20
  Decision: Formações sai do menu, da paleta e do atalho `g f`; `/learn` e `/learn/*` (inclusive a edição do catálogo) levam ao Início. As telas seguem no código. A galeria de Processos passa a se chamar **Conhecimento** (h1, menu, contexto do Perguntar à IA; `g b` continua) e perde o rodapé "Precisa de ajuda para aplicar? Ver Serviços". A validação do certificado (09.3) continua aberta.
  Why: pedido da reunião de 19/10 (Formações e Serviços ocultos; "Conhecimento" no lugar de Processos).
  Impacts: `app/router.tsx` · `app/redirects.tsx` · `features/processes/processes-screen.tsx` · `shell/shortcuts.ts`.
- 2026-10-21 — **Conhecimento: seções por categoria, abas que deslizam e cartão com formato (PD-181)**
  Status: Implementado
  Date: 2026-10-21
  Decision: em Todos e sem busca, os documentos vêm em seções por categoria (título Geist 16/600 com a contagem, uma linha do que a categoria reúne e "Ver só …" quando passa de três); com categoria ou busca, uma grade só. O cabeçalho é o `CabecalhoDaPagina` da base, com a busca nas ações e as categorias nas Tabs (sublinhado que desliza, contagem em cada aba), que grudam ao rolar. Vazio de busca no `EstadoVazio` com a forma de grade. O cartão: o formato numa etiqueta de 5,2px (PDF, XLSX, DOCX), o título, para que serve em 13px, "✓ Baixado" em verde no canto, e no rodapé Baixar, Aplicar com agente e o tamanho à direita; elevação 1 e 2 no passar do mouse. Vazio de busca com as barras em névoa. Entrada em cascata uma vez (trocar de categoria não repete).
  Why: passada visual do vídeo de 21/10 (direção visual › 3.9 e 4): hierarquia por seção em vez de 23 cartões iguais, densidade e o formato à vista.
  Impacts: `features/processes/processes-screen.tsx` · `components/shell/cabecalho-da-pagina.tsx` e `components/domain/estado-vazio.tsx` (da base).


---

## SCREEN 09.1 Formação · PD-035

Purpose: ver o que a formação cobre e seguir de onde parou.
Entry: cartão do catálogo · breadcrumb da aula · Ver como aluno (09.4 · 09.5, equipe).
Context: pessoa (progresso e certificado, no banco). Ask AI abre com "Formação: <nome> · <categoria>".
User sees: breadcrumb "Formações › {título}" · h1 · descrição · "{categoria} · {nível}, com {professor}" · faixa de rascunho (só a equipe chega: "Rascunho. Só a equipe da The Growth vê esta formação; na prévia, progresso e anotações não são salvos.") · **Conteúdo** ("8 aulas · 1h10"; módulos → aulas com estado concluída / próxima / a fazer, duração) ou "Esta formação ainda não tem aulas." · O que você vai aprender · **Documentos para aplicar** (os documentos de Processos do tema, com Baixar e o "baixado" da pessoa; some quando não há) · cartão **Seu progresso** (estado, barra só em formação começada, "Próxima aula · 6 de 8", Começar formação · Continuar formação · Rever as aulas) com o **Certificado** embaixo (bloqueado: "Liberado ao concluir as 8 aulas. Faltam 3."; devido: "Todas as aulas concluídas." com Emitir certificado; emitido: "Emitido em {data}." com Ver certificado).
Primary actions: começar ou continuar formação (→ próxima aula não concluída).
Secondary actions: abrir qualquer aula · rever as aulas (concluída) · emitir certificado · ver certificado · baixar documento.
Output: aula aberta · certificado (diálogo: o certificado, "Copiar link de validação", "Imprimir ou salvar em PDF" → 09.3 com `?imprimir=1`).
Next: 09.2 Aula · 09.3 Validação.
States: não iniciada · em andamento · concluída · certificado devido (todas concluídas, sem certificado: a pessoa não tinha nome no perfil, ou a aula que faltava foi apagada) · sem nome no perfil (diálogo "Seu nome no certificado") · rascunho (só a equipe) · formação não encontrada (404) · falha ("Não foi possível carregar a formação." com Tentar de novo).

```
Formações › Estrutura de campanhas na Meta Ads
Estrutura de campanhas na Meta Ads
Para quem gerencia a verba e quer…
Tráfego Pago · Intermediário, com William Brito
┌ Conteúdo  8 aulas · 1h10 ───────┐ ┌ Seu progresso    em andamento ┐
│ Módulo 1 · Fundamentos          │ │ ▓▓▓▓▓░░ 5 de 8 aulas           │
│ ✓ 1. Objetivos…         12:30   │ │ Próxima aula · 6 de 8          │
│ ▶ 6. Fase de aprendizado próxima│ │ Fase de aprendizado            │
│ ○ 7. Aumentar a verba…   9:20   │ │ [Continuar formação]           │
├ O que você vai aprender ────────┤ │ ────────────────────────────── │
│ ✓ …   ✓ …                       │ │ 🔒 Certificado                 │
├ Documentos para aplicar ────────┤ │ Liberado ao concluir as 8      │
│ Revisão do funil  [Baixar]      │ │ aulas. Faltam 3.               │
│ ✓ Baixado · PDF, 180 KB         │ │ (devido: Todas as aulas        │
└─────────────────────────────────┘ │  concluídas. [Emitir certif.]) │
                                    └────────────────────────────────┘
┌ Seu nome no certificado ─────────────────────────── ✕ ┐
│ Você concluiu todas as aulas de {formação}. O         │
│ certificado sai com o nome que você escrever, e ele   │
│ fica também no seu perfil.                            │
│ Nome completo [                              ]        │
│                      [Cancelar] [Emitir certificado]  │
└───────────────────────────────────────────────────────┘
```

Decision log
- 2026-09-22 — Criada (PD-035). Numeração contínua de aulas na formação (a 6ª é "6.", não "3." do módulo 2). Estado da aula por forma e texto (✓ · ▶ · ○ + "próxima"), não só cor.
- 2026-09-23 — **Certificado com a marca real (PD-045)**: o cartão do certificado leva o logotipo The Growth como entregue (letras pretas, barras navy); o arquivo baixado diz "Certificado de conclusão · The Growth" e o código de validação passa a ter o prefixo TG.
- 2026-09-23 — Limpeza de slop (PD-046): a categoria sai de cima do h1 (meta "Tráfego Pago · Intermediário, com William Brito"); "8 aulas · 2h" na meta do Conteúdo; "Playbooks desta formação" some quando vazio; progresso e certificado num cartão só ("Liberado ao concluir as 8 aulas. Faltam 5."); certificado no nome da pessoa logada (era o primeiro usuário da empresa ativa: na Aurora saía "Helena Prado"), sem o rótulo "CERTIFICADO DE CONCLUSÃO" e sem a frase do PDF.
- 2026-10-16 — **Formação do banco, certificado com o nome do perfil (PD-087 · PD-094)**
  Status: Implementado
  Date: 2026-10-16
  Decision: módulos e aulas vêm do banco (`/api/formacoes/:slug`), com o progresso da pessoa. "Materiais desta formação" vira **Documentos para aplicar**: os documentos de Processos do tema, com o "baixado" da pessoa. O certificado é emitido no banco ao concluir todas as aulas de formação publicada, com o nome do perfil, nunca o e-mail; sem nome, a tela pede "Seu nome no certificado", que grava o nome no perfil e emite. Quando a formação está publicada, todas as aulas estão concluídas e não há certificado (a pessoa fechou o diálogo do nome, ou a aula que faltava foi apagada), o cartão mostra **Emitir certificado**. O diálogo do certificado copia o link de validação e abre a página dele para imprimir ou salvar em PDF. Só `nao_encontrado` mostra "Formação não encontrada"; qualquer outro erro mostra "Não foi possível carregar a formação." com Tentar de novo. Rascunho aparece com a faixa, só para a equipe.
  Why: PD-094 (progresso e certificado da pessoa, no banco; validação pública sem dado pessoal além do nome). A revisão mostrou que o certificado podia sair com o e-mail e que qualquer falha de rede virava "não encontrada".
  Impacts: `course-detail-screen.tsx` · `use-emitir-certificado.tsx` · `components/nome-no-certificado.tsx` · `components/certificate-dialog.tsx` · `components/material-list.tsx` · `POST /api/formacoes/:id/certificado` · `emitir_certificado`.

---

## SCREEN 09.2 Aula · PD-035

Purpose: assistir a aula e seguir para a próxima sem sair do contexto da formação.
Entry: Começar/Continuar (catálogo ou formação) · lista de aulas · "Próxima aula".
Context: pessoa (progresso, posição no vídeo e anotação, no banco). Ask AI abre com "Formação: <nome> · Aula N: <título>".
User sees: breadcrumb (Formações › formação › Aula N) · player do provedor · título · "Aula N de M · duração" · Marcar como concluída ou ✓ Aula concluída (com Emitir certificado quando devido) · Anterior · Próxima aula · abas Sobre a aula · Documentos (os de Processos do tema; some quando não há) · Anotações · rail: formação com progresso e lista de aulas (atual destacada).
Player (PD-094): o do provedor do vídeo, por URL (iframe do YouTube, do Vimeo ou do Panda Video) ou `<video>` para arquivo .mp4 e .webm; retoma de onde parou e guarda a posição a cada 10 s, ao pausar e ao sair da página; o fim do vídeo conclui a aula quando o provedor avisa. Sem vídeo: "Esta aula ainda não tem vídeo.". Sai o vídeo de exemplo único e os controles próprios.
Primary actions: reproduzir · próxima aula.
Secondary actions: marcar como concluída · anterior · baixar documento · salvar anotação · emitir certificado.
Output: aula concluída (fim do vídeo ou marcação) · progresso atualizado em todas as telas · anotação salva.
Next: próxima aula · aula pendente · certificado (última aula com formação completa) · 09.1.
States: tocando · sem vídeo · fim (A seguir: … com Próxima aula · Falta concluir: … com Ir para a aula pendente · Formação concluída com Emitir certificado ou Ver certificado) · concluída · última aula sem nome no perfil (diálogo "Seu nome no certificado") · prévia de rascunho (equipe: "Fim da aula", nada é salvo) · aula não encontrada · falha (Tentar de novo).

```
Formações › Estrutura de campanhas… › Aula 6
┌ player do provedor (oceano) ─────┐ ┌ Estrutura de campanhas… ┐
│                                  │ │ ▓▓▓▓▓░░ 5 de 8 aulas     │
│        vídeo (YouTube, Vimeo,    │ │ ✓ 5. Criativos…          │
│        Panda ou .mp4)            │ │ ▶ 6. Fase de aprendizado │
│ fim: Aula concluída              │ │ ○ 7. Escalar…            │
│ A seguir: … [Próxima aula]       │ └──────────────────────────┘
└──────────────────────────────────┘
Fase de aprendizado: o que não mexer
Aula 6 de 8 · 12:30
[✓ Marcar como concluída]           ‹ Anterior  [Próxima aula ›]
 ou ✓ Aula concluída  [Emitir certificado]
Sobre a aula · Documentos · Anotações
```

Decision log
- 2026-09-22 — Criada (PD-035). Levar o cursor ao fim equivale a assistir até o fim (conclui a aula), como o evento "ended" de um vídeo real. "Próxima aula" vira primária só com a aula concluída. Abaixo de `@md` o quadro-título esconde categoria, instrutor e legenda: a 390px o título caía sobre o botão de play.
- 2026-09-22 — **Vídeo de verdade (PD-035 revisão, decisão do usuário B)**: o relógio simulado sai e o player toca `public/media/aula-exemplo.webm` (mp4 como alternativa). O vídeo tem a faixa de baixo livre para a barra de controles; por isso a legenda começa desligada (cobria o slide). O fim é a duração da aula, não a do arquivo.
- 2026-09-23 — Limpeza de slop (PD-046 · PD-045): "Aula 6 de 8 · 14:50" vai para baixo do título; "Com William Brito"; "Texto · aula 6" (o arquivo é texto, não PDF); o quadro-título do player perde "CATEGORIA · MÓDULO" e sobe para o topo; no véu de fim, "Aula concluída" é o título; "Não foi possível carregar o vídeo."; **vídeo de exemplo refeito com a marca The Growth** (o antigo mostrava o logotipo Growth Co., o navy antigo, rótulos em caixa alta e a linha "vídeo de demonstração do protótipo"): os mesmos oito slides e tempos, 18 min, webm 0,6 MB · mp4 1,1 MB.
- 2026-10-16 — **Vídeo do provedor, progresso no banco (PD-087 · PD-094)**
  Status: Implementado
  Date: 2026-10-16
  Decision: o player é o do provedor (iframe do YouTube, do Vimeo ou do Panda Video) ou `<video>` para .mp4 e .webm; saem o vídeo de exemplo (`public/media/*`) e os controles próprios. Retoma de onde parou e guarda a posição no banco a cada 10 s, ao pausar e ao sair, com o token renovado quando o Supabase renova a sessão. O fim do vídeo ou "Marcar como concluída" conclui a aula. Na última aula sem nome no perfil, a aula conclui do mesmo jeito e o diálogo "Seu nome no certificado" abre; se a pessoa fechar, fica Emitir certificado ao lado de "Aula concluída" e no fim do player. Aba "Materiais" vira **Documentos**. Anotações no banco. Na prévia de rascunho nada é salvo.
  Why: PD-094 (vídeo por URL, progresso e anotação da pessoa no banco). Concluir sem esperar o nome evita a aula voltar a "não concluída" quando a pessoa cancela; o token renovado evita perder a posição numa aula longa.
  Impacts: `lesson-screen.tsx` · `components/lesson-player.tsx` · `PUT /api/aulas/:aula/posicao` · `POST /api/aulas/:aula/concluir` · `PUT /api/aulas/:aula/anotacao`.
---

## SCREEN 09.3 Validação do certificado · PD-035

Não é tela da shell: é a página que abre quem recebe o link de validação (sem sidebar nem header).

Purpose: confirmar que um certificado foi emitido e para qual formação; é também o certificado para imprimir ou salvar em PDF.
Entry: link copiado no certificado (09.1 · diálogo "Copiar link de validação") · "Imprimir ou salvar em PDF" do diálogo (`?imprimir=1`, a impressão abre sozinha) · `/certificados/<código>`.
Context: o código da URL, conferido no banco sem login (`validar_certificado`, a única função aberta a quem não entrou).
User sees: cartão ✓ **Certificado válido** ("Emitido pela The Growth para {nome} em {data}, ao fim da formação {formação}.") com Copiar link e Imprimir ou salvar em PDF · o certificado em papel: logotipo The Growth, "Certificado de conclusão", "Certificamos que {NOME} concluiu a formação {título}, com carga de {carga}, em {data}.", professor e código · "Ir para Formações". Mostra o retrato do dia da emissão: nome, formação, carga, data e professor; nunca o e-mail.
Primary actions: nenhuma (leitura).
Secondary actions: copiar link · imprimir ou salvar em PDF · ir para Formações.
Output: confirmação · PDF pelo navegador.
Next: 09 Formações.
States: válido · não encontrado ("Certificado não encontrado" e "Nenhum certificado emitido com o código {código}. Confira o link com quem enviou.") · falha ("Não foi possível validar agora" e "Confira a internet e abra o link de novo.") · carregando (esqueleto).

```
                                                 (fora da shell, sem login)
┌──────────────────────────────────────────────────────────────────────┐
│ ✓ Certificado válido               [Copiar link] [Imprimir ou salvar │
│   Emitido pela The Growth para Ana Souza          em PDF]            │
│   em 16 out 2026, ao fim da formação Estrutura de campanhas…         │
└──────────────────────────────────────────────────────────────────────┘
┌ papel (A4 deitado) ──────────────────────────────────────────────────┐
│ ▮▮▮ The Growth                                                        │
│ Certificado de conclusão                                              │
│ Certificamos que                                                      │
│ ANA SOUZA                                                             │
│ concluiu a formação Estrutura de campanhas na Meta Ads, com carga de  │
│ 1h10, em 16 out 2026.                                                 │
│ Professor  William Brito            Código  TG-7K2M9QXA               │
└──────────────────────────────────────────────────────────────────────┘
[Ir para Formações]
```

Decision log
- 2026-09-23 — Criada no cruzamento com o PRD (Formações › certificados: "compartilhar/validar"): o diálogo do certificado copiava um link para uma rota que não existia. Rota fora da shell, porque é a página de quem recebe o link; valida contra o progresso guardado (PD-036), o mesmo que libera o certificado.
- 2026-10-16 — **Validação no banco, retrato do dia da emissão (PD-094)**
  Status: Implementado
  Date: 2026-10-16
  Decision: `/certificados/:codigo` abre fora da shell e sem login e confere o código no banco (`GET /api/certificados/:codigo` › `validar_certificado`). Mostra o retrato do dia da emissão (nome, formação, carga, data, professor, código): mudar o título ou apagar a formação não altera o que já saiu. A mesma página é o certificado para imprimir ou salvar em PDF pelo navegador ("Copiar link" e "Imprimir ou salvar em PDF"; com `?imprimir=1` a impressão abre sozinha). O código é TG- com 8 caracteres aleatórios (sai o código do mock). Código inexistente: "Certificado não encontrado"; falha de rede: "Não foi possível validar agora".
  Why: PD-035 e PD-094 (validação pública sem dado pessoal além do nome · C39). O código aleatório não deixa adivinhar o certificado de outra pessoa.
  Impacts: `certificate-validation-screen.tsx` · `components/certificate-dialog.tsx` · `server/rotas/conteudo.ts` · `validar_certificado` · `codigo_de_certificado`.
---

## SCREEN 09.4 Formações › Editar catálogo · PD-094

Só para a equipe da The Growth (`EQUIPE_DA_PLATAFORMA` no deploy, por id de pessoa; por e-mail só com a confirmação de e-mail do Supabase ligada). Rota `/learn/editar`, carregada sob demanda; quem não é da equipe lê "Só a equipe da The Growth edita o catálogo de Formações.".

Purpose: ver todas as formações do catálogo, publicadas e rascunhos, e abrir uma para editar ou criar outra.
Entry: Formações › Editar catálogo (botão só para a equipe, com a chave secreta no deploy) · Formações vazia › Criar a primeira formação (→ 09.5).
Context: plataforma (o catálogo é um só para todos os clientes). Perguntar à IA segue o da shell.
User sees: breadcrumb "Formações › Editar catálogo" · h1 · **Nova formação** · resumo ("2 formações, 1 publicada"; vazio: "Nenhuma formação ainda. O catálogo aparece para os clientes quando a primeira for publicada.") · tabela: Formação (link, "destaque" quando é) · Categoria · Aulas · Estado (Publicada · Rascunho) · Atualizada · Ver como aluno.
Primary actions: abrir uma formação (→ 09.5) · Nova formação (→ 09.5 vazia).
Secondary actions: Ver como aluno (→ 09.1, com a faixa de rascunho quando é).
Output: navegação.
Next: 09.5 · 09.1.
States: vazio · carregando · sem acesso (`sem_permissao`) · falha.

```
Formações › Editar catálogo
Editar catálogo                                          [Nova formação]
2 formações, 1 publicada
┌──────────────────────────────────────────────────────────────────────┐
│ Formação                    Categoria     Aulas  Estado     Atualizada │
│ Estrutura de campanhas …    Tráfego Pago      8  Publicada  16 out     │
│   destaque                                             Ver como aluno  │
│ Diagnóstico de CPL alto     Tráfego Pago      0  Rascunho   16 out     │
│                                                        Ver como aluno  │
└──────────────────────────────────────────────────────────────────────┘
```

Decision log
- 2026-10-16 — **Criada (PD-094)**
  Status: Implementado
  Date: 2026-10-16
  Decision: a edição do catálogo fica em Formações, não em Administração: o catálogo é da The Growth, e Administração é da empresa cliente. A tela lista tudo (publicadas e rascunhos) com Nova formação; cada linha abre 09.5. A equipe é conferida no servidor em toda chamada (`/api/conteudo/*`, só com a chave secreta); por e-mail, só quando o Supabase exige confirmação de e-mail (a API confere e guarda a resposta por 10 min), e na dúvida recusa.
  Why: PD-094 (sem curso inventado, o catálogo precisa de quem publique). O e-mail sem confirmação deixaria qualquer pessoa criar conta com o e-mail da equipe.
  Impacts: `editor-screen.tsx` (`EditorDoCatalogo`) · `server/rotas/conteudo.ts` (`daEquipe`, `/api/eu/equipe-da-plataforma`) · `.env.example` (`EQUIPE_DA_PLATAFORMA`) · `app/router.tsx` (rota lazy).

---

## SCREEN 09.5 Formações › Editar formação · PD-094

Só para a equipe da The Growth, como 09.4. Rotas `/learn/editar/:id` e `/learn/editar/nova`.

Purpose: escrever uma formação, montar as aulas e publicá-la.
Entry: 09.4 (linha da formação · Nova formação) · Formações vazia › Criar a primeira formação.
Context: a formação (rascunho ou publicada).
User sees: breadcrumb "Formações › Editar catálogo › {título}" · h1 · estado (Publicada · Rascunho) · Ver como aluno · **Publicar** ou **Voltar a rascunho** · ⋯ Excluir formação · formulário: Título · Descrição · Categoria · Nível · Professor · Endereço · O que você vai aprender (um por linha, até 12) · Destaque no catálogo · Posição no catálogo · Salvar alterações (nova: Criar formação, com "Ela nasce rascunho: as aulas vêm depois.") · **Aulas** ("8 aulas · 1h10 · 1 sem vídeo"; sem aulas: "Publicar pede ao menos uma aula, com vídeo"): número, título (abre a edição), "{módulo} · {duração} · {provedor}" ou "sem vídeo" em vermelho, subir e descer, ⋯ Editar aula · Ver como aluno · Excluir · Nova aula.
Primary actions: salvar · publicar ou voltar a rascunho · nova aula · editar aula (diálogo: Módulo · Título · Link do vídeo · Duração · Endereço · Resumo).
Secondary actions: subir e descer aula (um pedido por vez; a lista muda depois de recarregar) · ver como aluno · excluir aula (confirmação) · excluir formação (confirmação).
Output: formação e aulas no banco; notas "Formação salva" · "Formação publicada: já aparece no catálogo." · "Formação voltou a rascunho." · "Aula criada · vídeo do YouTube" · "Aula excluída: {título}".
Next: 09.1 (Ver como aluno) · 09.4.
States: nova (só o formulário) · rascunho · publicada · erro de validação no campo ("Dê um título à formação." · "O endereço usa só letras minúsculas sem acento, números e hífens, e não pode ser “editar” nem “nova”." · "O link do vídeo começa com https://." · "Escreva a duração como 12:30 (minutos e segundos) ou 1:05:00.") · publicar sem aula ou com aula sem vídeo (recusado) · aula sem vídeo em formação publicada ("Numa formação publicada, toda aula precisa de vídeo. Para salvar sem vídeo, volte a formação a rascunho antes.") · endereço em uso · sem acesso.

```
Formações › Editar catálogo › Estrutura de campanhas na Meta Ads
Estrutura de campanhas …     Publicada  Ver como aluno  [Voltar a rascunho] [⋯]
┌ Título [                                    ]                         ┐
│ Descrição [                                 ]                         │
│ Categoria [Tráfego Pago ▾]   Nível [Intermediário ▾]                  │
│ Professor [William Brito ]   Endereço [estrutura-de-campanhas]        │
│ O que você vai aprender (um por linha, até 12)                        │
│ (○ ) Destaque no catálogo    Posição no catálogo [1]                  │
│                                              [Salvar alterações]      │
└───────────────────────────────────────────────────────────────────────┘
Aulas                                      8 aulas · 1h10 · 1 sem vídeo
┌───────────────────────────────────────────────────────────────────────┐
│ 1. Objetivos de campanha   Fundamentos · 12:30 · YouTube    [↑][↓][⋯] │
│ 2. Públicos                Fundamentos · 9:40 · sem vídeo   [↑][↓][⋯] │
└───────────────────────────────────────────────────────────────────────┘
[Nova aula]          ⋯ = Editar aula · Ver como aluno · Excluir

┌ Excluir aula ───────────────────────────────────────────────────── ✕ ┐
│ {aula} sai da formação, com o progresso e as anotações dos alunos     │
│ nesta aula. Quem tinha concluído todas as outras aulas recebe o       │
│ certificado.                                  [Cancelar] [Excluir]    │
└───────────────────────────────────────────────────────────────────────┘
```

Decision log
- 2026-10-16 — **Criada (PD-094)**
  Status: Implementado
  Date: 2026-10-16
  Decision: uma página por formação: formulário em cima, aulas embaixo. Vídeo por URL (YouTube, Vimeo, Panda Video, ou arquivo .mp4 e .webm), reconhecido pelo servidor. Formação nova nasce rascunho. Publicar pede ao menos uma aula e vídeo em todas; numa formação publicada, criar ou editar aula sem vídeo é recusado (`aula_sem_video`), com a explicação de voltar a rascunho antes. Os endereços "editar" e "nova" são reservados (servidor e banco). Excluir aula e formação pedem confirmação. Apagar a aula que faltava numa formação publicada emite o certificado de quem já tinha concluído todas as outras, com aviso no sino; quem não tem nome no perfil usa o Emitir certificado de 09.1. Excluir a formação apaga aulas e progresso, e os certificados já emitidos continuam válidos (retrato do dia).
  Why: PD-094. A revisão mostrou que a aula sem vídeo entrava numa formação publicada, que excluir não confirmava, que apagar a aula pendente deixava o certificado devido sem sair e que os botões de ordem aceitavam dois cliques seguidos.
  Impacts: `editor-screen.tsx` (`EditorDaFormacao`) · `/api/conteudo/formacoes/*` · `/api/conteudo/aulas/*` · `conteudo_salvar_formacao` · `conteudo_salvar_aula` · `conteudo_ordenar_aulas` · `conteudo_publicar` · `conteudo_excluir_formacao` · `conteudo_excluir_aula` · `interno.emitir_certificado`.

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

Purpose: levar quem acabou de criar a conta à primeira empresa e, dela, à lista do que falta para usar de verdade (11.1).
Entry: login sem empresa (a shell só abre `/onboarding`) · Configurações sem empresa · `/onboarding` com empresa leva a 12 › Espaço de trabalho; `/onboarding?passos=1` é a 11.1.
Context: conta, sem empresa. Perguntar à IA abre com "Configuração inicial".
User sees: título "Configuração inicial", "Comece pela empresa. Em seguida, uma lista curta mostra o que falta para usar de verdade." e o formulário: Nome da empresa, Segmento, "Como a empresa chama o resultado da mídia" (Vendas ou Leads · PD-048) e Criar empresa.
Primary actions: Criar empresa (`POST /api/espacos`: espaço de trabalho e empresa, com a pessoa como Administrador) → 11.1.
Secondary actions: nenhuma.
Output: espaço de trabalho e empresa no banco.
Next: 11.1 Comece por aqui.
States: nome vazio ("Digite o nome da empresa.") · criando ("Criando…") · erro ("Não foi possível criar a empresa agora. Tente de novo.") · já tem espaço (outra aba criou: segue para ele).
Vigente desde 2026-10-16 (PD-087): os 4 passos de exemplo (contexto, conectar, metas) saíram; cada um virou um passo de verdade na 11.1.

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

- 2026-10-16 — **Primeiro acesso leva a Comece por aqui (PD-087)** (`onboarding-screen.tsx` · `primeiro-acesso.tsx`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: sem empresa, a Configuração inicial é só o passo Empresa; Criar empresa abre a empresa nova em `/onboarding?passos=1` (11.1). O onboarding de exemplo em 4 passos saiu do código. Com empresa, `/onboarding` sem `?passos=1` leva a Configurações › Espaço de trabalho.
  - Why: PD-087. O dono quer usar no dia seguinte, e a lacuna seca da shell não dizia o que falta.
  - Impacts: 11.1 (nova) · 12 (botão Comece por aqui) · e2e da conta (espera Comece por aqui depois de Criar empresa).
- 2026-10-21 — **Configuração inicial com cartões-botão**
  Status: Implementado
  Date: 2026-10-21
  Decision: o resultado da mídia (Vendas, Leads, Conversas) vira três cartões-botão de 11,2px lado a lado (o cartão inteiro escolhe; marcado com borda azul, fundo azul suave e o halo do foco), como a configuração rápida do Mercado (PD-159). No rodapé do cartão, a linha "Depois: …" com os cinco passos de Comece por aqui e Criar empresa à direita.
  Why: onboard do Impeccable: dizer o que vem depois e deixar a escolha visível de uma vez.
  Impacts: `features/onboarding/primeiro-acesso.tsx`.

---

## SCREEN 11.1 Comece por aqui · PD-087 · PD-088 · PD-078

Purpose: depois de criar a empresa, mostrar o que falta para usar de verdade, cada passo com o estado lido do banco, sem bloquear nada.
Entry: Criar empresa (11) · Configurações (botão Comece por aqui) · `/onboarding?passos=1`.
Context: empresa aberta (ou a primeira da pessoa). Perguntar à IA abre com cada passo e o estado dele.
User sees: 1 título "Comece por aqui", "O que falta para usar a {empresa} de verdade. N de 5 feitos." (tudo feito: "Tudo pronto na {empresa}.") e a barra · 2 cartão com os 5 passos, cada um com a marca do estado, o título, uma frase e a ação ou a quem pedir · 3 Ir para o Início e "A lista volta pelo botão Comece por aqui, em Configurações.".
Primary actions: a ação de cada passo: Conectar (→ 14 `?categoria=midia`) · Conectar o OpenRouter (→ 14.1, `?categoria=ia`) · Preencher (→ 12 › Contexto da empresa) · Definir metas (→ 07) · Convidar (→ 12 › Usuários e perfis).
Secondary actions: Ir para o Início.
Output: navegação ao lugar que resolve o passo.
Next: 14 · 14.1 · 12 · 07 · 01.
States: lendo (esqueleto por passo) · passo que não pôde ser lido ("Não foi possível ler agora. Recarregue a página para tentar de novo.") · sem permissão (a quem pedir, sem botão) · tudo feito (Ir para o Início vira o botão principal).

```
Comece por aqui
O que falta para usar a Loja X de verdade. 1 de 5 feitos.
▓▓░░░░░░░░
┌──────────────────────────────────────────────────────────────────┐
│ ○ Conectar a Meta Ads                                  (Conectar) │
│   Autorize com a sua conta da Meta e escolha a conta de anúncios  │
│   desta empresa.                                                  │
│ ✓ Ligar a IA                                                      │
│   Ligada com GPT-6.1 Sol.                                         │
│ ◌ Contar sobre a empresa                              (Preencher) │
│   Faltam ofertas e objetivos. Os agentes do Marketing OS usam o   │
│   contexto nas entregas.                                          │
│ ○ Definir as metas do mês                         (Definir metas) │
│   Orçamento, conversões e CPA do mês: os achados comparam o ritmo │
│   com elas.                                                       │
│ ○ Convidar alguém                                      (Convidar) │
│   Chame quem opera a mídia ou acompanha os resultados com você.   │
└──────────────────────────────────────────────────────────────────┘
(Ir para o Início)   A lista volta pelo botão Comece por aqui, em Configurações.

○ A fazer · ◌ Em andamento · ⊘ Precisa de atenção (botão principal: [Reconectar] · [Ver o erro]) · ✓ Feito
Membro: no lugar do botão, "Peça a um Administrador da empresa."; IA: "Peça a quem gerencia o espaço de trabalho."
```

```
passo                    estado e frase                                                     ação
1 Conectar a Meta Ads    A fazer: autorizar e escolher a conta                              Conectar
                         sem as chaves da Meta no deploy: "A conexão com a Meta Ads ainda   Ver Integrações
                         não foi ativada neste ambiente. Integrações mostra quando estiver pronta."
                         Em andamento: autorizada, falta a conta                            Escolher conta
                         Em andamento: "Importando o histórico de {conta}. …"               nenhuma
                         Precisa de atenção: a sincronização falhou                         Ver o erro
                         Precisa de atenção: a autorização expirou                          Reconectar
                         Feito: "{conta} conectada e sincronizando de hora em hora."
2 Ligar a IA             A fazer: "Conecte o OpenRouter para o Perguntar à IA e os agentes  Conectar o OpenRouter
                         do Marketing OS responderem."
                         Feito: "Ligada com {modelo}." (chave do espaço ou da plataforma · PD-088)
3 Contar sobre a empresa A fazer (nada) ou Em andamento (parte): "Falta(m) … Os agentes do   Preencher
                         Marketing OS usam o contexto nas entregas."
                         Feito: público, ofertas e objetivos preenchidos
4 Definir as metas       A fazer: "Orçamento, {resultados} e {custo} do mês: os achados      Definir metas
  do mês                 comparam o ritmo com elas."   Feito: "N metas definidas para este mês."
5 Convidar alguém        A fazer: "Chame quem opera a mídia ou acompanha os resultados …"    Convidar
                         Em andamento: "Convite enviado para {e-mail}. Aguardando o aceite." Ver convites
                         Feito: "N pessoas na equipe da {empresa}."
```

Decision log
- 2026-10-16 — **Criada (PD-087)** (`onboarding/comece-por-aqui.tsx` · `lib/conta/empresa.ts` › `contextoPreenchido` · `GET /api/empresas/:id/contexto`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: tela nova em `/onboarding?passos=1`, dentro da shell. Cinco passos na ordem Meta Ads, IA, contexto, metas e equipe, com o estado lido do banco (nada marcado à mão) em quatro estados: Feito, Em andamento, Precisa de atenção, A fazer. A lista não bloqueia: cada linha leva ao lugar que resolve o passo, ou diz a quem pedir quando o perfil não permite (Meta Ads, contexto e convite são do Administrador; a IA é de quem gerencia o espaço · PD-078). O botão principal fica só no passo que precisa de atenção, e o resto em contorno; com tudo feito, Ir para o Início vira o principal. O contexto conta como feito com público, ofertas e objetivos preenchidos (o mesmo critério do Comece por aqui do Início). A equipe conta como feita com outra pessoa na empresa; convite pendente é Em andamento. A lista volta pelo botão Comece por aqui, em Configurações.
  - Why: PD-087. O dono quer usar no dia seguinte, e a lacuna seca não dizia o que falta. Referência de mercado: a lista de primeiros passos da conta nova em Databox e HubSpot.
  - Impacts: 11 · 01 (a lista curta do Início, sem a equipe) · 12 · 14 · 07 · e2e da conta.
- 2026-10-21 — **O próximo passo em destaque e o progresso em segmentos**
  Status: Implementado
  Date: 2026-10-21
  Decision: o primeiro passo que falta ganha fundo azul suave e a ação primária (os outros, outline; o que pede atenção segue primário); feito = ✓ na marca verde, título em meta; o progresso vira cinco segmentos, os feitos em azul crescendo da esquerda na primeira leitura (60 ms entre eles); as linhas entram em cascata; tudo feito, as barras sobem uma vez ao lado de Ir para o Início (primário).
  Why: o olho sabe onde começar (direção visual › O que fazer) e o progresso fala a língua das barras da marca.
  Impacts: `features/onboarding/comece-por-aqui.tsx`.

---

## SCREEN 12 Settings · PRD

Purpose: operar o espaço de trabalho e a empresa aberta: empresas e vagas, o modelo de IA, os sistemas integrados, o dossiê da empresa, a equipe e os perfis e as notificações da pessoa (PD-128 · PD-129).
Entry: menu (Administração › Configurações · PD-044) · "Gerenciar empresas" no seletor · `g c` · links com `?secao=` (workspace · context · users · notifications) do Início, da 11.1 e do sino; `billing` e `creditos`, de links antigos, caem em Espaço de trabalho (PD-128).
Context: espaço de trabalho · empresa aberta. Perguntar à IA abre com "Seção: {aba}".
User sees: título, o link das fontes ("1 fonte conectada" · "Nenhuma fonte conectada" → 14) e o botão Comece por aqui (→ 11.1) · abas **Espaço de trabalho · Contexto da empresa · Usuários e perfis · Notificações**. Espaço de trabalho termina no cartão **Sistemas integrados** (fontes conectadas, conta, estado, Abrir Integrações, Trocar conta da Meta). Contexto da empresa é o dossiê: cartão **Preencher com a IA** (site + Preencher pelo site · Conversar com a IA) e o formulário (nome, resultado da mídia, tipo de negócio, marca, site, segmento, onde vende, sobre, produtos, vantagem, clientes-alvo, objetivos, tópicos).
Primary actions: renomear o espaço de trabalho e adicionar empresa (quem criou o espaço · PD-207) · trocar de empresa · preencher o dossiê pelo site ou conversando e salvar (Administrador) · trocar conta da Meta (Administrador) · convidar, reenviar, cancelar, trocar perfil e remover (Administrador) · ligar e desligar notificação no aplicativo.
Secondary actions: Comece por aqui · ajustar o modelo de IA em Integrações · Usar no Claude ou no ChatGPT (→ 21) · Abrir Integrações.
Output: configuração no banco.
Next: 14 · 14.1 · 21 · 11.1 · 01.
States: sem empresa (vai a 11) · dossiê: lendo o site ("Lendo o site…"), site que não abre ("Não consegui abrir o site…"), IA desligada ou reserva acabada (o texto leva a Integrações › Inteligência artificial), conversa ("Preparando a primeira pergunta…" · "Anotando no dossiê…"), dossiê indisponível no servidor (só nome e resultado da mídia) · nenhum sistema conectado ("Nenhum sistema conectado na {empresa}…") · leitura que falha em cada aba ("Não foi possível carregar …" + Tentar de novo) · Membro (lê, sem ações) · IA desligada (a linha Modelo de IA diz onde ligar ou a quem pedir) · plano no limite (sem Adicionar empresa).
Vigente desde 2026-10-16 (PD-087): tudo do banco; saíram Dados de exemplo (restaurar, simular falha, simular saldo) e as abas de exemplo; IA externa (consultas autorizadas) não existe na empresa real.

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

- 2026-10-16 — **Abas do banco, sem dados de exemplo (PD-087 · PD-088)** (`settings-screen.tsx` · `equipe-real.tsx`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: seis abas, todas lendo o banco: Espaço de trabalho · Contexto da empresa · Usuários e perfis · Notificações · Plano · Créditos de IA. Saíram "Dados de exemplo" (restaurar, simular falha, simular saldo) e as versões de exemplo da equipe, do plano e dos créditos. Espaço de trabalho ganha a linha **Modelo de IA**, que só lê ("{modelo}. Ajustar em Integrações"; quem não gerencia o espaço, "Ver em Integrações"; IA desligada, "Conectar o OpenRouter em Integrações" ou "Peça a quem gerencia o espaço para conectar o OpenRouter.") e leva a Integrações › Inteligência artificial. Plano só lê (empresas, pessoas e créditos por mês, com Ver saldo). Usuários e perfis descreve os perfis: "Administrador gerencia pessoas, convites, integrações e configurações desta empresa. Membro usa o que a empresa tem. Plano e créditos de IA ficam com quem criou o espaço de trabalho." (PD-078). Cabeçalho com o botão **Comece por aqui** (→ 11.1). Sem empresa, a rota leva à Configuração inicial.
  - Why: PD-087 e PD-088: o modelo é escolhido em Integrações, e Configurações mostra qual responde.
  - Impacts: 11.1 · 14.1 Integrações › Inteligência artificial · 15 (Ajustar notificações).

```
Configurações                                                   (Comece por aqui)
1 fonte conectada
[Espaço de trabalho] Contexto da empresa  Usuários e perfis  Notificações  Plano  Créditos de IA
┌──────────────────────────────────────────────────────────────────────────┐
│ Espaço de trabalho   Loja X                                              │
│ Empresas             Loja X          Administrador               [Ativa] │
│                      Vestuário                                           │
│                      1 de 3 empresas do plano.   (Adicionar empresa)     │
│ Modelo de IA         GPT-6.1 Sol. Ajustar em Integrações                 │
│ Fuso e moeda         Horário de Brasília · Real (R$)                     │
└──────────────────────────────────────────────────────────────────────────┘
```

- 2026-10-16 — **Contexto da empresa (PD-087 · PD-090 · PD-095)** (`contexto-da-empresa.tsx` · `lib/conta/empresa.ts` · `public.salvar_empresa` · `GET` e `PUT /api/empresas/:id/contexto`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: o Administrador edita numa gravação só: Nome, Resultado da mídia (Automático · Vendas · Leads · Conversas; o automático segue o que as campanhas otimizam e diz o resultado de agora, PD-097), Segmento, Site, Descrição, Público, Ofertas, Canais e Objetivos; o Membro lê ("Não preenchido" no campo vazio) com "Só o Administrador da empresa edita.". Campo apagado grava vazio. Trocar o nome ou o resultado da mídia recarrega a página na mesma seção (o seletor e o CPA ou CPL de todas as telas leem na carga), e trocar o resultado refaz os achados. **Lead qualificado (MQL)** fica "Em breve. Precisa de CRM ou de formulário conectado para separar o lead pronto para conversar." (PD-095). O rodapé diz quem lê: "Os agentes do Marketing OS leem este contexto antes da entrega. O Perguntar à IA usa o nome, o segmento e o resultado da mídia.". Salvar e Descartar só voltam ativos depois da releitura. Falha com Tentar de novo.
  - Why: as colunas da fase 4b existiam sem tela nem rota, e os agentes da PD-090 dependem delas; o critério de MQL de exemplo (PD-069) saiu com a PD-087.
  - Impacts: 01 e 11.1 (passo Contar sobre a empresa: público, ofertas e objetivos) · 06.1 (os agentes leem o contexto) · `salvar_empresa` (só o Administrador; evento `empresa.editada`).

```
┌ Contexto da empresa ──────────────────────────────────────────────────┐
│ Nome                [Loja X                    ]                      │
│ Resultado da mídia  (•) Vendas   ( ) Leads                            │
│                     nota do vocabulário; trocar refaz os achados      │
│ Segmento [……]   Site [……]                                             │
│ Descrição [……………………]   Público [……………………]                           │
│ Ofertas   [……………………]   Canais  [……]   Objetivos [……………………]           │
│ Lead qualificado (MQL)  Em breve. Precisa de CRM ou de formulário …   │
│ ───────────────────────────────────────────────────────────────────── │
│ [Salvar alterações] (Descartar)   Os agentes do Marketing OS leem     │
│                                   este contexto antes da entrega. …   │
└───────────────────────────────────────────────────────────────────────┘
Membro: os mesmos campos em leitura, "Não preenchido" no vazio
```

- 2026-10-16 — **Notificações por pessoa, no banco (PD-093)** (`preferencias-de-notificacao.tsx` · `lib/conta/notificacoes.ts` · `public.preferencias_de_notificacao` · `public.salvar_preferencia`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: uma linha por tipo, com quando chega: Achados que precisam de ação · Falha de conexão (chega aos Administradores) · Créditos de IA (saldo baixo ou esgotado; chega a quem gerencia o espaço) · Convite aceito · Relatório pronto · Resumo da IA. "No aplicativo" vem ligado e, desligado, tira o tipo do sino na hora. "Por e-mail" aparece desligado com "Em breve" (`ENVIO_POR_EMAIL = false`), e a escolha fica guardada para quando o envio existir. Rodapé: "“No aplicativo” chega ao sino, no topo da tela, e vale só para você. Avisos do sistema chegam sempre. Relatórios e resumos da IA têm a própria entrega, escolhida em cada um.". Trocas rápidas não se desfazem: a resposta velha é descartada e a falha reverte só o tipo que falhou. Falha da leitura com Tentar de novo.
  - Why: PD-093. O e-mail das notificações ficou para depois (pede modelo por tipo e descadastro).
  - Impacts: 15 · os tipos relatorio e resumo vêm de 08 (PD-092).

```
                                         No aplicativo    Por e-mail
                                                          Em breve
Achados que precisam de ação                 [●]           [ ] desabilitado
  Quando um achado novo entra em Precisa de ação.
Falha de conexão                             [●]           [ ]
  Quando uma fonte falha ou pede nova autorização. Chega aos Administradores.
Créditos de IA · Convite aceito · Relatório pronto · Resumo da IA   (mesmo desenho)
“No aplicativo” chega ao sino, no topo da tela, e vale só para você. Avisos do sistema chegam sempre. …
```

- 2026-10-16 — **Créditos de IA: o custo vem do servidor (PD-087 · PD-090 · PD-091 · PD-092)** (`creditos-empresa-real.tsx` · `creditos.ts` › `useCustoDosAgentes`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: Quanto custa lista Perguntar à IA (1 por resposta com dado; sem o dado nas fontes, não gasta), Marketing OS ("De {menor} a {maior} créditos por entrega, conforme o agente", lido do catálogo do servidor em `GET /api/agentes`; sem o catálogo, "Cada agente tem o próprio custo por entrega", sem número; pedir e responder às perguntas do agente não gastam; depois da entrega, cada resposta com dado custa 1), Dashboards (5 por dashboard criado por prompt, quando a prévia chega; salvar e compartilhar não gastam), Resumos da IA (1 por execução agendada, de quem criou o resumo), Não gastam (a leitura da IA nos achados, os Insights do Início, relatórios, achados e metas) e Crédito comprado. O consumo traduz todas as funcionalidades. A leitura que falha mostra "Não foi possível carregar os créditos de IA." com Tentar de novo. Comprar segue como pedido ao time (2026-10-01).
  - Why: PD-057 com o débito no servidor; número de custo só do servidor (PD-087), em vez de um custo de agente fixo na tela.
  - Impacts: 06 (o catálogo mostra o custo antes de pedir) · 16.2 · 08.

```
Quanto custa
Perguntar à IA   1 crédito por resposta com dado; sem o dado nas fontes, não gasta
Marketing OS     De 3 a 15 créditos por entrega, conforme o agente; o catálogo mostra o custo antes de pedir. …
Dashboards       5 créditos por dashboard criado por prompt, quando a prévia chega; salvar e compartilhar não gastam
Resumos da IA    1 crédito por execução agendada, de quem criou o resumo
Não gastam       A leitura da IA nos achados, os Insights do Início, relatórios, achados e metas
Crédito comprado R$ 0,50 no pacote de 100, R$ 0,45 no de 300, R$ 0,40 no de 500
```
- 2026-10-16 — **Créditos de IA: a reserva do resumo da IA (PD-092)**.
  - Status: Aceito
  - Date: 2026-10-16
  - Decision: o resumo da IA reserva 1 crédito ao abrir a execução. Enquanto roda (até uns 2 minutos), a reserva aparece no Histórico e no consumo do mês como "Resumo da IA"; se a execução terminar sem resposta com dado, a reserva é devolvida e a linha some. O saldo mostrado já desconta a reserva.
  - Why: duas execuções ao mesmo tempo não podem gastar o mesmo crédito (corrida de saldo); devolver em vez de cobrar no fim mantém a regra da PD-064 (só a resposta com dado custa).
  - Impacts: 08.3 · `supabase/migrations/20261016150000_relatorios.sql` (`relatorio_iniciar` · `relatorio_concluir`) · `creditos-empresa-real.tsx`

- 2026-10-16 — **Revisão: Comprar créditos só para quem gerencia o espaço, sem `voltar`** (`credits-note.tsx` · `creditos-empresa-real.tsx` · `conversa.tsx` · `server/rotas/agentes.ts`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: quem não gerencia o espaço não vê "Comprar créditos" nos avisos de saldo (Perguntar à IA, Marketing OS, Criar dashboard) nem no botão de gerar do agente: lê "Peça créditos a quem gerencia o espaço.", sem link. Em Créditos de IA, sem pedido pendente, lê "Só quem gerencia o espaço pede créditos." no lugar do botão. O aviso de saldo do agente leva a "Ver créditos de IA" (era "Comprar créditos", para todos). "Comprar créditos" abre `?secao=creditos&comprar=1` sem `?voltar=`: a compra é um pedido ao time (2026-10-01), não credita na hora, e a confirmação fica em Créditos de IA. Substitui "A compra volta à origem" (2026-09-24).
  - Why: revisão de 2026-10-16. O Membro chegava a Créditos de IA por "Comprar créditos" e não achava botão nem quem compra; o `voltar` era montado e nunca lido.
  - Impacts: 05 · 06.1 · 16.2 (a nota de saldo).

---
- 2026-10-20 — **PD-128 · PD-129 · PD-131** (frente IA, Configurações e MCP, reunião de 19/10).
- 2026-10-21 — **Contexto da empresa › Conversar com a IA pela caixa única (PD-161).** O campo de texto com o botão Enviar sai: a resposta vai pela caixa da conversa, com o microfone (dá para contar o negócio falando), em 720 px. "Fechar a conversa" e "Revisar no formulário" seguem embaixo.
  - Decision: saem as abas Plano e Créditos de IA; ficam Espaço de trabalho, Contexto da empresa, Usuários e perfis e Notificações. Espaço de trabalho ganha o cartão Sistemas integrados (lista das fontes conectadas, Abrir Integrações e o atalho Trocar conta da Meta, que abre o diálogo de Integrações no passo da conta) e o link "Usar no Claude ou no ChatGPT" na linha Modelo de IA. Contexto da empresa vira o dossiê: a IA preenche pelo site ou conversando (a conversa carrega sob demanda), o formulário é o modo guiado, nada salva antes de "Salvar alterações"; sai Canais; a linha "Lead qualificado (MQL) · Em breve" sai da tela (fica para quando houver CRM).
  - Why: decisão da reunião ("tira esses dois", "não precisa perguntar os canais", "seria legal se ele pudesse conversar"); o Arthur procurou a troca de conta da Meta aqui.
  - Impacts: PD-128 · PD-129 · PD-131 · 11.1 (os nomes dos campos do passo Contexto) · 14.1 · 21.
- 2026-10-21 — **Sistemas integrados com logotipo, dossiê com o quanto está preenchido, vagas em segmentos**
  Status: Implementado
  Date: 2026-10-21
  Decision: Espaço de trabalho: a empresa aberta diz "Aberta agora" com o ponto verde (era o selo "Ativa", que confundia com o estado de fonte); Sistemas integrados com o logotipo de 28px de cada fonte (PD-179) e "sincronizou há …" com o ponto verde. Contexto da empresa: o cartão Preencher com a IA mostra "N de 11 campos com resposta" com uma barra, lendo o site mostra as barras que sobem e a fase, e o que a IA preencheu fica em azul suave por 2,4 s. Usuários e perfis: cabeçalho das colunas (Pessoa, E-mail, Perfil) e as vagas do plano em segmentos. Cabeçalho no `CabecalhoDaPagina` da base, com Comece por aqui (outline) nas ações e as abas da página, que grudam ao rolar. Cartões na elevação 1.
  Why: passada visual de 21/10: o dossiê é o contexto de toda a IA (PD-129) e precisava mostrar o que falta; a pessoa vê onde revisar o que a IA escreveu.
  Impacts: `features/settings/*`.
- 2026-10-21 — **Renomear o espaço de trabalho (PD-207)**
  Status: Implementado
  Date: 2026-10-21
  Decision: a linha "Espaço de trabalho" vira, para quem criou o espaço, o campo do nome (até 80 caracteres) com Salvar, que fica parado sem mudança e diz "Salvando…" enquanto grava; Cancelar e Esc voltam ao nome salvo; nome vazio diz "Digite o nome do espaço de trabalho." no campo, e os erros da API viram texto (permissão, dado inválido, sessão, sem conexão, falha). Salvo, a nota "Espaço de trabalho renomeado para {nome}." e a conta relida: o nome novo aparece no título do grupo do seletor de empresa e no menu da conta sem recarregar. Quem não gerencia lê o nome com "Só quem criou o espaço de trabalho muda o nome.". Embaixo do campo, onde o nome aparece.
  Why: pedido do Arthur ("permita mudar o nome da conta. Tá fixado em Fronte."); o nome nascia da primeira empresa e não mudava.
  Impacts: PD-207 · convenção do `Empresa ▾` · menu da conta · `features/settings/nome-do-espaco.tsx`.
- 2026-10-22 — **Empresas em tabela e Sua conta (PD-214 · PD-099 · PD-102).** Status: Implementado. Em Espaço de trabalho, as empresas saem do `<dl>` e viram o cartão "Empresas": uma linha por empresa com o nome cortado (inteiro na dica), o resultado da mídia e o perfil (no celular, os dois descem para baixo do nome), "Aberta agora" com o ponto verde ou "Abrir" de largura fixa (antes "Trocar para {nome}", que crescia com o nome), ⋯ Arquivar empresa para quem gerencia (com mais de uma empresa) e busca a partir de 6. "N de M empresas do plano" e Adicionar empresa no topo do cartão; no limite, "Arquive uma para abrir a vaga". Embaixo, as arquivadas com Desarquivar até o prazo de 30 dias. Quinta aba **Sua conta** (`?secao=account`): trocar a senha (pede a atual), trocar o e-mail (confirmação no novo), sair de todos os aparelhos e excluir a conta (confirma digitando o e-mail; avisa os espaços que caem junto). Sair da empresa fica em Usuários e perfis, menos para o último Administrador.

## SCREEN 13 Rotinas · PRD v2 · PD-027 · PD-044 (menu: Inteligência › Programação)

> Absorvida por 08 Relatórios em 2026-09-26 (PD-066); desde 2026-10-16 o resumo da IA é o 08.3, rodando no servidor (PD-092). O texto abaixo é a história.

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
- 2026-10-16 — **O resumo da IA de verdade e o endereço antigo (PD-092)** (`app/redirects.tsx` › `RoutinesRedirect`, `features/routines/resumo-dialog.tsx`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: `/routines` segue levando a `/reports`: `?leitura=` vira `?resumo=` (abre a execução, 08.2) e `?nova=1` abre o Novo resumo da IA (08.3). Sem parâmetro, cai na aba que abre primeiro (a primeira com item), não direto em Resumos da IA. Do diálogo da rotina ficam nome, instrução, frequência e entrega; "Quem executa" (Copiloto ou agente) sai, porque o resumo roda o Copiloto do servidor, e "Notificação no aplicativo" e "Só no histórico" viram a entrega no aplicativo, que é sempre, com o aviso no sino para quem criou.
  - Why: PD-092. Link antigo, aviso guardado e favorito do navegador não caem numa tela vazia.
  - Impacts: 08.3; 15 (os avisos do resumo).

---

## SCREEN 14 Integrações · PRD v2 · PD-006 · PD-019 · PD-043 · PD-044 (menu: Administração › Integrações)

> Revisto em 2026-10-20 (PD-122 a PD-127): cartões por fonte e as fontes novas (GA4, Search Console, Nuvemshop, RD Station CRM, HubSpot). O texto abaixo vale; o Decision log guarda a história.

Purpose: conectar, acompanhar e desconectar as fontes de dado da empresa e a IA do espaço, em grupos de cartões: **Mídia** (Meta Ads · Google Ads) · **Análise do site** (GA4 · Search Console) · **E-commerce**, adicional (Nuvemshop · Shopify) · **CRM**, adicional (RD Station CRM · HubSpot · Pipedrive) · **Inteligência artificial** (OpenRouter, contrato 14.1). Conectam a Meta Ads, o GA4 e o Search Console, a Nuvemshop, o RD Station CRM e o HubSpot (cada uma com o app configurado no deploy) e o OpenRouter; Google Ads, Shopify e Pipedrive aparecem "Em breve" (PD-095). Uma conta por fonte na empresa.
Entry: menu (Administração › Integrações) · "Abrir Integrações" e "Ver em Integrações" das telas com lacuna · `?categoria=` das chamadas de outras telas (midia · site · ecommerce · crm · ia: "Conectar a Meta Ads" do Perguntar à IA, "Conectar o OpenRouter", Comece por aqui, Configurações › Espaço de trabalho › Modelo) · volta do login da Meta (`?conectar=meta_ads`, reabre o diálogo) e do OpenRouter (`?ia=`) · sino (falha de conexão).
Context: empresa (fontes) e espaço de trabalho (IA). Perguntar à IA abre com "Integrações", as fontes conectadas pelo nome, o estado e a conta da Meta Ads e o modelo da IA (ou "IA desligada").
User sees: 1 cabeçalho: h1 e o resumo com as fontes conectadas pelo nome ("Meta Ads conectada na {empresa}." · "Nenhuma fonte conectada na {empresa}."), sem "N de M" · 2 filtro Todas · Mídia · Análise do site · E-commerce · CRM · Inteligência artificial · 3 um cartão com os grupos: título, "adicional" quando é, o que traz; linha da fonte = nome · frescor e conta · `StatusBadge` · ações; "Em breve" sem botão e sem número · 4 aviso da volta do login no OpenRouter, até fechar.
Primary actions: conectar (Meta Ads e Google: autorizar, escolher a conta, sincronizar · Nuvemshop e HubSpot: autorizar e sincronizar, a conta vem da autorização · RD Station CRM: colar o token e sincronizar) · escolher conta · trocar conta (ou token) · reconectar · tentar agora · desconectar (com confirmação) · a IA do espaço (14.1).
Secondary actions: filtrar por categoria (`?categoria=`, na URL).
Output: conexão da Meta Ads no banco (`conexoes`) · chave e modelo da IA do espaço (14.1).
Next: tela de origem do CTA · Início (primeira sincronização).
States: Meta Ads desconectada ("nenhuma conta selecionada") · autorizada ("falta escolher a conta de anúncios", Escolher conta) · primeira sincronização ("importando o histórico, já até 12 mar") · ativa ("sincronizado há 12 min" + conta) · autorização expirada (Reconectar) · erro (Tentar agora) · deploy sem o app da Meta (Meta Ads "Em breve") · leitura falhou ("Não foi possível ler as fontes agora.") · Membro (vê o estado, sem botões) · cartão estreito, com o Perguntar à IA aberto (cada fonte vira bloco) · sem empresa ("As fontes de dado se conectam por empresa." e "Crie a primeira empresa para conectar a Meta Ads e ligar a IA." com Criar empresa → /onboarding).

```
┌ Conectar Meta Ads ──────────────────────────────── ✕ ┐
│ ✓ Autorizar   2 Escolher conta   3 Sincronizar        │
│ Contas que o seu login enxerga. A {empresa} usa uma   │
│ conta de anúncios por fonte: a escolhida alimenta as  │
│ telas.                                                │
│ (•) Loja Teste · 1123        conta de anúncios · BRL  │
│ ( ) Loja Outlet · 7781       conta de anúncios · BRL  │
│ (–) Clínica X · 5520         Conta da Clínica X:      │
│                              conecte na empresa dela. │
│                          [Voltar]  [Conectar conta]   │
└───────────────────────────────────────────────────────┘
① Autorizar: o que The Growth lê (só leitura) · "Continuar com a Meta" (login da Meta de verdade, fase 2; detalhe no Decision log de 2026-09-30)
③ Sincronizar: "Importando o histórico de {conta}. Os números aparecem quando terminar." · a linha fica em primeira sincronização até a importação terminar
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
- 2026-10-16 — **Só a empresa real, em grupos, com "Em breve" e a IA do espaço (PD-087 · PD-088 · PD-095)**
  Status: Implementado
  Date: 2026-10-16
  Decision:
  - Só a empresa aberta, sempre real (`integrations-screen.tsx` › `integracoes-empresa-real.tsx`). Saem o diálogo de conexão de exemplo (`components/connect-dialog.tsx`) e as contas do seed (`company-sources.ts`, `mocks/accounts.ts`).
  - Grupos Mídia · Análise do site · E-commerce (adicional) · CRM (adicional) · Inteligência artificial (`grupo-de-fontes.tsx`). Google Ads, GA4, Shopify, Nuvemshop, RD Station CRM, HubSpot e Pipedrive aparecem "Em breve", sem botão e sem número (PD-095); num deploy sem o app da Meta, a Meta Ads também.
  - O resumo cita as fontes conectadas pelo nome; nada de "N de 5" fixo. Na primeira sincronização a fonte já conta como conectada (Q33 A).
  - Filtro `?categoria=` (midia · site · ecommerce · crm · ia), na URL, para as chamadas de outras telas caírem no grupo certo.
  - A Meta Ads segue como na fase 2 (diálogo em 3 passos, falhas da PD-055, Administrador conecta, Membro vê).
  - A grade responde à largura do cartão (container query de 48rem, `lista.ts`), não à da janela: coluna do estado com mínimo de 10rem, ações até 16rem e, passando disso, os botões quebram linha; abaixo de 48rem cada fonte vira bloco.
  - Sem empresa aberta, a tela deixa de abrir em branco: título, "As fontes de dado se conectam por empresa." e um cartão com "Crie a primeira empresa para conectar a Meta Ads e ligar a IA." e Criar empresa.
  - A volta do login no OpenRouter (`?ia=`) abre o grupo Inteligência artificial (`categoria=ia`), para o aviso falar do que está à vista.
  Why: PD-087 (sem conta, conexão ou estado de exemplo), PD-095 (dizer o que falta sem prometer número) e PD-088 (a IA entra como uma fonte do espaço). Com o Perguntar à IA aberto, a grade por largura da janela espremia a coluna do estado e o selo ficava por cima do texto; em "Todas", o aviso da volta do login falava de um grupo fora da vista.
  Impacts: `integrations-screen.tsx` · `integracoes-empresa-real.tsx` · `grupo-de-fontes.tsx` · `lista.ts` · `ia-do-espaco.tsx` (14.1) · `conectar-meta-dialog.tsx` · `conexoes-dados.ts`; saem `components/connect-dialog.tsx` e `company-sources.ts`.

```
Integrações
Meta Ads conectada na Loja Teste.
Todas · Mídia · Análise do site · E-commerce · CRM · Inteligência artificial
┌──────────────────────────────────────────────────────────────────────────┐
│ Mídia  Campanhas, investimento e resultados dos anúncios.                │
│ Meta Ads     sincronizado há 12 min     ● Ativa   [Trocar conta]         │
│              Conta X                              [Desconectar]          │
│ Google Ads                                                     Em breve  │
│ Análise do site  Sessões, funil do site e conversões.                    │
│ GA4                                                            Em breve  │
│ E-commerce · adicional  Pedidos, receita e produtos da loja.             │
│ Shopify                                                        Em breve  │
│ Nuvemshop                                                      Em breve  │
│ CRM · adicional  Leads, reuniões e vendas por campanha.                  │
│ RD Station CRM · HubSpot · Pipedrive                    Em breve (cada)  │
│ Inteligência artificial  (contrato 14.1)                                 │
│ OpenRouter   Conectado com a conta do espaço  ● Ativa  [Trocar chave]    │
│              Desde 16 out · por Arthur Brito           [Desconectar]     │
│ Modelo [Padrão da plataforma (GPT-6.1 Sol) ▾]                            │
│ O custo em créditos é o mesmo em qualquer modelo.                        │
└──────────────────────────────────────────────────────────────────────────┘
Cartão estreito (Perguntar à IA aberto): cada fonte vira bloco
  Meta Ads / nenhuma conta selecionada / ● Desconectada / [Conectar]
```

- 2026-10-20 — **Cartões por fonte e as fontes novas (PD-122 a PD-127)**
  Status: Implementado
  Date: 2026-10-20
  Decision:
  - Cada grupo vira uma grade de cartões (1, 2 ou 3 colunas pela largura do conteúdo): nome e selo, o que a fonte traz, a conta, o frescor ou a falha (PD-055), a barra da importação na primeira sincronização, o número principal dos últimos 30 dias com a minilinha da biblioteca de widgets, "Liga: …" e as ações. "Em breve" é o mesmo cartão, quieto, sem botão (`cartao-de-fonte.tsx` · `estado-da-fonte.ts` · `fontes.ts`).
  - Conectar as fontes novas (`conectar-fonte-dialog.tsx`): Google em 3 passos (Autorizar · Escolher propriedade ou site · Sincronizar), Nuvemshop e HubSpot em 2 (a conta vem da autorização; a volta é `?conectada=<fonte>`, com a nota "Nuvemshop conectada. A importação do histórico começa em instantes."), RD Station CRM em 2 (Colar o token · Sincronizar, com onde achar o Token da instância). Volta com falha: `?conectar=<fonte>&erro=negado|falhou|permissao|conta_em_uso`, o diálogo reabre no primeiro passo com o motivo.
  - Tentar agora e Desconectar servem a todas (`/fontes/:fonte/sincronizar` · `DELETE /fontes/:fonte`); a confirmação de desconectar diz o nome da fonte.
  - A IA do espaço (14.1) fica numa lista própria abaixo dos cartões, sem mudança.
  - O resumo do cabeçalho segue citando as conectadas pelo nome ("Meta Ads, GA4 e Nuvemshop conectadas na Loja Teste.").
  Why: reunião de 19/10 ("deixa mais bonitinho"; GA4, um e-commerce e um CRM funcionando). Referência: Supermetrics, Windsor.ai e o painel de apps do Ubersuggest.
  Impacts: `integracoes-empresa-real.tsx` · `cartao-de-fonte.tsx` · `estado-da-fonte.ts` · `fontes.ts` · `conectar-fonte-dialog.tsx` · `conexoes-dados.ts` · `server/rotas/fontes-novas.ts`

```
Integrações
Meta Ads, GA4 e Nuvemshop conectadas na Loja Teste.
Todas · Mídia · Análise do site · E-commerce · CRM · Inteligência artificial
Análise do site  Tráfego, conversões do site e a busca orgânica no Google.
┌ GA4                       Ativa ┐ ┌ Search Console      Desconectada ┐
│ Sessões, engajamento…           │ │ Cliques, impressões, CTR…        │
│ Loja Teste (propriedade)        │ │ Nenhum site conectado.           │
│ Sincronizado há 12 min.         │ │ Com ela: o dashboard Busca…      │
│ ┌ 12.340        ╱╲╱‾╲╱ ┐        │ │ [Conectar]                       │
│ └ Sessões nos últimos 30 dias ┘ │ └──────────────────────────────────┘
│ Liga: o dashboard Pago vs …     │
│ [Trocar propriedade][Desconectar]│
└─────────────────────────────────┘
CRM · adicional
┌ RD Station CRM   ● Sincronizando ┐ ┌ HubSpot …  ┐ ┌ Pipedrive  Em breve ┐
│ Funil padrão                     │
│ Importando o histórico, já até 12 mar.
│ ▓▓▓▓▓▓░░░░                       │
```
- 2026-10-21 — **Logotipos, conectadas no topo, busca, abas que deslizam e sincronizar agora (PD-179 · PD-181)**
  Status: Implementado
  Date: 2026-10-21
  Decision: cada cartão tem o logotipo real da fonte numa moldura de papel de 40px ("Em breve" em cinza); em Todas, as conectadas sobem para o grupo "Conectadas" ("Sincronizam sozinhas, de hora em hora."), e numa categoria vêm primeiro; busca "Buscar fonte" nas ações do `CabecalhoDaPagina` (nome, o que traz, categoria; vazio no `EstadoVazio` com Limpar busca); categorias nas Tabs da base, que grudam ao rolar. Ligada: a conta, o ponto verde e "Sincronizou há 12 min" com o botão Sincronizar agora (só Administrador) que gira enquanto pede e vira ✓; o número de 30 dias rola na entrada; a falha (erro, autorização expirada) fica num poço vermelho suave com o ícone; importando, as barras que sobem. Ações no rodapé do cartão (Conectar primário só na Meta Ads; Trocar outline; Desconectar ghost). Carregando: cartões-esqueleto com a geometria; erro de leitura com Tentar de novo. No diálogo de conectar, o par The Growth ⇄ fonte em cima do título; quando a conta conecta, as setas giram e viram ✓, e "Importando o histórico…" vem com as barras.
  Why: direção visual › Integrações (affectui-integracoes) e o pedido do Arthur para o vídeo de 21/10.
  Impacts: `features/integrations/*` (`logo-da-fonte.tsx`, `logos/*.svg`, `par-de-conexao.tsx`, `cartao-de-fonte.tsx`, `integracoes-empresa-real.tsx`) · o `CabecalhoDaPagina`, as Tabs e o `EstadoVazio` da base · `estado-da-fonte.ts` ("Sincronizou há").
- 2026-10-21 — **Polimento final: uma fonte conectada ocupa a linha.** Status: Implementado. Com uma só conectada, o grupo "Conectadas" não deixa o vazio à direita: o cartão vai à largura toda e, a partir de 48rem de área, fica em duas colunas, a fonte, a conta, o frescor e o que ela liga à esquerda e o número dos últimos 30 dias com a minilinha maior à direita. Com duas ou mais, a grade de sempre. Why: na foto do vídeo o grupo ficava com dois terços vazios. Impacts: `cartao-de-fonte.tsx` (`largo`) · `integracoes-empresa-real.tsx`.

- 2026-11-05 — **Conta de demonstração (PD-231).** Status: Implementado. Google Ads e Shopify ganham id no catálogo, sem conector: continuam "Em breve" para quem não tem a conexão no banco (só a demonstração tem). Na empresa com a marca de demonstração, os cartões "Em breve" somem; Google Ads mostra o investimento de 30 dias e a Shopify a receita da loja. O "Tentar agora" da demonstração não faz nada (a fila a ignora).
---

## SCREEN 14.1 Integrações › Inteligência artificial · PD-088

Não é rota própria: é o grupo "Inteligência artificial" de 14 (`?categoria=ia`), com contrato próprio porque a responsabilidade é outra (a IA do espaço, não uma fonte de dado da empresa).

**Vigente desde 2026-10-20 (PD-130 · PD-131 · PD-132)**, por cima do que segue abaixo: o grupo diz "A IA roda pela sua chave, em todas as empresas do espaço {espaço}: Perguntar à IA, Agentes, Dashboards, Relatórios e o dossiê da empresa." e tem cinco linhas: **Anthropic** e **OpenAI** ("Não conectado" com "Modelos Claude" ou "Modelos GPT"; "Chave guardada" ou "Respondendo agora" com "Chave terminada em {final}, colada em {dia}, por {pessoa}"; Colar chave · Trocar chave · Desconectar), **OpenRouter** (como antes, sem "Usando a chave da plataforma"), **Modelo** (o Select, cada modelo com "Chave da {fornecedor} ou OpenRouter" ou "Só pelo OpenRouter", e a frase de quem paga: "Responde agora: {modelo}, pela chave da {fornecedor} do espaço." · "…, pelo OpenRouter do espaço." · "…, pela reserva da The Growth (US$ x de US$ 3 usados este mês). Conecte a sua chave para não depender dela." · "A reserva da The Growth acabou este mês…" · "A IA não responde até uma chave ser conectada.") e **Claude e ChatGPT** ("Ver como conectar" → 21). Sai "O custo em créditos é o mesmo em qualquer modelo.". Desconectar qualquer chave: "A IA passa a usar outra chave do espaço, se houver; sem nenhuma, a reserva da The Growth, até o limite do mês."

```
Inteligência artificial
A IA roda pela sua chave, em todas as empresas do espaço Agência X: …
┌──────────────────────────────────────────────────────────────────────────┐
│ Anthropic   Respondendo agora                    Ativa   [Trocar chave] │
│             Chave terminada em wXyZ, colada…              [Desconectar] │
│ OpenAI      Não conectado · Modelos GPT          ○ Desconectada [Colar] │
│ OpenRouter  Não conectado · Todos os modelos     ○ [Conectar] [Colar]   │
│ Modelo      [Claude Sonnet 5.5 ▾]                                        │
│             Responde agora: Claude Sonnet 5.5, pela chave da Anthropic. │
│ Claude e ChatGPT  Use a sua assinatura…            Ver como conectar →   │
└──────────────────────────────────────────────────────────────────────────┘
```

Purpose: ligar a IA do espaço de trabalho pelo OpenRouter e escolher o modelo que responde em todas as empresas dele.
Entry: Integrações (filtro Inteligência artificial) · "Conectar o OpenRouter" do Perguntar à IA e do Criar dashboard com a IA desligada · Comece por aqui (passo IA) · Configurações › Espaço de trabalho (Modelo) · volta do login no OpenRouter (`?ia=trocar&code=…` e o aviso `?ia=`).
Context: espaço de trabalho (a chave e o modelo valem para todas as empresas dele). Perguntar à IA recebe "IA: {modelo}" ou "IA desligada".
User sees: título do grupo e "Responde no Perguntar à IA, no Marketing OS e nos Dashboards, em todas as empresas do espaço {espaço}." · linha **OpenRouter**: de onde vem a chave ("Conectado com a conta do espaço" com "Desde {dia} · por {pessoa}" ou "Chave colada em {dia} · por {pessoa}" · "Usando a chave da plataforma" com "A IA responde pela conta da The Growth." · "Não conectado" com "A IA não responde até o OpenRouter ser conectado." · "A chave do espaço não pôde ser lida" como Erro) · `StatusBadge` · ações · linha **Modelo**: Select com "Padrão da plataforma ({modelo})" e a lista curta (GPT-6.1 Sol · Claude Opus 5.5 · Claude Sonnet 5.5 · Gemini 3.8 Flash · Claude Haiku 5.5), cada um com fornecedor, "lê imagem" ou "não lê imagem" e uma nota · "O custo em créditos é o mesmo em qualquer modelo." (ou, num modelo sem leitura de imagem, "Este modelo não lê imagem: o Perguntar à IA não aceita print.").
Primary actions: Conectar com o OpenRouter (login com PKCE na conta do OpenRouter; volta para cá) · Colar chave (diálogo com campo de senha; o servidor confere antes de guardar, cifrada, e ela nunca volta à tela) · escolher o modelo.
Secondary actions: Trocar chave · Desconectar (com confirmação: "A IA volta a responder pela chave da plataforma, em todas as empresas do espaço." ou "A IA para de responder em todas as empresas do espaço até uma nova conexão.").
Output: chave do espaço (cifrada, no banco) e modelo escolhido; avisos "Chave do OpenRouter salva. A IA do espaço passa a usar essa conta." · "A IA do espaço passa a responder com {modelo}." · "OpenRouter desconectado do espaço.".
Next: a tela que chamou (Perguntar à IA, Criar dashboard, Comece por aqui) já com a IA ligada.
States: só a plataforma (Ativa, pela chave da The Growth) · nenhuma chave (Desconectada; a IA fica desligada) · chave ilegível (Erro) · volta do login: "OpenRouter conectado" · "Conexão com o OpenRouter cancelada" · "Não foi possível conectar o OpenRouter" (Alert até fechar) · chave colada recusada ("O OpenRouter não aceitou esta chave. Confira e cole de novo.") · servidor sem a chave de cifrar (quem gerencia lê que falta configurar o servidor; sem botões de conectar) · leitura falhou ("Não foi possível ler a IA do espaço agora." com Tentar de novo) · Administrador e Membro que não gerenciam o espaço: só veem ("Quem gerencia o espaço conecta"; "Modelo: {nome} (padrão da plataforma)").

```
Inteligência artificial
Responde no Perguntar à IA, no Marketing OS e nos Dashboards, em todas as empresas do espaço Agência X.
┌──────────────────────────────────────────────────────────────────────────┐
│ OpenRouter   Não conectado                       ○ Desconectada          │
│              A IA não responde até o OpenRouter  [Conectar com o         │
│              ser conectado.                       OpenRouter] [Colar chave]│
│ Modelo [Padrão da plataforma (GPT-6.1 Sol) ▾]                            │
│        ┌ Padrão da plataforma · GPT-6.1 Sol                ┐             │
│        │ Claude Opus 5.5 · Anthropic · lê imagem · nota     │             │
│        │ Claude Sonnet 5.5 · … · Gemini 3.8 Flash · …       │             │
│        └ Claude Haiku 5.5 · Anthropic · lê imagem · nota    ┘             │
│ O custo em créditos é o mesmo em qualquer modelo.                        │
└──────────────────────────────────────────────────────────────────────────┘
┌ Colar chave do OpenRouter ─────────────────────── ✕ ┐
│ Crie uma chave em openrouter.ai/keys e cole aqui.    │
│ Ela fica guardada cifrada e vale para todas as       │
│ empresas do espaço.                                  │
│ Chave [••••••••••••••••••••]                         │
│                          [Cancelar] [Salvar chave]   │
└──────────────────────────────────────────────────────┘
```

Decision log
- 2026-10-16 — **Criada (PD-088)**
  Status: Implementado
  Date: 2026-10-16
  Decision: a IA entra em Integrações como uma fonte do espaço, no mesmo desenho de linha (nome, estado, selo, ações), com o Modelo embaixo. Quem gerencia o espaço (PD-078) conecta pelo login no OpenRouter ou cola a chave, troca, desconecta com confirmação e escolhe o modelo; Administrador e Membro só veem. A chave é cifrada pela API e guardada e lida com a sessão de quem é do espaço; a volta do login passa pela tela, que troca o código pela chave com a sessão (`?ia=trocar`). "Padrão da plataforma (X)" acompanha o padrão quando ele mudar. O modelo escolhido aparece na hora, enquanto o servidor grava.
  Why: PD-088 (um fornecedor para todos os modelos; ligar a IA é um clique, sem app a cadastrar). A chave é do espaço, não da empresa, por isso a linha diz "em todas as empresas do espaço".
  Impacts: `ia-do-espaco.tsx` · `integracoes-empresa-real.tsx` · `lib/conta/ia.ts` (`useIaDoEspaco`, `conectarOpenRouter`, `colarChaveDaIa`, `trocarCodigoDaIa`, `desconectarIa`, `escolherModeloDaIa`, `nomeDoModelo`) · `server/rotas/ia-config.ts` · `server/ia/configuracao.ts` · 05 e 16.2 (chamadas com a IA desligada) · 11 Comece por aqui (passo IA) · 12 (Espaço de trabalho › Modelo).
- 2026-10-21 — **A IA do espaço em cartões, com o modelo em destaque (PD-179)**
  Status: Implementado
  Date: 2026-10-21
  Decision: o grupo vira grade de cartões: em cima, de ponta a ponta, o modelo que responde agora (logotipo de quem responde, ou o símbolo da The Growth na reserva; o nome do modelo em 16/600; o Select à direita para quem gerencia; embaixo, num rodapé muted, quem paga agora); depois Anthropic, OpenAI e OpenRouter, cada um com logotipo, estado, a linha e o detalhe, e as ações no rodapé; por fim "Claude e ChatGPT" com Ver como conectar (outline). Quem não gerencia lê "Quem gerencia o espaço escolhe o modelo." no lugar do Select.
  Why: direção visual › Integrações: a IA da pessoa no mesmo desenho das fontes, com o que responde agora em primeiro plano.
  Impacts: `features/integrations/ia-do-espaco.tsx` · `features/integrations/grupo-de-fontes.tsx` · `features/integrations/lista.ts`.

---

## SCREEN 15 Notificações (sino) · PD-037

Não é rota: popover do header, como o Perguntar à IA não é rota.

Purpose: receber os avisos que o banco gera para a pessoa, sem procurar, e ir ao fato.
Entry: sino no header de toda tela (contagem de não lidas, "9+" acima de 9).
Context: pessoa · empresa aberta (e os avisos sem empresa, do espaço) · preferências de Configurações › Notificações.
User sees: cabeçalho (Notificações · "N não lidas" ou "Tudo lido" · Marcar todas como lidas) · lista, mais nova primeiro, até 30: ícone do tipo, título com o ponto de não lida, quando ("há 12 min" · "hoje, 07:30" · "ontem, 07:30" · "12 out"), texto em até 2 linhas · rodapé Ajustar notificações.
Primary actions: abrir o aviso (marca como lido e leva ao fato: achado → 04.1 · conexão → 14 · créditos → 12 › Créditos de IA · convite → 12 › Usuários e perfis · relatório e resumo → 08 · certificado → 09 · pedido de serviço → 19).
Secondary actions: Marcar todas como lidas · Ajustar notificações (→ 12 › Notificações).
Output: aviso lido · contagem menor.
Next: 04.1 · 14 · 12 · 08 · 09 · 19.
States: carregando (esqueleto, só na primeira leitura) · falha ("Não foi possível carregar as notificações." + Tentar de novo) · vazio ("Nenhuma notificação por enquanto. Achados que precisam de ação, falhas de conexão, saldo de créditos e convites aceitos chegam aqui.") · sem empresa (abre vazio, sem esqueleto) · tudo lido · aviso sem destino (clicar só marca como lido).
Vigente desde 2026-10-16 (PD-093): avisos gerados no banco, por pessoa; o sino não deriva nada do navegador. O desenho abaixo é o de 22/09.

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

- 2026-10-16 — **Avisos do banco, por pessoa (PD-093)** (`notifications-menu.tsx` · `app/notifications.tsx` · `lib/conta/notificacoes.ts` · `public.notificacoes_da_pessoa` · `public.contar_nao_lidas` · `public.marcar_notificacoes_lidas`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: o sino mostra os avisos que o banco gerou para a pessoa, da empresa aberta e os sem empresa, mais novos primeiro, até 30, sem os tipos que ela desligou no aplicativo. Tipos, cada um com o seu ícone: achado novo em Precisa de ação · conexão com erro ou autorização expirada (ícone em vermelho enquanto não lido) · saldo de créditos baixo (até 60) ou esgotado · convite aceito · relatório pronto · resumo da IA · aviso do sistema (certificado emitido, andamento do pedido de serviço · PD-094). Lê ao abrir, a cada minuto com a aba visível e ao voltar à aba. Clicar leva ao lugar do fato e marca como lido; "Marcar todas como lidas". O ícone e o nome acessível dizem o tipo. Com erro, Tentar de novo. Sem empresa (primeiro acesso), abre vazio, sem esqueleto. "Lida" fica no banco, não no navegador.
  - Why: PD-093; os avisos eram derivados de mocks no cliente e a leitura ficava no navegador.
  - Impacts: 12 › Notificações · 04.1 · 14 · 12 › Créditos de IA · 12 › Usuários e perfis · 08 · 09 · 19.

```
                                              [sino 3] (Perguntar à IA)
                    ┌ Notificações                  Marcar todas como lidas ┐
                    │ 3 não lidas                                            │
                    │ ∿ CPA +40% na Prospecção BR ●               há 12 min │  achado
                    │   Entrou em Precisa de ação.                           │
                    │ ⏚ A Meta Ads pediu nova autorização ●     hoje, 07:30 │  conexão (ícone vermelho)
                    │ ¤ Saldo baixo de créditos de IA          ontem, 18:02 │  créditos
                    ├────────────────────────────────────────────────────────┤
                    │ Ajustar notificações                                   │
                    └────────────────────────────────────────────────────────┘
vazio: "Nenhuma notificação por enquanto. Achados que precisam de ação, falhas de conexão,
        saldo de créditos e convites aceitos chegam aqui."
```
- 2026-10-16 — **Avisos dos relatórios e dos resumos da IA (PD-092 · PD-093)** (`supabase/migrations/20261016150000_relatorios.sql` › `relatorio_concluir`, `relatorios_a_rodar`, `interno.encerrar_paradas`, `relatorio_sair`)
  - Status: Accepted
  - Date: 2026-10-16
  - Decision: os tipos "Relatório pronto" e "Resumo da IA" chegam a quem criou o item, e só das execuções da agenda (Gerar agora, Enviar agora e o teste já mostram o resultado na tela): "Relatório pronto: {nome}" ou "Resumo da IA pronto: {nome}", com a nota da execução; "E-mail não saiu: {nome}" e "E-mail não saiu para todos: {nome}" ("O relatório está no aplicativo, mas o e-mail não saiu para N de M endereços. Veja a entrega no Histórico."); "Resumo da IA sem créditos: {nome}"; "Não deu para gerar {nome}", que vale também para a execução que não terminou e para a vez que não abriu. Fora da agenda: "{endereço} saiu da lista de {nome}", para quem criou, e "Agenda pausada: {nome}", para a empresa, quando quem criou sai dela ("Quem criou saiu da empresa. Um Administrador pode retomar a agenda, que passa a ser dele."). Clicar abre a execução (`/reports?execucao=`, também a do resumo) ou a aba do item (`/reports?aba=`). O e-mail não configurado não vira aviso.
  - Why: PD-092 e PD-093. Quem recebe o e-mail é um endereço, não uma pessoa da empresa, então o aviso vai a quem responde pelo relatório.
  - Impacts: 08 e 08.2 (o destino do clique); 12 › Notificações (os tipos relatório e resumo).

---

## SCREEN 16 Dashboards · PRD Demand Intelligence › 2.1 · PD-003 · PD-044

**Vigente desde 2026-10-20 (PD-145 · PD-146 · PD-151)** · prevalece sobre o que vem abaixo onde divergir.
Purpose: a porta de entrada dos dashboards: perguntar o que quer saber, achar o modelo pronto que responde, voltar aos favoritos e criar com a IA.
User sees: 1 h1 "Dashboards", "{período} · dados até {hora}", Taxonomia das campanhas (com dado da Meta Ads) e Criar dashboard (contorno) · 2 lacuna da fonte, quando a Meta Ads não tem dado · 3 **O que você quer saber?**: a caixa única (PD-105) com três perguntas prontas; enquanto a pessoa escreve, "Prontos que respondem" com até três modelos (ou "Nenhum pronto responde a isso: envie e a IA monta um."); enviar abre 16.2 com o pedido · 4 **Favoritos** ao lado (no celular, embaixo): os marcados com a estrela, ou "Marque a estrela de um dashboard para ele ficar aqui." · 5 **Modelos prontos · N** em cartões, com abas por tema (Todos · Visão geral · Resultado · Funil · Mídia paga · Públicos · Criativos · Site e busca · Loja · Vendas): nome, o que mostra, para quem e as fontes, os dois números do período ou o conector que falta, e a estrela · 6 **Seus dashboards**: os personalizados, com a estrela, Abrir e ⋯.
Primary actions: perguntar (→ 16.2) · abrir um modelo ou um favorito · favoritar.
Secondary actions: Taxonomia das campanhas (diálogo: o nome normalizado e o tipo de cada campanha, "Sugerir com a IA", Salvar) · ⋯ do personalizado (Pedir mudança, Compartilhar, Enviar como relatório, Renomear, Excluir).
States: carregando (esqueletos) · leitura falhou (Tentar de novo) · sem dado da Meta Ads (lacuna; a galeria abre com o que falta) · nenhum favorito · nenhum personalizado.

```
Dashboards                                    [Taxonomia das campanhas] [Criar dashboard]
Este mês · Dados até 14:05 de hoje
┌ O que você quer saber? ─────────────────────────────┐ ┌ Favoritos ─────────────┐
│ [quanto custa cada resultado por campanha?   🎙  ↑] │ │ Visão geral          → │
│ Prontos que respondem                               │ │ Funil do e-commerce  → │
│ [Custo e eficiência] [Marketing] [Demanda]          │ └────────────────────────┘
└─────────────────────────────────────────────────────┘
Modelos prontos · 28     Todos · Visão geral · Resultado · Funil · Mídia paga · Públicos · …
┌ Visão geral       ☆ ┐ ┌ Marketing       ☆ ┐ ┌ Funil de leads      ☆ ┐
│ O período em 1 min  │ │ Investimento, …   │ │ Das impressões ao … │
│ R$ 1.007   133      │ │ R$ 1.007 R$ 7,57  │ │ 2,9%      R$ 0,48   │
└─────────────────────┘ └───────────────────┘ └─────────────────────┘
Seus dashboards · 2
```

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

**Revisão 2026-10-16 (PD-087 · PD-091 · PD-095 · PD-096).** Vale sobre o que está acima.

Purpose: a central dos dashboards da empresa: os predefinidos, calculados da Meta Ads, e os que alguém da empresa pediu à IA, salvos no banco.
Entry: menu (Inteligência › Dashboards) · paleta · breadcrumb de 16.1 e 16.2.
Context: empresa · período do topo. Perguntar à IA abre com o período, cada predefinido com os dois números (ou "precisa de {fonte}"), "Seus dashboards: N" e "Criar dashboard: 5 créditos por dashboard gerado".
User sees: 1 cabeçalho: h1, "{período} · Dados até {hora} de hoje" e **Criar dashboard** · 2 a lacuna da Meta Ads (`LacunaDaFonte`) quando ela não tem dado ou está em falha; a lista continua embaixo · 3 **Predefinidos**: a linha inteira é o link: nome, o que mostra, "Para quem … · {fontes}", e dois números do período do topo (com número, a linha cita só "Meta Ads"), ou "Precisa de {fonte}" sem número, ou "Importando a Meta Ads" · 4 **Seus dashboards · N**: nome, o pedido entre aspas, "3 peças, compartilhado · criado por {pessoa} em {dia}, atualizado em {dia}", Abrir e ⋯ (Pedir mudança · Compartilhar · Renomear · Excluir); sem nenhum, "Descreva o que quer ver e a IA monta com o dado da Meta Ads. 5 créditos por dashboard gerado." com Criar dashboard.
Primary actions: abrir um dashboard (16.1) · criar dashboard (16.2).
Secondary actions: Pedir mudança (16.2 `?de=`) · Compartilhar (16.1 com o diálogo aberto) · Renomear · Excluir (confirma e avisa que os links param de abrir).
Output: navegação · nome trocado · dashboard excluído.
Next: 16.1 · 16.2.
States: carregando (esqueleto) · Meta Ads sem dado ou em falha (lacuna acima da lista) · predefinido que precisa de conector ("Precisa de Google Ads", "Precisa de GA4", "Precisa de loja", "Precisa de CRM") · Meta Ads importando · nenhum salvo · falha ("Não foi possível ler os dashboards agora." com Tentar de novo).

Predefinidos (PD-091): **com número**, da Meta Ads: Marketing · Mídia paga · Geração de demanda · Campanhas que vendem (quem vende) ou Campanhas que convertem (quem gera lead) · Criativos. **Com o conector que falta**, sem número: Meta Ads vs Google Ads (Google Ads) · Pago vs orgânico (GA4 e Google Ads) · E-commerce e Produtos que mais vendem (loja e GA4; só para quem vende) · Vendas (CRM e Google Ads).

```
Dashboards                                                  [Criar dashboard]
Últimos 30 dias · Dados até 14:05 de hoje
(lacuna da Meta Ads, quando ela não tem dado ou está em falha)
Predefinidos
┌──────────────────────────────────────────────────────────────────────────┐
│ Marketing                                   R$ 12,4 mil   3,2x     Abrir │
│ Investimento, resultado e custo por…        Investimento  ROAS           │
│ Para quem acompanha a verba da mídia · Meta Ads                          │
├──────────────────────────────────────────────────────────────────────────┤
│ Meta Ads vs Google Ads                      Precisa de Google Ads  Abrir │
│ As duas plataformas lado a lado…                                         │
│ Para quem decide para onde vai a próxima verba · Meta Ads e Google Ads   │
└──────────────────────────────────────────────────────────────────────────┘
Seus dashboards · 2
┌──────────────────────────────────────────────────────────────────────────┐
│ Implantes por campanha                                          Abrir  ⋯ │
│ “leads e CPL das campanhas de implante”                                  │
│ 3 peças, compartilhado · criado por Helena em 14 out, atualizado em 16 out│
└──────────────────────────────────────────────────────────────────────────┘
⋯ = Pedir mudança · Compartilhar · Renomear · Excluir
```

- 2026-10-16 — **Central lida da API, predefinidos da Meta Ads, salvos no banco (PD-087 · PD-091 · PD-095 · PD-096)**
  Status: Implementado
  Date: 2026-10-16
  Decision:
  - A central é lida da API (`GET /api/empresas/:id/dashboards`, no período e na comparação do topo). Saem `mocks/dashboards.ts`, o seed de personalizados e o localStorage (`use-dashboards.ts`).
  - Os predefinidos mostram dois números calculados da Meta Ads no servidor; os que dependem de Google Ads, GA4, loja ou CRM mostram "Precisa de {fonte}", sem número (PD-095). A linha cita só "Meta Ads" quando tem número, e as fontes que vai mostrar quando precisa de conector (`fontesDaLinha`, a mesma regra em 16 e 16.1). Os predefinidos não abrem mais os exploradores: todos abrem 16.1.
  - **Seus dashboards** vêm do banco, visíveis para toda a empresa, com o pedido, o número de peças, os links ativos, quem criou e quando e a última mudança (no máximo dois "·", PD-046).
  - Ações por linha: Pedir mudança, Compartilhar, Renomear e Excluir. Excluir confirma e avisa que os links param de abrir. "Enviar como relatório" sai das ações.
  - Sem dado da Meta Ads, a lacuna fica acima da lista, sem esconder os predefinidos e os salvos.
  Why: PD-087 (nada de exemplo), PD-091 (dashboards de verdade), PD-095 (dizer o que falta) e PD-096 (o link atende quem só olha). A revisão mostrou que a lista sugeria Google Ads nos números de um dashboard que só lê a Meta Ads e que quem criou sumia da linha.
  Impacts: `dashboards-screen.tsx` · `textos.ts` · `components/dialogos.tsx` · `lib/conta/dashboards.ts` · `server/rotas/dashboards.ts` · `server/dashboards/predefinidos.ts` · `supabase/migrations/20261016140000_dashboards.sql`.
- 2026-10-20 — **Peças pela biblioteca de widgets; sem custo na tela (PD-104 · PD-106)**
  Status: Implementado
  Date: 2026-10-20
  Decision: as peças dos dashboards (16.1, a prévia de 16.2 e o link de 16.3) são desenhadas pelo renderizador único da biblioteca (`widgetDaPeca` → `WidgetCartao`), com o mesmo desenho de antes: números grandes com a variação, linha com o período anterior tracejado, barras por dia, barras horizontais por entidade e tabela ordenável com o link da campanha (fora do link público). A lista e o Criar dashboard deixam de dizer "5 créditos" e o saldo; a geração não é bloqueada por saldo nem cobrada.
  Why: um formato só para chat, dashboards, relatórios e link (pedido da reunião); créditos saem do produto (decisão do Arthur de 20/10 · PD-131).
  Impacts: `features/dashboards/components/pecas.tsx` · `widgets-das-pecas.ts` · `create-dashboard-screen.tsx` · `dashboards-screen.tsx` · `server/rotas/dashboards.ts`.


- 2026-10-20 — **Predefinidos das fontes novas (PD-127)**
  Status: Implementado
  Date: 2026-10-20
  Decision: Pago vs orgânico (GA4), Busca orgânica (novo, Search Console), E-commerce e Produtos (loja) e Vendas (CRM) abrem com número quando a fonte está conectada, com os dois números da linha (sessões e taxa de conversão do site · cliques e posição média · receita e ticket · unidades e receita · vendas e valor vendido); "Importando o histórico" enquanto a fonte faz a primeira sincronização; "Precisa de …" com "Conecte em Integrações" quando falta (Google Ads segue "O conector chega em breve"). As peças usam o mesmo spec, com métricas e dimensões da fonte (canal, campanha UTM, consulta, página, produto, etapa); o rodapé da peça diz a fonte. O criar por prompt segue só com a Meta Ads e leva ao pronto quando o pedido é de outra fonte; o link público de dashboard com peça de fonte nova responde `link_sem_fonte` ("O link público mostra só a Meta Ads…").
  Why: os prontos já diziam o que iam mostrar; com o conector, a lacuna vira número.
  Impacts: `server/dashboards/fontes.ts` · `server/dashboards/predefinidos.ts` · `server/rotas/dashboards.ts` · `src/lib/conta/dashboards.ts` · `src/features/dashboards/*`

---

- 2026-10-20 — **Conversa na lista, favoritos e galeria (PD-145)**
- 2026-10-21 — **O pronto Criativos mostra os criativos (PD-160)**: a peça "Os criativos do período" em cartões com a miniatura, e "CTR mais baixo" vira ranking com a miniatura de cada anúncio; toda peça por anúncio (tabela, ranking, cartões, dispersão) leva a miniatura, ou o quadro neutro com o formato. A conversa da lista ganha as sugestões em chips abaixo da caixa (PD-161).
  - Status: Accepted
  - Date: 2026-10-20
  - Decision: a lista abre com "O que você quer saber?" (caixa única), a recomendação de prontos enquanto a pessoa escreve (sem IA, no navegador) e os favoritos ao lado (navegador, por empresa); os predefinidos viram "Modelos prontos" em cartões por tema, de 11 para 28 (29 para quem vende), com os visuais novos das peças; a lista em linhas sai. Taxonomia das campanhas no topo (PD-151).
  - Why: pedido da reunião de 19/10 ("o chat aqui e os dashboards do lado", "favoritar", "o que você quer saber? Temos esses três modelos").
  - Impacts: 16.1 · 16.2 · `dashboards-screen.tsx` · `recomendar.ts` · `lib/favoritos.ts` · `taxonomia-dialog.tsx`.

- 2026-10-21 — **Passada visual da lista (PD-170)**
  - Status: Accepted
  - Date: 2026-10-21
  - Decision: "O que você quer saber?" fora de cartão, a caixa na coluna de 720 px como o objeto mais alto; favoritos ao lado numa lista no cartão (a estrela e a seta que anda no hover); modelos prontos em cartões-link (sobem 2 px com a sombra 2 e mostram a seta), com os dois números em Poppins que rolam quando entram na tela, "Precisa de …" com o plugue e a linha "para quem · fontes" embaixo da hairline; a galeria entra em cascata uma vez (trocar o tema não reanima); "Seus dashboards" numa lista no cartão. Largura de tela de dado (`max-w-7xl`).
  - Why: direção visual de 20/10 (› Dashboards) e vídeo dos investidores.
  - Impacts: `dashboards-screen.tsx`.

- 2026-10-21 — **Ciclo de referência (duas rodadas, sem mudar estrutura)**
  - Status: Accepted
  - Date: 2026-10-21
  - Decision: lista: o cartão do modelo pronto leva a variação do período em tag ao lado do rótulo de cada número (a comparação vai uma vez no resumo do cabeçalho, "1–21 out vs período anterior") e a linha "para quem · fontes" perde a hairline e cabe em duas linhas, sem corte. Dashboard (16.1 e o link 16.3): o rótulo, a tag e a comparação da frase do topo quebram juntos; no celular, os dois seletores da visão dividem a linha. Biblioteca de widgets (vale para o chat, o Início, os relatórios e o link): o cabeçalho das colunas de número termina na mesma borda dos números (a seta da ordenação antes do rótulo); os centavos menores não descem a tag da faixa de números; o gráfico por dia mostra a variação do total contra o período anterior ao lado do número do topo (só no repouso, quando a série soma); a dispersão com até 8 pontos escreve o nome de cada ponto; a rosca fica ao lado das partes desde 24rem; "Antes e depois" usa a tag de variação; o ranking não mostra tag de 0%; o cartão de criativo dentro de um widget é superfície muted sem borda (sem cartão dentro de cartão), com raio de 7,2 px (concêntrico ao widget), as métricas em linhas (rótulo à esquerda, valor à direita, sem cortar o rótulo) e, no chat, a miniatura quadrada e até 4 por linha; a prévia do Criar dashboard com o raio concêntrico às peças.
  - Why: ciclo de referência de 21/10 para o vídeo (affectUI: faixa de KPIs com tendência, KPI com gráfico, total e partes; Motion: cartões de criativo; Linear: dispersão; typeUI: números tabulares, menos bordas, raio concêntrico). No chat, o cartão de criativo tinha 260 px de altura, borda dentro do widget e rótulos cortados no celular.
  - Impacts: `dashboards-screen.tsx` · `dashboard-screen.tsx` · `components/topo.tsx` · `components/previa.tsx` · `components/widgets/cartoes.tsx` · `graficos.tsx` · `tabela.tsx` · `scripts/e2e/conta.e2e.mjs` (fotos do ciclo e `E2E_ATE=dashboards`).
- 2026-11-05 — **Google Ads e Shopify nos dashboards (PD-231).** Status: Implementado. A família `anuncios_google` (investimento, impressões, cliques, CTR, conversões, receita, CPA e ROAS no Google, por campanha) e o predefinido "Meta Ads vs Google Ads" com peças (números das duas, investimento por dia de cada uma e as campanhas); a loja lê a Nuvemshop ou a Shopify. O rodapé da peça diz "Google Ads" e "Loja" (dizia "Meta Ads" e "Nuvemshop"), e o filtro de tipo de campanha só vale nas peças da Meta Ads. Sem a conexão, segue "O conector chega em breve".

## SCREEN 17 Áreas em Beta · Análise competitiva · Monitor de GEO · PD-065 · PD-087 (até 16/10: Áreas em breve · PD-044)

> 2026-10-20: a Análise competitiva saiu deste contrato e virou Mercado › Concorrentes (17M · PD-110), com dado real. No mesmo dia o Monitor de GEO também saiu do Beta (17G · PD-117): nenhuma área fica em Beta e este contrato fica como histórico.

> Responsabilidade mudou em 2026-10-16 (PD-087, exceção): as duas áreas deixam de ser "em breve" e abrem em **Beta**, com dados de exemplo rotulados, para a pessoa conhecer o que vem. São as únicas telas do produto com dado de exemplo. O desenho "em breve" (Planejado · Enquanto isso) ficou na história do Decision log.

Purpose: mostrar como a área vai ser, com dados de exemplo rotulados, sem misturar exemplo com o dado da empresa nem gastar crédito.
Entry: menu (Análise competitiva · Monitor de GEO, com "beta" no lugar do "em breve") · paleta (com "beta").
Context: nenhum dado da empresa. Perguntar à IA abre com "Área em Beta com dados de exemplo; nada nela é da empresa aberta"; os números e alertas de exemplo não vão para a IA.
User sees: h1 e subtítulo · **faixa Beta** no topo, antes de qualquer número ("Beta · dados de exemplo para você conhecer a área." e "O monitoramento da sua marca ainda não está ligado.") · o conteúdo da área com "Sua marca" e as fictícias "Marca A", "Marca B" e "Marca C":
- **Análise competitiva** (`/competitors`): "Sua marca e 3 concorrentes · Meta Ads e Google Ads" · Por concorrente (anúncios ativos, novos em 7 dias, no ar há, formato que mais usa) · Biblioteca de anúncios (filtros Marca, Plataforma, Formato) · Mensagens e ofertas · Você e os concorrentes · Alertas (texto e quando, sem botão).
- **Monitor de GEO** (`/geo`): "{N} consultas em {M} IAs · Sua marca e 3 concorrentes" · Presença · Posição média · Participação · Fontes citadas · Consultas monitoradas e a resposta de cada IA · Evolução · Fontes que as IAs citam · Recomendações, com "Para uma pauta com os dados da sua empresa, use o Planejador de conteúdo." e Abrir no Marketing OS.
Primary actions: explorar o exemplo (filtros, abas, consulta).
Secondary actions: Abrir no Marketing OS (Monitor de GEO → Planejador de conteúdo, com os dados da empresa, não os de exemplo).
Output: navegação.
Next: 06 Marketing OS (Planejador de conteúdo).
States: um só (Beta, exemplo fixo em `src/mocks/beta/*`).

```
Análise competitiva
Sua marca e 3 concorrentes · Meta Ads e Google Ads
┌──────────────────────────────────────────────────────────────────────┐
│ Beta · dados de exemplo para você conhecer a área.  O monitoramento  │
│ da sua marca ainda não está ligado.                                  │
└──────────────────────────────────────────────────────────────────────┘
Por concorrente   ┌ Marca A ─────┐ ┌ Marca B ─────┐ ┌ Marca C ─────┐
                  │ ativos · novos│ │ …            │ │ …            │
Biblioteca de anúncios   Marca ▾  Plataforma ▾  Formato ▾   ┌anúncio┐ …
Mensagens e ofertas (tabela)          Você e os concorrentes (tabela)
Alertas   texto · quando              (sem Perguntar à IA)

Monitor de GEO
6 consultas em 4 IAs · Sua marca e 3 concorrentes
[faixa Beta]
Presença     Posição média     Participação     Fontes citadas
Consultas monitoradas × IAs          │ Resposta (abas por IA)
Evolução (gráfico)
Fontes que as IAs citam              │ Recomendações  1. …  2. …  3. …
                                     │ Para uma pauta com os dados da sua
                                     │ empresa, use o Planejador de conteúdo.
                                     │ [Abrir no Marketing OS]
```

Decision log
- 2026-09-23 — Criada com o menu do print (PD-044 · PRD: "recursos ainda não lançados deverão ser identificados como Em breve"). Um componente de domínio (`SoonArea`) para as três; textos do PRD: CRM lê o CRM e não o substitui; Ferramentas = catálogo de ferramentas práticas (campos → resultado); Serviços = agência (execução e implantação) e consultoria (acompanhamento estratégico) do grupo The Growth (PD-045; antes "da Growth Co.") Cada área ganha contrato próprio antes de ser construída.
- 2026-09-23 — Limpeza de slop (PD-046): sai o selo "Em breve" ao lado do título (a frase abre com "Em breve.") e sai a caixa tracejada com rótulos em caixa alta (O QUE VEM · HOJE, USE → títulos de seção **Planejado** · **Enquanto isso**, no canvas); tracejado fica só para lacuna de dado. Frases sem justificativa: CRM "Leads, oportunidades e vendas do seu CRM, por campanha e canal." (sai "não o substitui"), Ferramentas com os exemplos do PRD § 13 (calculadoras, diagnósticos, matrizes, modelos de planejamento), Serviços "Agência e consultoria do grupo The Growth…".
- 2026-09-26 — **Menu da revisão (PD-065)**: as áreas em breve passam a ser **Análise competitiva** (`/competitors`: anúncios e presença dos concorrentes, comparação de investimento estimado e criativos) e **Monitor de GEO** (`/geo`: onde a marca aparece nas respostas de ChatGPT, Gemini, Perplexity e Google com IA, e o que é citado). CRM vira conector (`/crm` → Integrações › CRM), Ferramentas vira categoria de Processos, Serviços vira catálogo (contrato 19).
- 2026-10-16 — **Análise competitiva e Monitor de GEO em Beta, com dados de exemplo rotulados (PD-087, exceção)**
  Status: Implementado
  Date: 2026-10-16
  Decision: as duas áreas saem de "em breve" e mostram como vão ser, com "Sua marca" e concorrentes fictícios "Marca A", "Marca B" e "Marca C" (`src/mocks/beta/concorrentes.ts` e `geo.ts`, os únicos mocks que ficam). A faixa "Beta · dados de exemplo para você conhecer a área." fica no topo (`FaixaBeta`), antes de qualquer número; o menu e a paleta dizem "beta". Nenhuma ação manda dado de exemplo para a IA de verdade: os alertas não têm Perguntar à IA, a recomendação de GEO não vai a um agente (o painel aponta o Planejador de conteúdo, com "Abrir no Marketing OS") e o contexto do Perguntar à IA diz só que a área é de exemplo. O `SoonArea` sai; `soon-area.tsx` guarda só a `FaixaBeta`.
  Why: PD-087 (a única exceção ao fim dos dados de exemplo). Mandar o exemplo à IA gastaria crédito e misturaria marca fictícia com o dado da empresa.
  Impacts: `competitors-screen.tsx` · `geo-screen.tsx` · `components/domain/soon-area.tsx` · `src/mocks/beta/*` · `shell/nav.ts` · `shell/app-sidebar.tsx` · `shell/command-menu.tsx`.
- 2026-10-20 — **Análise competitiva vira Mercado › Concorrentes (PD-103)**
  Status: Implementado
  Date: 2026-10-20
  Decision: o item vira o subitem Concorrentes do grupo Mercado (h1 "Concorrentes", contexto do Perguntar à IA "Concorrentes"); a área segue em Beta até a frente Mercado entregar o dado real. "Abrir no Marketing OS" do Monitor de GEO vira "Abrir nos Agentes".
  Why: pedido da reunião de 19/10 ("inteligência e mercado").
  Impacts: `competitors-screen.tsx` · `geo-screen.tsx` · `shell/nav.ts`.

- 2026-10-20 — **Monitor de GEO sai do Beta (PD-117)**: ganha os contratos 17G (painel) e 17G.1 (perguntas e marcas), com dado real. Este contrato fica só com a Análise competitiva até a frente Mercado.
---

## SCREEN 17M Mercado › Concorrentes · PD-110 a PD-116 (sai do Beta da PD-087)

> Responsabilidade mudou em 2026-10-20 (PD-110): a Análise competitiva em Beta vira Mercado › Concorrentes, com dado real
> e as telas do Ubersuggest. O Monitor de GEO segue no contrato 17 (Beta) até a frente GEO entregar.

Purpose: saber quem disputa o público da empresa, o que anuncia e como está no Google contra ela, e acompanhar.
Entry: menu Mercado › Concorrentes (`/competitors`) · paleta · ferramentas da IA (Perguntar à IA e agentes · PD-116).
Context: empresa aberta; o projeto (o site) e os concorrentes do banco. Perguntar à IA recebe o site, os concorrentes e os números de anúncios.
User sees (abas no topo: Concorrentes · Anúncios · Tráfego · Palavras-chave · Backlinks · Posições · Auditoria do site):
- **Sem projeto:** o painel vazio do Ubersuggest, "Adicione o site e veja quem disputa o seu público", com o campo e os três passos numerados (site · concorrentes · anúncios). "Adicionar site" cria o projeto e abre o fluxo (PD-159).
- **Concorrentes (17M):** o projeto parado numa etapa (as 4 com o estado de cada uma e Continuar) ou, pronto, a etapa pulada com "Fazer agora" · o limite do mês, se acabou · o site no Google numa faixa de 4 números que rolam (tráfego orgânico com o valor, palavras-chave com as novas e as da primeira página, autoridade, backlinks com os domínios), o tráfego por mês e as palavras que mais trazem visita com a barra de proporção · os concorrentes numa tabela densa (ícone do site, nome, domínio e o resumo do dossiê; anúncios ativos com barra, novos em 7 dias, mediana no ar, formato, onde anuncia; sem conta, "Encontrar a conta" na linha; no celular, lista) · os anúncios mais novos no cartão de criativo (sem página confirmada, o vazio leva a confirmar a de cada concorrente) · sem fonte, a Configuração pendente com a prévia em tracejado (PD-176).
- **17.1 Novo projeto** (`/competitors/novo` · PD-159): o site · configuração rápida (para quem é, o que ver primeiro; pulável) · "Gerando o resumo do negócio" com 3 passos de verdade (ler o site, escrever o resumo, encontrar os concorrentes) · 1 Resumo do negócio (cartões com lápis e polegar; a IA lê o site, a pessoa revisa; só o Administrador salva), 2 Sites concorrentes (sugeridos pelas buscas em comum, os 3 primeiros marcados, digitar, CSV; até 10), 3 Prompts de IA (temas e perguntas da IA, pergunta própria, CSV, o limite do espaço; vão para o Monitor de GEO), 4 Palavras-chave (as do site e as dos concorrentes; até 50) · projeto pronto (as 4 etapas com o que entrou, Revisar ou Fazer agora, e o passo que traz os anúncios). Topo: as 4 etapas com o estado, clicáveis. Rodapé ‹ · Pular · "Etapa N de 4" · Continuar. A etapa e o andamento (feita ou pulada) ficam no banco; quem já tem projeto abre onde parou ou no projeto pronto; `?etapa=N` abre uma etapa.
- **17.2 Concorrente** (`/competitors/c/:id`), de cima para baixo: contas que anunciam (PD-190 a PD-192: a Meta primeiro, "Meta (Facebook e Instagram)" com "N de 3 confirmadas"; as confirmadas, de onde vêm os anúncios; sem conta da Meta, a busca já pergunta "Encontrei estas contas que parecem anunciar X. Confere?", com a provável marcada no topo, "pode ser" abaixo, cada uma com a evidência que decide e "Ver na Biblioteca de Anúncios", as fracas recolhidas; "Nenhuma destas?" com colar o link e prévia, ou buscar por outro nome; Google e LinkedIn numa linha cada, com estado e Tentar de novo próprios; Confirmar e Tirar) · anúncios no ar · no Google na faixa de 4 números, na largura toda (sem a DataForSEO, a Configuração pendente em faixa · PD-203) · dossiê pela IA (resumo, público, oferta, diferenciais, temas, tom, brechas; vazio, os campos que vai trazer e Escrever o dossiê) ao lado do blog (5 temas mais novos).
- **17.3 Anúncios** (`/competitors/anuncios`): por concorrente numa tabela (ativos com barra, novos em 7 dias, mediana no ar, formato que mais usa, onde anuncia; "Ver os anúncios" filtra a biblioteca) · biblioteca com filtros Marca, Plataforma, Formato e Incluir encerrados, em grade de cartões de criativo (miniatura 4:5, plataforma e formato sobre ela, marca com ícone, texto, "No ar há N dias" com a barra de duração, onde roda e "Ver na biblioteca de anúncios"); filtro sem resultado com "Limpar os filtros" (PD-178).
- **17.4 Telas do Ubersuggest:** Tráfego (visão geral, palavras-chave, páginas mais visitadas, sites semelhantes) · Palavras-chave (visão geral, ideias em 5 abas, ideias de conteúdo) · Backlinks (visão geral, oportunidades) · Posições (palavras do projeto, posição, variação, histórico, Conferir agora) · Auditoria do site (nota, páginas por status, velocidade no computador e no celular, problemas por gravidade com como resolver, verificações aprovadas, páginas com problema).
Primary actions: começar pelo site · confirmar concorrentes e as contas que anunciam · buscar um domínio ou palavra · acompanhar uma palavra · auditar o site.
Secondary actions: escrever o dossiê de novo · acompanhar o blog · exportar CSV · adicionar como concorrente.
Output: concorrentes, páginas, palavras e acompanhamentos no banco; a consulta paga medida e no cache.
Next: Monitor de GEO (etapa 3) · Tendências · Perguntar à IA.
States: sem projeto · projeto pela metade · etapa pulada · sem fornecedor ("Configuração pendente", por fonte: SEO ou anúncios, com o que fazer enquanto isso) · sem IA (o resumo e os prompts levam a Integrações › Inteligência artificial e seguem à mão) · site que não abre · limite do mês ("Limite do mês atingido") · fonte fora do ar (Tentar de novo) · sem concorrente (Ver os sugeridos) · sem contas confirmadas (Encontrar a conta; no detalhe, a busca já pergunta) · busca da Meta ou do Google fora do ar (Tentar de novo na linha) · link colado que não é de conta (o que colar) · primeira coleta na fila · auditoria rodando (relê a cada 30 s).

```
17.1 Novo projeto (PD-159)
painel vazio ─ Adicionar site ─► configuração rápida ─► gerando o resumo ─► 1 Resumo ─► 2 Sites concorrentes
 [site____][Adicionar site]      Para quem é?          ▮▮▮ Lendo o site     cartões      ☑ 3 marcados, + URL, CSV
 1 site 2 concorrentes 3 anúncios O que ver primeiro?  ✓ 3 páginas lidas   ✎ 👍 👎       3/10 selecionados
                                 (Pular)               ▮▮▮ Resumo          ─► 3 Prompts de IA ─► 4 Palavras-chave
                                                       ▮▮▮ Concorrentes       temas | perguntas   ☑ N/50
                                                       (lido enquanto        2 marcadas/tema
                                                        a pessoa responde)  ─► Projeto pronto: ✓ ✓ – ✓ (Fazer agora)
                                                                               [Ver os concorrentes]
```

```
Concorrentes                                [Adicionar concorrente] [Revisar o projeto]
Concorrentes  Anúncios  Tráfego  Palavras-chave  Backlinks  Posições  Auditoria do site
──────────────────────────────────────────────────────────────────────────────────────
norte.com.br no Google                    Tráfego · Posições (12) · Auditoria do site
┌ números ────────────────┐ ┌ Tráfego orgânico por mês (widget de área) ────────┐
│ tráfego · palavras · ... │ │                                                   │
└──────────────────────────┘ └───────────────────────────────────────────────────┘
┌ Tráfego orgânico │ Palavras-chave ▲38 │ Autoridade │ Backlinks ▲64 ┐  faixa de 4 números que rolam (PD-178)
┌ Tráfego orgânico por mês (área) ──────┐ ┌ Palavras que mais trazem visita ─┐
Concorrentes 4                                                   Ver os anúncios
┌ Concorrente            Anúncios ativos  Novos 7d  No ar  Formato  Onde anuncia ┐
│ ◧ Mare Aria  dominio     ▒▒▒▒ 14            5     23 dias Vídeo   Meta          │
│   resumo do dossiê                                                              │
│ ◧ Onda Curta  Sem conta que anuncia confirmada. Encontrar a conta              │
Anúncios mais novos                                              Ver a biblioteca
┌[Meta] 4:5 ▶┐ ┌criativo┐ ┌criativo┐ ┌criativo┐   No ar há 11 dias ▬▬▬───
Sem fonte: ┌ ▮▮▮ Configuração pendente │ prévia em tracejado (PD-176) ┐
```

Decision log
- 2026-10-20 — **Concorrentes de verdade, como o Ubersuggest (PD-110 a PD-116)**
  Status: Implementado (sem conferir no navegador com dado; aguarda as chaves da DataForSEO e da SearchAPI)
  Date: 2026-10-20
  Decision: as abas do Mercado ficam dentro de Concorrentes (o menu só tem Concorrentes e Tendências). A comparação lado a lado dos concorrentes no Google não entra no painel, para não pagar a visão de 10 domínios a cada abertura: o SEO de cada um fica no detalhe e nas telas de Tráfego e Backlinks com `?dominio=`. O cartão de anúncio é de domínio (o widget de criativo da biblioteca é de métrica da conta e não leva texto nem link externo). Sites semelhantes vira aba de Tráfego (no Ubersuggest só existe na etapa 2).
  Why: pedido do Arthur ("copiar o Ubersuggest 100%"), a reunião de 19/10 e o custo (PD-115).
  Impacts: `features/competitors/*` · `lib/conta/mercado.ts` · `server/rotas/mercado.ts`.
- 2026-10-20 — **Onboard e delight: o Novo projeto como o do Ubersuggest (PD-159)**
  Status: Implementado (conferido no e2e, sem DataForSEO e SearchAPI: os passos e as etapas aparecem com "Configuração pendente")
  Date: 2026-10-20
  Decision: o painel vazio vira o "Adicione seu domínio" do Ubersuggest e cria o projeto direto (sem pedir o site duas vezes). Entram a configuração rápida (2 perguntas puláveis), os 3 passos de verdade do "Gerando o resumo do negócio" (a leitura e os concorrentes começam quando o site entra), o resumo em cartões com lápis e polegar, os 3 concorrentes mais parecidos já marcados, a etapa 3 dentro do fluxo (temas e perguntas, 2 marcadas por tema) e o projeto pronto com o estado de cada etapa. Tese do delight: a pessoa vê o próprio mercado sendo montado à frente dela, passo a passo e de verdade; os momentos são as barras que sobem da marca enquanto um passo anda (azul, o "agora"), os concorrentes e as perguntas entrando em sequência curta (40 ms por linha, até 10) e as barras subindo uma vez no projeto pronto, tudo parado com movimento reduzido. Título da etapa no centro, como o Ubersuggest, sem o selo com a marca acima (seria rótulo acima de título, PD-046): o domínio fica no caminho.
  Why: pedido do Arthur ("Usa onboard e delight nos competidores. Era pra fazer igual Ubersuggest"); o "aha" é ver os concorrentes e os anúncios deles, então o fluxo adianta a busca, não trava em etapa e termina no passo que traz os anúncios.
  Impacts: `features/competitors/novo-projeto-screen.tsx` · `features/competitors/etapas-do-projeto.tsx` · `features/competitors/competitors-screen.tsx` · `features/competitors/componentes.tsx` (`BarrasQueSobem`) · `features/competitors/concorrente-screen.tsx` (`#paginas`) · `lib/conta/mercado.ts` · `lib/conta/dossie.ts` · `server/rotas/mercado.ts` · `server/rotas/dossie.ts` · `styles/globals.css` · migration `20261020190000_mercado_andamento_do_projeto.sql`.
- 2026-10-21 — **Passada visual para o vídeo: faixa de números, tabela de concorrentes, anúncios como criativo e Configuração pendente com prévia (PD-176 · PD-177 · PD-178)**
  Status: Implementado (conferido no navegador com a API de mentira, com dado e sem fonte, em 1440 e 390 px, e no e2e)
  Date: 2026-10-21
  Decision: o painel abre com a faixa de 4 números que rolam e o tráfego por mês ao lado das palavras que mais trazem visita; os concorrentes viram tabela densa com o ícone do site; o anúncio usa a miniatura 4:5 da biblioteca e a barra de há quanto tempo está no ar; sem a DataForSEO ou a SearchAPI, a Configuração pendente mostra o que vai aparecer em tracejado e a ação do agora. Tabelas no modo análise (cabeçalho de 32 em muted, linhas de 36, número à direita com a barra azul a 10% atrás). Tons pelos tokens da PD-162 (`good`, `warn`, `bad`), sem emerald e amber soltos.
  Why: briefing da passada visual de 21/10 e direção visual › 5 (Mercado).
  Impacts: `features/competitors/*` (novos: `configuracao-pendente.tsx`, `favicon.tsx`, `dias-no-ar.ts`, `estilo.ts`).
- 2026-10-21 — **Contas que anunciam: a Meta primeiro, ranqueada, sempre pergunta, colar o link (PD-190 · PD-191 · PD-192)**
  Status: Implementado (conferido no e2e com a SearchAPI de mentira, em 1440 e 390 px; sem conferir com a SearchAPI de verdade)
  Date: 2026-10-21
  Decision: "Páginas que anunciam" vira "Contas que anunciam" no detalhe do concorrente (17.2), no painel e na biblioteca, e sobe para o topo do detalhe, seguida dos anúncios no ar (o dossiê, o Google e o blog vêm depois): é o que a pessoa vem buscar. A Meta é o primeiro bloco, com o nome explícito e a contagem; Google e LinkedIn uma linha cada. Sem conta da Meta confirmada, a busca abre sozinha e pergunta; nada confirma sozinho. A provável fica numa faixa azul clara no topo com o rótulo "Provável" e o Confirmar primário; "pode ser" logo abaixo com o Confirmar em contorno; as fracas recolhidas em "Ver N com nome parecido, sem anúncio no Brasil" (abertas quando não há outra). Cada linha mostra a evidência que decide em tinta, as outras e o detalhe em cinza e "Ver na Biblioteca de Anúncios" à vista. "Nenhuma destas?" num poço: colar o link ("Ver a conta" → prévia com nome, foto, ID e anúncios ativos no Brasil, "Confirmar esta conta" ou "Cancelar") e buscar por outro nome, com a dica do fundador como texto fixo. Confirmar e Tirar levam o nome da conta no `aria-label`. "Tirar" segue sem confirmação (a conta volta pela busca em um clique).
  Why: pedido do Arthur de 21/10 e a crítica de 21/10 (14/40).
  Impacts: `features/competitors/contas-que-anunciam.tsx` (novo) · `features/competitors/concorrente-screen.tsx` · `features/competitors/competitors-screen.tsx` · `features/competitors/anuncios-screen.tsx` · `features/competitors/novo-projeto-screen.tsx` · `lib/conta/mercado.ts` · `server/mercado/paginas.ts` (novo) · `server/mercado/anuncios.ts` · `server/rotas/mercado.ts` · `server/ambiente.ts` (`SEARCHAPI_URL`) · `scripts/e2e/searchapi-falsa.mjs`.

```
Contas que anunciam                                                   [Fechar a busca]
Os anúncios de Wonderful vêm das contas confirmadas aqui, coletados todo dia.
Meta (Facebook e Instagram)                                         1 de 3 confirmadas
  Loja W Oficial      Coletada em 21 out · Ver na Biblioteca de Anúncios        Tirar
  ────────────────────────────────────────────────────────────────────────────────
  Encontrei estas contas que parecem anunciar Wonderful. Confere?
  ┌ (o) Loja W Oficial  Provável                                     [Confirmar] ┐
  │     14 anúncios ativos no Brasil, o link vai para wonderful.com.br            │
  │     Compras e varejo · 12.840 curtidas · @lojaw                               │
  │     Ver na Biblioteca de Anúncios                                             │
  └───────────────────────────────────────────────────────────────────────────────┘
    (o) Wonderful Brasil  Pode ser                                   [Confirmar]
        3 anúncios ativos no Brasil. Nome parecido
  ▾ Ver 6 com nome parecido, sem anúncio no Brasil
  ┌ Nenhuma destas? ──────────────────────────────────────────────────────────────┐
  │ Cole o link da Biblioteca de Anúncios ou da página  [______________][Ver a conta]│
  │ Ou busque por outro nome                            [______________][Buscar]   │
  └───────────────────────────────────────────────────────────────────────────────┘
Google (Central de Transparência)                                   0 de 3 confirmadas
  A Central de Transparência não respondeu agora.  [Tentar de novo]
LinkedIn (Biblioteca de anúncios)                                   0 de 3 confirmadas
  Nenhuma conta com anúncios no último ano para Wonderful.
```

- 2026-10-21 — **Ciclo de referência do concorrente: o Google em faixa, o dossiê ao lado do blog, sinal de status nas contas (PD-203)**
  Status: Implementado (conferido no e2e e nas fotos do ciclo, sem a DataForSEO e com o dado dela simulado no navegador, em 1440 e 390 px)
  Date: 2026-10-21
  Decision: no detalhe do concorrente (17.2), "No Google" sai do cartão estreito ao lado do dossiê e vira seção na largura toda, na geometria da faixa de 4 números do painel (`FaixaDoSite`, a mesma do site da empresa); sem a DataForSEO, a Configuração pendente usa a forma `faixa` (uma linha: as barras, o título, a frase e os 4 rótulos com o tracejado), sem o gráfico espremido e sem cartão dentro de cartão. Embaixo, o dossiê vazio ao lado do blog, cada um na altura do que tem: o dossiê vazio mostra o que vai trazer (os 7 campos em tags) e a ação, e escrevendo, as barras que sobem com a fase; escrito, ele ocupa a largura toda em duas colunas (resumo, público, oferta e tom; diferenciais, temas e brechas) e o blog vem embaixo. Os números dos anúncios no ar usam a mesma faixa; o cabeçalho leva o ícone do site e quantos anúncios estão no ar; as contas confirmadas ganham o sinal de status (ícone e palavra: coletada, falhou, na fila) e "Confirmada" vira o sinal verde. No painel, a primeira coluna da tabela de concorrentes deixa de ser espremida pela linha "Sem conta que anuncia confirmada". No celular, os anúncios viram uma fileira que rola de lado.
  Why: o print de 1440 do Arthur (cartão "No Google" quebrado, dossiê vazio em meia tela branca, área de baixo desbalanceada) e as referências Ubersuggest (visão geral), Foreplay (anúncios do concorrente), TypeUI e Vercel Geist (estado vazio, sinal de status).
  Impacts: `features/competitors/concorrente-screen.tsx` · `features/competitors/componentes.tsx` (`FaixaDoSite`, `forma` no `EstadoDaConsulta`) · `features/competitors/configuracao-pendente.tsx` (`forma="faixa"`) · `features/competitors/cartao-de-anuncio.tsx` · `features/competitors/contas-que-anunciam.tsx` · `features/competitors/competitors-screen.tsx` · `features/competitors/estilo.ts` · `scripts/e2e/conta.e2e.mjs` (foto `17-concorrente-detalhe`).

```
17.2 Concorrente (ciclo de 21/10)
Concorrentes / Concorrente E2e
Concorrente E2e                                               [Renomear] Remover
◧ concorrente-e2e.com.br · 4 anúncios no ar
┌ Contas que anunciam ─────────────────────────────────────────────────────────┐
│ Meta: Verão Store  ✓ Coletada em 21 out · Ver na Biblioteca          Tirar   │
Anúncios no ar                                                  Ver na biblioteca
┌ Ativos 4 │ Novos em 7 dias 4 │ No ar há 4 dias │ Imagem ┐  (faixa de números)
[criativo] [criativo] [criativo] [criativo]
No Google (estimativa do mês)                 Tráfego · Palavras-chave · Backlinks
┌ ▮▮▮ Configuração pendente │ Tráfego ┄┄ │ Palavras ┄┄ │ Autoridade ┄┄ │ Backlinks ┄┄ ┐
┌ Dossiê ─────────────────────────────┐ ┌ Blog ───────────────────────┐
│ Resumo Público Oferta … (tags)      │ │ Endereço do blog [____][Acompanhar] │
│ [Escrever o dossiê]                 │ └─────────────────────────────┘
└─────────────────────────────────────┘
```
- 2026-10-22 — **Os erros da fonte com o motivo certo (PD-214).** Status: Implementado. `fornecedor_sem_saldo` ("Fonte sem saldo": a conta da plataforma na DataForSEO, ou na SearchAPI, ficou sem saldo), `fornecedor_nao_verificado` ("Fonte aguardando verificação": a DataForSEO só libera as consultas depois que a conta da plataforma é verificada) e `fornecedor_recusou` ("Fonte recusou o acesso"), cada um com "Avise a equipe da The Growth." e sem Tentar de novo. Antes, conta não verificada e senha recusada apareciam como "A fonte de dados não respondeu agora" ou "Fonte sem saldo". Vale também para Tendências (18).
- 2026-10-23 — **Auditoria da F5 com dado real (L-028 · L-029).** Status: Implementado. Decidido por Claude: anúncio sem data de início (o LinkedIn não diz) não conta em "Novos em 7 dias" nem na mediana no ar, vem depois dos que têm data em "mais novos" e o cartão diz "No ar · vista desde {dia}" sem a barra de duração; a IA recebe a data em que foi visto à parte do início. A busca sem resultado da SearchAPI ("didn't return any results") é resposta vazia, não fonte fora do ar: o Google tenta pelo nome e diz "Nenhum anunciante encontrado"; a busca vazia não entra no custo. Why: na Suri, 26 "novos" eram 12 da Meta e 14 do LinkedIn vistos pela primeira vez no dia; o Google do Wonderful dizia "não respondeu" em toda busca.

---

## SCREEN 18 Mercado › Tendências · PD-114

Purpose: ver o que o mercado busca agora e o que muda nos sites, perfis e notícias que importam.
Entry: menu Mercado › Tendências (`/trends`) · paleta.
Context: empresa aberta; termos e monitorados do banco.
User sees: h1 "Tendências" e "Google Brasil · {período}" · termos monitorados (até 20; até 4 no gráfico) · Interesse ao longo do tempo (widget de linha, 30 dias · 90 dias · 12 meses · 5 anos) com a média de cada termo · "Quem pesquisa isso também pesquisa" (buscas e assuntos relacionados, principais e em alta, com Monitorar) · Monitorados: Sites · Perfis · Notícias (estado, o que foi lido, Verificar agora, Remover com Desfazer).
Primary actions: cadastrar termo · monitorar site, perfil ou notícia.
Secondary actions: trocar o período e o termo em foco · Verificar agora (a cada 10 min).
Output: termos e acompanhamentos no banco.
Next: Concorrentes · Palavras-chave (17.4).
States: sem termos (lacuna com o campo) · sem DataForSEO (gráfico e relacionados em "Configuração pendente"; o cadastro funciona) · monitorado lendo pela primeira vez · perfil que bloqueia a leitura (o texto da falha).

Decision log
- 2026-10-20 — Criada com o menu do The Growth OS (PD-103) como "em breve", sem dado de exemplo (era o contrato 17.1 da frente Fundação); a frente Mercado trocou o conteúdo pelo Google Trends e tirou o "em breve" (PD-114, abaixo).
- 2026-10-20 — **Tendências na própria tela (PD-114)**
  Status: Implementado
  Date: 2026-10-20
  Decision: a lista de termos, sites, perfis e notícias fica em /trends, não em Configurações.
  Why: quem monitora vê e muda no mesmo lugar.
  Impacts: `features/trends/trends-screen.tsx`.
- 2026-10-21 — **Passada visual: período segmentado, a cor do termo e a prévia sem fonte (PD-176 · PD-178)**
  Status: Implementado (conferido no navegador com a API de mentira, com dado e sem fonte, e no e2e)
  Date: 2026-10-21
  Decision: o período vira controle segmentado com o fundo que desliza (mola de 0,25 s); o termo marcado leva o ponto na cor da linha dele, que se repete na média do período (o número rola); principais com a barra de proporção e "Em alta" como tag de tom bom (nas buscas e nos assuntos que também sobem); sem a DataForSEO, a Configuração pendente desenha as linhas em tracejado com os termos marcados da empresa.
  Why: briefing da passada visual de 21/10 e direção visual › 5 (Tendências: "consultas em alta com tag").
  Impacts: `features/trends/trends-screen.tsx`.
- 2026-10-22 — Os erros da fonte com o motivo certo, como em 17M (PD-214).
- 2026-10-23 — **A média e a semana parcial (L-030).** Status: Implementado. Decidido por Claude: a semana (ou o dia) em curso, que a DataForSEO marca como parcial, sai do gráfico e da conta "Do começo ao fim do período" (R-08); a média de cada termo que a API devolve é a dos pontos fechados, porque a DataForSEO devolve a média vazia. Why: conferido na resposta real de 23/10.

- 2026-10-24 — **Gráfico primeiro.** Status: Implementado. Decidida por Claude a partir do critique de 23/10 (21/40; Arthur: "meio complexo de entender"; escolheu "Gráfico primeiro").
  - Decision: o h1 diz o termo do gráfico que mais mudou ("agentes de ia subiu 38% em 12 meses. 3 termos no Google Brasil."); logo abaixo, os termos viram a legenda clicável do gráfico (marcar e desmarcar, até 4) com "Gerenciar termos" à direita, e o gráfico vem em seguida. A lista para remover e o campo de adicionar saem do topo e vão para a gaveta "Gerenciar termos". "Média no período" (o índice de 0 a 100, lido como volume) vira "Do começo ao fim do período": a variação de cada termo, o último quarto do período contra o primeiro. Relacionados e Monitorados seguem abaixo, sem mudança.
  - Why: a tela abria pela configuração (20 chips, campo, instrução) e não respondia "o que está subindo?"; o índice relativo enganava quem não é de SEO.
  - Impacts: `trends-screen.tsx` (`manchete`, `direcao`, `Interesse`, a gaveta).

```
Tendências                                      [30 dias|90 dias|12 meses|5 anos]
agentes de ia subiu 38% em 12 meses. 3 termos no Google Brasil.
[● agentes de ia] [● automação] [○ chatgpt empresas]          [Gerenciar termos]
┌ Interesse ao longo do tempo ──────────────────────┐┌ Do começo ao fim ────────┐
│   (até 4 linhas)                                   ││ ● agentes de ia   ↑ 38%  │
└────────────────────────────────────────────────────┘└──────────────────────────┘
Quem pesquisa isso também pesquisa · Monitorados (como antes)
```

---

## SCREEN 17G Monitor de GEO/AEO · PD-117 · PD-119 · PD-121

> Criada em 2026-10-20 (PD-117): o Monitor de GEO sai do Beta (contrato 17) e passa a ler as respostas reais das IAs. Decidida por Claude, com a reunião de 19/10 ("é o que vira o jogo"; "não existe posição média").

Purpose: mostrar onde a marca da empresa aparece quando alguém pergunta ao ChatGPT, ao Gemini e ao Google com IA, frente aos concorrentes, e o que fazer para aparecer mais.
Entry: menu (Monitor de GEO/AEO, sem "beta") · paleta · etapa 3 do projeto do Mercado.
Context: a empresa aberta; Perguntar à IA recebe a presença, a participação e a presença por IA da última coleta.
User sees: h1 "Monitor de GEO/AEO" e a linha "{N} perguntas em {M} IAs · coleta de {data} · próxima {dia}"; Perguntas e marcas (outline) e Rodar agora (primário, com o motivo quando está bloqueado); o aviso da coleta (Configuração pendente · Coletando, com progresso · a última falhou); o painel da última coleta, com os gráficos pela biblioteca de widgets (PD-104):
- **Presença da marca** (topo, PD-178): a presença em Poppins 40 com a variação em pontos percentuais, "A marca aparece em N de M respostas" e a participação de voz em barra empilhada (você e os concorrentes, o resto em "Outras"); ao lado, **um cartão por IA** com o logotipo (PD-177), a presença, a variação e a barra.
- **Quem aparece** (`barras_horizontais`, %): a sua marca "(você)", os concorrentes e as outras marcas que aparecem em duas respostas ou mais, com "Acompanhar outra marca".
- **Evolução da presença** (`linha`): uma linha por IA, por coleta; com uma coleta só, "A linha aparece a partir da segunda coleta."
- **Por pergunta**: em cada IA, Aparece ✓ · Não aparece – · Sem IA · Falhou, e quem aparece; a célula abre a resposta numa gaveta (marcas citadas, recomendada, tom negativo, o texto com a marca destacada e as fontes). Agrupada por tema; no celular, lista.
- **Fontes que as IAs citam**: site com o ícone, de quem é (seu site, concorrente), respostas com a barra de contagem e a página mais citada.
- **Recomendações**: da IA na coleta (ou pelas regras do monitor, quando a IA não escreveu), com "Abrir o Planejador de conteúdo".
Sem posição média em lugar nenhum (PD-121).
Primary actions: Rodar agora (uma vez a cada 24 h; nunca com coleta aberta).
Secondary actions: Perguntas e marcas (17G.1) · abrir a resposta · Abrir o Planejador de conteúdo.
Output: pedido de coleta (`geo_pedir_rodada`).
Next: 17G.1 Perguntas e marcas · 06 Agentes (Planejador de conteúdo).
States: carregando · falha ("Tentar de novo") · Configuração pendente (sem DataForSEO: monta perguntas, não coleta, nenhum número de exemplo) · sem perguntas ("Comece pelas perguntas" → 17G.1) · sem coleta ("a primeira sai {segunda}") · coletando (progresso, até 1 hora) · com painel · coleta sem resposta.

```
Monitor de GEO/AEO                              [Perguntas e marcas] [Rodar agora]
25 perguntas em 4 IAs · coleta de 19 out · próxima segunda, 26 out
┌ Coletando as respostas das IAs ───────── 34 de 100 respostas ┐ (só com coleta aberta)
┌ Como sua marca aparece · Presença +4 p.p. vs coleta anterior ─────────────────┐
│ Presença 32%   Participação 18%   Fontes citadas 34   Seu site como fonte 3   │
└───────────────────────────────────────────────────────────────────────────────┘
┌ Presença por IA ───────────┐ ┌ Quem aparece ────────────────────────────┐
│ ChatGPT         ████ 40%   │ │ Norte (você)         ███ 32%            │
│ Gemini          ██   20%   │ │ Rival                █████ 48%          │
│ Visão geral…    ███  30%   │ │ Loja X · não acomp.  ██ 16%             │
└────────────────────────────┘ └──────────────────────────────────────────┘
┌ Evolução da presença (linha por IA, por coleta) ──────────────────────────────┐
┌ Por pergunta ───────────────────────────────────────────────────────────────┐
│ Pergunta            ChatGPT   Gemini   Visão geral   Modo IA   Quem aparece │
│ Qual a melhor…      ✓ Aparece – Não     Sem IA       ✓         Rival, X     │
└─────────────────────────────────────────────── célula → gaveta da resposta ┘
┌ Fontes que as IAs citam (tabela) ──────────┐ ┌ Recomendações ───────────┐
└────────────────────────────────────────────┘ └──────────────────────────┘
```

Decision log
- 2026-10-20 — **Criada (PD-117 · PD-119 · PD-121)**
  Status: Implementado
  Date: 2026-10-20
  Decision: dados reais da DataForSEO, uma coleta semanal e o Rodar agora; métricas sem posição média; gráficos pela biblioteca de widgets; a variação da presença em pontos percentuais (a da biblioteca é relativa). Sem custo na tela (créditos saíram do produto).
  Why: reunião de 19/10 e plano da frente GEO.
  Impacts: `features/geo/geo-screen.tsx` · `features/geo/widgets.ts` · `lib/conta/geo.ts` · `server/rotas/geo.ts` · `server/geo/*`.
- 2026-10-21 — **Passada visual: presença no topo, IAs com logotipo, ✓ por pergunta e Configuração pendente com as perguntas da primeira coleta (PD-176 · PD-177 · PD-178)**
  Status: Implementado (conferido no navegador com a API de mentira, com dado e sem fonte, em 1440 e 390 px, e no e2e)
  Date: 2026-10-21
  Decision: o widget "Como sua marca aparece" sai do topo; no lugar, a presença da marca em Poppins 40 (o número rola) com a variação em p.p. e a participação de voz em barra empilhada que cresce uma vez, e um cartão por IA com o logotipo, a presença, a variação e a barra. Por pergunta: cabeçalho com o logotipo de cada IA, ✓ verde "Aparece" e − "Não aparece", a célula inteira abre a gaveta (a marca destacada em azul claro, fontes com ícone). Quem aparece e Evolução lado a lado; Fontes com ícone, de quem é e a barra de contagem; Recomendações numeradas. Coletando: as barras da marca trabalhando e o progresso. Sem a DataForSEO: a Configuração pendente com cada IA em tracejado e "Perguntas da primeira coleta" (as perguntas ligadas, por tema, com a célula de cada IA tracejada); sem perguntas, "Escolher as perguntas" dentro dela.
  Why: briefing da passada visual de 21/10 e direção visual › 5 (Monitor de GEO), com a tela "Visibilidade em IA" do Ubersuggest.
  Impacts: `features/geo/geo-screen.tsx` · `features/competitors/configuracao-pendente.tsx` · `features/competitors/favicon.tsx`.
- 2026-10-22 — **O motivo da coleta que falhou (PD-214).** Status: Implementado. A rodada que fecha sem nenhuma resposta guarda o motivo quando a DataForSEO recusou pela conta da plataforma (`dataforseo_nao_verificada` · `dataforseo_sem_saldo` · `dataforseo_recusada`), e o aviso diz "A coleta de {dia} não rodou: a DataForSEO, a fonte das respostas, só libera a coleta depois que a conta da plataforma é verificada. Avise a equipe da The Growth." (ou sem saldo, ou acesso recusado), sem mandar tentar de novo. O primeiro recusado para o envio das outras tarefas. A rodada pronta sem painel mostra "A coleta não trouxe respostas" em vez da área em branco.
- 2026-10-22 — **Coleta com dono, sem contradição, e o sino (PD-221 · PD-223) · onda 0**
  Status: Implementado (onda 0)
  Date: 2026-10-22
  Decision: com a DataForSEO parada (401xx, 402xx), a faixa da Configuração pendente (PD-203) "A coleta está parada do nosso lado desde {data}. As {N} perguntas entram assim que ela voltar." no lugar do aviso âmbar; Rodar agora desabilitado com esse motivo. Já houve coleta e não há painel: "Perguntas da próxima coleta" (a tabela com cada IA em tracejado), nunca "Nenhuma coleta ainda". Coleta que falhou por nós: "A coleta de {data} não trouxe respostas. A próxima sai {dia}." Painel com respostas que falharam: "{N} de {M} respostas falharam" na linha do cabeçalho. O Período e a Comparação do cabeçalho global somem em /geo e /geo/perguntas. Coleta pronta avisa no sino (tipo "geo").
  Why: critique de 22/10 (P0: a única coleta da produção falhou com 40104 e a tela culpava ninguém, se contradizia e oferecia Rodar agora).
  Impacts: `features/geo/geo-screen.tsx` · `components/shell/app-header.tsx` · `server/geo/coleta.ts` · `server/rotas/geo.ts` · migration `20261022210000_geo_onda_0.sql`.
- 2026-10-22 — **A área vira quatro abas (PD-220) · onda 1**
  Status: Implementado (onda 1: Visão geral, Perguntas e Ações; a aba Fontes é da onda 2 e, até lá, as fontes citadas ficam no fim da Visão geral; conferido no e2e com a semente `scripts/e2e/geo-semente.sql`)
  Date: 2026-10-22
  Decision: este contrato passa a ser a aba Visão geral da área (17G.2 a 17G.5 são as outras partes). Cabeçalho comum às abas: trilha "Monitor de GEO/AEO", h1 "Sua marca nas respostas das IAs", a linha "{N} perguntas em {M} IAs · {K} concorrentes · próxima {dia}", abas Visão geral · Perguntas · Fontes · Ações {n abertas}, e à direita "Coleta de {data} ▾" (as últimas 12), Configurar (gaveta: Sua marca, Concorrentes, IAs, Agenda) e Rodar agora. Visão geral: Presença (com "em N de M respostas"), Participação (com "{posição}ª de {K} marcas" e a barra), Seu site como fonte (respostas e o concorrente mais citado); "O que mudou desde {coleta anterior}" (entrou, saiu, concorrente entrou, fato errado na onda 2, cada linha leva à pergunta); "Faça esta semana" (as 3 ações abertas de maior oportunidade, com Fazer com agente); presença por IA em linha com a evolução e as ações feitas marcadas no gráfico. Sem pergunta: 17G.5. "Por pergunta", "Quem aparece", "Fontes" e "Recomendações" saem daqui para as abas.
  Why: critique de 22/10 e pesquisa `referencias/geo-aeo.md`.
  Impacts: `features/geo/*` · `server/geo/metricas.ts` (o que mudou) · `server/rotas/geo.ts` (coleta escolhida).
- 2026-10-23 — **Ações feitas no gráfico e o eixo até 100%.** A evolução da presença marca cada ação feita na primeira coleta depois dela, onde o efeito pode aparecer: linha vertical pontilhada com "1 ação feita" ou "{n} ações feitas" (a feita depois da última coleta espera a próxima); o texto do leitor de tela lista os marcos. O eixo de percentual não passa de 100% quando os valores não passam, e a partir de 10% sai sem casa decimal ("100%", não "100,0%", que não cabia na coluna). Os dois valem para todo gráfico da biblioteca (`marcos` na linha e na área · PD-104).
  Impacts: `features/geo/widgets.ts` · `shared/widgets/esquema.ts` · `shared/widgets/calculos.ts` · `components/widgets/graficos.tsx`.

```
Monitor de GEO/AEO
Sua marca nas respostas das IAs                Coleta de 26 out ▾   [Configurar] [Rodar agora]
10 perguntas em 4 IAs · 3 concorrentes · próxima segunda, 2 nov
[ Visão geral ] [ Perguntas ] [ Fontes ] [ Ações 3 ]
┌ Presença ──────────────┐┌ Participação ─────────────┐┌ Seu site como fonte ─────┐
│ 38%  ▲ 9 p.p.          ││ 22%  2ª de 4 marcas       ││ 3 respostas              │
│ em 15 de 40 respostas  ││ ███▓▓▓▓░░ Rival A 41%     ││ Rival A: 9               │
└────────────────────────┘└───────────────────────────┘└──────────────────────────┘
┌ O que mudou desde 19 out ──────────────┐┌ Faça esta semana ─────────────────────┐
│ + Entrou no ChatGPT em "melhor…"       ││ 1 Página "Você vs Rival A" · alta     │
│ − Saiu do Modo IA em "quanto custa…"   ││   [Fazer com agente]                  │
│ ! Rival A entrou em 3 perguntas        ││ 2 …                  [Todas as ações] │
└────────────────────────────────────────┘└───────────────────────────────────────┘
┌ Presença por IA · evolução com as ações feitas ───────────────────────────────────┐
```

- 2026-10-24 — **A coleta funcionou e a marca não aparece: a manchete diz isso.** Status: Implementado. Decidida por Claude a partir da pergunta do Arthur ("não entendi até agora se tá funcionando").
  - Decision: com a coleta pronta, respostas válidas e a presença em 0%, um cartão acima dos três números: "A coleta funcionou. {marca} ainda não aparece nas respostas.", quantas IAs responderam e quantas vezes, as três marcas mais citadas no lugar (com o número de respostas) e "Ver o que cada IA respondeu", que abre Perguntas no filtro "Onde você não aparece" (`?filtro=sem_voce`). Some quando a marca aparece em pelo menos uma resposta.
  - Why: as duas coletas reais de 23/10 rodaram (100 respostas lidas) e a marca não apareceu em nenhuma; com Presença 0%, Participação vazia e Seu site 0, a tela parecia quebrada. O zero é o resultado, e o que importa é quem está no lugar e por onde começar.
  - Impacts: `geo-screen.tsx` (`AindaNaoAparece`) · `perguntas-screen.tsx` (o filtro pela URL).

```
┌ A coleta funcionou. Escale Biz ainda não aparece nas respostas. ───────────────────┐
│ Em 23 out, 4 IAs responderam 60 vezes às suas perguntas e nenhuma resposta citou   │
│ Escale Biz. No lugar, elas citam ChatGPT (8), OpenAI (7) e Claude (6). É o ponto de │
│ partida: as ações abaixo dizem por onde começar a aparecer.                         │
│ Ver o que cada IA respondeu                                                         │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

---

## SCREEN 17G.1 Perguntas e marcas do Monitor de GEO/AEO · PD-118 · PD-120

> Criada em 2026-10-20 (PD-118), copiando a etapa "Prompts IA para rastrear" do Ubersuggest (notas/f-v4-34-fim.md).

Purpose: escolher o que o monitor pergunta às IAs, quais marcas ele procura nas respostas e onde e quando ele pergunta.
Entry: Monitor de GEO/AEO › Perguntas e marcas · "Comece pelas perguntas" · etapa 3 do projeto do Mercado.
Context: a empresa aberta; o dossiê da empresa (contrato da frente IA, Configurações e MCP) e o site alimentam as sugestões.
User sees: trilha "Monitor de GEO/AEO › Perguntas e marcas", h1 e "O que o monitor pergunta às IAs toda semana, no Brasil e em português."
- **Perguntas**: "{usadas} de {limite} ligadas no espaço de trabalho" (vermelho quando passa); Sugerir temas e perguntas (primário, IA do espaço) · Importar CSV (uma por linha, ou tema e pergunta). À esquerda os **Temas** (salvos, com quantas ligadas; sugeridos, marcados "sugerido"; Sem tema; campo Novo tema, que já pede 5 sugestões). À direita as perguntas do tema: campo "Escreva uma pergunta como o cliente faria", as salvas com o interruptor ligar/desligar e ⋯ (mover de tema, tirar do tema, excluir) e as **Sugestões da IA** com caixa e "Marcar todas"; ⋯ do tema: Renomear, Excluir o tema e as perguntas dele. Com sugestão marcada, a barra "N sugestões marcadas · Desmarcar · Adicionar N"; acima do limite, o alerta "Limite de perguntas excedido" e Adicionar desabilitado.
- **Marcas acompanhadas** (`#marcas`): a sua marca (nome, outros jeitos de escrever, domínios) e até 10 concorrentes, com Editar, Tirar e Adicionar concorrente (diálogo).
- **IAs e agenda**: ChatGPT · Gemini · Visão geral do Google · Modo IA do Google (pelo menos uma) e "Coletar toda segunda-feira às 8h".
Primary actions: adicionar perguntas (sugeridas, próprias, CSV).
Secondary actions: ligar e desligar · mover · excluir · renomear e excluir tema · marcas · IAs e agenda.
Output: perguntas, temas, marcas e o monitor no banco (`geo_*`).
Next: 17G.
States: carregando · falha · sem tema ("Peça à IA ou crie o primeiro") · sugerindo (esqueleto) · sem IA (sugestões desabilitadas, com o caminho de Integrações) · limite excedido.

```
Monitor de GEO/AEO › Perguntas e marcas
Perguntas e marcas
┌ Perguntas ─────────────────────────────── 12 de 25 ligadas no espaço de trabalho ┐
│ [Sugerir mais temas] [Importar CSV]                                               │
│ Temas              │ Perguntas de "Lojas"            [Sugerir 5 perguntas] [⋯]    │
│ > Lojas  3 ligadas │ [Escreva uma pergunta como o cliente faria ] [Adicionar]     │
│   Troca  sugerido  │ (●) Qual a melhor loja de roupas em Porto Alegre?   ⋯       │
│   Sem tema         │ Sugestões da IA                         [ ] Marcar todas    │
│ [Novo tema][Adic.] │ [x] Onde comprar casaco com frete grátis?                   │
│                    │          2 sugestões marcadas [Desmarcar] [Adicionar 2]     │
└───────────────────────────────────────────────────────────────────────────────────┘
┌ Marcas acompanhadas ─ 2 de 10 concorrentes ┐   ┌ IAs e agenda ───────────────────┐
│ Norte  sua marca · norte.com.br   Editar   │   │ [x] ChatGPT [x] Gemini [x] …    │
│ Rival  rival.com.br       Editar  Tirar    │   │ (●) Coletar toda segunda às 8h  │
└────────────────────────────────────────────┘   └─────────────────────────────────┘
```

Decision log
- 2026-10-20 — **Criada (PD-118 · PD-120)**
  Status: Implementado
  Date: 2026-10-20
  Decision: limite de 25 perguntas ligadas por espaço (`planos.geo_perguntas`), lote recusado inteiro quando passa; até 20 temas e 10 concorrentes por empresa; perguntas sem citar a marca da empresa; a marca nasce com o nome e o site da empresa.
  Why: o desenho do Ubersuggest mostrado na reunião e o custo de ≈ US$ 1 por espaço por mês.
  Impacts: `features/geo/perguntas-screen.tsx` · `server/geo/sugestoes.ts` · `supabase/migrations/20261020150300_geo_monitor.sql`.
- 2026-10-22 — **Marcas do dossiê e do Mercado, prontidão, Desfazer e acabamento (PD-222) · onda 0**
  Status: Implementado (onda 0)
  Date: 2026-10-22
  Decision: cabeçalho pelo `CabecalhoDaPagina` com a linha "{N} perguntas ligadas nesta empresa · {K} concorrentes · próxima {dia}"; sem a frase que explica a tela. O contador do painel fala da empresa ("{N} ligadas nesta empresa"); o limite do espaço só aparece com 80% usado ou mais ("cabem mais {X} no plano"). Marcas: os concorrentes do Mercado entram sozinhos, com "do Mercado"; Tirar num concorrente do Mercado diz "Tirar do monitor" e não volta; avisos de prontidão (sem domínio, sem concorrente) e "Usar {nome da empresa}" quando a marca tem outro nome; sem o parágrafo explicativo; apelidos com o exemplo neutro "Ex.: sigla, nome curto". Excluir pergunta, Excluir o tema e Tirar concorrente sem confirmação, com a `StatusNote` e Desfazer por 8 s (DESIGN.md › Row actions); ligar, desligar, IAs e agenda confirmam na `StatusNote`. ⋯ da pergunta: "Mover para…" abre a lista de temas num submenu. O nome do interruptor é a pergunta (o estado vem do `checked`). No celular, escolher o tema rola até as perguntas dele.
  Why: critique de 22/10 (P1: marca "Fronte, sem domínio", "0 de 10 concorrentes", contador do espaço, escrita sem retorno e sem desfazer).
  Impacts: `features/geo/perguntas-screen.tsx` · `lib/conta/geo.ts` · `server/rotas/geo.ts` · migration `20261022210000_geo_onda_0.sql`.
- 2026-10-22 — **Vira a aba Perguntas (PD-220 · PD-227) · ondas 1 e 2**
  Status: Implementado em parte (onda 1: lista com resultado, interruptor, filtros, busca e o detalhe; a gestão de temas, sugestões e CSV fica em "Adicionar e organizar" abaixo da lista; seleção em lote desde 23/10; intenção e demanda na onda 2)
  Date: 2026-10-22
  Decision: mesma rota, dentro da área de quatro abas (cabeçalho do 17G). Uma lista só, agrupada por tema: interruptor · pergunta · intenção (onda 2) · uma célula por IA da coleta escolhida (✓ cita · − não cita · · sem IA · tracejado sem coleta) · "No seu lugar" (até 3 marcas). Barra: Buscar, Tema ▾, filtros "Onde você não aparece {n}" e "Concorrente aparece, você não {n}", + Pergunta, Sugerir. Ordem padrão: concorrente aparece e você não, depois não aparece, depois aparece. Seleção em lote: Ligar, Desligar, Mover para…, Excluir (Desfazer). A linha abre 17G.2. Rodapé: "{N} ligadas nesta empresa" e o limite do plano perto de acabar. Marcas, IAs e agenda saem desta tela para a gaveta Configurar. Onda 2: a coluna Demanda (alta · média · baixa · sem estimativa).
  Why: critique de 22/10 (três painéis iguais, resultado e gestão separados).
  Impacts: `features/geo/perguntas-screen.tsx` · `features/geo/configurar.tsx`.
- 2026-10-23 — **Seleção em lote.** Uma caixa por linha, antes do interruptor, e a do cabeçalho, que marca ou desmarca as visíveis (filtro e busca aplicados), com o estado parcial. A seleção abre, no topo da tabela, a barra "{n} selecionadas" com Ligar, Desligar, Mover para… (os temas e "Sem tema"), Excluir e Limpar seleção; Ligar e Desligar ficam inativos quando já estão todas assim. Cada ação vale para todas de uma vez, avisa na nota do cabeçalho quantas mudaram (e por que alguma não mudou, como o limite do plano) e oferece Desfazer, que volta cada uma ao que era. Sem confirmação, como as ações por linha (DESIGN.md › Row actions).
  Impacts: `features/geo/perguntas-screen.tsx` · e2e 4k.

---

## SCREEN 17G.2 Detalhe da pergunta do GEO · PD-220 · onda 1

> Implementado (onda 1, 2026-10-22), sem o "Ver os sites que citam {concorrente}", que entra com a aba Fontes (onda 2).

Purpose: ler o que cada IA respondeu a uma pergunta, quem aparece no lugar da marca e o que fazer para aparecer.
Entry: linha da aba Perguntas · "O que mudou" da Visão geral · achado do Início.
Context: a empresa aberta e a coleta escolhida; Perguntar à IA recebe a pergunta, onde a marca aparece e quem aparece.
User sees: gaveta larga (página no celular) com a pergunta, a intenção e o interruptor; "Últimas coletas" (uma marca por coleta: ✓ · − · sem coleta); "Você em {a} de {b} IAs · {concorrente} em {c} de {b}"; uma coluna por IA (lista no celular) com ✓/−, a resposta com a marca destacada, as marcas citadas (recomendada, tom negativo) e as fontes; "Para aparecer em {IA}": as ações abertas ligadas à pergunta (Fazer com agente) e "Ver os sites que citam {concorrente}" (→ 17G.3 filtrada).
Primary actions: Fazer com agente.
Secondary actions: ligar e desligar · mover · excluir (Desfazer) · abrir fonte.
States: carregando · resposta que falhou ("Esta IA não respondeu nesta coleta.") · sem IA (o Google não mostrou IA) · sem coleta.
Decision log:
- 2026-10-23 — **Canais à parte (PD-228).** As marcas citadas mostram só quem disputa o cliente; WhatsApp, Instagram, YouTube, Google, ChatGPT e outros meios vão numa linha "Também citados, sem concorrer: …" em texto quieto, abaixo das marcas. "No seu lugar" (17G.1), "As IAs também citam" e a participação (17G) também deixam os canais de fora.

---

## SCREEN 17G.3 Fontes do GEO · PD-226 · onda 2

> Planejado (onda 2).

Purpose: ver em que sites as IAs se baseiam e onde a marca precisa estar.
Entry: aba Fontes · "Ver os sites que citam" do detalhe.
User sees: filtros Tipo ▾ e "Citam concorrentes e não você {n}"; tabela Site (ícone, domínio) · Tipo (Seu site, Concorrente, Imprensa, Avaliações, Marketplace, Fórum e comunidade, Vídeo, Referência, Outro) · Respostas (barra) · Quem aparece · Página mais citada; a linha abre as páginas do site com as perguntas que as citam.
Primary actions: abrir a fonte · Fazer com agente (texto de contato para fonte de terceiros).
States: sem coleta · coleta sem fonte citada.

---

## SCREEN 17G.4 Ações do GEO · PD-224 · onda 1

> Implementado (onda 1, 2026-10-22). Substitui o cartão Recomendações. A ação feita ainda não vira marca no gráfico de evolução (a biblioteca de widgets não tem anotação).

Purpose: a fila do que fazer para aparecer mais, com estado.
Entry: aba Ações · "Faça esta semana" · detalhe da pergunta.
User sees: abas de estado A fazer {n} · Em andamento {n} · Feitas {n} · Descartadas; cada ação com o grupo (Conteúdo do site · Fontes de terceiros · Fato errado · Técnico), a oportunidade (alta · média · baixa), o título, "Porque: {dado}" e as perguntas ligadas; ações Fazer com agente (abre o agente com o contexto e passa a Em andamento) · Marcar como feita · ⋯ Descartar, Voltar para A fazer. Feita mostra quando e por quem.
Output: estado da ação no banco; agente aberto com contexto.
States: sem coleta · sem ação ("Nada a fazer nesta coleta.") · sem IA (ações pela regra, com o caminho de Integrações › Inteligência artificial).

---

## SCREEN 17G.5 Preparar a primeira coleta · PD-220 · PD-222 · onda 1

> Implementado (onda 1, 2026-10-22). No lugar de "Comece pelas perguntas". As perguntas são escolhidas na aba Perguntas; a primeira coleta sai pelo Rodar agora do cabeçalho.

Purpose: deixar o monitor pronto em poucos minutos e começar a primeira coleta na hora.
Entry: a área sem pergunta ligada · etapa 3 do projeto do Mercado.
User sees: h1 da área e "Veja se o ChatGPT, o Gemini e o Google citam a {empresa} quando o cliente pergunta."; três passos com estado: 1 Sua marca (nome e domínio do dossiê, Editar) · 2 Concorrentes (os do Mercado, + outro) · 3 Perguntas (sugeridas por tema e intenção, 10 marcadas com compra primeiro, Revisar); o exemplo de uma resposta em tracejado; "Começar a primeira coleta" (primário) e "A primeira coleta leva até 1 hora. Avisamos no sino quando terminar."
Output: marcas, perguntas e a primeira rodada.
States: sem IA (sem sugestão: pergunta própria e CSV) · fonte parada (PD-221: monta tudo, a coleta espera) · sem dossiê (pede o site para sugerir).

---

## SCREEN 16.1 Dashboard · PD-070

**Vigente desde 2026-10-22 (PD-210)**: "Pedir mudança" vira **Editar** (abre o editor, 16.2); o ⋯ ganha **Duplicar** (todo
dashboard: a cópia "{nome} (cópia)" em Seus dashboards, que abre na hora) e **Versões** (personalizado: as 10 últimas,
com quando foram salvas e quem trocou, e Restaurar, que troca para todos e guarda a de agora). Voltando do editor, a
nota "Alterações salvas. A versão anterior fica em Versões." ou "Dashboard salvo em Seus dashboards.".

**Vigente desde 2026-10-20 (PD-145 · PD-146 · PD-151)** · acrescenta ao que vem abaixo.
User sees (acréscimos): a estrela de favorito antes de Pedir mudança · acima das peças da Meta Ads, a visão desta tela: **Tipo de campanha** (Todos, Captação de leads, Vendas, Mensagens, Tráfego, Engajamento, Reconhecimento, App, Outro: a tag da taxonomia ou o objetivo) e **Janela** ({período do topo}, Últimos 3 dias, Últimos 7 dias), com a frase do recorte ("Só vendas, 17–19 out"); não muda o período do topo nem o dashboard salvo · as peças com os visuais novos (rosca, ranking, combinado, área, funil por etapa, antes e depois, dispersão, cartões com avaliação, tabela de avaliação com a % da verba, média por dia da semana) · no Compartilhar, "Compartilhar com acesso à IA" com o limite de perguntas (10, 20, 50 ou 100) e, nos links ativos, "com IA (N de M perguntas)".

Purpose: um dashboard montado com as peças da biblioteca (predefinido ou personalizado), com o dado da empresa e a fonte de cada peça.
Entry: Dashboards (linha · ⋯ Compartilhar abre com `?compartilhar=1`) · 16.2 (Salvar).
Context: empresa · período e comparação do topo (o dashboard não guarda período). Perguntar à IA abre com "Dashboard {nome}", o período e o resumo de cada peça (ou "Precisa de {fonte}").
User sees: 1 breadcrumb "Dashboards › {nome}" · h1 · "Para quem …" (predefinido) ou "Pedido: “…”" (personalizado) · "{fontes} · {período} · dados até {hora}" · ações **Pedir mudança** · **Compartilhar** (ou "Compartilhado · N") · ⋯ Renomear e Excluir (só no personalizado) · 2 peças calculadas no servidor: números (até 4 métricas, com o Δ da comparação do topo), barras, série por dia, tabela ordenável; cada uma com título e, embaixo, a fonte e o filtro ("Meta Ads · campanhas com “implante” no nome").
Primary actions: ler · compartilhar (link público com período móvel, 16.3).
Secondary actions: pedir mudança (→ 16.2 `?de=`) · renomear · excluir (personalizado).
Output: link de compartilhamento · nova versão ou novo personalizado (pela 16.2).
Next: 16.3 · 16.2.
States: carregando · erro do dado ("Não foi possível ler os números agora." com Tentar de novo) · Meta Ads sem dado ou importando (`LacunaDaFonte` no lugar das peças) · fonte em falha com dado (faixa da fonte acima das peças) · predefinido que precisa de conector (faixa tracejada com o conector que falta e o que vai mostrar, Ver em Integrações) · outra empresa ou excluído ("Dashboard não encontrado").

```
Dashboards › Marketing
Marketing                         [Pedir mudança] [Compartilhado · 1]  [⋯]*
Para quem acompanha a verba da mídia        (personalizado: Pedido: “…”)
Meta Ads · Últimos 30 dias · dados até 14:05 de hoje
┌ Resumo do período ───────────────────────────────────────────────────┐
│ Investimento   Conversões   CPA       ROAS                            │
│ R$ 12,4 mil    310          R$ 40     3,2x                            │
│ +8%            −3%          +11%      −6%        vs período anterior  │
└ Meta Ads ─────────────────────────────────────────────────────────────┘
┌ Investimento por dia (série) ──────┐┌ Conversões por dia (série) ──────┐
└ Meta Ads ──────────────────────────┘└ Meta Ads ─────────────────────────┘
┌ Campanhas (tabela ordenável) ─────────────────────────────────────────┐
└ Meta Ads · campanhas com “implante” no nome ──────────────────────────┘
* ⋯ só no personalizado: Renomear · Excluir
Erro do dado:   Não foi possível ler os números agora. Tentar de novo
Sem conector:   ┆ Precisa de GA4. O conector chega em breve.   [Ver em Integrações] ┆
                ┆ Quando conectar: sessões por canal, …                              ┆

┌ Compartilhar Marketing ─────────────────────────────────── ✕ ┐
│ Quem tiver o link vê o dashboard sem entrar na plataforma,    │
│ só para ler. Os números acompanham cada sincronização.        │
│ Período do link [Últimos 30 dias ▾]            [Criar link]   │
│ [https://…/compartilhado/…                  ] [Copiar]        │
│ Links ativos · 2                                              │
│ Últimos 30 dias · criado por Helena em 14 out     [Revogar]   │
│                                   [Revogar todos] [Fechar]    │
└───────────────────────────────────────────────────────────────┘
```

Decision log
- 2026-09-26 — Criada com a PD-070. Peças: `numeros` · `barras` · `serie` · `tabela` · `divisao` · `funil`, cada uma lendo `mocks/dashboards.ts` (que lê os mesmos seeds de Desempenho, E-commerce, Início e CRM: os números fecham). Sem arrastar nem editar peça: a mudança é pedida à IA.
- 2026-10-16 — **Peças calculadas no servidor, link público com período móvel (PD-087 · PD-091 · PD-095 · PD-096)**
  Status: Implementado
  Date: 2026-10-16
  Decision:
  - O dashboard abre no período e na comparação do topo e não guarda período. Saem `mocks/dashboards.ts`, `widget.tsx` e o compartilhar do navegador (`share.ts`).
  - **Peças** (`components/pecas.tsx`): números (até 4 métricas, com Δ contra a comparação do topo), barras, série por dia (o `chart` do shadcn) e tabela ordenável (TanStack). Saem `divisao` e `funil`. Calculadas no servidor (`POST /dashboards/dados`), com o rodapé da fonte e do filtro ("Meta Ads · campanhas com “implante” no nome"). Erro do dado: "Não foi possível ler os números agora." com Tentar de novo.
  - Cabeçalho: breadcrumb, h1, "Para quem …" (predefinido) ou "Pedido: “…”" (personalizado), e "{fontes} · {período} · dados até {hora}". Ações: **Pedir mudança** (→ 16.2 `?de=`; no personalizado sai uma nova versão, no predefinido sai um personalizado novo) · **Compartilhar** (vira "Compartilhado · N" com links ativos) · ⋯ Renomear e Excluir, só no personalizado. "Enviar como relatório" sai.
  - **Compartilhar** (diálogo): "Quem tiver o link vê o dashboard sem entrar na plataforma, só para ler. Os números acompanham cada sincronização da Meta Ads."; Período do link (últimos 7 dias · últimos 30 dias · este mês · mês anterior) e Criar link; o endereço aparece uma vez, com Copiar; Links ativos com o período, quem criou e quando, Revogar um a um e Revogar todos. `?compartilhar=1` abre o diálogo (é o Compartilhar da lista).
  - **Predefinido sem conector**: faixa tracejada "Precisa de {fonte}. O conector chega em breve." com "Quando conectar: {o que vai mostrar}" e Ver em Integrações, sem peça. Sem dado da Meta Ads, ou importando: a `LacunaDaFonte`. Com dado e a fonte em falha: a faixa da fonte acima das peças.
  - Dashboard de outra empresa ou excluído: "Dashboard não encontrado" e "Ele não existe na {empresa} ou foi excluído." com Ver Dashboards.
  Why: PD-091 (dashboards de verdade e o link vivo que o cliente da agência abre toda semana), PD-095 (dizer o conector que falta, sem "Conectar" de um conector que não existe) e PD-096 (o link atende quem só olha). A revisão mostrou que números e série discordavam com filtro e que o erro do dado não deixava tentar de novo.
  Impacts: `dashboard-screen.tsx` · `components/pecas.tsx` · `components/compartilhar-dialog.tsx` · `components/dialogos.tsx` · `textos.ts` · `lib/conta/dashboards.ts` · `server/dashboards/*` · `POST /api/empresas/:id/dashboards/dados` · `POST` e `DELETE /api/empresas/:id/dashboards/:dash/link`.

---

- 2026-10-20 — **Favorito, visão por tipo e janela, link com IA (PD-145 · PD-146 · PD-151)**
  - Status: Accepted
  - Date: 2026-10-20
  - Decision: estrela no topo; filtro "Tipo de campanha" e janela de 3 ou 7 dias só desta tela (as peças da Meta Ads vão ao servidor com o tipo); o Compartilhar ganha "Compartilhar com acesso à IA" com o limite do link; o link já abre com a leitura do período.
  - Why: requisitos do William (página 6: tipo de campanha, últimos 3 e 7 dias) e reunião de 19/10 (link com análise e chat).
  - Impacts: 16.3 · `dashboard-screen.tsx` · `compartilhar-dialog.tsx` · migrations `…160000_inteligencia_link_com_ia_e_leitor` e `…170000_inteligencia_funil_tipo_e_taxonomia`.

- 2026-10-21 — **Frase de dado, visão que gruda, cascata e a pergunta no pé (PD-170)**
  - Status: Accepted
  - Date: 2026-10-21
  - Decision: embaixo do h1 (com a estrela ao lado), a frase de dado da primeira peça de números, com os números que rolam e a variação que mais pesou ("CPA −11% vs período anterior"); sem peça de números, o "para quem"; depois "para quem · fontes, dados até". Compartilhar é a ação primária; Pedir mudança (ghost) e Enviar como relatório (contorno). Caminho, h1, a frase e as ações pelo `CabecalhoDaPagina` da base; Tipo de campanha e Janela na faixa de abas dele, que gruda ao rolar, com a hairline; a variação da frase em `TagDeVariacao`. Esqueleto na geometria das peças; a grade entra por opacidade quando o dado chega (quem se move é o dado: o gráfico desenha e o número rola, pela biblioteca); trocar o período ou a visão deixa o dado na tela até o novo chegar ("Atualizando os números…"). No pé, "Pergunte sobre este dashboard": a caixa única (720 px, sem anexo) com três perguntas prontas; a pergunta abre o Perguntar à IA numa conversa nova com o contexto das peças.
  - Why: direção visual de 20/10 (› 3.8 e Dashboards: o momento "uau" da frente) e Perplexity Finance (a conversa no pé).
  - Impacts: `dashboard-screen.tsx` · `components/topo.tsx` · `components/pecas.tsx` (esqueleto pelo `WidgetPendente` com `forma`) · `textos.ts`.
- 2026-10-22 — **A caixa do pé sai (PD-208).** Status: Implementado. Perguntar sobre o dashboard é pela bolinha do canto, que abre o painel com o contexto das peças (o período e o resumo de cada uma). Supera a pergunta no pé da PD-170 e o polimento dela abaixo.
- 2026-10-21 — **Polimento final: a caixa do pé, os gráficos que terminam desenhados e as ações da base.** Status: Implementado. A caixa "Pergunte sobre este dashboard" começa a carregar com o dashboard e, enquanto chega, espera na forma dela (papel, texto de ajuda, envio e as três perguntas: `EsqueletoDaCaixa`), não num retângulo cinza. Os gráficos por dia sempre terminam desenhados: passada a janela do desenho, a animação desliga e a linha fica inteira (o Recharts cortava a linha no comprimento antigo quando a largura mudava no meio do desenho, e parava com a aba em segundo plano); trocar o período ou a visão desenha de novo. As ações saem do limite de largura próprio: o `CabecalhoDaPagina` as põe embaixo do resumo no celular, onde ficam a estrela, Compartilhar e o ⋯ (Pedir mudança e Enviar como relatório vão para ele). As sugestões abaixo da caixa quebram a linha em vez de sair cortadas pela borda. A lista de Dashboards usa o mesmo esqueleto da caixa. Why: no print do Marketing, as linhas de Investimento e de resultado por dia apareciam cortadas e o pé, vazio. Impacts: `dashboard-screen.tsx` · `dashboards-screen.tsx` · `components/conversa/esqueleto-da-caixa.tsx` · `components/movimento/desenho-do-grafico.ts` · `components/widgets/graficos.tsx` · `scripts/e2e/conta.e2e.mjs` (as fotos esperam o desenho).

## SCREEN 16.2 Criar dashboard · PD-070 · PD-057 · ADR-001

**Vigente desde 2026-10-22 (PD-210)** · prevalece sobre o que vem abaixo onde divergir: Criar e Editar são o mesmo
editor (`/dashboards/novo` e `/dashboards/:id/editar`; o antigo `?de=` ainda abre). Desde a PD-213, a IA conhece as
métricas suas da empresa e pode pôr uma numa peça (números, barras, tabela ou série), com o nome dela e o filtro dela; a
peça grava a fórmula, e o link público mostra o mesmo número.

```
Dashboards › [Nome do dashboard      ] Editando              [Desfazer] [Cancelar|Descartar] [Salvar]
┌──────────────────────────────────────────────────┬──────────────────────────────┐
│ Com o dado de Este mês, dados até 14:05.          │ Editar com a IA              │
│ ┌ Resumo do período ──── [▮][↑][↓][⅓ ½ 1][✎][🗑]┐ │ ...conversa...               │
│ │ Investimento  Conversões  CPA                  │ │ ✓ No dashboard: 3 peças.     │
│ │ [Investimento] [Conversões] [CPA] ← número     │ │ ┌──────────────────────────┐ │
│ └────────────────────────────────────────────────┘ │ │ Muda só  Resumo › CPA  ✕ │ │
│ ┌ CPA por campanha ┐ ┌ Os criativos ┐             │ │ O que muda no que está…  │ │
│ └──────────────────┘ └──────────────┘             │ │ 📎 🎙                  ↑ │ │
│                                                    │ └──────────────────────────┘ │
└──────────────────────────────────────────────────┴──────────────────────────────┘
Vazio (novo): as barras da marca e "Descreva o dashboard ao lado"; a bandeja com as sugestões.
No celular: o dashboard em cima e a bandeja embaixo.
```

- O nome é editável na barra; num predefinido começa como "{nome} (cópia)" e Salvar cria o dashboard seu (o pronto
  fica igual). No personalizado, Salvar grava a versão nova e a anterior vai para Versões (16.1).
- Clicar numa peça a seleciona (contorno azul; Shift soma outra); nos números, os chips de cada número apontam um só.
  A seleção vai na caixa ("Muda só …") e no pedido: a IA devolve o dashboard inteiro com o id de cada peça e só a
  selecionada muda (a que não voltar sai; as novas entram depois dela).
- À mão, sem a IA: subir, descer, largura (⅓, ½, inteira), renomear e remover (a última peça não sai).
- Nada grava até Salvar. Desfazer volta o último passo, da IA ou da mão (até 30). Cancelar vira Descartar quando mudou.
- A bolinha da IA sai enquanto o editor está aberto: a conversa já está na bandeja (PD-208).
- O pedido da lista (16) sai sozinho no editor novo, com as imagens.

**Vigente desde 2026-10-20 (PD-105 · PD-131 · PD-145 · PD-151)** · prevalece sobre o que vem abaixo onde divergir.
- Sem créditos nem saldo (PD-131): a prévia não custa, nada é cobrado nem bloqueado por saldo.
- O campo é a caixa única (microfone, imagens por clipe, colar ou arrastar). Vindo de 16 (O que você quer saber?), o pedido sai sozinho, uma vez.
- A IA escolhe também o visual de cada peça, as etapas do funil (page view, carrinho, compra, lead, conversa e o custo de cada uma) e o filtro por tipo de campanha.

Purpose: pedir um dashboard em texto (ou com o print de um) e sair com ele pronto, com o dado real da Meta Ads.
Entry: Dashboards › Criar dashboard · Seus dashboards › Pedir mudança · 16.1 › Pedir mudança (`?de=<id>`).
Context: empresa · conexão da Meta Ads · IA do espaço (14.1) · saldo de créditos. Perguntar à IA abre com "Criar dashboard", "Pedido em texto ou print; a IA monta com as peças da biblioteca sobre a Meta Ads", o custo e, em Pedir mudança, o dashboard de origem.
User sees: barra de 48px "Dashboards › Criar dashboard" · conversa que ocupa a página (AI Elements, com a IA do servidor): vazia, h1 "Criar dashboard" (ou "Mudar {nome}"), "Descreva o que quer ver. A IA monta com o dado da Meta Ads e você salva em Seus dashboards." (em Pedir mudança, o pedido atual e "O que muda?"), o campo com clipe e envio ↑, a nota de créditos ("Cada dashboard gerado custa 5 créditos. Saldo: N.") e as sugestões no vocabulário da empresa, cada uma com "5 créditos" · com mensagens: o pedido (com as imagens), a resposta da IA (o que montou e o que ficou de fora), a **prévia** com o dado do período ("Prévia com o dado de {período}"), Nome editável e **Salvar dashboard** ("Salvar alterações" em Pedir mudança de um personalizado), "5 créditos usados" e novas sugestões.
Primary actions: pedir · salvar.
Secondary actions: anexar imagem (até 4) · pedir de novo (gasta de novo) · seguir uma sugestão.
Output: dashboard salvo em Seus dashboards (nova versão, no Pedir mudança de um personalizado) → 16.1.
States: carregando · Meta Ads sem dado ("A IA monta o dashboard com o dado da Meta Ads; ela precisa ter dado antes." e a lacuna) · IA desligada (quem gerencia: "Conecte o OpenRouter para a IA montar dashboards." com Conectar o OpenRouter; os outros, a quem pedir) · falha ao ler a IA ou as fontes ("Não foi possível abrir a criação de dashboards agora." com Tentar de novo) · dashboard de origem que não abre (Ver Dashboards) · a IA pergunta (pedido vago, não gasta) · falta fonte ("… O conector de GA4 chega em breve; nada foi cobrado." com Ver em Integrações) · sem saldo (a IA não roda, nem para perguntar; sugestões desligadas) · saldo acabou na hora (aviso, sem prévia, nada cobrado) · a conta do OpenRouter recusou (chave, saldo, modelo: aviso com o motivo e Abrir Integrações, nada cobrado) · conversa longa ("A conversa ficou longa. Salve o dashboard que gostou e comece outra.").

```
Dashboards › Criar dashboard            (barra de 48px; a conversa é a página)
┌──────────────────────────────────────────────────────────────────────┐
│                          Criar dashboard                              │
│   Descreva o que quer ver. A IA monta com o dado da Meta Ads e você   │
│   salva em Seus dashboards.                                           │
│ ┌──────────────────────────────────────────────────────────────────┐ │
│ │ Ex.: conversões e CPA por campanha, com a evolução por dia       │ │
│ │ 📎                                                           (↑) │ │
│ └──────────────────────────────────────────────────────────────────┘ │
│ Cada dashboard gerado custa 5 créditos. Saldo: 42.                    │
│  Conversões e CPA por campanha, com a evolução por dia    5 créditos │
│  Anúncios com o CTR mais baixo e quanto investem          5 créditos │
└──────────────────────────────────────────────────────────────────────┘
Depois do pedido:
│ (pessoa) leads e CPL das campanhas de implante   [print]              │
│ (IA) o que montou e o que ficou de fora                               │
│ ┌ Prévia com o dado de Últimos 30 dias ───────────────────────────┐  │
│ │ [peças com dado real]                                            │  │
│ │ Nome [Implantes por campanha          ]   [Salvar dashboard]    │  │
│ └──────────────────────────────────────────────────────────────────┘  │
│ 5 créditos usados   [sugestão · 5 créditos] [sugestão · 5 créditos]  │
Estados: sem Meta → lacuna · IA desligada → Conectar o OpenRouter (ou a quem pedir)
         falha ao ler a IA ou as fontes → Tentar de novo · saldo acabou na hora → aviso, sem prévia
```

Decision log
- 2026-09-26 — Criada com a PD-070. A conversa fala com a tela pelo `ScriptedTransport` (`lib/scripted-stream.ts`); o "modelo" é um roteiro que lê o pedido (métricas, dimensão, plataforma, período) e escolhe peças da biblioteca (`features/dashboards/runtime/compose.ts`). Gasta 5 créditos na entrega da prévia (a pergunta de esclarecimento não gasta); salvar não gasta de novo. Carrega sob demanda (rota `lazy`).

- 2026-09-26 — Regras do roteiro: plataforma pelo nome (Meta · Google); assunto por palavra (criativo · produto · orgânico ou canal · CRM, reunião ou venda); "vs", "comparar" ou "por plataforma" separam por plataforma; "série", "mês" ou "evolução" acrescentam a série do mês (sempre das duas plataformas, e o título diz isso). Barras de custo ordenam do menor ao maior; as de volume, do maior ao menor. Pedido sem nada reconhecível pergunta e sugere; pedido de CRM ou loja que a empresa não tem diz o que falta e leva a Integrações, sem gastar.
- 2026-09-29 — **Chat primeiro (PD-076)**: o mesmo desenho da conversa com o agente. A conversa ocupa a página, sem cartão; barra de 48px com "Dashboards › Criar dashboard" (o título é o h1). Vazia: título em Sora 24px, o que a IA faz e como pedir, o campo com o custo e o envio ↑, e as sugestões em linhas abaixo dele. Com mensagens: coluna de 896px (a prévia do dashboard precisa da largura) e campo no pé. As sugestões mostram o preço de uma geração à direita e ficam desligadas sem saldo (PD-061), nas duas posições.
- 2026-10-16 — **A IA do servidor monta com a Meta Ads, cobra antes da prévia (PD-087 · PD-089 · PD-091 · PD-095)**
  Status: Implementado
  Date: 2026-10-16
  Decision:
  - Sai o roteiro (`ScriptedTransport`, `runtime/compose.ts`). A conversa fala com a IA do servidor pelo OpenRouter, com o modelo do espaço (`POST /dashboards/compor`, em stream), com texto e até 4 imagens (PD-089: o print de um dashboard ou relatório).
  - A IA monta com a biblioteca de peças sobre a Meta Ads (ferramenta `montar_dashboard`): números (até 4 métricas), barras (1 métrica), série por dia (até 2 métricas), tabela (até 4 métricas); até 6 peças por pedido (o dashboard aceita até 8); métricas no vocabulário da empresa (PD-048), receita e ROAS só para quem vende, sem frequência nem alcance. Pergunta quando o pedido é vago (`perguntar`) e diz a fonte que falta (`falta_fonte`), sem pedir que a pessoa conecte o que ainda não existe ("… chega em breve; nada foi cobrado.", com Ver em Integrações).
  - **Créditos**: cada prévia custa 5, debitados no servidor antes de ela aparecer; sem o débito (saldo acabou, erro do banco), só o aviso, sem prévia e sem cobrança. Pergunta da IA, falta de fonte e salvar não gastam. Sem saldo para uma geração, a IA não roda, nem para perguntar.
  - A prévia vem com o dado real do período do topo e o nome editável. A conversa não é guardada no banco; só o dashboard salvo fica. A tela manda as últimas 24 mensagens (mais a da última prévia, se ficou para trás); acima de 60 mensagens ou 400 KB, o servidor responde `conversa_longa`.
  - Antes da conversa, a tela confere a IA e a Meta Ads: sem dado da Meta, a lacuna; IA desligada, Conectar o OpenRouter ou a quem pedir; falha ao ler as duas, Tentar de novo.
  Why: PD-091 (criar por prompt com dado real), PD-089 (o print como pedido), PD-095 (nunca "Conectar" de um conector que não existe) e PD-057 (o débito passa ao servidor). Cobrar antes de mostrar evita entregar a prévia e descobrir depois que o saldo acabou; a revisão mostrou que a tela ficava carregando para sempre se a IA ou as fontes não respondiam.
  Impacts: `create-dashboard-screen.tsx` · `components/previa.tsx` · `server/ia/dashboards.ts` · `server/dashboards/pecas.ts` · `POST /api/empresas/:id/dashboards/compor` · `public.cobrar` (`dashboards`) · `lib/conta/dashboards.ts`; saem `runtime/compose.ts` e o `ScriptedTransport` da área.

- 2026-10-16 — **Revisão: o motivo do OpenRouter** (`server/rotas/dashboards.ts`): quando o OpenRouter recusa a chamada pela conta (chave, saldo, modelo), o aviso diz o motivo do 05, com "Nada foi cobrado." e "Abrir Integrações" (→ Integrações › Inteligência artificial), no lugar de "Não consegui montar agora.".

---

- 2026-10-20 — **Caixa única, pedido vindo da lista e visuais (PD-105 · PD-145 · PD-151)**
- 2026-10-21 — **A caixa na coluna de 720 px (PD-161)**, na primeira tela e embaixo da conversa; a prévia do dashboard, que não é leitura, fica na largura dele. Peça por anúncio na prévia com a miniatura (PD-160).
  - Status: Accepted
  - Date: 2026-10-20
  - Decision: o PromptInput próprio vira a caixa única; o pedido escrito na lista abre a conversa e sai sozinho; o catálogo da IA ganha os visuais, as etapas do funil e o filtro por tipo.
  - Why: conversa só pela caixa única (regra 8 do plano de 20/10); a lista é a porta de entrada (PD-145).
  - Impacts: `create-dashboard-screen.tsx` · `server/ia/dashboards.ts`.

- 2026-10-21 — **A prévia monta peça a peça (PD-170)**: enquanto o dado chega, as barras que sobem e "Lendo a Meta Ads para as N peças…" no lugar do texto que pisca; depois as peças entram uma a uma (360 ms, 80 ms entre elas, de 0,98 a 1). "Escolhendo as peças…" com as barras da marca.
  - Status: Accepted
  - Date: 2026-10-21
  - Impacts: `components/previa.tsx` · `create-dashboard-screen.tsx` · `components/pecas.tsx`.

## SCREEN 16.3 Dashboard compartilhado · PD-070

**Vigente desde 2026-10-20 (PD-146)** · acrescenta ao que vem abaixo.
User sees (acréscimos): entre o cabeçalho e as peças, **Leitura do período**: até três frases (os totais, o que mais mudou contra o período anterior, quem puxou o resultado, o melhor dia) e até três destaques, montados no servidor do mesmo dado das peças, sem IA · no link com acesso à IA, **Pergunte sobre este dashboard**: a caixa única com duas perguntas prontas, as trocas (pergunta e resposta) e "N perguntas restantes neste link. A IA responde só com o que o dashboard mostra."
States (acréscimos): perguntas acabaram ("As perguntas deste link acabaram. Peça um link novo a quem compartilhou."; a caixa trava) · muitas perguntas seguidas ("Espere um minuto.") · a IA de quem compartilhou desligada ou sem reserva (o texto dizendo isso) · link revogado no meio da conversa ("Este link não está mais disponível.").

```
[The Growth]
Marketing
Loja Teste · Últimos 30 dias (19 set a 18 out)
┌ Leitura do período ─────────────────────────────────────────────────┐
│ Investimento R$ 1.007, conversões 133 e CPA R$ 7,57 no período.     │
│ CPA −4% contra o período anterior. Prospecção puxou 62% das …       │
│ [CPA −4% vs período anterior] [Prospecção: 62% das conversões]      │
└─────────────────────────────────────────────────────────────────────┘
┌ Pergunte sobre este dashboard ──────────────────────────────────────┐
│ [o que mais mudou no período?]  [qual campanha puxou o resultado?]  │
│ [Ex.: o que mais mudou em marketing?                         🎙 ↑]  │
│              18 perguntas restantes neste link. A IA responde …     │
└─────────────────────────────────────────────────────────────────────┘
(as peças, só leitura)
```

Purpose: quem recebe o link vê o dashboard vivo, só para ler, sem conta (PD-096: é assim que atende quem só olha).
Entry: link `/compartilhado/:token`, criado em 16.1 › Compartilhar.
Context: a empresa, o dashboard e o período móvel vêm do link; nada da shell (sem menu, sem seletor de empresa, sem Perguntar à IA, sem login).
User sees: logotipo The Growth · h1 com o nome do dashboard · "{empresa} · {período do link} ({de} a {até})" · "Meta Ads, dados até {dia}" · as mesmas peças de 16.1, só leitura, com o Δ contra o período anterior · rodapé "Compartilhado por {pessoa} em {data}. Só leitura.". Não mostra o nome da conta de anúncios.
Primary actions: nenhuma (leitura).
Output: nenhum.
States: carregando · link revogado, inválido ou de empresa arquivada (a mesma mensagem: "Este link não está mais disponível." e "Peça um link novo a quem compartilhou o dashboard.") · muitas aberturas seguidas ("Muitas aberturas seguidas." e "Tente de novo em um minuto.") · falha ("Não foi possível abrir agora." e "Tente de novo em instantes.") · sem dado da Meta Ads ainda ("Os números da Meta Ads ainda não chegaram. Volte mais tarde.").

```
                                                (fora da shell, sem login)
┌──────────────────────────────────────────────────────────────────────┐
│ ▮▮▮ The Growth                                                        │
│ Marketing                                                             │
│ Loja Teste · Últimos 30 dias (16 set a 15 out)                        │
│ Meta Ads, dados até 15 out                                            │
├──────────────────────────────────────────────────────────────────────┤
│ [peças de 16.1, só leitura, Δ vs período anterior]                    │
├──────────────────────────────────────────────────────────────────────┤
│ Compartilhado por Helena em 14 out. Só leitura.                       │
└──────────────────────────────────────────────────────────────────────┘
Revogado ou inválido:  Este link não está mais disponível.
                       Peça um link novo a quem compartilhou o dashboard.
```

Decision log
- 2026-09-26 — Criada com a PD-070. O link carrega o dashboard (empresa e peças, codificados no próprio endereço): abre em qualquer navegador sem backend. "Parar de compartilhar" marca o token como encerrado neste navegador; com o backend o encerramento vale para todos.
- 2026-10-16 — **Link público vivo, com período móvel e token revogável (PD-091 · PD-096)**
  Status: Implementado
  Date: 2026-10-16
  Decision:
  - O link deixa de carregar o dashboard no endereço: leva um token, e o banco guarda só o hash dele (`links_de_dashboard`), com o período móvel (últimos 7 dias · últimos 30 dias · este mês · mês anterior), quem criou e quando foi revogado. Um dashboard pode ter vários links, cada um com seu período; excluir o dashboard derruba os links.
  - A página (`GET /api/compartilhado/:token`, sem login, carregada sob demanda) mostra o dashboard **vivo**: as peças de agora, no período móvel do link, contra o período anterior, com "dados até". O dashboard em si não guarda período; a comparação do link é sempre o período anterior.
  - **O link só lê o que as peças mostram**: cada peça faz uma "leitura" (nível e filtro); números e série leem por dia, com o filtro sobre a campanha; barras e tabela leem no próprio nível, com o filtro sobre a própria linha. O banco recusa qualquer leitura fora delas (`dashboard_publico_midia`), dentro da janela do período e da comparação. O link de predefinido guarda as leituras do momento em que foi criado.
  - Sem o nome da conta de anúncios. Revogado, inválido ou de empresa arquivada: a mesma mensagem. Sem cache (`no-store`, revogar vale na hora também para quem já abriu), fora dos buscadores (`noindex`) e com limite de 60 aberturas por minuto por IP.
  Why: PD-091 (o link vivo é o que o cliente da agência abre toda semana sem pedir outro; o retrato do período fica com o Relatório, PD-092) e PD-096 (quem só olha não precisa de conta nem ocupa vaga). A revisão mostrou que o link lia mais do que o dashboard mostrava e expunha o nome da conta.
  Impacts: `shared-dashboard-screen.tsx` · `server/rotas/dashboards.ts` · `server/dashboards/links.ts` · `dashboard_publico` · `dashboard_publico_midia` · `interno.link_valido` · `interno.janela_do_link` · `links_de_dashboard`.
- 2026-10-20 — **Link com o endereço oficial (PD-108)**
  Status: Implementado
  Date: 2026-10-20
  Decision: o link criado sai sempre com o endereço oficial do app (https://os.thegrowthco.com.br em produção, ou o APP_URL), nunca com a origem de onde a pessoa estava; o título da aba diz "· The Growth OS".
  Why: defeito 3 da reunião de 19/10 (o link saiu com projetox-phi.vercel.app).
  Impacts: `compartilhar-dialog.tsx` · `server/ambiente.ts` · `shared-dashboard-screen.tsx`.


---

- 2026-10-20 — **Leitura do período e chat com a IA do dono (PD-146)**
- 2026-10-21 — **Miniaturas no link público (PD-160)**: as peças por anúncio mostram a miniatura sem login (o banco confere o token e se o dashboard lê anúncios); o vídeo não toca para quem não está logado. A conversa de quem recebe em 720 px, com o microfone onde o navegador tem ditado (PD-161).
  - Status: Accepted
  - Date: 2026-10-20
  - Decision: o link abre com a leitura curta (sem IA) e, com acesso à IA, o chat de quem recebe, com a IA do espaço do dono e o limite de perguntas do link, contado no banco antes de a IA responder.
  - Why: "o ideal seria que viesse já uma análisezinha", "um chatzinho para o cara conversar com a IA e entender".
  - Impacts: `shared-dashboard-screen.tsx` · `server/dashboards/leitura.ts` · `server/ia/link-publico.ts` · `dashboard_publico_ia` · `dashboard_publico_perguntar`.

- 2026-10-21 — **A mesma pele do dashboard, a conversa no pé (PD-170)**
  - Status: Accepted
  - Date: 2026-10-21
  - Decision: barra de cima com o logotipo e "Só leitura"; o h1 com a frase de dado (os números rolam); "{empresa} · {período} ({de} a {até})" e "Meta Ads, dados até …"; a leitura do período num cartão com o texto em 15 px e os destaques em tags; as peças; "Pergunte sobre este dashboard" desce para o pé, na coluna de 720 px e fora de cartão, com "Lendo o dashboard…" e as barras enquanto a IA responde; rodapé "Feito com" e o logotipo, e "Compartilhado por … Só leitura.". Link encerrado: as barras em névoa, o título e a frase.
  - Why: direção visual de 20/10 (› Dashboards: "link público com a mesma pele, empresa e período no topo e Feito com The Growth com o logotipo no rodapé"); quem recebe vê primeiro o dashboard e a leitura, e pergunta depois.
  - Impacts: `shared-dashboard-screen.tsx`.
- 2026-10-22 — **A pergunta que falha volta ao saldo (PD-214).** Status: Implementado. O teto de saída da IA do link sobe de 1.200 para 4.000 tokens: o Claude Haiku 5.5 gastava tudo pensando e a resposta voltava vazia ("Não deu para responder agora"), as duas perguntas de 22/10. Quando a IA não responde (vazia, OpenRouter recusou, IA desligada), a API devolve a pergunta ao saldo (`ia_devolver_pergunta_do_link`, só com a chave secreta); quem cancela no meio não recebe de volta. A bolinha da PD-208 substitui a caixa do pé na F1.
- 2026-10-22 — **A conversa pela bolinha (PD-208).** Status: Implementado. A caixa "Pergunte sobre este dashboard" sai do pé: quem recebe o link toca a bolinha do canto ("Perguntar à IA sobre este dashboard") e o painel flutua por cima, com as trocas, as perguntas que restam e Fechar (fechar não perde a conversa). Sem a IA no link, sem bolinha.
- 2026-10-23 — **O balão da IA convida para a conversa.** Status: Implementado. Decidida por Claude, a pedido do Arthur ("ela soltar um balaozinho como se fosse a IA falando"; depois, "a direção da C").
  - Decision: 1,5 s depois de o link abrir (os números já rolaram), um balão sai da bolinha, com a ponta nela, e fala do dado: a métrica que mais mudou contra o período anterior, a mesma do h1 ("Leads com queda de 74% no período", o número na cor do tom), e "Quer que eu explique o que aconteceu?". Tocar no balão abre a conversa com "O que explica a queda de 74% em Leads?" já escrito na caixa; só o Enter envia (Arthur, 23/10: "preenche o composer e só envia com enter"), e aí conta uma pergunta do link. Sem mudança que conte (só investimento, sem peça de números, sem comparação): "Quer entender estes números? Me pergunte o que quiser sobre este dashboard.", e tocar só abre a conversa. O ✕ fecha. Abriu a conversa ou fechou o balão, ele não volta neste navegador (preferência de interface, `convite-da-ia-no-link`). Sem perguntas restantes, sem balão. Só no link: na plataforma a bolinha é do dono, que já conhece a IA e tem o atalho `/`.
  - Why: quem recebe o link não sabe que a bolinha conversa. Um convite genérico se ignora; a IA que já chega dizendo o que mudou mostra que leu o dashboard e deixa a primeira pergunta pronta (/impeccable delight: o encanto vem do dado, sem fingir trabalho).
  - Impacts: `bolinha-da-ia.tsx` (`convite`, `onAceitarConvite`, pronto para outra tela) · `shared-dashboard-screen.tsx` · `scripts/e2e/conta.e2e.mjs`.

```
                         ┌───────────────────────────────┐
                         │ Leads com queda de 74%      ✕ │
                         │ no período                    │
                         │ Quer que eu explique o que    │
                         │ aconteceu?                    │
                         └──────────────────────╲╱───────┘
                                                (▮▮▮)
```

## SCREEN 19 Serviços · PD-073

Purpose: ver os serviços do grupo The Growth e pedir um para a empresa aberta.
Entry: menu · paleta · sino (andamento do pedido).
Context: empresa (os pedidos são dela, no banco). Perguntar à IA abre com "Serviços", quantos há e cada pedido com o andamento.
User sees: título · "Agência e consultoria do grupo The Growth" · filtro Todos · Agência · Consultoria (`?tipo=`) · cartões do catálogo (`src/content/servicos.ts`): nome, o que entrega (3 itens), tipo e formato, "Sob proposta" e **Solicitar** (ou "Pedido em análise" quando a empresa já tem um em análise para ele) · **Seus pedidos · N** com o nome da empresa: serviço, "{pessoa}: {o que precisa}", data e andamento (Em análise · Proposta enviada · Fechado · Cancelado).
Primary actions: Solicitar (diálogo com o nome do serviço como está no catálogo e "Pedido para a {empresa}. A equipe da The Growth responde com uma proposta pelo contato abaixo.": O que você precisa · Melhor contato · Enviar pedido).
Output: pedido no banco e e-mail ao time da The Growth; nota "Pedido registrado: {serviço}. O andamento aparece em Seus pedidos."
States: sem pedidos (a seção some) · já em análise (Solicitar vira "Pedido em análise") · sem "o que precisa" ("Conte em uma frase o que você precisa.") · falha ("Não foi possível carregar os pedidos da {empresa}." com Tentar de novo) · sem empresa ("Abra uma empresa para pedir um serviço: o pedido fica no nome dela.").

```
Serviços                                     Todos · Agência · Consultoria
Agência e consultoria do grupo The Growth
┌ Implantação de CRM ──────────┐┌ Auditoria de contas de mídia ┐┌ Gestão de mídia paga ┐
│ • … • … • …                  ││ …                            ││ …                    │
│ Agência · projeto de 4 semanas││                              ││                      │
│ Sob proposta     [Solicitar] ││ Sob proposta  Pedido em análise│ Sob proposta [Solicitar]│
└──────────────────────────────┘└──────────────────────────────┘└──────────────────────┘
Seus pedidos · 2                                                     Loja Teste
Auditoria de contas de mídia   Helena: o CPA subiu e…    14 out   Em análise
Implantação de CRM             Arthur: implantar o RD…   2 out    Proposta enviada
```

Decision log
- 2026-09-26 — Criada com a PD-073; substitui a área em breve de Serviços (contrato 17). Oito serviços de exemplo (`mocks/services.ts`) até a lista definitiva; pedidos guardados por empresa (PD-036 · PD-042).
- 2026-10-16 — **Catálogo do produto, pedidos no banco com aviso ao time (PD-087 · PD-094)**
  Status: Implementado
  Date: 2026-10-16
  Decision: o catálogo passa a `src/content/servicos.ts` (conteúdo do produto, "Sob proposta"; sai `mocks/services.ts`). "Solicitar" grava o pedido da empresa aberta no banco, um em análise por serviço (`pedir_servico`), e avisa o time da The Growth por e-mail (Resend, quando configurado; sem ele o pedido fica só no banco). O servidor confere o id do serviço no catálogo e tira dele o nome que vai no e-mail; o diálogo mostra o nome como está no catálogo. "Seus pedidos" mostra quem pediu, o que precisa, a data e o andamento; o time muda o andamento no banco (`interno.andar_pedido_de_servico`), e cada mudança avisa quem pediu no sino. A nota do envio passa a "Pedido registrado: {serviço}. O andamento aparece em Seus pedidos.".
  Why: PD-094 (o catálogo já era da The Growth; o pedido precisa chegar a alguém) e PD-087 (pedido no navegador não chegava a ninguém). A revisão mostrou que o nome do serviço no e-mail vinha da tela, sem conferência.
  Impacts: `services-screen.tsx` · `src/content/servicos.ts` · `server/rotas/servicos.ts` · `server/email.ts` (`enviarPedidoDeServico`) · `pedir_servico` · `pedidos_de_servico_da_empresa` · `interno.andar_pedido_de_servico` · `.env.example` (`EMAIL_DOS_PEDIDOS`).
- 2026-10-20 — **Serviços fica oculto (PD-103)**
  Status: Implementado
  Date: 2026-10-20
  Decision: sai do menu, da paleta, do atalho `g s` e do rodapé de Conhecimento; `/services` leva ao Início. A tela e os pedidos seguem no código e no banco.
  Why: pedido da reunião de 19/10.
  Impacts: `app/router.tsx` · `shell/nav.ts` · `shell/shortcuts.ts`.


---

## SCREEN 20 Entrar · PRD § 8 · ADR-002 · PD-079

> **Contas (20 · 20.1 · 20.2 · 20.3)**, validadas em 2026-09-29 (PD-079). Banco e API: `supabase/migrations` e `server/`.

Convenções das telas de conta:
- Fora da shell, como 09.3 e 16.3: sem menu, sem seletor de empresa, sem Perguntar à IA. Na tela larga, duas metades (PD-180): o painel da marca no oceano, com o logotipo e o gráfico que vira a marca (PD-182), e o formulário no papel, numa coluna de 400px com o rodapé dos links **Termos de uso** e **Política de privacidade** (as páginas publicadas no domínio do produto). No celular, só o formulário com o logotipo em cima.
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
Next: `voltar` · 20.3 (convite) · 11 Configuração inicial (sem empresa) · 01 Início. Com empresa, o app abre sem recarregar e o painel vira a barra lateral (PD-183).
States: enviando (o botão mostra as barras da marca trabalhando; "Entrando…" para o leitor de tela) · e-mail ou senha errados → "E-mail ou senha incorretos." (um texto só para os dois) · e-mail não confirmado → "Confirme o e-mail antes de entrar." + **Reenviar e-mail** · muitas tentativas → "Muitas tentativas. Tente de novo em alguns minutos." · sem conexão → "Não foi possível entrar agora. Tente de novo."

```
┌──────────────────────────┬─────────────────────────────────────────┐
│ The Growth ▮▮▮           │                                         │
│ ───────────────────────  │     Entrar no The Growth OS             │
│ ───────────────────────  │                                         │
│ ───────────────────────  │     E-mail                              │
│ ──────────────────── ▮▮  │     [arthur@norte.com                ]  │
│ ─────────────────▮▮─▮▮─  │     Senha                Esqueci a senha│
│ ──────────────╱▮▮─▮▮─▮▮  │     [••••••••                    👁 ]  │
│ ─╲_╱‾╲_╱‾‾╲_╱─▮▮─▮▮─▮▮─  │     [             Entrar             ]  │
│ ═══════════════════════  │     Não tem conta? Criar conta          │
│                          │                                         │
│                          │     Termos de uso  Política de priv.    │
└──────────────────────────┴─────────────────────────────────────────┘
  oceano: a linha se desenha e os três últimos pontos viram as barras (PD-182)
```

Decision log
- 2026-09-29 — Proposta (ADR-002 › fase 1); validada no mesmo dia.
- 2026-09-29 — **Implementada** (`features/conta/*` · `app/conta.tsx` · `lib/conta/*`). Rotas carregam ao abrir; sem banco no deploy, levam ao Início (`app/so-com-login.tsx`). A shell (`app-shell.tsx`) espera o Supabase dizer se há sessão e, sem ela, vai a `/entrar?voltar=`; `voltar` só aceita caminho deste site. Os links do e-mail voltam à origem de quem pediu com o `token_hash`, e a tela confirma com `verifyOtp` (ADR-002 › Q74 A): `/confirmar` não tem tela própria, confirma e segue. "Esqueci a senha" e "Criar conta" levam o e-mail digitado. Reenviar espera 60 s entre envios. **Sair** no cartão do rodapé da barra lateral, com nome e e-mail da conta; o perfil é o da empresa aberta (o do exemplo, num exemplo).
- 2026-10-16 — **Login obrigatório (PD-087)**
  Status: Implementado
  Date: 2026-10-16
  Decision: o protótipo sem login acaba. As rotas de conta abrem sempre (sai `app/so-com-login.tsx`, que as levava ao Início sem banco); qualquer rota da shell sem sessão vai a `/entrar?voltar=`, e um deploy sem as variáveis do banco mostra **Configuração pendente** no lugar do app (Convenções, "Shell com login obrigatório"). Depois de entrar, sem empresa, só `/onboarding` abre. O cartão da pessoa mostra o perfil da empresa aberta, que é sempre real.
  Why: PD-087 (sem empresas de exemplo, não há o que mostrar sem conta).
  Impacts: `app/router.tsx` · `app/conta.tsx` · `app/conta-context.ts` · `components/shell/app-shell.tsx`; sai `app/so-com-login.tsx`.
- 2026-10-20 — **"Entrar no The Growth OS" (PD-103)**: o título da tela diz o nome do produto; o logotipo segue igual.
- 2026-10-21 — **Duas metades: o painel da marca e o formulário (PD-180)**
  Status: Implementado
  Date: 2026-10-21
  Decision: na tela larga (lg), o painel no oceano à esquerda com o logotipo em branco e as três barras do símbolo, grandes, sobre as linhas de grade de um gráfico, crescendo da base uma vez (a maior em ciano); o formulário no papel à direita, em coluna de 24rem, com o rodapé dos termos. No celular, só o formulário com o logotipo em cima. Vale para todas as telas de conta (20 a 20.3) e para Autorizar a IA (21.1).
  Why: é a primeira coisa do vídeo de 21/10; o momento autoral da entrada é a marca (o dado sobe, PD-163).
  Impacts: `features/conta/conta-layout.tsx`.
- 2026-10-21 — **O gráfico vira a marca; entrar sem recarregar; formulário no centro óptico (PD-182 · PD-183)**
  Status: Implementado
  Date: 2026-10-21
  Decision: o painel ganha o momento autoral da PD-182 (a grade atravessa o painel; a linha se desenha da esquerda e os três últimos pontos sobem e viram as barras do símbolo, uma vez por carregamento, e para; reduzido, o quadro final). O formulário fica numa coluna de 400px um pouco acima do centro, com os termos no pé da mesma coluna e alinhados a ela; h1 com mais ar embaixo; campos de 40px e botão primário de 40px; o foco é um anel só (o contorno de 2px deitado sobre a borda e o `shadow-foco`, sem o vão que fazia o anel duplo); o erro fica com a borda vermelha, sem halo, e com o mesmo texto. Entrando, o botão segue azul com as barras da marca trabalhando no lugar de "Entrando…" (que fica para o leitor de tela). Com o login certo e empresa, o app abre sem recarregar: o painel encolhe e vira a barra lateral numa View Transition (PD-183); convite, falha da conta e pessoa sem empresa recarregam como antes. Vale para Criar conta, Recuperar e Nova senha (campos e botão de 40px).
  Why: direção escolhida pelo Arthur para o vídeo de 21/10 ("o gráfico vira a marca", overdrive e delight); o painel tinha um vazio grande, o formulário ficava perdido e os termos não alinhavam com ele.
  Impacts: `features/conta/grafico-da-marca.tsx` · `conta-layout.tsx` · `entrar-screen.tsx` · `entrada-no-app.ts` · `conta-util.ts` · `lib/conta/destino.ts` · `lib/conta/empresa-aberta.ts` · `app/conta.tsx` · `app/agents.tsx` · `styles/globals.css` · e2e (quadros da arte e da transição, movimento reduzido).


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

## SCREEN 21 Conecte a The Growth à sua IA · PD-132

Purpose: ligar o conector MCP da The Growth OS no Claude, no ChatGPT, no Codex ou no Claude Code da pessoa, para ela perguntar sobre os dados com a assinatura dela.
Entry: Integrações › Inteligência artificial (linha Claude e ChatGPT) · Configurações › Espaço de trabalho (Modelo de IA › Usar no Claude ou no ChatGPT). Fora do menu (`/conectar-ia`).
Context: a pessoa (o conector vê as empresas dela). Perguntar à IA recebe "Conecte a sua IA".
User sees: título "Conecte a The Growth à sua IA" e a frase do que é · cartão **Endereço do conector** (`{origem}/api/mcp` + Copiar) · abas **Claude · ChatGPT · Codex · Claude Code** com o passo a passo (Claude e ChatGPT em passos; Codex e Claude Code com os comandos e Copiar) · **O que a IA consegue ler** (Empresas, Dossiê, Resumo do período, Campanhas, Criativos, Achados e metas; "Só leitura…") · **Apps de IA conectados** (quando há: nome, desde quando, Desconectar).
Primary actions: copiar o endereço · seguir o passo a passo no app da IA.
Secondary actions: copiar os comandos · desconectar um app · ir a Integrações › Inteligência artificial (a IA dentro da The Growth).
Output: nenhum aqui; a conexão acontece no app da IA e no consentimento (21.1).
Next: o app da IA → 21.1 → o app da IA.
States: sem servidor OAuth ligado no projeto (a lista de apps conectados não aparece; o resto da página segue) · desconectando ("Desconectando…").

```
Conecte a The Growth à sua IA
Pergunte sobre a mídia, as metas e os achados… com a sua assinatura.
┌ Endereço do conector ─────────────────────────────┐
│ https://os.thegrowthco.com.br/api/mcp    [Copiar] │
└───────────────────────────────────────────────────┘
[Claude] [ChatGPT] [Codex] [Claude Code]
1. Configurações › Conectores › Adicionar conector personalizado
2. Nome The Growth OS · endereço acima   3. Conectar, entrar, Permitir
O que a IA consegue ler · Apps de IA conectados [Desconectar]
```

Decision log
- 2026-10-20 — Criada (PD-132). Marca dos fornecedores só em texto ("funciona com o Claude"), sem logotipo, pelos termos. O passo a passo do ChatGPT diz que os nomes dos menus mudam com as versões.
- 2026-10-21 — **Endereço em destaque, passos numerados e copiar que confirma**
  Status: Implementado
  Date: 2026-10-21
  Decision: o endereço do conector num cartão na elevação 2, com o símbolo da The Growth, "Só leitura, com o seu login da The Growth OS." e o endereço em 14px mono com Copiar (vira ✓ Copiado por 1,4 s); os passos com o número numa etiqueta de 24px; os apps conectados com o ponto verde. Sem logotipo do Claude nem do ChatGPT (termos da Anthropic e da OpenAI, PD-132).
  Why: passada visual de 21/10: o que a pessoa copia é o objeto principal da tela.
  Impacts: `features/conectar-ia/conectar-ia-screen.tsx`.

## SCREEN 21.1 Autorizar a IA · PD-132

Purpose: a pessoa permite ou recusa que o app da IA leia a The Growth OS com a conta dela (consentimento do servidor OAuth do Supabase Auth).
Entry: o app da IA, depois do login, com `?authorization_id=` (o caminho `/autorizar-ia` fica configurado no Supabase). Fora da shell; sem sessão, vai a 20 (`/entrar?voltar=…`) e volta.
Context: a pessoa logada.
User sees: título "Autorizar acesso" · "{app} quer ler os dados da The Growth OS com a sua conta ({e-mail})." · três itens (o que vê; só lê; até quando vale) · endereço do app, quando ele informa.
Primary actions: Permitir (volta ao app da IA com o código).
Secondary actions: Recusar (volta ao app com acesso negado).
Output: a autorização no Supabase Auth.
Next: o app da IA.
States: abrindo ("Abrindo o pedido…") · pedido vencido ou inexistente · já autorizado antes (vai direto ao app) · sem `authorization_id` · login não configurado · falha ao concluir ("Não foi possível concluir agora. Tente de novo.").

Decision log
- 2026-10-20 — Criada (PD-132).

## SCREEN 22 Dados da empresa · PD-212 · PD-213

Purpose: um lugar só para o que as outras telas contam: o resultado (o evento da Meta Ads), as métricas e como cada uma
se calcula, e a taxonomia das campanhas. Metas (Gerenciar métricas), Dashboards (Taxonomia das campanhas) e Contexto da
empresa (Mudar em Dados da empresa) apontam para cá.
Entry: Administração › Dados da empresa (`/data`) · os atalhos acima.
Context: a empresa aberta; o resultado só o Administrador muda; a taxonomia, quem é da empresa (PD-151).
User sees: h1 "Dados da empresa", o resumo do que vale onde e quatro abas (`?aba=`):
- **Resultado e conversões**: "Hoje, o resultado da {empresa} é {conversões|leads|conversas}: {o evento}", se foi
  automático ou à mão; Automático, Vendas, Leads ou Conversas, cada um com o evento que conta; "Salvar o resultado", com
  o aviso de que trocar muda os números de todos os meses e refaz os achados. Membro lê, sem salvar. Embaixo, **Por tipo
  de campanha** (PD-213): a tabela dos oito tipos com o que cada um conta (O da conta, Compra, Lead, Conversa ou Nenhum)
  e "Salvar o resultado por tipo", só para o Administrador.
- **Métricas**: a tabela com o nome no vocabulário, como calcula, se maior ou menor é melhor e onde é usada (Início e
  Desempenho, aceita meta, "uma meta deste mês" com Ver).
- **Taxonomia das campanhas**: a tabela de cada campanha (o nome na Meta, o nome normalizado e o tipo; a opção
  automática, "Pelo nome (…)" ou "Pelo objetivo (…)", volta ao tipo do padrão de nomes ou ao da Meta), "Sugerir com a
  IA" (não grava) e "Salvar a taxonomia".
- **Padrão de nomes** (PD-213): o separador e "O tipo está no {1º…} pedaço", um exemplo com o pedaço em destaque, a
  tabela dos pedaços que as campanhas têm ali (o pedaço, quantas campanhas, o tipo ou "Sem tipo pelo nome") e "{N} de
  {M} campanhas ganham o tipo pelo nome"; "Salvar o padrão" e "Tirar o padrão" só para o Administrador.
States: carregando · falha com Tentar de novo · sem campanha ("A Meta Ads ainda não trouxe campanhas.") · a IA desligada
ou sem resposta na sugestão.

```
Dados da empresa
O que conta como resultado, as métricas e a taxonomia das campanhas da Loja. Valem no Início, nos Dashboards, nas Metas…
[Resultado e conversões] [Métricas] [Taxonomia das campanhas] [Padrão de nomes]
┌──────────────────────────────────────────────────────────────────────────────┐
│ O que conta como resultado                                                   │
│ Hoje, o resultado da Loja é conversões: a compra (omni_purchase)… Automático │
│ ( ) Automático   Segue o que as campanhas otimizam na Meta Ads…              │
│ (•) Vendas       Conversões e CPA, para quem vende. Conta a compra…          │
│ ( ) Leads · ( ) Conversas                                                    │
│ [Salvar o resultado]  Trocar muda os números de todos os meses…              │
└──────────────────────────────────────────────────────────────────────────────┘
```

Decision log
- 2026-10-22 — Criada com a PD-212, primeira fatia da F3: Resultado (saiu de Contexto da empresa, que agora mostra a
  linha e "Mudar em Dados da empresa"), Métricas (o catálogo de hoje, só leitura) e Taxonomia (saiu do diálogo de
  Dashboards para a página). Ficam para as próximas fatias: o resultado por tipo de campanha, a métrica por fórmula e o
  padrão de nomes (PD-213).
- 2026-10-22 — **Suas métricas (PD-213).** Status: Implementado. Na aba Métricas, embaixo do catálogo: a tabela das
  métricas da empresa (nome, a fórmula por escrito, melhor maior ou menor e em quantas metas é usada) e, para o
  Administrador, Nova métrica, Editar e Arquivar. O diálogo: nome, a conta (uma métrica, ÷ ou − outra), "Só as
  campanhas do tipo", "Com no nome", a unidade (sugerida pela fórmula até a pessoa escolher) e melhor maior ou menor,
  com a fórmula por escrito enquanto monta ("Conversões, das campanhas de Vendas."). Arquivada, sai de Nova meta e as
  metas que a usam continuam.
- 2026-10-22 — **Padrão de nomes (PD-213).** Status: Implementado. A quarta aba (`?aba=padrao`). Trocar o separador
  ou o pedaço limpa os termos; sem padrão, o separador começa no que mais corta os nomes da conta. Vale na leitura: a
  taxonomia, o filtro "Tipo de campanha" dos dashboards e as metas por recorte. A tag da Taxonomia vale acima dele.
- 2026-10-22 — **Copiar de outra empresa (PD-212).** Status: Implementado. No Padrão de nomes, para o Administrador,
  quando outra empresa do espaço tem padrão: o menu com o nome delas leva o padrão para o rascunho (separador, pedaço e
  termos, também os que esta conta ainda não tem, com a contagem no rodapé); vale depois de Salvar.

## Inventário de telas

Legenda: ✓ rN contrato validado · ⧉ placeholder implementado (rota + título, sem conteúdo) · sem marca = não iniciado

```
01   Home — Início da Meta Ads (PD-083 · PD-087): ritmo, destaque com projeção, quatro cartões que levam ao Desempenho, Insights (PD-068 · PD-084); sem dado, Comece por aqui. As visões da PD-067 voltam com GA4, loja ou CRM.  ✓ r1 ✓ implementada (dado real · 2026-10-16)
02   Performance / Explorer (Desempenho, fora do menu · PD-044) — Meta Ads em três visões (Visão geral · Mídia · Aquisição, `?visao=` e `?metrica=`), status, colunas, campanha → conjunto → anúncio lidos ao abrir (PD-087).  ✓ r1 ✓ implementada (dado real · 2026-10-16)
02.2 Campaigns — campanhas cross-plataforma: status, gasto, resultado, Δ.
02.3 Campaign Detail — faixa, gráfico, achados, conjuntos → anúncios, anúncios e criativos; Perguntar à IA · Pedir ao agente · Criar relatório (PD-087 · PD-090). ✓ r1 ✓ implementada (dado real · 2026-10-16)
03   Commerce (dashboard E-commerce, fora do menu · PD-065) — sem conector de loja, "Nenhuma loja conectada" em todas as abas (PD-095); com loja, o explorador e as abas da PD-075.   ✓ r2 ✓ implementada (estado sem loja · 2026-10-16)
03.2 Product Detail — sem loja, o mesmo estado do 03 (PD-095); com loja: venda × tráfego × mídia, funil GA4, campanhas que levam ao produto.   ✓ r2 ✓ implementada (estado sem loja · 2026-10-16)
04   Intelligence Feed (Achados: fora do menu, "ver todos" do Início · PD-044) — Precisa de ação · Para saber · Oportunidades; filtro por estado; triagem no banco (PD-087).   ✓ r2 ✓ implementada (dado real · 2026-10-16)
04.1 Insight Detail — detecção · dado · leitura da IA · Investigar · Pedir ao agente · Registrar decisão · histórico; visto ao abrir (PD-087 · PD-090).        ✓ r2 ✓ implementada (dado real · 2026-10-16)
04.2 Action Preview — camada (Dialog) sobre 04.1 nos exemplos; não existe na tela real: a Meta Ads só lê e a proposta do agente fica registrada no achado (PD-087 · PD-090).
05   Ask AI (Perguntar à IA) — painel contextual em toda tela + expandido; chips de contexto; padrão de evidência; IA do espaço pelo OpenRouter (PD-088); até 4 imagens por pergunta (PD-089); abre sem a Meta Ads (responde com o print e avisa). ✎ r3 ✓ implementada (dado real · 2026-10-16)
06   Marketing OS (PD-044 · PD-090) — barra de conversas (Nova conversa, busca, Fixadas e grupos por data, renomear, fixar, excluir) e o catálogo dos 21 agentes como Nova conversa, com o que falta na empresa (PD-095); invocação principal segue contextual (PD-018). ✓ implementada (dado real · /agents · 2026-10-16)
06.1 Conversa com o agente — o agente do servidor pelo OpenRouter (PD-088): pergunta o que falta, lê a Meta Ads ou o print, Gerar com o preço, entrega com Exportar texto e Anexar ao achado, proposta registrada no achado ou na conversa; histórico no banco (PD-090). ✓ implementada (dado real · /agents/:agentId · 2026-10-16)
07   Goals — metas do mês sobre a Meta Ads; ritmo e projeção nas cumulativas (PD-054); sugestão pelo seu histórico (PD-071); regras de detecção; abre sem fonte (PD-087). ✓ implementada (dado real · 2026-10-16)
08   Reports (Relatórios) — relatórios (retrato de cada execução) e resumos da IA em Agendados, Salvos, Resumos da IA e Histórico; agenda no banco, entrega no aplicativo e por e-mail, WhatsApp "Em breve" (PD-066 · PD-092). ✓ implementada (dado real · /reports · 2026-10-16)
08.1 Novo relatório (diálogo de 08) — modelo, escopo e período; as 8 seções da Meta Ads; agenda e entrega; também edita e duplica (PD-092). ✓ implementada (`?novo=1` · 2026-10-16)
08.2 Execução (diálogo de 08, era a Report View) — o retrato gravado, com "dados até", a entrega por endereço e os créditos (PD-092). ✓ implementada (`?execucao=` e `?resumo=` · 2026-10-16)
08.3 Novo resumo da IA (diálogo de 08, era a 13) — instrução, dados de, agenda e entrega; 1 crédito por execução com dado, reservado ao abrir (PD-064 · PD-092). ✓ implementada (`?nova=1` · 2026-10-16)
08.4 Enviar agora (confirmação de 08) — os destinatários antes do envio; só quem criou ou um Administrador (PD-092). ✓ implementada (2026-10-16)
09   Formações (item do menu · PD-044) — catálogo do banco, começa vazio; busca, categorias, continuar, destaque, certificados; Editar catálogo para a equipe (PD-094). ✓ implementada (dado real · /learn · 2026-10-16)
09.1 Formação — módulos e aulas do banco, documentos para aplicar, progresso, certificado com o nome do perfil (PD-094). ✓ implementada (dado real · /learn/:courseId · 2026-10-16)
09.2 Aula — player do provedor (YouTube · Vimeo · Panda · .mp4), posição e anotações no banco, próxima aula (PD-094). ✓ implementada (dado real · /learn/:courseId/:lessonId · 2026-10-16)
09.3 Validação do certificado — retrato do dia da emissão, válido ou não encontrado, imprimir ou salvar em PDF; fora da shell, sem login (PD-094). ✓ implementada (dado real · /certificados/:codigo · 2026-10-16)
09.4 Editar catálogo — só a equipe da The Growth: formações publicadas e rascunhos, Nova formação (PD-094). ✓ implementada (/learn/editar · 2026-10-16)
09.5 Editar formação — formulário, aulas por módulo com vídeo por URL, publicar ou voltar a rascunho, excluir (PD-094). ✓ implementada (/learn/editar/:id · /learn/editar/nova · 2026-10-16)
10   Processos (PD-072) — galeria de documentos para baixar: busca, categoria, arquivos de verdade; catálogo em `src/content/`, "baixado" da pessoa no banco (PD-094). ✓ implementada (/processes · 2026-10-16)
10.1 Playbook — removida (PD-072); /playbooks/:id → /processes?item=
11   Onboarding (Configuração inicial) — primeiro acesso: criar a empresa (espaço de trabalho e empresa no banco) → 11.1 (PD-087). ✓ implementada (/onboarding)
11.1 Comece por aqui — 5 passos com o estado do banco: Meta Ads · IA · contexto · metas · equipe; a quem pedir quando o perfil não permite (PD-087). ✓ implementada (/onboarding?passos=1)
12   Settings (menu: Administração › Configurações · PD-044) — espaço de trabalho e empresas com o modelo de IA e os sistemas integrados (PD-128), o dossiê da empresa pelo site ou conversando (PD-129), usuários e perfis com convites (PD-053), notificações por pessoa (PD-093); sem Plano e Créditos (PD-128 · PD-131); tudo do banco (PD-087). ✓ implementada
12.1 Connections → virou SCREEN 14 · 12.2 Contexto da empresa e 12.3 Notificações são abas de 12 · 12.4 IA externa não existe na empresa real (PD-087)
13   Rotinas — absorvida por 08 como "Resumo da IA" (PD-066), hoje o 08.3 (PD-092); /routines → /reports (`?leitura=` vira `?resumo=`; `?nova=1` abre o 08.3)
14   Integrações (menu: Administração › Integrações) — grupos Mídia · Análise do site · E-commerce · CRM · Inteligência artificial; Meta Ads conecta de verdade (3 passos, PD-043), o resto "Em breve" (PD-095); filtro `?categoria=`. ✓ implementada (dado real · /integrations · 2026-10-16)
14.1 Inteligência artificial (grupo de 14) — a chave do espaço: Anthropic, OpenAI ou OpenRouter (PD-130), modelo da lista curta, quem paga agora e a reserva da plataforma (PD-131), link para 21. ✓ implementada (/integrations?categoria=ia · 2026-10-20)
15   Notificações (sino no header) — avisos gerados no banco por pessoa: achado novo, falha de conexão, saldo de créditos, convite aceito, relatório pronto, resumo da IA, aviso do sistema (PD-093). ✓ implementada (popover · sem rota)
16   Dashboards (menu: Inteligência › Dashboards) — predefinidos calculados da Meta Ads (ou "Precisa de {fonte}"), Seus dashboards no banco, criar, compartilhar (PD-070 · PD-091). ✓ implementada (dado real · /dashboards · 2026-10-16)
16.1 Dashboard — peças calculadas no servidor · Pedir mudança · Compartilhar por link com período móvel · Renomear · Excluir (PD-091). ✓ implementada (dado real · /dashboards/:dashboardId · 2026-10-16)
16.2 Criar dashboard — conversa com a IA do servidor (texto e imagem) → prévia com dado real → salvar; 5 créditos, cobrados antes da prévia (PD-091). ✓ implementada (/dashboards/novo · 2026-10-16)
16.3 Dashboard compartilhado — fora da shell, sem login, só leitura; dashboard vivo no período móvel do link, token revogável (PD-091 · PD-096). ✓ implementada (/compartilhado/:token · 2026-10-16)
17   Áreas em Beta — nenhuma área segue em Beta: a Análise competitiva virou Mercado › Concorrentes (17M · PD-110) e o Monitor de GEO/AEO ficou real (17G · PD-117). ✓ implementada (Beta · 2026-10-16; encerrada em 2026-10-20)
17M  Mercado › Concorrentes — projeto pelo site, concorrentes, anúncios das três bibliotecas e as telas do Ubersuggest em abas (PD-110 a PD-116). ✓ implementada (/competitors · 2026-10-20)
17.1 Novo projeto — site e 4 etapas (resumo do negócio · concorrentes · prompts de IA · palavras-chave). ✓ implementada (/competitors/novo · 2026-10-20)
17.2 Concorrente — dossiê pela IA, contas que anunciam (PD-190 a PD-192), anúncios, SEO e blog. ✓ implementada (/competitors/c/:id · 2026-10-20)
17.3 Anúncios — biblioteca dos concorrentes com filtros. ✓ implementada (/competitors/anuncios · 2026-10-20)
17.4 Tráfego · Palavras-chave · Backlinks · Posições · Auditoria do site — as telas do Ubersuggest pela DataForSEO. ✓ implementada (2026-10-20)
18   Mercado › Tendências — Google Trends, relacionados, sites, perfis e notícias monitorados (PD-114). ✓ implementada (/trends · 2026-10-20)
17G  Monitor de GEO/AEO (`/geo` · PD-117) — presença, participação, fontes, evolução por IA, por pergunta e recomendações, com dado real da DataForSEO. ✓ implementada (2026-10-20)
17G.1 Perguntas e marcas do Monitor de GEO/AEO (`/geo/perguntas` · PD-118) — temas, sugestões da IA, CSV, limite, marcas, IAs e agenda. ✓ implementada (2026-10-20); onda 0 (PD-222) em 2026-10-22
17G.2 Detalhe da pergunta do GEO (PD-220) — respostas lado a lado, histórico, o que fazer. ✓ implementada (2026-10-22)
17G.3 Fontes do GEO (`/geo/fontes` · PD-226) — sites por tipo, citam concorrentes e não você. ○ planejada (onda 2)
17G.4 Ações do GEO (`/geo/acoes` · PD-224) — fila com estado e Fazer com agente. ✓ implementada (2026-10-22)
17G.5 Preparar a primeira coleta (PD-220 · PD-222) — marca, concorrentes, perguntas. ✓ implementada (2026-10-22)
19   Serviços (PD-073) — catálogo de agência e consultoria em `src/content/` com Solicitar; pedidos da empresa no banco, e-mail ao time e andamento no sino (PD-094). ✓ implementada (dado real · /services · 2026-10-16)
20   Entrar — e-mail e senha; fora da shell (ADR-002). ✓ validado ✓ implementada 2026-09-29 (/entrar)
20.1 Criar conta — nome, e-mail, senha e aceite dos termos → confirmar o e-mail. ✓ validado ✓ implementada 2026-09-29 (/criar-conta)
20.2 Recuperar senha — link por e-mail → nova senha. ✓ validado ✓ implementada 2026-09-29 (/recuperar-senha · /nova-senha)
20.3 Aceitar convite — empresa, quem convidou e perfil → criar conta, entrar ou aceitar. ✓ validado ✓ implementada 2026-09-29 (/convite/:token)
21   Conecte a The Growth à sua IA — endereço do conector MCP, passo a passo para Claude, ChatGPT, Codex e Claude Code, apps conectados (PD-132). ✓ implementada (/conectar-ia · 2026-10-20)
21.1 Autorizar a IA — consentimento do OAuth do conector, fora da shell (PD-132). ✓ implementada (/autorizar-ia · 2026-10-20)
22   Dados da empresa (menu: Administração › Dados da empresa · PD-212) — o resultado e o evento da Meta Ads que conta, o catálogo de métricas com a fórmula e onde é usada, a taxonomia das campanhas. ✓ implementada em parte (/data · 2026-10-22): métrica por fórmula, resultado por tipo e padrão de nomes vêm depois (PD-213)
──   Fora do menu: Desempenho (02) · E-commerce (03) · Achados (04) · Dashboard (16.1) · Criar dashboard (16.2) · Compartilhado (16.3) · Conecte a sua IA (21).
──   Fora da shell: Validação do certificado (09.3) · Compartilhado (16.3) · Contas (20 · 20.1 · 20.2 · 20.3) · Autorizar a IA (21.1) · Configuração pendente (deploy sem as variáveis do banco · PD-087, nas Convenções).
```
