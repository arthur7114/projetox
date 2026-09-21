// Seed de Agents (mock). Taxonomia = proposta da Q5 assumida até decisão (open-questions.md).
// Invocação contextual é o acesso principal (PD-018); o Hub é secundário.

export type AgentId = "creative" | "landing" | "media-plan" | "content" | "tracking"

export type AgentInput = { key: string; label: string; kind: "entity" | "text" | "select"; placeholder?: string; options?: string[]; entity?: "campaign" | "product" }

export type Agent = {
  id: AgentId
  name: string
  /** Nome curto usado nos menus contextuais (Campaign · Product · Insight): um vocabulário só. */
  shortName: string
  /** Problema que a capacidade resolve, na língua do usuário (Q5 segue sem decisão). */
  fixes: string
  tagline: string
  description: string
  usedIn: string[]
  inputs: AgentInput[]
  outputSections: string[]
}

export const agents: Agent[] = [
  { id: "creative", name: "Creative Analysis", shortName: "Creative", fixes: "Criativo saturado ou caro", tagline: "Analisa criativos de uma campanha e propõe variações.", description: "Lê os anúncios da campanha, compara com o desempenho (CTR · CPL · frequência) e sugere o que renovar.", usedIn: ["Campaign Detail", "Insight Detail"], inputs: [{ key: "campaign", label: "Campanha", kind: "entity", entity: "campaign" }, { key: "goal", label: "Objetivo", kind: "select", options: ["Reduzir CPL", "Aumentar CTR", "Escalar com ROAS ≥ meta"] }, { key: "notes", label: "Contexto adicional", kind: "text", placeholder: "Ex.: público saturado, promoção acabou…" }], outputSections: ["Análise", "Pontos fortes", "Problemas", "Recomendações", "Variações sugeridas"] },
  { id: "landing", name: "Landing Page Analysis", shortName: "Landing Page", fixes: "Página que recebe tráfego e não converte", tagline: "Avalia a página de destino: estrutura, mensagem, CTA e fricções.", description: "Cruza o funil (GA4) com a página e aponta hipóteses de melhoria, sem afirmar causa.", usedIn: ["Campaign Detail", "Product Detail", "Insight Detail"], inputs: [{ key: "product", label: "Produto / landing", kind: "entity", entity: "product" }, { key: "goal", label: "Objetivo", kind: "select", options: ["Aumentar CVR", "Reduzir abandono no checkout", "Alinhar promessa do anúncio"] }, { key: "notes", label: "Contexto adicional", kind: "text", placeholder: "Ex.: frete grátis acima de R$ 200…" }], outputSections: ["Estrutura", "Mensagem", "CTA", "Fricções", "Hipóteses de melhoria"] },
  { id: "media-plan", name: "Campaign & Media Planning", shortName: "Media Planning", fixes: "Budget mal distribuído entre plataformas", tagline: "Estrutura de campanhas e plano de mídia a partir das metas.", description: "Propõe distribuição de budget por plataforma e campanha com base em ROAS/CPL atuais e metas.", usedIn: ["Performance", "Goals"], inputs: [{ key: "budget", label: "Budget mensal", kind: "text", placeholder: "R$ 45.000" }, { key: "goal", label: "Meta principal", kind: "select", options: ["ROAS 4,0x", "CPL R$ 45", "Receita R$ 200.000"] }, { key: "notes", label: "Restrições", kind: "text", placeholder: "Ex.: manter Google ≥ 40%…" }], outputSections: ["Diagnóstico", "Distribuição proposta", "Estrutura de campanhas", "Riscos", "Próximos passos"] },
  { id: "content", name: "Copy & Communication", shortName: "Copy", fixes: "Falta de copy para anúncio, e-mail ou WhatsApp", tagline: "Copy para anúncios, e-mail e WhatsApp com a voz da marca.", description: "Gera variações de copy a partir do contexto da company e do objetivo.", usedIn: ["Product Detail", "Library"], inputs: [{ key: "product", label: "Produto", kind: "entity", entity: "product" }, { key: "channel", label: "Canal", kind: "select", options: ["Anúncio Meta", "E-mail", "WhatsApp"] }, { key: "notes", label: "Tom / oferta", kind: "text", placeholder: "Ex.: lançamento, 15% off, urgência leve…" }], outputSections: ["Direção", "Variações", "Assuntos / ganchos", "Checklist"] },
  { id: "tracking", name: "Tracking & UTM", shortName: "Tracking & UTM", fixes: "Campanha sem UTM, relação mídia × venda indisponível", tagline: "Padroniza UTMs e diagnostica lacunas de tracking.", description: "Detecta campanhas sem UTM/landing rastreável e propõe convenção de nomes.", usedIn: ["Campaign Detail", "Product Detail", "Settings › Connections"], inputs: [{ key: "campaign", label: "Campanha (opcional)", kind: "entity", entity: "campaign" }, { key: "convention", label: "Convenção", kind: "select", options: ["utm_campaign = plataforma_objetivo_nome", "utm_campaign = nome_da_campanha", "Personalizada"] }, { key: "notes", label: "Observações", kind: "text", placeholder: "Ex.: agência usa GTM…" }], outputSections: ["Diagnóstico", "Campanhas sem tracking", "Convenção proposta", "UTMs geradas", "Próximos passos"] },
]

