import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import { waitUntil } from "@vercel/functions"
import type { Context } from "hono"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, bancoDoJob, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import { analisarCriativo, assisteVideo, type AnaliseDoCriativo } from "../criativos/analise.js"
import { selos, ultimosDias, vigenciaDe } from "../criativos/leitura.js"
import { videoDoAnuncio } from "../criativos/video.js"
import { chamadaLegivel } from "../fontes/chamadas.js"
import { somarDias } from "../fontes/meta.js"
import { estadoDaIaDaEmpresa } from "../ia/configuracao.js"
import { motivoDoOpenRouter, registrarUso } from "../ia/modelo.js"
import type { Vocabulario } from "../ia/textos.js"
import type { AppDaApi } from "../tipos.js"
import { diasEntre, somas } from "./midia.js"

// O detalhe do criativo e a análise pela IA (PD-154 · PD-155), com a sessão de quem é da empresa:
//
//   GET  /api/empresas/:empresa/midia/anuncios/:anuncio?de&ate[&campanha]   o anúncio, o texto e a miniatura do criativo,
//        a vigência, os dias do período (um por dia, zero no dia sem dado), o selo e a análise guardada
//   POST /api/empresas/:empresa/midia/anuncios/:anuncio/analise             a IA da pessoa analisa o criativo; a API guarda
//        e devolve a análise (o uso entra na medição como "criativos", sem crédito · PD-131)

const Id = z.uuid()
const Anuncio = z.string().regex(/^[\w-]{1,40}$/)
const Dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const Periodo = z.object({ de: Dia, ate: Dia, campanha: z.string().max(40).optional() })

type Detalhe = {
  id: string
  nome: string
  status: string | null
  conjunto: string | null
  conjuntoNome: string | null
  campanha: string | null
  criativo: { titulo?: string; texto?: string; chamada?: string } | null
  miniatura: string | null
  formato: "imagem" | "video" | "carrossel" | null
  criativoMeta: string | null
  inicio: string | null
  ultimo: string | null
  dias: { dia: string; investimento: number | string; impressoes: number | string; cliques: number | string; cliquesNoLink: number | string; resultado: number | string; valor: number | string }[]
  analise: { analise: AnaliseDoCriativo; modelo: string; criadaEm: string; desatualizada: boolean } | null
}

/** A miniatura do Storage em base64, para a IA ler a imagem (até 2 MB, o limite do bucket). */
async function baixarImagem(url: string | null): Promise<{ base64: string; tipo: string } | null> {
  if (!url || !/^https:\/\//.test(url)) return null
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) })
    const tipo = r.headers.get("content-type")?.split(";")[0]?.trim() ?? ""
    if (!r.ok || !/^image\/(jpeg|png|webp|gif)$/.test(tipo)) return null
    const bytes = Buffer.from(await r.arrayBuffer())
    return bytes.length > 0 && bytes.length <= 2_097_152 ? { base64: bytes.toString("base64"), tipo } : null
  } catch {
    return null
  }
}

