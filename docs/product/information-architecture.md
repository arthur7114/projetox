# Arquitetura de informação

Só experiência: navegação, módulos, agrupamentos, relações. Sem backend.
Status: **navegação decidida** (PD-001..096 · PD-103 a PD-108 · PD-122 a PD-132 · PD-140 a PD-144 · PD-145 a PD-151) · 2026-10-20 (Inteligência por conversa: Dashboards, Relatórios e Metas · PD-145 a PD-151; Agentes começa pela conversa · PD-140 a PD-144; menu do The Growth OS, widgets e caixa de conversa única · PD-103 a PD-108; Integrações em cartões e as fontes novas · PD-122 a PD-127; IA da pessoa, dossiê e conector MCP · PD-128 a PD-132) · 2026-10-16 (reforma: fim dos dados de exemplo e login obrigatório · PD-087; rotas novas: link público do dashboard, validação do certificado, edição das Formações, Comece por aqui, barra de conversas do Marketing OS, categorias de Integrações · PD-088 a PD-096) · 2026-09-28 (abas do E-commerce · PD-075) · 2026-09-26 (revisão de 24/09: menu sem E-commerce, CRM e Programação · PD-065; Relatórios com resumo da IA · PD-066; Processos galeria · PD-072; Serviços catálogo · PD-073)

As mudanças de 16/10 foram decididas pelo Claude com a autorização do usuário ("tome todas as decisões, eu só reviso", 2026-10-15 à noite), seguindo padrões de mercado: ChatGPT e Claude.ai (histórico de conversa em barra lateral), HubSpot e Databox (dashboard por prompt), Looker Studio e Databox (link público vivo), Reportei e DashThis (relatório agendado), Supermetrics e Windsor (catálogo de conectores por categoria), Notion e Linear (poucos papéis, quem só olha entra por link).

## Regra

Produto modular. Nenhuma jornada `Início → X → Y → Z` é obrigatória. Entrada direta válida em Conhecimento · Dashboards · Agentes · Relatórios.
O menu é o do The Growth OS (PD-103, substitui a PD-065): item, submenu, ordem e nome só mudam com decisão.
Tudo o que a tela mostra é real (PD-087): vem do banco, da Meta Ads ou do OpenRouter. Onde a fonte não existe, a tela diz qual conector falta e não mostra zero nem exemplo (PD-095). Exceção: as duas áreas Beta, com dados de exemplo rotulados.

## Contexto global

Toda tela da shell opera sob `[Empresa ▾] [Período ▾]`. Conta / canal / loja são filtros locais.

```
sem sessão ───────────────→ /entrar?voltar=<onde estava>                       (PD-079)
sessão, sem empresa ──────→ /onboarding: criar a primeira → Comece por aqui    (PD-087)
sessão, com empresa ──────→ a tela pedida, com a empresa aberta
deploy sem as variáveis ──→ "Configuração pendente" (diz o que falta definir)
links públicos ───────────→ /compartilhado/:token · /certificados/:codigo, fora da shell e sem login
```

- `[Empresa ▾]` (PD-041) lista só as empresas da pessoa, do banco, com o resumo de cada uma (quanto precisa de ação, quantas metas estão fora). "Gerenciar empresas" leva a Configurações › Espaço de trabalho, onde se cria outra (até 3 do plano). Trocar recarrega no mesmo módulo; um detalhe (campanha · produto · achado) volta à lista (PD-042).
- `Perguntar à IA` é a bolinha do canto inferior direito em toda tela (PD-208; até 22/10, o botão do header · PD-012); abre o painel contextual flutuante, que pode expandir para conversa completa. Não é item de navegação. Responde pelo OpenRouter com o modelo do espaço (PD-088) e aceita imagens (PD-089).
- `🔔 Notificações` (PD-037 · PD-093) fica ao lado, em toda tela: avisos do banco, por pessoa, da empresa aberta e do espaço (achado novo em Precisa de ação, falha de conexão, saldo baixo ou esgotado, convite aceito, relatório pronto, resumo da IA, certificado, andamento de pedido de serviço). Leva ao item e marca como lida. Não é item de navegação nem destino.
- Cada tela cuida da própria lacuna de fonte e da própria falha de leitura ("Não foi possível carregar X." com "Tentar de novo"). A lacuna genérica que a shell punha no lugar das telas de dado saiu (PD-087).
- O navegador guarda só preferência de interface (submenu fechado, visão escolhida, favoritos de agentes, rascunho · PD-087). Saíram o estado das empresas de exemplo, "Restaurar dados de exemplo" e as simulações de falha e de saldo.

## Navegação (decidida)

Menu do The Growth OS (PD-103, substitui o da PD-065). ● item · ○ subitem; o pai de um submenu abre e fecha a lista (aberta por padrão).

