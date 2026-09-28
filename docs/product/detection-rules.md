# Detection Rules V1

Regras **determinísticas** que alimentam Intelligence (PD-008). Sem anomaly detection. Cada item do Feed = 1 regra × 1 entidade × 1 janela.
Status: estrutura validada · 2026-09-19

> **PROVISIONAL DEFAULTS** — todos os números desta tabela (thresholds, janelas, volumes mínimos, severidades) são valores provisórios para protótipo, seed e validação de UI e jornadas. **Não são decisões de negócio validadas.** Exigem calibração com dados reais. Sem PD por valor (PD-020).

## Propriedade (PD-020)

```
USER      edita metas (Goals) · ativa / desativa regras
PRODUCT   threshold · janela · volume mínimo · severity defaults
```
Sem tela `Intelligence › Rules` na V1.

## Convenções

```
Janela padrão     7d vs 7d anteriores (regras GOAL usam o período da meta; BUDGET usa o mês)
Volume mínimo     spend ≥ R$500 / 7d  ·  sessões ≥ 300 / 7d  ·  orders ≥ 20 / 7d   → abaixo disso a regra não abre item
Dedupe            1 item aberto por regra + entidade; reabre só após resolvido
Ciclo             open → seen → snoozed → resolved (auto quando o trigger deixa de valer por 7d)
Severidade        alta · média → PRECISA DE AÇÃO   |   info → PARA SABER   |   oportunidade → OPORTUNIDADES
Home              top 3 por severidade × recência
Evidence          sempre: fonte · conta · período · métrica · valor vs referência (+ o que a coluna Evidence lista)
```

## Regras

| # | Regra | Trigger | Evidence | Severidade | Onde aparece |
|---|---|---|---|---|---|
| **GOAL** | | | | | |
| G1 | Metric below goal | métrica de resultado (ROAS · Revenue · Conversions · CVR) abaixo da meta com ≥ 30% do período decorrido e gap ≥ 10% | valor vs meta · pacing (% período × % atingido) · tendência 7d | alta gap ≥ 20% ou < 7d p/ fim · média | Precisa de ação · Home · Goals |
| G2 | Metric above maximum goal | métrica de custo (CPL · CPA · Spend) acima da meta máxima ≥ 15% em 7d | valor vs meta · Δ 7d · entidade que mais contribui | alta ≥ 30% · média | Precisa de ação · Home · rail Campaign |
| G3 | Goal reached / on track | meta atingida antes do fim ou pacing ≥ 110% | valor vs meta · dias restantes | info | Para saber · Goals |
| **DELTA** | | | | | |
| D1 | Result metric down | ROAS · CVR · Conversions · Revenue caem ≥ 20% 7d vs 7d | Δ · série 14d · métricas correlatas (CPM · CTR · sessões) | alta ≥ 35% · média | Precisa de ação · rail da entidade |
| D2 | Cost metric up | CPL · CPA · CPM sobem ≥ 20% 7d vs 7d | Δ · série 14d · CTR · frequência · nível abaixo com pior valor (Ad Set / Ad Group) | alta ≥ 35% · média | Precisa de ação · rail Campaign |
| D3 | Positive delta | métrica de resultado sobe ≥ 20% | Δ · principal contribuinte (campanha · produto · canal) | info | Para saber · Home "What changed" |
| **BUDGET** | | | | | |
| B1 | Spend pacing above | gasto projetado do mês > budget / meta de spend em ≥ 10% | gasto até hoje · projeção · budget · campanhas que puxam | alta ≥ 25% · média | Precisa de ação · Home |
| B2 | Spend pacing below | gasto < 80% do esperado no mês | gasto vs esperado · ROAS atual vs meta | oportunidade se ROAS ≥ meta · info se não | Oportunidades / Para saber |
| **COMMERCE** | | | | | |
| C1 | Revenue / orders change | Revenue ou Orders da loja variam ≥ 20% 7d vs 7d | Δ · AOV · sessões · produtos que explicam | alta queda ≥ 35% · média queda · info alta | Precisa de ação / Para saber · Home |
| C2 | CVR drop with stable traffic | CVR (loja ou produto) cai ≥ 25% com sessões ±10% | funil GA4 por etapa (qual caiu) · dispositivo · fonte de tráfego | alta | Precisa de ação · rail Product |
| C3 | Product growth | Revenue ou Units do produto ≥ +30% 7d vs 7d | Δ · sessões · CVR · campanhas relacionadas (se tracking) | oportunidade | Oportunidades · Commerce |
| C4 | Product decline | Revenue ou Units do produto ≤ -30% 7d vs 7d | Δ · sessões · CVR · status / preço | média | Precisa de ação · rail Product |
| C5 | High traffic, low CVR | produto com sessões ≥ 2× mediana e CVR ≤ 50% da média da loja | sessões · CVR vs média · funil · landing | oportunidade | Oportunidades · Home · rail Product |
| C6 | Media promoting declining product | campanha ativa (spend ≥ mínimo) aponta para produto em C2 ou C4 · **requer tracking** (PD-019) | spend da campanha · Δ do produto · UTM / landing | alta | Precisa de ação · rail Campaign e Product |
| C7 | Out-of-stock product in the spotlight | produto (ou tamanho) esgotado em vitrine ou banner da loja (PD-075) | desde quando · visitas sem estoque (GA4) · onde está em destaque | média · sem destaque, só visitas: aparece em E-commerce › Produtos, sem achado | Precisa de ação · Auditoria · rail Product |
| **DATA QUALITY** | | | | | |
| Q1 | Source stale | último sync > 24h (mídia · GA4) ou > 6h (loja) | fonte · último sync · telas afetadas | média | Para saber · badge nas telas · Connections |
| Q2 | Sync / auth error | sync falhou ou autorização expirou | fonte · erro · desde quando | alta | Precisa de ação · Home · Connections |
| Q3 | Insufficient tracking / data | histórico < 7d · UTMs ausentes em ≥ 50% do tráfego pago · GA4 sem eventos de e-commerce · caminho de contato sem evento de conversão (empresa de lead: formulário · WhatsApp · PD-040; loja: botão de WhatsApp sem evento em alguma página · PD-075) | o que falta · quais regras ficam suprimidas | info | Para saber · CTA Agent Tracking · suprime C6 e funil |
| Q4 | Broken store link | link da loja em área de destaque (banner · vitrine) responde página não encontrada (PD-075) | link · destino · cliques desde a detecção | média | Precisa de ação · E-commerce › Auditoria |

## Fora da V1

- anomalias estatísticas · sazonalidade · tendência multi-semana (PD-008)
- previsão: o PRD vigente põe a análise preditiva na V1 dos planos Crescimento e Performance (§ 11 · § 23); no protótipo fica fora até Q42 (C24). A atribuição antiga a "PRD V2" estava errada.
- regras por SKU-variante · por dispositivo · por região
- thresholds editáveis por regra pelo usuário (PD-020)

## Relação com outros docs

- Feed / grupos: `screen-contracts.md` 04 · Insight Detail 04.1 (DETECÇÃO = esta tabela; INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO = IA sobre a Evidence)
- Metas e períodos: 07 Goals · `v1-scope.md`
- Tracking: PD-019
