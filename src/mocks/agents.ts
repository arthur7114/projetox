// Seed de Agents (mock). Taxonomia inicial decidida: PD-039 (Q5 A) — cinco capacidades, ponto de partida.
// Invocação contextual é o acesso principal (PD-018); o Hub é secundário.

import { funnelDiagnosis, products } from "@/mocks/commerce"
import { aggregate, campaigns, PLATFORMS, type Campaign } from "@/mocks/performance"

export type AgentId = "creative" | "landing" | "media-plan" | "content" | "tracking"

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

export type Agent = {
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

export const agents: Agent[] = [
  { id: "creative", name: "Análise de criativo", shortName: "Criativo", fixes: "Criativo saturado ou caro", tagline: "Analisa criativos de uma campanha e propõe variações.", description: "Lê os anúncios da campanha, compara com o desempenho (CTR · CPL · frequência) e sugere o que renovar.", usedIn: ["Detalhe da campanha", "Detalhe do achado"], inputs: [{ key: "campaign", label: "Campanha", kind: "entity", entity: "campaign" }, { key: "goal", label: "Objetivo", kind: "select", options: ["Reduzir CPL", "Aumentar CTR", "Escalar com ROAS ≥ meta"] }, { key: "notes", label: "Contexto adicional", kind: "text", placeholder: "Ex.: público saturado, promoção acabou…" }], outputSections: ["Análise", "Pontos fortes", "Problemas", "Recomendações", "Variações sugeridas"] },
  { id: "landing", name: "Análise de página de destino", shortName: "Página de destino", fixes: "Página que recebe tráfego e não converte", tagline: "Avalia a página de destino: estrutura, mensagem, CTA e fricções.", description: "Cruza o funil (GA4) com a página e aponta hipóteses de melhoria, sem afirmar causa.", usedIn: ["Detalhe da campanha", "Detalhe do produto", "Detalhe do achado"], inputs: [{ key: "product", label: "Produto / página", kind: "entity", entity: "product" }, { key: "goal", label: "Objetivo", kind: "select", options: ["Aumentar CVR", "Reduzir abandono no pagamento", "Alinhar promessa do anúncio"] }, { key: "notes", label: "Contexto adicional", kind: "text", placeholder: "Ex.: frete grátis acima de R$ 200…" }], outputSections: ["Estrutura", "Mensagem", "CTA", "Fricções", "Hipóteses de melhoria"] },
  { id: "media-plan", name: "Plano de mídia", shortName: "Plano de mídia", fixes: "Orçamento mal distribuído entre plataformas", tagline: "Estrutura de campanhas e plano de mídia a partir das metas.", description: "Propõe distribuição de orçamento por plataforma e campanha com base em ROAS/CPL atuais e metas.", usedIn: ["Desempenho", "Metas", "Detalhe do achado"], inputs: [{ key: "budget", label: "Orçamento mensal", kind: "text", placeholder: "R$ 45.000" }, { key: "goal", label: "Meta principal", kind: "select", options: ["ROAS 4,0x", "CPL R$ 45", "Receita R$ 200.000"] }, { key: "notes", label: "Restrições", kind: "text", placeholder: "Ex.: manter Google ≥ 40%…" }], outputSections: ["Diagnóstico", "Distribuição proposta", "Estrutura de campanhas", "Riscos", "Próximos passos"] },
  { id: "content", name: "Texto e comunicação", shortName: "Texto", fixes: "Falta de texto para anúncio, e-mail ou WhatsApp", tagline: "Textos para anúncios, e-mail e WhatsApp com a voz da marca.", description: "Gera variações de texto a partir do contexto da empresa e do objetivo.", usedIn: ["Detalhe do produto", "Playbooks"], inputs: [{ key: "product", label: "Produto", kind: "entity", entity: "product" }, { key: "channel", label: "Canal", kind: "select", options: ["Anúncio Meta", "E-mail", "WhatsApp"] }, { key: "notes", label: "Tom / oferta", kind: "text", placeholder: "Ex.: lançamento, 15% off, urgência leve…" }], outputSections: ["Direção", "Variações", "Assuntos / ganchos", "Checklist"] },
  { id: "tracking", name: "Rastreamento e UTM", shortName: "Rastreamento", fixes: "Campanha sem UTM, relação mídia × venda indisponível", tagline: "Padroniza UTMs e diagnostica lacunas de rastreamento.", description: "Detecta campanhas sem UTM ou página de destino rastreável e propõe convenção de nomes.", usedIn: ["Detalhe da campanha", "Detalhe do produto", "Integrações"], inputs: [{ key: "campaign", label: "Campanha", kind: "entity", entity: "campaign", optional: true }, { key: "convention", label: "Convenção", kind: "select", options: ["utm_campaign = plataforma_objetivo_nome", "utm_campaign = nome_da_campanha", "Personalizada"] }, { key: "notes", label: "Observações", kind: "text", placeholder: "Ex.: agência usa GTM…" }], outputSections: ["Diagnóstico", "Campanhas sem rastreamento", "Convenção proposta", "UTMs geradas", "Próximos passos"] },
]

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

export type RunOutput = {
  sections: { title: string; items: string[] }[]
  evidence: { dado: string; interpretacao?: string; hipotese?: string }
  sources: string
  /** Ajuste pedido no campo de refino, ecoado no output para o pedido não sumir. */
  ajuste?: string
  /** Entidade a que este output se refere, para a tela não atribuí-lo a outra. */
  entity?: string
}

const brl = (n: number) => `R$ ${Math.round(n).toLocaleString("pt-BR")}`
const pct = (n: number, d = 1) => `${n.toFixed(d).replace(".", ",")}%`

/** Nível abaixo da campanha com pior CPL, no vocabulário da plataforma (PD-015). */
function worstLevel(c: Campaign) {
  const w = [...c.children].sort((a, b) => b.spend / (b.conversions || 1) - a.spend / (a.conversions || 1))[0]
  return { name: w.name, cpl: w.spend / (w.conversions || 1), share: Math.round((100 * w.spend) / c.spend), level: c.childLabel === "Conjuntos de anúncios" ? "conjunto de anúncios" : "grupo de anúncios" }
}

/** Output honesto quando a entidade escolhida não tem dado desta fonte. */
const noData = (what: string, sources: string): RunOutput => ({
  evidence: {
    dado: `Não há dado de ${what} para esta seleção nas fontes conectadas.`,
    interpretacao: "Sem o dado da entidade, qualquer análise aqui seria sobre outra entidade — e é isso que esta tela não faz.",
  },
  sections: [{ title: "O que fazer", items: ["Escolher uma entidade com dado no período.", "Conferir a conexão da fonte em Integrações."] }],
  sources,
})

/**
 * Output roteirizado da capacidade. **Todo número vem do seed da entidade selecionada**: antes disso
 * o agente imprimia os números da Prospecção | Coleção Primavera (ou do Vestido Midi Linho) sob qualquer entidade escolhida
 * (critique 06.1 · 2026-09-21). `goal`, `channel`, `convention` e o refino mudam o que é dito.
 */
export function runAgent(agent: Agent, inputs: Record<string, string>, period = "Set 01–19"): RunOutput {
  const ajuste = inputs.refino?.trim() || undefined
  const campaign = campaigns.find((c) => c.name === inputs.campaign)
  const product = products.find((p) => p.name === inputs.product)
  const goal = inputs.goal ?? ""
  const entity = campaign?.name ?? product?.name

  switch (agent.id) {
    case "creative": {
      if (!campaign) return noData("criativos", `Meta Ads · Google Ads · ${period}`)
      const w = worstLevel(campaign)
      const ctr = campaign.children.flatMap((l) => l.ads).reduce((a, ad) => a + ad.ctr * ad.spend, 0) / campaign.spend
      const cpl = campaign.spend / campaign.conversions
      const ads = [...campaign.children.flatMap((l) => l.ads)].sort((a, b) => b.ctr - a.ctr)
      const best = ads[0]
      const worstAd = [...ads].sort((a, b) => b.spend / (b.conversions || 1) - a.spend / (a.conversions || 1))[0]
      return {
        entity,
        ajuste,
        evidence: {
          dado: `${campaign.name} (${campaign.platform}): CPL ${brl(cpl)} · CTR ${pct(ctr, 2)} · pior ${w.level} ${w.name} com CPL ${brl(w.cpl)} e ${w.share}% do investimento`,
          interpretacao: `O custo por resultado se concentra em um ${w.level}: ${w.share}% do que foi gasto rende o pior CPL da campanha.`,
          hipotese: `Renovar os criativos de ${w.name} pode baixar o CPL antes de mexer no orçamento — a evidência aqui é de custo, não de causa.`,
        },
        sections: [
          { title: "Análise", items: [`${best.name}: melhor CTR (${pct(best.ctr, 2)}).`, `${worstAd.name}: pior CPL (${brl(worstAd.spend / (worstAd.conversions || 1))}).`, `${w.name} responde por ${w.share}% do investimento da campanha.`] },
          { title: "Pontos fortes", items: [`${best.name} prende atenção: CTR acima da média da campanha.`, `A campanha entrega ${campaign.conversions} conversões no período.`] },
          { title: "Problemas", items: [`CPL de ${w.name} é ${Math.round((100 * w.cpl) / cpl - 100)}% maior que o da campanha.`, campaign.landing ? `Conferir se a promessa do anúncio aparece em ${campaign.landing}.` : "Campanha sem página de destino declarada: a promessa do anúncio não é verificável aqui."] },
          { title: "Recomendações", items: [goal === "Aumentar CTR" ? `Testar variações do gancho de ${best.name} nos demais ${campaign.childLabel.toLowerCase()}.` : goal === "Escalar com ROAS ≥ meta" ? `Escalar onde o ROAS já paga e segurar ${w.name} até o CPL cair.` : `Trocar criativos em ${w.name}, o ${w.level} mais caro.`, "Alinhar oferta do anúncio e da página de destino."] },
          { title: "Variações sugeridas", items: ajuste ? [`Direção pedida: ${ajuste}.`, `Vídeo curto para ${w.name}.`, `Estático com prova social.`] : ["Vídeo curto com o gancho de melhor CTR.", "Carrossel com preço e prova social.", "Estático com avaliação de clientes."] },
        ],
        sources: `${campaign.platform} · ${period} · criativos ativos`,
      }
    }
    case "landing": {
      if (!product) return noData("funil da página", `GA4 e-commerce · Shopify · ${period}`)
      const f = product.funnel
      const rate = (n: number) => pct((100 * n) / f.sessions)
      // A etapa que perde é a do diagnóstico do funil (a mesma do detalhe do produto e do Perguntar à
      // IA), não sempre "carrinho → pagamento": para a Bolsa Tote Couro a queda é antes do carrinho.
      const { weakest } = funnelDiagnosis(product)
      const etapa = weakest?.key ?? "checkout"
      const perdaPagamento = f.addToCart ? Math.round(100 - (100 * f.checkout) / f.addToCart) : 0
      const naPagina = etapa === "addToCart"
      const leitura = weakest
        ? `A maior queda está em ${weakest.label.toLowerCase()}: ${weakest.pct > 0 ? "+" : ""}${Math.round(weakest.pct)}% ${weakest.basis === "anterior" ? "contra o período anterior" : "contra a média do e-commerce"}.`
        : `Nenhuma etapa cai 20% ou mais; a maior perda absoluta é entre carrinho e pagamento (${perdaPagamento}% não chegam a pagar).`
      return {
        entity,
        ajuste,
        evidence: {
          dado: `${product.name}: Sessões ${f.sessions.toLocaleString("pt-BR")} → carrinho ${rate(f.addToCart)} → pagamento ${rate(f.checkout)} → pedidos ${rate(f.orders)}`,
          interpretacao: leitura,
          hipotese: naPagina
            ? "A página do produto (preço, fotos, prova social) pode estar abaixo da expectativa criada pelo anúncio."
            : "Frete, meio de pagamento ou cadastro obrigatório podem estar afastando quem já decidiu comprar.",
        },
        sections: [
          { title: "Estrutura", items: [`Preço ${brl(product.price)} e produto acima da dobra.`, naPagina ? "Poucas fotos de uso; sem vídeo." : "Prova social só no rodapé.", "Frete calculado apenas no pagamento."] },
          { title: "Mensagem", items: ["Conferir se a promessa do anúncio se repete no topo da página."] },
          { title: "CTA", items: [naPagina ? "Botão de compra abaixo da dobra no celular." : "Comprar visível; sem indicação de parcelamento."] },
          { title: "Fricções", items: naPagina ? [`Só ${rate(f.addToCart)} das sessões chegam ao carrinho.`, "Avaliações escondidas em aba."] : [`${perdaPagamento}% de quem adiciona ao carrinho não chega a pagar.`, "Cadastro obrigatório antes do pagamento."] },
          { title: "Hipóteses de melhoria", items: ajuste ? [`Ajuste pedido: ${ajuste}.`, "Mostrar frete estimado na página.", "Pagamento sem cadastro obrigatório."] : naPagina ? ["Subir avaliações e fotos de uso para a primeira dobra.", "Repetir a promessa do anúncio no topo."] : [goal === "Reduzir abandono no pagamento" ? "Pagamento sem cadastro obrigatório e frete estimado antes de pagar." : "Mostrar frete estimado na página do produto.", "Repetir a promessa do anúncio no topo."] },
        ],
        sources: `GA4 e-commerce · Shopify · ${period}`,
      }
    }
    case "media-plan": {
      const totals = aggregate(campaigns)
      const byPlatform = PLATFORMS.map((pl) => {
        const t = aggregate(campaigns.filter((c) => c.platform === pl))
        return { pl, ...t, share: Math.round((100 * t.spend) / totals.spend) }
      })
      const best = [...byPlatform].sort((a, b) => b.roas - a.roas)[0]
      const worst = [...byPlatform].sort((a, b) => a.roas - b.roas)[0]
      const budget = Number(String(inputs.budget ?? "").replace(/[^\d]/g, "")) || totals.spend
      const shift = Math.round(budget * 0.1)
      return {
        ajuste,
        evidence: {
          dado: `Investimento ${brl(totals.spend)} · ROAS ${totals.roas.toFixed(1).replace(".", ",")}x · ` + byPlatform.map((b) => `${b.pl} ${b.share}% com ROAS ${b.roas.toFixed(1).replace(".", ",")}x`).join(" · "),
          interpretacao: `${best.pl} tem o melhor retorno (${best.roas.toFixed(1).replace(".", ",")}x) com ${best.share}% do investimento: há retorno subutilizado.`,
        },
        sections: [
          { title: "Diagnóstico", items: byPlatform.map((b) => `${b.pl}: ${brl(b.spend)} (${b.share}%) · ROAS ${b.roas.toFixed(1).replace(".", ",")}x · CPL ${brl(b.cpl)}`) },
          { title: "Distribuição proposta", items: [`Base do plano: ${brl(budget)}${inputs.budget ? " (informado por você)" : " (investimento atual)"}.`, `${best.pl}: +${brl(shift)}, onde o ROAS já supera a meta.`, `${worst.pl}: -${brl(shift)}, começando pelo pior CPL.`] },
          { title: "Estrutura de campanhas", items: ["Meta Ads: 1 de prospecção · 1 de remarketing.", "Google Ads: Pesquisa de marca · Pesquisa genérica · PMax · Shopping."] },
          { title: "Riscos", items: [`Escalar ${best.pl} pode elevar o CPC em não-marca.`, `${worst.pl} perde volume no curto prazo.`] },
          { title: "Próximos passos", items: [ajuste ? `Ajuste pedido: ${ajuste}.` : `Meta principal: ${goal || "não informada"}.`, "Revisar ROAS em 7 dias."] },
        ],
        sources: `Meta Ads · Google Ads · Metas · ${period}`,
      }
    }
    case "content": {
      if (!product) return noData("venda do produto", `Contexto da empresa · E-commerce · ${period}`)
      const cvr = (100 * product.orders / product.sessions)
      const channel = inputs.channel || "Anúncio Meta"
      return {
        entity,
        ajuste,
        evidence: {
          dado: `${product.name}: CVR ${pct(cvr, 2)} · sessões ${product.sessions.toLocaleString("pt-BR")} (${product.deltas?.sessions?.delta ?? "sem Δ"}) · preço ${brl(product.price)}`,
          interpretacao: cvr < 2 ? "Tráfego alto e conversão baixa: o texto pode alinhar expectativa e oferta." : "A conversão está saudável; o texto trabalha volume, não correção de expectativa.",
        },
        sections: [
          { title: "Direção", items: [`Canal: ${channel}.`, "Tom direto, benefício concreto, prova social cedo."] },
          { title: "Variações", items: ajuste ? [`Ajuste pedido: ${ajuste}.`, `"${product.name}: ${brl(product.price)}, chega em 2 dias."`] : [`"${product.name} por ${brl(product.price)}. Frete grátis acima de R$ 200."`, `"${product.name}: combina com tudo, chega em 2 dias."`, `"${product.name} — avaliado 4,8/5. Veja por quê."`] },
          { title: "Assuntos / ganchos", items: [`E-mail: "Você deixou o ${product.name} esperando"`, `WhatsApp: "Seu carrinho fecha hoje com frete grátis"`] },
          { title: "Checklist", items: ["Mesma oferta no anúncio e na página", "Preço visível", "CTA único"] },
        ],
        sources: `Contexto da empresa · E-commerce · ${period}`,
      }
    }
    default: {
      const gaps = campaigns.filter((c) => c.tracking === "insufficient")
      const convention = inputs.convention || "utm_campaign = plataforma_objetivo_nome"
      const scope = campaign ? [campaign] : gaps
      return {
        entity,
        ajuste,
        evidence: {
          dado: `${gaps.length} de ${campaigns.length} campanhas sem UTM ou página de destino rastreável (${gaps.map((c) => c.name).join(" · ")})`,
          interpretacao: `A relação entre mídia e venda fica indisponível para ${Math.round((100 * gaps.reduce((a, c) => a + c.spend, 0)) / aggregate(campaigns).spend)}% do investimento.`,
        },
        sections: [
          { title: "Diagnóstico", items: [campaign ? `Escopo: ${campaign.name} (${campaign.tracking === "ok" ? "rastreamento ok" : "sem rastreamento confiável"}).` : "Escopo: todas as campanhas da empresa.", "Campanhas do Google sem utm_campaign padronizado."] },
          { title: "Campanhas sem rastreamento", items: gaps.map((c) => `${c.name} · ${c.platform}`) },
          { title: "Convenção proposta", items: [convention] },
          { title: "UTMs geradas", items: scope.slice(0, 3).map((c) => `?utm_source=${c.platform === "Meta Ads" ? "meta" : "google"}&utm_medium=${c.platform === "Meta Ads" ? "paid-social" : "cpc"}&utm_campaign=${c.name.toLowerCase().replace(/\s+/g, "-")}`) },
          { title: "Próximos passos", items: [ajuste ? `Ajuste pedido: ${ajuste}.` : `Aplicar nas ${gaps.length} campanhas.`, "Validar no GA4 em 48h."] },
        ],
        sources: `Meta Ads · Google Ads · GA4 · ${period}`,
      }
    }
  }
}

/** `query` devolve a execução ao contexto dela: "Retomar" sem entidade cai num formulário vazio. */
export const recentRuns = [
  { id: "r1", agent: "creative" as AgentId, entity: "Prospecção | Coleção Primavera", query: "campaign=campaign-x", when: "hoje, 09:20", summary: "3 variações sugeridas para o Lookalike 1%" },
  { id: "r2", agent: "landing" as AgentId, entity: "Vestido Midi Linho", query: "product=mock-product-z", when: "ontem, 17:40", summary: "Frete surpresa no pagamento como hipótese principal" },
  { id: "r3", agent: "tracking" as AgentId, entity: "4 campanhas", query: "", when: "12 Set, 11:05", summary: "Convenção de UTM proposta" },
]

export const RUN_STEPS = ["Lendo contexto da empresa…", "Consultando dados…", "Comparando com metas…", "Preparando resultado…"]
