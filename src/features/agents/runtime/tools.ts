// Ferramentas do mock (ADR-001). No Mastra cada uma vira `createTool({ id, description, inputSchema,
// outputSchema, execute })`; aqui `execute` lê o seed da empresa ativa. O que a conversa mostra — nome,
// entrada e saída — é o que o AI SDK recebe de um agente Mastra (`tool-input-available` · `tool-output-available`).

import type { Agent } from "@/mocks/agents"
import type { ToolId } from "@/mocks/agent-catalog"
import { aggregateProducts, funnelDiagnosis, products, store } from "@/mocks/commerce"
import { activeCompany, vocab } from "@/mocks/companies"
import { items } from "@/mocks/intelligence"
import { courses } from "@/mocks/learn"
import { companyContext, goals } from "@/mocks/misc"
import { aggregate, campaigns, pageFunnelDiagnosis } from "@/mocks/performance"
import { crmFunnel } from "@/mocks/crm"
import { materials } from "@/mocks/materials"

export type ToolCtx = { agent: Agent; campaign?: string; product?: string; period: string }

type ToolDef = {
  /** Rótulo na conversa, na língua de quem lê (PD-023). */
  label: string
  /** Onde a pessoa confere o dado com os próprios olhos. */
  source?: { title: string; to: string }
  execute: (ctx: ToolCtx) => Record<string, unknown>
}

const brl = (n: number) => `R$ ${Math.round(n).toLocaleString("pt-BR")}`
const x = (n: number) => `${n.toFixed(1).replace(".", ",")}x`
const pct = (n: number) => `${n.toFixed(1).replace(".", ",")}%`
const fmtGoal = (v: number | null, unit: string) => (v === null ? "sem dado" : unit === "brl" ? brl(v) : unit === "x" ? x(v) : unit === "pct" ? pct(v) : v.toLocaleString("pt-BR"))

export const TOOLS: Record<ToolId, ToolDef> = {
  "contexto-da-empresa": {
    label: "Contexto da empresa",
    source: { title: "Configurações · contexto da empresa", to: "/settings" },
    execute: () => ({ empresa: companyContext.name, segmento: companyContext.segment, publico: companyContext.audience, objetivos: companyContext.objectives, canais: companyContext.channels }),
  },
  "consultar-campanhas": {
    label: "Meta Ads e Google Ads · campanhas",
    source: { title: "Desempenho · campanhas", to: "/performance" },
    execute: ({ campaign, period }) => {
      const scope = campaign ? campaigns.filter((c) => c.name === campaign) : campaigns
      const t = aggregate(scope)
      return {
        periodo: period,
        escopo: campaign ?? `${campaigns.length} campanhas`,
        investimento: brl(t.spend),
        // Vocabulário da empresa (PD-048): conversões e CPA na Norte, leads e CPL na clínica.
        [vocab.resultados]: t.conversions,
        [vocab.custo]: brl(t.cpl),
        ...(activeCompany.hasStore ? { ROAS: x(t.roas) } : {}),
      }
    },
  },
  "consultar-metas": {
    label: "Metas",
    source: { title: "Inteligência › Metas", to: "/goals" },
    execute: () => ({ metas: goals.slice(0, 4).map((g) => `${g.metric} (${g.scope.label}): alvo ${fmtGoal(g.target, g.unit)} · atual ${fmtGoal(g.current, g.unit)}`) }),
  },
  "consultar-funil": {
    label: "GA4 · funil",
    source: { title: "GA4 · funil da página", to: activeCompany.hasStore ? "/commerce" : "/performance" },
    execute: ({ product, campaign }) => {
      const p = products.find((q) => q.name === product)
      if (p) {
        const w = funnelDiagnosis(p).weakest
        return { produto: p.name, sessoes: p.funnel.sessions, carrinho: p.funnel.addToCart, pagamento: p.funnel.checkout, pedidos: p.funnel.orders, maiorQueda: w?.label ?? "nenhuma etapa cai 20% ou mais" }
      }
      const c = campaigns.find((q) => q.name === campaign) ?? campaigns.find((q) => q.pageFunnel)
      if (c?.pageFunnel) {
        const d = pageFunnelDiagnosis(c.pageFunnel)
        return { pagina: c.landing ?? c.name, etapas: d.steps.map((s) => `${s.label}: ${s.value.toLocaleString("pt-BR")}`), maiorQueda: d.weakest?.label ?? "nenhuma etapa cai 20% ou mais" }
      }
      return { status: "sem funil para esta seleção" }
    },
  },
  "consultar-produtos": {
    label: activeCompany.hasStore ? "Loja · produtos" : "Loja",
    source: activeCompany.hasStore ? { title: "E-commerce · produtos", to: "/commerce" } : undefined,
    execute: () => {
      if (!activeCompany.hasStore) return { status: "nenhuma loja conectada nesta empresa" }
      const t = aggregateProducts(products)
      const top = [...products].sort((a, b) => b.revenue - a.revenue)[0]
      return { loja: store.name, produtos: products.length, receita: brl(t.revenue), pedidos: t.orders, conversao: pct(t.cvr), maisVendido: top?.name }
    },
  },
  "consultar-rastreamento": {
    label: "Rastreamento · UTM e eventos",
    source: { title: "Administração › Integrações", to: "/integrations" },
    execute: () => {
      const gaps = campaigns.filter((c) => c.tracking === "insufficient")
      return { semRastreamento: gaps.length, total: campaigns.length, campanhas: gaps.map((c) => c.name) }
    },
  },
  "consultar-achados": {
    label: "Achados abertos",
    source: { title: "Início › Precisa de ação", to: "/intelligence" },
    execute: () => {
      const abertos = items.filter((i) => i.status === "open")
      return { abertos: abertos.length, principais: abertos.slice(0, 3).map((i) => i.title) }
    },
  },
  "buscar-metodos": {
    label: "Formações e Processos",
    source: { title: "Processos", to: "/processes" },
    // Processos é a galeria de documentos (PD-068): o agente lê os documentos que ele aplica.
    execute: ({ agent }) => ({ documentos: materials.filter((m) => m.agent === agent.id).map((m) => m.title), formacoes: courses.slice(0, 2).map((c) => c.title) }),
  },
  "consultar-crm": {
    label: "CRM",
    source: { title: "Integrações › CRM", to: "/integrations?categoria=crm" },
    // CRM de exemplo (PD-065): a Clínica Aurora tem o funil do RD Station CRM; sem CRM, o agente diz que falta o conector.
    execute: () =>
      crmFunnel
        ? { status: "RD Station CRM conectado", funil: `${crmFunnel.leads} leads, ${crmFunnel.mql} MQL, ${crmFunnel.reunioes} ${crmFunnel.nomes.reunioes.toLowerCase()}, ${crmFunnel.vendas} ${crmFunnel.nomes.vendas.toLowerCase()}` }
        : { status: "Sem CRM conectado (conector adicional)", dados: "nenhum" },
  },
  "propor-redistribuicao": { label: "Propor redistribuição de orçamento", execute: () => ({}) },
  "montar-apresentacao": { label: "Montar apresentação", execute: () => ({ status: "roteiro de slides montado" }) },
  "compor-pecas": { label: "Compor peças", execute: () => ({ status: "composições prontas para produzir", traz: "título, apoio, chamada e formato de cada peça" }) },
}

/** Ferramentas que a conversa mostra como consulta (a proposta de ação tem cartão próprio). */
export const readTools = (agent: Agent) => agent.tools.filter((t) => t !== "propor-redistribuicao")
