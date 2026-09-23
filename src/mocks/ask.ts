// Seed do Ask AI (mock): sugestões por escopo, respostas no padrão de evidência (PD-016),
// status operacional observável e threads salvas por company (Decision log 05).
//
// **Toda resposta é montada a partir do seed da entidade em contexto** (campanha · produto · achado)
// ou da visão atual (filtros do Explorador, fila viva de triagem, metas, integrações). Antes as
// respostas eram roteiros fixos: perguntar pela Bolsa Tote Couro devolvia o funil do Vestido Midi
// Linho, "por que o CPL subiu?" na Busca | Marca e Genérico (CPL −7%) respondia com o Lookalike 1% da
// Meta, e qualquer achado recebia a regra G2 de CPL (análise de usabilidade · 2026-09-22).
// A regra do contrato 05 vale literalmente: nunca inventar métrica, sempre fonte · conta · período.
import type { AskScreenContext } from "@/components/shell/ask-context"
import { effectiveTarget, formatGoalDistance, goalStatus, goalStatusLabel } from "@/lib/goal-status"
import { fmt } from "@/lib/format"
import { agentQuery, type AgentId } from "@/mocks/agents"
import { activeCompany, activeCompanyId, type CompanyId } from "@/mocks/companies"
import { CATEGORIES, CHANNELS, campaignsForProduct, commerceDeltasFromSeries, commerceSeries, findProduct, funnelDiagnosis, products, type Product } from "@/mocks/commerce"
import { items as seedItems, findItem, type IntelligenceItem, type ItemStatus } from "@/mocks/intelligence"
import { PERIOD_ELAPSED, connections as seedConnections, goals as seedGoals, type Connection, type Goal } from "@/mocks/misc"
import { aggregate, campaignDeltas, campaigns, dailySeries, deltasFromSeries, findCampaign, metricMeta, pageFunnelDiagnosis, type Campaign } from "@/mocks/performance"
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
}
export type Message = { id: string; role: "user" | "assistant" | "system"; text?: string; answer?: Answer; at: string }
export type Thread = { id: string; title: string; when: string; context: AskScreenContext; company: string; period: string; messages: Message[] }

/** Estado vivo que a resposta lê: fila de triagem, metas e conexões da sessão. */
export type AskLive = {
  items: IntelligenceItem[]
  statusOf: (id: string) => ItemStatus
  followUpOf: (id: string) => string | null
  goals: Goal[]
  connections: Connection[]
}

/** Estado inicial do seed, para threads salvas e leituras fora da shell. */
export const seedLive: AskLive = {
  items: seedItems,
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
    : e?.kind === "insight" ? findItem(e.id)?.source ?? "as fontes"
    : ctx.scope === "E-commerce" ? "Shopify e GA4"
    : ctx.scope === "Desempenho" ? "Meta Ads e Google Ads"
    : ctx.scope === "Achados" ? "a fila de achados"
    : "as fontes conectadas"
  return [`Consultando ${fonte}…`, "Comparando períodos…", "Buscando metas…", "Preparando análise…"]
}

// ---------------------------------------------------------------- utilidades

const brl = fmt.brl
const x = fmt.multiple
const int = fmt.int
const cplOf = (t: { spend: number; conversions: number }) => (t.conversions ? t.spend / t.conversions : 0)
const roasOf = (t: { spend: number; revenue: number }) => (t.spend ? t.revenue / t.spend : 0)
const accountOf = (name: string, live: AskLive) => live.connections.find((c) => c.name === name)?.account ?? name
const levelWord = (c: Campaign) => (c.childLabel === "Conjuntos de anúncios" ? "conjunto de anúncios" : "grupo de anúncios")
const isOpenish = (s: ItemStatus) => s === "open" || s === "decided" || s === "snoozed"

// Empresa sem loja (PD-040): sem receita não há ROAS, e o que conta como conversão é o lead. Toda
// resposta que citaria "ROAS 0,0x" cita o CPL; a lista de fontes é a da empresa, não a da Norte.
const semReceita = !activeCompany.hasStore
const CONV = metricMeta.conversions.label
const FONTES: Record<CompanyId, string> = { norte: "Meta Ads · Google Ads · GA4 · Shopify", aurora: "Meta Ads · Google Ads · GA4" }
const fontes = FONTES[activeCompanyId]
const roasPart = (t: { revenue: number; spend: number }, delta?: string) => (semReceita ? "" : ` · ROAS ${x(roasOf(t))}${delta ? ` (${delta})` : ""}`)

function goalOf(live: AskLive, metric: string, scopeLabel?: string): Goal | undefined {
  const scoped = scopeLabel ? live.goals.find((g) => g.metric === metric && g.scope.label === scopeLabel) : undefined
  return scoped ?? live.goals.find((g) => g.metric === metric && g.scope.label.startsWith("Empresa")) ?? live.goals.find((g) => g.metric === metric)
}

/** Período do header × período do seed (PD-033): fora do seed a resposta diz que usa Set 01–30. */
function periodNote(period: string): { label: string; note?: string } {
  if (period === seedPeriod.label) return { label: `${seedPeriod.label} (dados até ${seedPeriod.dataUntil})` }
  return { label: `${seedPeriod.label} (dados até ${seedPeriod.dataUntil})`, note: `Sem dado para ${period} neste protótipo: a leitura abaixo usa ${seedPeriod.label}.` }
}

function itemsOf(live: AskLive, to: string): IntelligenceItem[] {
  return live.items.filter((i) => i.entity.to === to && isOpenish(live.statusOf(i.id)))
}

function agentLink(capability: AgentId, from: { campaign?: Campaign; product?: Product }, achado?: string): string {
  const q = [agentQuery(capability, from), achado ? `achado=${achado}` : ""].filter(Boolean).join("&")
  return `/agents/${capability}${q ? `?${q}` : ""}`
}

function itemActions(i: IntelligenceItem): AnswerAction[] {
  const out: AnswerAction[] = [{ label: "Abrir achado", to: `/intelligence/${i.id}` }]
  const agent = i.actions.agent
  if (agent) {
    const id = i.entity.to?.split("/").pop()
    const from = i.entity.kind === "product" ? { product: findProduct(id) } : { campaign: findCampaign(id) }
    out.unshift({ label: agent.label, to: agentLink(agent.capability as AgentId, from, i.id) })
  }
  return out
}

