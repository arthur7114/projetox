import type { Mercado, Quem } from "./consulta.js"

// Auditoria do site (PD-113), como a do Ubersuggest: a DataForSEO On-Page rastreia até 100 páginas na fila (leva de
// minutos a uma hora) e o Lighthouse mede a velocidade da página inicial no celular e no computador. A tela mostra a
// nota, as páginas lidas, os problemas por gravidade (com o que fazer) e as páginas com problema.

type Obj = Record<string, unknown>
const obj = (x: unknown): Obj => (x && typeof x === "object" ? (x as Obj) : {})
const lista = (x: unknown): Obj[] => (Array.isArray(x) ? (x as Obj[]) : [])
const num = (x: unknown): number | null => (typeof x === "number" && Number.isFinite(x) ? x : null)

export type Gravidade = "critico" | "aviso" | "aviso_leve"

/** Os problemas que a tela explica, com a gravidade do Ubersuggest (crítico · aviso · recomendação). */
export const PROBLEMAS: Record<string, { rotulo: string; gravidade: Gravidade; como: string }> = {
  is_4xx_code: { rotulo: "Páginas com erro 4xx", gravidade: "critico", como: "Corrija ou redirecione os endereços que não existem mais." },
  is_5xx_code: { rotulo: "Páginas com erro 5xx", gravidade: "critico", como: "O servidor falhou ao abrir a página: confira com quem cuida da hospedagem." },
  is_broken: { rotulo: "Páginas quebradas", gravidade: "critico", como: "Tire os links para essas páginas ou faça elas voltarem a abrir." },
  no_title: { rotulo: "Páginas sem título", gravidade: "critico", como: "Escreva um título único, com a palavra-chave, em cada página." },
  duplicate_title_tag: { rotulo: "Títulos duplicados", gravidade: "aviso", como: "Cada página precisa de um título próprio." },
  no_description: { rotulo: "Páginas sem meta descrição", gravidade: "aviso", como: "Escreva uma descrição de até 160 caracteres que convide ao clique." },
  duplicate_meta_tags: { rotulo: "Meta tags duplicadas", gravidade: "aviso", como: "Deixe uma só de cada tipo por página." },
  no_h1_tag: { rotulo: "Páginas sem H1", gravidade: "aviso", como: "Dê a cada página um título principal (H1) com o assunto dela." },
  title_too_long: { rotulo: "Títulos longos demais", gravidade: "aviso_leve", como: "Até uns 60 caracteres, para o Google não cortar." },
  title_too_short: { rotulo: "Títulos curtos demais", gravidade: "aviso_leve", como: "Use o título para dizer o assunto e a palavra-chave." },
  low_content_rate: { rotulo: "Pouco texto na página", gravidade: "aviso_leve", como: "Páginas com pouco conteúdo tendem a ranquear pior." },
  no_image_alt: { rotulo: "Imagens sem texto alternativo", gravidade: "aviso_leve", como: "Descreva as imagens no atributo alt (ajuda o Google e a acessibilidade)." },
  is_http: { rotulo: "Páginas sem HTTPS", gravidade: "critico", como: "Redirecione tudo para https." },
  https_to_http_links: { rotulo: "Links de HTTPS para HTTP", gravidade: "aviso", como: "Troque os links para a versão https." },
  redirect_chain: { rotulo: "Cadeias de redirecionamento", gravidade: "aviso", como: "Aponte o link direto para o endereço final." },
  has_links_to_redirects: { rotulo: "Links para redirecionamentos", gravidade: "aviso_leve", como: "Atualize os links para o endereço final." },
  canonical_to_broken: { rotulo: "Canônica apontando para página quebrada", gravidade: "critico", como: "A canônica precisa apontar para uma página que abre." },
  canonical_to_redirect: { rotulo: "Canônica apontando para redirecionamento", gravidade: "aviso", como: "Aponte a canônica para o endereço final." },
  high_loading_time: { rotulo: "Páginas lentas", gravidade: "aviso", como: "Imagens menores e menos scripts encurtam o carregamento." },
  has_render_blocking_resources: { rotulo: "Recursos que travam o carregamento", gravidade: "aviso_leve", como: "Adie scripts e estilos que não são do primeiro quadro." },
  is_orphan_page: { rotulo: "Páginas órfãs (sem link interno)", gravidade: "aviso_leve", como: "Ligue a página a partir de outra do site." },
  no_favicon: { rotulo: "Sem favicon", gravidade: "aviso_leve", como: "Ponha o ícone do site." },
  large_page_size: { rotulo: "Páginas pesadas", gravidade: "aviso_leve", como: "Reduza o tamanho do HTML e das imagens." },
}

/** A velocidade como o Ubersuggest mostra: a nota e as três medidas (carregamento em s, interatividade em ms, estabilidade). */
export type Velocidade = { nota: number | null; carregamento: number | null; interatividade: number | null; estabilidade: number | null }