```
APP                                                    [🔔] no topo · bolinha da IA no canto, em toda tela (PD-037 · PD-093 · PD-208)
│
● Início                      cabine (frase do mês) · conversa cinema · 5 números · cascata da meta · Insights   PD-001 · PD-083 · PD-135 · PD-136 · PD-137 · PD-185 · PD-186
│   │                         sem dado: Comece por aqui (a mesma lista do /onboarding?passos=1)
│   └── Achados  (fora do menu) "alertas e oportunidades": Feed → Achado → decisão registrada · Insights › Ver todos   PD-004 · PD-008
│
● Agentes                     era Marketing OS · barra de conversas · o pedido no centro e os cartões (= Nova conversa) · conversa com o agente   PD-058 · PD-090 · PD-103 · PD-141
│
● Inteligência                abre e fecha · "constrói, explora e analisa" (o Início resume e acompanha)
│   ○ Dashboards              "o que você quer saber?" · favoritos · 28 modelos por tema · por prompt · link com leitura e IA · taxonomia   PD-091 · PD-145 · PD-146 · PD-151
│   │   ├── Marketing          → Desempenho · Visão geral (Meta Ads)                                     PD-013 · PD-083
│   │   │   └── Detalhe da campanha   conjunto → anúncios inline · anúncios e criativos                  PD-015
│   │   ├── Geração de demanda → Desempenho · Aquisição
│   │   ├── Mídia paga         → Desempenho · Mídia                                                       PD-049
│   │   ├── E-commerce         → E-commerce (fora do menu): "Nenhuma loja conectada" até haver conector   PD-065 · PD-095
│   │   │                        abas Visão geral · Produtos · Clientes · Auditoria                        PD-075
│   │   │   └── Detalhe do produto
│   │   ├── Campanhas que vendem/convertem · Criativos   → Dashboard (/dashboards/:id), com número       PD-091
│   │   ├── Meta Ads vs Google Ads · Pago vs orgânico · Produtos que mais vendem · Vendas
│   │   │                      → Dashboard, com o conector que falta e sem número                         PD-095
│   │   ├── Personalizados     Criar dashboard (/dashboards/novo: conversa → prévia → Salvar) → /dashboards/:id
│   │   └── Compartilhado      /compartilhado/:token, fora da shell, sem login, só leitura, vivo         PD-091 · PD-096
│   ○ Relatórios              criar conversando · para quem lê · retrato visual · versões · só por e-mail   PD-092 · PD-147 · PD-148 · PD-149
│   │   └── diálogos sobre a lista: Novo relatório (08.1), Execução (08.2), Novo resumo da IA (08.3) e Enviar agora (08.4)
│   ○ Metas                   metas por conversa · aceitar sugestões · cascata e progresso · regras fora da tela   PD-083 · PD-150
│
● Mercado                     abre e fecha · era Análise competitiva                                      PD-103
│   ○ Concorrentes            dado real (DataForSEO · SearchAPI): projeto pelo site em 4 etapas, concorrentes com dossiê,
│   │                         contas que anunciam e anúncios, e as telas do Ubersuggest (abas)                PD-110 a PD-116 · PD-190
│   │   ├── Anúncios          biblioteca dos anúncios dos concorrentes (Meta · Google · LinkedIn), coleta diária
│   │   ├── Tráfego · Palavras-chave · Backlinks · Posições · Auditoria do site      (abas de /competitors)
│   │   └── Concorrente       /competitors/c/:id · Novo projeto /competitors/novo
│   ○ Tendências              /trends: termos no Google Trends, relacionados, sites, perfis e notícias monitorados   PD-103 · PD-114
● Monitor de GEO/AEO          onde a marca aparece nas respostas de IA, com dado real (DataForSEO)    PD-117 · PD-220
│   └ abas (onda 1)           Visão geral /geo · Perguntas /geo/perguntas · Fontes /geo/fontes · Ações /geo/acoes; Configurar em gaveta
● Conhecimento                era Processos · galeria de documentos para baixar (Playbooks · Modelos · Planilhas · Ferramentas · Cargos)   PD-072 · PD-103
● Administração               abre e fecha
    ○ Integrações             Mídia · Análise do site · E-commerce (adicional) · CRM (adicional) · Inteligência artificial
    │                         ?categoria=midia | site | ecommerce | crm | ia · sem conector: "Em breve"    PD-074 · PD-088 · PD-095
    │   └── Inteligência artificial (14.1, ?categoria=ia)  chave da Anthropic, da OpenAI ou do OpenRouter, e o modelo   PD-088 · PD-130
    │       └── Conecte a sua IA (21, /conectar-ia, fora do menu): o conector MCP para o Claude e o ChatGPT   PD-132
    ○ Dados da empresa        /data · Resultado e conversões · Métricas · Taxonomia das campanhas · Padrão de nomes (?aba=resultado | metricas | taxonomia | padrao)   PD-212 · PD-213
    ○ Configurações           Espaço de trabalho (com Sistemas integrados e as Empresas) · Contexto da empresa (o dossiê) · Usuários e perfis · Notificações · Sua conta   PD-128 · PD-129 · PD-214
                              ├── Configuração inicial (/onboarding, fora do menu: criar a primeira empresa)
                              └── Comece por aqui (/onboarding?passos=1, fora do menu; botão em Configurações)

fora da shell, sem login: /compartilhado/:token (dashboard) · /certificados/:codigo (validação)
ocultos (PD-103): /learn, /learn/* e /services levam ao Início (Formações e Serviços seguem no código, fora do produto)
redirecionam: /routines → /reports (`?leitura=` vira `?resumo=`, `?nova=1` abre o Novo resumo da IA) · /crm → Integrações › CRM · /tools · /playbooks · /playbooks/:id → /processes
```

