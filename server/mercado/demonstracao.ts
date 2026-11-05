// O Mercado da conta de demonstração (PD-231): em vez de chamar a DataForSEO, a resposta sai daqui, no mesmo formato do
// `result` de cada endpoint que server/mercado/seo.ts lê. Tudo é inventado e determinístico (o mesmo domínio ou termo
// dá sempre os mesmos números), as marcas são fictícias e nada sai da plataforma nem é cobrado. Só a empresa da semente
// (scripts/demo/semente.sql) passa por aqui.

/** A empresa da semente: o id é fixo (scripts/demo/demo.ts · semente.sql). */
export const EMPRESA_DA_DEMONSTRACAO = "b415a000-0000-4000-8000-00000000d3e0"

type Obj = Record<string, unknown>

/** Um número entre 0 e 1, sempre o mesmo para o mesmo texto (FNV-1a). */
function sorteio(texto: string): number {
  let h = 2166136261
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return ((h >>> 0) % 100_000) / 100_000
}
const entre = (chave: string, min: number, max: number) => min + (max - min) * sorteio(chave)
const inteiroEntre = (chave: string, min: number, max: number) => Math.round(entre(chave, min, max))

/** O tamanho de cada site conhecido; os outros saem do sorteio pelo nome. */
const PERFIS: Record<string, { visitas: number; palavras: number; autoridade: number; backlinks: number; dominios: number }> = {
  "brisahome.com.br": { visitas: 48_000, palavras: 3_800, autoridade: 38, backlinks: 18_400, dominios: 640 },
  "moradianordica.com.br": { visitas: 92_000, palavras: 7_100, autoridade: 46, backlinks: 41_200, dominios: 1_310 },
  "vilamadeiramoveis.com.br": { visitas: 61_000, palavras: 5_200, autoridade: 41, backlinks: 26_900, dominios: 980 },
  "estudiolinho.com.br": { visitas: 27_000, palavras: 2_400, autoridade: 33, backlinks: 9_700, dominios: 410 },
  "ninhoemoveis.com.br": { visitas: 118_000, palavras: 9_800, autoridade: 52, backlinks: 63_500, dominios: 1_870 },
}

