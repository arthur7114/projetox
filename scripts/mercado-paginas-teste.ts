// Teste das contas que anunciam (PD-190 a PD-192) sem rede nem banco: o leitor de link, as redes do site, a pontuação e a
// busca da Meta com uma SearchAPI de mentira (quantas chamadas, o que fica no topo). Roda com
// `node --import tsx scripts/mercado-paginas-teste.ts` (npm run mercado:test); sai com erro se falhar.
import type { Mercado } from "../server/mercado/consulta.js"
import { buscarNaMeta, buscarNoGoogle, categoriaEmPortugues, lerLinkDaPagina, levaAoDominio, paginasDosAnuncios, pontuar, redesDoHtml, resolverLink } from "../server/mercado/paginas.js"

let falhas = 0
const confere = (ok: boolean, regra: string) => {
  if (!ok) falhas++
  console.log(`${ok ? "ok  " : "FALHOU"} ${regra}`)
}
const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

// ─── Leitor de link ─────────────────────────────────────────────────────────────────────────────────────────
const casos: [string, unknown][] = [
  ["https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&view_all_page_id=104512345678901&search_type=page", { tipo: "id", id: "104512345678901" }],
  ["facebook.com/ads/library/?id=1234567890123", { tipo: "invalido", motivo: "anuncio" }],
  ["https://www.facebook.com/ads/library/?q=wonderful", { tipo: "invalido", motivo: "nao_e_pagina" }],
  ["https://www.facebook.com/profile.php?id=100064123456789", { tipo: "id", id: "100064123456789" }],
  ["https://m.facebook.com/WonderfulBR/", { tipo: "facebook", alias: "wonderfulbr" }],
  ["facebook.com/wonderful.oficial?ref=xyz", { tipo: "facebook", alias: "wonderful.oficial" }],
  ["https://www.facebook.com/pages/Wonderful/123456789012", { tipo: "id", id: "123456789012" }],
  ["https://www.facebook.com/Wonderful-Loja-104512345678901", { tipo: "id", id: "104512345678901" }],
  ["https://www.facebook.com/groups/12345", { tipo: "invalido", motivo: "nao_e_pagina" }],
  ["https://www.facebook.com/share/abc", { tipo: "invalido", motivo: "nao_e_pagina" }],
  ["https://www.instagram.com/wonderfulbr/", { tipo: "instagram", usuario: "wonderfulbr" }],
  ["instagram.com/Wonderful.BR?igsh=1", { tipo: "instagram", usuario: "wonderful.br" }],
  ["https://www.instagram.com/p/Cx123/", { tipo: "invalido", motivo: "nao_e_pagina" }],
  ["@wonderfulbr", { tipo: "instagram", usuario: "wonderfulbr" }],
  ["  104512345678901 ", { tipo: "id", id: "104512345678901" }],
  ["https://wonderful.com.br", { tipo: "invalido", motivo: "nao_e_pagina" }],
  ["Wonderful", { tipo: "invalido", motivo: "nao_e_pagina" }],
  ["", { tipo: "invalido", motivo: "nao_e_pagina" }],
]
for (const [entrada, esperado] of casos) {
  const lido = lerLinkDaPagina(entrada)
  confere(igual(lido, esperado), `link: ${entrada.trim() || "(vazio)"} → ${JSON.stringify(lido)}`)
}

// ─── Redes do site ──────────────────────────────────────────────────────────────────────────────────────────
const rodape = `<footer><a href="https://www.facebook.com/WonderfulBR">Facebook</a> <a href='https://instagram.com/wonderfulbr/'>Instagram</a>
  <a href="https://www.facebook.com/sharer.php?u=x">Compartilhar</a> <a href="https://www.instagram.com/p/abc/">post</a></footer>`
confere(igual(redesDoHtml(rodape), { facebook: ["wonderfulbr"], instagram: ["wonderfulbr"], ids: [] }), "site: o Facebook e o Instagram do rodapé, sem o botão de compartilhar nem o post")
confere(levaAoDominio("https://loja.wonderful.com.br/promo?utm=1", "wonderful.com.br") && levaAoDominio("WONDERFUL.COM.BR", "wonderful.com.br"), "domínio: o subdomínio e a legenda em caixa alta levam ao domínio")
confere(!levaAoDominio("https://wonderful.com.br.golpe.io", "wonderful.com.br") && !levaAoDominio("https://notwonderful.com.br", "wonderful.com.br"), "domínio: outro domínio que contém o nome não conta")

