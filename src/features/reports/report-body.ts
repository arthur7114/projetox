import type { Decision } from "@/app/triage-context"
import { goalProgress, goalStatus, goalStatusLabel, effectiveTarget } from "@/lib/goal-status"
import { aggregateProducts, findProduct, funnelDiagnosis, products, type Product } from "@/mocks/commerce"
import type { IntelligenceItem, ItemStatus } from "@/mocks/intelligence"
import { activeCompany } from "@/mocks/companies"
import { PERIOD_ELAPSED, goals, siteSessions, type Report } from "@/mocks/misc"
import { aggregate, campaignDeltas, campaigns, dailySeries, deltasFromSeries, findCampaign, metricMeta, type Campaign } from "@/mocks/performance"

export type Kpi = { label: string; value: string; note: string }
export type Block = { title: string; kind: "evidencia"; dado: string; interpretacao: string; recomendacao?: string } | { title: string; kind: "kpis"; kpis: Kpi[] } | { title: string; kind: "lista"; items: string[] }

/** Estado vivo que o relatório cita: a fila de triagem e as decisões registradas. */
export type ReportLive = { items: IntelligenceItem[]; statusOf: (id: string) => ItemStatus; decisionOf: (id: string) => Decision | null }

const brl = (n: number) => `R$ ${Math.round(n).toLocaleString("pt-BR")}`
const x = (n: number) => `${n.toFixed(1).replace(".", ",")}x`
const pct = (n: number, d = 1) => `${n.toFixed(d).replace(".", ",")}%`
const SEV: Record<IntelligenceItem["severity"], string> = { high: "alta", medium: "média", info: "info", opportunity: "oportunidade" }
// Empresa sem loja (PD-040): o corpo não cita receita nem ROAS, e a conversão é lead. As metas citadas
// vêm de Metas da empresa ativa, não de números da Norte escritos aqui.
const semReceita = !activeCompany.hasStore
const CONV = metricMeta.conversions.label
const alvo = (metric: string, fallback: number) => goals.find((g) => g.metric === metric && g.scope.label.startsWith("Empresa"))?.target ?? fallback
const CPL_META = alvo("CPL", 45)
const ROAS_META = alvo("ROAS", 4)
const roasTxt = (t: { roas: number }, delta?: string) => (semReceita ? "" : ` · ROAS ${x(t.roas)}${delta ? ` (${delta})` : ""}`)
const ORDEM = { high: 0, medium: 1, info: 2, opportunity: 3 }

/** Escopo do relatório: o corpo não pode falar de mídia num relatório da loja, e vice-versa. */
function domainOf(scope: string): { midia: boolean; loja: boolean } {
  const s = scope.toLowerCase()
  if (s.startsWith("mídia") || s.startsWith("midia")) return { midia: true, loja: false }
  if (s.startsWith("e-commerce") || s.startsWith("loja")) return { midia: false, loja: activeCompany.hasStore }
  return { midia: true, loja: activeCompany.hasStore }
}

const goalNote = (kpi: string) => {
  const g = goals.find((y) => y.kpi === kpi)
  if (!g || g.current === null) return "sem meta"
  const st = goalStatus(g.current, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter)
  const alvo = g.unit === "brl" ? brl(g.target) : g.unit === "x" ? x(g.target) : g.unit === "int" ? g.target.toLocaleString("pt-BR") : pct(g.target)
  // Um rótulo só para Metas, Início e Relatórios (goal-status.ts): orçamento "dentro do ritmo", CPL "dentro do teto".
  return `${g.metric === "Orçamento" ? "orçamento" : "meta"} ${alvo} · ${goalStatusLabel(st, g.higherIsBetter, g.cumulative)}`
}