const limpo = (alvo: string) =>
  alvo
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .replace(/^www\./, "")
    .split(/[/?#]/)[0]

function perfil(alvo: string) {
  const d = limpo(alvo)
  const p = PERFIS[d]
  if (p) return p
  const visitas = inteiroEntre(`${d}:v`, 6_000, 80_000)
  return { visitas, palavras: Math.round(visitas / entre(`${d}:p`, 9, 16)), autoridade: inteiroEntre(`${d}:a`, 18, 48), backlinks: inteiroEntre(`${d}:b`, 2_000, 30_000), dominios: inteiroEntre(`${d}:r`, 90, 900) }
}

/** As palavras do setor (casa e decoração), com o volume mensal e a página da loja que responde. */
const PALAVRAS: [string, number, string][] = [
  ["sofá retrátil", 74_000, "/sofas/retratil"],
  ["sofá", 246_000, "/sofas"],
  ["poltrona decorativa", 40_500, "/poltronas"],
  ["mesa de jantar", 90_500, "/mesas/jantar"],
  ["decoração de sala pequena", 33_100, "/blog/decoracao-sala-pequena"],
  ["luminária de chão", 27_100, "/iluminacao/chao"],
  ["tapete para sala", 49_500, "/tapetes/sala"],
  ["aparador para sala", 18_100, "/aparadores"],
  ["cadeira de jantar", 33_100, "/cadeiras/jantar"],
  ["estante para sala", 22_200, "/estantes"],
  ["cama box casal", 60_500, "/camas/box-casal"],
  ["rack para sala", 49_500, "/racks"],
  ["mesa de centro", 40_500, "/mesas/centro"],
  ["sofá 3 lugares", 27_100, "/sofas/3-lugares"],
  ["sofá cama", 60_500, "/sofas/cama"],
  ["almofadas decorativas", 14_800, "/almofadas"],
  ["espelho para sala", 12_100, "/espelhos"],
  ["painel para tv", 33_100, "/paineis"],
  ["cabeceira de cama", 22_200, "/cabeceiras"],
  ["móveis de madeira", 9_900, "/madeira"],
  ["decoração escandinava", 6_600, "/blog/estilo-escandinavo"],
  ["sofá de linho", 3_600, "/sofas/linho"],
  ["mesa de jantar redonda", 18_100, "/mesas/jantar-redonda"],
  ["poltrona para quarto", 8_100, "/poltronas/quarto"],
  ["como decorar sala", 12_100, "/blog/como-decorar-sala"],
  ["loja de móveis online", 8_100, "/"],
  ["móveis planejados", 74_000, "/blog/planejados-ou-soltos"],
  ["cortina para sala", 33_100, "/cortinas"],
  ["luminária pendente", 22_200, "/iluminacao/pendente"],
  ["banqueta alta", 18_100, "/banquetas"],
]

/** Os outros sites que aparecem no Google e nos backlinks (todos inventados). */
const OUTROS_SITES = ["revistacasaviva.com.br", "decorandoacasa.com.br", "blogdamoradia.com.br", "guiadoape.com.br", "arquiteturaemcasa.com.br", "mundodecor.com.br", "casaeconforto.com.br", "inspiracaodeinteriores.com.br"]
const CONCORRENTES = ["moradianordica.com.br", "vilamadeiramoveis.com.br", "estudiolinho.com.br", "ninhoemoveis.com.br"]
const INTENCOES = ["commercial", "transactional", "informational", "navigational"]

const MESES_PT = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]

/** Os últimos `n` meses (o mais antigo primeiro), com a sazonalidade do setor (Black Friday e Natal fortes). */
function meses(n: number): { ano: number; mes: number; peso: number }[] {
  const hoje = new Date()
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth() - (n - 1 - i), 1))
    const m = d.getUTCMonth() + 1
    const peso = m === 11 ? 1.35 : m === 12 ? 1.2 : m === 1 ? 0.82 : m === 5 ? 1.08 : 1
    return { ano: d.getUTCFullYear(), mes: m, peso }
  })
}

function palavra(termo: string, volume: number): Obj {
  const t = termo.toLowerCase()
  return {
    keyword: t,
    keyword_info: {
      search_volume: volume,
      cpc: Math.round(entre(`${t}:cpc`, 0.25, 1.9) * 100) / 100,
      competition: Math.round(entre(`${t}:comp`, 0.3, 0.95) * 100) / 100,
      monthly_searches: meses(12).map((m) => ({ year: m.ano, month: m.mes, search_volume: Math.round(volume * m.peso * entre(`${t}:${m.mes}`, 0.88, 1.12)) })),
    },
    keyword_properties: { keyword_difficulty: inteiroEntre(`${t}:kd`, 18, 72) },
    search_intent_info: { main_intent: /^(como|o que|qual|quanto)|blog|decoração de|decorar/.test(t) ? "informational" : INTENCOES[inteiroEntre(`${t}:int`, 0, 1)] },
  }
}

const volumeDe = (termo: string) => PALAVRAS.find(([p]) => p === termo.toLowerCase())?.[1] ?? inteiroEntre(`${termo}:vol`, 880, 22_000)

/** Faixas de posição do bloco de métricas (pos_1 … pos_91_100) para um total de palavras. */
function posicoes(total: number, chave: string): Obj {
  const partes = { pos_1: 0.03, pos_2_3: 0.06, pos_4_10: 0.17, pos_11_20: 0.16, pos_21_30: 0.12, pos_31_40: 0.1, pos_41_50: 0.09, pos_51_60: 0.07, pos_61_70: 0.06, pos_71_80: 0.05, pos_81_90: 0.05, pos_91_100: 0.04 }
  return Object.fromEntries(Object.entries(partes).map(([k, p]) => [k, Math.round(total * p * entre(`${chave}:${k}`, 0.85, 1.15))]))
}

