// O resultado de cada campanha pelo objetivo (requisitos do William de 20/10 › Dashboards de Criativos · PD-153). O
// tipo da campanha decide os números de destaque (performance, visitas ou videoview) e o resultado segue a meta de
// otimização do conjunto que mais investiu (`midia_entidades.objetivo` no nível conjunto: "OFFSITE_CONVERSIONS:PURCHASE",
// "CONVERSATIONS", "THRUPLAY"...). Sem objetivo reconhecido, vale o vocabulário da conta (PD-097).
//
// As chaves são as ações cruas que a Meta manda (`midia_dias.acoes`); a primeira com valor na campanha é a que conta (a
// Meta repete a mesma compra em `omni_purchase`, `purchase` e `offsite_conversion.fb_pixel_purchase`).

export type TipoDeCampanha = "performance" | "visitas" | "videoview"

export type IdDoResultado = "compra" | "carrinho" | "pagamento" | "registro" | "cadastro" | "trial" | "conversa" | "visita_perfil" | "visita_pagina" | "seguidor" | "thruplay" | "clique"

export type DefinicaoDoResultado = { id: IdDoResultado; chaves: string[]; rotulo: string; custo: string; tipo: TipoDeCampanha }

export const RESULTADOS: Record<IdDoResultado, DefinicaoDoResultado> = {
  compra: { id: "compra", chaves: ["omni_purchase", "purchase", "offsite_conversion.fb_pixel_purchase"], rotulo: "Compras", custo: "Custo por compra", tipo: "performance" },
  carrinho: { id: "carrinho", chaves: ["omni_add_to_cart", "add_to_cart", "offsite_conversion.fb_pixel_add_to_cart"], rotulo: "Carrinhos", custo: "Custo por carrinho", tipo: "performance" },
  pagamento: {
    id: "pagamento",
    chaves: ["omni_add_payment_info", "add_payment_info", "offsite_conversion.fb_pixel_add_payment_info"],
    rotulo: "Inclusões de pagamento",
    custo: "Custo por inclusão de pagamento",
    tipo: "performance",
  },
  registro: {
    id: "registro",
    chaves: ["omni_complete_registration", "complete_registration", "offsite_conversion.fb_pixel_complete_registration"],
    rotulo: "Registros",
    custo: "Custo por registro",
    tipo: "performance",
  },
  cadastro: { id: "cadastro", chaves: ["lead", "onsite_conversion.lead_grouped", "offsite_conversion.fb_pixel_lead"], rotulo: "Cadastros", custo: "Custo por cadastro", tipo: "performance" },
  trial: { id: "trial", chaves: ["start_trial_total", "omni_start_trial", "start_trial", "offsite_conversion.fb_pixel_start_trial"], rotulo: "Trials", custo: "Custo por trial", tipo: "performance" },
  conversa: { id: "conversa", chaves: ["onsite_conversion.messaging_conversation_started_7d"], rotulo: "Conversas", custo: "Custo por conversa", tipo: "performance" },
  visita_perfil: {
    id: "visita_perfil",
    chaves: ["onsite_conversion.ig_profile_visit", "instagram_profile_visit", "ig_profile_visit", "profile_visit"],
    rotulo: "Visitas ao perfil",
    custo: "Custo por visita ao perfil",
    tipo: "visitas",
  },
  visita_pagina: { id: "visita_pagina", chaves: ["landing_page_view", "omni_landing_page_view"], rotulo: "Visitas à página", custo: "Custo por visita à página", tipo: "visitas" },
  seguidor: { id: "seguidor", chaves: ["onsite_conversion.follow", "follow", "like", "page_like"], rotulo: "Seguidores", custo: "Custo por seguidor", tipo: "visitas" },
  thruplay: { id: "thruplay", chaves: ["video_thruplay"], rotulo: "ThruPlays", custo: "Custo por ThruPlay", tipo: "videoview" },
  clique: { id: "clique", chaves: ["link_click"], rotulo: "Cliques no link", custo: "Custo por clique no link", tipo: "performance" },
}

/** O resultado pela meta de otimização do conjunto (com o evento do pixel depois de ":"); nulo se não dá para saber. */
export function resultadoDoObjetivo(objetivo: string | null | undefined): IdDoResultado | null {
  if (!objetivo) return null
  const [meta, evento] = objetivo.split(":")
  if (meta.startsWith("VALUE") || evento === "PURCHASE") return "compra"
  if (evento === "ADD_TO_CART") return "carrinho"
  if (evento === "ADD_PAYMENT_INFO" || evento === "INITIATED_CHECKOUT") return "pagamento"
  if (evento === "COMPLETE_REGISTRATION") return "registro"
  if (evento === "START_TRIAL" || evento === "SUBSCRIBE") return "trial"
  if (evento && ["LEAD", "CONTACT", "SUBMIT_APPLICATION", "SCHEDULE"].includes(evento)) return "cadastro"
  if (["LEAD_GENERATION", "QUALITY_LEAD", "QUALITY_CALL"].includes(meta)) return "cadastro"
  if (meta === "CONVERSATIONS") return "conversa"
  if (meta === "PROFILE_VISIT" || meta === "VISIT_INSTAGRAM_PROFILE" || meta === "INSTAGRAM_PROFILE_VISIT") return "visita_perfil"
  if (meta === "LANDING_PAGE_VIEWS") return "visita_pagina"
  if (meta === "PAGE_LIKES" || meta === "FOLLOWERS" || meta === "INSTAGRAM_FOLLOWERS") return "seguidor"
  if (meta === "THRUPLAY" || meta === "VIDEO_VIEWS" || meta === "TWO_SECOND_CONTINUOUS_VIDEO_VIEWS") return "thruplay"
  if (meta === "LINK_CLICKS") return "clique"
  return null
}

/** Sem objetivo reconhecido: o resultado do vocabulário da conta (venda, lead ou conversa · PD-097). */
export const resultadoDoVocabulario = (v: "venda" | "lead" | "conversa"): IdDoResultado => (v === "lead" ? "cadastro" : v === "conversa" ? "conversa" : "compra")

type Acoes = Record<string, number | string | null | undefined>
const num = (x: unknown) => (typeof x === "number" ? x : Number(x)) || 0

/** A chave que conta para um resultado, numa lista de ações já somadas: a primeira da definição com valor. */
export function chaveDoResultado(def: DefinicaoDoResultado, acoes: Acoes): string {
  return def.chaves.find((k) => num(acoes[k]) > 0) ?? def.chaves[0]
}

/** Quanto de uma ação, pela chave escolhida. */
export const quantidade = (acoes: Acoes | null | undefined, chave: string) => num(acoes?.[chave])