// ─── Pontuação ──────────────────────────────────────────────────────────────────────────────────────────────
const ctx = { nomes: ["Wonderful"], dominio: "wonderful.com.br" }
const base = { linkadaNoSite: false, instagramDoSite: null, anunciosComLink: 0, anunciosNoBrasil: null as number | null }
const certa = pontuar({ ...base, nome: "Loja W Oficial", categoria: "Product/service", anunciosComLink: 14, anunciosNoBrasil: 14 }, ctx)
confere(certa.nivel === "provavel" && certa.pontos === 70 && certa.evidencias[0] === "14 anúncios ativos no Brasil, o link vai para wonderful.com.br", `pontos: anúncio com link para o domínio é provável, mesmo com outro nome (${certa.pontos})`)
const site = pontuar({ ...base, nome: "Wonderful", categoria: "Brand", linkadaNoSite: true, instagramDoSite: "wonderfulbr", anunciosNoBrasil: 3 }, ctx)
confere(site.nivel === "provavel" && site.pontos === 40 + 35 + 15 + 10 && site.evidencias[0] === "O site wonderful.com.br leva a esta página" && site.evidencias[1] === "@wonderfulbr é o Instagram do site", `pontos: a página do site com o mesmo Instagram (${site.pontos})`)
const homonima = pontuar({ ...base, nome: "Wonderful", categoria: "Digital creator", anunciosNoBrasil: 0 }, ctx)
confere(homonima.nivel === "fraca" && homonima.pontos === 0 && homonima.evidencias.includes("Nenhum anúncio ativo no Brasil"), `pontos: mesmo nome, criador, sem anúncio no Brasil é fraca (${homonima.pontos})`)
const parecida = pontuar({ ...base, nome: "Wonderful Brasil", categoria: "Brand", anunciosNoBrasil: 3 }, ctx)
confere(parecida.nivel === "pode_ser" && parecida.pontos === 15 && parecida.evidencias[0] === "3 anúncios ativos no Brasil", `pontos: nome parecido com anúncio no Brasil pode ser (${parecida.pontos})`)
const naoConferida = pontuar({ ...base, nome: "Wonderful Ai Studio", categoria: "Digital creator" }, ctx)
confere(naoConferida.nivel === "fraca" && naoConferida.evidencias[0] === "Anúncios no Brasil não conferidos", "pontos: sem a contagem, fraca e diz que não conferiu")
const umAnuncio = pontuar({ ...base, nome: "X", categoria: null, anunciosComLink: 1, anunciosNoBrasil: 1 }, ctx)
confere(umAnuncio.evidencias[0] === "1 anúncio ativo no Brasil, o link vai para wonderful.com.br", "pontos: singular")
confere(categoriaEmPortugues("Digital creator") === "Criador digital" && categoriaEmPortugues("Kedai Penapis") === null, "categoria: em português, ou some")

// ─── Anúncios agrupados por página ──────────────────────────────────────────────────────────────────────────
const anuncios = {
  search_information: { total_results: 3 },
  ads: [
    { page_id: "111", snapshot: { page_name: "Loja W", link_url: "https://www.wonderful.com.br/x", page_profile_uri: "https://www.facebook.com/lojaw/", page_like_count: 900, page_categories: ["Product/service"] } },
    { page_id: "111", snapshot: { page_name: "Loja W", caption: "WONDERFUL.COM.BR" } },
    { page_id: "222", snapshot: { page_name: "Revista", link_url: "https://revista.com/wonderful.com.br-review" } },
  ],
}
const agrupadas = paginasDosAnuncios(anuncios, "wonderful.com.br")
confere(agrupadas.length === 1 && agrupadas[0].id === "111" && agrupadas[0].anunciosComLink === 2 && agrupadas[0].alias === "lojaw", "anúncios: só a página cujo link vai ao domínio, com 2 anúncios e o endereço dela")

