// SearchAPI de mentira para o teste de ponta a ponta (PD-190 a PD-192): as bibliotecas de anúncios que a busca das contas
// e a coleta leem, com respostas fixas no formato da documentação (searchapi.io/docs, conferida em 21/10). O cenário é o
// do concorrente do roteiro (Concorrente E2e, concorrente-e2e.com.br):
//   - a marca anuncia por uma página com outro nome (Verão Store), que só aparece pela busca do domínio;
//   - a busca pelo nome traz uma página estrangeira de mesmo nome (criador, sem anúncio no Brasil), uma brasileira de nome
//     parecido com 3 anúncios e outras parecidas sem anúncio;
//   - o link colado é o da página do fundador na Biblioteca (view_all_page_id), com 5 anúncios no Brasil;
//   - o Google falha na primeira busca (o roteiro confere o Tentar de novo) e responde na segunda;
//   - o LinkedIn não tem anúncio.
// GET /searchapi/registro devolve as chamadas (engine e parâmetros), para o roteiro contar.

const CHAVE = "searchapi-de-teste"
const IMG = "https://127.0.0.1:54322/meta/imagens"
const DOMINIO = "concorrente-e2e.com.br"
const registro = []
let falhasDoGoogle = 1

const json = (res, status, corpo) => {
  res.writeHead(status, { "content-type": "application/json" })
  res.end(JSON.stringify(corpo))
}

/** As páginas da Meta do cenário: id → dados, anúncios ativos no Brasil e a arte dos anúncios. */
const PAGINAS = {
  "1110001": { nome: "Verão Store", alias: "veraostore", ig: "veraostore", categoria: "Clothing (Brand)", curtidas: 12840, foto: `${IMG}/111-a4.png`, noBrasil: 4, arte: "111-a4" },
  "2220010": { nome: "Concorrente E2E", alias: "concorrentee2e.creator", ig: "concorrente.e2e", categoria: "Digital creator", curtidas: 42839, foto: `${IMG}/111-a1.png`, noBrasil: 0 },
  "2220011": { nome: "Concorrente E2e Brasil", alias: "concorrentee2ebr", ig: "concorrentee2ebr", categoria: "Brand", curtidas: 800, foto: null, noBrasil: 3, arte: "333-a1" },
  "2220012": { nome: "Concorrente E2e Rádio", alias: "radioconcorrente", ig: null, categoria: "Radio Station", curtidas: 1750, foto: null, noBrasil: 0 },
  "2220013": { nome: "Concorrente E2e World", alias: "concorrentee2eworld", ig: null, categoria: "Visual Arts", curtidas: 3832, foto: null, noBrasil: 0 },
  "2220099": { nome: "Marcelo, fundador do Concorrente", alias: "marcelofundador", ig: "marcelo.fundador", categoria: "Public figure", curtidas: 5120, foto: `${IMG}/333-a1.png`, noBrasil: 5, arte: "333-a1" },
}
const doNome = ["2220010", "2220011", "2220012", "2220013"]

const resultadoDaBusca = (id) => {
  const p = PAGINAS[id]
  return { page_id: id, name: p.nome, category: p.categoria, likes: p.curtidas, verification: "NOT_VERIFIED", entity_type: "PERSON_PROFILE", ig_username: p.ig, ig_followers: 1000, image_uri: p.foto, page_alias: p.alias }
}

function anuncio(id, i, comLinkDoDominio) {
  const p = PAGINAS[id]
  return {
    ad_archive_id: `${id}${String(i).padStart(4, "0")}`,
    page_id: id,
    page_name: p.nome,
    is_active: true,
    publisher_platform: ["FACEBOOK", "INSTAGRAM"],
    start_date: new Date(Date.now() - (i + 2) * 86_400_000).toISOString().slice(0, 10),
    snapshot: {
      page_id: id,
      page_name: p.nome,
      page_profile_uri: `https://www.facebook.com/${p.alias}/`,
      page_profile_picture_url: p.foto,
      page_like_count: p.curtidas,
      page_categories: [p.categoria],
      title: ["Coleção de verão", "Frete grátis no Brasil", "Últimos dias", "Nova coleção", "Oferta da semana"][i % 5],
      body: { text: "Peças leves para o calor, com troca fácil." },
      cta_text: "Comprar agora",
      caption: comLinkDoDominio ? DOMINIO.toUpperCase() : "instagram.com",
      link_url: comLinkDoDominio ? `https://www.${DOMINIO}/colecao?utm_source=meta` : `https://www.instagram.com/${p.ig}/`,
      display_format: "IMAGE",
      images: p.arte ? [{ original_image_url: `${IMG}/${p.arte}.png`, resized_image_url: `${IMG}/${p.arte}.png` }] : [],
      cards: [],
    },
  }
}