export type ResumoDaAuditoria = {
  nota: number | null
  paginas: number
  /** Validadas · com redirecionamento · quebradas · bloqueadas (não indexáveis). */
  status: { validas: number; redirecionadas: number; quebradas: number; bloqueadas: number }
  /** Todos os problemas conhecidos; `quantas` 0 = verificação aprovada. */
  problemas: { id: string; rotulo: string; gravidade: Gravidade; como: string; quantas: number }[]
  velocidade: { celular: Velocidade | null; computador: Velocidade | null }
  sitemap: boolean | null
  robots: boolean | null
  https: boolean | null
}

export type PaginaDaAuditoria = { url: string; status: number | null; nota: number | null; problemas: string[] }

/** Começa a auditoria: a tarefa na fila da DataForSEO. Devolve o id da tarefa. */
export async function comecarAuditoria(m: Mercado, quem: Quem, dominio: string): Promise<string> {
  const r = await m.seoSemCache("on_page/task_post", [{ target: dominio, max_crawl_pages: 100, load_resources: false, enable_javascript: false, store_raw_html: false, tag: "mercado" }], quem)
  if (!r.id) throw new Error("tarefa sem id")
  return r.id
}

/** Lê a tarefa: nulo enquanto roda; o resumo e as páginas com problema quando termina. */
export async function lerAuditoria(m: Mercado, quem: Quem, tarefa: string, dominio: string): Promise<{ resumo: ResumoDaAuditoria; paginas: PaginaDaAuditoria[] } | null> {
  const s = obj((await m.seoSemCache(`on_page/summary/${tarefa}`, null, quem)).resultado[0])
  if (s.crawl_progress !== "finished") return null
  const pm = obj(s.page_metrics)
  const checks = obj(pm.checks)
  const di = obj(s.domain_info)
  const dc = obj(di.checks)
  const problemas = Object.entries(PROBLEMAS)
    .map(([id, p]) => ({ id, ...p, quantas: num(checks[id]) ?? 0 }))
    .sort((a, b) => ["critico", "aviso", "aviso_leve"].indexOf(a.gravidade) - ["critico", "aviso", "aviso_leve"].indexOf(b.gravidade) || b.quantas - a.quantas)
  const [pags, celular, computador] = await Promise.all([
    m.seoSemCache("on_page/pages", [{ id: tarefa, limit: 100, filters: [["resource_type", "=", "html"]], order_by: ["onpage_score,asc"] }], quem),
    velocidade(m, quem, dominio, true),
    velocidade(m, quem, dominio, false),
  ])
  const paginas = lista(obj(pags.resultado[0]).items)
    .map((p) => {
      const c = obj(p.checks)
      return {
        url: String(p.url ?? ""),
        status: num(p.status_code),
        nota: num(p.onpage_score) === null ? null : Math.round(num(p.onpage_score)!),
        problemas: Object.keys(PROBLEMAS).filter((k) => c[k] === true),
      }
    })
    .filter((p) => p.url && p.problemas.length)
  return {
    resumo: {
      nota: num(pm.onpage_score) === null ? null : Math.round(num(pm.onpage_score)!),
      paginas: num(obj(s.crawl_status).pages_crawled) ?? 0,
      status: (() => {
        const total = num(obj(s.crawl_status).pages_crawled) ?? 0
        const redirecionadas = num(checks.is_redirect) ?? 0
        const quebradas = (num(checks.is_broken) ?? 0) + (num(checks.is_5xx_code) ?? 0)
        const bloqueadas = num(pm.non_indexable) ?? 0
        return { validas: Math.max(0, total - redirecionadas - quebradas - bloqueadas), redirecionadas, quebradas, bloqueadas }
      })(),
      problemas,
      velocidade: { celular, computador },
      sitemap: typeof dc.sitemap === "boolean" ? dc.sitemap : null,
      robots: typeof dc.robots_txt === "boolean" ? dc.robots_txt : null,
      https: typeof dc.ssl === "boolean" ? dc.ssl : null,
    },
    paginas,
  }
}

/** A velocidade da página inicial pelo Lighthouse: a nota (0–100) e as três medidas do Ubersuggest. */
async function velocidade(m: Mercado, quem: Quem, dominio: string, celular: boolean): Promise<Velocidade | null> {
  try {
    const r = await m.seo("on_page/lighthouse/live/json", { url: `https://${dominio}/`, for_mobile: celular, categories: ["performance"] }, 7, quem)
    const l = obj(r[0])
    const nota = num(obj(obj(l.categories).performance).score)
    const medida = (id: string) => num(obj(obj(l.audits)[id]).numericValue)
    const lcp = medida("largest-contentful-paint")
    const cls = medida("cumulative-layout-shift")
    return {
      nota: nota === null ? null : Math.round(nota * 100),
      carregamento: lcp === null ? null : Math.round(lcp / 10) / 100,
      interatividade: medida("interaction-to-next-paint") ?? medida("total-blocking-time"),
      estabilidade: cls === null ? null : Math.round(cls * 100) / 100,
    }
  } catch {
    return null
  }
}