// ---------------------------------------------------------------- campanha

function levelsTable(c: Campaign, live: AskLive): AnswerTable {
  const word = c.childLabel === "Conjuntos de anúncios" ? "Conjunto" : "Grupo"
  return {
    columns: semReceita ? [word, "Investimento", "CPL", CONV] : [word, "Investimento", "CPL", "ROAS", CONV],
    rows: [...c.children]
      .sort((a, b) => cplOf(b) - cplOf(a))
      .map((l) => {
        const nome = `${l.name}${l.attention && isOpenish(live.statusOf(l.attention.id)) ? " ⚠" : ""}`
        return semReceita ? [nome, brl(l.spend), brl(cplOf(l)), int(l.conversions)] : [nome, brl(l.spend), brl(cplOf(l)), x(roasOf(l)), int(l.conversions)]
      }),
  }
}

function campaignAnswer(c: Campaign, q: string, live: AskLive, p: { label: string; note?: string }): Answer {
  const t = aggregate([c])
  const d = deltasFromSeries(dailySeries([c])) ?? campaignDeltas(c)
  const cpl = t.cpl
  const cplGoal = goalOf(live, "CPL", c.platform)?.target ?? 45
  const roasGoal = goalOf(live, "ROAS")?.target ?? 4
  const sources = `${c.platform} · conta ${accountOf(c.platform, live)} · ${p.label} vs período anterior`
  const itens = itemsOf(live, `/performance/campaigns/${c.id}`)
  const principal = itens.find((i) => i.group === "action") ?? itens[0]
  const word = levelWord(c)
  const creative = { label: "Agente: Criativo", to: agentLink("creative", { campaign: c }, principal?.id) }

  // Sem receita não há ROAS da campanha: responde pelo CPL e diz por quê, em vez de citar 0,0x.
  if (semReceita && /roas|retorno/.test(q)) {
    const r = campaignAnswer(c, "o que mudou nesta campanha?", live, p)
    return { ...r, note: `Sem receita nas fontes desta empresa não há ROAS: ${activeCompany.name} não tem loja nem venda importada. O retorno da ${c.name} se lê pelo CPL.` }
  }

  if (/pior|conjunto|grupo|ad ?set|nível|nivel/.test(q)) {
    const w = [...c.children].sort((a, b) => cplOf(b) - cplOf(a))[0]
    const share = Math.round((100 * w.spend) / c.spend)
    const acima = Math.round((100 * cplOf(w)) / cpl - 100)
    const ligado = w.attention ? findItem(w.attention.id) : undefined
    return {
      note: p.note,
      evidence: {
        dado: `${w.name}: CPL ${brl(cplOf(w))}${roasPart(w)} · ${share}% do investimento da campanha`,
        interpretacao: `É o ${word} com o pior CPL da ${c.name}: ${acima > 0 ? `${acima}% acima` : "no nível"} do CPL da campanha (${brl(cpl)}).`,
        hipotese: ligado?.evidence.hipotese,
      },
      table: levelsTable(c, live),
      actions: [creative, ...(ligado ? [{ label: "Abrir achado", to: `/intelligence/${ligado.id}` }] : [])],
      sources,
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
        dado: `${c.landing ?? "Página"}: ${steps.map((s) => `${s.label} ${int(s.value)}${s.rate !== null ? ` (${fmt.pct(s.rate * 100)}${s.vsPrev !== null ? ` · ${fmt.delta(s.vsPrev)} vs anterior` : ""})` : ""}`).join(" → ")}`,
        interpretacao: weakest
          ? `A maior queda está em ${weakest.label.toLowerCase()} (${fmt.delta(weakest.vsPrev ?? 0)} contra o período anterior)${f.device ? `, quase toda no celular (${f.device.mobile}%; computador ${f.device.desktop}%)` : ""}: o problema é depois do clique.`
          : `A página converte como antes${menosSessoes !== null && menosSessoes <= -20 ? `; o que caiu foram as sessões (${menosSessoes}%), antes da página: o anúncio atrai menos gente` : ""}.`,
        hipotese: principal?.evidence.hipotese,
        recomendacao: principal?.recommendation?.text,
      },
      actions: [{ label: "Agente: Página de destino", to: agentLink("landing", { campaign: c }, principal?.id) }, ...(principal ? [{ label: "Abrir achado", to: `/intelligence/${principal.id}` }] : [])],
      sources: `GA4 · página ${c.landing ?? "da campanha"} · ${p.label} vs período anterior`,
    }
  }

  if (/compar/.test(q)) {
    const others = campaigns.filter((o) => o.id !== c.id && o.conversions > 0).sort((a, b) => cplOf(a) - cplOf(b))
    const o = others[0]
    const barata = cplOf(c) <= cplOf(o) ? c : o
    const cara = barata === c ? o : c
    return {
      note: p.note,
      evidence: {
        dado: `${c.name}: CPL ${brl(cplOf(c))}${roasPart(c)} — ${o.name}: CPL ${brl(cplOf(o))}${roasPart(o)}`,
        interpretacao: `${barata.name} converte com ${Math.round((100 * cplOf(barata)) / cplOf(cara))}% do custo por conversão da ${cara.name}.${c.platform !== o.platform || c.objective !== o.objective ? ` Plataformas ou objetivos diferentes (${c.platform} ${c.objective} × ${o.platform} ${o.objective}): a comparação é indicativa.` : ""}`,
      },
      kpis: [
        { label: `CPL ${c.name.split(" | ")[0]}`, value: brl(cplOf(c)), delta: d.cpl.delta },
        { label: `CPL ${o.name.split(" | ")[0]}`, value: brl(cplOf(o)), delta: campaignDeltas(o).cpl.delta },
      ],
      openInExplorer: "/performance",
      sources: `${[...new Set([c.platform, o.platform])].join(" · ")} · ${p.label}`,
    }
  }

  // Por que / o que mudou (padrão). A premissa da pergunta é conferida contra o dado.
  const dado = `CPL ${brl(cpl)} (${d.cpl.delta}) · ${CONV} ${int(t.conversions)} (${d.conversions.delta}) · Investimento ${brl(t.spend)} (${d.spend.delta})${roasPart(t, d.roas.delta)}`
  const perguntaSubiu = /subiu|aument|piorou|alto|caro/.test(q) && /cpl|custo/.test(q)
  const premissaFalsa = perguntaSubiu && d.cpl.tone === "good"
  const posMeta = (v: number, alvo: number, maiorMelhor: boolean) => ((maiorMelhor ? v >= alvo : v <= alvo) ? "dentro da meta" : "fora da meta")
  if (principal && !premissaFalsa) {
    return {
      note: p.note,
      evidence: {
        dado: `${dado} · ${principal.evidence.dado}`,
        interpretacao: principal.evidence.interpretacao,
        hipotese: principal.evidence.hipotese,
        recomendacao: principal.recommendation?.text,
      },
      table: levelsTable(c, live),
      actions: itemActions(principal),
      openInExplorer: "/performance",
      sources,
    }
  }
  return {
    note: premissaFalsa ? `O CPL da ${c.name} não subiu: caiu ${d.cpl.delta.replace(/^[-−]/, "")} contra o período anterior.` : p.note,
    evidence: {
      dado,
      interpretacao: `Sem achado aberto para esta campanha. CPL ${posMeta(cpl, cplGoal, false)} da conta (${brl(cplGoal)})${semReceita ? "" : ` e ROAS ${posMeta(t.roas, roasGoal, true)} (${x(roasGoal)})`}; o ${word} mais caro é ${[...c.children].sort((a, b) => cplOf(b) - cplOf(a))[0].name}.`,
    },
    table: levelsTable(c, live),
    actions: [creative],
    openInExplorer: "/performance",
    sources,
  }
}

