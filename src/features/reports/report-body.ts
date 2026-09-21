import { goalProgress, goalStatus, effectiveTarget } from "@/lib/goal-status"
import { aggregateProducts, products } from "@/mocks/commerce"
import { PERIOD_ELAPSED, goals, type Report } from "@/mocks/misc"
import { aggregate, campaigns } from "@/mocks/performance"

export type Kpi = { label: string; value: string; note: string }
export type Block = { title: string; kind: "evidencia"; dado: string; interpretacao: string; recomendacao?: string } | { title: string; kind: "kpis"; kpis: Kpi[] } | { title: string; kind: "lista"; items: string[] }

const brl = (n: number) => `R$ ${Math.round(n).toLocaleString("pt-BR")}`
const x = (n: number) => `${n.toFixed(1).replace(".", ",")}x`
const pct = (n: number, d = 1) => `${n.toFixed(d).replace(".", ",")}%`

/** Escopo do relatório: o corpo não pode falar de mídia num relatório da loja, e vice-versa. */
function domainOf(scope: string): { midia: boolean; loja: boolean } {
  const s = scope.toLowerCase()
  if (s.startsWith("mídia") || s.startsWith("midia")) return { midia: true, loja: false }
  if (s.startsWith("e-commerce") || s.startsWith("loja")) return { midia: false, loja: true }
  return { midia: true, loja: true }
}

/**
 * Corpo do relatório derivado do escopo e das seções escolhidas. Antes era um literal fixo: abrir o
 * relatório da loja devolvia ROAS e CPL de mídia, e o de mídia devolvia receita da loja
 * (critique 08 · 2026-09-21). Seção não escolhida não aparece.
 */
export function buildReport(report: Report): Block[] {
  const dom = domainOf(report.scope)
  const media = aggregate(campaigns)
  const store = aggregateProducts(products)
  const has = (s: string) => report.sections.includes(s)
  const blocks: Block[] = []

  const goalNote = (kpi: string) => {
    const g = goals.find((x) => x.kpi === kpi)
    if (!g || g.current === null) return "sem meta"
    const st = goalStatus(g.current, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter)
    const alvo = g.unit === "brl" ? brl(g.target) : g.unit === "x" ? x(g.target) : pct(g.target)
    const label = g.cumulative ? (st === "on-track" ? "no ritmo" : st === "at-risk" ? "ritmo apertado" : "fora do ritmo") : st === "on-track" ? "na meta" : st === "at-risk" ? "no limite" : "fora da meta"
    return `meta ${alvo} · ${label}`
  }

  if (has("Resumo executivo")) {
    const dado = [dom.loja && `Receita ${brl(store.revenue)}`, dom.midia && `ROAS ${x(media.roas)}`, dom.midia && `CPL ${brl(media.cpl)}`, dom.loja && `taxa de conversão ${pct(store.cvr)}`].filter(Boolean).join(" · ")
    const cplGap = Math.round((100 * media.cpl) / 45 - 100)
    blocks.push({
      title: "Resumo executivo",
      kind: "evidencia",
      dado,
      interpretacao: dom.midia
        ? `Receita acima do ritmo do mês; o CPL segue ${cplGap}% acima da meta de ${brl(45)}, puxado pela campanha de maior investimento.`
        : `O e-commerce converte a ${pct(store.cvr)} com ${store.sessions.toLocaleString("pt-BR")} sessões no período.`,
      recomendacao: dom.midia ? "Agir no conjunto de anúncios mais caro antes de mexer no orçamento total." : "Verificar o pagamento do produto com maior queda de conversão.",
    })
  }

  if (has("KPIs vs meta")) {
    const kpis: Kpi[] = []
    if (dom.loja) kpis.push({ label: "Receita", value: brl(store.revenue), note: goalNote("revenue") }, { label: "Pedidos", value: store.orders.toLocaleString("pt-BR"), note: "sem meta" }, { label: "Taxa de conversão", value: pct(store.cvr), note: goalNote("cvr") })
    if (dom.midia) kpis.push({ label: "Investimento", value: brl(media.spend), note: goalNote("spend") }, { label: "ROAS", value: x(media.roas), note: goalNote("roas") }, { label: "CPL", value: brl(media.cpl), note: goalNote("cpl") })
    blocks.push({ title: "KPIs vs meta", kind: "kpis", kpis })
  }

  if (has("Campanhas") && dom.midia) {
    const top = [...campaigns].sort((a, b) => b.spend - a.spend).slice(0, 4)
    blocks.push({ title: "Campanhas", kind: "lista", items: top.map((c) => `${c.name} · ${c.platform} · ${brl(c.spend)} · CPL ${brl(c.spend / c.conversions)} · ROAS ${x(c.revenue / c.spend)}`) })
  }

  if (has("Produtos") && dom.loja) {
    const top = [...products].sort((a, b) => b.revenue - a.revenue).slice(0, 4)
    blocks.push({ title: "Produtos", kind: "lista", items: top.map((p) => `${p.name} · ${brl(p.revenue)} · ${p.orders} pedidos · ${p.delta} vs período anterior`) })
  }

  if (has("Funil") && dom.loja) {
    const f = products.reduce((a, p) => ({ sessions: a.sessions + p.funnel.sessions, addToCart: a.addToCart + p.funnel.addToCart, checkout: a.checkout + p.funnel.checkout, orders: a.orders + p.funnel.orders }), { sessions: 0, addToCart: 0, checkout: 0, orders: 0 })
    const r = (n: number) => pct((100 * n) / f.sessions)
    blocks.push({ title: "Funil", kind: "lista", items: [`Sessões ${f.sessions.toLocaleString("pt-BR")}`, `Carrinho ${f.addToCart.toLocaleString("pt-BR")} (${r(f.addToCart)})`, `Pagamento ${f.checkout.toLocaleString("pt-BR")} (${r(f.checkout)})`, `Pedidos ${f.orders.toLocaleString("pt-BR")} (${r(f.orders)})`] })
  }

  if (has("O que mudou")) {
    blocks.push({ title: "O que mudou", kind: "lista", items: [dom.loja && `Receita ${brl(store.revenue)} · ${goalProgress(store.revenue, 200_000, true)}% da meta do mês`, dom.midia && `Investimento ${brl(media.spend)} em ${Math.round((100 * media.spend) / 45_000)}% do orçamento`, dom.midia && `${campaigns.filter((c) => c.tracking === "insufficient").length} campanhas sem rastreamento confiável`].filter((s): s is string => Boolean(s)) })
  }

  if (has("Precisa de ação")) {
    const piores = [...campaigns].sort((a, b) => b.spend / b.conversions - a.spend / a.conversions).slice(0, 3)
    blocks.push({ title: "Precisa de ação", kind: "lista", items: piores.map((c) => `${c.name}: CPL ${brl(c.spend / c.conversions)} acima da meta de ${brl(45)}`) })
  }

  if (has("Recomendações")) {
    blocks.push({ title: "Recomendações", kind: "lista", items: [dom.midia && "Renovar criativos no conjunto de anúncios mais caro.", dom.midia && "Levar orçamento para a plataforma com melhor ROAS.", dom.loja && "Investigar a queda entre carrinho e pagamento."].filter((s): s is string => Boolean(s)) })
  }

  if (has("Próximas ações")) blocks.push({ title: "Próximas ações", kind: "lista", items: ["Revisar os números em 7 dias.", "Confirmar rastreamento das campanhas sem UTM."] })

  return blocks
}
