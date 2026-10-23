# Monitor de GEO/AEO: proposta de produto (2026-10-22)

Proposta, não decisão: nada aqui vira PD antes do Arthur revisar. Parte do critique de 22/10
(`.impeccable/critique/*src-features-geo*`, nota 18/40) e da pesquisa de mercado
([`referencias/geo-aeo.md`](referencias/geo-aeo.md)).

## O diagnóstico em uma frase

O GEO hoje é um **relatório que a pessoa precisa lembrar de abrir**, com uma tela de cadastro em três painéis iguais, sem
nenhuma ligação com o resto do produto, e que **nunca mostrou um número**: a única coleta (21/10) falhou nas 40 respostas
com o erro 40104 da DataForSEO (conta não verificada) e a tela culpa ninguém, se contradiz e oferece um "Rodar agora"
que vai falhar de novo.

## O que a PME quer do GEO (jobs)

1. "Quando o cliente pergunta ao ChatGPT qual a melhor opção, eu sou citado? Quem é citado no meu lugar?"
2. "O que eu publico, ou onde preciso aparecer, para mudar isso?"
3. "A IA está dizendo algo errado sobre mim?" (preço, plano, produto, cidade)
4. "Isso traz visita ou venda?" (quando o GA4 chegar, fase 5)

O mercado (Peec, Profound, Semrush) resolve 1 bem e começa a resolver 2 com "Ações". Nenhum produto com preço de PME
junta o que a The Growth já tem: **dossiê** (a verdade da empresa), **agentes** (execução), **serviços** (agência),
**Início, Relatórios e Metas** (o hábito). O GEO deve ser o primeiro módulo em que esses cinco trabalham juntos.

## Princípio

```
diagnóstico  →  o que mudou  →  o que fazer  →  fazer (agente ou time)  →  medir de novo
   /geo         Início + sino     Ações           Agentes · Serviços        anotação no gráfico
```

O GEO deixa de ser destino e vira **um sinal semanal no Início**, com `/geo` como o lugar de investigar e agir.

## Nova arquitetura de `/geo`

`/geo/perguntas` (cadastro) some como tela separada. O GEO vira uma área com quatro abas sobre a mesma coleta:

```
Monitor de GEO/AEO
[ Visão geral ] [ Perguntas ] [ Fontes ] [ Ações 3 ]           Coleta de 26 out ▾ vs anterior   [Configurar] [Rodar agora]
```

- O seletor de período e comparação do cabeçalho global dá lugar ao **seletor de coleta** nesta área (a comparação é
  sempre "vs coleta anterior"). Ele também entrega o histórico que hoje não existe.
- **Configurar** abre uma gaveta com Marcas (sua marca e concorrentes), IAs e agenda. Raramente muda; não merece tela.
- Perguntas são gerenciadas **onde aparecem os resultados**: ligar, mover, excluir e adicionar ficam na aba Perguntas.

### 1. Primeira vez: preparar a primeira coleta (substitui o vazio e o `/geo/perguntas` de hoje)

```
┌ Monitor de GEO/AEO ────────────────────────────────────────────────────────────────────────────┐
│ Veja se o ChatGPT, o Gemini e o Google citam a Grand Design quando o cliente pergunta.          │
│                                                                                                 │
│  ✓ 1 Sua marca        Grand Design · granddesign.com.br        (do dossiê)            [Editar] │
│  ● 2 Concorrentes     Rival A · Rival B · Rival C              (do Mercado)  [+ outro] [Editar] │
│  ○ 3 Perguntas        10 de 15 sugeridas, por tema e intenção                          [Revisar] │
│                                                                                                 │
│  Exemplo do que você vai ler:                                                                   │
│  ┌ ChatGPT · "Qual a melhor empresa de agentes de IA para vendas no Brasil?" ──────────────┐    │
│  │ ...Entre as opções, Rival A e Rival B... (tracejado: chega na primeira coleta)          │    │
│  └──────────────────────────────────────────────────────────────────────────────────────────┘    │
│                                                               [Começar a primeira coleta]       │
│  A primeira coleta leva até 1 hora. Avisamos no sino quando terminar.                           │
└─────────────────────────────────────────────────────────────────────────────────────────────────┘
```