// ---------------------------------------------------------------- produto

const STAGE_HYPOTHESIS: Record<string, string> = {
  addToCart: "A página do produto (preço, fotos, prova social) pode estar abaixo da expectativa criada pelo anúncio.",
  checkout: "Frete, meio de pagamento ou cadastro obrigatório podem estar afastando quem já decidiu comprar.",
  orders: "Recusa ou erro no pagamento pode estar derrubando pedidos que chegaram a ser iniciados.",
}

function productAnswer(pr: Product, q: string, live: AskLive, p: { label: string; note?: string }): Answer {
  const itens = itemsOf(live, `/commerce/products/${pr.id}`)
  const principal = itens[0]
  const sources = `GA4 e-commerce · Shopify ${accountOf("Shopify", live)} · ${p.label} vs período anterior`

  if (/campanha|tráfego|trafego|mídia|midia|anúncio|anuncio/.test(q)) {
    const cs = campaignsForProduct(pr.id)
    if (cs.length === 0)
      return {
        note: p.note,
        evidence: {
          dado: `Nenhuma campanha com rastreamento confiável aponta para ${pr.name}.`,
          interpretacao: "Sem UTM ou página de destino rastreável, a relação entre mídia e este produto fica indisponível. Não é falta de campanha, é falta de rastro.",
          recomendacao: "Padronizar UTMs das campanhas que levam a este produto.",
        },
        actions: [{ label: "Agente: Rastreamento", to: agentLink("tracking", { product: pr }) }],
        sources: `Meta Ads · Google Ads · GA4 (UTM) · ${p.label}`,
      }
    return {
      note: p.note,
      evidence: {
        dado: cs.map((c) => `${c.name} (${c.platform}) · Investimento ${brl(c.spend)} · Conversões ${int(c.conversions)}`).join(" — "),
        interpretacao: `${cs.length === 1 ? "Uma campanha leva" : `${cs.length} campanhas levam`} tráfego a este produto. Relação por página de destino e UTM; não é atribuição.`,
      },
      actions: cs.map((c) => ({ label: c.name, to: `/performance/campaigns/${c.id}` })),
      sources: `${[...new Set(cs.map((c) => c.platform))].join(" · ")} · GA4 (UTM) · ${p.label}`,
    }
  }

  const deltas = commerceDeltasFromSeries(commerceSeries([pr]))
  if (/mudou|dias|semana|período|periodo|variação|variacao/.test(q)) {
    return {
      note: p.note,
      evidence: {
        dado: `Receita ${brl(pr.revenue)} (${deltas?.revenue?.delta ?? "—"}) · Pedidos ${int(pr.orders)} (${deltas?.orders?.delta ?? "—"}) · Sessões ${int(pr.sessions)} (${deltas?.sessions?.delta ?? "—"}) · Taxa de conversão ${fmt.pct((100 * pr.orders) / pr.sessions)} (${deltas?.cvr?.delta ?? "—"})`,
        interpretacao: principal ? principal.evidence.interpretacao : "Sem achado aberto para este produto: as variações estão dentro das regras de detecção.",
      },
      actions: principal ? itemActions(principal) : undefined,
      openInExplorer: "/commerce",
      sources,
    }
  }

  const { steps, weakest } = funnelDiagnosis(pr)
  const funil = steps.map((s) => `${s.label} ${int(s.value)}${s.rate !== null ? ` (${fmt.pct(s.rate * 100)})` : ""}`).join(" → ")
  const passo = weakest && steps.find((s) => s.key === weakest.key)
  return {
    note: p.note,
    evidence: {
      dado: `${pr.name}: ${funil} · cada etapa sobre a anterior`,
      interpretacao: passo
        ? `A maior queda está em ${passo.label}: ${fmt.delta(weakest!.pct)} ${weakest!.basis === "anterior" ? "contra o período anterior" : "contra a média do e-commerce"}${weakest!.basis === "anterior" && passo.vsStore !== null ? ` e ${fmt.delta(passo.vsStore)} contra a média do e-commerce` : ""}.`
        : "Nenhuma etapa cai 20% ou mais contra o período anterior ou contra a média do e-commerce: o gargalo, se houver, não está no funil.",
      hipotese: principal?.evidence.hipotese ?? (passo ? STAGE_HYPOTHESIS[passo.key] : undefined),
      recomendacao: principal?.recommendation?.text,
    },
    actions: principal ? itemActions(principal) : [{ label: "Agente: Página de destino", to: agentLink("landing", { product: pr }) }],
    sources,
  }
}