/** Itens da fila que o relatório cita: abertos que precisam de ação, e decididos em acompanhamento. */
function fila(live: ReportLive | undefined, to?: string) {
  const doEscopo = (live?.items ?? []).filter((i) => !to || i.entity.to === to)
  const status = (i: IntelligenceItem) => live?.statusOf(i.id) ?? i.status
  return {
    acao: doEscopo.filter((i) => status(i) === "open" && i.group === "action").sort((a, b) => ORDEM[a.severity] - ORDEM[b.severity]),
    abertos: doEscopo.filter((i) => status(i) === "open"),
    decididos: doEscopo.filter((i) => status(i) === "decided"),
  }
}

/** Item que o resumo cita: o de ação aberto; senão o decidido (com a decisão); senão o informativo. */
function destaque(f: ReturnType<typeof fila>, live: ReportLive | undefined) {
  const item = f.acao[0] ?? f.decididos[0] ?? f.abertos[0]
  const d = item && f.decididos.includes(item) ? live?.decisionOf(item.id) : null
  return { item, recomendacao: d ? `Decidido: ${d.text} · verificar em ${d.followUp}` : item?.recommendation?.text }
}

function precisaDeAcao(f: ReturnType<typeof fila>): Block {
  return { title: "Precisa de ação", kind: "lista", items: f.acao.length ? f.acao.map((i) => `${i.title} · ${i.entity.name} · ${SEV[i.severity]} · ${i.summary}`) : ["Nada precisa de ação agora."] }
}

/** Próximas ações = o que foi decidido e quando será verificado (PD-031). Antes era texto fixo. */
function proximasAcoes(f: ReturnType<typeof fila>, live: ReportLive | undefined): Block {
  const itens = f.decididos.map((i) => {
    const d = live?.decisionOf(i.id)
    return d ? `Verificar em ${d.followUp}: ${d.criterion} — decisão: ${d.text}` : `Verificar ${i.title} (${i.entity.name})`
  })
  return { title: "Próximas ações", kind: "lista", items: itens.length ? itens : ["Nenhuma decisão registrada em acompanhamento.", "Revisar os números em 7 dias."] }
}

function campaignBody(c: Campaign, report: Report, live: ReportLive | undefined): Block[] {
  const has = (s: string) => report.sections.includes(s)
  const t = aggregate([c])
  const d = deltasFromSeries(dailySeries([c])) ?? campaignDeltas(c)
  const f = fila(live, `/performance/campaigns/${c.id}`)
  const { item: principal, recomendacao } = destaque(f, live)
  const blocks: Block[] = []
  if (has("Resumo executivo"))
    blocks.push({
      title: "Resumo executivo",
      kind: "evidencia",
      dado: `${c.name} (${c.platform}): Investimento ${brl(t.spend)} · CPL ${brl(t.cpl)} (${d.cpl.delta})${roasTxt(t, d.roas.delta)}`,
      interpretacao: principal?.evidence.interpretacao ?? `CPL ${t.cpl <= CPL_META ? "dentro" : "acima"} da meta da conta (${brl(CPL_META)})${semReceita ? "" : ` e ROAS ${t.roas >= ROAS_META ? "dentro" : "abaixo"} da meta (${x(ROAS_META)})`}.`,
      recomendacao,
    })
  if (has("KPIs vs meta"))
    blocks.push({
      title: "KPIs vs meta",
      kind: "kpis",
      kpis: [
        { label: "Investimento", value: brl(t.spend), note: `${d.spend.delta} vs anterior` },
        { label: CONV, value: t.conversions.toLocaleString("pt-BR"), note: `${d.conversions.delta} vs anterior` },
        { label: "CPL", value: brl(t.cpl), note: `meta da conta ${brl(CPL_META)} · ${t.cpl <= CPL_META ? "na meta" : "fora da meta"}` },
        ...(semReceita ? [] : [{ label: "ROAS", value: x(t.roas), note: `meta da conta ${x(ROAS_META)} · ${t.roas >= ROAS_META ? "na meta" : "fora da meta"}` }]),
      ],
    })
  if (has("Campanhas")) blocks.push({ title: c.childLabel, kind: "lista", items: [...c.children].sort((a, b) => b.spend / (b.conversions || 1) - a.spend / (a.conversions || 1)).map((l) => `${l.name} · ${brl(l.spend)} · CPL ${brl(l.spend / (l.conversions || 1))}${roasTxt({ roas: l.revenue / l.spend })}`) })
  if ((has("Produtos") || has("Funil")) && activeCompany.hasStore) blocks.push({ title: "Produtos relacionados", kind: "lista", items: c.tracking === "ok" && c.relatedProducts?.length ? c.relatedProducts.map((p) => `${p.name} · por página de destino e UTM (não é atribuição)`) : ["Relação indisponível: campanha sem rastreamento confiável."] })
  if (has("O que mudou")) blocks.push({ title: "O que mudou", kind: "lista", items: [`Investimento ${d.spend.delta} · ${CONV} ${d.conversions.delta} · CPL ${d.cpl.delta}${semReceita ? "" : ` · ROAS ${d.roas.delta}`} vs período anterior`] })
  if (has("Precisa de ação")) blocks.push(precisaDeAcao(f))
  if (has("Recomendações")) blocks.push({ title: "Recomendações", kind: "lista", items: f.abertos.map((i) => i.recommendation?.text).filter((s): s is string => !!s).concat(f.abertos.length ? [] : ["Sem recomendação aberta para esta campanha."]) })
  if (has("Próximas ações")) blocks.push(proximasAcoes(f, live))
  return blocks
}

