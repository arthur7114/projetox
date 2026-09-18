# Arquitetura de informação

Só experiência: navegação, módulos, agrupamentos, relações. Sem backend.
Status: **proposta v2 em validação** (PD-001..008) · nomes não são finais · itens ⚠ dependem de Q6–Q8 · 2026-09-18

## Regra

Produto modular. Nenhuma jornada `Home → X → Y → Z` é obrigatória. Entrada direta válida em Academy · Library · Performance · Agents · Reports.

## Contexto global

Toda tela opera sob `[Company ▾] [Período ▾]`. Conta / canal / loja são filtros locais.
`Ask Your Data` é um ponto de entrada persistente (botão/atalho em todas as telas) além da página.

## Navegação (proposta)

```
APP
│
├── Home                      Command Center + Intelligence              PD-001
│
├── Performance               Growth: Meta · Google Ads · GA4            PD-003
│   ├── Overview
│   ├── Explorer              período · métricas · dimensão · filtros · viz · drill-down
│   └── Campaigns
│       └── Campaign Detail
│
├── Commerce ⚠Q6              Shopify · Nuvemshop                        PD-006
│   ├── Overview              receita · pedidos · ticket · conversão
│   └── Products
│       └── Product Detail    venda × tráfego × mídia
│
├── Intelligence ⚠Q8          Feed → Detail → Action                     PD-004 · PD-008
│   ├── Feed                  alertas · insights · oportunidades
│   └── Insight Detail        detecção · interpretação · recomendação
│       └── Action Preview    estado atual → mudança → confirmar
│
├── Ask Your Data             página global (+ contextual em tudo)       PD-002
│
├── Agents                    ~5 capacidades, experiência-base           PD-005
│   ├── Hub
│   └── Agent Run
│
├── Goals                     metas por company · conta · canal · período
│
├── Reports                                                              PD-007
│   ├── List
│   ├── Report Setup          escopo · seções · agenda · destinatários
│   └── Report View           web · PDF · link
│
├── Learn ⚠Q7                                                            PD-007
│   ├── Academy
│   │   ├── Catalog & Paths
│   │   ├── Course
│   │   └── Lesson
│   └── Library
│       ├── Catalog
│       └── Asset Detail
│
├── (secundário, fora da nav)  Competitors · Services · Tools           PD-007
│
└── Settings
    ├── Workspace & Companies
    ├── Connections           Growth + Commerce · status · último sync
    ├── Company Context
    ├── Users & Roles
    ├── Notifications         in-app · e-mail
    ├── External AI           API · MCP · permissões
    └── Billing
```

## Agrupamentos

```
VER        Home · Performance · Commerce
ENTENDER   Intelligence · Ask Your Data
AGIR       Agents · Reports · Action Preview
DIRIGIR    Goals
APRENDER   Learn (Academy · Library)
OPERAR     Settings
```

## Módulos e responsabilidades

| Módulo | Responde | Não faz |
|---|---|---|
| Home | "como estou, o que mudou, onde olhar agora" | análise profunda |
| Performance | "quanto a mídia gastou e trouxe, onde, comparado a quê" | interpretar sozinho |
| Commerce | "quanto a loja vendeu, quais produtos, quem compra" | virar ERP / gestão de pedidos |
| Intelligence | "o que precisa de atenção, por quê, o que fazer" | ser lista genérica de notificações |
| Ask Your Data | "explique · aprofunde · compare" em qualquer contexto | substituir navegação |
| Agents | "produza / analise X para mim" | agir sozinho nas plataformas |
| Goals | definir alvo | mostrar performance |
| Reports | empacotar e distribuir | análise nova |
| Learn | aprender e pegar material | avaliar / recomendar cursos por IA (V2) |
| Settings | plataforma, conexões, contexto | — |

## Hierarquia de entidades (experiência)

```
Workspace
 └─ Company  (contexto · metas)
     ├─ Connections  Growth (Meta · Google Ads · GA4) · Commerce (Shopify · Nuvemshop)
     │    └─ Accounts / Properties / Stores
     ├─ Campaigns · Products
     ├─ Goals
     ├─ Intelligence items  (alerta · insight · oportunidade)
     ├─ Agent runs · Reports
     └─ Learning progress
```

## Relações entre telas

```
Home ──KPI Growth──→ Performance Overview        Home ──KPI Commerce──→ Commerce Overview
Home ──"needs attention"──→ Insight Detail ──Evidence──→ Performance | Commerce (filtrado) ──→ Ask
Performance ──→ Campaign Detail ──→ Ask "esta campanha" · Agent · Product(s) promovido(s)
Commerce ──→ Product Detail ──→ tráfego (GA4) · mídia (campanhas) · Ask · Agent (landing / criativo)
Insight Detail ──Recommendation──→ Action Preview ──confirmar──→ registro   |  Agent · Report · snooze
Goals ──→ Home (●) · Performance / Commerce (linha de meta) · Intelligence (regras)
Learn ──Lesson──→ Library asset ──→ Agent (aplicar) · Performance (verificar)
Reports ──→ Report View ──→ Ask "interprete" · Insight Detail (link)
```

## Intelligence — camadas (PD-008)

```
DETECÇÃO       regra · meta · limite · variação %        determinística
INTERPRETAÇÃO  o que significa, hipótese provável         IA
RECOMENDAÇÃO   o que fazer, com evidência                 IA apoiada por evidência
AÇÃO           Agent · ajuste (preview) · Report · Ask · ignorar / snooze
```

## Ask Your Data — pontos de entrada (PD-002)

| Onde | Pergunta implícita |
|---|---|
| Página Ask / atalho global | livre, sobre a company |
| Performance / Explorer · Commerce | "sobre os dados desta visão" |
| Insight Detail | "explique / aprofunde" |
| Campaign · Product ⚠Q4 | "analise isto" |
| Report ⚠Q4 | "interprete esta visualização" |

## Agents — organização (PD-005)

```
escolher capacidade → inputs (+ contexto da company) → output → refinar → salvar / exportar
```

Taxonomia inicial proposta (Q5): 1 Copy & Communication · 2 Creative & Landing Analysis · 3 Campaign & Media Planning · 4 Content & Editorial · 5 Tracking & UTM