// ---------------------------------------------------------------- achado

function insightAnswer(i: IntelligenceItem, q: string, p: { label: string; note?: string }): Answer {
  const det = i.detection
  const sources = `${i.source} · ${det.account} · ${det.window}`
  const regra = det.rule.split(" — ")[0]
  if (/evidência|evidencia|forte|prova/.test(q)) {
    return {
      note: p.note,
      evidence: { dado: i.evidence.dado, interpretacao: i.evidence.interpretacao, recomendacao: i.recommendation ? `${i.recommendation.text} (${i.recommendation.basis.replace(/^DADO · /, "base: ")})` : undefined },
      actions: itemActions(i).filter((a) => a.label !== "Abrir achado"),
      sources,
    }
  }
  if (/não agir|nao agir|se eu não|se eu nao|ignorar|esperar/.test(q)) {
    const limite = det.threshold !== undefined ? ` O limite da regra é ${det.threshold.toLocaleString("pt-BR")}${det.goal !== undefined ? ` e a meta, ${det.goal.toLocaleString("pt-BR")}` : ""}.` : ""
    return {
      note: p.note,
      evidence: {
        dado: `${det.metric} ${det.current} · referência ${det.reference} · janela ${det.window}`,
        interpretacao: `Sem mudança, a melhor estimativa é a própria janela de ${det.window.split(" ")[0]}: ${det.metric} segue em ${det.current} e o achado continua aberto.${limite}`,
        hipotese: i.evidence.hipotese ? `Se a hipótese se confirmar (${i.evidence.hipotese.replace(/\.$/, "").toLowerCase()}), o efeito tende a continuar enquanto a causa estiver lá.` : undefined,
        recomendacao: i.recommendation?.text,
      },
      actions: itemActions(i).filter((a) => a.label !== "Abrir achado"),
      sources,
    }
  }
  return {
    note: p.note,
    evidence: {
      dado: `Regra ${det.ruleId} (${regra}): ${det.metric} ${det.current} vs ${det.reference}${det.threshold !== undefined ? ` · limite ${det.threshold.toLocaleString("pt-BR")}` : ""}`,
      interpretacao: `A detecção é determinística: compara ${det.window} e dispara quando o valor passa do limite. Ela diz o que mudou, não por quê.`,
      hipotese: i.evidence.hipotese ?? "Sem hipótese: os dados só sustentam a detecção por enquanto.",
    },
    actions: itemActions(i).filter((a) => a.label !== "Abrir achado"),
    sources,
  }
}

// ---------------------------------------------------------------- visões (sem entidade)

function performanceAnswer(q: string, ctx: AskScreenContext, live: AskLive, p: { label: string; note?: string }): Answer {
  const filtro = (ctx.details ?? []).find((d) => d.startsWith("Plataforma: "))?.replace("Plataforma: ", "")
  const lista = !filtro || filtro === "Todas" ? campaigns : campaigns.filter((c) => filtro.includes(c.platform))
  const escopo = !filtro || filtro === "Todas" ? "Meta Ads · Google Ads" : filtro
  const cplGoal = goalOf(live, "CPL")?.target ?? 45
  const roasGoal = goalOf(live, "ROAS")?.target ?? 4
  const tabela = (cs: Campaign[]): AnswerTable => ({
    columns: semReceita ? ["Campanha", "Investimento", "CPL", CONV] : ["Campanha", "Investimento", "CPL", "ROAS"],
    rows: cs.map((c) => [`${c.name}${c.attention && isOpenish(live.statusOf(c.attention.id)) ? " ⚠" : ""}`, brl(c.spend), brl(cplOf(c)), semReceita ? int(c.conversions) : x(roasOf(c))]),
  })
  const total = aggregate(lista)

  // Sem receita não há ROAS: a pergunta de retorno vira a de CPL, dizendo por quê.
  if (semReceita && /roas|retorno/.test(q)) {
    const cpl = performanceAnswer("quais campanhas estão acima da meta de CPL?", ctx, live, p)
    return { ...cpl, note: `Sem receita nas fontes desta empresa não há ROAS: ${activeCompany.name} não tem loja nem venda importada. O retorno aqui se lê pelo CPL.` }
  }

  if (/cpl|custo|caro/.test(q)) {
    const acima = lista.filter((c) => cplOf(c) > cplGoal).sort((a, b) => b.spend - a.spend)
    const verba = acima.reduce((a, c) => a + c.spend, 0)
    return {
      note: p.note,
      evidence: {
        dado: `${acima.length} de ${lista.length} campanhas acima da meta de CPL (${brl(cplGoal)}): ${acima.map((c) => `${c.name} ${brl(cplOf(c))}`).join(" · ")}`,
        interpretacao: acima.length ? `${Math.round((100 * verba) / total.spend)}% do investimento está nelas; ${acima[0].name} concentra ${brl(acima[0].spend)}, o maior volume.` : "Todas as campanhas da visão estão dentro da meta de CPL.",
      },
      table: tabela(acima.slice(0, 5)),
      openInExplorer: "/performance",
      sources: `${escopo} · ${p.label}`,
    }
  }
  if (/roas|retorno/.test(q)) {
    const caiu = lista.filter((c) => (deltasFromSeries(dailySeries([c])) ?? campaignDeltas(c)).roas.tone === "bad" || roasOf(c) < roasGoal)
    return {
      note: p.note,
      evidence: {
        dado: caiu.length ? caiu.map((c) => `${c.name}: ROAS ${x(roasOf(c))} (${(deltasFromSeries(dailySeries([c])) ?? campaignDeltas(c)).roas.delta})`).join(" · ") : `ROAS da visão ${x(total.roas)}, sem campanha em queda.`,
        interpretacao: caiu.length ? `${caiu.length} ${caiu.length === 1 ? "campanha cai ou fica" : "campanhas caem ou ficam"} abaixo da meta de ${x(roasGoal)}; o ROAS da visão segue em ${x(total.roas)}.` : undefined,
      },
      table: caiu.length ? tabela(caiu) : undefined,
      openInExplorer: "/performance",
      sources: `${escopo} · ${p.label}`,
    }
  }
  const d = deltasFromSeries(dailySeries(lista))
  const porPlataforma = [...new Set(lista.map((c) => c.platform))].map((pl) => ({ pl, t: aggregate(lista.filter((c) => c.platform === pl)) }))
  const melhor = [...porPlataforma].sort((a, b) => b.t.roas - a.t.roas)[0]
  const maisBarata = [...porPlataforma].sort((a, b) => a.t.cpl - b.t.cpl)[0]
  const acao = live.items.find((i) => i.domain === "Mídia" && i.group === "action" && live.statusOf(i.id) === "open")
  return {
    note: p.note,
    evidence: {
      dado: `Investimento ${brl(total.spend)} · ${CONV} ${int(total.conversions)} · CPL ${brl(total.cpl)}${roasPart(total)}`,
      interpretacao: semReceita
        ? porPlataforma.length > 1 ? `${maisBarata.pl} tem o menor CPL (${brl(maisBarata.t.cpl)}) com ${Math.round((100 * maisBarata.t.spend) / total.spend)}% do investimento.` : `${maisBarata.pl}: CPL ${brl(maisBarata.t.cpl)}.`
        : porPlataforma.length > 1 ? `${melhor.pl} tem o melhor retorno (${x(melhor.t.roas)}) com ${Math.round((100 * melhor.t.spend) / total.spend)}% do investimento.` : `${melhor.pl}: CPL ${brl(melhor.t.cpl)} e ROAS ${x(melhor.t.roas)}.`,
      recomendacao: acao?.recommendation?.text,
    },
    kpis: d ? [{ label: "Investimento", value: brl(total.spend), delta: d.spend.delta }, { label: "CPL", value: brl(total.cpl), delta: d.cpl.delta }, semReceita ? { label: CONV, value: int(total.conversions), delta: d.conversions.delta } : { label: "ROAS", value: x(total.roas), delta: d.roas.delta }] : undefined,
    actions: acao ? [{ label: acao.title, to: `/intelligence/${acao.id}` }] : undefined,
    openInExplorer: "/performance",
    sources: `${escopo} · ${p.label}`,
  }
}