function infoDaPagina(id) {
  const p = PAGINAS[id]
  return { page_name: p.nome, page_id: id, page_alias: p.alias, page_profile_uri: `https://www.facebook.com/${p.alias}/`, likes: p.curtidas, page_category: p.categoria, ig_username: p.ig, ig_followers: 1000, page_verification: "NOT_VERIFIED", entity_type: "PERSON_PROFILE", hidden_ads: 0 }
}

function responder(engine, q) {
  switch (engine) {
    case "meta_ad_library": {
      if (q.get("page_id")) {
        const id = q.get("page_id")
        // Como a de verdade: sem resultado volta como erro (L-029).
        if (!PAGINAS[id]) return { error: "Meta Ad Library didn't return any results." }
        const n = PAGINAS[id].noBrasil
        return {
          search_information: { total_results: n, ad_library_page_info: infoDaPagina(id) },
          ads: Array.from({ length: n }, (_, i) => anuncio(id, i, id === "1110001")),
          pagination: {},
        }
      }
      // A busca pelo domínio (frase exata): só a página que anuncia com o link para ele (e um anúncio de revista que cita o
      // domínio sem levar a ele, que não conta).
      if ((q.get("q") ?? "").toLowerCase() === DOMINIO) {
        const ads = Array.from({ length: 4 }, (_, i) => anuncio("1110001", i, true))
        ads.push({ ...anuncio("2220012", 0, false), snapshot: { ...anuncio("2220012", 0, false).snapshot, body: { text: `Ouvimos a ${DOMINIO} no programa de hoje` } } })
        return { search_information: { total_results: ads.length }, ads, pagination: {} }
      }
      return { error: "Meta Ad Library didn't return any results." }
    }
    case "meta_ad_library_page_search": {
      const termo = (q.get("q") ?? "").toLowerCase()
      const ids = termo.includes("concorrente") ? doNome : Object.keys(PAGINAS).filter((id) => PAGINAS[id].alias === termo || PAGINAS[id].ig === termo)
      return { search_parameters: { engine, q: q.get("q") }, page_results: ids.map(resultadoDaBusca), location_results: [], keyword_results: [] }
    }
    case "meta_ad_library_page_info": {
      const id = q.get("page_id")
      return PAGINAS[id] ? { ad_library_page_info: { page_info: { ...infoDaPagina(id), profile_photo: PAGINAS[id].foto } } } : { error: "Page not found." }
    }
    case "google_ads_transparency_center_advertiser_search":
      if (falhasDoGoogle > 0) {
        falhasDoGoogle--
        return { erro: 500 }
      }
      return {
        advertisers: [{ id: "AR09876543210987654321", name: "Concorrente E2e Comércio LTDA", region: "BR", ads_count: { lower: 12, upper: 12 }, is_verified: true }],
        domains: [{ name: DOMINIO }],
      }
    case "google_ads_transparency_center":
      return { ad_creatives: [], pagination: {} }
    case "linkedin_ad_library":
      return { ads: [], pagination: {} }
    default:
      return { error: `engine desconhecida: ${engine}` }
  }
}

export function searchapi(req, res, url) {
  if (url.pathname === "/searchapi/registro") return json(res, 200, registro)
  if (url.pathname !== "/searchapi/api/v1/search") return json(res, 404, { error: "não encontrado" })
  if (req.headers.authorization !== `Bearer ${CHAVE}`) return json(res, 401, { error: "Invalid API key." })
  const engine = url.searchParams.get("engine") ?? ""
  registro.push({ engine, parametros: Object.fromEntries([...url.searchParams].filter(([k]) => k !== "engine")) })
  const r = responder(engine, url.searchParams)
  if (r.erro) return json(res, r.erro, { error: "Internal error, try again." })
  if (r.error) return json(res, 400, r)
  return json(res, 200, r)
}
