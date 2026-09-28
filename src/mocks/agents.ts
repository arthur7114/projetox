// Seed de Agents (mock). Catálogo do PRD (PD-058): as cinco capacidades da PD-039 mais os copilotos,
// apresentações e peças do PRD § 21, com os metadados em `agent-catalog.ts`. A invocação contextual segue
// sendo o acesso principal (PD-018). O formato espelha o Agent do Mastra (ADR-001): id, instruções e ferramentas.

import { estimateRedistribution, type RedistributionModel } from "@/lib/adjust-impact"
import { fmt } from "@/lib/format"
import { activeCompany, activeCompanyId, vocab, type CompanyId } from "@/mocks/companies"
import { CATALOG_BASE, CATALOG_META, type AgentMeta } from "@/mocks/agent-catalog"
import { runCatalogAgent } from "@/mocks/agent-outputs"
import { funnelDiagnosis, products } from "@/mocks/commerce"
import { items } from "@/mocks/intelligence"
import { aggregate, campaigns, metricMeta, pageFunnelDiagnosis, PLATFORMS, TEMA_GERAL, type Campaign } from "@/mocks/performance"

export type AgentId =
  | "creative" | "landing" | "media-plan" | "content" | "tracking"
  | "campaign-plan" | "content-plan" | "growth-plan" | "offer-review" | "commerce" | "crm" | "report-builder"
  | "results-deck" | "marketing-plan" | "campaign-deck" | "sales-proposal" | "exec-diagnosis"
  | "ad-images" | "social-pieces" | "creative-variations" | "design-brief"

export type AgentInput = {
  key: string
  label: string
  kind: "entity" | "text" | "select"
  placeholder?: string
  options?: string[]
  entity?: "campaign" | "product"
  /** Entidade que estreita o escopo, mas não é exigida para gerar. */
  optional?: boolean
}

/** O que o agente declara e a tela mostra; o comportamento vem de `runAgent`. */
export type AgentBase = {
  id: AgentId
  name: string
  /** Nome curto usado nos menus contextuais (Campaign · Product · Insight): um vocabulário só. */
  shortName: string
  /** Problema que a capacidade resolve, na língua do usuário: o Hub escolhe pelo problema, não pelo nome (PD-039). */
  fixes: string
  tagline: string
  description: string
  usedIn: string[]
  inputs: AgentInput[]
  outputSections: string[]
}

export type Agent = AgentBase & AgentMeta

/** Custo por resultado no vocabulário da empresa (Q35 A): CPA na Norte, que vende; CPL na clínica, que capta. */
const CUSTO = vocab.custo

// As opções de Objetivo são lidas pelo `actions.agent.goal` dos achados (intelligence.ts): mudar uma aqui
// pede a mesma mudança lá, senão o agente abre sem o objetivo do achado (e cai na primeira opção).
const BASE: AgentBase[] = [
  { id: "creative", name: "Analista de criativos", shortName: "Criativo", fixes: "Criativo saturado ou caro", tagline: "Analisa criativos de uma campanha e propõe variações.", description: `Lê os anúncios da campanha, compara com o desempenho (CTR, ${CUSTO} e frequência) e sugere o que renovar.`, usedIn: ["Detalhe da campanha", "Detalhe do achado"], inputs: [{ key: "campaign", label: "Campanha", kind: "entity", entity: "campaign" }, { key: "goal", label: "Objetivo", kind: "select", options: [`Reduzir ${CUSTO}`, "Aumentar CTR", "Crescer mantendo o ROAS na meta"] }, { key: "notes", label: "Contexto adicional", kind: "text", placeholder: "Ex.: público saturado, promoção acabou…" }], outputSections: ["Análise", "Pontos fortes", "Problemas", "Recomendações", "Variações sugeridas"] },
  { id: "landing", name: "Analista de funil", shortName: "Página de destino", fixes: "Página que recebe tráfego e não converte", tagline: "Avalia estrutura, mensagem, chamada para ação e fricções da página de destino.", description: "Cruza o funil do GA4 com a página e aponta hipóteses de melhoria.", usedIn: ["Detalhe da campanha", "Detalhe do produto", "Detalhe do achado"], inputs: [{ key: "product", label: "Produto / página", kind: "entity", entity: "product" }, { key: "goal", label: "Objetivo", kind: "select", options: ["Aumentar a conversão", "Reduzir abandono no pagamento", "Alinhar promessa do anúncio"] }, { key: "notes", label: "Contexto adicional", kind: "text", placeholder: "Ex.: frete grátis acima de R$\u00a0200…" }], outputSections: ["Estrutura", "Mensagem", "Chamada para ação", "Fricções", "Hipóteses de melhoria"] },
  { id: "media-plan", name: "Analista de mídia paga", shortName: "Plano de mídia", fixes: "Orçamento mal distribuído entre plataformas", tagline: "Analisa a distribuição entre plataformas e propõe a redistribuição.", description: `Propõe a distribuição do orçamento por plataforma e campanha com base no ROAS e no ${CUSTO} atuais e nas metas.`, usedIn: ["Desempenho", "Metas", "Detalhe do achado"], inputs: [{ key: "budget", label: "Orçamento mensal", kind: "text", placeholder: "R$\u00a045.000" }, { key: "goal", label: "Meta principal", kind: "select", options: ["ROAS 4,0x", `${CUSTO} R$\u00a045`, "Receita R$\u00a0200.000"] }, { key: "notes", label: "Restrições", kind: "text", placeholder: "Ex.: manter o Google Ads com pelo menos 40%…" }], outputSections: ["Diagnóstico", "Distribuição proposta", "Estrutura de campanhas", "Riscos", "Próximos passos"] },
  { id: "content", name: "Redator de anúncios e mensagens", shortName: "Texto", fixes: "Falta de texto para anúncio, e-mail ou WhatsApp", tagline: "Textos para anúncios, e-mail e WhatsApp com a voz da marca.", description: "Gera variações de texto a partir do contexto da empresa e do objetivo.", usedIn: ["Detalhe do produto", "Playbooks"], inputs: [{ key: "product", label: "Produto", kind: "entity", entity: "product" }, { key: "channel", label: "Canal", kind: "select", options: ["Anúncio na Meta Ads", "E-mail", "WhatsApp"] }, { key: "notes", label: "Tom / oferta", kind: "text", placeholder: "Ex.: lançamento, 15% de desconto, urgência leve…" }], outputSections: ["Direção", "Variações", "Assuntos / ganchos", "Antes de publicar"] },
  { id: "tracking", name: "Especialista em rastreamento", shortName: "Rastreamento", fixes: "Campanha sem UTM, sem ligação entre mídia e venda", tagline: "Padroniza UTMs e diagnostica lacunas de rastreamento.", description: "Detecta campanhas sem UTM ou página de destino rastreável e propõe convenção de nomes.", usedIn: ["Detalhe da campanha", "Detalhe do produto", "Integrações"], inputs: [{ key: "campaign", label: "Campanha", kind: "entity", entity: "campaign", optional: true }, { key: "convention", label: "Convenção", kind: "select", options: ["utm_campaign = plataforma_objetivo_nome", "utm_campaign = nome_da_campanha", "Personalizada"] }, { key: "notes", label: "Observações", kind: "text", placeholder: "Ex.: agência usa GTM…" }], outputSections: ["Diagnóstico", "Campanhas sem rastreamento", "Convenção proposta", "UTMs geradas", "Próximos passos"] },
]