function commerceAnswer(q: string, ctx: AskScreenContext, live: AskLive, p: { label: string; note?: string }): Answer {
  // Empresa sem loja: nada a ler em produtos e pedidos. A resposta diz o que falta, sem inventar venda.
  if (products.length === 0) {
    const loja = live.connections.find((c) => c.domain === "E-commerce" && (c.status === "Sincronizando" || c.status === "Ativa"))
    return {
      note: p.note,
      evidence: {
        dado: loja ? `${loja.name} conectada agora (${loja.account}): a primeira sincronização ainda não trouxe pedidos nem produtos.` : `Nenhuma loja conectada em ${activeCompany.name}: não há receita, pedido nem produto nas fontes desta empresa.`,
        interpretacao: "O que esta empresa mede é lead (formulário no site): a leitura de conversão está em Desempenho, pela campanha e pela página de destino.",
        recomendacao: loja ? undefined : "Se houver venda online, conectar Shopify ou Nuvemshop em Integrações.",
      },
      actions: [{ label: "Ver Desempenho", to: "/performance" }, { label: "Ver integrações", to: "/integrations" }],
      sources: `Integrações · ${p.label}`,
    }
  }
  const filtro = (ctx.details ?? []).find((d) => d.startsWith("Filtro: "))
  const cats = filtro ? CATEGORIES.filter((c) => filtro.includes(c)) : CATEGORIES
  const lista = products.filter((pr) => cats.includes(pr.category))
  const sources = `Shopify · GA4 · ${p.label} vs período anterior`
  const num = (d: string) => Number(d.replace("%", "").replace(",", "."))
  const link = (pr: Product) => ({ label: pr.name, to: `/commerce/products/${pr.id}` })

  if (/canal|canais/.test(q)) {
    const porCanal = CHANNELS.map((ch) => ({ ch, receita: lista.reduce((a, pr) => a + pr.revenue * pr.channels[ch], 0) })).sort((a, b) => b.receita - a.receita)
    const total = porCanal.reduce((a, c) => a + c.receita, 0)
    return {
      note: p.note,
      evidence: {
        dado: porCanal.map((c) => `${c.ch} ${brl(c.receita)} (${Math.round((100 * c.receita) / total)}%)`).join(" · "),
        interpretacao: `${porCanal[0].ch} concentra a receita; a divisão por canal vem da origem do pedido na loja, não de atribuição de mídia.`,
      },
      openInExplorer: "/commerce",
      sources,
    }
  }
  if (/convers|cvr|caiu|queda|funil/.test(q)) {
    const caem = lista.filter((pr) => pr.deltas?.cvr?.tone === "bad" || funnelDiagnosis(pr).weakest).sort((a, b) => b.revenue - a.revenue)
    const ligado = (pr: Product) => live.items.find((i) => i.entity.to === `/commerce/products/${pr.id}` && isOpenish(live.statusOf(i.id)))
    return {
      note: p.note,
      evidence: {
        dado: caem.length ? caem.map((pr) => `${pr.name}: taxa de conversão ${fmt.pct((100 * pr.orders) / pr.sessions)} (${pr.deltas?.cvr?.delta ?? "—"})`).join(" · ") : "Nenhum produto da visão com queda de conversão.",
        interpretacao: caem.length ? caem.map((pr) => { const w = funnelDiagnosis(pr).weakest; return w ? `${pr.name} perde em ${w.label} (${fmt.delta(w.pct)} ${w.basis === "anterior" ? "vs anterior" : "vs loja"})` : `${pr.name} sem etapa fora do padrão` }).join("; ") + "." : undefined,
      },
      actions: caem.map((pr) => { const i = ligado(pr); return i ? { label: `Achado: ${pr.name}`, to: `/intelligence/${i.id}` } : link(pr) }),
      openInExplorer: "/commerce",
      sources,
    }
  }
  const ordenados = [...lista].sort((a, b) => num(b.delta) - num(a.delta))
  const sobem = ordenados.filter((pr) => num(pr.delta) > 0).slice(0, 3)
  const caem = ordenados.filter((pr) => num(pr.delta) < 0).reverse().slice(0, 3)
  const receita = kpis.find((k) => k.id === "revenue")
  return {
    note: p.note,
    evidence: {
      dado: `Crescem: ${sobem.map((pr) => `${pr.name} ${pr.delta}`).join(" · ") || "nenhum"} — Caem: ${caem.map((pr) => `${pr.name} ${pr.delta}`).join(" · ") || "nenhum"}`,
      interpretacao: caem[0] ? `${caem[0].name} é a maior queda em receita (${brl(caem[0].revenue)} no período); ${sobem[0] ? `${sobem[0].name} lidera o crescimento` : "nenhum produto cresce"}.` : undefined,
    },
    kpis: receita && cats.length === CATEGORIES.length ? [{ label: "Receita", value: receita.value, delta: receita.delta }, { label: "Pedidos", value: kpis.find((k) => k.id === "orders")!.value, delta: kpis.find((k) => k.id === "orders")!.delta }] : undefined,
    actions: [...caem.slice(0, 1), ...sobem.slice(0, 1)].map(link),
    openInExplorer: "/commerce",
    sources,
  }
}

