// Entregas dos agentes do catálogo do PRD (PD-058): copilotos, apresentações e peças. Mesma regra de
// `runAgent`: **todo número vem do seed da empresa ativa** (campanhas · metas · loja · achados); o que é
// projeção sai marcado como estimativa, e o que não tem fonte (CRM não conectado · cliente da proposta) vira
// modelo com espaço para preencher, nunca número inventado. Só tipos vêm de `agents.ts` (ele importa este arquivo).

import { fmt } from "@/lib/format"
import { goalStatus, goalStatusLabel } from "@/lib/goal-status"
import type { Agent, Piece, RunOutput, Slide } from "@/mocks/agents"
import { activeCompany, vocab } from "@/mocks/companies"
import { aggregateProducts, commerceMetricMeta, funnelDiagnosis, products, store, type Product } from "@/mocks/commerce"
import { items, type IntelligenceItem } from "@/mocks/intelligence"
import { crmFunnel } from "@/mocks/crm"
import { courses } from "@/mocks/learn"
import { companyContext, goals, PERIOD_ELAPSED, type Goal, type GoalUnit } from "@/mocks/misc"
import { aggregate, campaigns, metricMeta, pageFunnelDiagnosis, PLATFORMS, TEMA_GERAL, type Campaign, type Totals } from "@/mocks/performance"