## Padrões transversais

```
Lacuna de fonte   a tela diz o conector que falta e o que vai mostrar; "Em breve" quando ele não existe   toda tela de dado    PD-095
Falha de leitura  "Não foi possível carregar X." · [Tentar de novo]                                       toda tela que lê     (FalhaDeLeitura)
Explorer          visão → métricas + filtros → gráfico → tabela → drill-down                              Desempenho          PD-017
Perguntar à IA    bolinha → painel flutuante (contexto fixado) → expandir · conversas da pessoa · imagens  toda tela      PD-089 · PD-208
Caixa de conversa uma só: campo · microfone (ditado pt-BR) · imagens · sugestões (components/conversa)   toda conversa       PD-105
Widgets           um formato e um renderizador (shared/widgets · components/widgets): chat, dashboards, relatórios, link   PD-104
Conversa          barra de conversas · Nova conversa · busca · grupos por data · renomear · fixar · excluir   Agentes          PD-090
Evidência         DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO                                          Inteligência · IA   PD-016
Agente            ação contextual: Campanha · Achado · documento de Conhecimento → /agents/:id?…          Agentes             PD-018
Custo de IA       créditos saem do produto: sem saldo nem custo na tela; o servidor mede o uso      Perguntar · Dashboards   PD-131
Beta              faixa "Beta · dados de exemplo" no topo; nada vai para a IA                             2 áreas             PD-087
```

## Agrupamentos

```
VER        Início (+ Achados) · Inteligência › Dashboards (Desempenho · E-commerce · Dashboard · personalizados · link público)
ENTENDER   Achados  (+ Perguntar à IA transversal)
AGIR       Agentes · Inteligência › Relatórios (relatórios e resumos da IA) · decisão registrada no achado
DIRIGIR    Inteligência › Metas
APRENDER   Conhecimento (galeria)
OPERAR     Administração › Integrações · Configurações · Comece por aqui
MERCADO    Concorrentes (anúncios, SEO, posições, auditoria) · Tendências
BETA       nenhuma área: Mercado › Concorrentes (PD-110) e o Monitor de GEO/AEO (PD-117) saíram do Beta em 20/10
```

## Módulos e responsabilidades