function rankeadas(alvo: string, limite: number): Obj {
  const d = limpo(alvo)
  const site = d.includes(".") ? d : "brisahome.com.br"
  const pagina = alvo.includes("/") && !/^https?:\/\/[^/]+\/?$/.test(alvo) ? alvo : null
  const lista = PALAVRAS.map(([p, vol, url]) => {
    const pos = Math.max(1, Math.round(entre(`${d}:${p}:pos`, 1, 38)))
    const ctr = pos <= 3 ? 0.18 : pos <= 10 ? 0.05 : 0.008
    return {
      keyword_data: palavra(p, vol),
      ranked_serp_element: {
        serp_item: {
          url: pagina ?? `https://${site}${url}`,
          rank_group: pos,
          etv: Math.round(vol * ctr),
          rank_changes: { previous_rank_absolute: Math.max(1, pos + inteiroEntre(`${d}:${p}:mov`, -4, 6)), is_new: sorteio(`${d}:${p}:novo`) > 0.9 },
        },
      },
    }
  })
    .sort((a, b) => Number((b.ranked_serp_element.serp_item as Obj).etv) - Number((a.ranked_serp_element.serp_item as Obj).etv))
    .slice(0, pagina ? Math.min(limite, 12) : limite)
  return { total_count: pagina ? lista.length : perfil(site).palavras, items: lista }
}

function paginasRelevantes(alvo: string, limite: number): Obj {
  const d = limpo(alvo)
  const p = perfil(d)
  const urls = ["/", ...PALAVRAS.map(([, , u]) => u)].filter((u, i, a) => a.indexOf(u) === i).slice(0, limite)
  return {
    items: urls.map((u, i) => {
      const parte = i === 0 ? 0.22 : 0.6 / (i + 1.5)
      return { page_address: `https://${d}${u}`, metrics: { organic: { etv: Math.round(p.visitas * parte * entre(`${d}${u}`, 0.8, 1.2)), count: Math.max(3, Math.round(p.palavras * parte * 0.4)), ...posicoes(Math.round(p.palavras * parte * 0.4), `${d}${u}`) } } }
    }),
  }
}

/** O ponto de cada período do Google Trends (0–100), com a sazonalidade do setor e uma tendência por termo. */
function tendencias(termos: string[], intervalo: string): Obj {
  const hoje = new Date()
  const passos = intervalo === "past_30_days" ? 30 : intervalo === "past_90_days" ? 90 : intervalo === "past_5_years" ? 60 : 52
  const dias = intervalo === "past_30_days" || intervalo === "past_90_days" ? 1 : intervalo === "past_5_years" ? 30 : 7
  const base = termos.map((t) => Math.min(90, Math.max(18, Math.round(Math.log10(volumeDe(t)) * 17 - 40))))
  const data = Array.from({ length: passos }, (_, i) => {
    const d = new Date(hoje.getTime() - (passos - i) * dias * 86_400_000)
    const m = d.getUTCMonth() + 1
    const saz = m === 11 ? 1.3 : m === 12 ? 1.15 : m === 1 ? 0.85 : 1
    return {
      date_from: d.toISOString().slice(0, 10),
      values: termos.map((t, k) => Math.max(1, Math.min(100, Math.round(base[k] * saz * (1 + (i / passos) * entre(`${t}:tend`, -0.15, 0.35)) * entre(`${t}:${i}`, 0.88, 1.12))))),
    }
  })
  // O maior ponto vira 100, como no Google Trends.
  const maior = Math.max(...data.flatMap((p) => p.values))
  return { items: [{ type: "google_trends_graph", data: data.map((p) => ({ ...p, values: p.values.map((v) => Math.max(1, Math.round((v / maior) * 100))) })) }] }
}