function productBody(pr: Product, report: Report, live: ReportLive | undefined): Block[] {
  const has = (s: string) => report.sections.includes(s)
  const t = aggregateProducts([pr])
  const f = fila(live, `/commerce/products/${pr.id}`)
  const { item: principal, recomendacao } = destaque(f, live)
  const diag = funnelDiagnosis(pr)
  const blocks: Block[] = []
  if (has("Resumo executivo"))
    blocks.push({
      title: "Resumo executivo",
      kind: "evidencia",
      dado: `${pr.name}: Receita ${brl(t.revenue)} (${pr.delta}) · ${t.orders.toLocaleString("pt-BR")} pedidos · taxa de conversão ${pct(t.cvr)}`,
      interpretacao: principal?.evidence.interpretacao ?? (diag.weakest ? `A maior queda do funil está em ${diag.weakest.label}.` : "Funil sem etapa fora do padrão."),
      recomendacao,
    })
  if (has("KPIs vs meta"))
    blocks.push({
      title: "KPIs vs meta",
      kind: "kpis",
      kpis: [
        { label: "Receita", value: brl(t.revenue), note: `${pr.delta} vs anterior` },
        { label: "Pedidos", value: t.orders.toLocaleString("pt-BR"), note: pr.deltas?.orders?.delta ? `${pr.deltas.orders.delta} vs anterior` : "sem Δ" },
        { label: "Taxa de conversão", value: pct(t.cvr), note: "sem meta própria do produto" },
      ],
    })
  if (has("Produtos")) blocks.push({ title: "Produtos", kind: "lista", items: [`${pr.name} · ${brl(pr.revenue)} · ${pr.orders} pedidos · ${pr.delta} vs período anterior`] })
  if (has("Funil")) blocks.push({ title: "Funil", kind: "lista", items: diag.steps.map((s) => `${s.label} ${s.value.toLocaleString("pt-BR")}${s.rate !== null ? ` (${pct(s.rate * 100)}${s.vsPrev !== null ? ` · ${s.vsPrev > 0 ? "+" : ""}${Math.round(s.vsPrev)}% vs anterior` : ""})` : ""}`) })
  if (has("O que mudou")) blocks.push({ title: "O que mudou", kind: "lista", items: [`Receita ${pr.delta} · Sessões ${pr.deltas?.sessions?.delta ?? "—"} · taxa de conversão ${pr.deltas?.cvr?.delta ?? "—"} vs período anterior`] })
  if (has("Precisa de ação")) blocks.push(precisaDeAcao(f))
  if (has("Recomendações")) blocks.push({ title: "Recomendações", kind: "lista", items: f.abertos.map((i) => i.recommendation?.text).filter((s): s is string => !!s).concat(f.abertos.length ? [] : ["Sem recomendação aberta para este produto."]) })
  if (has("Próximas ações")) blocks.push(proximasAcoes(f, live))
  return blocks
}