| Módulo | Responde | Não faz |
|---|---|---|
| Início | "como estou contra o plano, para onde vou, onde olhar agora": a frase do mês como título e a conversa que ocupa a página ao perguntar (PD-135 · PD-185 · PD-186), os números grandes, a cascata da meta e os Insights por cor, cada um com destino (PD-136 · PD-137); sem dado, o que falta para começar | análise profunda; montar blocos; visões que dependem de GA4, loja ou CRM (voltam com os conectores) |
| Comece por aqui | "o que falta para usar esta empresa de verdade": Meta Ads, IA, contexto, metas e equipe, com o estado de cada passo | bloquear o uso; configurar no lugar da tela dona do passo |
| Achados (do Início) | "o que precisa de atenção, por quê, o que fazer" | ser lista genérica de notificações; aplicar mudança na Meta Ads |
| Inteligência › Dashboards | "que visão pronta existe, para quem serve, e qual eu preciso que não existe": predefinidos da Meta Ads, criados por prompt, compartilhados por link (PD-091) | construtor de arrastar e soltar (PD-003); número de fonte não conectada |
| Desempenho (dashboard Marketing) | "quanto a mídia gastou e trouxe, onde, comparado a quê": Visão geral, Mídia e Aquisição | interpretar sozinho |
| E-commerce (dashboard, fora do menu) | hoje: dizer que nenhuma loja está conectada e o que a área vai mostrar (PD-095) | virar ERP; mostrar número sem loja |
| Perguntar à IA (transversal) | "explique · aprofunde · compare" no contexto da tela, também sobre um print | ser destino de navegação |
| Agentes (era Marketing OS) | "produza / analise X para mim", com o dado da empresa; retomar conversas pela barra (PD-090) | agir sozinho nas plataformas |
| Metas | definir o alvo do mês conversando ou aceitando a sugestão pelo mês passado, e ver a cascata, o progresso e a projeção (PD-054 · PD-150) | mostrar performance; período livre; benchmark de segmento inventado |
| Relatórios | empacotar e distribuir: relatório (números, guardado como retrato) ou resumo da IA, agendado ou na hora, no aplicativo e por e-mail (PD-092 · PD-149), criado conversando para quem lê (PD-147) | executar ações nas plataformas; link público (relatório é foto: vai por e-mail) |
| Conhecimento (era Processos) | baixar documentos prontos: playbooks, modelos, planilhas, ferramentas, cargos (PD-072) | virar gestão de projeto; gerar arquivo na hora |
| Mercado › Concorrentes | "quem disputa o meu público, o que anuncia, como está no Google contra mim": projeto pelo site, concorrentes, anúncios das três bibliotecas, as telas do Ubersuggest (PD-110 a PD-113) | gasto ou alcance de anúncio (as bibliotecas não mostram no Brasil); dado de exemplo; custo na tela |
| Mercado › Tendências | "o que o mercado está buscando agora": Google Trends dos termos, relacionados, sites, perfis e notícias monitorados (PD-114) | raspar rede social com login |
| Monitor de GEO/AEO (17G a 17G.5) | medir a presença da marca nas respostas do ChatGPT, do Gemini e do Google com IA; perguntas, marcas, IAs e agenda (PD-117 a PD-121); o que mudou, ações com agente e fontes por tipo (PD-220 a PD-227) | posição média (PD-121); mostrar custo |
| Administração › Integrações | conectar e acompanhar as fontes em cartões (Meta Ads, GA4, Search Console, Nuvemshop, RD Station CRM, HubSpot · PD-122 a PD-127) e a IA do espaço (chave da Anthropic, da OpenAI ou do OpenRouter, modelo, conector para o Claude e o ChatGPT · PD-130 · PD-132); dizer o que vem em breve (Google Ads, Shopify, Pipedrive · PD-095) | configurar a plataforma (Configurações) |
| Administração › Dados da empresa | dizer o que conta como resultado (o evento da Meta Ads), as métricas e como cada uma se calcula, a taxonomia das campanhas e o padrão de nomes da agência; o lugar que Metas, Dashboards e Contexto da empresa apontam (PD-212) | conectar fonte (Integrações); o dossiê do negócio (Configurações) |
| Administração › Configurações | espaço e empresas, sistemas integrados (lista e Trocar conta da Meta), o dossiê da empresa, pessoas e perfis (Administrador · Membro) com convites, notificações (PD-128 · PD-129) | escolher o modelo de IA (Integrações); plano e créditos (saíram · PD-131) |

## Hierarquia de entidades (experiência)

```
Espaço de trabalho  (de quem criou · PD-078; empresas do plano, até 3)
 │  IA do espaço: chave da Anthropic, da OpenAI ou do OpenRouter (cifrada) e modelo escolhido (PD-088 · PD-130) · reserva da plataforma com limite, sem créditos (PD-131)
 ├─ Empresa  (contexto · vocabulário: conversões e CPA ou leads e CPL · PD-048)   tudo abaixo é da empresa aberta (PD-042)
 │   ├─ Integrações  cartões por fonte (PD-122): Meta Ads · GA4 e Search Console (Google · PD-123) · Nuvemshop (PD-124) ·
 │   │               RD Station CRM e HubSpot (PD-125), uma conta cada; Google Ads · Shopify · Pipedrive "Em breve" (PD-095)
 │   ├─ Campanhas › Conjuntos › Anúncios (Meta Ads)
 │   ├─ Metas e regras de detecção · Achados (alerta · insight · oportunidade) com decisões
 │   ├─ Dashboards personalizados e links compartilhados (PD-091) · Relatórios, agendas e execuções · Resumos da IA (PD-092)
 │   ├─ Conversas com os agentes (PD-090) · pedidos de serviço (PD-094) · pessoas e convites (PD-053)
 └─ Pessoa   conversas do Perguntar à IA · imagens enviadas (PD-089) · notificações e preferências (PD-093)
             progresso, anotações e certificados em Formações · documentos baixados (PD-094) · preferências de interface
             o login da Meta é da pessoa: ao conectar, ela vê as contas a que tem acesso e escolhe a da empresa aberta
```

## Relações entre telas