export function rotasDosCriativos(app: AppDaApi, mastra: Mastra, ambiente: Ambiente) {
  const autenticado = createAuthMiddleware({ mastra })
  const banco = (c: Context) => bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
  const job = ambiente.fontes ? bancoDoJob(ambiente, ambiente.fontes.chaveSecreta) : null
  const pessoa = (c: Context): string | null => (c.get("requestContext")?.get("user") as { id?: string } | undefined)?.id ?? null

  const erro = (c: Context, e: { message: string; code: string; details: string; hint: string }) => {
    const x = erroDoBanco(e as Parameters<typeof erroDoBanco>[0])
    return c.json({ erro: x.erro }, x.status)
  }

  const contexto = async (c: Context, empresa: string): Promise<{ nome: string; vocabulario: Vocabulario } | null> => {
    const { data } = await banco(c).rpc("contexto_da_empresa", { p_empresa: empresa })
    const d = data as { nome?: string; vocabulario?: string } | null
    if (!d) return null
    return { nome: d.nome ?? "", vocabulario: d.vocabulario === "lead" || d.vocabulario === "conversa" ? d.vocabulario : "venda" }
  }

  app.get("/api/empresas/:empresa/midia/anuncios/:anuncio", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const anuncio = Anuncio.safeParse(c.req.param("anuncio"))
    const q = Periodo.safeParse(c.req.query())
    if (!empresa.success || !anuncio.success || !q.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { de, ate } = q.data
    const n = diasEntre(de, ate)
    if (!(n >= 1 && n <= 400)) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    const { data, error } = await db.rpc("criativo_da_empresa", { p_empresa: empresa.data, p_anuncio: anuncio.data, p_de: de, p_ate: ate })
    if (error) return erro(c, error)
    const d = data as Detalhe | null
    if (!d) return c.json({ erro: "nao_encontrado" }, 404)

    // O selo é o mesmo dos cartões: comparado com os anúncios da campanha no período (PD-153).
    const campanha = d.campanha ?? q.data.campanha ?? null
    const [doPeriodo, ctx] = await Promise.all([
      campanha ? db.rpc("anuncios_da_empresa", { p_empresa: empresa.data, p_de: de, p_ate: ate, p_campanha: campanha }) : Promise.resolve({ data: [], error: null }),
      contexto(c, empresa.data),
    ])
    type DaCampanha = { id: string; investimento: number | string; resultado: number | string }
    const daCampanha = ((doPeriodo.data ?? []) as DaCampanha[]).map((a) => ({ id: a.id, investimento: Number(a.investimento), resultado: Number(a.resultado) }))
    const vigencia = await vigenciaDe(db, empresa.data, [d.id, ...daCampanha.map((a) => a.id)], ate)
    const selo = daCampanha.some((a) => a.id === d.id) ? (selos(daCampanha, vigencia, ate, ctx?.vocabulario ?? "venda").get(d.id) ?? null) : null

    const porDia = new Map(d.dias.map((x) => [x.dia, somas({ investimento: x.investimento, impressoes: x.impressoes, cliques: x.cliques, cliques_no_link: x.cliquesNoLink, resultado: x.resultado, valor: x.valor })]))
    const zero = somas({ investimento: 0, impressoes: 0, cliques: 0, cliques_no_link: 0, resultado: 0, valor: 0 })
    const dias = Array.from({ length: n }, (_, i) => {
      const dia = somarDias(de, i)
      return { dia, ...(porDia.get(dia) ?? zero) }
    })
    return c.json({
      anuncio: {
        id: d.id,
        nome: d.nome,
        status: d.status,
        conjunto: d.conjunto,
        conjuntoNome: d.conjuntoNome,
        campanha,
        criativo: d.criativo ? { titulo: d.criativo.titulo || null, texto: d.criativo.texto || null, chamada: chamadaLegivel(d.criativo.chamada) } : null,
        miniatura: d.miniatura && /^https:\/\//.test(d.miniatura) ? d.miniatura : null,
        formato: d.formato,
      },
      inicio: d.inicio,
      ultimo: d.ultimo,
      dias,
      // Os 7 dias até o fim do período (mesmo que o período seja mais curto), como a minilinha do cartão.
      ultimos7: ultimosDias(vigencia[d.id]?.dias ?? [], ate),
      selo,
      analise: d.analise,
    })
  })

  app.post("/api/empresas/:empresa/midia/anuncios/:anuncio/analise", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const anuncio = Anuncio.safeParse(c.req.param("anuncio"))
    if (!empresa.success || !anuncio.success) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    // O anúncio e o criativo atuais (o período só serve para a leitura; a análise é do criativo).
    const hoje = new Date().toISOString().slice(0, 10)
    const { data, error } = await db.rpc("criativo_da_empresa", { p_empresa: empresa.data, p_anuncio: anuncio.data, p_de: somarDias(hoje, -1), p_ate: hoje })
    if (error) return erro(c, error)
    const d = data as Detalhe | null
    if (!d) return c.json({ erro: "nao_encontrado" }, 404)
    const { ia, motivo } = await estadoDaIaDaEmpresa(ambiente, db, empresa.data)
    if (!ia) return c.json({ erro: motivo ?? "ia_sem_configuracao" }, motivo === "ia_limite_da_reserva" ? 429 : 503)
    const ctx = await contexto(c, empresa.data)

    const [imagem, video] = await Promise.all([
      baixarImagem(d.miniatura),
      d.formato === "video" && assisteVideo(ia) ? videoDoAnuncio(ambiente, empresa.data, d.criativoMeta) : Promise.resolve(null),
    ])
    const entrada = {
      nome: d.nome,
      formato: d.formato,
      criativo: d.criativo ? { titulo: d.criativo.titulo ?? null, texto: d.criativo.texto ?? null, chamada: chamadaLegivel(d.criativo.chamada) } : null,
      imagem,
      video,
      empresa: ctx?.nome ?? "",
    }
    let r: Awaited<ReturnType<typeof analisarCriativo>>
    try {
      r = await analisarCriativo(ia, entrada)
    } catch (e) {
      // O vídeo é o que mais falha (o modelo recusa o arquivo): tenta de novo só com a imagem e o texto.
      if (!video || motivoDoOpenRouter(e)) {
        const m = motivoDoOpenRouter(e)
        if (!m) console.error("criativos: ia", e)
        return c.json({ erro: m ?? "ia_sem_resposta" }, 502)
      }
      console.error("criativos: ia com vídeo", e instanceof Error ? e.message : e)
      try {
        r = await analisarCriativo(ia, { ...entrada, video: null })
      } catch (e2) {
        const m = motivoDoOpenRouter(e2)
        if (!m) console.error("criativos: ia", e2)
        return c.json({ erro: m ?? "ia_sem_resposta" }, 502)
      }
    }
    waitUntil(registrarUso(job, { empresa: empresa.data, pessoa: pessoa(c), funcionalidade: "criativos", modelo: ia.modelo, uso: r.uso, origem: ia.origem }))
    if (!r.saida) return c.json({ erro: "ia_sem_resposta" }, 502)
    const { data: criadaEm, error: e2 } = await db.rpc("salvar_analise_do_criativo", { p_empresa: empresa.data, p_anuncio: anuncio.data, p_analise: r.saida, p_modelo: ia.modelo, p_origem: ia.origem })
    if (e2) return erro(c, e2)
    return c.json({ analise: { analise: r.saida, modelo: ia.modelo, criadaEm, desatualizada: false } })
  })
}