/**
 * Empresa sem loja (PD-040): as cinco capacidades são as mesmas (PD-039), o que muda é de onde partem.
 * Página de destino e Texto partem da campanha — a página e a oferta dela —, porque não há produto; as
 * metas do Plano de mídia são de lead, não de receita. Um agente que pedisse produto numa clínica abriria
 * um seletor vazio. Clínica odontológica: nenhum exemplo sugere serviço gratuito, preço ou parcelamento.
 */
function semLoja(a: AgentBase): AgentBase {
  switch (a.id) {
    case "creative":
      return { ...a, inputs: a.inputs.map((i) => (i.key === "goal" ? { ...i, options: ["Reduzir CPL", "Aumentar CTR", "Crescer mantendo o CPL na meta"] } : i)) }
    case "landing":
      return { ...a, description: "Cruza o funil da página no GA4 (sessão → formulário → lead) com a página e aponta hipóteses de melhoria.", usedIn: ["Detalhe da campanha", "Detalhe do achado"], inputs: [{ key: "campaign", label: "Campanha / página", kind: "entity", entity: "campaign" }, { key: "goal", label: "Objetivo", kind: "select", options: ["Aumentar envios do formulário", "Alinhar promessa do anúncio", "Reduzir campos do formulário"] }, { key: "notes", label: "Contexto adicional", kind: "text", placeholder: "Ex.: formulário com 6 campos, página lenta no celular…" }] }
    case "media-plan":
      return { ...a, description: "Propõe a distribuição do orçamento por plataforma e campanha com base no CPL atual e nas metas.", inputs: [{ key: "budget", label: "Orçamento mensal", kind: "text", placeholder: "R$\u00a030.000" }, { key: "goal", label: "Meta principal", kind: "select", options: ["CPL R$\u00a042", "720 leads no mês", "Orçamento R$\u00a030.000"] }, { key: "notes", label: "Restrições", kind: "text", placeholder: "Ex.: manter a Pesquisa de marca sempre ligada…" }] }
    case "content":
      return { ...a, usedIn: ["Detalhe da campanha", "Playbooks"], inputs: [{ key: "campaign", label: "Campanha / oferta", kind: "entity", entity: "campaign" }, { key: "channel", label: "Canal", kind: "select", options: ["Anúncio na Meta Ads", "WhatsApp", "E-mail"] }, { key: "notes", label: "Tom / oferta", kind: "text", placeholder: "Ex.: horários à noite, três unidades na zona oeste…" }] }
    case "tracking":
      return { ...a, fixes: "Campanha sem UTM, contato sem evento de conversão", usedIn: ["Detalhe da campanha", "Detalhe do achado", "Integrações"] }
    default:
      return a
  }
}