```
Criar conta → /onboarding (criar a primeira empresa) → /onboarding?passos=1 Comece por aqui
Comece por aqui ──Meta Ads──→ Integrações ?categoria=midia   ──IA──→ Integrações ?categoria=ia   ──contexto──→ Configurações ?secao=context
                ──metas──→ Metas   ──equipe──→ Configurações ?secao=users   ──Ir para o Início──→ Início
Início ──cartão──→ Desempenho ?visao=…&metrica=…        Início sem dado ──→ Comece por aqui (no próprio Início)
Início ──caixa de conversa──→ conversa cinema no Início ──Abrir no Perguntar à IA──→ Perguntar à IA expandido (PD-135 · PD-186)
                                └──Voltar ao painel / Esc──→ Início (os números como estavam)
Início ──insight da IA──→ Detalhe da campanha | Desempenho ?metrica=… (conta inteira · PD-136)
Início ──Insights › Ver todos──→ Achados ──→ Achado ──Investigar──→ Desempenho | Detalhe da campanha ──→ Perguntar à IA
Achado ──Pedir ao <agente>──→ /agents/:id?achado=<id>       Campanha ──Pedir ao agente──→ /agents/:id?campanha=<id>
Achado · Campanha ──Criar relatório──→ Relatórios (com a entidade de origem)
Achado ──Registrar decisão──→ Acompanhamento (critério · data) ──na data──→ Resolvido | volta a Precisa de ação
Dashboards ──Marketing──→ Desempenho · Visão geral   ──Geração de demanda──→ Desempenho · Aquisição   ──Mídia paga──→ Desempenho · Mídia
Dashboards ──E-commerce──→ E-commerce (Nenhuma loja conectada) ──Conectar a Nuvemshop──→ Integrações ?categoria=ecommerce
E-commerce (Nuvemshop conectada) ──Abrir o dashboard E-commerce──→ /dashboards/ecommerce (PD-124)
Login da fonte ──volta──→ Integrações ?conectar=<fonte> (escolher propriedade ou site) · ?conectada=<fonte> (loja, portal)
Dashboards ──predefinido · personalizado──→ /dashboards/:id ──Compartilhar──→ link /compartilhado/:token (período móvel, revogável)
Dashboards ──Criar dashboard──→ /dashboards/novo (conversa → prévia → Salvar) ──→ /dashboards/:id
Dashboards ──O que você quer saber? (enviar)──→ /dashboards/novo com o pedido · ──Prontos que respondem──→ /dashboards/:id (PD-145)
link /compartilhado/:token ──Pergunte sobre este dashboard──→ a IA do dono do link, até o limite (PD-146)
Dashboard ──Pedir mudança──→ /dashboards/novo com o de origem (personalizado: nova versão; predefinido: personalizado novo)
Dashboard sem conector ──Ver em Integrações──→ Integrações ?categoria=… ("Em breve")
Desempenho · E-commerce ──caminho "Dashboards › …"──→ Dashboards        Achados ──caminho "Início › Achados"──→ Início
Integrações ──Conectar a Meta Ads──→ login da Meta ──volta──→ escolher a conta ──→ importar (primeira sincronização)
Integrações ──Conectar com o OpenRouter──→ login no OpenRouter (PKCE) ──volta──→ IA ligada · modelo ▾   | colar a chave
Telas de IA sem chave ──Conectar o OpenRouter──→ Integrações ?categoria=ia   (quem não gerencia: "peça a <nome>")
🔔 ──→ achado · Integrações (falha) · Créditos de IA · Configurações › Usuários · /reports?execucao= · /reports?resumo= · Serviços
Integrações ?categoria=ia ──Claude e ChatGPT──→ /conectar-ia (21)   app da IA ──login──→ /autorizar-ia (21.1) ──Permitir──→ app da IA
Agentes ──pedido no centro──→ a IA escolhe ──→ /agents/:id com o pedido enviado   (pergunta de número ──→ Perguntar à IA ao lado · PD-141)
Agentes ──Nova conversa──→ /agents ──cartão ou exemplo──→ /agents/:id ──primeiro envio──→ conversa na barra (?conversa=<id>)
Agentes ──Contexto da empresa · Ver o dossiê──→ /settings?secao=context   (PD-144)
Agentes barra ──conversa──→ /agents/:id?conversa=<id>   (renomear · fixar · excluir no ⋯)
Processos ──Baixar──→ arquivo (DOCX · XLSX · PDF)   ──Aplicar com agente──→ /agents/:id?material=<id> (o agente que roda · PD-142)   ──Precisa do GA4──→ Integrações
Formações ──Formação──→ Aula ──documentos──→ Processos   ──todas as aulas──→ certificado ──Copiar link──→ /certificados/:codigo
Formações ──Editar catálogo (equipe)──→ /learn/editar ──→ /learn/editar/:id (aulas, publicar, ver como aluno)
Serviços ──Solicitar──→ pedido da empresa no banco + e-mail ao time ──andamento──→ 🔔 · Seus pedidos
Relatórios ──Novo relatório | Novo resumo da IA──→ agenda e entrega ──execução──→ histórico · 🔔 · e-mail
Monitor de GEO/AEO ──Fazer com agente (onda 1)──→ agente com a pergunta, as respostas e as fontes · coleta pronta ──→ 🔔 (PD-223) · achado do GEO ──→ Início (onda 1)
Configurações ──Comece por aqui──→ /onboarding?passos=1   Configurações › Espaço de trabalho ──Modelo de IA──→ Integrações ?categoria=ia
Qualquer tela ──bolinha da IA──→ painel contextual flutuante ──→ conversa completa
```

## Inteligência — camadas (PD-008) e padrão de evidência (PD-016)

