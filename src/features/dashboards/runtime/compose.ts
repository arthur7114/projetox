// O "modelo" do Criar dashboard (PD-070 · contrato 16.2): lê o pedido e escolhe peças da biblioteca. Com Mastra
// (ADR-001) isto vira um agente com a ferramenta "montar dashboard" sobre a mesma biblioteca; a tela não muda, porque
// só lê o stream de UIMessageChunk que sai daqui pelo `ScriptedTransport`.

import type { UIMessage, UIMessageChunk } from "ai"

import { dataStep, textSteps, uid, type Step as BaseStep } from "@/lib/scripted-stream"
import { activeCompany, vocab } from "@/mocks/companies"
import { crmFunnel } from "@/mocks/crm"
import { CUSTO_DASHBOARD } from "@/mocks/credits"
import { METRIC, type DashboardSpec, type Dimension, type MetricId, type Widget } from "@/mocks/dashboards"
import type { Platform } from "@/mocks/performance"

export type DashDataParts = {
  /** A prévia do dashboard montado: a tela renderiza as peças e oferece Salvar. */
  preview: { spec: DashboardSpec }
  /** Aviso na conversa (saldo, fonte ausente). */
  notice: { text: string; to?: string; toLabel?: string }
  suggestions: { items: string[] }
}
export type DashMeta = { credits?: number }
export type DashUIMessage = UIMessage<DashMeta, DashDataParts>
type Chunk = UIMessageChunk<DashMeta, DashDataParts>
type Step = BaseStep<Chunk>
export type ComposeEnv = { balance: number; /** Dashboard de origem, no "Pedir mudança": o novo substitui ele. */ de?: DashboardSpec }

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
const lista = new Intl.ListFormat("pt-BR", { style: "long", type: "conjunction" })
const data = <K extends keyof DashDataParts>(name: K, value: DashDataParts[K], delay = 0): Step => dataStep<Chunk, DashDataParts, K>(name, value, delay)

export const SUGESTOES = activeCompany.hasStore
  ? [`${vocab.resultado} e ${vocab.custo} por campanha da Meta`, "Produtos que mais vendem e a receita do mês", "Criativos com CTR baixo"]
  : [`${vocab.resultado} e ${vocab.custo} por campanha da Meta`, "Pago e orgânico com as sessões por canal", "Criativos com CTR baixo"]

/** Métricas citadas no pedido, na ordem em que aparecem. */
function metricasDe(t: string): MetricId[] {
  const achados: [number, MetricId][] = []
  const regra: [RegExp, MetricId][] = [
    [/investi|gasto|verba|orcamento/, "spend"],
    [/lead|conver|resultado|cadastro/, "conversions"],
    [/cpl|cpa|custo por (lead|aquisi|resultado)|custo\b/, "cpl"],
    [/roas|retorno/, "roas"],
    [/receita|faturamento|vend/, activeCompany.hasStore ? "revenue" : "conversions"],
    [/ctr|clique/, "ctr"],
    [/cpm/, "cpm"],
    [/impress|alcance/, "impressions"],
    [/frequencia|saturad|cansad/, "frequency"],
  ]
  for (const [re, m] of regra) {
    const i = t.search(re)
    if (i >= 0 && !achados.some(([, x]) => x === m)) achados.push([i, m])
  }
  return achados
    .sort((a, b) => a[0] - b[0])
    .map(([, m]) => m)
    .filter((m) => activeCompany.hasStore || (m !== "roas" && m !== "revenue"))
}

/**
 * Pedido → dashboard. Sem nada reconhecível, pergunta (não gasta). Pedido de CRM sem CRM, diz o que falta (não gasta).
 * Pedido de loja sem loja, idem.
 */
