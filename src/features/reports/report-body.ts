import type { Decision } from "@/app/triage-context"
import { fmt } from "@/lib/format"
import { goalProgress, goalStatus, goalStatusLabel, effectiveTarget } from "@/lib/goal-status"
import { goalFor } from "@/lib/kpi-goal"
import { aggregateProducts, findProduct, funnelDiagnosis, products, type Product } from "@/mocks/commerce"
import { SEVERITY_LABEL, type IntelligenceItem, type ItemStatus } from "@/mocks/intelligence"
import { activeCompany, vocab } from "@/mocks/companies"
import { PERIOD_ELAPSED, goals as seedGoals, siteSessions, type Goal, type Report } from "@/mocks/misc"
import { aggregate, campaignDeltas, campaigns, dailySeries, deltasFromSeries, findCampaign, type Campaign } from "@/mocks/performance"
import { trend } from "@/mocks/seed"
import { builtInDashboards, customSeed, summarize, type DashboardSpec } from "@/mocks/dashboards"
import { loadState } from "@/lib/persist"

export type Kpi = { label: string; value: string; note: string }

/**
 * Gráfico do bloco "Indicadores vs meta" (Q39 A): o acumulado do mês da métrica principal do escopo, com a
 * linha da meta de Metas. Relatório de uma campanha ou de um produto não tem: a meta do mês é da empresa.
 */
export type ReportChart = {
  /** Série acumulada de `trend.points` (seed.ts). */
  serie: "revenue" | "spend" | "leads"
  /** KPI da meta que dá a linha (`goalFor`): a mesma meta do Início. */
  kpi: "revenue" | "spend" | "leads"
  /** "Receita acumulada" · "Investimento acumulado" · "Leads acumulados". */
  nome: string
}

export type Block = { title: string; kind: "evidencia"; dado: string; interpretacao: string; recomendacao?: string } | { title: string; kind: "kpis"; kpis: Kpi[]; chart?: ReportChart } | { title: string; kind: "lista"; items: string[] }

/**
 * Estado vivo que o relatório cita: a fila de triagem, as decisões registradas e as metas de agora (mudar um
 * alvo em Metas muda o relatório e a linha do gráfico). Sem `goals`, valem as do seed.
 */
export type ReportLive = { items: IntelligenceItem[]; statusOf: (id: string) => ItemStatus; decisionOf: (id: string) => Decision | null; goals?: Goal[] }

const brl = (n: number) => `R$\u00a0${Math.round(n).toLocaleString("pt-BR")}`
const x = (n: number) => `${n.toFixed(1).replace(".", ",")}x`
const pct = (n: number, d = 1) => `${n.toFixed(d).replace(".", ",")}%`
// Empresa sem loja (PD-040): o corpo não cita receita nem ROAS, e a conversão é lead. As metas citadas
// vêm de Metas da empresa ativa, não de números da Norte escritos aqui.
const semReceita = !activeCompany.hasStore
// Vocabulário da empresa (Q35 A): a Norte vende (conversões e CPA), a clínica capta (leads e CPL). Os ids
// internos (`conversions` · `leads` · `cpl`) não mudam; muda o nome no texto.
const RESULTADO = vocab.resultado
const CUSTO = vocab.custo
const ORDEM = { high: 0, medium: 1, info: 2, opportunity: 3 }

// Linhas de dado em prosa (revisão de slop · 2026-09-23): métricas separadas por vírgula, não por "·".
/** Primeira letra minúscula, menos em sigla ("Investimento" → "investimento"; "CPA" fica). */
const minuscula = (s: string) => (s.split(" ")[0] === s.split(" ")[0].toUpperCase() ? s : s.charAt(0).toLowerCase() + s.slice(1))
/** Métricas de uma linha de dado: "Investimento R$ 12.400, CPA R$ 52 (+21%), ROAS 3,1x". A primeira fica como veio. */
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

type Escopo = "empresa" | "midia" | "ecommerce"
function escopoDe(scope: string): Escopo {
  const s = scope.toLowerCase()
  if (s.startsWith("mídia") || s.startsWith("midia")) return "midia"
  if (s.startsWith("e-commerce") || s.startsWith("loja")) return "ecommerce"
  return "empresa"
}

/** Escopo do relatório: o corpo não pode falar de mídia num relatório da loja, e vice-versa. */
function domainOf(scope: string): { midia: boolean; loja: boolean } {
  const e = escopoDe(scope)
  if (e === "midia") return { midia: true, loja: false }
  if (e === "ecommerce") return { midia: false, loja: activeCompany.hasStore }
  return { midia: true, loja: activeCompany.hasStore }
}

