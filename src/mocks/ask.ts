// Seed do Ask AI (mock): sugestões por escopo, respostas no padrão de evidência (PD-016),
// status operacional observável e threads salvas por company (Decision log 05).
//
// **Toda resposta é montada a partir do seed da entidade em contexto** (campanha · produto · achado)
// ou da visão atual (filtros do Explorador, fila viva de triagem, metas, integrações). Antes as
// respostas eram roteiros fixos: perguntar pela Bolsa Tote Couro devolvia o funil do Vestido Midi
// Linho, "por que o CPL subiu?" na Busca | Marca e Genérico (CPL −7%) respondia com o Lookalike 1% da
// Meta, e qualquer achado recebia a regra G2 de CPL (análise de usabilidade · 2026-09-22).
// A regra do contrato 05 vale literalmente: nunca inventar métrica, sempre fonte · conta · período.
//
// Texto montado aqui não passa por `toLowerCase()` inteiro: quebrava sigla e marca ("cpm", "r$ 71",
// "campanhas da meta"). Só a primeira letra muda, e só quando a palavra não é sigla (`min`).
import type { AskScreenContext } from "@/components/shell/ask-context"
import { effectiveTarget, goalStatus, goalStatusLabel, type GoalStatus } from "@/lib/goal-status"
import { fmt, parseDelta } from "@/lib/format"
import { agentQuery, type AgentId } from "@/mocks/agents"
import { activeCompany, activeCompanyId, vocab, type CompanyId } from "@/mocks/companies"
import { CATEGORIES, CHANNELS, campaignsForProduct, commerceDeltasFromSeries, commerceSeries, findProduct, funnelDiagnosis, products, type Product } from "@/mocks/commerce"
import { byPriority, items as seedItems, findItem, type IntelligenceItem, type ItemStatus } from "@/mocks/intelligence"
import { findCourse } from "@/mocks/learn"
import { PERIOD_ELAPSED, connections as seedConnections, goalRules, goals as seedGoals, type Connection, type Goal } from "@/mocks/misc"
import { aggregate, campaignDeltas, campaigns, dailySeries, deltasFromSeries, findCampaign, pageFunnelDiagnosis, type Campaign } from "@/mocks/performance"
import { changes, kpis, period as seedPeriod } from "@/mocks/seed"

export type EvidenceBlock = { dado?: string; interpretacao?: string; hipotese?: string; recomendacao?: string }
export type AnswerTable = { columns: string[]; rows: string[][] }
export type AnswerAction = { label: string; to: string }
export type Answer = {
  /** Aviso acima da evidência (período sem dado, premissa que não se confirma). */
  note?: string
  evidence: EvidenceBlock
  kpis?: { label: string; value: string; delta?: string }[]
  table?: AnswerTable
  actions?: AnswerAction[]
  openInExplorer?: string
  sources: string
  /** "Para aprofundar" (Q44 A): o playbook ou a formação do assunto da resposta, um só. */
  related?: { label: string; to: string }
  /** A resposta não achou o dado nas fontes: no Marketing OS, depois da entrega, ela não gasta crédito (PD-063). */
  semDado?: true
}
/** Avaliação de uma resposta ou de um resultado de agente (Q44 A). */
export type Feedback = "util" | "nao-util"
/** Formato antigo da conversa (antes do AI Elements · ADR-001): lido uma vez e convertido em `CopilotUIMessage`. */
export type LegacyMessage = { id: string; role: "user" | "assistant" | "system"; text?: string; answer?: Answer; at: string; feedback?: Feedback }

/** Estado vivo que a resposta lê: fila de triagem, metas e conexões da sessão. */
export type AskLive = {
  items: IntelligenceItem[]
  statusOf: (id: string) => ItemStatus
  followUpOf: (id: string) => string | null
  goals: Goal[]
  connections: Connection[]
}

/** Estado inicial do seed, para threads salvas e leituras fora da shell. A fila na mesma ordem da viva (triage.tsx). */
export const seedLive: AskLive = {
  items: [...seedItems].sort(byPriority),
  statusOf: (id) => seedItems.find((i) => i.id === id)?.status ?? "open",
  followUpOf: () => null,
  goals: seedGoals,
  connections: seedConnections,
}

/** Status operacional observável (contrato 05): nomeia a fonte que a pergunta de fato consulta. */
export function statusStepsFor(ctx: AskScreenContext): string[] {
  const e = ctx.entity
  const fonte =
    e?.kind === "campaign" ? findCampaign(e.id)?.platform ?? "Meta Ads e Google Ads"
    : e?.kind === "product" ? "GA4 e Shopify"
    : e?.kind === "insight" ? findItem(e.id)?.source.replace(" · ", " e ") ?? "as fontes"
    : ctx.scope === "E-commerce" ? "Shopify e GA4"
    : ctx.scope === "Desempenho" ? "Meta Ads e Google Ads"
    : ctx.scope === "Achados" ? "a fila de achados"
    : "as fontes conectadas"
  return [`Consultando ${fonte}…`, "Comparando períodos…", "Buscando metas…", "Preparando análise…"]
}

// ---------------------------------------------------------------- utilidades

type Periodo = { label: string; note?: string }

const brl = fmt.brl
const x = fmt.multiple
const int = fmt.int
const cplOf = (t: { spend: number; conversions: number }) => (t.conversions ? t.spend / t.conversions : 0)
const roasOf = (t: { spend: number; revenue: number }) => (t.spend ? t.revenue / t.spend : 0)
const accountOf = (name: string, live: AskLive) => live.connections.find((c) => c.name === name)?.account ?? name
const levelWord = (c: Campaign) => (c.childLabel === "Conjuntos de anúncios" ? "conjunto de anúncios" : "grupo de anúncios")
const isOpenish = (s: ItemStatus) => s === "open" || s === "decided" || s === "snoozed"