function triageAnswer(q: string, live: AskLive, p: { label: string; note?: string }): Answer {
  const abertos = live.items.filter((i) => live.statusOf(i.id) === "open")
  const acao = abertos.filter((i) => i.group === "action")
  const ordem = { high: 0, medium: 1, info: 2, opportunity: 3 }
  const ordenados = [...acao].sort((a, b) => ordem[a.severity] - ordem[b.severity])
  const decididos = live.items.filter((i) => live.statusOf(i.id) === "decided")
  const n = (s: IntelligenceItem["severity"]) => acao.filter((i) => i.severity === s).length
  if (/relação|relacao|ligad|junt/.test(q)) {
    const porEntidade = [...new Set(abertos.map((i) => i.entity.name))].map((e) => ({ e, itens: abertos.filter((i) => i.entity.name === e) })).filter((g) => g.itens.length > 1)
    return {
      note: p.note,
      evidence: {
        dado: porEntidade.length ? porEntidade.map((g) => `${g.e}: ${g.itens.map((i) => i.title).join(" · ")}`).join(" — ") : "Nenhuma entidade com mais de um item aberto.",
        interpretacao: porEntidade.length ? "Itens da mesma entidade tendem a ter a mesma origem; vale lê-los juntos antes de agir em um só." : "Os itens abertos são de entidades diferentes: podem ser tratados em paralelo.",
        hipotese: porEntidade.length ? "A relação é de entidade, não de causa: a regra que detectou cada item é independente." : undefined,
      },
      actions: porEntidade.flatMap((g) => g.itens.slice(0, 2).map((i) => ({ label: i.title, to: `/intelligence/${i.id}` }))),
      sources: `Achados · itens abertos · ${p.label}`,
    }
  }
  return {
    note: p.note,
    evidence: {
      dado: `${acao.length} precisam de ação (${n("high")} alta · ${n("medium")} média) · ${abertos.filter((i) => i.group === "know").length} para saber · ${abertos.filter((i) => i.group === "opportunity").length} oportunidades${decididos.length ? ` · ${decididos.length} em acompanhamento` : ""}`,
      interpretacao: ordenados.length ? `Os de ação se dividem entre ${[...new Set(ordenados.map((i) => i.domain.toLowerCase()))].join(" e ")}; ${ordenados[0].title} (${ordenados[0].entity.name}) é o de maior severidade.` : "Nada aberto precisa de ação agora.",
      recomendacao: ordenados[0] ? `Começar por ${ordenados[0].title}: ${ordenados[0].recommendation?.text ?? "abrir o achado e ler a evidência."}` : undefined,
    },
    actions: ordenados.slice(0, 2).map((i) => ({ label: i.title, to: `/intelligence/${i.id}` })),
    sources: `Achados · fila de triagem · ${p.label}`,
  }
}

function goalsAnswer(live: AskLive, p: { label: string; note?: string }): Answer {
  const comDado = live.goals.filter((g) => g.current !== null)
  const avaliadas = comDado.map((g) => ({ g, st: goalStatus(g.current!, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter) }))
  const fora = avaliadas.filter((a) => a.st !== "on-track")
  // O achado mais urgente aberto (a fila já vem em severidade × recência): antes era sempre o de CPL.
  const urgente = live.items.find((i) => i.group === "action" && live.statusOf(i.id) === "open")
  return {
    note: p.note,
    evidence: {
      dado: `${live.goals.length} metas: ${avaliadas.length - fora.length} no alvo ou no ritmo · ${fora.length} fora · ${live.goals.length - comDado.length} sem dado da fonte`,
      interpretacao: fora.length ? `Fora: ${fora.map(({ g, st }) => `${g.metric} · ${g.scope.label} ${goalStatusLabel(st, g.higherIsBetter, g.cumulative)} (${formatGoalDistance(g.current!, g.target, g.unit)} · meta ${g.unit === "brl" ? brl(g.target) : g.unit === "x" ? x(g.target) : g.target.toLocaleString("pt-BR")})`).join(" · ")}.` : "Todas as metas com dado estão no alvo ou no ritmo.",
      recomendacao: urgente ? `Mais urgente: ${urgente.title} — ${urgente.recommendation?.text ?? "abrir o achado e ler a evidência."}` : undefined,
    },
    actions: [...(urgente ? [{ label: urgente.title, to: `/intelligence/${urgente.id}` }] : []), { label: "Ver metas", to: "/goals" }],
    sources: `Metas · ${fontes} · ${p.label}`,
  }
}