```
DETECÇÃO       regra · meta · limite · variação %        determinística, no banco (interno.detectar)
INTERPRETAÇÃO  o que significa, hipótese provável         IA
RECOMENDAÇÃO   o que fazer, com evidência                 IA apoiada por evidência
AÇÃO           Agente · decisão registrada · Relatório · Perguntar · adiar / resolver

Evidência (Inteligência e Perguntar à IA):  DADO → INTERPRETAÇÃO → HIPÓTESE → RECOMENDAÇÃO. Hipótese nunca vira causa.
A Meta Ads só tem leitura: nada é aplicado na conta; a ação proposta vira decisão registrada no achado.
```

## Perguntar à IA — capacidade transversal (PD-002 · PD-012 · PD-084 · PD-088 · PD-089)

```
qualquer tela
    ↓
[ Perguntar à IA ]            header, sempre visível
    ↓
painel contextual     CONTEXTO FIXADO: contexto da tela no momento da abertura
    ↓                 tela atrás muda → contexto NÃO troca sozinho → [Atualizar contexto] ou nova conversa
pergunta (+ até 4 imagens) → Copiloto no servidor (OpenRouter, modelo do espaço) consulta a Meta Ads com a sessão da pessoa
    ↓
resposta com dado, com widgets da biblioteca quando ver ajuda (mostrar_widget · PD-104 · PD-105) | sem dado ("Onde conferir")
falha → texto sem "dado:" e [Tentar de novo] · saudação → texto curto sem rótulo (PD-106)
expandir → conversa completa · conversas no banco, da pessoa, por empresa
estados: IA desligada → Conectar o OpenRouter (ou a quem pedir) · API fora → Tentar de novo · sem empresa → Criar empresa
```

| Tela | Contexto que acompanha |
|---|---|
| Início | empresa · período · indicadores vs meta |
| Desempenho | visão atual: métricas · filtros |
| Detalhe da campanha | campanha · período · achados ativos |
| Achado | achado + evidências |
| Dashboard · Relatórios | o que está aberto · período |
| Áreas Beta | só que a área tem dados de exemplo (os números de exemplo não vão para a IA) |

Resposta sempre no padrão de evidência (PD-016), com fonte · conta · período. A tela declara **a entidade** (campanha · achado) e a resposta consulta o dado dela na Meta Ads. Quando o número vem do print, a IA diz isso e compara com a Meta Ads (PD-089). Pergunta com premissa falsa é corrigida antes da resposta.

## Agentes (era Marketing OS) — organização (PD-058 · PD-085 · PD-090 · PD-140 a PD-144 · ADR-001)

Padrão ChatGPT e Claude.ai: barra de conversas à esquerda, a conversa ocupa o resto; "Nova conversa" abre a primeira tela: o pedido no centro (a IA chama o agente certo ou o copiloto) e os cartões dos agentes embaixo.

```
┌ Conversas ─────────────┬──────────────────────────────────────────────────────────┐
│ [Nova conversa]        │ /agents  O que vamos resolver hoje? [pedido 🎙 ↑]         │
│ [Buscar conversas    ] │ busca · Todos | Copilotos | Apresentações | Imagens · ☆   │
│ Fixadas                │ cartões: arte, nome, entrega, exemplo e o que falta       │
│  Plano de mídia nov  ⋯ │                                                           │
│ Hoje                   │ /agents/:id?conversa=<id>                                 │
│  Criativos da Prosp… ⋯ │ pedido → [o agente pergunta o que falta] → widgets        │
│ Ontem · 7 dias ·       │ → [Gerar …] → raciocínio → fontes → entrega               │
│ 30 dias · Antes        │ → pergunta sobre a entrega                                │
│  ⋯ renomear · fixar ·  │ → ação proposta → confirmar → decisão no achado           │
│    excluir             │ campo: texto + até 4 imagens (clipe · colar · arrastar)   │
└────────────────────────┴──────────────────────────────────────────────────────────┘
celular: a barra vira painel lateral, aberto pelo botão "Abrir as conversas" do topo
```

- Catálogo: 21 agentes, rodando no servidor pelo OpenRouter com o dado da Meta Ads e o contexto da empresa; os 17 que a Meta Ads sustenta entregam com número (PD-085). Agente que precisa de fonte que não existe diz isso e não cobra: Analista de funil e Especialista em rastreamento ("Precisa de GA4"), Analista de e-commerce ("Precisa de loja"); o Gestor de CRM entrega o modelo sem número. Sem a Meta Ads, os agentes que leem campanhas trabalham com o print ("Sem Meta Ads: lê o print" · PD-089).
- Chamada contextual (PD-018): `?campanha=` (Campanha › Pedir ao agente), `?achado=` (Achado › Pedir ao <agente>), `?material=` (Processos › Aplicar com agente). A conversa nasce com o contexto fixado.
- Título da conversa gerado pela IA no primeiro envio (troca o provisório só se a pessoa não renomeou); a conversa fica no banco, de quem conversou, na empresa. A tela manda só a mensagem nova, e o servidor grava o turno.
- Créditos saíram do produto (PD-131): nenhuma tela de Agentes mostra custo ou saldo.
- "Aplicar com agente" nunca leva a agente que não roda: sem a fonte, vai ao que faz o trabalho parecido (Analista de funil → Planejador de Growth) ou diz o que falta (PD-142).

