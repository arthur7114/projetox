import type { Decision } from "@/app/triage-context"
import { fmt } from "@/lib/format"
import { goalProgress, goalStatus, goalStatusLabel, effectiveTarget } from "@/lib/goal-status"
import { aggregateProducts, findProduct, funnelDiagnosis, products, type Product } from "@/mocks/commerce"
import { SEVERITY_LABEL, type IntelligenceItem, type ItemStatus } from "@/mocks/intelligence"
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
// Empresa sem loja (PD-040): o corpo não cita receita nem ROAS, e a conversão é lead. As metas citadas
// vêm de Metas da empresa ativa, não de números da Norte escritos aqui.
const semReceita = !activeCompany.hasStore
const CONV = metricMeta.conversions.label
const alvo = (metric: string, fallback: number) => goals.find((g) => g.metric === metric && g.scope.label.startsWith("Empresa"))?.target ?? fallback
const CPL_META = alvo("CPL", 45)
const ROAS_META = alvo("ROAS", 4)
const ORDEM = { high: 0, medium: 1, info: 2, opportunity: 3 }

// Linhas de dado em prosa (revisão de slop · 2026-09-23): métricas separadas por vírgula, não por "·".
/** Primeira letra minúscula, menos em sigla ("Investimento" → "investimento"; "CPL" fica). */
const minuscula = (s: string) => (s.split(" ")[0] === s.split(" ")[0].toUpperCase() ? s : s.charAt(0).toLowerCase() + s.slice(1))
/** Métricas de uma linha de dado: "Investimento R$ 12.400, CPL R$ 52 (+21%), ROAS 3,1x". A primeira fica como veio. */
const metricas = (partes: (string | false)[]) => partes.filter((p): p is string => !!p).map((p, i) => (i ? minuscula(p) : p)).join(", ")
/** Fecha a frase sem dobrar o ponto (a recomendação do seed já termina em "."). */
const ponto = (s: string) => (/[.!?]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`)
/** "a, b e c". */
const lista = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}`)
/** "Receita −21%, sessões +2% e taxa de conversão −40% vs período anterior". Métrica sem variação fica de fora. */
const variacoes = (partes: [string, string | undefined | false][]) => {
  const com = partes.filter((p): p is [string, string] => !!p[1] && p[1] !== "—").map(([m, d], i) => `${i ? minuscula(m) : m} ${d}`)
  return com.length ? `${lista(com)} vs período anterior` : null
}
const roasTxt = (t: { roas: number }, delta?: string) => (semReceita ? false : `ROAS ${x(t.roas)}${delta ? ` (${delta})` : ""}`)

/** Rótulo de meta de goal-status, o mesmo de Metas e do Início ("dentro do teto", "no alvo"…). */
const rotulo = (valor: number, meta: number, higherIsBetter: boolean) => goalStatusLabel(goalStatus(valor, meta, higherIsBetter), higherIsBetter, false)

/** Escopo do relatório: o corpo não pode falar de mídia num relatório da loja, e vice-versa. */
function domainOf(scope: string): { midia: boolean; loja: boolean } {
  const s = scope.toLowerCase()
  if (s.startsWith("mídia") || s.startsWith("midia")) return { midia: true, loja: false }
  if (s.startsWith("e-commerce") || s.startsWith("loja")) return { midia: false, loja: activeCompany.hasStore }
  return { midia: true, loja: activeCompany.hasStore }
}

const alvoTxt = (g: { unit: string; target: number }) => (g.unit === "brl" ? brl(g.target) : g.unit === "x" ? x(g.target) : g.unit === "int" ? g.target.toLocaleString("pt-BR") : pct(g.target))

const goalNote = (kpi: string) => {
  const g = goals.find((y) => y.kpi === kpi)
  if (!g || g.current === null) return "sem meta"
  const st = goalStatus(g.current, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter)
  // Um rótulo só para Metas, Início e Relatórios (goal-status.ts): orçamento "dentro do ritmo", CPL "dentro do teto".
  return `${g.metric === "Orçamento" ? "orçamento" : "meta"} ${alvoTxt(g)} · ${goalStatusLabel(st, g.higherIsBetter, g.cumulative)}`
}