function connectionsAnswer(live: AskLive, p: { label: string; note?: string }): Answer {
  const fora = live.connections.filter((c) => c.status !== "Ativa" && c.status !== "Sincronizando")
  // Primeira sincronização (Q33 A): conectada, mas sem histórico ainda — não é para reconectar, é para esperar.
  const primeira = live.connections.filter((c) => c.status === "Sincronizando")
  const nomes = (l: typeof fora) => l.map((c) => c.name).join(" e ")
  return {
    note: p.note,
    evidence: {
      dado: live.connections.map((c) => `${c.name}: ${c.status === "Sincronizando" ? "primeira sincronização" : c.status.toLowerCase()}${c.status !== "Desconectada" ? ` · ${c.account}` : ""}${c.lastSync !== "—" ? ` (${c.lastSync})` : ""}`).join(" · "),
      interpretacao:
        [
          fora.length && `${nomes(fora)} sem dado novo: o que depende ${fora.length === 1 ? "dela" : "delas"} para no último recebido.`,
          primeira.length && `${nomes(primeira)} em primeira sincronização: os números ${primeira.length === 1 ? "dessa conta" : "dessas contas"} ainda não chegaram.`,
        ]
          .filter(Boolean)
          .join(" ") || "Todas as fontes em dia.",
      recomendacao: fora.length ? `Reconectar ${nomes(fora)} em Integrações.` : undefined,
    },
    actions: [{ label: "Ver integrações", to: "/integrations" }],
    sources: `Integrações · ${p.label}`,
  }
}

/** Pergunta de orçamento vai ao achado de ritmo da conta (B1 · PD-038) quando ele está na fila. */
function budgetAnswer(q: string, live: AskLive, p: { label: string; note?: string }): Answer | null {
  if (!/orçamento|orcamento|investimento|gasto|verba/.test(q)) return null
  const b1 = live.items.find((i) => i.detection.ruleId === "B1" && i.entity.kind === "account" && isOpenish(live.statusOf(i.id)))
  return b1 ? insightAnswer(b1, "qual é a evidência mais forte?", p) : null
}

function overviewAnswer(q: string, live: AskLive, p: { label: string; note?: string }): Answer {
  const orcamento = budgetAnswer(q, live, p)
  if (orcamento) return orcamento
  if (/meta|atingind|ritmo|alvo/.test(q)) return goalsAnswer(live, p)
  if (/eficiên|eficien|perdend|desperd/.test(q)) {
    const cplGoal = goalOf(live, "CPL")?.target ?? 45
    const acima = campaigns.filter((c) => cplOf(c) > cplGoal).sort((a, b) => b.spend - a.spend)
    const excesso = acima.reduce((a, c) => a + (c.spend - c.conversions * cplGoal), 0)
    return {
      note: p.note,
      evidence: {
        dado: `${acima.length} campanhas com CPL acima da meta (${brl(cplGoal)}) somam ${brl(acima.reduce((a, c) => a + c.spend, 0))} de investimento`,
        interpretacao: `Na meta de CPL, as mesmas conversões custariam ${brl(excesso)} a menos; ${acima[0].name} responde pela maior parte.`,
        hipotese: "Nem todo excesso é recuperável: campanhas de prospecção custam mais por natureza.",
      },
      table: { columns: ["Campanha", "Investimento", "CPL", "Acima da meta"], rows: acima.slice(0, 4).map((c) => [c.name, brl(c.spend), brl(cplOf(c)), brl(c.spend - c.conversions * cplGoal)]) },
      openInExplorer: "/performance",
      sources: `Meta Ads · Google Ads · ${p.label}`,
    }
  }
  if (/mudou|semana|novidade|aconteceu/.test(q)) {
    return {
      note: p.note,
      evidence: {
        dado: changes.map((c) => c.dado).join(" · "),
        interpretacao: changes.map((c) => c.interpretacao).filter(Boolean).slice(0, 2).join(" "),
        hipotese: changes.find((c) => c.hipotese)?.hipotese,
        recomendacao: changes.find((c) => c.recomendacao)?.recomendacao,
      },
      sources: `${fontes} · ${p.label}`,
    }
  }
  const k = (id: string) => kpis.find((y) => y.id === id)!
  const topo = live.items.filter((i) => i.group === "action" && live.statusOf(i.id) === "open").sort((a, b) => ({ high: 0, medium: 1, info: 2, opportunity: 3 })[a.severity] - ({ high: 0, medium: 1, info: 2, opportunity: 3 })[b.severity])[0]
  const status = (metric: string) => {
    const g = goalOf(live, metric)
    if (!g || g.current === null) return "sem meta"
    return goalStatusLabel(goalStatus(g.current, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter), g.higherIsBetter, g.cumulative)
  }
  const noAlvo = (metric: string) => {
    const g = goalOf(live, metric)
    return !!g && g.current !== null && goalStatus(g.current, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter) === "on-track"
  }
  // O que a empresa lê primeiro: receita e ROAS na Norte; leads e CPL na clínica, que não vende online.
  const LIDAS: Record<CompanyId, [string, string][]> = {
    norte: [["revenue", "Receita"], ["roas", "ROAS"], ["cpl", "CPL"], ["spend", "Orçamento"]],
    aurora: [["leads", "Leads"], ["cpl", "CPL"], ["cvr", "Taxa de conversão"], ["spend", "Orçamento"]],
  }
  const lidas = LIDAS[activeCompanyId]
  const bem = lidas.filter(([, m]) => noAlvo(m)).map(([, m]) => m)
  const mal = lidas.filter(([, m]) => !noAlvo(m) && goalOf(live, m)?.current != null).map(([, m]) => m)
  return {
    note: p.note,
    evidence: {
      dado: lidas.map(([id, m]) => (id === "spend" ? `Investimento ${k(id).value} (orçamento ${status(m)})` : `${k(id).label} ${k(id).value} (${k(id).delta}, ${status(m)})`)).join(" · "),
      interpretacao: `${bem.length ? `${bem.join(" e ")} sustentam o mês` : "Nenhuma meta no alvo"}${mal.length ? `; fora da meta: ${mal.join(" e ")}` : ""}${topo ? `. O item mais grave aberto é ${topo.title} (${topo.entity.name})` : ""}.`,
      recomendacao: topo?.recommendation?.text,
    },
    kpis: lidas.slice(0, 3).map(([id]) => ({ label: k(id).label, value: k(id).value, delta: k(id).delta })),
    actions: topo ? [{ label: topo.title, to: `/intelligence/${topo.id}` }, { label: "Precisa de ação", to: "/intelligence" }] : [{ label: "Achados", to: "/intelligence" }],
    sources: `${fontes} · ${p.label}`,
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
      return [d.cpl.tone === "bad" ? "por que o CPL subiu?" : "o que mudou nesta campanha?", `qual ${levelWord(c)} está pior?`, c.pageFunnel ? "onde a página perde lead?" : `comparar com ${outra.name}`]
    }
  }
  if (e?.kind === "product") return ["onde está o gargalo do funil?", "quais campanhas trazem tráfego para este produto?", "o que mudou no período?"]
  if (e?.kind === "insight") return ["explique esta detecção", "qual é a evidência mais forte?", "o que acontece se eu não agir?"]
  const s = ctx.scope
  if (s === "Desempenho") return ["quais campanhas estão acima da meta de CPL?", semReceita ? "qual campanha tem o menor CPL?" : "onde o ROAS caiu?", "resuma esta visão"]
  if (s === "E-commerce") return semReceita ? ["o que esta empresa mede sem loja?", "como ligar uma loja?"] : ["quais produtos crescem mais?", "onde a conversão caiu?", "qual canal rende mais?"]
  if (s === "Achados") return ["resuma o que está aberto", "o que é mais urgente?", "há relação entre os itens?"]
  if (s === "Metas") return semReceita ? ["quais metas estão fora?", "vou bater a meta de leads?", "o que puxa o CPL para cima?"] : ["quais metas estão fora?", "por que o orçamento está acima do ritmo?", "o que puxa o CPL para cima?"]
  if (s === "Integrações") return ["alguma fonte está parada?", "o que para de atualizar sem uma fonte?"]
  return ["o que mudou esta semana?", "estou atingindo minhas metas?", semReceita ? "por que os leads caíram?" : "vou estourar o orçamento do mês?"]
}