// ─── Busca da Meta com uma SearchAPI de mentira ─────────────────────────────────────────────────────────────
type Chamada = { engine: string; p: Record<string, unknown>; validade: number }
function mercadoFalso(respostas: (c: Chamada) => unknown) {
  const chamadas: Chamada[] = []
  const m = {
    anuncios: async (engine: string, p: Record<string, unknown>, validade: number) => {
      const c = { engine, p, validade }
      chamadas.push(c)
      const r = respostas(c)
      if (r instanceof Error) throw r
      return r
    },
  } as unknown as Mercado
  return { m, chamadas }
}
const quem = { empresa: null }
const DOMINIO = "wonderful.invalid"
const porNome = {
  page_results: [
    { page_id: "901", name: "Wonderful Ai Studio", category: "Digital creator", likes: 42839, image_uri: "https://x/1.jpg" },
    { page_id: "902", name: "WonderFul Ai", category: "Digital creator", likes: 13532 },
    { page_id: "903", name: "Wonderful Brasil", category: "Brand", likes: 800, ig_username: "wonderfulbrasil" },
    { page_id: "904", name: "The Wonderful World of Air", category: "Party Entertainment Service", likes: 3817 },
    { page_id: "905", name: "Wonderful Water", category: "Kedai Penapis Air", likes: 2128 },
    { page_id: "906", name: "AIM Wonderful", category: "Product/service", likes: 1915 },
    { page_id: "907", name: "Wonderful Radio", category: "Movie", likes: 1750 },
  ],
}
const { m, chamadas } = mercadoFalso((c) => {
  if (c.engine === "meta_ad_library" && c.p.q === DOMINIO)
    return { ads: [{ page_id: "777", snapshot: { page_name: "Loja W Oficial", link_url: `https://${DOMINIO}/promo`, page_categories: ["Shopping & retail"] } }] }
  if (c.engine === "meta_ad_library_page_search") return porNome
  if (c.engine === "meta_ad_library" && c.p.page_id) return { search_information: { total_results: c.p.page_id === "903" ? 3 : 0 }, ads: [] }
  return new Error(`inesperado ${c.engine}`)
})
const r = await buscarNaMeta(m, quem, { nome: "Wonderful", dominio: DOMINIO })
confere(r.estado === "ok" && r.candidatas[0]?.idExterno === "777" && r.candidatas[0].nivel === "provavel", "meta: a página que só aparece pelo domínio fica no topo, provável")
confere(r.candidatas[1]?.idExterno === "903" && r.candidatas[1].nivel === "pode_ser", "meta: a de nome parecido com anúncio no Brasil logo abaixo, pode ser")
confere(r.candidatas.slice(2).every((x) => x.nivel === "fraca"), "meta: as estrangeiras de nome parecido ficam fracas")
confere(r.candidatas.find((x) => x.idExterno === "905")?.detalhe === "2.128 curtidas", "meta: categoria sem tradução some do detalhe")
const contagens = chamadas.filter((c) => c.engine === "meta_ad_library" && c.p.page_id)
confere(contagens.length === 5 && contagens.every((c) => c.validade === 1 && c.p.country === "BR" && c.p.active_status === "active"), `meta: até 5 contagens no Brasil, guardadas 1 dia (${contagens.length})`)
const dominio = chamadas.find((c) => c.engine === "meta_ad_library" && c.p.q === DOMINIO)
confere(dominio?.validade === 1 && dominio.p.search_type === "keyword_exact_phrase" && dominio.p.country === "BR", "meta: o domínio em frase exata no Brasil, guardado 1 dia")
confere(chamadas.filter((c) => c.engine === "meta_ad_library_page_search").every((c) => c.validade === 30), "meta: a busca por nome guarda 30 dias")
confere(chamadas.length === 7, `meta: uma busca completa = 7 chamadas (domínio, nome e 5 contagens): ${chamadas.length}`)

const falha = mercadoFalso(() => new Error("fora do ar"))
const rf = await buscarNaMeta(falha.m, quem, { nome: "Wonderful", dominio: DOMINIO })
confere(rf.estado === "falha" && rf.candidatas.length === 0, "meta: sem nenhuma fonte, falha (a tela oferece Tentar de novo)")

// ─── Google: pelo nome quando o domínio volta vazio ─────────────────────────────────────────────────────────
const g = mercadoFalso((c) => (c.p.q === DOMINIO ? { advertisers: [] } : { advertisers: [{ id: "AR1", name: "Wonderful LTDA", region: "BR", ads_count: { lower: 4, upper: 4 }, is_verified: true }] }))
const rg = await buscarNoGoogle(g.m, quem, { nome: "Wonderful", dominio: DOMINIO })
confere(rg.estado === "ok" && rg.termo === "Wonderful" && rg.candidatas[0]?.idExterno === "AR1" && g.chamadas.length === 2, "google: domínio vazio, busca pelo nome")

// ─── Colar o link ───────────────────────────────────────────────────────────────────────────────────────────
const l = mercadoFalso((c) => {
  if (c.engine === "meta_ad_library_page_search") return { page_results: [{ page_id: "5550001", name: "Fundador", page_alias: "fundador", likes: 10 }] }
  if (c.engine === "meta_ad_library") return { search_information: { total_results: 5, ad_library_page_info: { page_name: "Fundador", page_id: "5550001" } }, ads: [{ snapshot: { page_profile_picture_url: "https://x/f.jpg" } }] }
  return new Error("inesperado")
})
const prev = await resolverLink(l.m, quem, "https://www.facebook.com/fundador", { nome: "Wonderful", dominio: DOMINIO })
confere(prev.idExterno === "5550001" && prev.anunciosNoBrasil === 5 && prev.imagem === "https://x/f.jpg" && prev.nivel === "pode_ser", "link: o endereço da página vira a prévia com 5 anúncios no Brasil e a foto")
const porId = await resolverLink(l.m, quem, "https://www.facebook.com/ads/library/?view_all_page_id=5550001", { nome: "Wonderful", dominio: DOMINIO })
confere(porId.nome === "Fundador" && porId.idExterno === "5550001", "link: view_all_page_id vira a prévia")
for (const [link, codigo] of [["https://www.facebook.com/ads/library/?id=99999", "link_de_anuncio"], ["https://wonderful.com.br", "link_nao_e_pagina"], ["https://www.facebook.com/outra", "pagina_nao_encontrada"]]) {
  const erro = await resolverLink(l.m, quem, link, { nome: "Wonderful", dominio: DOMINIO }).then(() => null, (e: Error) => e.message)
  confere(erro === codigo, `link: ${link} → ${erro}`)
}

console.log(falhas ? `\n${falhas} falha(s)` : "\ntudo certo")
process.exit(falhas ? 1 : 0)
