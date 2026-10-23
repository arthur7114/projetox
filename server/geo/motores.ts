// As quatro IAs do Monitor de GEO/AEO (PD-119), pela DataForSEO: a resposta que a pessoa vê no app, não a da API
// oficial (a pesquisa de 2026-10-20 mostrou que as duas quase não coincidem). Todas na fila padrão (até ~45 minutos,
// US$ 0,0012 por pergunta), no Brasil e em português:
//
//   chatgpt         AI Optimization › ChatGPT › LLM Scraper, com busca na web
//   gemini          AI Optimization › Gemini › LLM Scraper
//   google_resumo   SERP › Google orgânico com a visão geral de IA (`load_async_ai_overview`)
//   google_modo_ia  SERP › Google › Modo IA
//
// Cada uma diz o caminho do envio, o da leitura (task_get/advanced) e como tirar do resultado o texto em markdown, as
// fontes e o modelo. O idioma muda de código entre as APIs (o Modo IA e o Gemini só aceitam "pt-BR").

export const MOTORES = ["chatgpt", "gemini", "google_resumo", "google_modo_ia"] as const
export type Motor = (typeof MOTORES)[number]

/** Brasil, nos códigos de local da DataForSEO. */
export const BRASIL = 2076

export type Fonte = { url: string; titulo: string | null }
export type RespostaLida = { texto: string | null; fontes: Fonte[]; modelo: string | null; marcasDoApp: string[] }

type Definicao = {
  envio: string
  leitura: (tarefa: string) => string
  idioma: string
  /** Limite do texto da pergunta na API. */
  maximo: number
  extra?: Record<string, unknown>
  ler: (resultado: unknown[]) => RespostaLida
}

type Objeto = Record<string, unknown>
const obj = (x: unknown): Objeto => (x && typeof x === "object" ? (x as Objeto) : {})
const lista = (x: unknown): unknown[] => (Array.isArray(x) ? x : [])
const texto = (x: unknown): string | null => (typeof x === "string" && x.trim() ? x.trim() : null)

/** Fontes sem repetir a URL (o ChatGPT põe `?utm_source=chatgpt.com`, que sai). */
function fontesDe(itens: unknown[]): Fonte[] {
  const vistas = new Map<string, Fonte>()
  for (const i of itens) {
    const o = obj(i)
    const bruta = texto(o.url)
    if (!bruta || !/^https?:\/\//i.test(bruta)) continue
    let url: string
    try {
      const u = new URL(bruta)
      for (const p of [...u.searchParams.keys()]) if (p.startsWith("utm_")) u.searchParams.delete(p)
      url = u.toString()
    } catch {
      continue
    }
    if (!vistas.has(url)) vistas.set(url, { url, titulo: texto(o.title) ?? texto(o.source_name) ?? texto(o.source) })
  }
  return [...vistas.values()]
}

/** O ChatGPT e o Gemini: um resultado com `markdown`, `sources[]` e `model`; o ChatGPT traz também as marcas que o app destacou. */
function lerLlm(resultado: unknown[]): RespostaLida {
  const r = obj(resultado[0])
  const marcas = lista(r.brand_entities).map((b) => texto(obj(b).title)).filter((x): x is string => !!x)
  const fontes = fontesDe([...lista(r.sources), ...lista(r.items).flatMap((i) => lista(obj(i).sources))])
  return { texto: texto(r.markdown), fontes, modelo: texto(r.model), marcasDoApp: marcas }
}

/** O Google: o item `ai_overview` (do Modo IA ou da busca), com as referências no topo e nos elementos. */
function lerGoogle(resultado: unknown[]): RespostaLida {
  const r = obj(resultado[0])
  const visao = lista(r.items).map(obj).find((i) => i.type === "ai_overview")
  if (!visao) return { texto: null, fontes: [], modelo: null, marcasDoApp: [] }
  const elementos = lista(visao.items).map(obj)
  const md = texto(visao.markdown) ?? (elementos.map((e) => texto(e.markdown) ?? texto(e.text)).filter(Boolean).join("\n\n") || null)
  const refs = [...lista(visao.references), ...elementos.flatMap((e) => [...lista(e.references), ...lista(e.links)])]
  return { texto: md, fontes: fontesDe(refs), modelo: null, marcasDoApp: [] }
}

export const DEFINICAO: Record<Motor, Definicao> = {
  chatgpt: {
    envio: "ai_optimization/chat_gpt/llm_scraper/task_post",
    leitura: (t) => `ai_optimization/chat_gpt/llm_scraper/task_get/advanced/${t}`,
    idioma: "pt",
    maximo: 2000,
    extra: { force_web_search: true },
    ler: lerLlm,
  },
  gemini: {
    envio: "ai_optimization/gemini/llm_scraper/task_post",
    leitura: (t) => `ai_optimization/gemini/llm_scraper/task_get/advanced/${t}`,
    // A lista do Gemini só tem "Portuguese (Brazil)" (`pt-BR`); "pt" volta 40501 (conferido em 23/10).
    idioma: "pt-BR",
    maximo: 2000,
    ler: lerLlm,
  },
  google_resumo: {
    envio: "serp/google/organic/task_post",
    leitura: (t) => `serp/google/organic/task_get/advanced/${t}`,
    idioma: "pt",
    maximo: 700,
    extra: { depth: 10, load_async_ai_overview: true },
    ler: lerGoogle,
  },
  google_modo_ia: {
    envio: "serp/google/ai_mode/task_post",
    leitura: (t) => `serp/google/ai_mode/task_get/advanced/${t}`,
    idioma: "pt-BR",
    maximo: 700,
    ler: lerGoogle,
  },
}

/** A tarefa de uma pergunta numa IA, como a fila padrão recebe. `aviso` é o pingback (GET quando a tarefa termina). */
export function tarefaDe(motor: Motor, pergunta: string, tag: string, aviso: string | null): Record<string, unknown> {
  const d = DEFINICAO[motor]
  return {
    // A DataForSEO lê "%" e "+" como codificação: vão como %25 e %2B.
    keyword: pergunta.slice(0, d.maximo).replace(/%/g, "%25").replace(/\+/g, "%2B"),
    location_code: BRASIL,
    language_code: d.idioma,
    tag,
    ...(aviso ? { pingback_url: aviso } : {}),
    ...d.extra,
  }
}