/**
 * Métrica principal do escopo, acumulada no mês (Q39 A): a empresa lê a receita (sem loja, os resultados da
 * mídia), a mídia lê o investimento contra o orçamento e o e-commerce lê a receita.
 */
function graficoDe(scope: string): ReportChart | undefined {
  const e = escopoDe(scope)
  if (e === "midia") return { serie: "spend", kpi: "spend", nome: "Investimento acumulado" }
  if (activeCompany.hasStore) return { serie: "revenue", kpi: "revenue", nome: "Receita acumulada" }
  return e === "empresa" ? { serie: "leads", kpi: "leads", nome: `${RESULTADO} ${vocab.feminino ? "acumuladas" : "acumulados"}` } : undefined
}

const alvoTxt = (g: { unit: string; target: number }) => (g.unit === "brl" ? brl(g.target) : g.unit === "x" ? x(g.target) : g.unit === "int" ? g.target.toLocaleString("pt-BR") : pct(g.target))

/**
 * Leitura das metas que o relatório cita, pelo KPI (`goalFor`): a meta de custo da Norte se chama "CPA" e a da
 * clínica "CPL", e as duas governam o KPI `cpl`. Antes a busca era pelo nome "CPL" e a da Norte caía no padrão.
 */
function leitorDeMetas(lista: Goal[]) {
  const meta = (kpi: string) => goalFor(lista, kpi)
  const alvo = (kpi: string, fallback: number) => meta(kpi)?.target ?? fallback
  const status = (g: Goal & { current: number }) => goalStatusLabel(goalStatus(g.current, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter), g.higherIsBetter, g.cumulative)
  /** "meta R$ 45 · acima do teto" — um rótulo só para Metas, Início e Relatórios (goal-status.ts). */
  const nota = (kpi: string) => {
    const g = meta(kpi)
    if (!g || g.current === null) return "sem meta"
    return `${g.metric === "Orçamento" ? "orçamento" : "meta"} ${alvoTxt(g)} · ${status({ ...g, current: g.current })}`
  }
  /** "Leads no ritmo da meta de 720." — métrica cumulativa lida por ritmo, com o rótulo de Metas. */
  const ritmo = (kpi: string, nome: string) => {
    const g = meta(kpi)
    if (!g || g.current === null) return `${nome} sem meta.`
    const label = status({ ...g, current: g.current })
    return label === "ritmo apertado" ? `${nome} com ritmo apertado para a meta de ${alvoTxt(g)}.` : `${nome} ${label} da meta de ${alvoTxt(g)}.`
  }
  return { alvo, nota, ritmo }
}
type Metas = ReturnType<typeof leitorDeMetas>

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
  // O título já costuma nomear a entidade ("Conversão do Vestido Midi Linho −40%"): o "em …" só entra quando falta.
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