const SUFIXOS: Record<string, string[]> = {
  sugestoes: ["barato", "em promoção", "cinza", "bege", "moderno", "retrátil e reclinável", "3 lugares", "pequeno", "grande", "de madeira", "branco", "preto", "com entrega rápida", "na black friday", "premium"],
  perguntas: ["como escolher {t}", "qual o melhor {t}", "onde comprar {t}", "{t} vale a pena", "quanto custa {t}", "como limpar {t}", "qual tamanho de {t}", "o que combina com {t}"],
  preposicoes: ["{t} para sala pequena", "{t} com chaise", "{t} de madeira maciça", "{t} sem braço", "{t} para apartamento", "{t} em linho", "{t} com pés de madeira", "{t} na promoção"],
  comparacoes: ["{t} ou poltrona", "{t} vs sofá cama", "{t} x sofá de canto", "melhor que {t}", "{t} ou mesa redonda", "{t} versus modulado"],
}

function ideias(termo: string, tipo: string, limite: number): Obj[] {
  const t = termo.toLowerCase()
  const modelos = tipo === "sugestoes" ? SUFIXOS.sugestoes.map((s) => `${t} ${s}`) : (SUFIXOS[tipo] ?? []).map((m) => m.replace("{t}", t))
  const vol = volumeDe(t)
  return modelos.slice(0, limite).map((p) => palavra(p, Math.round(vol * entre(`${p}:fr`, 0.02, 0.18))))
}

