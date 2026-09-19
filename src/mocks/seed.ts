// Seed da company Acme para o protótipo navegável. Números e itens são fictícios
// e seguem os PROVISIONAL DEFAULTS de docs/product/detection-rules.md.

export type Domain = "commerce" | "growth"

export type Kpi = {
  id: string
  domain: Domain
  label: string
  value: string
  /** Δ vs período de comparação, já formatado (+12% · -4% · +0,3pp). */
  delta: string
  /** Direção do Δ em relação ao que é bom para a métrica. */
  deltaTone: "good" | "bad" | "neutral"
  goal?: { label: string; status: "on-track" | "at-risk" | "below" }
  to: string
}

export type Severity = "high" | "medium"

export type AttentionItem = {
  id: string
  severity: Severity
  title: string
  entity: string
  source: string
  since: string
  evidence: string
  to: string
}

export type EvidenceLayer = "dado" | "interpretacao" | "hipotese" | "recomendacao"

export type ChangeItem = {
  id: string
  dado: string
  interpretacao?: string
  hipotese?: string
  recomendacao?: string
}

export type Opportunity = {
  id: string
  title: string
  evidence: string
  domain: Domain
  actionLabel: string
  to: string
}

export type TrendPoint = { day: string; revenue: number; spend: number }

export const company = { id: "acme", name: "Acme" }

export const period = {
  label: "Sep 01–30",
  comparison: "vs período anterior",
  dataUntil: "19 Set",
}

// Uma frase executiva gerada (mock) a partir de KPIs vs meta + itens em atenção.
export const summary =
  "Receita cresce e ROAS está na meta. 2 pontos precisam de atenção hoje; CPL segue acima da meta."

export const kpis: Kpi[] = [
  { id: "revenue", domain: "commerce", label: "Revenue", value: "R$ 180.000", delta: "+12%", deltaTone: "good", goal: { label: "meta R$ 200.000", status: "on-track" }, to: "/commerce" },
  { id: "orders", domain: "commerce", label: "Orders", value: "1.240", delta: "+9%", deltaTone: "good", to: "/commerce" },
  { id: "cvr", domain: "commerce", label: "CVR", value: "2,1%", delta: "+0,3pp", deltaTone: "good", to: "/commerce" },
  { id: "spend", domain: "growth", label: "Spend", value: "R$ 42.000", delta: "+8%", deltaTone: "neutral", goal: { label: "budget R$ 45.000", status: "on-track" }, to: "/performance" },
  { id: "roas", domain: "growth", label: "ROAS", value: "4,3x", delta: "+6%", deltaTone: "good", goal: { label: "meta 4,0x", status: "on-track" }, to: "/performance" },
  { id: "cpl", domain: "growth", label: "CPL", value: "R$ 50", delta: "-4%", deltaTone: "good", goal: { label: "meta R$ 45", status: "below" }, to: "/performance" },
]

export const attention: { total: number; items: AttentionItem[] } = {
  total: 7,
  items: [
    { id: "mock-cpl-campaign-x", severity: "high", title: "CPL +21%", entity: "Campanha X", source: "Meta Ads", since: "7d", evidence: "CPM +18% nos últimos 7 dias", to: "/intelligence/mock-cpl-campaign-x" },
    { id: "mock-roas-google", severity: "high", title: "ROAS 3,4x abaixo da meta 4,0x", entity: "Todas as campanhas", source: "Google Ads", since: "3d", evidence: "CVR -0,4pp com cliques estáveis", to: "/intelligence/mock-roas-google" },
    { id: "mock-cvr-product-z", severity: "medium", title: "CVR do Produto Z -40%", entity: "Produto Z", source: "Commerce", since: "5d", evidence: "Sessões estáveis, checkout -45%", to: "/intelligence/mock-cvr-product-z" },
  ],
}

export const changes: ChangeItem[] = [
  { id: "c1", dado: "Receita +12%", interpretacao: "Campanha Y concentrou a maior parte do crescimento.", recomendacao: "Avaliar aumento gradual do orçamento de Y." },
  { id: "c2", dado: "CPL +21% na Campanha X", interpretacao: "O CPM subiu 18% com CTR estável: o clique ficou mais caro.", hipotese: "Saturação do público Lookalike 1% (frequência 3,8) pode estar contribuindo." },
  { id: "c3", dado: "Sessões da loja +8%, CVR +0,3pp", interpretacao: "Crescimento de receita veio de mais tráfego e melhor conversão, não de ticket." },
  { id: "c4", dado: "Spend 62% do budget previsto em Google Ads", interpretacao: "Ritmo de gasto abaixo do planejado com ROAS acima da meta.", recomendacao: "Verificar limites de budget das campanhas de Google." },
]

export const opportunities: Opportunity[] = [
  { id: "mock-product-w", title: "Produto W", evidence: "Sessões +30%, CVR 0,8% (média da loja 2,1%)", domain: "commerce", actionLabel: "Explorar oportunidade", to: "/commerce/products/mock-product-w" },
  { id: "mock-google-budget", title: "Google Ads", evidence: "62% do budget previsto utilizado, ROAS 5,1x", domain: "growth", actionLabel: "Ver oportunidade", to: "/performance" },
]

// Série acumulada do mês (R$), mesmo eixo. Fecha em Revenue R$ 180.000 e Spend R$ 42.000
// no dia 19 (coerente com os KPIs); meta de revenue do mês = R$ 200.000.
export const trend: { goal: number; points: TrendPoint[] } = (() => {
  const shape = [5.2, 5.8, 6.1, 4.9, 5.5, 7.2, 8.1, 6.4, 6.0, 6.6, 7.0, 6.2, 5.9, 7.4, 8.8, 9.1, 7.7, 7.0, 6.3]
  const total = shape.reduce((a, b) => a + b, 0)
  const roasByDay = [3.6, 4.4, 4.4, 4.4, 4.4]
  let rev = 0
  let spend = 0
  const raw = shape.map((r, i) => {
    rev += (r / total) * 180_000
    spend += ((r / total) * 180_000) / roasByDay[i % roasByDay.length]
    return { day: `${String(i + 1).padStart(2, "0")} Set`, revenue: rev, spend }
  })
  const spendScale = 42_000 / raw[raw.length - 1].spend
  const points = raw.map((p) => ({ day: p.day, revenue: Math.round(p.revenue), spend: Math.round(p.spend * spendScale) }))
  return { goal: 200_000, points }
})()