/** Ordem do catálogo = a do mock do site: planejar, analisar, produzir; apresentações e peças depois. */
const ORDER: AgentId[] = ["campaign-plan", "media-plan", "landing", "content-plan", "offer-review", "creative", "content", "tracking", "growth-plan", "commerce", "crm", "report-builder", "exec-diagnosis", "results-deck", "marketing-plan", "campaign-deck", "sales-proposal", "ad-images", "social-pieces", "creative-variations", "design-brief"]
const ALL: AgentBase[] = [...BASE, ...CATALOG_BASE].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id))
export const agents: Agent[] = (activeCompany.hasStore ? ALL : ALL.map(semLoja)).map((a) => ({ ...a, ...CATALOG_META[a.id] }))

export const findAgent = (id: string | undefined) => agents.find((a) => a.id === id)

/**
 * Query correta para invocar uma capacidade a partir de uma entidade. A invocação contextual é o
 * acesso principal (PD-018), e era justamente por ela que chegavam pares errados: da campanha para
 * um agente de produto e vice-versa. Quando não há equivalente, devolve "" — melhor abrir sem
 * entidade do que atribuir a análise à entidade errada.
 */
export function agentQuery(agentId: AgentId, from: { campaign?: Campaign; product?: { id: string } }): string {
  const want = findAgent(agentId)?.inputs.find((i) => i.kind === "entity")?.entity
  if (!want) return ""
  if (want === "campaign") return from.campaign ? `campaign=${from.campaign.id}` : ""
  if (from.product) return `product=${from.product.id}`
  // Da campanha para um agente de produto: só vale o produto que a campanha promove (PD-019).
  const related = from.campaign?.relatedProducts?.[0]
  return related ? `product=${related.id}` : ""
}

export type Slide = { title: string; bullets: string[]; note?: string }
/** Peça para produzir: formato, título, apoio e chamada. A tela mostra a composição, não uma imagem. */
export type Piece = { format: "1:1" | "9:16" | "1,91:1" | "4:5"; headline: string; sub: string; cta?: string; tone: "navy" | "aqua" | "cloud" }
/** Ação proposta pelo agente: nada é aplicado sem a confirmação da pessoa (PD-058 · PRD "controle do usuário").
 *  `redistribuicao` leva os números à prévia do achado, que mostra a proposta do agente e recalcula o efeito. */
export type ProposedAction = { title: string; detail: string; impact: string; to: string; toLabel: string; redistribuicao?: RedistributionModel }

export type RunOutput = {
  /** Nome do entregável ("Plano de mídia · set"). Sem título, a tela usa o nome do agente. */
  title?: string
  sections: { title: string; items: string[] }[]
  evidence: { dado: string; interpretacao?: string; hipotese?: string }
  sources: string
  /** Ajuste pedido no campo de refino, ecoado no output para o pedido não sumir. */
  ajuste?: string
  /** Entidade a que este output se refere, para a tela não atribuí-lo a outra. */
  entity?: string
  slides?: Slide[]
  pieces?: Piece[]
  action?: ProposedAction
  /** Quando o agente não entrega (sem dado, sem loja): a conversa diz isso e não cobra crédito. */
  blocked?: boolean
}