## Implementação (PD-021) — rota ↔ tela ↔ arquivo

```
Shell        src/components/shell/app-shell.tsx      só com sessão (sem ela, /entrar); sem empresa, /onboarding; sem banco, "Configuração pendente"
                                                     SidebarProvider › AppSidebar + AppHeader + TrocaDeRota(<Outlet/>) (a tela entra em 180 ms · PD-163); cada tela cuida da própria lacuna
Sidebar      src/components/shell/app-sidebar.tsx     oceano (PD-086) · menu da PD-103 em nav.ts (`nav`, `beta` e `soon` nos itens e subitens); submenus fechados = preferência
                                                     `menu:recolhidos`; rotas fora do menu acendem o dono (`also`); rodapé: a pessoa logada, o perfil na empresa e Sair;
                                                     248px, o fundo do item ativo desliza entre os itens (PD-162 · PD-163); itens e ordem iguais
Empresa      src/components/shell/company-menu.tsx    empresas da pessoa (useConta); empresa aberta em lib/conta/empresa-aberta.ts; trocar = gravar e recarregar em `pathForSwitch`
Header       src/components/shell/app-header.tsx      [SidebarTrigger] [Empresa ▾] [Período ▾] [Comparação ▾] … [🔔] [Perguntar à IA]; sino em notifications-menu.tsx (app/notifications.tsx, do banco)
                                                     o menu do Período também tem a Comparação (no cabeçalho estreito, o único lugar dela · PD-162)
Cabeçalho    src/components/shell/cabecalho-da-pagina.tsx   caminho (só fora do menu) · h1 · resumo do dado · ações · abas que grudam ao rolar (PD-162)
Perguntar à IA  src/components/shell/ask-panel-empresa-real.tsx   painel não-modal + expandido; conversa em ask-conversation.tsx (carrega ao abrir); sem empresa: ask-panel-sem-dado.tsx
             src/components/shell/ask-context.tsx     contexto da tela (escopo + detalhes + entidade) via useAskScreenContext
Router       src/app/router.tsx                       createBrowserRouter; layout route "/" = AppShell
Dados        src/lib/conta/*                          hooks e chamadas da API (chamarApi, fetch simples); src/lib/ia/* tipos da resposta e sugestões

/                                   01  Início              features/home/home-screen.tsx › inicio-empresa-real.tsx · comece-por-aqui.tsx (sem dado)
/dashboards                         16  Dashboards          features/dashboards/dashboards-screen.tsx   (predefinidos · personalizados · PD-091)
/dashboards/novo                    16.2 Criar dashboard    features/dashboards/create-dashboard-screen.tsx   (lazy; AI Elements)
/dashboards/:dashboardId            16.1 Dashboard          features/dashboards/dashboard-screen.tsx   (predefinido por slug ou personalizado por id · Compartilhar)
/compartilhado/:token               16.3 Compartilhado      features/dashboards/shared-dashboard-screen.tsx   (lazy; fora da shell, sem login, só leitura)
/performance                        02  Desempenho          features/performance/performance-screen.tsx   (`?visao=` geral · midia · aquisicao · `?metrica=`)
/performance/campaigns/:campaignId  02.3 Campanha           features/performance/campaign-detail-screen.tsx   (conjuntos → anúncios · anúncios e criativos)
/commerce (+ /produtos · /clientes · /auditoria)  03  E-commerce   features/commerce/*   (sem loja: sem-loja.tsx em todas as abas · PD-095)
/commerce/products/:productId       03.2 Produto            features/commerce/product-detail-screen.tsx   (sem loja: sem-loja.tsx)
/intelligence                       04  Achados             features/intelligence/intelligence-screen.tsx   (fora do menu)
/intelligence/:insightId            04.1 Achado             features/intelligence/insight-detail-screen.tsx
/agents                             06  Agentes             features/agents/marketing-os.tsx (moldura com a barra de conversas) › catalogo.tsx (Nova conversa)   (lazy · PD-090)
/agents/:agentId                    06.1 Conversa           features/agents/conversa.tsx   (lazy; ?conversa= · ?campanha= · ?achado= · ?material=)
/goals                              07  Metas               features/goals/goals-screen.tsx
/relatorio/:token                   08.6 Relatório compartilhado  features/reports/relatorio-compartilhado-screen.tsx (fora da shell, sem login · PD-211)
/reports/imprimir/:execucao         08.6 PDF do relatório    features/reports/imprimir-relatorio-screen.tsx (fora da shell, a impressão do navegador)
/reports/:id/editar                 08.5 Editor do relatório  features/reports/editar-relatorio-screen.tsx (PD-211: o documento em blocos e a conversa)
/reports                            08  Relatórios          features/reports/reports-screen.tsx   (`?aba=` agendados | salvos | resumos | historico; `?execucao=` e `?resumo=` abrem 08.2;
                                                            `?novo=1` abre 08.1 e `?nova=1` abre 08.3 (features/routines/resumo-dialog.tsx))
/learn · /learn/* · /services        ocultos (PD-103)        app/redirects.tsx › OcultoRedirect: levam ao Início (as telas de features/learn e features/services ficam no código)
/certificados/:codigo               09.3 Validação          features/learn/certificate-validation-screen.tsx   (fora da shell, sem login)
/processes                          10  Conhecimento           features/processes/processes-screen.tsx   (`?categoria=` · `?q=` · `?item=`; catálogo em src/content/materiais.ts)
/competitors                        17  Concorrentes        features/competitors/competitors-screen.tsx   (abas em features/competitors/abas.ts)
/competitors/novo                   17.1 Novo projeto       features/competitors/novo-projeto-screen.tsx   (4 etapas; `?site=`)
/competitors/c/:id                  17.2 Concorrente        features/competitors/concorrente-screen.tsx
/competitors/anuncios               17.3 Anúncios           features/competitors/anuncios-screen.tsx   (`?concorrente=` · `?plataforma=` · `?formato=` · `?todos=1`)
/competitors/trafego · /palavras · /backlinks · /posicoes · /auditoria
                                    17.4 Telas do Ubersuggest   features/competitors/*-screen.tsx   (`?dominio=` · `?termo=` · `?aba=`)
/trends                             18  Tendências          features/trends/trends-screen.tsx   (`?termos=` · `?periodo=` · `?termo=`)
/geo                                17G Monitor de GEO/AEO   features/geo/geo-screen.tsx
/geo/perguntas                      17G.1 Perguntas e marcas   features/geo/perguntas-screen.tsx
/geo/fontes · /geo/acoes            17G.3 · 17G.4 (planejadas)   features/geo/*
/integrations                       14  Integrações         features/integrations/integrations-screen.tsx › integracoes-empresa-real.tsx   (`?categoria=` midia · site · ecommerce · crm · ia;
                                                            conectar-meta-dialog.tsx · ia-do-espaco.tsx; `?conectar=meta_ads` e `?ia=` na volta do login)
/integrations?categoria=ia          14.1 Inteligência artificial   features/integrations/ia-do-espaco.tsx   (grupo de 14 com contrato próprio: OpenRouter do espaço e o modelo · PD-088)
/onboarding                         11  Configuração inicial   features/onboarding/onboarding-screen.tsx › primeiro-acesso.tsx (sem empresa)
/onboarding?passos=1                11  Comece por aqui     features/onboarding/comece-por-aqui.tsx   (5 passos com o estado do banco)
/data                               22  Dados da empresa    features/dados/dados-screen.tsx   (`?aba=` resultado · metricas · taxonomia · padrao; taxonomia.tsx · suas-metricas.tsx · padrao-de-nomes.tsx)
/settings                           12  Configurações       features/settings/settings-screen.tsx   (`?secao=` workspace · context · users · notifications · account; contexto-da-empresa.tsx · conversa-do-dossie.tsx (lazy) · sistemas-integrados.tsx)
/conectar-ia                        21  Conecte a sua IA    features/conectar-ia/conectar-ia-screen.tsx   (lazy, fora do menu · PD-132)
/autorizar-ia                       21.1 Autorizar a IA     features/conectar-ia/autorizar-screen.tsx   (fora da shell, lazy; consentimento do OAuth do Supabase Auth)
/entrar · /criar-conta              20 · 20.1 Contas        features/conta/entrar-screen.tsx · criar-conta-screen.tsx   (fora da shell, lazy; sem sessão, toda rota vai a /entrar?voltar=)
/recuperar-senha · /nova-senha      20.2 Recuperar senha    features/conta/recuperar-senha-screen.tsx
/confirmar                          20.1 (link do e-mail)   features/conta/confirmar-screen.tsx
/convite/:token                     20.3 Aceitar convite    features/conta/convite-screen.tsx
/api/*                              API                     server/ + api/index.ts (Vercel Function · ADR-002 › Notas de implementação); /api/mcp é o conector MCP (PD-132)
/.well-known/oauth-*                API                     metadados do OAuth do conector (server/rotas/mcp.ts; vercel.json manda para a função)
```

Sem rota: Perguntar à IA (shell) · prévia da decisão (camada sobre 04.1).
Só em desenvolvimento: /dev/widgets, a galeria da biblioteca de widgets (PD-104), fora do build de produção.
Saiu na reforma de 16/10 (PD-087): a lacuna genérica da shell no lugar das telas de dado, as empresas de exemplo no seletor, Configurações › Dados de exemplo (Restaurar, Simular falha, Simular saldo), o onboarding de exemplo e o diálogo de conexão de exemplo para Google Ads, GA4, lojas e CRMs.

> Rótulos de navegação em pt-BR desde PD-023. As rotas (`/performance`, `/goals`) seguem em inglês por serem identificador técnico; as novas da reforma (`/compartilhado`, `/certificados`, `/learn/editar`) já nasceram em português.