/** "a, b e c": lista em prosa, sem cadeia de "·". */
const lista = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}`)
const cap = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`
/** Primeira letra minúscula, menos em sigla ("CPL", "ROAS", "GA4"): "Receita" → "receita". */
const min = (s: string) => (/^[A-ZÀ-Ý][a-zà-ÿ]/.test(s) ? `${s.charAt(0).toLowerCase()}${s.slice(1)}` : s)
const ARTIGO: Record<string, string> = { "Taxa de conversão": "a", Receita: "a", Leads: "os", Conversões: "as", "Caminhos de contato com evento": "os" }
/** "o CPA" · "a taxa de conversão" · "os leads". */
const comArtigo = (metric: string) => `${ARTIGO[metric] ?? "o"} ${min(metric)}`
/** "R$ 58" → 58 · "3,4x" → 3.4 · "1,7%" → 1.7 · "R$ 66.300" → 66300. */
const numero = (s: string) => Number(s.replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", "."))
/** Limite ou meta na unidade do valor medido: "R$ 52" · "3,6x" · "1,05%" · "80%". */
function naUnidade(v: number, amostra: string): string {
  const s = amostra.trim()
  if (s.startsWith("R$")) return brl(v)
  if (/x$/.test(s)) return x(v)
  if (/%$/.test(s)) return `${v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`
  return v.toLocaleString("pt-BR")
}
/** Título do achado com a campanha ou o produto entre parênteses quando o título não os nomeia. */
const tituloCom = (i: IntelligenceItem) => ((i.entity.kind === "campaign" || i.entity.kind === "product") && !i.title.includes(i.entity.name) ? `${i.title} (${i.entity.name})` : i.title)
/** O que a janela da regra compara, em prosa ("7d vs 7d anteriores" → "compara os últimos 7 dias com os 7 anteriores"). */
function janelaDaRegra(w: string): string {
  if (w === "7d vs 7d anteriores") return "compara os últimos 7 dias com os 7 anteriores"
  const dias = w.match(/^(\d+)d$/)
  if (dias) return `olha os últimos ${dias[1]} dias`
  const mes = w.match(/^mês até (.+)$/)
  if (mes) return `acompanha o mês até ${mes[1]}`
  const vs = w.match(/^(.+) vs período anterior$/)
  if (vs) return `compara ${vs[1]} com o período anterior`
  return `usa a janela ${w}`
}

// Empresa sem loja (PD-040): sem receita não há ROAS, e o que conta como conversão é o lead. Toda
// resposta que citaria "ROAS 0,0x" cita o CPL; a lista de fontes é a da empresa, não a da Norte.
const semReceita = !activeCompany.hasStore
// Vocabulário de resultado da empresa (Q35 A): a Norte vende (conversões, CPA), a clínica capta (leads, CPL).
// Os ids internos (`cpl`, `conversions`) não mudam; muda o que a resposta escreve.
/** "Conversões" · "Leads": rótulo de coluna e de KPI. */
const CONV = vocab.resultado
/** "CPA" · "CPL": o custo por resultado, também o nome da meta em Metas. */
const CUSTO = vocab.custo
/** Uma conversão, no singular: venda na Norte, lead na clínica. */
const UMA_CONV = vocab.resultadoSingular
/** A pergunta pode dizer a sigla da outra empresa ou o custo por extenso: "cpl", "cpa", "custo". */
const PERGUNTA_CUSTO = /cpl|cpa|custo/
/** Rótulo do KPI do seed no vocabulário da empresa (o seed pode ainda dizer "CPL" ou "Leads"). */
const rotuloKpi = (id: string, label: string) => (id === "cpl" ? CUSTO : id === "leads" ? CONV : label)
const FONTES: Record<CompanyId, string> = { norte: "Meta Ads, Google Ads, GA4 e Shopify", aurora: "Meta Ads, Google Ads e GA4" }
const fontes = FONTES[activeCompanyId]
const SEM_ROAS = `A ${activeCompany.name} não tem loja nem venda importada, então não há ROAS.`

function goalOf(live: AskLive, metric: string, scopeLabel?: string): Goal | undefined {
  const scoped = scopeLabel ? live.goals.find((g) => g.metric === metric && g.scope.label === scopeLabel) : undefined
  return scoped ?? live.goals.find((g) => g.metric === metric && g.scope.label.startsWith("Empresa")) ?? live.goals.find((g) => g.metric === metric)
}

/** Período do header × período do seed (PD-033): fora do seed a resposta diz que usa 1–30 set. */
function periodNote(period: string): Periodo {
  const label = `${seedPeriod.label} (dados até ${seedPeriod.dataUntil})`
  return period === seedPeriod.label ? { label } : { label, note: `Sem dado para ${period}; a resposta usa ${seedPeriod.label}.` }
}

function itemsOf(live: AskLive, to: string): IntelligenceItem[] {
  return live.items.filter((i) => i.entity.to === to && isOpenish(live.statusOf(i.id)))
}

function agentLink(capability: AgentId, from: { campaign?: Campaign; product?: Product }, achado?: string): string {
  const q = [agentQuery(capability, from), achado ? `achado=${achado}` : ""].filter(Boolean).join("&")
  return `/agents/${capability}${q ? `?${q}` : ""}`
}

/** Ação que leva ao achado: "Investigar" (o verbo de Início e Achados), sem repetir o nome dele. */
const INVESTIGAR = "Investigar"

function itemActions(i: IntelligenceItem): AnswerAction[] {
  const out: AnswerAction[] = [{ label: INVESTIGAR, to: `/intelligence/${i.id}` }]
  const agent = i.actions.agent
  if (agent) {
    const id = i.entity.to?.split("/").pop()
    const from = i.entity.kind === "product" ? { product: findProduct(id) } : { campaign: findCampaign(id) }
    out.unshift({ label: agent.label, to: agentLink(agent.capability as AgentId, from, i.id) })
  }
  return out
}

// ---------------------------------------------------------------- para aprofundar (Q44 A)

type Leitura = NonNullable<Answer["related"]>
/** Playbooks da galeria de Processos (PD-072): documentos para baixar, com os ids dos antigos playbooks. */
const PLAYBOOK = {
  estruturacao: { label: "Estruturação de mídia paga", to: "/processes?item=estruturacao-midia" },
  funil: { label: "Revisão do funil", to: "/processes?item=revisao-funil" },
  performance: { label: "Análise de performance", to: "/processes?item=analise-performance" },
  experimentos: { label: "Construção de experimentos", to: "/processes?item=experimentos" },
  reuniao: { label: "Reunião de resultados", to: "/processes?item=reuniao-resultados" },
} satisfies Record<string, Leitura>
/** Formação do catálogo (`src/mocks/learn.ts`) com o título de lá; id que não existe não vira link. */
function formacao(id: string): Leitura | undefined {
  const c = findCourse(id)
  return c && { label: c.title, to: `/learn/${c.id}` }
}
/** Achado que chama um agente: o playbook do processo que esse agente executa. */
const PELO_AGENTE: Partial<Record<AgentId, Leitura>> = { creative: PLAYBOOK.experimentos, landing: PLAYBOOK.funil, "media-plan": PLAYBOOK.estruturacao }

/**
 * O que ler depois de um achado. Quem aponta um problema leva ao processo que o resolve: criativo cansado →
 * experimentos, página ou formulário que não converte → revisão do funil, ritmo de orçamento → estruturação
 * de mídia. Sem agente, vale a regra: orçamento → estruturação, variação positiva → análise de performance,
 * conversão da loja → formação do funil; rastreamento não tem playbook e leva à formação de UTM.
 */
function aprofundarDoAchado(i: IntelligenceItem): Leitura | undefined {
  const agente = i.actions.agent?.capability as AgentId | undefined
  if (agente === "tracking") return formacao("c5")
  if (agente && PELO_AGENTE[agente]) return PELO_AGENTE[agente]
  const regra = i.detection.ruleId
  if (regra.startsWith("B")) return PLAYBOOK.estruturacao
  if (regra === "Q3") return formacao("c5")
  if (regra === "D3") return PLAYBOOK.performance
  if (regra === "C2" || regra === "C5") return formacao("c4")
  return undefined
}

// ---------------------------------------------------------------- campanha

function levelsTable(c: Campaign, live: AskLive): AnswerTable {
  const word = c.childLabel === "Conjuntos de anúncios" ? "Conjunto" : "Grupo"
  return {
    columns: semReceita ? [word, "Investimento", CUSTO, CONV] : [word, "Investimento", CUSTO, "ROAS", CONV],
    rows: [...c.children]
      .sort((a, b) => cplOf(b) - cplOf(a))
      .map((l) => {
        const nome = `${l.name}${l.attention && isOpenish(live.statusOf(l.attention.id)) ? " ⚠" : ""}`
        return semReceita ? [nome, brl(l.spend), brl(cplOf(l)), int(l.conversions)] : [nome, brl(l.spend), brl(cplOf(l)), x(roasOf(l)), int(l.conversions)]
      }),
  }
}

function campaignAnswer(c: Campaign, q: string, live: AskLive, p: Periodo): Answer {
  const t = aggregate([c])
  const d = deltasFromSeries(dailySeries([c])) ?? campaignDeltas(c)
  const cpl = t.cpl
  const cplGoal = goalOf(live, CUSTO, c.platform)?.target ?? 45
  const roasGoal = goalOf(live, "ROAS")?.target ?? 4
  const sources = `${c.platform} · conta ${accountOf(c.platform, live)} · ${p.label} vs período anterior`
  const itens = itemsOf(live, `/performance/campaigns/${c.id}`)
  const principal = itens.find((i) => i.group === "action") ?? itens[0]
  const word = levelWord(c)
  const creative = { label: "Agente: Criativo", to: agentLink("creative", { campaign: c }, principal?.id) }

  // Sem receita não há ROAS da campanha: responde pelo CPL e diz por quê, em vez de citar 0,0x.
  if (semReceita && /roas|retorno/.test(q)) {
    const r = campaignAnswer(c, "o que mudou nesta campanha?", live, p)
    return { ...r, note: `${SEM_ROAS} O retorno da campanha ${c.name} se lê pelo ${CUSTO}.` }
  }

  if (/pior|conjunto|grupo|ad ?set|nível|nivel/.test(q)) {
    const w = [...c.children].sort((a, b) => cplOf(b) - cplOf(a))[0]
    const share = Math.round((100 * w.spend) / c.spend)
    const acima = Math.round((100 * cplOf(w)) / cpl - 100)
    const ligado = w.attention ? findItem(w.attention.id) : undefined
    return {
      note: p.note,
      evidence: {
        dado: `${w.name}: ${CUSTO} ${brl(cplOf(w))}${semReceita ? "" : `, ROAS ${x(roasOf(w))}`} e ${share}% do investimento da campanha`,
        interpretacao: `É o ${word} de pior ${CUSTO} da campanha, ${acima > 0 ? `${acima}% acima do` : "no nível do"} ${CUSTO} dela (${brl(cpl)}).`,
        hipotese: ligado?.evidence.hipotese,
      },
      table: levelsTable(c, live),
      actions: [creative, ...(ligado ? [{ label: INVESTIGAR, to: `/intelligence/${ligado.id}` }] : [])],
      sources,
      // O nível que puxa o custo: o processo do achado ligado a ele; sem achado, a estrutura da conta.
      related: ligado ? aprofundarDoAchado(ligado) : PLAYBOOK.estruturacao,
    }
  }

  // Empresa sem loja: a página de destino tem funil próprio (GA4). Separa o que cai antes do clique
  // (sessões — anúncio) do que cai depois (formulário — página).
  if (c.pageFunnel && /página|pagina|formul|funil|envio|landing|site/.test(q)) {
    const { steps, weakest } = pageFunnelDiagnosis(c.pageFunnel)
    const f = c.pageFunnel
    const menosSessoes = f.prev ? Math.round((100 * f.sessions) / f.prev.sessions - 100) : null
    return {
      note: p.note,
      evidence: {
        dado: `${c.landing ?? "Página"}: ${steps.map((s) => `${s.label} ${int(s.value)}${s.rate !== null ? ` (${fmt.pct(s.rate * 100)}${s.vsPrev !== null ? `, ${fmt.delta(s.vsPrev)} vs anterior` : ""})` : ""}`).join(" → ")}`,
        interpretacao: weakest
          ? `${weakest.label} é a etapa que mais cai (${fmt.delta(weakest.vsPrev ?? 0)} contra o período anterior)${f.device ? `, quase tudo no celular (${fmt.delta(f.device.mobile)} no celular, ${fmt.delta(f.device.desktop)} no computador)` : ""}. A perda acontece depois do clique.`
          : `A página converte como antes.${menosSessoes !== null && menosSessoes <= -20 ? ` O que caiu foram as sessões (${fmt.delta(menosSessoes)}), antes da página, então o anúncio atrai menos gente.` : ""}`,
        hipotese: principal?.evidence.hipotese,
        recomendacao: principal?.recommendation?.text,
      },
      actions: [{ label: "Agente: Página de destino", to: agentLink("landing", { campaign: c }, principal?.id) }, ...(principal ? [{ label: INVESTIGAR, to: `/intelligence/${principal.id}` }] : [])],
      sources: `GA4 · página ${c.landing ?? "da campanha"} · ${p.label} vs período anterior`,
      related: PLAYBOOK.funil,
    }
  }

  if (/compar/.test(q)) {
    const others = campaigns.filter((o) => o.id !== c.id && o.conversions > 0).sort((a, b) => cplOf(a) - cplOf(b))
    const o = others[0]
    const barata = cplOf(c) <= cplOf(o) ? c : o
    const cara = barata === c ? o : c
    const leitura = (k: Campaign) => `${k.name}: ${CUSTO} ${brl(cplOf(k))}${semReceita ? "" : `, ROAS ${x(roasOf(k))}`}`
    return {
      note: p.note,
      evidence: {
        dado: `${leitura(c)} × ${leitura(o)}`,
        interpretacao: `Cada ${UMA_CONV} em ${barata.name} custa ${Math.round((100 * cplOf(barata)) / cplOf(cara))}% do que custa em ${cara.name}.${c.platform !== o.platform || c.objective !== o.objective ? ` As campanhas têm plataformas ou objetivos diferentes (${c.platform}, ${c.objective} × ${o.platform}, ${o.objective}), então a comparação é só indicativa.` : ""}`,
      },
      kpis: [
        { label: `${CUSTO} ${c.name.split(" | ")[0]}`, value: brl(cplOf(c)), delta: d.cpl.delta },
        { label: `${CUSTO} ${o.name.split(" | ")[0]}`, value: brl(cplOf(o)), delta: campaignDeltas(o).cpl.delta },
      ],
      openInExplorer: "/performance",
      sources: `${[...new Set([c.platform, o.platform])].join(" e ")} · ${p.label}`,
      related: PLAYBOOK.performance,
    }
  }

  // Por que / o que mudou (padrão). A premissa da pergunta é conferida contra o dado. O mês e a janela
  // do achado (7 dias) ficam rotulados: sem rótulo, "Conversões +18%" e "mais cliques sem mais
  // conversões" pareciam se contradizer.
  const mes = [`${CUSTO} ${brl(cpl)} (${d.cpl.delta})`, `${min(CONV)} ${int(t.conversions)} (${d.conversions.delta})`, `investimento ${brl(t.spend)} (${d.spend.delta})`, ...(semReceita ? [] : [`ROAS ${x(t.roas)} (${d.roas.delta})`])]
  const dado = `No mês: ${lista(mes)}.`
  const perguntaSubiu = /subiu|aument|piorou|alto|caro/.test(q) && PERGUNTA_CUSTO.test(q)
  const premissaFalsa = perguntaSubiu && d.cpl.tone === "good"
  const rotulo = (v: number, alvo: number, maiorMelhor: boolean) => goalStatusLabel(goalStatus(v, alvo, maiorMelhor), maiorMelhor, false)
  if (principal && !premissaFalsa) {
    // O que o achado mede além do mês, sem repetir métrica que o mês já trouxe. As duas siglas de custo,
    // porque o texto do achado pode ainda dizer CPL onde a empresa diz CPA.
    const jaNoMes = new RegExp(`^(CPL|CPA|${CONV}|investimento|ROAS)\\b`, "i")
    const extra = principal.evidence.dado.split(" · ").filter((s) => !jaNoMes.test(s)).map(min)
    const doAchado = extra.length ? ` ${principal.detection.window.startsWith("7d") ? `Últimos 7 dias: ${lista(extra)}` : cap(lista(extra))}.` : ""
    return {
      note: p.note,
      evidence: {
        dado: `${dado}${doAchado}`,
        interpretacao: principal.evidence.interpretacao,
        hipotese: principal.evidence.hipotese,
        recomendacao: principal.recommendation?.text,
      },
      table: levelsTable(c, live),
      actions: itemActions(principal),
      openInExplorer: "/performance",
      sources,
      related: aprofundarDoAchado(principal),
    }
  }
  return {
    note: premissaFalsa ? `O ${CUSTO} da campanha ${c.name} não subiu. Ele caiu ${d.cpl.delta.replace(/^[-−]/, "")} contra o período anterior.` : p.note,
    evidence: {
      dado,
      interpretacao: `Sem achado aberto para esta campanha. ${CUSTO} ${rotulo(cpl, cplGoal, false)} de ${brl(cplGoal)}${semReceita ? "" : ` e ROAS ${rotulo(t.roas, roasGoal, true)} de ${x(roasGoal)}`}. O ${word} mais caro é ${[...c.children].sort((a, b) => cplOf(b) - cplOf(a))[0].name}.`,
    },
    table: levelsTable(c, live),
    actions: [creative],
    openInExplorer: "/performance",
    sources,
  }
}

// ---------------------------------------------------------------- produto

const STAGE_HYPOTHESIS: Record<string, string> = {
  addToCart: "Preço, fotos ou avaliações da página podem não sustentar o que o anúncio promete.",
  checkout: "Frete, meio de pagamento ou cadastro obrigatório podem afastar quem chega ao pagamento.",
  orders: "Recusas ou erros no pagamento podem barrar pedidos já iniciados.",
}

function productAnswer(pr: Product, q: string, live: AskLive, p: Periodo): Answer {
  const itens = itemsOf(live, `/commerce/products/${pr.id}`)
  const principal = itens[0]
  const sources = `GA4 e Shopify · ${accountOf("Shopify", live)} · ${p.label} vs período anterior`

  if (/campanha|tráfego|trafego|mídia|midia|anúncio|anuncio/.test(q)) {
    const cs = campaignsForProduct(pr.id)
    if (cs.length === 0)
      return {
        note: p.note,
        evidence: {
          dado: `Nenhuma campanha com rastreamento confiável aponta para ${pr.name}.`,
          interpretacao: "Sem UTM nem página de destino rastreável, não dá para saber que campanhas trazem tráfego a este produto.",
          recomendacao: "Padronizar as UTMs das campanhas que levam a este produto.",
        },
        actions: [{ label: "Agente: Rastreamento", to: agentLink("tracking", { product: pr }) }],
        sources: `Meta Ads, Google Ads e GA4 (UTM) · ${p.label}`,
        related: formacao("c5"),
      }
    return {
      note: p.note,
      evidence: {
        dado: cs.map((c) => `${c.name} (${c.platform}): investimento ${brl(c.spend)}, ${int(c.conversions)} ${min(CONV)}`).join("; "),
        interpretacao: `${cs.length === 1 ? "Uma campanha leva" : `${cs.length} campanhas levam`} tráfego a este produto, pela página de destino ou pela UTM.`,
      },
      actions: cs.map((c) => ({ label: c.name, to: `/performance/campaigns/${c.id}` })),
      sources: `${lista([...new Set(cs.map((c) => c.platform)), "GA4 (UTM)"])} · ${p.label}`,
    }
  }

  const deltas = commerceDeltasFromSeries(commerceSeries([pr]))
  if (/mudou|dias|semana|período|periodo|variação|variacao/.test(q)) {
    const comDelta = (rotulo: string, valor: string, delta?: string) => `${rotulo} ${valor}${delta ? ` (${delta})` : ""}`
    return {
      note: p.note,
      evidence: {
        dado: `${lista([comDelta("Receita", brl(pr.revenue), deltas?.revenue?.delta), comDelta("pedidos", int(pr.orders), deltas?.orders?.delta), comDelta("sessões", int(pr.sessions), deltas?.sessions?.delta), comDelta("taxa de conversão", fmt.pct((100 * pr.orders) / pr.sessions), deltas?.cvr?.delta)])}`,
        interpretacao: principal ? principal.evidence.interpretacao : "Sem achado aberto para este produto. As variações ficam dentro das regras de detecção.",
      },
      actions: principal ? itemActions(principal) : undefined,
      openInExplorer: "/commerce",
      sources,
      related: principal ? aprofundarDoAchado(principal) : undefined,
    }
  }

  const { steps, weakest } = funnelDiagnosis(pr)
  const funil = steps.map((s) => `${s.label} ${int(s.value)}${s.rate !== null ? ` (${fmt.pct(s.rate * 100)})` : ""}`).join(" → ")
  const passo = weakest && steps.find((s) => s.key === weakest.key)
  return {
    note: p.note,
    evidence: {
      dado: `${pr.name}: ${funil} (taxa de cada etapa sobre a anterior)`,
      interpretacao: passo
        ? `${passo.label} é a etapa que mais cai, ${fmt.delta(weakest!.pct)} contra ${weakest!.basis === "anterior" ? "o período anterior" : "a média da loja"}${weakest!.basis === "anterior" && passo.vsStore !== null ? ` e ${fmt.delta(passo.vsStore)} contra a média da loja` : ""}.`
        : "Nenhuma etapa cai 20% ou mais contra o período anterior ou contra a média da loja. Se houver gargalo, ele não está no funil.",
      hipotese: principal?.evidence.hipotese ?? (passo ? STAGE_HYPOTHESIS[passo.key] : undefined),
      recomendacao: principal?.recommendation?.text,
    },
    actions: principal ? itemActions(principal) : [{ label: "Agente: Página de destino", to: agentLink("landing", { product: pr }) }],
    sources,
    // Com achado, o processo que o resolve; sem achado, a formação do funil da loja.
    related: principal ? aprofundarDoAchado(principal) : formacao("c4"),
  }
}

// ---------------------------------------------------------------- achado

function insightAnswer(i: IntelligenceItem, q: string, p: Periodo): Answer {
  const det = i.detection
  const sources = `${i.source.replace(" · ", " e ")} · ${det.account} · ${det.window.replace(/(\d+)d\b/g, "$1 dias")}`
  // O nome da regra vem de Metas › regras (`goalRules`); `det.rule` guarda só a condição.
  const regra = goalRules.find((r) => r.id === det.ruleId)?.name ?? det.ruleId
  const limite = det.threshold !== undefined ? naUnidade(det.threshold, det.current) : undefined
  const contagem = /^\d+ de \d+$/.test(det.current)
  const valorAtual = contagem ? `${det.current} ${min(det.metric)}` : `${min(det.metric)} em ${det.current}`
  if (/evidência|evidencia|forte|prova/.test(q)) {
    return {
      note: p.note,
      evidence: { dado: i.evidence.dado, interpretacao: i.evidence.interpretacao, recomendacao: i.recommendation ? `${i.recommendation.text.replace(/\.$/, "")} (base: ${i.recommendation.basis}).` : undefined },
      actions: itemActions(i).filter((a) => a.label !== INVESTIGAR),
      sources,
      related: aprofundarDoAchado(i),
    }
  }
  if (/não agir|nao agir|se eu não|se eu nao|ignorar|esperar/.test(q)) {
    const meta = det.goal !== undefined ? naUnidade(det.goal, det.current) : undefined
    return {
      note: p.note,
      evidence: {
        dado: `${det.metric} ${det.current} contra ${det.reference}`,
        interpretacao: `Sem ação, a melhor estimativa é o valor atual (${valorAtual}), e o achado segue aberto.${limite ? ` O limite da regra é ${limite}${meta ? ` e a meta, ${meta}` : ""}.` : ""}`,
        hipotese: i.evidence.hipotese ? `${i.evidence.hipotese} Se isso se confirmar, ${comArtigo(det.metric)} tende a seguir em ${det.current}.` : undefined,
        recomendacao: i.recommendation?.text,
      },
      actions: itemActions(i).filter((a) => a.label !== INVESTIGAR),
      sources,
      related: aprofundarDoAchado(i),
    }
  }
  // Onde o valor está frente ao limite, pela conta, não por um texto fixo: G1, B2 e C* abrem abaixo dele,
  // G2, D2 e B1 acima, e D3 e Q3 não têm limite.
  const frente = limite !== undefined && det.threshold !== undefined
    ? Math.abs(numero(det.current) - det.threshold) / det.threshold < 0.01 ? `no limite de ${limite}` : `${numero(det.current) > det.threshold ? "acima" : "abaixo"} do limite de ${limite}`
    : undefined
  return {
    note: p.note,
    evidence: {
      // A referência já traz um "·" ("R$ 48 (7 dias anteriores) · meta R$ 45"): o limite entra com vírgula,
      // para a cadeia não passar de dois segmentos (PD-046).
      dado: `Regra “${regra}”: ${det.metric} ${det.current} contra ${det.reference}${limite ? `, limite ${limite}` : ""}`,
      interpretacao: `A regra ${janelaDaRegra(det.window)} e abriu o achado com ${contagem ? valorAtual : `${comArtigo(det.metric)} em ${det.current}`}${frente ? `, ${frente}` : ""}. Ela não aponta causa.`,
      hipotese: i.evidence.hipotese ?? "Sem hipótese por enquanto. Os dados só sustentam a detecção.",
    },
    actions: itemActions(i).filter((a) => a.label !== INVESTIGAR),
    sources,
    related: aprofundarDoAchado(i),
  }
}

// ---------------------------------------------------------------- visões (sem entidade)

function performanceAnswer(q: string, ctx: AskScreenContext, live: AskLive, p: Periodo): Answer {
  const filtro = (ctx.details ?? []).find((d) => d.startsWith("Plataforma: "))?.replace("Plataforma: ", "")
  const lista_ = !filtro || filtro === "Todas" ? campaigns : campaigns.filter((c) => filtro.includes(c.platform))
  const escopo = !filtro || filtro === "Todas" ? "Meta Ads e Google Ads" : filtro
  const cplGoal = goalOf(live, CUSTO)?.target ?? 45
  const roasGoal = goalOf(live, "ROAS")?.target ?? 4
  const tabela = (cs: Campaign[]): AnswerTable => ({
    columns: semReceita ? ["Campanha", "Investimento", CUSTO, CONV] : ["Campanha", "Investimento", CUSTO, "ROAS"],
    rows: cs.map((c) => [`${c.name}${c.attention && isOpenish(live.statusOf(c.attention.id)) ? " ⚠" : ""}`, brl(c.spend), brl(cplOf(c)), semReceita ? int(c.conversions) : x(roasOf(c))]),
  })
  const total = aggregate(lista_)

  // Sem receita não há ROAS: a pergunta de retorno vira a de custo por lead, dizendo por quê.
  if (semReceita && /roas|retorno/.test(q)) {
    const cpl = performanceAnswer("quais campanhas estão acima da meta de cpl?", ctx, live, p)
    return { ...cpl, note: `${SEM_ROAS} O retorno aqui se lê pelo ${CUSTO}.` }
  }

  // "Qual campanha tem o menor CPA?" pede a mais barata, não a lista das que passam da meta.
  if (/menor|mais barat/.test(q) && PERGUNTA_CUSTO.test(q)) {
    const ordem = lista_.filter((c) => c.conversions > 0).sort((a, b) => cplOf(a) - cplOf(b))
    const m = ordem[0]
    if (m)
      return {
        note: p.note,
        evidence: {
          dado: `${m.name}: ${CUSTO} ${brl(cplOf(m))}, com ${int(m.conversions)} ${min(CONV)} e ${brl(m.spend)} de investimento`,
          interpretacao: `É o menor ${CUSTO} entre as ${ordem.length} campanhas da visão. A meta de ${CUSTO} é ${brl(cplGoal)}.`,
        },
        table: tabela(ordem.slice(0, 5)),
        openInExplorer: "/performance",
        sources: `${escopo} · ${p.label}`,
      }
  }

  if (PERGUNTA_CUSTO.test(q) || /caro/.test(q)) {
    const acima = lista_.filter((c) => cplOf(c) > cplGoal).sort((a, b) => b.spend - a.spend)
    const verba = acima.reduce((a, c) => a + c.spend, 0)
    return {
      note: p.note,
      evidence: {
        dado: acima.length
          ? `${acima.length} de ${lista_.length} campanhas acima da meta de ${CUSTO} (${brl(cplGoal)}): ${acima.map((c) => `${c.name} (${brl(cplOf(c))})`).join("; ")}`
          : `Nenhuma das ${lista_.length} campanhas passa da meta de ${CUSTO} (${brl(cplGoal)}).`,
        interpretacao: acima.length ? `Elas somam ${Math.round((100 * verba) / total.spend)}% do investimento, e a maior é ${acima[0].name}, com ${brl(acima[0].spend)}.` : `Todas as campanhas da visão estão dentro da meta de ${CUSTO}.`,
      },
      table: acima.length ? tabela(acima.slice(0, 5)) : undefined,
      openInExplorer: "/performance",
      sources: `${escopo} · ${p.label}`,
      // A formação de custo alto fala em CPL (conteúdo genérico, Q35 A): vale para quem mede CPL. Quem mede
      // CPA vai ao processo de análise, para o link não trocar a sigla da resposta.
      related: CUSTO === "CPL" ? formacao("c3") : PLAYBOOK.performance,
    }
  }
  if (/roas|retorno/.test(q)) {
    const caiu = lista_.filter((c) => (deltasFromSeries(dailySeries([c])) ?? campaignDeltas(c)).roas.tone === "bad" || roasOf(c) < roasGoal)
    return {
      note: p.note,
      evidence: {
        dado: caiu.length ? caiu.map((c) => `${c.name}: ROAS ${x(roasOf(c))} (${(deltasFromSeries(dailySeries([c])) ?? campaignDeltas(c)).roas.delta})`).join("; ") : `ROAS da visão ${x(total.roas)}, sem campanha em queda.`,
        interpretacao: caiu.length ? `${caiu.length} ${caiu.length === 1 ? "campanha cai ou fica" : "campanhas caem ou ficam"} abaixo da meta de ${x(roasGoal)}, e o ROAS da visão segue em ${x(total.roas)}.` : undefined,
      },
      table: caiu.length ? tabela(caiu) : undefined,
      openInExplorer: "/performance",
      sources: `${escopo} · ${p.label}`,
      related: PLAYBOOK.performance,
    }
  }
  const d = deltasFromSeries(dailySeries(lista_))
  const porPlataforma = [...new Set(lista_.map((c) => c.platform))].map((pl) => ({ pl, t: aggregate(lista_.filter((c) => c.platform === pl)) }))
  const melhor = [...porPlataforma].sort((a, b) => b.t.roas - a.t.roas)[0]
  const maisBarata = [...porPlataforma].sort((a, b) => a.t.cpl - b.t.cpl)[0]
  const acao = live.items.filter((i) => i.domain === "Mídia" && i.group === "action" && live.statusOf(i.id) === "open").sort(byPriority)[0]
  return {
    note: p.note,
    evidence: {
      dado: `${lista([`Investimento ${brl(total.spend)}`, `${int(total.conversions)} ${min(CONV)}`, `${CUSTO} ${brl(total.cpl)}`, ...(semReceita ? [] : [`ROAS ${x(total.roas)}`])])}`,
      interpretacao: semReceita
        ? porPlataforma.length > 1 ? `${maisBarata.pl} tem o menor ${CUSTO} (${brl(maisBarata.t.cpl)}) com ${Math.round((100 * maisBarata.t.spend) / total.spend)}% do investimento.` : `${maisBarata.pl}: ${CUSTO} ${brl(maisBarata.t.cpl)}.`
        : porPlataforma.length > 1 ? `${melhor.pl} tem o melhor retorno (${x(melhor.t.roas)}) com ${Math.round((100 * melhor.t.spend) / total.spend)}% do investimento.` : `${melhor.pl}: ${CUSTO} ${brl(melhor.t.cpl)} e ROAS ${x(melhor.t.roas)}.`,
      recomendacao: acao?.recommendation?.text,
    },
    kpis: d ? [{ label: "Investimento", value: brl(total.spend), delta: d.spend.delta }, { label: CUSTO, value: brl(total.cpl), delta: d.cpl.delta }, semReceita ? { label: CONV, value: int(total.conversions), delta: d.conversions.delta } : { label: "ROAS", value: x(total.roas), delta: d.roas.delta }] : undefined,
    actions: acao ? [{ label: acao.title, to: `/intelligence/${acao.id}` }] : undefined,
    openInExplorer: "/performance",
    sources: `${escopo} · ${p.label}`,
    related: PLAYBOOK.performance,
  }
}

function commerceAnswer(q: string, ctx: AskScreenContext, live: AskLive, p: Periodo): Answer {
  // Empresa sem loja: nada a ler em produtos e pedidos. A resposta diz o que falta, sem inventar venda.
  if (products.length === 0) {
    const loja = live.connections.find((c) => c.domain === "E-commerce" && (c.status === "Sincronizando" || c.status === "Ativa"))
    return {
      note: p.note,
      evidence: {
        dado: loja ? `${loja.name} conectada agora. Importando o histórico de ${loja.account}; pedidos e produtos ainda não chegaram.` : `A ${activeCompany.name} não tem loja conectada, então não há receita, pedido nem produto nas fontes.`,
        interpretacao: "Esta empresa mede lead (formulário do site). A conversão fica em Desempenho, por campanha e por página de destino.",
        recomendacao: loja ? undefined : "Se houver venda online, conectar Shopify ou Nuvemshop em Integrações.",
      },
      actions: [{ label: "Ver Desempenho", to: "/performance" }, { label: "Ver Integrações", to: "/integrations" }],
      sources: `Integrações · ${p.label}`,
    }
  }
  const filtro = (ctx.details ?? []).find((d) => d.startsWith("Filtro: "))
  const cats = filtro ? CATEGORIES.filter((c) => filtro.includes(c)) : CATEGORIES
  const lista_ = products.filter((pr) => cats.includes(pr.category))
  const sources = `Shopify e GA4 · ${p.label} vs período anterior`
  const link = (pr: Product) => ({ label: pr.name, to: `/commerce/products/${pr.id}` })

  if (/canal|canais/.test(q)) {
    const porCanal = CHANNELS.map((ch) => ({ ch, receita: lista_.reduce((a, pr) => a + pr.revenue * pr.channels[ch], 0) })).sort((a, b) => b.receita - a.receita)
    const total = porCanal.reduce((a, c) => a + c.receita, 0)
    return {
      note: p.note,
      evidence: {
        dado: lista(porCanal.map((c) => `${c.ch} ${brl(c.receita)} (${Math.round((100 * c.receita) / total)}%)`)),
        interpretacao: `${porCanal[0].ch} concentra a receita. A divisão por canal vem da origem do pedido na loja.`,
      },
      openInExplorer: "/commerce",
      sources,
    }
  }
  if (/convers|cvr|caiu|queda|funil/.test(q)) {
    const caem = lista_.filter((pr) => pr.deltas?.cvr?.tone === "bad" || funnelDiagnosis(pr).weakest).sort((a, b) => b.revenue - a.revenue)
    const ligado = (pr: Product) => live.items.find((i) => i.entity.to === `/commerce/products/${pr.id}` && isOpenish(live.statusOf(i.id)))
    return {
      note: p.note,
      evidence: {
        dado: caem.length ? caem.map((pr) => `${pr.name}: taxa de conversão ${fmt.pct((100 * pr.orders) / pr.sessions)}${pr.deltas?.cvr?.delta ? ` (${pr.deltas.cvr.delta})` : ""}`).join("; ") : "Nenhum produto da visão com queda de conversão.",
        interpretacao: caem.length ? cap(caem.map((pr) => { const w = funnelDiagnosis(pr).weakest; return w ? `${pr.name} cai na etapa de ${w.label.toLowerCase()} (${fmt.delta(w.pct)} contra ${w.basis === "anterior" ? "o período anterior" : "a média da loja"})` : `${pr.name} não tem etapa fora do padrão` }).join("; ")) + "." : undefined,
      },
      actions: caem.map((pr) => { const i = ligado(pr); return i ? { label: `Investigar ${pr.name}`, to: `/intelligence/${i.id}` } : link(pr) }),
      openInExplorer: "/commerce",
      sources,
      related: caem.length ? formacao("c4") : undefined,
    }
  }
  const ordenados = [...lista_].sort((a, b) => parseDelta(b.delta) - parseDelta(a.delta))
  const sobem = ordenados.filter((pr) => parseDelta(pr.delta) > 0).slice(0, 3)
  const caem = ordenados.filter((pr) => parseDelta(pr.delta) < 0).reverse().slice(0, 3)
  const receita = kpis.find((k) => k.id === "revenue")
  const comDelta = (pr: Product) => `${pr.name} (${pr.delta})`
  return {
    note: p.note,
    evidence: {
      dado: `${sobem.length ? `Crescem: ${lista(sobem.map(comDelta))}.` : "Nenhum produto cresce."} ${caem.length ? `Caem: ${lista(caem.map(comDelta))}.` : "Nenhum produto cai."}`,
      interpretacao: caem[0] ? `${caem[0].name} tem a maior queda de receita (${brl(caem[0].revenue)} no período)${sobem[0] ? `, e ${sobem[0].name} lidera o crescimento` : ", e nenhum produto cresce"}.` : undefined,
    },
    kpis: receita && cats.length === CATEGORIES.length ? [{ label: "Receita", value: receita.value, delta: receita.delta }, { label: "Pedidos", value: kpis.find((k) => k.id === "orders")!.value, delta: kpis.find((k) => k.id === "orders")!.delta }] : undefined,
    actions: [...caem.slice(0, 1), ...sobem.slice(0, 1)].map(link),
    openInExplorer: "/commerce",
    sources,
  }
}

function triageAnswer(q: string, live: AskLive, p: Periodo): Answer {
  const abertos = live.items.filter((i) => live.statusOf(i.id) === "open")
  const acao = abertos.filter((i) => i.group === "action")
  // Mesma ordem do Início e dos Achados (severidade, depois o mais recente): "o mais grave" é o mesmo.
  const ordenados = [...acao].sort(byPriority)
  const decididos = live.items.filter((i) => live.statusOf(i.id) === "decided")
  const n = (s: IntelligenceItem["severity"]) => acao.filter((i) => i.severity === s).length
  if (/relação|relacao|ligad|junt/.test(q)) {
    const porEntidade = [...new Set(abertos.map((i) => i.entity.name))].map((e) => ({ e, itens: abertos.filter((i) => i.entity.name === e) })).filter((g) => g.itens.length > 1)
    return {
      note: p.note,
      evidence: {
        dado: porEntidade.length ? porEntidade.map((g) => `${g.e}: ${lista(g.itens.map((i) => i.title))}`).join("; ") : "Cada achado aberto é de uma campanha, produto ou conta diferente.",
        interpretacao: porEntidade.length
          ? `${porEntidade.length === 1 ? `${porEntidade[0].e} tem ${porEntidade[0].itens.length} achados abertos` : "Há campanhas com mais de um achado aberto"}. Leia-os juntos antes de agir.`
          : "Os achados abertos podem ser tratados em paralelo.",
        hipotese: porEntidade.length ? "Os achados podem ter a mesma causa. As regras disparam separadas e não verificam isso." : undefined,
      },
      actions: porEntidade.flatMap((g) => g.itens.slice(0, 2).map((i) => ({ label: i.title, to: `/intelligence/${i.id}` }))),
      sources: `Achados abertos · ${p.label}`,
    }
  }
  const know = abertos.filter((i) => i.group === "know").length
  const opp = abertos.filter((i) => i.group === "opportunity").length
  const severidade = n("high") && n("medium") ? ` (${n("high")} de severidade alta, ${n("medium")} de média)` : n("high") ? " (severidade alta)" : n("medium") ? " (severidade média)" : ""
  const partes = [
    acao.length ? `${acao.length} ${acao.length === 1 ? "precisa" : "precisam"} de ação${severidade}` : "",
    know ? `${know} para saber` : "",
    opp ? `${opp} ${opp === 1 ? "oportunidade" : "oportunidades"}` : "",
    decididos.length ? `${decididos.length} em acompanhamento` : "",
  ].filter(Boolean)
  const dominios = [...new Set(ordenados.map((i) => i.domain.toLowerCase()))]
  return {
    note: p.note,
    evidence: {
      dado: partes.length ? `${cap(lista(partes))}.` : "Nenhum achado aberto.",
      interpretacao: ordenados.length ? `${ordenados.length === 1 ? "O achado de ação é" : "Os achados de ação são"} de ${lista(dominios)}. O mais grave é ${tituloCom(ordenados[0])}.` : "Nada precisa de ação agora.",
      recomendacao: ordenados[0] ? `Começar por ${tituloCom(ordenados[0])}. ${ordenados[0].recommendation?.text ?? "Abrir o achado e ler a evidência."}` : undefined,
    },
    actions: ordenados.slice(0, 2).map((i) => ({ label: i.title, to: `/intelligence/${i.id}` })),
    sources: `Achados abertos · ${p.label}`,
    // A recomendação é começar pelo mais grave: o processo que resolve esse achado.
    related: ordenados[0] ? aprofundarDoAchado(ordenados[0]) : undefined,
  }
}

/** "da empresa" · "da Meta Ads" · "do Google Ads" · "da Loja Norte" · "do site clinicaaurora.com.br". */
function escopoDa(label: string): string {
  if (label.startsWith("Empresa")) return "da empresa"
  if (label === "Meta Ads") return "da Meta Ads"
  if (label === "Google Ads") return "do Google Ads"
  if (label.startsWith("Loja")) return `da ${label}`
  if (label.startsWith("Site")) return `do ${min(label)}`
  return `em ${label}`
}
const naUnidadeDaMeta = (g: Goal, v: number) => (g.unit === "brl" ? brl(v) : g.unit === "x" ? x(v) : g.unit === "pct" ? fmt.pct(v) : int(Math.round(v)))
/** "CPA da empresa acima do teto (R$ 50, meta R$ 45)" · "orçamento da Meta Ads acima do ritmo (R$ 24.000 gastos de R$ 9.000)". */
function leituraDaMeta(g: Goal, st: GoalStatus): string {
  const rotulo = goalStatusLabel(st, g.higherIsBetter, g.cumulative)
  const valor = naUnidadeDaMeta(g, g.current!)
  const alvo = naUnidadeDaMeta(g, g.target)
  const detalhe = g.cumulative ? `${valor}${g.metric === "Orçamento" ? " gastos" : ""} de ${alvo}` : `${valor}, meta ${alvo}`
  return `${min(g.metric)} ${escopoDa(g.scope.label)} ${rotulo === "ritmo apertado" ? "com ritmo apertado" : rotulo} (${detalhe})`
}

function goalsAnswer(live: AskLive, p: Periodo): Answer {
  const comDado = live.goals.filter((g) => g.current !== null)
  const avaliadas = comDado.map((g) => ({ g, st: goalStatus(g.current!, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter) }))
  const fora = avaliadas.filter((a) => a.st !== "on-track")
  const noRitmo = avaliadas.length - fora.length
  const semDado = live.goals.length - comDado.length
  // O achado mais urgente aberto, na ordem da fila (severidade × recência): antes era sempre o de CPL.
  const urgente = live.items.filter((i) => i.group === "action" && live.statusOf(i.id) === "open").sort(byPriority)[0]
  const partes = [noRitmo ? `${noRitmo} no alvo ou no ritmo` : "", fora.length ? `${fora.length} fora` : "", semDado ? `${semDado} sem dado da fonte` : ""].filter(Boolean)
  return {
    note: p.note,
    evidence: {
      dado: live.goals.length ? `${live.goals.length} metas: ${lista(partes)}.` : "Nenhuma meta definida.",
      interpretacao: fora.length ? `${cap(fora.map(({ g, st }) => leituraDaMeta(g, st)).join("; "))}.` : comDado.length ? "Todas as metas com dado estão no alvo ou no ritmo." : undefined,
      recomendacao: urgente ? `Mais urgente: ${tituloCom(urgente)}. ${urgente.recommendation?.text ?? "Abrir o achado e ler a evidência."}` : undefined,
    },
    actions: [...(urgente ? [{ label: urgente.title, to: `/intelligence/${urgente.id}` }] : []), { label: "Ver metas", to: "/goals" }],
    sources: `Metas · ${fontes} · ${p.label}`,
    related: PLAYBOOK.performance,
  }
}

const ESTADO: Record<Connection["status"], string> = { Ativa: "ativa", Sincronizando: "sincronizando", "Autorização expirada": "autorização expirada", Erro: "com erro de sincronização", Desconectada: "desconectada" }

function connectionsAnswer(live: AskLive, p: Periodo): Answer {
  // Empresa sem loja (PD-040): Shopify e Nuvemshop desconectadas não são fonte fora do ar, são fonte que a
  // empresa não tem. Não entram na lista nem pedem reconexão. Conectada agora (sincronizando), entram.
  const semLoja = (c: Connection) => semReceita && c.domain === "E-commerce" && c.status === "Desconectada"
  const lidas = live.connections.filter((c) => !semLoja(c))
  const lojaConectada = live.connections.some((c) => c.domain === "E-commerce" && c.status !== "Desconectada")
  const nuncaTiveram = lojaConectada ? [] : live.connections.filter(semLoja)
  // Desconectada não tem dado a mostrar; com erro ou autorização vencida, as telas param no último recebido.
  const desconectadas = lidas.filter((c) => c.status === "Desconectada")
  const comErro = lidas.filter((c) => c.status === "Erro" || c.status === "Autorização expirada")
  // Primeira sincronização (Q33 A): conectada, mas sem histórico ainda — não é para reconectar, é para esperar.
  const primeira = lidas.filter((c) => c.status === "Sincronizando")
  const nomes = (l: Connection[]) => lista(l.map((c) => c.name))
  const dela = (l: Connection[]) => (l.length === 1 ? "dela" : "delas")
  const estado =
    [
      comErro.length ? `${nomes(comErro)} ${comErro.length === 1 ? "está" : "estão"} sem dado novo, e as telas que dependem ${dela(comErro)} mostram o último dado recebido.` : "",
      desconectadas.length ? `${nomes(desconectadas)} ${desconectadas.length === 1 ? "está desconectada" : "estão desconectadas"}, e o que depende ${dela(desconectadas)} fica sem dado.` : "",
      primeira.length ? `Importando o histórico de ${lista(primeira.map((c) => c.account))}; os números ainda não chegaram.` : "",
    ]
      .filter(Boolean)
      .join(" ") || "Todas as fontes em dia."
  const acoes = [comErro.length ? `Reconectar ${nomes(comErro)}` : "", desconectadas.length ? `${comErro.length ? "conectar" : "Conectar"} ${nomes(desconectadas)}` : ""].filter(Boolean)
  return {
    note: p.note,
    evidence: {
      dado: `${lidas.map((c) => `${c.name}: ${ESTADO[c.status]}${c.status !== "Desconectada" && c.account !== "—" ? `, ${c.account}` : ""}${c.lastSync !== "—" ? `, ${c.lastSync}` : ""}`).join("; ")}.`,
      interpretacao: `${estado}${nuncaTiveram.length ? ` ${nomes(nuncaTiveram)} não ${nuncaTiveram.length === 1 ? "está conectada" : "estão conectadas"} (a empresa não tem loja).` : ""}`,
      recomendacao: acoes.length ? `${acoes.join(" e ")} em Integrações.` : undefined,
    },
    actions: [{ label: "Ver Integrações", to: "/integrations" }],
    sources: `Integrações · ${p.label}`,
  }
}

/** Pergunta de orçamento vai ao achado de ritmo da conta (B1 · PD-038) quando ele está na fila. */
function budgetAnswer(q: string, live: AskLive, p: Periodo): Answer | null {
  if (!/orçamento|orcamento|investimento|gasto|verba/.test(q)) return null
  const b1 = live.items.find((i) => i.detection.ruleId === "B1" && i.entity.kind === "account" && isOpenish(live.statusOf(i.id)))
  return b1 ? insightAnswer(b1, "qual é a evidência mais forte?", p) : null
}

function overviewAnswer(q: string, live: AskLive, p: Periodo): Answer {
  const orcamento = budgetAnswer(q, live, p)
  if (orcamento) return orcamento
  if (/meta|atingind|ritmo|alvo/.test(q)) return goalsAnswer(live, p)
  if (/eficiên|eficien|perdend|desperd/.test(q)) {
    const cplGoal = goalOf(live, CUSTO)?.target ?? 45
    const acima = campaigns.filter((c) => cplOf(c) > cplGoal).sort((a, b) => b.spend - a.spend)
    const excesso = acima.reduce((a, c) => a + (c.spend - c.conversions * cplGoal), 0)
    return {
      note: p.note,
      evidence: {
        dado: acima.length ? `${acima.length} ${acima.length === 1 ? "campanha" : "campanhas"} com ${CUSTO} acima da meta (${brl(cplGoal)}) ${acima.length === 1 ? "soma" : "somam"} ${brl(acima.reduce((a, c) => a + c.spend, 0))} de investimento` : `Nenhuma campanha passa da meta de ${CUSTO} (${brl(cplGoal)}).`,
        interpretacao: acima.length ? `Com o ${CUSTO} na meta, ${vocab.feminino ? "as mesmas" : "os mesmos"} ${vocab.resultados} custariam ${brl(excesso)} a menos, e ${acima[0].name} responde pela maior parte.` : undefined,
        hipotese: acima.length ? `Parte desse valor pode ser o custo normal de prospecção, que costuma ter ${CUSTO} maior.` : undefined,
      },
      table: acima.length ? { columns: ["Campanha", "Investimento", CUSTO, "Acima da meta"], rows: acima.slice(0, 4).map((c) => [c.name, brl(c.spend), brl(cplOf(c)), brl(c.spend - c.conversions * cplGoal)]) } : undefined,
      openInExplorer: "/performance",
      sources: `Meta Ads e Google Ads · ${p.label}`,
      // O excesso se corrige redistribuindo a verba entre campanhas: o processo de estruturação de mídia.
      related: acima.length ? PLAYBOOK.estruturacao : undefined,
    }
  }
  if (/mudou|semana|novidade|aconteceu/.test(q)) {
    // O seed não tem recorte semanal: a resposta diz o que cobre em vez de chamar o mês de "semana".
    const semana = /semana/.test(q) ? `Não há recorte por semana.${p.note ? "" : ` A resposta cobre 1–${seedPeriod.dataUntil.split(" ")[0]} set.`}` : undefined
    return {
      note: [p.note, semana].filter(Boolean).join(" ") || undefined,
      evidence: {
        dado: `${changes.map((c, i) => (i === 0 ? c.dado : min(c.dado))).join("; ")}.`,
        interpretacao: changes.map((c) => c.interpretacao).filter(Boolean).slice(0, 2).join(" "),
        hipotese: changes.find((c) => c.hipotese)?.hipotese,
        recomendacao: changes.find((c) => c.recomendacao)?.recomendacao,
      },
      sources: `${fontes} · ${p.label}`,
      // O resumo do que mudou é a pauta da reunião de resultados (PRD § 20: gerar pautas de reunião).
      related: PLAYBOOK.reuniao,
    }
  }
  const k = (id: string) => kpis.find((y) => y.id === id)!
  const topo = live.items.filter((i) => i.group === "action" && live.statusOf(i.id) === "open").sort(byPriority)[0]
  const status = (metric: string) => {
    const g = goalOf(live, metric)
    if (!g || g.current === null) return "sem meta"
    return goalStatusLabel(goalStatus(g.current, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter), g.higherIsBetter, g.cumulative)
  }
  const noAlvo = (metric: string) => {
    const g = goalOf(live, metric)
    return !!g && g.current !== null && goalStatus(g.current, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter) === "on-track"
  }
  // O que a empresa lê primeiro: receita, ROAS e CPA na Norte; leads e CPL na clínica, que não vende online.
  // O segundo valor é o nome da meta em Metas, já no vocabulário da empresa (Q35 A).
  const LIDAS: Record<CompanyId, [string, string][]> = {
    norte: [["revenue", "Receita"], ["roas", "ROAS"], ["cpl", CUSTO], ["spend", "Orçamento"]],
    aurora: [["leads", CONV], ["cpl", CUSTO], ["cvr", "Taxa de conversão"], ["spend", "Orçamento"]],
  }
  const lidas = LIDAS[activeCompanyId]
  const bem = lidas.filter(([, m]) => noAlvo(m)).map(([, m]) => m)
  const mal = lidas.filter(([, m]) => !noAlvo(m) && goalOf(live, m)?.current != null).map(([, m]) => m)
  const naMeta = bem.length
    ? `${cap(lista(bem.map(min)))} ${bem.length === 1 ? "está" : "estão"} na meta${mal.length ? `, mas ${lista(mal.map(comArtigo))} não` : ""}.`
    : "Nenhuma das metas lidas está no alvo ou no ritmo."
  return {
    note: p.note,
    evidence: {
      dado: `${lidas.map(([id, m], i) => { const t = id === "spend" ? `Investimento ${k(id).value} (orçamento ${status(m)})` : `${rotuloKpi(id, k(id).label)} ${k(id).value} (${k(id).delta}, ${status(m)})`; return i === 0 ? t : min(t) }).join("; ")}.`,
      interpretacao: `${naMeta}${topo ? ` O achado aberto mais grave é ${tituloCom(topo)}.` : ""}`,
      recomendacao: topo?.recommendation?.text,
    },
    kpis: lidas.slice(0, 3).map(([id]) => ({ label: rotuloKpi(id, k(id).label), value: k(id).value, delta: k(id).delta })),
    actions: topo ? [{ label: topo.title, to: `/intelligence/${topo.id}` }, { label: "Achados", to: "/intelligence" }] : [{ label: "Achados", to: "/intelligence" }],
    sources: `${fontes} · ${p.label}`,
    related: PLAYBOOK.performance,
  }
}

// ---------------------------------------------------------------- API

export function suggestionsFor(ctx: AskScreenContext): string[] {
  const e = ctx.entity
  if (e?.kind === "campaign") {
    const c = findCampaign(e.id)
    if (c) {
      const d = deltasFromSeries(dailySeries([c])) ?? campaignDeltas(c)
      const outra = campaigns.filter((o) => o.id !== c.id).sort((a, b) => cplOf(a) - cplOf(b))[0]
      // Com funil de página (empresa sem loja), a terceira pergunta separa antes e depois do clique.
      return [d.cpl.tone === "bad" ? `por que o ${CUSTO} subiu?` : "o que mudou nesta campanha?", `qual ${levelWord(c)} está pior?`, c.pageFunnel ? `onde a página perde ${UMA_CONV}?` : `comparar com ${outra.name}`]
    }
  }
  if (e?.kind === "product") return ["onde está o gargalo do funil?", "quais campanhas trazem tráfego para este produto?", "o que mudou no período?"]
  if (e?.kind === "insight") return ["explique esta detecção", "qual é a evidência mais forte?", "o que acontece se eu não agir?"]
  const s = ctx.scope
  if (s === "Desempenho") return [`quais campanhas estão acima da meta de ${CUSTO}?`, semReceita ? `qual campanha tem o menor ${CUSTO}?` : "onde o ROAS caiu?", "resuma esta visão"]
  if (s === "E-commerce") return semReceita ? ["o que esta empresa mede sem loja?", "como conectar uma loja?"] : ["quais produtos crescem mais?", "onde a conversão caiu?", "qual canal rende mais?"]
  if (s === "Achados") return ["resuma o que está aberto", "o que é mais urgente?", "há relação entre os achados?"]
  if (s === "Metas") return semReceita ? ["quais metas estão fora?", `vou bater a meta de ${vocab.resultados}?`, `o que puxa o ${CUSTO} para cima?`] : ["quais metas estão fora?", "por que o orçamento está acima do ritmo?", `o que puxa o ${CUSTO} para cima?`]
  if (s === "Integrações") return ["alguma fonte está parada?", "o que para de atualizar sem uma fonte?"]
  return ["o que mudou esta semana?", "estou atingindo minhas metas?", semReceita ? "por que os leads caíram?" : "vou estourar o orçamento do mês?"]
}

/** Vocabulário que este mock consegue responder. Fora dele a resposta é "não sei" — nunca um palpite. */
const KNOWN = /cpl|cpa|aquisi|cpm|ctr|roas|conver|cvr|receita|venda|pedido|ticket|produto|campanha|conjunto|grupo|anúncio|anuncio|ad ?set|funil|gargalo|pagamento|checkout|carrinho|sess|tráfego|trafego|meta|orçamento|orcamento|investimento|gasto|custo|canal|achado|detec|evidênc|evidenc|aberto|urgente|agir|relação|relacao|eficiên|eficien|perdend|desperd|mudou|semana|período|periodo|compar|pior|melhor|crescem|caiu|queda|rende|resum|\bvis[aã]o\b|fonte|integra|conex|parad|lead|retorno|explique|ritmo|alvo|loja|formul|página|pagina|envio|whatsapp|mede/i

/** "Não sei" honesto: diz o que não tem, sem inventar métrica (PD-016 · princípio 1). */
const unknown = (sources: string, note?: string): Answer => ({
  note,
  evidence: {
    dado: "Não encontrei esse dado nas fontes conectadas desta empresa.",
    interpretacao: semReceita
      ? "As fontes conectadas cobrem mídia (Meta Ads e Google Ads) e site (GA4). Loja, CRM, agenda e concorrentes ficam de fora."
      : "As fontes conectadas cobrem mídia (Meta Ads e Google Ads), site (GA4) e loja (Shopify). Estoque, CRM e concorrentes ficam de fora.",
    recomendacao: "Reformule com uma métrica destas fontes ou conecte a fonte que falta em Integrações.",
  },
  actions: [{ label: "Ver Integrações", to: "/integrations" }],
  sources,
  semDado: true,
})

export function answerFor(ctx: AskScreenContext, question: string, period: string, live: AskLive = seedLive): Answer {
  // Só a pergunta vai para minúsculas (para casar o vocabulário); o texto da resposta não.
  const q = question.toLowerCase()
  const p = periodNote(period)
  if (!KNOWN.test(q)) return unknown(`fontes conectadas · ${p.label}`, p.note)
  const e = ctx.entity
  if (e?.kind === "campaign") {
    const c = findCampaign(e.id)
    if (c) return campaignAnswer(c, q, live, p)
  }
  if (e?.kind === "product") {
    const pr = findProduct(e.id)
    if (pr) return productAnswer(pr, q, live, p)
  }
  if (e?.kind === "insight") {
    const i = findItem(e.id)
    if (i) return insightAnswer(i, q, p)
  }
  switch (ctx.scope) {
    case "Desempenho":
      return performanceAnswer(q, ctx, live, p)
    case "E-commerce":
      return commerceAnswer(q, ctx, live, p)
    case "Achados":
      return triageAnswer(q, live, p)
    case "Metas":
      return budgetAnswer(q, live, p) ?? (PERGUNTA_CUSTO.test(q) && !/meta/.test(q) ? performanceAnswer(q, ctx, live, p) : goalsAnswer(live, p))
    case "Integrações":
      return connectionsAnswer(live, p)
    default:
      return overviewAnswer(q, live, p)
  }
}

// Conversas salvas do seed: só a pergunta e o contexto. A resposta é montada pelo mesmo motor da conversa
// (`features/ask-ai/runtime/seed.ts`), então retomar uma delas mostra o que a resposta diria hoje sobre
// aquela entidade, e não um texto congelado de outra.
export type SeedThread = { id: string; title: string; when: string; context: AskScreenContext; question: string; at: string }
const thread = (id: string, title: string, when: string, context: AskScreenContext, question: string, at: string): SeedThread => ({ id, title, when, context, question, at })

const THREADS: Record<CompanyId, SeedThread[]> = {
  norte: [
    thread("t-cpl-x", "CPA Prospecção | Coleção Primavera", "hoje", { scope: "Desempenho", details: ["Campanha: Prospecção | Coleção Primavera", "Plataforma: Meta Ads"], entity: { kind: "campaign", id: "campaign-x" } }, "por que o CPA subiu?", "09:12"),
    thread("t-produto-z", "Vestido Midi Linho", "ontem", { scope: "E-commerce", details: ["Produto: Vestido Midi Linho · VES-MIDI-LIN"], entity: { kind: "product", id: "mock-product-z" } }, "onde está o gargalo do funil?", "17:40"),
    thread("t-receita", "Receita de setembro", "12 set", { scope: "Visão geral" }, "estou atingindo minhas metas?", "08:05"),
  ],
  aurora: [
    thread("t-aurora-implante", "Formulário de implante", "hoje", { scope: "Desempenho", details: ["Campanha: Leads | Implante Dentário", "Plataforma: Meta Ads"], entity: { kind: "campaign", id: "aurora-implante-meta" } }, "onde a página perde lead?", "08:50"),
    thread("t-aurora-metas", "Metas de setembro", "12 set", { scope: "Visão geral" }, "estou atingindo minhas metas?", "08:10"),
  ],
}

/** Conversas da empresa ativa (contrato 05: threads salvas por empresa). */
export const seedThreads: SeedThread[] = THREADS[activeCompanyId]