/**
 * Corpo do relatório derivado do escopo, das seções escolhidas e da fila viva. Antes era um literal
 * fixo (critique 08 · 2026-09-21); depois, "Precisa de ação" listava as três piores campanhas por CPL
 * em vez da fila real, "Próximas ações" era texto fixo e um relatório criado de uma campanha falava da
 * empresa inteira (análise de usabilidade · 2026-09-22). Seção não escolhida não aparece.
 */
export function buildReport(report: Report, live?: ReportLive): Block[] {
  if (report.entity?.kind === "campaign") {
    const c = findCampaign(report.entity.id)
    if (c) return campaignBody(c, report, live)
  }
  if (report.entity?.kind === "product") {
    const pr = findProduct(report.entity.id)
    if (pr) return productBody(pr, report, live)
  }

  const dom = domainOf(report.scope)
  const media = aggregate(campaigns)
  const store = aggregateProducts(products)
  const has = (s: string) => report.sections.includes(s)
  const blocks: Block[] = []
  const doDominio = (i: IntelligenceItem) => (dom.midia && i.domain === "Mídia") || (dom.loja && i.domain === "E-commerce") || i.domain === "Dados"
  const f = fila(live ? { ...live, items: live.items.filter(doDominio) } : undefined)

  if (has("Resumo executivo")) {
    const dado = semReceita
      ? [`${CONV} ${media.conversions.toLocaleString("pt-BR")}`, `CPL ${brl(media.cpl)}`, `Investimento ${brl(media.spend)}`, `taxa de conversão do site ${pct((100 * media.conversions) / siteSessions)}`].join(" · ")
      : [dom.loja && `Receita ${brl(store.revenue)}`, dom.midia && `ROAS ${x(media.roas)}`, dom.midia && `CPL ${brl(media.cpl)}`, dom.loja && `taxa de conversão ${pct(store.cvr)}`].filter(Boolean).join(" · ")
    const cplGap = Math.round((100 * media.cpl) / CPL_META - 100)
    const cplLeitura = cplGap > 0 ? `o CPL segue ${cplGap}% acima da meta de ${brl(CPL_META)}` : `o CPL está ${-cplGap}% abaixo da meta de ${brl(CPL_META)}`
    blocks.push({
      title: "Resumo executivo",
      kind: "evidencia",
      dado,
      interpretacao: semReceita
        ? `Leads ${goalNote("leads").split(" · ")[1] ?? "sem meta"} (${goalNote("leads").split(" · ")[0]} no mês); ${cplLeitura}, e a fila diz onde ele sobe.`
        : dom.midia
          ? `Receita acima do ritmo do mês; ${cplLeitura}, puxado pela campanha de maior investimento.`
          : `O e-commerce converte a ${pct(store.cvr)} com ${store.sessions.toLocaleString("pt-BR")} sessões no período.`,
      recomendacao: f.acao[0]?.recommendation?.text ?? (dom.midia ? "Agir no conjunto de anúncios mais caro antes de mexer no orçamento total." : "Verificar o pagamento do produto com maior queda de conversão."),
    })
  }

  if (has("KPIs vs meta")) {
    const kpis: Kpi[] = []
    if (dom.loja) kpis.push({ label: "Receita", value: brl(store.revenue), note: goalNote("revenue") }, { label: "Pedidos", value: store.orders.toLocaleString("pt-BR"), note: "sem meta" }, { label: "Taxa de conversão", value: pct(store.cvr), note: goalNote("cvr") })
    if (dom.midia && semReceita) kpis.push({ label: CONV, value: media.conversions.toLocaleString("pt-BR"), note: goalNote("leads") }, { label: "Investimento", value: brl(media.spend), note: goalNote("spend") }, { label: "CPL", value: brl(media.cpl), note: goalNote("cpl") }, { label: "Taxa de conversão do site", value: pct((100 * media.conversions) / siteSessions), note: goalNote("cvr") })
    else if (dom.midia) kpis.push({ label: "Investimento", value: brl(media.spend), note: goalNote("spend") }, { label: "ROAS", value: x(media.roas), note: goalNote("roas") }, { label: "CPL", value: brl(media.cpl), note: goalNote("cpl") })
    blocks.push({ title: "KPIs vs meta", kind: "kpis", kpis })
  }

  if (has("Campanhas") && dom.midia) {
    const top = [...campaigns].sort((a, b) => b.spend - a.spend).slice(0, 4)
    blocks.push({ title: "Campanhas", kind: "lista", items: top.map((c) => `${c.name} · ${c.platform} · ${brl(c.spend)} · CPL ${brl(c.spend / c.conversions)}${roasTxt({ roas: c.revenue / c.spend })}`) })
  }

  if (has("Produtos") && dom.loja) {
    const top = [...products].sort((a, b) => b.revenue - a.revenue).slice(0, 4)
    blocks.push({ title: "Produtos", kind: "lista", items: top.map((p) => `${p.name} · ${brl(p.revenue)} · ${p.orders} pedidos · ${p.delta} vs período anterior`) })
  }

  if (has("Funil") && dom.loja) {
    const fu = products.reduce((a, p) => ({ sessions: a.sessions + p.funnel.sessions, addToCart: a.addToCart + p.funnel.addToCart, checkout: a.checkout + p.funnel.checkout, orders: a.orders + p.funnel.orders }), { sessions: 0, addToCart: 0, checkout: 0, orders: 0 })
    const r = (n: number) => pct((100 * n) / fu.sessions)
    blocks.push({ title: "Funil", kind: "lista", items: [`Sessões ${fu.sessions.toLocaleString("pt-BR")}`, `Carrinho ${fu.addToCart.toLocaleString("pt-BR")} (${r(fu.addToCart)})`, `Pagamento ${fu.checkout.toLocaleString("pt-BR")} (${r(fu.checkout)})`, `Pedidos ${fu.orders.toLocaleString("pt-BR")} (${r(fu.orders)})`] })
  }

  if (has("O que mudou")) {
    const orcamento = alvo("Orçamento", media.spend)
    const receitaMeta = alvo("Receita", store.revenue)
    const leadsMeta = alvo("Leads", media.conversions)
    blocks.push({ title: "O que mudou", kind: "lista", items: [dom.loja && `Receita ${brl(store.revenue)} · ${goalProgress(store.revenue, receitaMeta, true)}% da meta do mês`, dom.midia && semReceita && `${CONV} ${media.conversions.toLocaleString("pt-BR")} · ${goalProgress(media.conversions, leadsMeta, true)}% da meta do mês`, dom.midia && `Investimento ${brl(media.spend)} em ${Math.round((100 * media.spend) / orcamento)}% do orçamento`, dom.midia && `${campaigns.filter((c) => c.tracking === "insufficient").length} ${campaigns.filter((c) => c.tracking === "insufficient").length === 1 ? "campanha" : "campanhas"} sem rastreamento confiável`].filter((s): s is string => Boolean(s)) })
  }

  if (has("Precisa de ação")) blocks.push(precisaDeAcao(f))

  if (has("Recomendações")) {
    const daFila = f.acao.map((i) => i.recommendation?.text).filter((s): s is string => !!s)
    blocks.push({ title: "Recomendações", kind: "lista", items: daFila.length ? daFila : [dom.midia && "Renovar criativos no conjunto de anúncios mais caro.", dom.midia && (semReceita ? "Levar orçamento para a plataforma com menor CPL." : "Levar orçamento para a plataforma com melhor ROAS."), dom.loja && "Investigar a queda entre carrinho e pagamento."].filter((s): s is string => Boolean(s)) })
  }

  if (has("Próximas ações")) blocks.push(proximasAcoes(f, live))

  return blocks
}
