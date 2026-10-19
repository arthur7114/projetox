# Tela inicial de analytics de mídia paga
Pesquisado em 2026-10-19 · telas da The Growth que usam: 01 Início (e, de passagem, 04 Achados e 05 Perguntar à IA)

## Pergunta
Para quem abre de manhã: como as ferramentas de referência respondem em segundos "estou no ritmo? o que mudou? o que
precisa de mim?", como tratam dado atrasado ou ausente e como a IA aparece nessa primeira tela.

## Como o mercado resolve

### Google Ads · Visão geral · https://support.google.com/google-ads/answer/7321090
A primeira página da conta mistura dois tipos de cartão: os de resumo, que seguem o período escolhido, e os de achado
(insight), que **não** seguem o período e só aparecem quando algo mudou (ritmo de cliques por hora fora do normal,
mudança de dispositivo, de região, de participação de um grupo no custo). Por cima, um resumo de desempenho escrito pela
IA compara sempre os últimos 7 dias com os 7 anteriores, contra os objetivos da conta, e um "ver detalhes" abre um painel
lateral com a explicação de cada mudança por campanha. As explicações também aparecem como anotação no gráfico das
campanhas. Para dado atrasado, o relatório de estratégia de lances marca no gráfico os dias em que ainda podem chegar
conversões e estima quantas faltam (https://support.google.com/google-ads/answer/6239119); a orientação oficial é não
julgar os dias recentes.
Bom: janela fixa e declarada para a IA e para os achados, separada do seletor de período; a lacuna de dado recente
aparece no próprio gráfico.

### Triple Whale · Resumo, Moby e automações · https://www.triplewhale.com/template-categories/summary
O Resumo é um painel de blocos com o período escolhido e a comparação com o anterior; a pessoa fixa no topo as métricas
que quer ver primeiro ao abrir (central de ajuda: kb.triplewhale.com, artigo "Track KPIs with the Summary Report").
A IA (Moby) responde em linguagem natural, inclusive no Slack ("como foi ontem?"), e as automações agendadas, que
substituíram os agentes antigos, mandam relatório e alerta de anomalia e de ritmo de receita para Slack, e-mail ou celular
(https://www.triplewhale.com/moby-agents-agencies · https://kb.triplewhale.com/en/collections/19642463-automations).
Reclamação recorrente em G2 e Trustpilot: número que não bate com o da plataforma de anúncio e com a loja, e tíquete de
suporte toda semana para acertar a receita do dia (https://www.trustpilot.com/review/triplewhale.com?page=2 ·
https://g2.com/products/triple-whale/reviews?page=3).
Bom: a resposta da manhã vai até a pessoa (Slack, e-mail) em vez de esperar ela abrir. Ruim: confiança no número é o
ponto fraco, e é exatamente o que derruba o uso.

### Databox · Tela de desempenho e resumo da IA · https://help.databox.com/overview-using-ai-powered-performance-summaries-on-performance-screen
Ao entrar, a tela de desempenho abre com o resumo da IA no topo, recolhido em uma linha e expandível. Cada resumo tem um
indicador de cor (subiu, estável, caiu, ou azul para "dado insuficiente"), um texto curto com as mudanças e até três
recomendações; ao lado, caixas com a métrica de maior alta e a de maior queda. O resumo se refaz sozinho a cada 6 horas
ou quando muda o período. Metas mostram progresso e previsão com faixa de confiança, e avisam quando saem do rumo
(https://help.databox.com/personalize-the-home-page).
Bom: estado explícito de "dado insuficiente" para a IA, em vez de ela inventar; "maior alta / maior queda" responde "o que
mudou" sem ler nada.

### Polar Analytics · Metas e alertas · https://polaranalytics.com/features/smart-alerts
A meta do mês é repartida em marcos ao longo do período, para dizer a cada dia se está no rumo, não só no fim do mês
(página da loja Shopify: https://apps.shopify.com/polar-analytics). Os alertas aprendem o padrão de cada métrica e avisam
por e-mail ou Slack; há também alerta por valor fixo. A IA (Ask Polar) é uma conversa com agentes que montam painel e
análise.
Bom: meta pro-rata, que transforma "estou no ritmo?" numa comparação direta entre o acumulado e o plano de hoje.

### Northbeam · Visão geral · https://docs.northbeam.io/docs/overview-page
Primeira página depois do login, com os KPIs que a marca escolheu, comparação configurável (período anterior, ano
anterior, intervalo livre) e, sobretudo, controles de modelo e janela de atribuição e de regime de contabilidade. Traz
gráficos de defasagem de conversão (gasto de hoje que vira receita em 7 a 90 dias). Sem IA na tela.
Bom: trata a defasagem como coisa a mostrar, não a esconder. Pesado para PME: muitos controles antes da resposta.

### Contexto: atraso da Meta Ads
Não há documento oficial da Meta com o prazo, mas a prática de mercado é unânime: conversões dos últimos 1 a 3 dias
continuam subindo por até 72 horas (iOS, eventos modelados), e o conselho é avaliar com a janela terminando alguns dias
atrás (https://www.jonloomer.com/tip-facebook-ads-reporting-window/ ·
https://www.aimerce.ai/blogs/why-are-my-meta-ad-results-delayed-by-72-hours). O CPL/CPA de ontem é um teto, não o valor
final.

## O que trazer para a The Growth

- **Início, destaque: a linha do plano pro-rata no gráfico.** Hoje a meta é uma linha horizontal no topo e a projeção
  sai do ritmo. Uma diagonal da meta repartida até o fim do mês (como os marcos da Polar) deixa "estou no ritmo?"
  visível pela distância entre o acumulado e a linha no dia de hoje, sem ler número. A frase do ritmo pode ganhar a mesma
  comparação ("310 de 300 esperados até hoje"). Melhora R-80 e R-83.
- **Início, destaque e frase do ritmo: dado recente marcado como "ainda chegando".** Os últimos 2 a 3 dias da série com
  traço diferente e uma nota curta ("conversões dos últimos 3 dias ainda podem subir"), como o Google faz no gráfico de
  lances. A projeção do mês deve usar o tempo até a última sincronização, não a hora atual. Melhora R-08, R-01 e R-83
  (ver lacuna proposta abaixo).
- **Início, Insights: janela própria declarada e hora da leitura.** Achados e leitura da IA não seguem o Período ▾ (como
  os cartões de achado do Google). Dizer isso no bloco ("últimos 7 dias vs 7 anteriores · leitura de hoje, dados até
  ontem") evita a pessoa trocar o período e achar que os Insights mudaram. Melhora R-08, R-01 e R-34.
- **Início, Insights: "maior alta e maior queda" como primeira linha de Pode melhorar / Indo bem.** O Databox responde
  "o que mudou" com duas caixas sem texto; para nós cabe como o primeiro item que a regra (não a IA) escreve, com a
  campanha que mais mexeu. Melhora R-83. Só depois de validar com o Arthur (mexe na composição do bloco).
- **Início, IA: estado explícito quando a leitura não tem base.** Como o "dado insuficiente" do Databox: se a conta tem
  poucos dias ou a sincronização falhou, a IA diz que não leu e por quê, em vez de sumir. Melhora R-21 e R-34.

## O que não trazer

- **Blocos fixáveis e painel personalizável** (Triple Whale, Northbeam): o Personalizar saiu com a PD-087 e só volta com
  GA4, loja ou CRM (Q79 A · PD-095). Com uma fonte, quatro cartões fixos respondem melhor.
- **Alerta por aprendizado de máquina** (Polar, agentes do Triple Whale): a detecção da The Growth é determinística, por
  regra do produto (PRODUCT.md › Positioning · PD-020); a IA interpreta, não detecta.
- **Seletor de modelo e janela de atribuição** (Northbeam): só há a Meta Ads, com a atribuição dela; o controle custa
  atenção e não muda a resposta da manhã para a persona G nem para o dono.
- **Cor por variação fixa de ±4%** (Databox): subir ou cair não é bom nem ruim por si (investimento não ganha cor, contrato
  01 de 16/10) e cor não pode ser a única marca de estado (R-62).
- **Resumo da IA como bloco principal no topo** (Google, Databox): a frase do topo é do ritmo, calculada, e a IA fica
  em Insights com uma atribuição (PD-016 · PD-046 · PD-084). Trocar isso seria reabrir decisão; fica como observação.
- **Resumo da manhã no Slack** (Triple Whale): fora do escopo atual (e-mail das notificações e WhatsApp nos relatórios estão
  em "a seguir, só quando o usuário pedir"). Os Resumos da IA agendados (PD-092) já cobrem o caso por e-mail.

## Observação para o Arthur

O mercado (Google, Databox) põe a leitura da IA no topo da primeira tela, acima dos números. A The Growth decidiu o
contrário: frase calculada no topo e IA rotulada em Insights. A pesquisa não pede mudar isso; a queixa mais comum ao
Triple Whale (número que não bate) reforça que a primeira coisa da tela tem de ser o número verificável.