- Marca e domínio vêm do dossiê e do site da empresa; concorrentes vêm do Mercado (uma lista só para os dois módulos).
- Perguntas sugeridas já marcadas com intenção (pesquisa · comparação · compra); 10 pré-selecionadas, priorizando compra.
- A primeira coleta começa aqui, não na segunda-feira seguinte.
- Durante a coleta, as respostas entram conforme chegam (a primeira resposta lida é o herói da primeira visita).

### 2. Visão geral

```
┌──────────────────────────┬──────────────────────────┬──────────────────────────┐
│ Presença                 │ Participação             │ Seu site como fonte      │
│ 38%   ▲ 9 p.p.           │ 22%   2ª de 4 marcas     │ 3 respostas              │
│ em 15 de 40 respostas    │ ███▓▓▓▓░░  Rival A 41%   │ Rival A: 9               │
├──────────────────────────┴───────────────┬──────────┴──────────────────────────┤
│ O que mudou desde 19 out                 │ Faça esta semana                     │
│ + Entrou no ChatGPT em "melhor agente…"  │ 1 Página "Grand Design vs Rival A"   │
│ − Saiu do Modo IA em "quanto custa…"     │   4 perguntas de compra · alta       │
│ ! Rival A entrou em 3 perguntas de compra│   [Fazer com agente]                 │
│ ✕ A IA diz que o plano custa R$ 99       │ 2 Entrar na lista do site Z          │
│   (no dossiê: R$ 149)                    │   cita Rival A e B · média           │
│                         [Ver perguntas]  │   [Ver fonte] [Pedir à The Growth]   │
│                                          │                    [Todas as ações 3]│
├──────────────────────────────────────────┴──────────────────────────────────────┤
│ ChatGPT 45% ▲4   Gemini 30% =   Visão geral do Google 20% ▼5   Modo IA 50% ▲10   │
│ ─────────── evolução por coleta, com as ações feitas anotadas no gráfico ──────── │
└──────────────────────────────────────────────────────────────────────────────────┘
```

- Três números, sempre com o n ("em 15 de 40 respostas"). Sem posição média (PD-121).
- "O que mudou" é a manchete: o que entrou, saiu, o concorrente que entrou e o fato errado.
- "Faça esta semana" traz as 3 ações de maior oportunidade, cada uma com o botão que executa.

### 3. Perguntas (resultado e gestão na mesma lista)

```
Perguntas   [Buscar…]   [Todas ▾]  (Onde você não aparece 6)  (Concorrente aparece, você não 4)   [+ Pergunta] [Sugerir]
┌───┬────────────────────────────────────────────┬──────────┬────┬────┬────┬────┬──────────────┐
│   │ Agentes de IA para vendas                   │ intenção │GPT │Gem │Vis │Modo│ No seu lugar │
│ ⏻ │ Qual a melhor empresa de agentes de IA…     │ compra   │ ✓  │ −  │ ·  │ ✓  │ Rival A, B   │ ›
│ ⏻ │ Vale a pena contratar agentes de IA para…   │ pesquisa │ −  │ −  │ −  │ −  │ Rival A      │ ›
│   │ Automação de processos com IA               │          │    │    │    │    │              │
│ ⏻ │ …                                           │          │    │    │    │    │              │
└───┴────────────────────────────────────────────┴──────────┴────┴────┴────┴────┴──────────────┘
10 ligadas nesta empresa · cabem mais 15 no plano                      ✓ cita  − não cita  · IA não respondeu
```

- Ordenada por "concorrente aparece, você não" primeiro (o que dá para ganhar), não por ordem alfabética.
- Selecionar várias: ligar, desligar, mover de tema, excluir (com Desfazer).
- O contador fala da empresa aberta; o limite do plano só aparece perto de acabar.

### 4. Detalhe da pergunta (gaveta larga ou página)

