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
| G4 | Goal by slice off target (PD-213) | meta de um tipo de campanha ou de uma métrica sua: abaixo do ritmo, projeção acima do teto, abaixo da meta ou acima do teto | valor vs meta · esperado ou projeção · o nome da meta | alta gap ≥ 20% (≥ 25% na projeção, ≥ 30% no teto) ou < 7d p/ fim · média | Precisa de ação · Goals |
| G5 | Goal by slice reached / on track (PD-213) | a mesma meta atingida ou ≥ 110% do ritmo, no que soma e é melhor maior | valor vs meta · esperado | info | Para saber · Goals |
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

## Implementação na empresa real (fase 3 · PD-083 · 2026-10-01)

`interno.detectar` (`supabase/migrations/*_metas_e_achados.sql`) roda no banco a cada sincronização concluída ou com falha e a cada meta salva ou excluída. Entram as regras que a Meta Ads sustenta (Q82 A); C1 a C7, Q4 e a parte de UTM e GA4 da Q3 esperam a loja e o GA4.

```
D1 · D3   resultado (Conversões ou Leads) 7d vs 7d: ±20%, alta ≤ −35% · ROAS (só quem vende) −20%
          volume: investimento ≥ R$ 500 nos 7 dias e ≥ 10 resultados nos 7 anteriores
D2        CPA ou CPL +20% (≥ 5 resultados nos dois períodos) · CPM +20% (≥ 1.000 impressões nos dois), alta ≥ +35%
          D1 a D3 na conta e em cada campanha, com 14 dias fechados de dado
B1 · B2   com meta de Orçamento e ≥ 3 dias fechados no mês: projeção ≥ +10% (alta ≥ +25%) · gasto < 80% do esperado
G1 · G3   resultado, ROAS, CTR: com ≥ 30% do mês, abaixo do esperado em ≥ 10% (alta ≥ 20% ou < 7 dias para o fim)
          · no ritmo ou acima (≥ 110% do esperado) = G3
G2        CPA, CPL, CPM: os últimos 7 dias ≥ 15% acima do teto, alta ≥ 30%
G4 · G5   as metas por recorte (`interno.detectar_recortes` · PD-213): o mês até ontem, só as campanhas do tipo (ou o filtro
          da métrica sua), com ≥ 30% do mês e ≥ 3 dias fechados · o que soma e é melhor maior: abaixo do esperado ≥ 10% =
          G4, atingida ou ≥ 110% = G5 · o que soma e é melhor menor: projeção ≥ +10% = G4 · razão: ≥ 10% abaixo (melhor
          maior) ou ≥ 15% acima (melhor menor) = G4 · a métrica do achado é `recorte:<id>`, um por meta
Q1 · Q2   sem sincronizar há mais de 24 h · última rodada falhou ou a autorização expirou
Q3        conta com menos de 7 dias de dado · durante a primeira sincronização, só as regras Q rodam
fecha     D: depois de 7 dias sem disparar · B, G e Q: assim que deixam de valer (a meta por recorte excluída também)
```

Os números seguem provisórios (aviso no topo): calibrar com as primeiras contas reais.

## Fora da V1

- anomalias estatísticas · sazonalidade · tendência multi-semana (PD-008)
- previsão: o PRD vigente põe a análise preditiva na V1 dos planos Crescimento e Performance (§ 11 · § 23); no protótipo fica fora até Q42 (C24). A atribuição antiga a "PRD V2" estava errada.
- regras por SKU-variante · por dispositivo · por região
- thresholds editáveis por regra pelo usuário (PD-020)

## Relação com outros docs

- Feed / grupos: `screen-contracts.md` 04 · Insight Detail 04.1 (DETECÇÃO = esta tabela; INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO = IA sobre a Evidence)
- Metas e períodos: 07 Goals · `v1-scope.md`
- Tracking: PD-019
