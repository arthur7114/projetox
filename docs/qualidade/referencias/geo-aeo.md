# Monitor de GEO/AEO: do monitor à ação

Pesquisado em 2026-10-22 · telas da The Growth que usam: 17G (`/geo`), 17G.1 (`/geo/perguntas`), Início (01), Relatórios,
Metas, Agentes. Proposta que sai daqui: [`../geo-proposta-2026-10-22.md`](../geo-proposta-2026-10-22.md).

Fonte: páginas oficiais, changelogs e centrais de ajuda, lidos em 2026-10-22. Preço e "Brasil coberto" de terceiros estão
marcados como não conferidos. G2 só por resumo.

## Pergunta
Como os produtos de visibilidade em IA levam a pessoa do "apareço ou não" ao "o que faço esta semana", e o que dá
mais valor para PME no Brasil.

## Como o mercado resolve

### Peec AI · https://peec.ai/changelog · https://peec.ai/blog/introducing-actions
A melhor referência de arquitetura para PME. Painel (visibilidade, ranking da categoria, menções recentes, fontes),
Prompts com marcação automática de marca/sem marca e de intenção (pesquisa, comparação, compra), Fontes por domínio e
por página (quais prompts usam a página, que marcas aparecem junto), buscas em leque (as pesquisas que a IA faz antes de
responder), Percepção (objeções recorrentes e checagem de fatos contra os fatos da marca) e Meu site (tráfego de IA do
GA4 e páginas "lidas mas não citadas"). **Ações** em três grupos (conteúdo próprio, fontes de terceiros, correções do
site), cada uma com uma nota de oportunidade (quanto a IA usa aquele tipo de fonte × a distância para o concorrente) e
estado: a fazer, feito, descartado. "A gente sugere, você decide o que construir."

### Profound · https://product.tryprofound.com/en/changelog
Líder enterprise. O que vale olhar: volume de prompts por país, "decaimento da citação" (a página foi citada, teve pico e
está deixando de ser), oportunidades de citação (sites que citam o concorrente e não você), clicar num ponto do gráfico e
a IA explicar a mudança, e agentes com gatilho (rodar quando a visibilidade mexe 5%). A orientação de começo é 5 a 10
temas e perguntas de quatro tipos: informativa, comparativa, de problema e de compra.

### Semrush AI Visibility · https://www.semrush.com/kb/1493-ai-visibility-toolkit
Base de 317 milhões de prompts reais para dar amplitude além da lista própria; "prompts onde o concorrente aparece e você
não" como relatório próprio; percepção com os temas que puxam a narrativa. Cerca de US$ 99/mês por domínio com 25
prompts (terceiro, não conferido).

### HubSpot AEO · https://www.contentgrip.com/hubspot-aeo-ai-agents/
Sugere prompts a partir do CRM (o contexto do comprador). É o análogo do dossiê → perguntas da The Growth. US$ 50/mês
avulso; agir pela ferramenta ficou "para depois".

### RD Station Radar GEO · https://www.rdstation.com/ferramentas/analise-geo/
O concorrente local que importa: diagnóstico grátis de presença e sentimento no ChatGPT e no Gemini, com versão para
agência. Define a expectativa do "primeiro resultado" no Brasil.

### Ahrefs Brand Radar e Otterly
Ahrefs junta um índice amplo de respostas (amplitude) com prompts próprios (cauda longa). Otterly é o barato (a partir de
US$ 29) com relatório semanal por e-mail.

## O que o dado diz sobre confiança
- Listas de recomendação quase nunca se repetem: menos de 1% de repetição da lista em 2.961 rodadas, e a **ordem** foi o
  que menos se manteve; a presença em muitas rodadas foi o mais estável (SparkToro com um fornecedor, sem revisão:
  https://searchengineland.com/ai-recommendation-lists-rarely-repeat-study-468076). Confirma a PD-121 (sem posição média).
- Uma coleta por semana, uma amostra por pergunta, é o ponto fraco: o mercado recomenda repetir a pergunta e mostrar a
  variação. Com 25 perguntas, uma pergunta move a presença em 4 p.p.
- O que a pessoa confia, do mais ao menos: tráfego e conversão vindos de IA (GA4), presença nas perguntas de compra contra
  concorrentes com nome, o próprio site citado, participação. Nota composta opaca e posição ficam por último.

## Brasil
- Visão geral criada por IA em pt-BR desde 15/08/2024; Modo IA em pt-BR desde 08/09/2025. ChatGPT tem ~99% do tráfego de
  IA generativa no Brasil (Similarweb/Cadastra, ago/2025). O conjunto ChatGPT, Gemini, Visão geral e Modo IA está certo;
  Perplexity é marginal aqui.
- ChatGPT Shopping no Brasil desde 2025; anúncios no ChatGPT no Brasil desde ago/2026 (mínimo R$ 40/dia, ppc.land).
- Agências: a Conversion lançou GEO para marca média e grande; para PME o serviço está em aberto.
- Hipótese a conferir no nosso próprio dado: as fontes brasileiras citadas pesam mais Reclame Aqui, Mercado Livre,
  YouTube, imprensa e LinkedIn do que Reddit ou G2.

## O que trazer para a The Growth
- **Ações com estado e oportunidade**, em quatro grupos: conteúdo do site, fontes de terceiros, fatos errados, técnico.
  Cada uma com "Fazer com agente" (o agente recebe a pergunta, as respostas, as fontes e o dossiê) e, quando for
  trabalho de agência, "Pedir à The Growth". É onde a The Growth ganha de todos: dossiê + agentes + serviço + Início.
- **O que mudou desde a última coleta** no topo e no Início (entrou, saiu, concorrente entrou), não só o número.
- **Detalhe da pergunta** com a resposta de cada IA lado a lado, a marca destacada, as fontes e o histórico.
- **Fontes por tipo** e a lista "citam o concorrente e não você".
- **Checagem de fatos contra o dossiê**: o que a IA diz de preço, plano, cidade, produto, e está errado.
- **Intenção na pergunta** (pesquisa, comparação, compra) e o filtro "perguntas de compra".
- **n visível** ("15 de 40 respostas") e marca de estabilidade quando houver mais de uma amostra.

## O que não trazer
- **Posição média** e nota composta de visibilidade: instáveis e opacas (PD-121).
- **llms.txt**: 97% dos arquivos não recebem nenhuma requisição (Ahrefs, mai/2026, via ppc.land); o Google diz que ignora.
- **Análise de robôs por log de CDN**: atrito alto para PME. Uma checagem do robots.txt basta.
- **Checkout dentro do ChatGPT (ACP)**: o próprio OpenAI recuou em mar/2026 (não conferido no Brasil). Só higiene do
  catálogo de produtos, para quem vende.
- **Persona com história longa** nas perguntas: a própria Profound avisa que deixa o resultado inconsistente.