```
‹ Perguntas
Qual a melhor empresa para contratar agentes de IA para vendas no Brasil?            compra · ligada ⏻  ⋯
Últimas coletas:  ✓ ✓ − ✓     Você em 2 de 4 IAs · Rival A em 4 de 4

┌ ChatGPT  ✓ ───────────────┬ Gemini  − ────────────────┬ Modo IA  ✓ ───────────────┐
│ ...a [Grand Design] se    │ ...Rival A e Rival B são  │ ...                       │
│ destaca por... recomendada│ as mais citadas...        │                           │
│ Fontes: seu site, g1      │ Fontes: rivala.com, xyz   │ Fontes: ...               │
└───────────────────────────┴───────────────────────────┴───────────────────────────┘
Para aparecer no Gemini:  [Criar página com agente]  [Ver os 2 sites que citam o Rival A]
```

- A resposta real é a evidência mais forte do módulo; ela ganha a tela inteira, lado a lado por IA.
- "Criar página com agente" abre o agente de conteúdo com a pergunta, as respostas, as páginas citadas dos concorrentes
  e o dossiê já presos no contexto.

### 5. Fontes

```
Fontes que as IAs citam                         [Todas ▾]  (Citam concorrentes e não você 7)
┌──────────────────────────────┬──────────────┬───────────┬───────────────┬──────────────────────┐
│ Site                         │ Tipo         │ Respostas │ Quem aparece  │                      │
│ ⬚ rivala.com.br              │ Concorrente  │ 9         │ Rival A       │                      │
│ ⬚ reclameaqui.com.br         │ Avaliações   │ 6         │ Rival A, você │ [Ver o seu perfil]   │
│ ⬚ g1.globo.com               │ Imprensa     │ 4         │ Rival B       │ [Pedir à The Growth] │
│ ⬚ granddesign.com.br         │ Seu site     │ 3         │ você          │                      │
└──────────────────────────────┴──────────────┴───────────┴───────────────┴──────────────────────┘
```

Tipos: seu site · concorrente · imprensa · avaliações (Reclame Aqui, Google) · marketplace · fórum e comunidade ·
vídeo · referência. A lista "citam concorrentes e não você" é a fila de relações públicas.

### 6. Ações