export function compose(pedido: string): { kind: "dashboard"; spec: DashboardSpec; resumo: string } | { kind: "pergunta"; texto: string } | { kind: "sem-fonte"; texto: string; to: string; toLabel: string } {
  const t = norm(pedido)
  const plataforma: Platform | undefined = /\bmeta\b|facebook|instagram/.test(t) && !/google/.test(t) ? "Meta Ads" : /google/.test(t) && !/\bmeta\b/.test(t) ? "Google Ads" : undefined
  const fonte = plataforma ?? "Meta Ads e Google Ads"
  const querCrm = /crm|reuni|avalia|funil de venda|venda fechada|tratamento|mql|qualificad/.test(t)
  const querLoja = /produto|loja|carrinho|pedido|estoque/.test(t)
  const querCriativo = /criativ|anuncio|peca/.test(t)
  const querOrganico = /organic|canal|trafego|sessao|sessoes|site/.test(t)
  const querSerie = /serie|mes|evolu|tendencia|dia a dia|acumulad/.test(t)
  const comparar = /\bvs\b|versus|compar|lado a lado|por plataforma/.test(t)
  let metricas = metricasDe(t)

  if (querCrm && !crmFunnel) return { kind: "sem-fonte", texto: `A ${activeCompany.name} não tem CRM conectado, então não há reuniões nem vendas para montar. O CRM é um conector adicional.`, to: "/integrations?categoria=crm", toLabel: "Conectar CRM" }
  if (querLoja && !activeCompany.hasStore) return { kind: "sem-fonte", texto: `A ${activeCompany.name} não tem loja conectada, então não há produtos nem pedidos para montar.`, to: "/integrations?categoria=ecommerce", toLabel: "Conectar loja" }
  if (!metricas.length && !querCrm && !querLoja && !querCriativo && !querOrganico && !comparar) return { kind: "pergunta", texto: `Quer ver o quê? Diga as métricas e como separar, por exemplo: “${SUGESTOES[0]}”.` }

  const widgets: Widget[] = []
  let dimensao: Dimension = comparar ? "plataforma" : "campanha"
  if (querCrm && crmFunnel) {
    widgets.push({ kind: "numeros", titulo: "Funil do mês", largura: 12, fonte: "RD Station CRM", kpis: ["vendas", "reunioes", "custoReuniao", "custoVenda"] })
    widgets.push({ kind: "funil", titulo: "Funil de vendas", largura: 6, fonte: "RD Station CRM", origem: "crm" })
    widgets.push({ kind: "tabela", titulo: "Campanhas no CRM", largura: 6, fonte: "RD Station CRM e mídia", dimensao: "campanha-crm", metricas: ["leadsCrm", "reunioes", "taxaReuniao"], ordenarPor: "reunioes" })
  }
  if (querLoja) {
    dimensao = "produto"
    const m: MetricId[] = ["revenueStore", "orders", "cvrStore"]
    widgets.push({ kind: "numeros", titulo: "Loja", largura: 12, fonte: "Shopify e GA4", metricas: m })
    widgets.push({ kind: "barras", titulo: "Receita por produto", largura: 6, fonte: "Shopify", metrica: "revenueStore", dimensao: "produto", limite: 5, ordem: /menos|pior|baixo/.test(t) ? "asc" : "desc" })
    widgets.push({ kind: "funil", titulo: "Funil da loja", largura: 6, fonte: "GA4 e Shopify", origem: "loja" })
    if (querSerie) widgets.push({ kind: "serie", titulo: "Receita no mês", largura: 12, fonte: "Shopify", serie: "revenue", nome: "Receita" })
  }
  if (querOrganico) {
    widgets.push({ kind: "numeros", titulo: "Site e marca", largura: 12, fonte: "GA4 e Instagram (conexão da Meta)", kpis: ["sessions", "pageviews", "sessionTime", "followers"] })
    widgets.push({ kind: "divisao", titulo: activeCompany.hasStore ? "Pedidos pagos e orgânicos" : "Leads pagos e orgânicos", largura: 6, fonte: fonte })
    widgets.push({ kind: "barras", titulo: "Sessões por canal", largura: 6, fonte: "GA4", metrica: "sessions", dimensao: "canal", limite: 6 })
  }
  if (querCriativo) {
    if (!metricas.length) metricas = ["ctr", "cpl", "frequency", "spend"]
    const baixo = /baixo|pior|ruim|cansad|saturad/.test(t)
    widgets.push({ kind: "numeros", titulo: plataforma ?? "Entrega", largura: 12, fonte, metricas: metricas.slice(0, 4), plataforma })
    widgets.push({ kind: "tabela", titulo: baixo ? "Anúncios de menor CTR" : "Anúncios", largura: 12, fonte, dimensao: "anuncio", metricas: metricas.slice(0, 4), plataforma, ordenarPor: metricas.includes("ctr") ? "ctr" : metricas[0], ordem: baixo ? "asc" : "desc", limite: 10 })
  }
  if (!querCriativo && !querLoja && (metricas.length || comparar)) {
    if (!metricas.length) metricas = activeCompany.hasStore ? ["spend", "conversions", "cpl", "roas"] : ["spend", "conversions", "cpl"]
    const principal = metricas[0]
    widgets.unshift({ kind: "numeros", titulo: plataforma ?? "Mídia", largura: 12, fonte, metricas: metricas.slice(0, 4), plataforma })
    widgets.push({ kind: "barras", titulo: `${METRIC[principal].label} por ${dimensao === "plataforma" ? "plataforma" : "campanha"}`, largura: 6, fonte, metrica: principal, dimensao, plataforma, ordem: principal === "cpl" || principal === "cpm" || principal === "cpc" ? "asc" : "desc" })
    widgets.push({ kind: "tabela", titulo: dimensao === "plataforma" ? "Por plataforma" : "Campanhas", largura: 6, fonte, dimensao, metricas: metricas.slice(0, 3), plataforma, ordenarPor: principal })
    const cumulativa = metricas.find((m) => m === "spend" || m === "conversions" || m === "revenue")
    if (querSerie && cumulativa) widgets.push({ kind: "serie", titulo: `${METRIC[cumulativa].label} no mês${plataforma ? ", nas duas plataformas" : ""}`, largura: 12, fonte: "Meta Ads e Google Ads", serie: cumulativa === "spend" ? "spend" : cumulativa === "revenue" ? "revenue" : "leads", nome: METRIC[cumulativa].label })
  }

  const assunto = querCrm ? "Vendas no CRM" : querLoja ? "Produtos e loja" : querCriativo ? "Criativos" : querOrganico ? "Pago e orgânico" : `${lista.format(metricas.slice(0, 2).map((m) => METRIC[m].label))} por ${dimensao === "plataforma" ? "plataforma" : "campanha"}`
  const title = `${assunto}${plataforma ? ` · ${plataforma}` : ""}`
  const fontes = [...new Set(widgets.map((w) => w.fonte))]
  const spec: DashboardSpec = { id: `p-${uid("d")}`, title, description: pedido.trim(), prompt: pedido.trim(), createdAt: "21 set", widgets }
  return { kind: "dashboard", spec, resumo: `Montei com ${widgets.length} ${widgets.length === 1 ? "peça" : "peças"}, com dados de ${lista.format(fontes)}.` }
}