/** "Leads no ritmo da meta de 720." — métrica cumulativa lida por ritmo, com o rótulo de Metas. */
const ritmo = (kpi: string, nome: string) => {
  const g = goals.find((y) => y.kpi === kpi)
  if (!g || g.current === null) return `${nome} sem meta.`
  const label = goalStatusLabel(goalStatus(g.current, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter), g.higherIsBetter, g.cumulative)
  return label === "ritmo apertado" ? `${nome} com ritmo apertado para a meta de ${alvoTxt(g)}.` : `${nome} ${label} da meta de ${alvoTxt(g)}.`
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
  return { item, recomendacao: d ? `Decidido: ${ponto(d.text)} Verificar em ${d.followUp}.` : item?.recommendation?.text }
}

function precisaDeAcao(f: ReturnType<typeof fila>): Block {
  // O título já costuma nomear a entidade ("CVR do Vestido Midi Linho −40%"): o "em …" só entra quando falta.
  const linha = (i: IntelligenceItem) => `${i.title}${i.title.includes(i.entity.name) ? "" : ` em ${i.entity.name}`}, severidade ${SEVERITY_LABEL[i.severity]}. ${ponto(i.summary)}`
  return { title: "Precisa de ação", kind: "lista", items: f.acao.length ? f.acao.map(linha) : ["Nada precisa de ação agora."] }
}

/** Próximas ações = o que foi decidido e quando será verificado (PD-031). Antes era texto fixo. */
function proximasAcoes(f: ReturnType<typeof fila>, live: ReportLive | undefined): Block {
  const itens = f.decididos.map((i) => {
    const d = live?.decisionOf(i.id)
    return d ? `Decisão: ${ponto(d.text)} Verificar em ${d.followUp}: ${ponto(d.criterion)}` : `Verificar ${i.title} (${i.entity.name}).`
  })
  return { title: "Próximas ações", kind: "lista", items: itens.length ? itens : ["Nenhuma decisão em acompanhamento."] }
}