function campaignBody(c: Campaign, report: Report, live: ReportLive | undefined, m: Metas): Block[] {
  const has = (s: string) => report.sections.includes(s)
  const t = aggregate([c])
  const d = deltasFromSeries(dailySeries([c])) ?? campaignDeltas(c)
  const f = fila(live, `/performance/campaigns/${c.id}`)
  const { item: principal, recomendacao } = destaque(f, live)
  const custoMeta = m.alvo("cpl", 45)
  const roasMeta = m.alvo("roas", 4)
  const custo = rotulo(t.cpl, custoMeta, false)
  const roas = rotulo(t.roas, roasMeta, true)
  const blocks: Block[] = []
  if (has("Resumo executivo"))
    blocks.push({
      title: "Resumo executivo",
      kind: "evidencia",
      dado: `${c.name} (${c.platform}): ${metricas([`investimento ${brl(t.spend)}`, `${CUSTO} ${brl(t.cpl)} (${d.cpl.delta})`, roasTxt(t, d.roas.delta)])}`,
      interpretacao: principal?.evidence.interpretacao ?? `${CUSTO} ${custo} (meta da conta ${brl(custoMeta)})${semReceita ? "" : ` e ROAS ${roas} (meta ${x(roasMeta)})`}.`,
      recomendacao,
    })
  // Sem gráfico: a meta do mês é da empresa, e o acumulado de uma campanha contra ela não diz nada.
  if (has("Indicadores vs meta"))
    blocks.push({
      title: "Indicadores vs meta",
      kind: "kpis",
      kpis: [
        { label: "Investimento", value: brl(t.spend), note: `${d.spend.delta} vs anterior` },
        { label: RESULTADO, value: t.conversions.toLocaleString("pt-BR"), note: `${d.conversions.delta} vs anterior` },
        { label: CUSTO, value: brl(t.cpl), note: `meta da conta ${brl(custoMeta)} · ${custo}` },
        ...(semReceita ? [] : [{ label: "ROAS", value: x(t.roas), note: `meta da conta ${x(roasMeta)} · ${roas}` }]),
      ],
    })
  if (has("Campanhas")) blocks.push({ title: c.childLabel, kind: "lista", items: [...c.children].sort((a, b) => b.spend / (b.conversions || 1) - a.spend / (a.conversions || 1)).map((l) => `${l.name}: ${metricas([`investimento ${brl(l.spend)}`, `${CUSTO} ${brl(l.spend / (l.conversions || 1))}`, roasTxt({ roas: l.revenue / l.spend })])}`) })
  // O método (UTM e página de destino) aparece uma vez, no título, e não em cada produto.
  if ((has("Produtos") || has("Funil")) && activeCompany.hasStore) blocks.push({ title: "Produtos relacionados (UTM e página de destino)", kind: "lista", items: c.tracking === "ok" && c.relatedProducts?.length ? c.relatedProducts.map((p) => p.name) : ["Sem rastreamento confiável, não dá para ligar esta campanha a produtos."] })
  if (has("O que mudou")) blocks.push({ title: "O que mudou", kind: "lista", items: [variacoes([["Investimento", d.spend.delta], [RESULTADO, d.conversions.delta], [CUSTO, d.cpl.delta], ["ROAS", !semReceita && d.roas.delta]]) ?? "Sem comparação com o período anterior."] })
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
/** Dashboard de origem (PD-070): predefinido ou personalizado guardado neste navegador. */
export function dashboardOf(id: string | undefined): DashboardSpec | undefined {
  if (!id) return undefined
  return builtInDashboards().find((d) => d.id === id) ?? loadState<DashboardSpec[]>("dashboards:personalizados", customSeed).find((d) => d.id === id)
}

export function buildReport(report: Report, live?: ReportLive): Block[] {
  // Relatório enviado a partir de um dashboard (PD-066 · PD-070): as peças dele abrem o corpo, uma seção por peça, e as
  // seções escolhidas vêm depois.
  const dash = dashboardOf(report.dashboardId)
  if (dash) {
    const pecas: Block[] = dash.widgets.map((w) => summarize(w)).map((s) => ({ title: s.title, kind: "lista", items: s.lines.length ? s.lines : ["Sem dado"] }))
    return [...pecas, ...buildReport({ ...report, dashboardId: undefined }, live)]
  }
  const m = leitorDeMetas(live?.goals ?? seedGoals)
  if (report.entity?.kind === "campaign") {
    const c = findCampaign(report.entity.id)
    if (c) return campaignBody(c, report, live, m)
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
  const custoMeta = m.alvo("cpl", 45)

  // Resumo do dia (PD-066): o relatório curto do WhatsApp, "investimento do dia + resultado". O dia é o último com
  // dado (19 set), tirado da série acumulada do Início: a diferença entre os dois últimos pontos.
  if (has("Resumo do dia")) {
    const [antes, ultimo] = trend.points.slice(-2)
    const gasto = ultimo.spend - antes.spend
    const resultado = ultimo.leads - antes.leads
    blocks.push({
      title: `Resumo do dia (${ultimo.day})`,
      kind: "kpis",
      kpis: [
        { label: "Investimento", value: brl(gasto), note: `no mês, ${brl(ultimo.spend)}` },
        { label: RESULTADO, value: resultado.toLocaleString("pt-BR"), note: `no mês, ${ultimo.leads.toLocaleString("pt-BR")}` },
        { label: CUSTO, value: resultado ? brl(gasto / resultado) : "—", note: `meta ${brl(custoMeta)}` },
      ],
    })
  }

  if (has("Resumo executivo")) {
    const dado = semReceita
      ? metricas([`${RESULTADO} ${media.conversions.toLocaleString("pt-BR")}`, `${CUSTO} ${brl(media.cpl)}`, `investimento ${brl(media.spend)}`, `taxa de conversão do site ${pct((100 * media.conversions) / siteSessions)}`])
      : metricas([dom.loja && `Receita ${brl(store.revenue)}`, dom.midia && `ROAS ${x(media.roas)}`, dom.midia && `${CUSTO} ${brl(media.cpl)}`, dom.loja && `Taxa de conversão ${pct(store.cvr)}`])
    const gap = Math.round((100 * media.cpl) / custoMeta - 100)
    const custoLeitura = gap > 0 ? `O ${CUSTO} está ${gap}% acima da meta de ${brl(custoMeta)}.` : gap < 0 ? `O ${CUSTO} está ${-gap}% abaixo da meta de ${brl(custoMeta)}.` : `O ${CUSTO} está na meta de ${brl(custoMeta)}.`
    blocks.push({
      title: "Resumo executivo",
      kind: "evidencia",
      dado,
      // Receita e resultados lidos de Metas por ritmo (goal-status), como no Início: antes "Receita acima do ritmo" era fixo.
      interpretacao: semReceita ? `${m.ritmo("leads", RESULTADO)} ${custoLeitura}` : dom.midia ? `${m.ritmo("revenue", "Receita")} ${custoLeitura}` : `O e-commerce converte a ${pct(store.cvr)} com ${store.sessions.toLocaleString("pt-BR")} sessões no período.`,
      recomendacao: f.acao[0]?.recommendation?.text ?? (dom.midia ? "Agir no conjunto de anúncios mais caro antes de mexer no orçamento total." : "Verificar o pagamento do produto com maior queda de conversão."),
    })
  }

  if (has("Indicadores vs meta")) {
    const kpis: Kpi[] = []
    if (dom.loja) kpis.push({ label: "Receita", value: brl(store.revenue), note: m.nota("revenue") }, { label: "Pedidos", value: store.orders.toLocaleString("pt-BR"), note: "sem meta" }, { label: "Taxa de conversão", value: pct(store.cvr), note: m.nota("cvr") })
    if (dom.midia && semReceita) kpis.push({ label: RESULTADO, value: media.conversions.toLocaleString("pt-BR"), note: m.nota("leads") }, { label: "Investimento", value: brl(media.spend), note: m.nota("spend") }, { label: CUSTO, value: brl(media.cpl), note: m.nota("cpl") }, { label: "Taxa de conversão do site", value: pct((100 * media.conversions) / siteSessions), note: m.nota("cvr") })
    else if (dom.midia) kpis.push({ label: "Investimento", value: brl(media.spend), note: m.nota("spend") }, { label: "ROAS", value: x(media.roas), note: m.nota("roas") }, { label: CUSTO, value: brl(media.cpl), note: m.nota("cpl") })
    blocks.push({ title: "Indicadores vs meta", kind: "kpis", kpis, chart: graficoDe(report.scope) })
  }

  if (has("Campanhas") && dom.midia) {
    const top = [...campaigns].sort((a, b) => b.spend - a.spend).slice(0, 4)
    blocks.push({ title: "Campanhas", kind: "lista", items: top.map((c) => `${c.name} (${c.platform}): ${metricas([`investimento ${brl(c.spend)}`, `${CUSTO} ${brl(c.spend / c.conversions)}`, roasTxt({ roas: c.revenue / c.spend })])}`) })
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
    const orcamento = m.alvo("spend", media.spend)
    const receitaMeta = m.alvo("revenue", store.revenue)
    const resultadosMeta = m.alvo("leads", media.conversions)
    const semRastreio = campaigns.filter((c) => c.tracking === "insufficient").length
    blocks.push({
      title: "O que mudou",
      kind: "lista",
      items: [
        dom.loja && `Receita ${brl(store.revenue)}, ${goalProgress(store.revenue, receitaMeta, true)}% da meta do mês`,
        dom.midia && semReceita && `${RESULTADO} ${media.conversions.toLocaleString("pt-BR")}, ${goalProgress(media.conversions, resultadosMeta, true)}% da meta do mês`,
        dom.midia && `Investimento ${brl(media.spend)}, ${Math.round((100 * media.spend) / orcamento)}% do orçamento`,
        // Zero não aparece: sem campanha sem rastreamento, a linha sai.
        dom.midia && semRastreio > 0 && `${semRastreio} ${semRastreio === 1 ? "campanha" : "campanhas"} sem rastreamento confiável`,
      ].filter((s): s is string => Boolean(s)),
    })
  }

  if (has("Precisa de ação")) blocks.push(precisaDeAcao(f))

  if (has("Recomendações")) {
    const daFila = f.acao.map((i) => i.recommendation?.text).filter((s): s is string => !!s)
    blocks.push({ title: "Recomendações", kind: "lista", items: daFila.length ? daFila : [dom.midia && "Renovar criativos no conjunto de anúncios mais caro.", dom.midia && (semReceita ? `Levar orçamento para a plataforma com menor ${CUSTO}.` : "Levar orçamento para a plataforma com melhor ROAS."), dom.loja && "Investigar a queda entre carrinho e pagamento."].filter((s): s is string => Boolean(s)) })
  }

  if (has("Próximas ações")) blocks.push(proximasAcoes(f, live))

  return blocks
}