```
Ações                                              (A fazer 3) (Em andamento 1) (Feitas 2) (Descartadas)
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│ Conteúdo do site · alta                                                                          │
│ Página comparativa "Grand Design vs Rival A"                                                     │
│ Porque: Rival A aparece em 4 perguntas de compra; a página rivala.com/comparativo é citada em 3. │
│ [Fazer com agente]  [Marcar como feita]  ⋯                                                       │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ Fato errado · alta                                                                               │
│ O ChatGPT diz que o plano custa R$ 99; no dossiê, R$ 149. Fonte provável: blog antigo (2024).    │
│ [Atualizar a página]  [Marcar como feita]                                                        │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ Fonte de terceiros · média                                                                       │
│ Entrar na lista "melhores agências de IA" do site Z (cita Rival A e B)                           │
│ [Escrever o contato com agente]  [Pedir à The Growth]                                            │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

- Quatro grupos: conteúdo do site, fontes de terceiros, fatos errados, técnico (robots.txt bloqueando robôs de IA).
- Oportunidade = quanto a IA usa aquele tipo de fonte × distância para o concorrente × intenção da pergunta.
- Ação feita vira anotação no gráfico de evolução: a pessoa vê se funcionou.
- Substitui o card "Recomendações" e o link genérico "Abrir o Planejador de conteúdo".

## Como o GEO conversa com o resto do produto

| Onde | O que entra |
|---|---|
| **Início** | Achado semanal em Precisa de ação: "Rival A passou a aparecer em 3 perguntas de compra no ChatGPT; você não" · "A IA erra o preço do plano" · "Presença caiu 9 p.p.". Leva à pergunta ou à ação. |
| **Sino** | Coleta pronta; coleta parada do nosso lado; fato errado novo. |
| **Agentes** | "Fazer com agente" com contexto preso (pergunta, respostas, fontes, dossiê). O roteador já existe (PD-141). |
| **Relatórios e Dashboards** | Peças de GEO (presença, por IA, fontes, o que mudou). `widgets.ts` já tem os três montadores, hoje sem uso. |
| **Metas** | Meta de presença (geral, por IA ou por tema), de participação contra um concorrente e de ações feitas no mês. |
| **Mercado** | Uma lista de concorrentes para os dois módulos; as buscas em leque do Modo IA viram palavras-chave no SEO. |
| **Dossiê** | Fonte da marca, do domínio, das perguntas e da checagem de fatos; fato errado pode sugerir corrigir o dossiê. |
| **Serviços** | "Pedir à The Growth" nas ações de terceiros e técnicas: diagnóstico GEO, conteúdo GEO mensal, relações públicas, reputação (Reclame Aqui). Serviços está fora do menu (PD-103): o pedido funciona mesmo assim. |
| **Conector MCP** | Ferramentas de GEO para quem usa a The Growth no Claude ou no ChatGPT. |

## Confiança no número

- n sempre visível; presença por coleta e, quando houver histórico, média das últimas 4.
- Perguntas de compra rodam 2 vezes por coleta e ganham "estável / oscila" (custo ≈ US$ 2 por espaço por mês).
- Uma linha de método na Visão geral: por que não há posição, e que respostas de IA variam.

## Ordem proposta

**Onda 0 · destravar (agora, poucas horas)**
1. Verificar a conta da DataForSEO (Arthur, fora do código). Sem isso nada aparece.
2. Erro com dono: falha da fonte vira estado "parado do nosso lado" (padrão da PD-176), bloqueia Rodar agora, avisa o
   time; nunca "Nenhuma coleta ainda" quando já houve coleta; falha parcial mostra "N de M respostas falharam".
3. Sua marca com o nome e o domínio do dossiê; concorrentes trazidos do Mercado; aviso quando faltar um ou outro.
4. Contador da empresa aberta; Desfazer na exclusão; sino na coleta pronta ou parada.

**Onda 1 · o ciclo de valor**
5. Visão geral nova (três números com n, O que mudou, Faça esta semana) e seletor de coleta no lugar do período.
6. Aba Perguntas com resultado e gestão juntos; filtros "onde você não aparece" e "concorrente aparece, você não".
7. Detalhe da pergunta com as respostas lado a lado.
8. Ações com estado e "Fazer com agente" com contexto.
9. Achado no Início, peças em Relatórios e Dashboards, Metas de GEO.
10. Primeira vez guiada (marca, concorrentes, perguntas) com a primeira coleta na hora.

**Onda 2 · diferencial**
11. Fontes por tipo e "citam concorrentes e não você", com "Pedir à The Growth".
12. Checagem de fatos contra o dossiê e objeções recorrentes.
13. Intenção nas perguntas e demanda estimada (DataForSEO AI Keyword Data; conferir pt-BR).
14. Duas amostras nas perguntas de compra e marca de estabilidade.

**Onda 3 · crescimento**
15. Diagnóstico de IA grátis e público (frente ao Radar GEO da RD Station) como entrada de cliente.
16. Tráfego vindo de IA quando o GA4 chegar (fase 5).
17. Para quem vende: produtos no ChatGPT Shopping; anúncios no ChatGPT nas perguntas acompanhadas.

## Decisões do Arthur (2026-10-22)

- **Escopo:** ondas 0, 1 e 2.
- **Linguagem:** "Monitor de GEO/AEO" fica só no menu; dentro da área, h1 e textos em linguagem de negócio ("Quando
  perguntam ao ChatGPT, a sua marca aparece?").
- **Serviços:** "Pedir à The Growth" ainda não. As ações levam só aos agentes; o pedido de serviço volta quando Serviços
  voltar ao menu. Nas telas acima, onde há "Pedir à The Growth", fica só a ação com agente ou o link para a fonte.
- Em aberto: gastar ≈ US$ 1 a mais por espaço por mês na segunda amostra das perguntas de compra (onda 2, item 14).