const brl = (n: number) => `R$\u00a0${Math.round(n).toLocaleString("pt-BR")}`
const pct = (n: number, d = 1) => `${n.toFixed(d).replace(".", ",")}%`
const cap = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`
/** O que a empresa chama de conversão, no meio da frase: "conversões" na Norte, "leads" na clínica (Q35 A). */
const CONV = vocab.resultados
const semReceita = !activeCompany.hasStore
/** Canal padrão do agente de Texto: o primeiro da lista de opções. */
const ANUNCIO = "Anúncio na Meta Ads"
/** Caminhos de contato sem evento de conversão no GA4 (achado Q3 da clínica). */
const EVENT_GAPS: Record<CompanyId, string[]> = { norte: [], aurora: ["No GA4, o clique no WhatsApp não tem evento de conversão."] }
/** Tema da campanha para o texto ("Leads | Implante Dentário" → "implante dentário"). */
const temaDe = (c: Campaign) => TEMA_GERAL[c.id] ?? (c.name.split(" | ")[1] ?? c.name).toLowerCase()
/** "Prospecção | Coleção Primavera" → "prospeccao-colecao-primavera": sem acento, sem "|", em minúsculas. */
const slug = (s: string, sep = "-") =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, sep).replace(new RegExp(`^\\${sep}+|\\${sep}+$`, "g"), "")

/** Nível abaixo da campanha com pior custo por resultado, no vocabulário da plataforma (PD-015). */
function worstLevel(c: Campaign) {
  const w = [...c.children].sort((a, b) => b.spend / (b.conversions || 1) - a.spend / (a.conversions || 1))[0]
  return { name: w.name, cpl: w.spend / (w.conversions || 1), share: Math.round((100 * w.spend) / c.spend), level: c.childLabel === "Conjuntos de anúncios" ? "conjunto de anúncios" : "grupo de anúncios" }
}

/** Onde a redistribuição é revisada: a prévia do achado de orçamento, ou Desempenho se não houver. */
function budgetTarget(): { to: string; toLabel: string } {
  const b = items.find((i) => i.actions.adjust?.kind === "budget" && i.actions.agent?.capability === "media-plan")
  return b ? { to: `/intelligence/${b.id}`, toLabel: "Revisar na prévia" } : { to: "/performance", toLabel: "Abrir Desempenho" }
}

/** Output honesto quando a entidade escolhida não tem dado desta fonte. */
const noData = (what: string, sources: string): RunOutput => ({
  evidence: {
    dado: `Não há dado de ${what} para esta seleção nas fontes conectadas.`,
    interpretacao: "Sem dado desta campanha ou produto no período, não há o que analisar.",
  },
  sections: [{ title: "O que fazer", items: ["Escolher uma campanha ou um produto com dado no período.", "Conferir a conexão da fonte em Integrações."] }],
  sources,
})

/**
 * Output roteirizado da capacidade. **Todo número vem do seed da entidade selecionada**: antes disso
 * o agente imprimia os números da Prospecção | Coleção Primavera (ou do Vestido Midi Linho) sob qualquer entidade escolhida
 * (critique 06.1 · 2026-09-21). `goal`, `channel`, `convention` e o refino mudam o que é dito.
 */
export function runAgent(agent: Agent, inputs: Record<string, string>, period = "1–19 set"): RunOutput {
  const ajuste = inputs.refino?.trim() || undefined
  const campaign = campaigns.find((c) => c.name === inputs.campaign)
  const product = products.find((p) => p.name === inputs.product)
  const goal = inputs.goal ?? ""
  const entity = campaign?.name ?? product?.name

  switch (agent.id) {
    case "creative": {
      if (!campaign) return noData("criativos", `Meta Ads e Google Ads · ${period}`)
      const w = worstLevel(campaign)
      // CTR da campanha = cliques ÷ impressões, o mesmo da faixa de Desempenho (PD-049); a média dos anúncios não fechava.
      const ctr = aggregate([campaign]).ctr
      const cpl = campaign.spend / campaign.conversions
      const ads = [...campaign.children.flatMap((l) => l.ads)].sort((a, b) => b.ctr - a.ctr)
      const best = ads[0]
      const worstAd = [...ads].sort((a, b) => b.spend / (b.conversions || 1) - a.spend / (a.conversions || 1))[0]
      return {
        entity,
        ajuste,
        evidence: {
          dado: `${campaign.name} (${campaign.platform}): ${CUSTO} ${brl(cpl)} e CTR ${pct(ctr, 2)}; pior ${w.level}: ${w.name} (${CUSTO} ${brl(w.cpl)}, ${w.share}% do investimento)`,
          interpretacao: `${w.name} leva ${w.share}% do investimento e tem o pior ${CUSTO} da campanha.`,
          hipotese: `Os criativos de ${w.name} podem ter cansado o público.`,
        },
        sections: [
          { title: "Análise", items: [`${best.name}: melhor CTR (${pct(best.ctr, 2)}).`, `${worstAd.name}: pior ${CUSTO} (${brl(worstAd.spend / (worstAd.conversions || 1))}).`, `${w.name} responde por ${w.share}% do investimento da campanha.`] },
          { title: "Pontos fortes", items: [`${best.name} prende a atenção, com CTR acima da média da campanha.`, `A campanha entrega ${campaign.conversions} ${CONV} no período.`] },
          { title: "Problemas", items: [`${CUSTO} de ${w.name} é ${Math.round((100 * w.cpl) / cpl - 100)}% maior que o da campanha.`, campaign.landing ? `Conferir se a promessa do anúncio aparece em ${campaign.landing}.` : "A campanha não declara página de destino, então não dá para conferir a promessa do anúncio."] },
          { title: "Recomendações", items: [goal === "Aumentar CTR" ? `Testar variações do gancho de ${best.name} nos demais ${campaign.childLabel.toLowerCase()}.` : goal === "Crescer mantendo o ROAS na meta" ? `Aumentar a verba onde o ROAS passa da meta e segurar ${w.name} até o ${CUSTO} cair.` : goal === "Crescer mantendo o CPL na meta" ? `Aumentar a verba onde o CPL está abaixo da meta e segurar ${w.name} até ele cair.` : `Trocar criativos em ${w.name}, o ${w.level} mais caro.`, "Alinhar a oferta do anúncio e a da página de destino."] },
          // Clínica: nada de preço nem depoimento no criativo; entra informação de serviço.
          { title: "Variações sugeridas", items: ajuste ? [`Direção pedida: ${ajuste}.`, `Vídeo curto para ${w.name}.`, semReceita ? "Estático com horários e unidades." : "Estático com avaliação de clientes."] : semReceita ? ["Vídeo curto com o gancho de melhor CTR.", "Carrossel com as etapas do tratamento.", "Estático com horários e unidades da clínica."] : ["Vídeo curto com o gancho de melhor CTR.", "Carrossel com preço e frete.", "Estático com avaliação de clientes."] },
        ],
        sources: `${campaign.platform} · ${period} · criativos ativos`,
      }
    }
    case "landing": {
      if (!product && campaign) return landingDaCampanha(campaign, goal, ajuste, period)
      if (!product) return noData("funil da página", semReceita ? `GA4 · páginas de destino · ${period}` : `GA4 e Shopify · ${period}`)
      const f = product.funnel
      const rate = (n: number) => pct((100 * n) / f.sessions)
      // A etapa que perde é a do diagnóstico do funil (a mesma do detalhe do produto e do Perguntar à
      // IA), não sempre "carrinho → pagamento": para a Bolsa Tote Couro a queda é antes do carrinho.
      const { weakest } = funnelDiagnosis(product)
      const etapa = weakest?.key ?? "checkout"
      const perdaPagamento = f.addToCart ? Math.round(100 - (100 * f.checkout) / f.addToCart) : 0
      const naPagina = etapa === "addToCart"
      const leitura = weakest
        ? `${weakest.label} é a etapa que mais cai (${fmt.delta(weakest.pct)} contra ${weakest.basis === "anterior" ? "o período anterior" : "a média da loja"}).`
        : `Nenhuma etapa cai 20% ou mais. A maior perda absoluta fica entre carrinho e pagamento, onde ${perdaPagamento}% não chegam a pagar.`
      return {
        entity,
        ajuste,
        evidence: {
          dado: `${product.name}: sessões ${f.sessions.toLocaleString("pt-BR")} → carrinho ${rate(f.addToCart)} → pagamento ${rate(f.checkout)} → pedidos ${rate(f.orders)} (taxas sobre as sessões)`,
          interpretacao: leitura,
          hipotese: naPagina
            ? "Preço, fotos ou avaliações da página podem não sustentar o que o anúncio promete."
            : "Frete, meio de pagamento ou cadastro obrigatório podem afastar quem chega ao pagamento.",
        },
        sections: [
          { title: "Estrutura", items: [`Preço (${brl(product.price)}) e produto na primeira tela.`, naPagina ? "Poucas fotos de uso e nenhum vídeo." : "Avaliações só no rodapé.", "Frete calculado só no pagamento."] },
          { title: "Mensagem", items: ["Conferir se a promessa do anúncio se repete no topo da página."] },
          { title: "Chamada para ação", items: [naPagina ? "No celular, o botão de compra fica abaixo da primeira tela." : "Botão Comprar visível, sem indicação de parcelamento."] },
          { title: "Fricções", items: naPagina ? [`Só ${rate(f.addToCart)} das sessões chegam ao carrinho.`, "Avaliações escondidas em aba."] : [`${perdaPagamento}% de quem adiciona ao carrinho não chega a pagar.`, "Cadastro obrigatório antes do pagamento."] },
          { title: "Hipóteses de melhoria", items: ajuste ? [`Ajuste pedido: ${ajuste}.`, "Mostrar frete estimado na página.", "Pagamento sem cadastro obrigatório."] : naPagina ? ["Levar avaliações e fotos de uso para a primeira tela.", "Repetir a promessa do anúncio no topo."] : [goal === "Reduzir abandono no pagamento" ? "Pagamento sem cadastro obrigatório e frete estimado antes de pagar." : "Mostrar frete estimado na página do produto.", "Repetir a promessa do anúncio no topo."] },
        ],
        sources: `GA4 e Shopify · ${period}`,
      }
    }
    case "media-plan": {
      const totals = aggregate(campaigns)
      const byPlatform = PLATFORMS.map((pl) => {
        const t = aggregate(campaigns.filter((c) => c.platform === pl))
        return { pl, ...t, share: Math.round((100 * t.spend) / totals.spend) }
      })
      // Sem receita (clínica) o melhor retorno é o menor CPL; ROAS 0,0x não entra no plano.
      const best = [...byPlatform].sort((a, b) => (semReceita ? a.cpl - b.cpl : b.roas - a.roas))[0]
      const worst = [...byPlatform].sort((a, b) => (semReceita ? b.cpl - a.cpl : a.roas - b.roas))[0]
      const budget = Number(String(inputs.budget ?? "").replace(/[^\d]/g, "")) || totals.spend
      const shift = Math.round(budget * 0.1)
      const retorno = (b: { roas: number; cpl: number }) => (semReceita ? `CPL ${brl(b.cpl)}` : `ROAS ${b.roas.toFixed(1).replace(".", ",")}x`)
      const so = best.share < 50 ? "só " : ""
      return {
        ajuste,
        evidence: {
          dado: `Investimento ${brl(totals.spend)} com ${retorno(totals)}; ` + byPlatform.map((b) => `${b.pl} com ${b.share}% do investimento e ${retorno(b)}`).join("; "),
          interpretacao: semReceita
            ? `${best.pl} tem o menor CPL (${brl(best.cpl)}) e recebe ${so}${best.share}% do investimento.`
            : `${best.pl} tem o melhor ROAS (${best.roas.toFixed(1).replace(".", ",")}x) e recebe ${so}${best.share}% do investimento.`,
        },
        sections: [
          { title: "Diagnóstico", items: byPlatform.map((b) => `${b.pl}: ${brl(b.spend)} (${b.share}%), ${semReceita ? `${b.conversions.toLocaleString("pt-BR")} leads` : `ROAS ${b.roas.toFixed(1).replace(".", ",")}x`} e ${CUSTO} ${brl(b.cpl)}.`) },
          { title: "Distribuição proposta", items: [`Base do plano: ${brl(budget)}${inputs.budget ? " (informado por você)" : " (investimento atual)"}.`, `${best.pl}: +${brl(shift)}, onde o ${semReceita ? "CPL está abaixo da meta" : "ROAS já supera a meta"}.`, `${worst.pl}: −${brl(shift)}, começando pelo pior ${CUSTO}.`] },
          { title: "Estrutura de campanhas", items: semReceita ? ["Meta Ads: uma campanha por tratamento e uma de remarketing.", "Google Ads: Pesquisa de marca, Pesquisa por tratamento e Performance Max só com evento de lead confiável."] : ["Meta Ads: uma campanha de prospecção e uma de remarketing.", "Google Ads: Pesquisa de marca, Pesquisa genérica, Performance Max e Shopping."] },
          { title: "Riscos", items: [best.pl === "Google Ads" ? (semReceita ? "Mais verba no Google Ads pode encarecer o clique nas buscas por tratamento." : "Mais verba no Google Ads pode encarecer o clique nas buscas sem a marca.") : "Mais verba na Meta Ads pode saturar o público e subir a frequência.", `${worst.pl} perde volume no curto prazo.`] },
          { title: "Próximos passos", items: [ajuste ? `Ajuste pedido: ${ajuste}.` : `Meta principal: ${goal || "não informada"}.`, semReceita ? "Revisar o CPL em 7 dias." : "Revisar o ROAS em 7 dias."] },
        ],
        sources: `Meta Ads, Google Ads e Metas · ${period}`,
        // A proposta vira ação só na prévia do achado de orçamento (B1), onde aplicar já é decidido.
        action: best.pl === worst.pl ? undefined : (() => {
          const redistribuicao: RedistributionModel = {
            de: { plataforma: worst.pl, investimento: worst.spend, roas: worst.roas, cpl: worst.cpl },
            para: { plataforma: best.pl, investimento: best.spend, roas: best.roas, cpl: best.cpl },
            valor: shift,
            porReceita: !semReceita,
          }
          // A mesma conta da prévia (`estimateRedistribution`): o número do agente e o da prévia não divergem.
          const e = estimateRedistribution(redistribuicao, shift)
          return {
            title: `Mover ${brl(shift)} de ${worst.pl} para ${best.pl}`,
            detail: `${brl(shift)} são 10% da base do plano, tirados de onde o ${semReceita ? "CPL é maior" : "ROAS é menor"}.`,
            impact: `Estimativa: ${e.outcome}, ${e.condicao}.`,
            ...budgetTarget(),
            redistribuicao,
          }
        })(),
      }
    }
    case "content": {
      if (!product && campaign) return textoDaCampanha(campaign, inputs.channel || ANUNCIO, ajuste, period)
      if (!product) return noData("venda do produto", `Contexto da empresa · E-commerce · ${period}`)
      const cvr = (100 * product.orders / product.sessions)
      const channel = inputs.channel || ANUNCIO
      const sessoes = product.deltas?.sessions?.delta
      return {
        entity,
        ajuste,
        evidence: {
          dado: `${product.name}: taxa de conversão ${pct(cvr, 2)}, sessões ${product.sessions.toLocaleString("pt-BR")}${sessoes ? ` (${sessoes})` : ""} e preço ${brl(product.price)}`,
          interpretacao: cvr < 2 ? "Com tráfego alto e conversão baixa, o texto pode alinhar expectativa e oferta." : "Com conversão dentro do esperado, o texto pode buscar mais tráfego.",
        },
        sections: [
          { title: "Direção", items: [`Canal: ${channel}.`, "Tom direto: benefício concreto e avaliações logo no início."] },
          { title: "Variações", items: ajuste ? [`Ajuste pedido: ${ajuste}.`, `"${product.name}: ${brl(product.price)}, chega em 2 dias."`] : [`"${product.name} por ${brl(product.price)}. Frete grátis acima de R$\u00a0200."`, `"${product.name}: combina com tudo, chega em 2 dias."`, `"${product.name}, avaliado 4,8/5. Veja por quê."`] },
          { title: "Assuntos / ganchos", items: [`E-mail: "Você deixou o ${product.name} esperando"`, `WhatsApp: "Seu carrinho fecha hoje com frete grátis"`] },
          { title: "Antes de publicar", items: ["Mesma oferta no anúncio e na página.", "Preço visível.", "Um botão só."] },
        ],
        sources: `Contexto da empresa · E-commerce · ${period}`,
      }
    }
    case "tracking": {
      const gaps = campaigns.filter((c) => c.tracking === "insufficient")
      const eventos = EVENT_GAPS[activeCompanyId]
      const convention = inputs.convention || "utm_campaign = plataforma_objetivo_nome"
      const scope = campaign ? [campaign] : gaps
      const semRastro = Math.round((100 * gaps.reduce((a, c) => a + c.spend, 0)) / aggregate(campaigns).spend)
      // utm_campaign na convenção escolhida: "meta_conversoes_prospeccao-colecao-primavera".
      const utmCampaign = (c: Campaign) =>
        convention.startsWith("utm_campaign = plataforma") ? `${c.platform === "Meta Ads" ? "meta" : "google"}_${slug(c.objective)}_${slug(c.name)}` : convention.startsWith("utm_campaign = nome") ? slug(c.name, "_") : slug(c.name)
      return {
        entity,
        ajuste,
        evidence: {
          dado: `${gaps.length ? `${gaps.length} de ${campaigns.length} campanhas sem UTM ou página de destino rastreável: ${gaps.map((c) => c.name).join("; ")}.` : "Todas as campanhas têm UTM ou página de destino rastreável."}${eventos.length ? ` ${eventos.join(" ")}` : ""}`,
          interpretacao: `${gaps.length ? `Sem rastreamento, não dá para ligar ${semRastro}% do investimento a ${semReceita ? "leads" : "vendas"}.` : `Todas as campanhas ligam a mídia ${semReceita ? "ao lead" : "à venda"}.`}${eventos.length ? " Quem entra em contato pelo WhatsApp não vira lead em nenhuma fonte." : ""}`,
        },
        sections: [
          { title: "Diagnóstico", items: [campaign ? `Escopo: ${campaign.name} (${campaign.tracking === "ok" ? "com rastreamento confiável" : "sem rastreamento confiável"}).` : "Escopo: todas as campanhas da empresa.", ...eventos] },
          { title: "Campanhas sem rastreamento", items: gaps.map((c) => `${c.name} (${c.platform})`) },
          { title: "Convenção proposta", items: [convention] },
          { title: "UTMs geradas", items: scope.slice(0, 3).map((c) => `?utm_source=${c.platform === "Meta Ads" ? "meta" : "google"}&utm_medium=${c.platform === "Meta Ads" ? "paid-social" : "cpc"}&utm_campaign=${utmCampaign(c)}`) },
          { title: "Próximos passos", items: [ajuste ? `Ajuste pedido: ${ajuste}.` : scope.length === 1 ? `Aplicar na campanha ${scope[0].name}.` : `Aplicar nas ${scope.length} campanhas.`, ...(eventos.length ? ["Criar o evento de clique no WhatsApp no GA4 e marcá-lo como conversão."] : []), "Conferir no GA4 em 48 horas."] },
        ],
        sources: `Meta Ads, Google Ads e GA4 · ${period}`,
      }
    }
    default:
      return runCatalogAgent(agent, inputs, period)
  }
}

/** Página de destino de uma campanha (empresa sem loja): o funil da página no GA4, etapa a etapa. */
function landingDaCampanha(c: Campaign, goal: string, ajuste: string | undefined, period: string): RunOutput {
  const f = c.pageFunnel
  if (!f) return noData("funil da página", `GA4 · ${c.landing ?? "sem página declarada"} · ${period}`)
  const { steps, weakest } = pageFunnelDiagnosis(f)
  const [sessoes, inicio, envio] = steps
  const noEnvio = weakest?.key === "leads"
  const menosSessoes = f.prev ? Math.round((100 * f.sessions) / f.prev.sessions - 100) : null
  const pagina = c.landing ?? "página da campanha"
  return {
    entity: c.name,
    ajuste,
    evidence: {
      dado: `${pagina} (${c.name}): sessões ${sessoes.value.toLocaleString("pt-BR")} → formulário iniciado ${pct(100 * (inicio.rate ?? 0))} → lead enviado ${pct(100 * (envio.rate ?? 0))} (cada etapa sobre a anterior)`,
      interpretacao: weakest
        ? `${weakest.label} é a etapa que mais cai, ${fmt.delta(weakest.vsPrev ?? 0)} contra o período anterior${f.device ? ` (${fmt.delta(f.device.mobile)} no celular, ${fmt.delta(f.device.desktop)} no computador)` : ""}.`
        : `Nenhuma etapa da página cai 20% ou mais.${menosSessoes !== null && menosSessoes <= -20 ? ` As sessões caíram ${Math.abs(menosSessoes)}% antes da página, então vale começar pelo anúncio.` : " A página converte como no período anterior."}`,
      hipotese: noEnvio
        ? "Campo obrigatório novo, erro de envio no celular ou formulário longo podem impedir o envio."
        : "A perda pode estar no anúncio, antes da página.",
    },
    sections: [
      { title: "Estrutura", items: [noEnvio ? "Formulário no fim da página, com 6 campos; 2 são obrigatórios só na versão para celular." : "Formulário curto (4 campos) no fim da página.", "Botão de WhatsApp fixo no canto."] },
      { title: "Mensagem", items: [`Conferir se a promessa do anúncio (${temaDe(c)}) se repete no topo da página.`] },
      { title: "Chamada para ação", items: [noEnvio ? "Botão \"Enviar\" genérico. No celular, ele fica atrás do teclado aberto." : "Botão \"Agendar avaliação\" visível na primeira tela."] },
      { title: "Fricções", items: noEnvio ? [`${Math.round(100 - 100 * (envio.rate ?? 0))}% de quem começa o formulário não envia.`, "Erro de validação sem mensagem no celular."] : [`Só ${pct(100 * (inicio.rate ?? 0))} das sessões começam o formulário.`] },
      // Sem "antes e depois" nem promessa de resultado (Código de Ética Odontológica): a página mostra o serviço.
      { title: "Hipóteses de melhoria", items: ajuste ? [`Ajuste pedido: ${ajuste}.`, "Testar o envio no celular antes de qualquer outra mudança."] : noEnvio ? [goal === "Reduzir campos do formulário" ? "Cortar o formulário para nome, telefone e tratamento." : "Testar o envio no celular e mostrar o erro de validação.", "Oferecer o WhatsApp como alternativa ao formulário."] : ["Repetir a promessa do anúncio no topo.", "Mostrar a equipe, as unidades e como funciona a primeira consulta."] },
    ],
    sources: `GA4 · página ${pagina} · ${period}`,
  }
}

/**
 * Texto para a oferta de uma campanha (empresa sem loja): parte do tema e do custo por lead dela. É uma
 * clínica odontológica: o Código de Ética Odontológica restringe anunciar serviço gratuito, preço e forma
 * de pagamento e prometer resultado. As variações chamam para conversar ou agendar e informam o serviço.
 */
function textoDaCampanha(c: Campaign, channel: string, ajuste: string | undefined, period: string): RunOutput {
  const cpl = c.spend / (c.conversions || 1)
  const meta = metricMeta.cpl.goal ?? cpl
  const tema = temaDe(c)
  return {
    entity: c.name,
    ajuste,
    evidence: {
      dado: `${c.name}: ${c.conversions.toLocaleString("pt-BR")} leads, CPL ${brl(cpl)} e ${c.landing ? `página ${c.landing}` : "sem página declarada"}`,
      interpretacao: cpl > meta ? "Com o custo por lead acima da meta, o texto pode filtrar melhor quem clica, dizendo o tratamento e o que acontece na primeira consulta." : "Com CPL na meta, o texto pode buscar mais volume.",
    },
    sections: [
      { title: "Direção", items: [`Canal: ${channel}.`, "Tom acolhedor e informativo, sem promessa de resultado, preço ou condição de pagamento."] },
      { title: "Variações", items: ajuste ? [`Ajuste pedido: ${ajuste}.`, `"Quer saber se ${tema} é para você? Agende sua avaliação pelo WhatsApp."`] : [`"${cap(tema)}: agende sua avaliação com a nossa equipe."`, `"Dúvidas sobre ${tema}? Converse com a equipe pelo WhatsApp."`, `"Três unidades na zona oeste. Horários à noite e aos sábados."`] },
      { title: "Assuntos / ganchos", items: [`WhatsApp: "Oi! Vi que você se interessou por ${tema}. Quer agendar uma avaliação?"`, `E-mail: "Sua avaliação de ${tema} está a um clique"`] },
      { title: "Antes de publicar", items: ["Mesma mensagem no anúncio e na página.", "Sem preço, condição de pagamento, serviço gratuito ou promessa de resultado.", "Nome e número no CRO do responsável técnico.", "Um botão só: agendar avaliação."] },
    ],
    sources: `Contexto da empresa · ${c.platform} · ${period}`,
  }
}

export type RecentRun = { id: string; agent: AgentId; entity: string; query: string; when: string; summary: string }
/** `query` devolve a execução ao contexto dela: "Retomar" sem entidade cai num formulário vazio. */
const RECENT: Record<CompanyId, RecentRun[]> = {
  norte: [
    { id: "r1", agent: "creative", entity: "Prospecção | Coleção Primavera", query: "campaign=campaign-x", when: "hoje, 09:20", summary: "3 variações sugeridas para o Lookalike 1%" },
    { id: "r2", agent: "landing", entity: "Vestido Midi Linho", query: "product=mock-product-z", when: "ontem, 17:40", summary: "Frete surpresa no pagamento como hipótese principal" },
    { id: "r3", agent: "tracking", entity: "4 campanhas", query: "", when: "12 set, 11:05", summary: "Convenção de UTM proposta" },
  ],
  aurora: [
    { id: "ar1", agent: "creative", entity: "Leads | Alinhadores Invisíveis", query: "campaign=aurora-alinhadores", when: "ontem, 16:10", summary: "3 roteiros de vídeo para o conjunto Interesse ortodontia 25–45" },
    { id: "ar2", agent: "tracking", entity: "6 campanhas", query: "", when: "9 set, 10:30", summary: "Evento de clique no WhatsApp proposto para o GA4" },
  ],
}
export const recentRuns: RecentRun[] = RECENT[activeCompanyId]
/** Execuções do seed de qualquer empresa: o saldo de créditos é da conta e soma as duas (PD-057). */
export const recentRunsFor = (id: CompanyId): RecentRun[] => RECENT[id]