// ---------------------------------------------------------------- formato pt-BR
const brl = (n: number) => `R$\u00a0${Math.round(n).toLocaleString("pt-BR")}`
const pct = (n: number, d = 1) => `${n.toFixed(d).replace(".", ",")}%`
const xr = (n: number) => `${n.toFixed(1).replace(".", ",")}x`
const int = (n: number) => Math.round(n).toLocaleString("pt-BR")
const dec = (n: number) => n.toFixed(1).replace(".", ",")
const cap = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).trimEnd()}…`)
/** Primeiro título que cabe no limite da peça; só corta se nenhum couber. */
const fit = (n: number, ...c: string[]) => c.find((x) => x.length <= n) ?? cap(c[c.length - 1], n)
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const fmtUnit = (v: number, u: GoalUnit) => (u === "brl" ? brl(v) : u === "x" ? xr(v) : u === "pct" ? pct(v) : int(v))
/** Lista em prosa (PD-046): "Meta Ads, Google Ads e Metas". */
const lista = new Intl.ListFormat("pt-BR", { style: "long", type: "conjunction" })

// ---------------------------------------------------------------- leitura do seed
const semReceita = !activeCompany.hasStore
/** Venda na Norte, lead na clínica (metricMeta › conversions). */
const CONV = metricMeta.conversions.label.toLowerCase()
/** Custo por resultado no vocabulário da empresa (PD-048): CPA na Norte, que vende; CPL na clínica, que capta. */
const CUSTO = vocab.custo
const totals = aggregate(campaigns)
const byPlatform = PLATFORMS.map((pl) => {
  const t = aggregate(campaigns.filter((c) => c.platform === pl))
  return { pl, ...t, share: totals.spend ? Math.round((100 * t.spend) / totals.spend) : 0 }
})
/** Melhor retorno: menor CPL sem receita, maior ROAS com loja (ROAS 0,0x não entra em plano). */
const bestPlatform = [...byPlatform].sort((a, b) => (semReceita ? a.cpl - b.cpl : b.roas - a.roas))[0]
const retorno = (t: Pick<Totals, "cpl" | "roas">) => (semReceita ? `CPL ${brl(t.cpl)}` : `ROAS ${xr(t.roas)}`)
const resumoMidia = lista.format([`Investimento ${brl(totals.spend)}`, `${int(totals.conversions)} ${CONV} (${metricMeta.conversions.delta})`, `${CUSTO} ${brl(totals.cpl)} (${metricMeta.cpl.delta})`, ...(semReceita ? [] : [`ROAS ${xr(totals.roas)} (${metricMeta.roas.delta})`])])
const principal = [...campaigns].sort((a, b) => b.spend - a.spend)[0]
const openItems = items.filter((i) => i.status === "open")
const acao = openItems.filter((i) => i.group === "action")
const bomSinal = openItems.filter((i) => i.group !== "action")
/** Tema da campanha: tratamento em minúscula na clínica ("implante dentário"), nome próprio na loja ("Coleção Primavera"). */
const temaDe = (c: Campaign) => {
  const t = TEMA_GERAL[c.id] ?? c.name.split(" | ")[1] ?? c.name
  return semReceita ? t.toLowerCase() : t
}
const productOf = (c: Campaign): Product | undefined => products.find((p) => p.id === c.relatedProducts?.[0]?.id)
const ofertas = companyContext.offers.split(" · ")
/** Oferta de apoio, a segunda do contexto da empresa: vale para todas as campanhas (na clínica, os horários). */
const apoio: string | undefined = ofertas[1]

type AdRef = { name: string; ctr: number; level: string; campaign: Campaign }
const adsOf = (cs: Campaign[]): AdRef[] => cs.flatMap((c) => c.children.flatMap((l) => l.ads.map((ad) => ({ name: ad.name, ctr: ad.ctr, level: l.name, campaign: c }))))
const bestAd = (cs: Campaign[]) => [...adsOf(cs)].sort((a, b) => b.ctr - a.ctr)[0] as AdRef | undefined
/** Público frio da Meta com menor CPL: o que já funciona para expandir (grupo do Google é palavra-chave; remarketing é barato por natureza). */
const bestLevel = campaigns.filter((c) => c.platform === "Meta Ads").flatMap((c) => c.children.filter((l) => l.conversions && !/remarketing|retargeting|carrinho|visitantes|engajamento/i.test(l.name)).map((l) => ({ ...l, campaign: c, cpl: l.spend / l.conversions }))).sort((a, b) => a.cpl - b.cpl)[0]

/** Meta lida como nas telas: acumulada pelo ritmo (projeção = estimativa), as demais pelo valor atual. */
function goalRead(g: Goal): { ok: boolean | null; text: string } {
  if (g.current === null) return { ok: null, text: `${g.metric} (${g.scope.label}): sem dado da fonte (${g.source})` }
  const proj = g.cumulative ? g.current / PERIOD_ELAPSED : g.current
  const ok = g.higherIsBetter ? proj >= g.target : proj <= g.target
  // Status com os rótulos de Metas ("no alvo" · "acima do teto" · "no ritmo"…), nunca "dentro"/"fora" (PD-023).
  const status = goalStatusLabel(goalStatus(proj, g.target, g.higherIsBetter), g.higherIsBetter, g.cumulative)
  const valor = g.cumulative ? `${fmtUnit(g.current, g.unit)} até agora e projeção de ${fmtUnit(proj, g.unit)} (estimativa)` : fmtUnit(g.current, g.unit)
  return { ok, text: `${g.metric} (${g.scope.label}): ${valor} para a meta de ${fmtUnit(g.target, g.unit)}, ${status}` }
}
const kpiGoals = goals.filter((g) => g.kpi)
const goalByKpi = (kpi: string) => goals.find((g) => g.kpi === kpi)
const budgetGoal = goalByKpi("spend")
const foraDaMeta = kpiGoals.filter((g) => goalRead(g).ok === false)

// ---------------------------------------------------------------- pedido livre (leitura leve)
const TEMAS: [RegExp, string][] = [[/black friday/i, "Black Friday"], [/natal|fim de ano/i, "Natal"], [/dia das m[ãa]es/i, "Dia das Mães"], [/dia dos pais/i, "Dia dos Pais"], [/dia das crian[çc]as/i, "Dia das Crianças"], [/lan[çc]amento/i, "lançamento"], [/ver[ãa]o/i, "verão"]]
const temaPedido = (p: string) => TEMAS.find(([r]) => r.test(p))?.[1]
const publicoPedido = (p: string) => (/time|equipe/i.test(p) ? "time" : /cliente/i.test(p) ? "cliente" : "diretoria")
function budgetPedido(p: string): number | undefined {
  const mil = p.match(/(\d+(?:[.,]\d+)?)\s*mil/i)
  if (mil) return Number(mil[1].replace(",", ".")) * 1000
  const rs = p.match(/R\$\s*([\d.]+)/)
  return rs ? Number(rs[1].replace(/\./g, "")) || undefined : undefined
}

/** ICE da hipótese a partir do achado: impacto pela severidade, confiança pelo tipo, esforço pela área. */
function ice(i: IntelligenceItem) {
  const I = { high: 8, medium: 7, opportunity: 6, info: 5 }[i.severity]
  const C = { alert: 7, insight: 6, opportunity: 5 }[i.type]
  const E = { Mídia: 7, Dados: 8, "E-commerce": 5 }[i.domain]
  return { I, C, E, score: (I + C + E) / 3 }
}
const iceText = (s: ReturnType<typeof ice>) => `ICE ${dec(s.score)} (impacto ${s.I}, confiança ${s.C}, esforço ${s.E})`

// ---------------------------------------------------------------- plano de campanha (base comum)
function planoCampanha(pedido: string) {
  const tema = temaPedido(pedido) ?? (semReceita ? temaDe(principal) : ofertas[1] ?? temaDe(principal))
  const informado = budgetPedido(pedido)
  const budget = informado ?? Math.round(((budgetGoal?.target ?? totals.spend) * 0.1) / 100) * 100
  const estimativa = semReceita ? `${int(budget / bestPlatform.cpl)} leads` : `${brl(budget * bestPlatform.roas)} de receita`
  const ritmo = budgetGoal ? goalRead(budgetGoal) : undefined
  const metaCpl = metricMeta.cpl.goal ?? totals.cpl
  return { tema, budget, informado: informado !== undefined, estimativa, ritmo, metaCpl }
}

// ---------------------------------------------------------------- geradores
function campaignPlan(pedido: string, period: string): RunOutput {
  const p = planoCampanha(pedido)
  const meta = semReceita ? goalByKpi("leads") : goalByKpi("revenue")
  return {
    title: `Plano de campanha · ${upper(p.tema)}`,
    evidence: {
      dado: `${bestPlatform.pl}: ${retorno(bestPlatform)} com ${bestPlatform.share}% do investimento; público frio de menor ${CUSTO} na Meta Ads: ${bestLevel.name} (${brl(bestLevel.cpl)}, em ${bestLevel.campaign.name})`,
      interpretacao: `O histórico da conta indica onde começar: ${bestPlatform.pl} e o público ${bestLevel.name}.`,
      hipotese: `Com ${brl(p.budget)} e o ${retorno(bestPlatform)} mantido, a campanha pode render cerca de ${p.estimativa} (estimativa).`,
    },
    sections: [
      { title: "Objetivo", items: [`${upper(p.tema)}: ${semReceita ? "gerar pedidos de avaliação" : "vender com retorno acima da meta"}.`, meta ? `${goalRead(meta).text}.` : `Meta principal: não cadastrada em Metas.`] },
      { title: "Públicos", items: [`Base: ${companyContext.audience}.`, `Expandir ${bestLevel.name}, o público frio de menor ${CUSTO} na Meta Ads (${brl(bestLevel.cpl)}).`, "Remarketing de visitantes dos últimos 30 dias."] },
      { title: "Estrutura", items: semReceita ? [`${bestPlatform.pl} primeiro: uma campanha para ${p.tema} e uma de remarketing.`, "Pesquisa por tratamento no Google Ads com a página da avaliação."] : [`${bestPlatform.pl} primeiro: uma campanha de ${p.tema} e uma de remarketing.`, "Meta Ads: prospecção com o criativo de melhor CTR."] },
      { title: "Orçamento", items: [`${brl(p.budget)}${p.informado ? " (informado por você)" : " (proposta: 10% do orçamento do mês)"}. Estimativa: cerca de ${p.estimativa}.`, p.ritmo?.ok === false ? `${p.ritmo.text}. A verba sai do plano do mês, não soma a ele.` : "Cabe no orçamento do mês pelo ritmo atual."] },
      { title: "Critério de sucesso", items: [`${CUSTO} ≤ ${brl(p.metaCpl)} em 7 dias${semReceita ? "" : ` e ROAS ≥ ${xr(metricMeta.roas.goal ?? totals.roas)}`}.`, "Sem isso em 14 dias, pausar e rever criativo e página."] },
    ],
    sources: `Meta Ads, Google Ads e Metas · ${period}`,
  }
}

function contentPlan(pedido: string, period: string): RunOutput {
  const ad = bestAd(campaigns.filter((c) => c.platform === "Meta Ads"))
  const tema = temaPedido(pedido)
  // Clínica: os tratamentos das campanhas (sem marca nem remarketing). Loja: os produtos em alta.
  const emAlta = [...products].filter((p) => p.deltaTone === "good").sort((a, b) => b.revenue - a.revenue).slice(0, 3)
  const tratamentos = [...new Set(campaigns.filter((c) => !/^Remarketing|Marca/.test(c.name)).sort((a, b) => b.conversions - a.conversions).map(temaDe))]
  const base = semReceita ? tratamentos : emAlta.map((p) => p.name)
  const semanas = [tema ?? ofertas[0], ...base].slice(0, 4)
  while (semanas.length < 4) semanas.push(ofertas[semanas.length % ofertas.length])
  return {
    title: `Pauta de conteúdo · 4 semanas`,
    evidence: {
      dado: `${semReceita ? `Tratamentos com campanha: ${lista.format(tratamentos)}` : `Produtos em alta: ${lista.format(emAlta.map((p) => `${p.name} (${p.delta})`))}`}${ad ? `; melhor CTR na Meta Ads: ${ad.name} (${pct(ad.ctr, 2)}), em ${ad.campaign.name}` : ""}`,
      interpretacao: "A pauta orgânica parte dos temas que já convertem na mídia paga e reforça a mesma oferta.",
    },
    sections: [
      { title: "Temas", items: semanas.map((t, i) => `Semana ${i + 1}: ${t}.`) },
      { title: "Calendário", items: ["Segunda: carrossel educativo; quarta: vídeo curto; sexta: prova social.", "Stories diários com enquete ou caixa de perguntas.", companyContext.channels.includes("WhatsApp") ? "Quinta: lista de transmissão no WhatsApp com a oferta da semana." : "Quinta: e-mail com a oferta da semana."] },
      { title: "Formatos", items: [ad ? `Reels no formato de ${ad.name.split(" ")[0].toLowerCase()} (o de melhor CTR na mídia).` : "Reels de até 20s.", "Carrossel de 5 telas e stories 9:16."] },
      { title: "Ganchos", items: semReceita ? [`"Dúvida sobre ${temaDe(principal)}? A gente responde."`, `"${upper(ofertas[0])}: como funciona."`, "Bastidores de uma das unidades."] : [`"${ofertas[0]}: por que vale montar o look inteiro."`, `"3 jeitos de usar ${emAlta[0]?.name ?? "a peça da semana"}."`, "Bastidores da coleção."] },
    ],
    sources: `Contexto da empresa, Meta Ads e Google Ads · ${period}`,
  }
}

function growthPlan(period: string): RunOutput {
  const ranked = openItems.filter((i) => i.recommendation).map((i) => ({ i, s: ice(i) })).sort((a, b) => b.s.score - a.s.score).slice(0, 5)
  const foco = foraDaMeta[0] ?? kpiGoals[0]
  const first = ranked[0]
  if (!first) return { title: "Backlog de Growth", evidence: { dado: "Nenhum achado aberto no período." }, sections: [{ title: "O que fazer", items: ["Voltar quando houver achados abertos ou uma meta fora do ritmo."] }], sources: `Metas e Achados · ${period}` }
  return {
    title: `Backlog de Growth · ${period}`,
    evidence: {
      dado: `${openItems.length} achados abertos (${acao.length} precisam de ação) e ${foraDaMeta.length} de ${kpiGoals.length} metas principais fora${foco ? `, com foco em ${goalRead(foco).text}` : ""}`,
      interpretacao: "Cada hipótese nasce de um achado aberto; o ICE ordena o que testar primeiro.",
      hipotese: `Resolver "${first.i.title}" (${first.i.entity.name}) pode ser o melhor primeiro teste: é o de maior ICE (${dec(first.s.score)}).`,
    },
    sections: [
      { title: "Meta em foco", items: foco ? [goalRead(foco).text] : ["Nenhuma meta principal cadastrada."] },
      { title: "Hipóteses (ICE)", items: ranked.map(({ i, s }) => `${i.title} (${i.entity.name}): ${i.recommendation?.text ?? i.summary} ${iceText(s)}.`) },
      { title: "Primeiro experimento", items: [first.i.recommendation?.text ?? first.i.summary, `Métrica: ${first.i.detection.metric}, hoje ${first.i.detection.current}; referência: ${first.i.detection.reference}.`, `Janela de leitura: ${first.i.detection.window}.`] },
      { title: "Como medir", items: ["Um teste por vez, com a mesma janela da regra que abriu o achado.", "ICE: impacto pela severidade, confiança pelo tipo de achado e esforço pela área, de 0 a 10 (no esforço, maior é mais fácil)."] },
    ],
    sources: `Metas, Achados, Meta Ads e Google Ads · ${period}`,
  }
}

function offerReview(c: Campaign, period: string): RunOutput {
  const cpl = c.spend / (c.conversions || 1)
  const meta = metricMeta.cpl.goal ?? totals.cpl
  const prod = productOf(c)
  const cvr = prod ? (100 * prod.orders) / prod.sessions : undefined
  const pf = c.pageFunnel ? pageFunnelDiagnosis(c.pageFunnel) : undefined
  return {
    title: `Revisão de oferta · ${c.name}`,
    entity: c.name,
    evidence: {
      dado: `${c.name}: ${CUSTO} ${brl(cpl)} (meta ${brl(meta)})${prod && cvr !== undefined ? `; ${prod.name} a ${brl(prod.price)}, com taxa de conversão de ${pct(cvr, 2)}` : ""}${pf?.steps[2].rate ? `; envio do formulário ${pct(100 * pf.steps[2].rate)}` : ""}; oferta: ${lista.format(ofertas)}`,
      interpretacao: cpl > meta ? `O ${vocab.custoExtenso} está acima da meta: a oferta pode não estar filtrando nem convencendo quem clica.` : "O custo está dentro da meta: a oferta funciona, e o ajuste é de clareza e diferencial.",
      hipotese: semReceita ? "Explicitar o que acontece na avaliação inicial pode reduzir o risco percebido." : "Deixar frete e troca claros no anúncio pode reduzir o risco percebido.",
    },
    sections: [
      { title: "Pontos fortes", items: [`${upper(ofertas[0])}: benefício concreto e fácil de entender.`, `${int(c.conversions)} ${CONV} no período.`] },
      { title: "Pontos de melhoria", items: semReceita ? ["Não diz quanto tempo leva nem o que a avaliação inclui.", "Sem prova social (avaliações, número de pacientes)."] : [`Frete grátis só acima de R$\u00a0200: ${prod ? `o ${prod.name} (${brl(prod.price)}) não chega sozinho.` : "o ticket da peça pode não chegar."}`, "Troca e prazo de entrega fora do anúncio."] },
      { title: "Sugestões de ajuste", items: semReceita ? [`"Avaliação inicial de ${temaDe(c)}: [duração], com [o que a avaliação inclui]."`, apoio ? `Repetir "${apoio}" no anúncio e na página.` : "Dizer no anúncio e na página quem atende e onde: [equipe e unidades]."] : ["Sugerir o combo que passa de R$\u00a0200 na página do produto.", "Troca grátis na primeira compra, no título do anúncio."] },
    ],
    sources: `${prod ? `Contexto da empresa, ${c.platform} e Shopify` : `Contexto da empresa e ${c.platform}`} · ${period}`,
  }
}

function commerce(period: string): RunOutput {
  if (!activeCompany.hasStore)
    return {
      blocked: true,
      title: "Analista de e-commerce",
      evidence: { dado: "Nenhuma loja conectada nesta empresa.", interpretacao: `${activeCompany.name} capta ${CONV} por formulário e WhatsApp: sem loja não há receita, pedido nem funil de compra para ler.` },
      sections: [{ title: "O que fazer", items: ["Conectar Shopify ou Nuvemshop em Integrações, se houver venda online.", "Para a captação de leads, usar o Planejador de campanhas ou o Analista de funil."] }],
      sources: `Integrações · ${period}`,
    }
  const t = aggregateProducts(products)
  const receita = goalByKpi("revenue")
  const top = [...products].sort((a, b) => b.revenue - a.revenue).slice(0, 3)
  const queda = products.filter((p) => p.deltaTone === "bad").sort((a, b) => b.revenue - a.revenue)
  const funis = products.flatMap((p) => {
    const w = funnelDiagnosis(p).weakest
    return w ? [{ p, w }] : []
  })
  return {
    title: `Resumo da loja · ${period}`,
    evidence: {
      dado: `${store.name}: receita ${brl(t.revenue)} (${commerceMetricMeta.revenue.delta}), ${int(t.orders)} pedidos, ticket médio ${brl(t.aov)}, taxa de conversão ${pct(t.cvr, 2)} e ${int(t.sessions)} sessões`,
      interpretacao: queda[0] ? `A loja cresce, mas ${queda[0].name} (${queda[0].delta}) é o produto que mais pesa entre os que caem.` : "A loja cresce sem produto relevante em queda.",
      hipotese: funis[0] ? `A perda do ${funis[0].p.name} pode estar na etapa de ${funis[0].w.label.toLowerCase()} (${fmt.delta(funis[0].w.pct)}), e não no tráfego.` : undefined,
    },
    sections: [
      { title: "Resumo da loja", items: [receita ? `${goalRead(receita).text}.` : `Receita ${brl(t.revenue)}, sem meta cadastrada.`, `Taxa de devolução ${pct(store.refundRate)} e ${Math.round(store.newCustomers * 100)}% de clientes novos.`] },
      { title: "Produtos em destaque", items: top.map((p) => `${p.name}: ${brl(p.revenue)} (${p.delta}), ${int(p.orders)} pedidos e taxa de conversão ${pct((100 * p.orders) / p.sessions, 2)}`) },
      { title: "Onde o funil perde", items: funis.length ? funis.map(({ p, w }) => `${p.name}: ${w.label.toLowerCase()} ${fmt.delta(w.pct)} ${w.basis === "anterior" ? "vs período anterior" : "vs média da loja"}`) : ["Nenhuma etapa cai 20% ou mais."] },
      { title: "Recomendações", items: [funis[0] ? `Analisar a página do ${funis[0].p.name} com o Analista de funil.` : "Manter o acompanhamento semanal do funil.", queda[0] ? `Revisar a mídia que promove ${queda[0].name} antes de aumentar a verba.` : "Aumentar a verba dos produtos em alta com mídia de catálogo."] },
    ],
    sources: `Shopify e GA4 (e-commerce) · ${period}`,
  }
}

function crm(period: string): RunOutput {
  const curso = courses.find((c) => c.category === "Gestão de CRM")
  const etapas = semReceita ? ["Lead novo", "Primeiro contato", "Avaliação agendada", "Compareceu", "Tratamento fechado"] : ["Cadastro ou carrinho abandonado", "Primeira compra", "Segunda compra", "Cliente recorrente"]
  const tema = semReceita ? temaDe(principal) : products[0]?.name ?? "a peça"
  // Com o CRM conectado (PD-069: a Clínica Aurora tem o RD Station CRM), a cadência parte do funil de verdade; antes a
  // entrega dizia "Nenhum CRM conectado" também na Aurora. Sem CRM, segue o modelo sem número.
  const f = crmFunnel
  const taxa = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0)
  const porCampanha = f ? f.porCampanha.filter((c) => c.leads >= 20).map((c) => ({ ...c, taxa: taxa(c.reunioes, c.leads) })).sort((a, b) => a.taxa - b.taxa) : []
  const [pior, melhor] = [porCampanha[0], porCampanha[porCampanha.length - 1]]
  return {
    title: f ? "Cadência de acompanhamento" : "Cadência de acompanhamento (modelo)",
    evidence: f
      ? {
          dado: `No RD Station CRM, ${period}: ${int(f.leads)} leads, ${int(f.reunioes)} ${f.nomes.reunioes.toLowerCase()} (${taxa(f.reunioes, f.leads)}%) e ${int(f.vendas)} ${f.nomes.vendas.toLowerCase()}.`,
          interpretacao: pior && melhor && pior !== melhor ? `O agendamento muda por campanha: ${pior.campanha} leva ${pior.taxa}% dos leads à ${f.nomes.reuniao}, e ${melhor.campanha}, ${melhor.taxa}%.` : "A cadência parte de quem ainda não agendou.",
        }
      : {
          dado: `Nenhum CRM conectado: esta entrega é um modelo, sem números do funil de vendas. A mídia entregou ${int(totals.conversions)} ${CONV} no período; o acompanhamento de cada ${semReceita ? "lead" : "cliente"} depois disso não aparece nas fontes conectadas.`,
          interpretacao: "Etapas e cadência são um ponto de partida para adaptar à rotina da equipe.",
        },
    sections: [
      { title: "Etapas do funil", items: etapas.map((e, i) => `${i + 1}. ${e}`) },
      { title: "Cadência", items: semReceita ? ["D0: WhatsApp em até 5 minutos e ligação se não houver resposta em 1h.", "D1: lembrete com horários disponíveis.", "D3: prova social (avaliação de paciente).", "D7: última tentativa, porta aberta.", "Véspera da avaliação: confirmação."] : ["D0: e-mail do carrinho em 1h.", "D1: WhatsApp com o frete da região.", "D3: prova social do produto.", "D7: sugestão de look; D30: recompra."] },
      { title: "Mensagens", items: semReceita ? [`D0: “Oi, [nome]! Aqui é da ${activeCompany.name}. Vi seu interesse em ${tema}. Quer agendar sua avaliação?”`, `D1: “Temos horários amanhã à noite e no sábado. Algum fica bom?”`, `D7: “Se ainda tiver dúvida sobre ${tema}, é só responder aqui.”`] : [`D0: “Oi, [nome]! Seu ${tema} ficou no carrinho. ${ofertas[0]}.”`, `D3: “Quem levou o ${tema} avaliou assim: [avaliação].”`, `D30: “Chegou coisa nova que combina com seu último pedido.”`] },
      { title: "O que medir", items: f ? ["Tempo até o primeiro contato.", `Agendamento: ${taxa(f.reunioes, f.leads)}% dos leads hoje (${int(f.reunioes)} de ${int(f.leads)}).`, "Leads sem retorno em 7 dias."] : semReceita ? ["Tempo até o primeiro contato.", "Taxa de agendamento e de comparecimento.", "Leads sem retorno em 7 dias."] : ["Recuperação de carrinho.", "Taxa de segunda compra em 60 dias.", "Descadastro por mensagem."] },
      ...(curso ? [{ title: "Para aprofundar", items: [`Formação: ${curso.title}.`] }] : []),
    ],
    sources: f ? `RD Station CRM e contexto da empresa · ${period}` : `Contexto da empresa (modelo, sem CRM) · ${period}`,
  }
}

function reportBuilder(pedido: string, period: string): RunOutput {
  const publico = publicoPedido(pedido)
  const mudou = campaigns.filter((c) => c.deltas?.cpl).sort((a, b) => b.spend - a.spend).slice(0, 4)
  return {
    title: `Relatório para ${publico} · ${period}`,
    evidence: {
      dado: `${resumoMidia}; ${kpiGoals.length - foraDaMeta.length} de ${kpiGoals.length} metas principais no alvo ou no ritmo`,
      interpretacao: foraDaMeta.length ? `O que pede atenção: ${lista.format(foraDaMeta.map((g) => `${g.metric} (${g.scope.label})`))}.` : "Todas as metas principais estão no alvo ou no ritmo.",
    },
    sections: [
      { title: "Resumo executivo", items: [resumoMidia + ".", `${acao.length} achados precisam de ação; ${bomSinal.length} são para saber ou oportunidade.`] },
      { title: "Indicadores vs meta", items: kpiGoals.map((g) => goalRead(g).text) },
      { title: "O que mudou", items: mudou.map((c) => `${c.name}: ${CUSTO} ${c.deltas?.cpl?.delta} e ${CONV} ${c.deltas?.conversions?.delta ?? "estáveis"}`) },
      { title: "Próximos passos", items: acao.slice(0, 3).map((i) => i.recommendation?.text ?? `${i.title} (${i.entity.name})`) },
    ],
    sources: `${semReceita ? "Meta Ads, Google Ads, Metas e Achados" : "Meta Ads, Google Ads, Shopify, Metas e Achados"} · ${period}`,
  }
}

// ---------------------------------------------------------------- apresentações
const deck = (title: string, slides: Slide[], dado: string, sources: string, interpretacao?: string): RunOutput => ({
  title,
  slides,
  evidence: { dado, interpretacao: interpretacao ?? `Roteiro de ${slides.length} slides com os números da ${activeCompany.name}, para você revisar antes de apresentar.` },
  sections: [{ title: "Roteiro", items: slides.map((s, i) => `${i + 1}. ${s.title}`) }],
  sources,
})

function resultsDeck(period: string): RunOutput {
  const melhor = [...campaigns].filter((c) => c.conversions && c.status === "Ativa" && c.spend >= totals.spend * 0.05).sort((a, b) => (semReceita ? a.spend / a.conversions - b.spend / b.conversions : b.revenue / b.spend - a.revenue / a.spend))[0]
  return deck(`Apresentação de resultados · ${period}`, [
    { title: `Resultados · ${period}`, bullets: [resumoMidia], note: "Abrir pelo número que a diretoria cobra." },
    { title: "Resultado vs meta", bullets: kpiGoals.slice(0, 4).map((g) => goalRead(g).text) },
    { title: "Por plataforma", bullets: byPlatform.map((b) => `${b.pl}: ${brl(b.spend)} (${b.share}%), ${int(b.conversions)} ${CONV} e ${retorno(b)}`) },
    { title: "Destaques", bullets: [`${melhor.name}: ${retorno({ cpl: melhor.spend / melhor.conversions, roas: melhor.revenue / melhor.spend })}.`, ...bomSinal.slice(0, 2).map((i) => `${i.title} (${i.entity.name})`)] },
    { title: "O que preocupa", bullets: acao.slice(0, 3).map((i) => `${i.title} (${i.entity.name}): ${i.summary}`), note: "Separar o dado da hipótese; o achado mostra a regra que o abriu." },
    { title: "Próximos passos", bullets: acao.slice(0, 3).map((i) => i.recommendation?.text ?? i.title) },
  ], resumoMidia, `Meta Ads, Google Ads, Metas e Achados · ${period}`)
}

function marketingPlan(period: string): RunOutput {
  const orc = budgetGoal?.target ?? totals.spend
  const shift = Math.round(orc * 0.1)
  const worst = [...byPlatform].sort((a, b) => (semReceita ? b.cpl - a.cpl : a.roas - b.roas))[0]
  return deck("Plano de marketing · 4º trimestre de 2026", [
    { title: "Diagnóstico de setembro", bullets: [resumoMidia, `${acao.length} achados precisam de ação agora.`] },
    { title: "Metas do trimestre", bullets: [...kpiGoals.slice(0, 3).map((g) => (g.cumulative ? `${g.metric}: ${fmtUnit(g.target, g.unit)}/mês (${fmtUnit(g.target * 3, g.unit)} no trimestre)` : `${g.metric}: ${fmtUnit(g.target, g.unit)} (meta atual)`)), "Proposta: manter as metas mensais atuais, a ajustar com você."] },
    { title: "Canais", bullets: [...byPlatform.map((b) => `${b.pl}: ${b.share}% do investimento e ${retorno(b)}`), ...companyContext.channels.filter((c) => !(PLATFORMS as string[]).includes(c)).map((c) => `${c}: relacionamento e recuperação.`)] },
    { title: "Orçamento", bullets: [`${brl(orc * 3)} no trimestre (${brl(orc)}/mês, meta atual).`, bestPlatform.pl !== worst.pl ? `Mover ${brl(shift)}/mês de ${worst.pl} para ${bestPlatform.pl}; o ganho é estimativa, a validar em 30 dias.` : `Manter a distribuição atual.`] },
    { title: "Calendário", bullets: semReceita ? ["Outubro: corrigir os achados abertos e renovar criativos.", "Novembro: campanha de fim de ano para pedidos de avaliação.", "Dezembro: remarketing de quem não agendou."] : ["Outubro: renovar criativos e corrigir o funil do pagamento.", "Novembro: Black Friday (27 nov).", "Dezembro: Natal e troca facilitada."] },
    { title: "Riscos e decisões", bullets: [...foraDaMeta.map((g) => `${goalRead(g).text}.`), "Decidir: orçamento do trimestre e prioridade de canal."].slice(0, 4) },
  ], `${resumoMidia}; orçamento do mês ${brl(orc)}`, `Metas, Meta Ads, Google Ads e Contexto da empresa · ${period}`)
}

function campaignDeck(pedido: string, period: string): RunOutput {
  const p = planoCampanha(pedido)
  const ad = bestAd(campaigns)
  return deck(`Plano de campanha · ${upper(p.tema)}`, [
    { title: "Contexto", bullets: [resumoMidia, `${bestPlatform.pl} com o melhor ${semReceita ? "CPL" : "retorno"}: ${retorno(bestPlatform)}.`] },
    { title: "Objetivo", bullets: [`${upper(p.tema)}: ${semReceita ? "pedidos de avaliação" : "venda com ROAS acima da meta"}.`, `Critério: ${CUSTO} ≤ ${brl(p.metaCpl)}${semReceita ? "" : ` e ROAS ≥ ${xr(metricMeta.roas.goal ?? totals.roas)}`}.`] },
    { title: "Estratégia", bullets: [`Público: ${companyContext.audience}.`, `Expandir ${bestLevel.name}, o público frio de menor ${CUSTO} (${brl(bestLevel.cpl)}).`, "Remarketing de 30 dias."] },
    { title: "Peças", bullets: [ad ? `Partir de ${ad.name} (CTR ${pct(ad.ctr, 2)} em ${ad.campaign.name}).` : "Partir do criativo de melhor CTR.", "Feed 1:1 e 4:5; stories 9:16.", `Oferta: ${lista.format(ofertas)}.`] },
    { title: "Orçamento", bullets: [`${brl(p.budget)}${p.informado ? " (informado por você)" : " (proposta: 10% do orçamento do mês)"}.`, `Estimativa: cerca de ${p.estimativa} com o ${retorno(bestPlatform)} atual.`], note: "Apresentar como estimativa pelo histórico." },
    { title: "Cronograma", bullets: ["Semana 1: peças e aprovação.", "Semanas 2–3: veiculação e leitura diária.", "Semana 4: decidir entre aumentar a verba ou pausar."] },
  ], `${bestPlatform.pl} com ${retorno(bestPlatform)}; ${bestLevel.name} com ${CUSTO} ${brl(bestLevel.cpl)}`, `Meta Ads, Google Ads e Metas · ${period}`)
}

function salesProposal(pedido: string, period: string): RunOutput {
  const escopo = pedido.trim() ? cap(pedido.trim(), 80) : "[escopo]"
  return deck("Proposta comercial · [cliente]", [
    { title: "Proposta para [cliente]", bullets: [`${activeCompany.name} (${companyContext.segment}).`, "Data: [data]; validade de 15 dias."] },
    { title: "O desafio de [cliente]", bullets: ["[o que o cliente precisa resolver, nas palavras dele]", "[prazo ou evento que motiva a compra]"] },
    { title: "Quem somos", bullets: [companyContext.model + ".", `Atendemos: ${companyContext.audience}.`] },
    { title: "Solução e escopo", bullets: [`Escopo: ${escopo}.`, `Condições: ${lista.format(ofertas)}.`] },
    { title: "Prazos", bullets: ["[início], [entregas] e [fim], a definir com você."] },
    { title: "Investimento", bullets: ["Investimento: a definir com você.", "Forma de pagamento: [condições]."] },
    { title: "Próximos passos", bullets: ["Aprovar a proposta.", "Agendar a conversa de início."] },
  ], "Não há cliente, escopo fechado nem valor nas fontes conectadas: a proposta sai com [cliente] e investimento a definir com você.", `Contexto da empresa · ${period}`, "Os campos entre colchetes ficam para você preencher.")
}

function execDiagnosis(period: string): RunOutput {
  const decidir = acao.flatMap((i) => (i.actions.adjust ? [{ i, a: i.actions.adjust }] : [])).slice(0, 3)
  return deck(`Diagnóstico executivo · ${period}`, [
    { title: "Onde estamos", bullets: [resumoMidia, ...kpiGoals.slice(0, 2).map((g) => goalRead(g).text)] },
    { title: "O que preocupa", bullets: acao.slice(0, 3).map((i) => `${i.title} (${i.entity.name})`) },
    { title: "Para saber e oportunidades", bullets: bomSinal.slice(0, 3).map((i) => `${i.title} (${i.entity.name})`) },
    { title: "O que decidir", bullets: decidir.length ? decidir.map(({ i, a }) => `${a.label} em ${i.entity.name}: ${a.current} → ${a.proposed}`) : ["Nenhuma decisão de ajuste pendente."], note: "Nada é aplicado sem confirmação." },
    { title: "Próximos 7 dias", bullets: acao.slice(0, 3).map((i) => i.recommendation?.text ?? i.title) },
  ], `${resumoMidia}; ${acao.length} achados precisam de ação`, `Meta Ads, Google Ads, Metas e Achados · ${period}`)
}

// ---------------------------------------------------------------- imagens e design
const PIECE_NOTE = "As peças são composições para produzir: título, apoio, chamada e formato."

function adImages(c: Campaign, period: string): RunOutput {
  const ad = bestAd([c])
  const prod = productOf(c)
  const tema = temaDe(c)
  const cta = semReceita ? "Agendar avaliação" : "Comprar agora"
  /** "3 unidades", do segmento da clínica ("Odontologia · 3 unidades"). */
  const unidades = companyContext.segment.split(" · ")[1]
  const pieces: Piece[] = semReceita
    ? [
        { format: "1:1", tone: "navy", headline: fit(40, `Avaliação inicial de ${tema}`, `Avaliação de ${tema}`), sub: cap(apoio ? `${upper(apoio)} em ${unidades}` : `${unidades} com horários à noite e aos sábados`, 70), cta },
        { format: "9:16", tone: "aqua", headline: cap(`Dúvidas sobre ${tema}?`, 40), sub: cap("Converse com um dentista antes de decidir.", 70), cta: "Chamar no WhatsApp" },
        { format: "4:5", tone: "cloud", headline: cap(upper(tema), 40), sub: cap(`${upper(ofertas[0])}. Agende em 1 minuto.`, 70), cta },
        { format: "1,91:1", tone: "navy", headline: cap(`${activeCompany.name}: ${tema}`, 40), sub: cap(`${upper(ofertas[0])} · ${companyContext.audience.split(", ")[1] ?? "perto de você"}`, 70), cta },
      ]
    : [
        { format: "1:1", tone: "navy", headline: cap(prod ? `${prod.name} · ${brl(prod.price)}` : upper(tema), 40), sub: cap(ofertas[0], 70), cta },
        { format: "9:16", tone: "aqua", headline: cap(upper(tema), 40), sub: cap(`${prod?.name ?? "Peças novas"} e mais. ${ofertas[0]}.`, 70), cta: "Ver coleção" },
        { format: "4:5", tone: "cloud", headline: cap(prod ? `${prod.name}: o favorito` : "O favorito da estação", 40), sub: cap("Prova social: [avaliação de cliente].", 70), cta },
        { format: "1,91:1", tone: "navy", headline: cap(`${activeCompany.name} · ${upper(tema)}`, 40), sub: cap(ofertas[0], 70), cta },
      ]
  return {
    title: `Peças de anúncio · ${c.name}`,
    entity: c.name,
    pieces,
    evidence: {
      dado: `${c.name}: ${CUSTO} ${brl(c.spend / (c.conversions || 1))}; ${ad ? `melhor CTR com ${ad.name} (${pct(ad.ctr, 2)}), em ${ad.level}` : "sem anúncio com dado"}`,
      interpretacao: `${PIECE_NOTE} Todas partem da oferta e do criativo que já funcionam.`,
    },
    sections: [
      { title: "Racional", items: [ad ? `Mesmo gancho de ${ad.name}, o de melhor CTR da campanha.` : "Gancho a validar: a campanha não tem anúncio com dado.", "Título curto, uma prova e uma chamada.", semReceita ? "Sem promessa de resultado clínico." : "Preço visível na peça de feed."] },
      { title: "Formatos", items: ["1:1 e 4:5: feed da Meta Ads.", "9:16: stories e reels.", "1,91:1: Display do Google Ads e link da Meta Ads."] },
    ],
    sources: `${c.platform} e Contexto da empresa · ${period}`,
  }
}

function socialPieces(pedido: string, period: string): RunOutput {
  const tema = temaPedido(pedido) ?? (semReceita ? ofertas[0] : ofertas[1] ?? ofertas[0])
  const destaque = semReceita ? temaDe(principal) : [...products].sort((a, b) => b.revenue - a.revenue)[0]?.name ?? ofertas[0]
  const pieces: Piece[] = [
    { format: "4:5", tone: "cloud", headline: cap(upper(tema), 40), sub: cap(semReceita ? "Como funciona, em 5 telas." : "3 jeitos de usar, em 5 telas.", 70) },
    { format: "9:16", tone: "aqua", headline: cap(semReceita ? `Pergunte sobre ${destaque}` : `${destaque} em uso`, 40), sub: cap("Caixa de perguntas: respondemos nos stories.", 70), cta: "Enviar pergunta" },
    { format: "1:1", tone: "navy", headline: cap(semReceita ? "Bastidores da clínica" : "Bastidores da coleção", 40), sub: cap(companyContext.audience, 70) },
  ]
  return {
    title: `Peças para redes · ${upper(tema)}`,
    pieces,
    evidence: { dado: `Oferta do mês: ${lista.format(ofertas)}; ${semReceita ? "maior campanha" : "produto de maior receita"}: ${destaque}`, interpretacao: PIECE_NOTE },
    sections: [
      { title: "Legenda", items: [semReceita ? `"${upper(tema)}: arraste e veja o passo a passo. Dúvidas? Chama no WhatsApp."` : `"${upper(tema)}: arraste e monte o seu. ${ofertas[0]}."`, "Stories: enquete sim/não antes da caixa de perguntas."] },
      { title: "Racional", items: ["Feed 4:5 para ocupar mais tela; stories 9:16 para conversa.", semReceita ? "Sem antes e depois e sem promessa de resultado." : "Produto real, luz natural, preço na legenda."] },
    ],
    sources: `Contexto da empresa · ${period}`,
  }
}

function creativeVariations(c: Campaign, period: string): RunOutput {
  const ad = bestAd([c])
  if (!ad) return { entity: c.name, evidence: { dado: `Não há anúncio com dado em ${c.name}.` }, sections: [{ title: "O que fazer", items: ["Escolher uma campanha com anúncios ativos no período."] }], sources: `${c.platform} · ${period}` }
  const tema = temaDe(c)
  const prod = productOf(c)
  const base = semReceita ? fit(40, `Avaliação inicial de ${tema}`, `Avaliação de ${tema}`) : prod ? `${prod.name} · ${brl(prod.price)}` : upper(tema)
  const cta = semReceita ? "Agendar avaliação" : "Comprar agora"
  const pieces: Piece[] = [
    { format: "1:1", tone: "navy", headline: cap(base, 40), sub: cap("Controle: a peça atual, para comparar.", 70), cta },
    { format: "1:1", tone: "aqua", headline: cap(semReceita ? `${upper(tema)}: é para você?` : `Já conhece ${prod ? `o ${prod.name}` : tema}?`, 40), sub: cap("Muda só o gancho: pergunta no lugar da oferta.", 70), cta },
    { format: "1:1", tone: "cloud", headline: cap(base, 40), sub: cap("Muda só a prova: [avaliação real de cliente].", 70), cta },
    { format: "9:16", tone: "navy", headline: cap(base, 40), sub: cap("Muda só o formato: vertical para stories.", 70), cta },
  ]
  return {
    title: `Variações · ${ad.name}`,
    entity: c.name,
    pieces,
    evidence: { dado: `${ad.name} em ${ad.level} (${c.name}): CTR ${pct(ad.ctr, 2)}, o maior da campanha`, interpretacao: `${PIECE_NOTE} Uma variável por vez, para o teste ser legível.` },
    sections: [
      { title: "O que muda em cada uma", items: ["1. Controle (sem mudança).", "2. Gancho: pergunta.", "3. Prova: avaliação de cliente.", "4. Formato: 9:16."] },
      { title: "Como testar", items: [`Mesmo público (${ad.level}) e mesmo orçamento por variação.`, `Decidir por CTR e ${CUSTO} após 7 dias.`] },
    ],
    sources: `${c.platform} (criativos ativos) · ${period}`,
  }
}

function designBrief(c: Campaign, pedido: string, period: string): RunOutput {
  const ad = bestAd([c])
  const peca = temaPedido(pedido) ?? temaDe(c)
  return {
    title: `Briefing de design · ${upper(peca)}`,
    entity: c.name,
    evidence: { dado: `${c.name}: ${int(c.conversions)} ${CONV} e ${CUSTO} ${brl(c.spend / (c.conversions || 1))}${ad ? `; melhor CTR com ${ad.name} (${pct(ad.ctr, 2)})` : ""}`, interpretacao: "O briefing parte da campanha e do criativo que já funciona; prazo e referências visuais ficam com você." },
    sections: [
      { title: "Objetivo", items: [`${semReceita ? "Gerar pedidos de avaliação" : "Vender"} com ${peca} em ${c.platform}.`, `Meta de custo: ${CUSTO} ≤ ${brl(metricMeta.cpl.goal ?? totals.cpl)}.`] },
      { title: "Público", items: [companyContext.audience + "."] },
      { title: "Mensagem", items: [`Principal: ${ofertas[0]}.`, apoio ? `Apoio: ${apoio}.` : "Apoio: [horários, unidades ou equipe].", ad ? `Referência: ${ad.name}, o de melhor CTR.` : "Referência: [anexar]."] },
      { title: "Formatos", items: ["1:1 e 4:5 para feed, 9:16 para stories e 1,91:1 para o Google Ads.", "Logotipo vetorial, texto em até 20% da área."] },
      { title: "Evitar", items: semReceita ? ["Promessa de resultado clínico.", "Antes e depois, preço, parcelamento ou serviço gratuito.", "Banco de imagem genérico."] : ["Preço escondido.", "Fundo que apaga o produto.", "Mais de uma chamada para ação."] },
    ],
    sources: `${c.platform} e Contexto da empresa · ${period}`,
  }
}

// ---------------------------------------------------------------- entrada

export function runCatalogAgent(agent: Agent, inputs: Record<string, string>, period: string): RunOutput {
  const pedido = inputs.pedido ?? ""
  const ajuste = inputs.refino?.trim() || undefined
  const campaign = campaigns.find((c) => c.name === inputs.campaign) ?? principal
  const out = ((): RunOutput => {
    switch (agent.id) {
      case "campaign-plan": return campaignPlan(pedido, period)
      case "content-plan": return contentPlan(pedido, period)
      case "growth-plan": return growthPlan(period)
      case "offer-review": return offerReview(campaign, period)
      case "commerce": return commerce(period)
      case "crm": return crm(period)
      case "report-builder": return reportBuilder(pedido, period)
      case "results-deck": return resultsDeck(period)
      case "marketing-plan": return marketingPlan(period)
      case "campaign-deck": return campaignDeck(pedido, period)
      case "sales-proposal": return salesProposal(pedido, period)
      case "exec-diagnosis": return execDiagnosis(period)
      case "ad-images": return adImages(campaign, period)
      case "social-pieces": return socialPieces(pedido, period)
      case "creative-variations": return creativeVariations(campaign, period)
      case "design-brief": return designBrief(campaign, pedido, period)
      default:
        return {
          title: agent.name,
          evidence: { dado: resumoMidia, interpretacao: "Leitura geral da conta; escolha um agente específico para uma entrega completa." },
          sections: [{ title: "Leitura", items: kpiGoals.map((g) => goalRead(g).text) }, { title: "Precisa de ação", items: acao.slice(0, 3).map((i) => `${i.title} (${i.entity.name})`) }],
          sources: `Meta Ads, Google Ads e Metas · ${period}`,
        }
    }
  })()
  if (!ajuste || out.blocked) return out
  const [first, ...rest] = out.sections
  return { ...out, ajuste, sections: first ? [{ ...first, items: [`Ajuste pedido: ${ajuste}.`, ...first.items] }, ...rest] : out.sections }
}