/** Vocabulário que este mock consegue responder. Fora dele a resposta é "não sei" — nunca um palpite. */
const KNOWN = /cpl|cpm|ctr|roas|conver|cvr|receita|venda|pedido|ticket|produto|campanha|conjunto|grupo|anúncio|anuncio|ad ?set|funil|gargalo|pagamento|checkout|carrinho|sess|tráfego|trafego|meta|orçamento|orcamento|investimento|gasto|custo|canal|achado|detec|evidênc|evidenc|aberto|urgente|agir|relação|relacao|eficiên|eficien|mudou|semana|período|periodo|compar|pior|melhor|crescem|caiu|queda|rende|resum|visão|visao|fonte|integra|conex|parad|lead|retorno|explique|ritmo|alvo|loja|formul|página|pagina|envio|whatsapp|mede/i

/** "Não sei" honesto: diz o que não tem, sem inventar métrica (PD-016 · princípio 1). */
const unknown = (sources: string, note?: string): Answer => ({
  note,
  evidence: {
    dado: "Não encontrei esse dado nas fontes conectadas desta empresa.",
    interpretacao: semReceita
      ? "As fontes ligadas cobrem mídia (Meta Ads · Google Ads) e analytics (GA4). Loja, CRM, agenda e concorrentes não estão entre elas."
      : "As fontes ligadas cobrem mídia (Meta Ads · Google Ads), analytics (GA4) e e-commerce (Shopify). Estoque, CRM e concorrentes não estão entre elas.",
    recomendacao: "Reformule usando uma métrica destas fontes, ou conecte a fonte que falta em Integrações.",
  },
  actions: [{ label: "Ver integrações", to: "/integrations" }],
  sources,
})

export function answerFor(ctx: AskScreenContext, question: string, period: string, live: AskLive = seedLive): Answer {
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
      return budgetAnswer(q, live, p) ?? (/cpl|custo/.test(q) && !/meta/.test(q) ? performanceAnswer(q, ctx, live, p) : goalsAnswer(live, p))
    case "Integrações":
      return connectionsAnswer(live, p)
    default:
      return overviewAnswer(q, live, p)
  }
}

// Conversas salvas do seed: montadas pelo mesmo motor, então retomar uma delas mostra o que a
// resposta diria hoje sobre aquela entidade — não um texto congelado de outra.
const thread = (id: string, title: string, when: string, context: AskScreenContext, question: string, at: string): Thread => ({
  id,
  title,
  when,
  company: activeCompany.name,
  period: seedPeriod.label,
  context,
  messages: [
    { id: `${id}-q`, role: "user", text: question, at },
    { id: `${id}-a`, role: "assistant", answer: answerFor(context, question, seedPeriod.label), at },
  ],
})

const THREADS: Record<CompanyId, () => Thread[]> = {
  norte: () => [
    thread("t-cpl-x", "CPL Prospecção | Coleção Primavera", "hoje", { scope: "Desempenho", details: ["Campanha: Prospecção | Coleção Primavera", "Plataforma: Meta Ads"], entity: { kind: "campaign", id: "campaign-x" } }, "por que o CPL subiu?", "09:12"),
    thread("t-produto-z", "Vestido Midi Linho", "ontem", { scope: "E-commerce", details: ["Produto: Vestido Midi Linho · VES-MIDI-LIN"], entity: { kind: "product", id: "mock-product-z" } }, "onde está o gargalo do funil?", "17:40"),
    thread("t-receita", "Receita de setembro", "12 Set", { scope: "Visão geral" }, "estou atingindo minhas metas?", "08:05"),
  ],
  aurora: () => [
    thread("t-aurora-implante", "Formulário de implante", "hoje", { scope: "Desempenho", details: ["Campanha: Leads | Implante Dentário", "Plataforma: Meta Ads"], entity: { kind: "campaign", id: "aurora-implante-meta" } }, "onde a página perde lead?", "08:50"),
    thread("t-aurora-metas", "Metas de setembro", "12 Set", { scope: "Visão geral" }, "estou atingindo minhas metas?", "08:10"),
  ],
}

/** Conversas da empresa ativa (contrato 05: threads salvas por empresa). */
export const savedThreads: Thread[] = THREADS[activeCompanyId]()