function campaignBody(c: Campaign, report: Report, live: ReportLive | undefined): Block[] {
  const has = (s: string) => report.sections.includes(s)
  const t = aggregate([c])
  const d = deltasFromSeries(dailySeries([c])) ?? campaignDeltas(c)
  const f = fila(live, `/performance/campaigns/${c.id}`)
  const { item: principal, recomendacao } = destaque(f, live)
  const cpl = rotulo(t.cpl, CPL_META, false)
  const roas = rotulo(t.roas, ROAS_META, true)
  const blocks: Block[] = []
  if (has("Resumo executivo"))
    blocks.push({
      title: "Resumo executivo",
      kind: "evidencia",
      dado: `${c.name} (${c.platform}): ${metricas([`investimento ${brl(t.spend)}`, `CPL ${brl(t.cpl)} (${d.cpl.delta})`, roasTxt(t, d.roas.delta)])}`,
      interpretacao: principal?.evidence.interpretacao ?? `CPL ${cpl} (meta da conta ${brl(CPL_META)})${semReceita ? "" : ` e ROAS ${roas} (meta ${x(ROAS_META)})`}.`,
      recomendacao,
    })
  if (has("Indicadores vs meta"))
    blocks.push({
      title: "Indicadores vs meta",
      kind: "kpis",
      kpis: [
        { label: "Investimento", value: brl(t.spend), note: `${d.spend.delta} vs anterior` },
        { label: CONV, value: t.conversions.toLocaleString("pt-BR"), note: `${d.conversions.delta} vs anterior` },
        { label: "CPL", value: brl(t.cpl), note: `meta da conta ${brl(CPL_META)} · ${cpl}` },
        ...(semReceita ? [] : [{ label: "ROAS", value: x(t.roas), note: `meta da conta ${x(ROAS_META)} · ${roas}` }]),
      ],
    })
  if (has("Campanhas")) blocks.push({ title: c.childLabel, kind: "lista", items: [...c.children].sort((a, b) => b.spend / (b.conversions || 1) - a.spend / (a.conversions || 1)).map((l) => `${l.name}: ${metricas([`investimento ${brl(l.spend)}`, `CPL ${brl(l.spend / (l.conversions || 1))}`, roasTxt({ roas: l.revenue / l.spend })])}`) })
  // O método (UTM e página de destino) aparece uma vez, no título, e não em cada produto.
  if ((has("Produtos") || has("Funil")) && activeCompany.hasStore) blocks.push({ title: "Produtos relacionados (UTM e página de destino)", kind: "lista", items: c.tracking === "ok" && c.relatedProducts?.length ? c.relatedProducts.map((p) => p.name) : ["Sem rastreamento confiável, não dá para ligar esta campanha a produtos."] })
  if (has("O que mudou")) blocks.push({ title: "O que mudou", kind: "lista", items: [variacoes([["Investimento", d.spend.delta], [CONV, d.conversions.delta], ["CPL", d.cpl.delta], ["ROAS", !semReceita && d.roas.delta]]) ?? "Sem comparação com o período anterior."] })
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
      dado: `${pr.name}: ${metricas([`receita ${brl(t.revenue)} (${pr.delta})`, `${t.orders.toLocaleString("pt-BR")} pedidos`, `taxa de conversão ${pct(t.cvr)}`])}`,
      interpretacao: principal?.evidence.interpretacao ?? (diag.weakest ? `A maior queda do funil está em ${diag.weakest.label}.` : "Funil sem etapa fora do padrão."),
      recomendacao,
    })
  if (has("Indicadores vs meta"))
    blocks.push({
      title: "Indicadores vs meta",
      kind: "kpis",
      kpis: [
        { label: "Receita", value: brl(t.revenue), note: `${pr.delta} vs anterior` },
        { label: "Pedidos", value: t.orders.toLocaleString("pt-BR"), note: pr.deltas?.orders?.delta ? `${pr.deltas.orders.delta} vs anterior` : "sem comparação" },
        { label: "Taxa de conversão", value: pct(t.cvr), note: "sem meta própria do produto" },
      ],
    })
  if (has("Produtos")) blocks.push({ title: "Produtos", kind: "lista", items: [`${pr.name}: ${brl(pr.revenue)}, ${pr.orders} pedidos, ${pr.delta} vs período anterior`] })
  if (has("Funil")) blocks.push({ title: "Funil", kind: "lista", items: diag.steps.map((s) => `${s.label} ${s.value.toLocaleString("pt-BR")}${s.rate !== null ? ` (${pct(s.rate * 100)}${s.vsPrev !== null ? `, ${fmt.delta(s.vsPrev)} vs anterior` : ""})` : ""}`) })
  if (has("O que mudou")) blocks.push({ title: "O que mudou", kind: "lista", items: [variacoes([["Receita", pr.delta], ["Sessões", pr.deltas?.sessions?.delta], ["Taxa de conversão", pr.deltas?.cvr?.delta]]) ?? "Sem comparação com o período anterior."] })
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
      ? metricas([`${CONV} ${media.conversions.toLocaleString("pt-BR")}`, `CPL ${brl(media.cpl)}`, `investimento ${brl(media.spend)}`, `taxa de conversão do site ${pct((100 * media.conversions) / siteSessions)}`])
      : metricas([dom.loja && `Receita ${brl(store.revenue)}`, dom.midia && `ROAS ${x(media.roas)}`, dom.midia && `CPL ${brl(media.cpl)}`, dom.loja && `Taxa de conversão ${pct(store.cvr)}`])
    const cplGap = Math.round((100 * media.cpl) / CPL_META - 100)
    const cplLeitura = cplGap > 0 ? `O CPL está ${cplGap}% acima da meta de ${brl(CPL_META)}.` : cplGap < 0 ? `O CPL está ${-cplGap}% abaixo da meta de ${brl(CPL_META)}.` : `O CPL está na meta de ${brl(CPL_META)}.`
    blocks.push({
      title: "Resumo executivo",
      kind: "evidencia",
      dado,
      // Receita e leads lidos de Metas por ritmo (goal-status), como no Início: antes "Receita acima do ritmo" era fixo.
      interpretacao: semReceita ? `${ritmo("leads", "Leads")} ${cplLeitura}` : dom.midia ? `${ritmo("revenue", "Receita")} ${cplLeitura}` : `O e-commerce converte a ${pct(store.cvr)} com ${store.sessions.toLocaleString("pt-BR")} sessões no período.`,
      recomendacao: f.acao[0]?.recommendation?.text ?? (dom.midia ? "Agir no conjunto de anúncios mais caro antes de mexer no orçamento total." : "Verificar o pagamento do produto com maior queda de conversão."),
    })
  }

  if (has("Indicadores vs meta")) {
    const kpis: Kpi[] = []
    if (dom.loja) kpis.push({ label: "Receita", value: brl(store.revenue), note: goalNote("revenue") }, { label: "Pedidos", value: store.orders.toLocaleString("pt-BR"), note: "sem meta" }, { label: "Taxa de conversão", value: pct(store.cvr), note: goalNote("cvr") })
    if (dom.midia && semReceita) kpis.push({ label: CONV, value: media.conversions.toLocaleString("pt-BR"), note: goalNote("leads") }, { label: "Investimento", value: brl(media.spend), note: goalNote("spend") }, { label: "CPL", value: brl(media.cpl), note: goalNote("cpl") }, { label: "Taxa de conversão do site", value: pct((100 * media.conversions) / siteSessions), note: goalNote("cvr") })
    else if (dom.midia) kpis.push({ label: "Investimento", value: brl(media.spend), note: goalNote("spend") }, { label: "ROAS", value: x(media.roas), note: goalNote("roas") }, { label: "CPL", value: brl(media.cpl), note: goalNote("cpl") })
    blocks.push({ title: "Indicadores vs meta", kind: "kpis", kpis })
  }

  if (has("Campanhas") && dom.midia) {
    const top = [...campaigns].sort((a, b) => b.spend - a.spend).slice(0, 4)
    blocks.push({ title: "Campanhas", kind: "lista", items: top.map((c) => `${c.name} (${c.platform}): ${metricas([`investimento ${brl(c.spend)}`, `CPL ${brl(c.spend / c.conversions)}`, roasTxt({ roas: c.revenue / c.spend })])}`) })
  }

  if (has("Produtos") && dom.loja) {
    const top = [...products].sort((a, b) => b.revenue - a.revenue).slice(0, 4)
    blocks.push({ title: "Produtos", kind: "lista", items: top.map((p) => `${p.name}: ${brl(p.revenue)}, ${p.orders} pedidos, ${p.delta} vs período anterior`) })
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
    const semRastreio = campaigns.filter((c) => c.tracking === "insufficient").length
    blocks.push({
      title: "O que mudou",
      kind: "lista",
      items: [
        dom.loja && `Receita ${brl(store.revenue)}, ${goalProgress(store.revenue, receitaMeta, true)}% da meta do mês`,
        dom.midia && semReceita && `${CONV} ${media.conversions.toLocaleString("pt-BR")}, ${goalProgress(media.conversions, leadsMeta, true)}% da meta do mês`,
        dom.midia && `Investimento ${brl(media.spend)}, ${Math.round((100 * media.spend) / orcamento)}% do orçamento`,
        // Zero não aparece: sem campanha sem rastreamento, a linha sai.
        dom.midia && semRastreio > 0 && `${semRastreio} ${semRastreio === 1 ? "campanha" : "campanhas"} sem rastreamento confiável`,
      ].filter((s): s is string => Boolean(s)),
    })
  }

  if (has("Precisa de ação")) blocks.push(precisaDeAcao(f))

  if (has("Recomendações")) {
    const daFila = f.acao.map((i) => i.recommendation?.text).filter((s): s is string => !!s)
    blocks.push({ title: "Recomendações", kind: "lista", items: daFila.length ? daFila : [dom.midia && "Renovar criativos no conjunto de anúncios mais caro.", dom.midia && (semReceita ? "Levar orçamento para a plataforma com menor CPL." : "Levar orçamento para a plataforma com melhor ROAS."), dom.loja && "Investigar a queda entre carrinho e pagamento."].filter((s): s is string => Boolean(s)) })
  }

  if (has("Próximas ações")) blocks.push(proximasAcoes(f, live))

  return blocks
}