const textoDe = (m: DashUIMessage | undefined) => (m?.parts ?? []).map((p) => (p.type === "text" ? p.text : "")).join(" ").trim()

/** Roteiro de uma resposta. Gasta só quando entrega a prévia (PD-057 · PD-070); pergunta e aviso não gastam. */
export function respondDashboard(messages: DashUIMessage[], env: ComposeEnv): Step[] {
  const pedido = textoDe([...messages].reverse().find((m) => m.role === "user"))
  const steps: Step[] = [{ chunk: { type: "start" }, delay: 0 }]
  const end = (credits?: number): Step[] => [{ chunk: { type: "finish", finishReason: "stop", messageMetadata: credits ? { credits } : {} }, delay: 0 }]
  const r = compose(pedido)
  if (r.kind === "pergunta") return [...steps, ...textSteps<Chunk>(r.texto), data("suggestions", { items: SUGESTOES }), ...end()]
  if (r.kind === "sem-fonte") return [...steps, ...textSteps<Chunk>(r.texto), data("notice", { text: "", to: r.to, toLabel: r.toLabel }), ...end()]
  if (env.balance < CUSTO_DASHBOARD) return [...steps, data("notice", { text: `Saldo insuficiente. Cada dashboard gerado custa ${CUSTO_DASHBOARD} créditos e restam ${env.balance}.`, to: "/settings?secao=creditos&comprar=1", toLabel: "Comprar créditos" }), ...end()]
  const spec = env.de ? { ...r.spec, id: env.de.id, title: env.de.title } : r.spec
  return [...steps, ...textSteps<Chunk>(`${r.resumo} Confira a prévia e salve se estiver bom; para mudar, é só pedir de novo.`), data("preview", { spec }, 400), ...end(CUSTO_DASHBOARD)]
}