/** A resposta (o `result` da tarefa) para um endpoint, no formato que server/mercado/seo.ts lê. */
export function respostaDaDemonstracao(endpoint: string, tarefa: Obj): Obj[] {
  const alvo = String(tarefa.target ?? tarefa.keyword ?? (Array.isArray(tarefa.keywords) ? tarefa.keywords[0] : "") ?? "")
  const limite = Number(tarefa.limit ?? 20)
  const d = limpo(alvo)
  const p = perfil(d)
  switch (endpoint) {
    case "dataforseo_labs/google/domain_rank_overview/live":
      return [{ items: [{ metrics: { organic: { etv: p.visitas, count: p.palavras, is_new: Math.round(p.palavras * 0.06), estimated_paid_traffic_cost: Math.round(p.visitas * 0.42), ...posicoes(p.palavras, d) }, paid: { etv: Math.round(p.visitas * 0.18), count: Math.round(p.palavras * 0.05) } } }] }]
    case "dataforseo_labs/google/historical_rank_overview/live":
      return [{ items: meses(12).map((m, i) => ({ year: m.ano, month: m.mes, metrics: { organic: { etv: Math.round(p.visitas * m.peso * (0.72 + 0.28 * (i / 11)) * entre(`${d}:${m.mes}`, 0.94, 1.06)), count: Math.round(p.palavras * (0.8 + 0.2 * (i / 11))), ...posicoes(Math.round(p.palavras * (0.8 + 0.2 * (i / 11))), `${d}:${i}`) }, paid: { etv: Math.round(p.visitas * 0.18 * m.peso) } } })) }]
    case "backlinks/summary/live":
      return [{ rank: p.autoridade, backlinks: p.backlinks, referring_domains: p.dominios, referring_links_attributes: { nofollow: Math.round(p.backlinks * 0.27) } }]
    case "backlinks/history/live":
      return [{ items: meses(12).map((m, i) => ({ date: `${m.ano}-${String(m.mes).padStart(2, "0")}-01T00:00:00+00:00`, backlinks: Math.round(p.backlinks * (0.78 + 0.22 * (i / 11))), rank: Math.max(1, p.autoridade - (i < 6 ? 2 : 0)), referring_domains: Math.round(p.dominios * (0.8 + 0.2 * (i / 11))), new_backlinks: inteiroEntre(`${d}:n${i}`, 120, 900), lost_backlinks: inteiroEntre(`${d}:l${i}`, 40, 400) })) }]
    case "dataforseo_labs/google/relevant_pages/live":
      return [paginasRelevantes(alvo, limite)]
    case "dataforseo_labs/google/ranked_keywords/live":
      return [rankeadas(alvo, limite)]
    case "backlinks/bulk_backlinks/live":
      return [{ items: ((tarefa.targets as string[]) ?? []).map((u) => ({ target: u, backlinks: inteiroEntre(`${u}:bl`, 12, 1_800) })) }]
    case "dataforseo_labs/google/competitors_domain/live":
      return [{ items: [...CONCORRENTES, "brisahome.com.br", ...OUTROS_SITES].filter((x) => x !== d).slice(0, limite).map((x) => ({ domain: x, intersections: inteiroEntre(`${d}:${x}:i`, 120, 2_400), avg_position: Math.round(entre(`${d}:${x}:ap`, 6, 28) * 10) / 10, full_domain_metrics: { organic: { etv: perfil(x).visitas, count: perfil(x).palavras } } })) }]
    case "dataforseo_labs/google/keyword_overview/live":
      return [{ items: ((tarefa.keywords as string[]) ?? []).map((k) => palavra(k, volumeDe(k))) }]
    case "serp/google/organic/live/advanced": {
      const sites = [...CONCORRENTES, "brisahome.com.br", ...OUTROS_SITES].sort((a, b) => sorteio(`${alvo}:${a}`) - sorteio(`${alvo}:${b}`))
      return [{ items: sites.slice(0, 10).map((s, i) => ({ type: "organic", rank_group: i + 1, domain: s, url: `https://${s}/${alvo.replace(/\s+/g, "-")}`, title: `${alvo.charAt(0).toUpperCase()}${alvo.slice(1)}: ${OUTROS_SITES.includes(s) ? "guia completo e ideias" : "compre online com entrega rápida"}` })) }]
    }
    case "dataforseo_labs/google/keyword_suggestions/live": {
      const filtro = JSON.stringify(tarefa.filters ?? "")
      const tipo = filtro.includes("como") ? "perguntas" : filtro.includes("perto de") ? "preposicoes" : filtro.includes("versus") ? "comparacoes" : "sugestoes"
      return [{ items: ideias(alvo, tipo, Math.min(limite, 40)) }]
    }
    case "dataforseo_labs/google/related_keywords/live":
      return [{ items: PALAVRAS.filter(([k]) => k !== alvo.toLowerCase()).slice(0, 25).map(([k, v]) => ({ keyword_data: palavra(k, v) })) }]
    case "content_analysis/search/live":
      return [{ items: Array.from({ length: 14 }, (_, i) => {
        const s = OUTROS_SITES[i % OUTROS_SITES.length]
        const titulos = ["Guia completo", "10 ideias", "Como escolher", "Tendências de 2026", "O que ninguém conta sobre", "Antes e depois:", "Erros comuns com"]
        const dia = new Date(Date.now() - inteiroEntre(`${alvo}:${i}:d`, 5, 200) * 86_400_000).toISOString().slice(0, 10)
        return { url: `https://${s}/${alvo.replace(/\s+/g, "-")}-${i + 1}`, main_domain: s, domain_rank: inteiroEntre(`${s}:r`, 22, 61), content_info: { main_title: `${titulos[i % titulos.length]} ${alvo}`, date_published: dia }, social_metrics: [{ like_count: inteiroEntre(`${alvo}:${i}:l`, 12, 2_400) }] }
      }) }]
    case "backlinks/backlinks/live":
      return [{ items: Array.from({ length: 40 }, (_, i) => {
        const s = i < OUTROS_SITES.length ? OUTROS_SITES[i] : `${["portal", "blog", "guia", "revista", "casa"][i % 5]}${["decor", "lar", "morar", "interiores", "estilo"][Math.floor(i / 5) % 5]}${i}.com.br`
        const visto = new Date(Date.now() - inteiroEntre(`${d}:${i}:v`, 3, 330) * 86_400_000).toISOString().slice(0, 10)
        return { url_from: `https://${s}/${PALAVRAS[i % PALAVRAS.length][2].replace(/^\//, "") || "inicio"}`, page_from_title: `${PALAVRAS[i % PALAVRAS.length][0]}: as melhores lojas`, url_to: `https://${d}${PALAVRAS[(i * 3) % PALAVRAS.length][2]}`, anchor: i % 4 === 0 ? d : PALAVRAS[(i * 3) % PALAVRAS.length][0], dofollow: i % 5 !== 0, domain_from_rank: Math.max(5, 64 - i), page_from_rank: Math.max(1, 40 - i), first_seen: `${visto} 10:00:00 +00:00` }
      }) }]
    case "backlinks/domain_intersection/live": {
      const alvos = Object.keys((tarefa.targets as Obj) ?? {})
      return [{ items: Array.from({ length: 24 }, (_, i) => {
        const s = i < OUTROS_SITES.length ? OUTROS_SITES[i] : `${["portal", "blog", "guia", "revista"][i % 4]}${["decor", "lar", "morar", "estilo"][Math.floor(i / 4) % 4]}${i}.com.br`
        const rank = Math.max(8, 58 - i * 2)
        const de = alvos.filter((k, j) => j === 0 || sorteio(`${s}:${k}`) > 0.45)
        return { domain_intersection: Object.fromEntries(de.map((k) => [k, { target: s, rank }])) }
      }) }]
    }
    case "backlinks/bulk_ranks/live":
      return [{ items: ((tarefa.targets as string[]) ?? []).map((t) => ({ target: t, rank: perfil(t).autoridade })) }]
    case "keywords_data/google_trends/explore/live": {
      const termos = ((tarefa.keywords as string[]) ?? []).map(String)
      const tipos = (tarefa.item_types as string[]) ?? []
      if (tipos.includes("google_trends_queries_list")) {
        const t = termos[0] ?? ""
        return [{ items: [{ type: "google_trends_queries_list", data: {
          top: [...SUFIXOS.sugestoes.slice(0, 8).map((s) => `${t} ${s}`), `${t} brisa home`].map((q, i) => ({ query: q, value: Math.max(5, 100 - i * 11) })),
          rising: [`${t} black friday`, `${t} 2026`, `${t} tendência`, `${t} minimalista`, `${t} em linho`].map((q, i) => ({ query: q, value: i === 0 ? 5_000 : 450 - i * 80 })),
        } }] }]
      }
      if (tipos.includes("google_trends_topics_list")) {
        return [{ items: [{ type: "google_trends_topics_list", data: {
          top: [["Sofá", "Móvel"], ["Decoração de interiores", "Assunto"], ["Sala de estar", "Cômodo"], ["Black Friday", "Evento"], ["Linho", "Tecido"], ["Madeira", "Material"]].map(([title, type], i) => ({ topic_title: title, topic_type: type, value: 100 - i * 14 })),
          rising: [["Estilo japandi", "Assunto"], ["Black Friday", "Evento"], ["Madeira de reflorestamento", "Material"]].map(([title, type], i) => ({ topic_title: title, topic_type: type, value: 300 - i * 90 })),
        } }] }]
      }
      return [tendencias(termos, String(tarefa.time_range ?? "past_12_months"))]
    }
    case "serp/google/news/live/advanced":
      return [{ items: Array.from({ length: 6 }, (_, i) => ({ type: "news_search", title: [`Vendas de móveis on-line crescem antes da Black Friday`, `O que muda no ${alvo} em 2026`, `Pesquisa mostra interesse maior por ${alvo}`, `Lojas de decoração apostam em entrega rápida`, `Tendências de decoração para o verão`, `Como o frete grátis mudou a compra de móveis`][i], url: `https://${OUTROS_SITES[i % OUTROS_SITES.length]}/noticias/${i + 1}`, domain: OUTROS_SITES[i % OUTROS_SITES.length], timestamp: new Date(Date.now() - (i + 1) * 86_400_000 * 2).toISOString(), snippet: `Levantamento de ${MESES_PT[new Date().getUTCMonth()]} aponta mudança no comportamento de quem compra para a casa.` })) }]
    default:
      return []
  }
}