export const findAgent = (id: string | undefined) => agents.find((a) => a.id === id)

export type RunOutput = { sections: { title: string; items: string[] }[]; evidence: { dado: string; interpretacao?: string; hipotese?: string }; sources: string }

export function runAgent(agent: Agent, inputs: Record<string, string>): RunOutput {
  const ent = inputs.campaign || inputs.product || "—"
  switch (agent.id) {
    case "creative":
      return { evidence: { dado: `${ent}: CTR 1,4% (estável) · CPM +18% · frequência 3,8 no Lookalike 1%`, interpretacao: "O clique ficou mais caro sem perder relevância; o público está vendo os mesmos criativos com frequência alta.", hipotese: "Renovar criativos no Lookalike 1% pode reduzir o CPM antes de cortar budget." }, sections: [
        { title: "Análise", items: ["Vídeo 15s A: melhor CTR (1,6%), pior CPL (R$ 100) — converte pouco após o clique.", "Carrossel B: CPL R$ 67, dentro da média da campanha.", "Frequência 3,8 no Lookalike 1% indica saturação criativa."] },
        { title: "Pontos fortes", items: ["Gancho do Vídeo 15s A prende atenção (CTR alto).", "Carrossel mostra preço e prova social."] },
        { title: "Problemas", items: ["Promessa do vídeo não aparece na landing /promo-z.", "Mesmo criativo há 21 dias no público mais caro."] },
        { title: "Recomendações", items: ["Trocar 2 criativos no Lookalike 1% esta semana.", "Alinhar a oferta do vídeo com a landing (mesmo desconto, mesmo produto)."] },
        { title: "Variações sugeridas", items: ["Vídeo 15s — 'Produto Z: entrega em 2 dias' (UGC).", "Carrossel — 3 usos do Produto Z + preço.", "Imagem estática — prova social (avaliação 4,8)."] },
      ], sources: "Meta Ads conta 1123 · 7d vs 7d anteriores · criativos ativos" }
    case "landing":
      return { evidence: { dado: `${ent}: Sessions 18.000 → Add to cart 11,7% → Checkout 2,7% → Orders 1,7%`, interpretacao: "A página converte para o carrinho; a perda está entre carrinho e checkout.", hipotese: "Frete ou meio de pagamento podem estar afastando compradores no checkout." }, sections: [
        { title: "Estrutura", items: ["Hero com produto e preço acima da dobra ✓", "Prova social só no rodapé", "Frete calculado apenas no checkout"] },
        { title: "Mensagem", items: ["Promessa do anúncio ('entrega em 2 dias') não aparece na página."] },
        { title: "CTA", items: ["'Comprar' visível; sem indicação de parcelamento."] },
        { title: "Fricções", items: ["Frete surpresa no checkout (hipótese principal)", "Cadastro obrigatório antes do pagamento"] },
        { title: "Hipóteses de melhoria", items: ["Mostrar frete estimado na página do produto.", "Checkout como convidado.", "Repetir a promessa do anúncio no hero."] },
      ], sources: "GA4 e-commerce · Shopify · 7d" }
    case "media-plan":
      return { evidence: { dado: "Spend R$ 42.000 · ROAS 4,3x · CPL R$ 50 · Google com 62% do budget previsto e ROAS 5,1x", interpretacao: "Há retorno acima da meta subutilizado em Google e custo alto concentrado na Campanha X." }, sections: [
        { title: "Diagnóstico", items: ["Meta: R$ 24k (57%) · ROAS 3,5x", "Google: R$ 18k (43%) · ROAS 5,1x"] },
        { title: "Distribuição proposta", items: ["Google 52% (+R$ 4k: Campanha Y +20%, Shopping W +10%)", "Meta 48% (−R$ 4k: Lookalike 1% −R$ 2,8k, pausar Campanha R)"] },
        { title: "Estrutura de campanhas", items: ["Meta: 1 prospecting (Advantage+) · 1 remarketing", "Google: Search Brand · Non-brand · PMax · Shopping"] },
        { title: "Riscos", items: ["Escalar Google pode elevar CPC em Non-brand.", "Meta perde volume no curto prazo."] },
        { title: "Próximos passos", items: ["Aplicar via Action Preview em 2 etapas (semana 1 e 2).", "Revisar ROAS em 7 dias."] },
      ], sources: "Meta Ads · Google Ads · metas em Goals · Set 01–19" }
    case "content":
      return { evidence: { dado: `${ent}: CVR 0,8% com sessões +30%`, interpretacao: "Muito tráfego, pouca intenção; a copy pode alinhar expectativa e oferta." }, sections: [
        { title: "Direção", items: ["Tom direto, benefício concreto, prova social cedo."] },
        { title: "Variações", items: ["'Produto W: o acessório que 1.200 clientes já levaram. Frete grátis hoje.'", "'Combina com tudo. Chega em 2 dias.'", "'Avaliado 4,8/5 — veja por quê.'"] },
        { title: "Assuntos / ganchos", items: ["E-mail: 'Você deixou o Produto W esperando'", "WhatsApp: 'Seu carrinho fecha hoje com frete grátis'"] },
        { title: "Checklist", items: ["Mesma oferta no anúncio e na página", "Preço visível", "CTA único"] },
      ], sources: "Company context · Commerce · Set 01–19" }
    default:
      return { evidence: { dado: "4 de 8 campanhas sem UTM/landing rastreável (Y · K · R · T)", interpretacao: "A relação Growth × Commerce fica indisponível para metade do spend." }, sections: [
        { title: "Diagnóstico", items: ["Campanhas Google sem utm_campaign padronizado", "Campanha R (Meta) sem landing definida"] },
        { title: "Campanhas sem tracking", items: ["Campanha Y · Google Ads", "Campanha K · Google Ads", "Campanha R · Meta Ads", "Campanha T · Google Ads"] },
        { title: "Convenção proposta", items: ["utm_source=google · utm_medium=cpc · utm_campaign=google_sales_campanha-y"] },
        { title: "UTMs geradas", items: ["?utm_source=google&utm_medium=cpc&utm_campaign=google_sales_campanha-y", "?utm_source=meta&utm_medium=paid-social&utm_campaign=meta_conversions_campanha-r"] },
        { title: "Próximos passos", items: ["Aplicar nas 4 campanhas", "Validar no GA4 em 48h"] },
      ], sources: "Meta Ads · Google Ads · GA4 · Set 01–19" }
  }
}

/** `query` devolve a execução ao contexto dela: "Retomar" sem entidade cai num formulário vazio. */
export const recentRuns = [
  { id: "r1", agent: "creative" as AgentId, entity: "Campanha X", query: "campaign=campaign-x", when: "hoje, 09:20", summary: "3 variações sugeridas para o Lookalike 1%" },
  { id: "r2", agent: "landing" as AgentId, entity: "Produto Z", query: "product=mock-product-z", when: "ontem, 17:40", summary: "Frete surpresa no checkout como hipótese principal" },
  { id: "r3", agent: "tracking" as AgentId, entity: "4 campanhas", query: "", when: "12 Set, 11:05", summary: "Convenção de UTM proposta" },
]

export const RUN_STEPS = ["Lendo contexto da company…", "Consultando dados…", "Comparando com metas…", "Preparando output…"]
