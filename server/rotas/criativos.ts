import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import { waitUntil } from "@vercel/functions"
import type { Context } from "hono"
import { z } from "zod"

import { chaveDoResultado, quantidade } from "../../shared/criativos/resultado.js"
import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, bancoDoJob, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import { analisarCriativo, assisteVideo, type AnaliseDoCriativo } from "../criativos/analise.js"
import { definicaoDaCampanha, lerCriativos, montarCampanha, montarConta, type CriativoDoBanco } from "../criativos/leitura.js"
import { lerCriativosComIa } from "../criativos/sugestoes.js"
import { videoDoAnuncio } from "../criativos/video.js"
import { chamadaLegivel } from "../fontes/chamadas.js"
import { somarDias } from "../fontes/meta.js"
import { estadoDaIaDaEmpresa } from "../ia/configuracao.js"
import { dossieEmTexto, lerDossie } from "../ia/dossie.js"
import { motivoDoOpenRouter, registrarUso, type IaPronta } from "../ia/modelo.js"
import { faixa, type Vocabulario } from "../ia/textos.js"
import type { AppDaApi } from "../tipos.js"
import { diasEntre } from "./midia.js"

// Os criativos (PD-152 a PD-156 · requisitos do William de 20/10 › Dashboards de Criativos), com a sessão de quem é da
// empresa. Os números saem montados do servidor (server/criativos/leitura.ts): o resultado pelo objetivo da campanha,
// os números pelo tipo dela, a avaliação e a saturação (shared/criativos/selo.ts).
//
//   GET  /api/empresas/:empresa/criativos?de&ate&campanha           os criativos da campanha, montados
//   GET  /api/empresas/:empresa/criativos/melhores?ate              o histórico dos melhores criativos da conta (13 meses)
//   GET  /api/empresas/:empresa/criativos/publico?de&ate&campanha[&anuncio]   idade e gênero do investimento e do resultado
//   GET  /api/empresas/:empresa/criativos/leitura?campanha          a leitura da IA guardada (o que parar, testar, cruzar)
//   POST /api/empresas/:empresa/criativos/leitura { campanha, de, ate }       a IA da pessoa lê os criativos da campanha
//   GET  /api/empresas/:empresa/criativos/:anuncio?de&ate[&campanha]          o detalhe do criativo
//   POST /api/empresas/:empresa/criativos/:anuncio/analise                    a IA da pessoa analisa o criativo
//   GET  /api/empresas/:empresa/criativos/:anuncio/video                      o vídeo do criativo, para tocar no cartão
//
// A IA roda na chave do espaço (PD-130), sem crédito (PD-131), medida como "criativos".

const Id = z.uuid()
const Anuncio = z.string().regex(/^[\w-]{1,40}$/)
const Dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const Campanha = z.string().regex(/^[\w-]{1,40}$/)
const Periodo = z.object({ de: Dia, ate: Dia })
const DaCampanha = Periodo.extend({ campanha: Campanha })
const DoPublico = Periodo.extend({ campanha: Campanha, anuncio: Anuncio.optional() })
const DoDetalhe = Periodo.extend({ campanha: Campanha.optional() })
const PedidoDeLeitura = DaCampanha

type DiaDoDetalhe = { dia: string; investimento: number | string; impressoes: number | string; cliques: number | string; cliquesNoLink: number | string; acoes: Record<string, number> | null }
type Detalhe = {
  id: string
  nome: string
  status: string | null
  conjunto: string | null
  conjuntoNome: string | null
  objetivo: string | null
  campanha: string | null
  criativo: { titulo?: string; texto?: string; chamada?: string } | null
  miniatura: string | null
  formato: "imagem" | "video" | "carrossel" | null
  criativoMeta: string | null
  inicio: string | null
  ultimo: string | null
  dias: DiaDoDetalhe[]
  analise: { analise: AnaliseDoCriativo; modelo: string; criadaEm: string; desatualizada: boolean } | null
}

const n = (x: unknown) => Number(x) || 0
const periodoValido = (de: string, ate: string, max = 400) => {
  const d = diasEntre(de, ate)
  return d >= 1 && d <= max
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

  const falha = (c: Context, e: unknown) => {
    if (e && typeof e === "object" && "message" in e && "code" in e) {
      const x = erroDoBanco(e as Parameters<typeof erroDoBanco>[0])
      return c.json({ erro: x.erro }, x.status)
    }
    throw e
  }
  const falhaDaIa = (c: Context, e: unknown) => {
    const m = motivoDoOpenRouter(e)
    if (!m) console.error("criativos: ia", e)
    return c.json({ erro: m ?? "ia_sem_resposta" }, 502)
  }

  const contexto = async (c: Context, empresa: string): Promise<{ nome: string; vocabulario: Vocabulario }> => {
    const { data } = await banco(c).rpc("contexto_da_empresa", { p_empresa: empresa })
    const d = data as { nome?: string; vocabulario?: string } | null
    return { nome: d?.nome ?? "", vocabulario: d?.vocabulario === "lead" || d?.vocabulario === "conversa" ? d.vocabulario : "venda" }
  }

  /** A IA da empresa, ou a resposta de erro (sem chave, ou a reserva acabou). */
  const iaOuErro = async (c: Context, empresa: string): Promise<IaPronta | Response> => {
    const { ia, motivo } = await estadoDaIaDaEmpresa(ambiente, banco(c), empresa)
    if (!ia) return c.json({ erro: motivo ?? "ia_sem_configuracao" }, motivo === "ia_limite_da_reserva" ? 429 : 503)
    return ia
  }

  const empresaDe = (c: Context) => Id.safeParse(c.req.param("empresa"))

  // As rotas fixas antes de `/criativos/:anuncio`.
  app.get("/api/empresas/:empresa/criativos", autenticado, async (c) => {
    const empresa = empresaDe(c)
    const q = DaCampanha.safeParse(c.req.query())
    if (!empresa.success || !q.success || !periodoValido(q.data.de, q.data.ate)) return c.json({ erro: "dados_invalidos" }, 400)
    try {
      const [lidos, ctx] = await Promise.all([lerCriativos(banco(c), empresa.data, q.data.de, q.data.ate, q.data.campanha), contexto(c, empresa.data)])
      return c.json(montarCampanha(lidos, q.data.de, q.data.ate, ctx.vocabulario))
    } catch (e) {
      return falha(c, e)
    }
  })

  app.get("/api/empresas/:empresa/criativos/melhores", autenticado, async (c) => {
    const empresa = empresaDe(c)
    const ate = Dia.safeParse(c.req.query("ate"))
    if (!empresa.success || !ate.success) return c.json({ erro: "dados_invalidos" }, 400)
    // O histórico importado (13 meses · PD-081), comparado dentro de cada campanha.
    const de = somarDias(ate.data, -395)
    try {
      const [lidos, ctx] = await Promise.all([lerCriativos(banco(c), empresa.data, de, ate.data, null, 100), contexto(c, empresa.data)])
      const montados = montarConta(lidos, de, ate.data, ctx.vocabulario)
      const melhores = montados
        .filter((m) => m.avaliacao?.tom === "bom" && m.custoRelativo !== null)
        .sort((a, b) => (a.custoRelativo ?? 9) - (b.custoRelativo ?? 9))
        .slice(0, 8)
      return c.json({ periodo: { de, ate: ate.data }, criativos: melhores })
    } catch (e) {
      return falha(c, e)
    }
  })

  app.get("/api/empresas/:empresa/criativos/publico", autenticado, async (c) => {
    const empresa = empresaDe(c)
    const q = DoPublico.safeParse(c.req.query())
    if (!empresa.success || !q.success || !periodoValido(q.data.de, q.data.ate)) return c.json({ erro: "dados_invalidos" }, 400)
    try {
      const db = banco(c)
      const [lidos, ctx, linhas] = await Promise.all([
        lerCriativos(db, empresa.data, q.data.de, q.data.ate, q.data.campanha),
        contexto(c, empresa.data),
        db.rpc("publico_dos_criativos", { p_empresa: empresa.data, p_de: q.data.de, p_ate: q.data.ate, p_campanha: q.data.campanha, p_anuncio: q.data.anuncio ?? null }),
      ])
      if (linhas.error && linhas.error.code !== "PGRST202") return falha(c, linhas.error)
      const { def } = definicaoDaCampanha(lidos, ctx.vocabulario)
      type Faixa = { idade: string; genero: string; investimento: number | string; acoes: Record<string, number> | null }
      const faixas = ((linhas.data ?? []) as Faixa[])
      const somadas: Record<string, number> = {}
      for (const f of faixas) for (const [k, v] of Object.entries(f.acoes ?? {})) somadas[k] = (somadas[k] ?? 0) + n(v)
      const chave = chaveDoResultado(def, somadas)
      return c.json({
        resultado: { rotulo: def.rotulo, custo: def.custo },
        faixas: faixas.map((f) => ({ idade: f.idade, genero: f.genero, investimento: n(f.investimento), resultado: quantidade(f.acoes, chave) })),
      })
    } catch (e) {
      return falha(c, e)
    }
  })

  app.get("/api/empresas/:empresa/criativos/leitura", autenticado, async (c) => {
    const empresa = empresaDe(c)
    const campanha = Campanha.safeParse(c.req.query("campanha"))
    if (!empresa.success || !campanha.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { data, error } = await banco(c).rpc("leitura_dos_criativos", { p_empresa: empresa.data, p_campanha: campanha.data })
    if (error) return error.code === "PGRST202" ? c.json({ leitura: null }) : falha(c, error)
    return c.json({ leitura: data ?? null })
  })

  app.post("/api/empresas/:empresa/criativos/leitura", autenticado, async (c) => {
    const empresa = empresaDe(c)
    const q = PedidoDeLeitura.safeParse(await c.req.json().catch(() => null))
    if (!empresa.success || !q.success || !periodoValido(q.data.de, q.data.ate)) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    let lidos: CriativoDoBanco[]
    try {
      lidos = await lerCriativos(db, empresa.data, q.data.de, q.data.ate, q.data.campanha)
    } catch (e) {
      return falha(c, e)
    }
    if (!lidos.length) return c.json({ erro: "sem_dado" }, 409)
    const ia = await iaOuErro(c, empresa.data)
    if (ia instanceof Response) return ia
    const [ctx, dossie, info] = await Promise.all([
      contexto(c, empresa.data),
      lerDossie(db, empresa.data),
      db.rpc("midia_por_entidade", { p_empresa: empresa.data, p_de: q.data.de, p_ate: q.data.ate, p_nivel: "campanha", p_pai: null, p_id: q.data.campanha }),
    ])
    const nomeDaCampanha = ((info.data ?? []) as { nome?: string }[])[0]?.nome ?? q.data.campanha
    const dados = montarCampanha(lidos, q.data.de, q.data.ate, ctx.vocabulario)
    try {
      const r = await lerCriativosComIa(ia, { empresa: ctx.nome, campanha: nomeDaCampanha, periodo: faixa(q.data.de, q.data.ate), dossie: dossieEmTexto(dossie) || null, dados, moeda: "da conta" })
      waitUntil(registrarUso(job, { empresa: empresa.data, pessoa: pessoa(c), funcionalidade: "criativos", modelo: ia.modelo, uso: r.uso, origem: ia.origem }))
      if (!r.saida) return c.json({ erro: "ia_sem_resposta" }, 502)
      const { data: criadaEm, error } = await db.rpc("salvar_leitura_dos_criativos", {
        p_empresa: empresa.data,
        p_campanha: q.data.campanha,
        p_de: q.data.de,
        p_ate: q.data.ate,
        p_leitura: r.saida,
        p_modelo: ia.modelo,
        p_origem: ia.origem,
      })
      if (error) return falha(c, error)
      return c.json({ leitura: { leitura: r.saida, de: q.data.de, ate: q.data.ate, modelo: ia.modelo, criadaEm } })
    } catch (e) {
      return falhaDaIa(c, e)
    }
  })

  app.get("/api/empresas/:empresa/criativos/:anuncio", autenticado, async (c) => {
    const empresa = empresaDe(c)
    const anuncio = Anuncio.safeParse(c.req.param("anuncio"))
    const q = DoDetalhe.safeParse(c.req.query())
    if (!empresa.success || !anuncio.success || !q.success || !periodoValido(q.data.de, q.data.ate)) return c.json({ erro: "dados_invalidos" }, 400)
    const { de, ate } = q.data
    const db = banco(c)
    const { data, error } = await db.rpc("criativo_da_empresa", { p_empresa: empresa.data, p_anuncio: anuncio.data, p_de: de, p_ate: ate })
    if (error) return falha(c, error)
    const d = data as Detalhe | null
    if (!d) return c.json({ erro: "nao_encontrado" }, 404)
    const campanha = d.campanha ?? q.data.campanha ?? null
    try {
      const [daCampanha, ctx] = await Promise.all([campanha ? lerCriativos(db, empresa.data, de, ate, campanha, 100) : Promise.resolve([]), contexto(c, empresa.data)])
      // A avaliação e os números são os mesmos dos cartões: o anúncio comparado com os da campanha no período.
      const montada = montarCampanha(daCampanha, de, ate, ctx.vocabulario)
      const doAnuncio = montada.criativos.find((x) => x.id === d.id) ?? null
      const { def, chave } = daCampanha.length ? definicaoDaCampanha(daCampanha, ctx.vocabulario) : definicaoDaCampanha([{ objetivo: d.objetivo, investimento: 0, acoes: {} }], ctx.vocabulario)
      const porDia = new Map(d.dias.map((x) => [x.dia, x]))
      const dias = Array.from({ length: diasEntre(de, ate) }, (_, i) => {
        const dia = somarDias(de, i)
        const x = porDia.get(dia)
        return { dia, investimento: n(x?.investimento), impressoes: n(x?.impressoes), cliques: n(x?.cliques), resultado: quantidade(x?.acoes, chave) }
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
        tipo: montada.tipo,
        resultado: { rotulo: def.rotulo, custo: def.custo },
        inicio: d.inicio,
        ultimo: d.ultimo,
        dias,
        numeros: doAnuncio?.numeros ?? [],
        avaliacao: doAnuncio?.avaliacao ?? null,
        saturacao: doAnuncio?.saturacao ?? null,
        ultimos7: doAnuncio?.ultimos7 ?? [],
        analise: d.analise,
      })
    } catch (e) {
      return falha(c, e)
    }
  })

  // O vídeo do anúncio para o cartão tocar mudo ao passar o mouse (PD-160 · direção visual de 20/10 › 3.5): o endereço
  // da Meta, que expira; o navegador guarda por 10 minutos. Imagem, carrossel ou a Meta sem o vídeo: `url` nulo.
  app.get("/api/empresas/:empresa/criativos/:anuncio/video", autenticado, async (c) => {
    const empresa = empresaDe(c)
    const anuncio = Anuncio.safeParse(c.req.param("anuncio"))
    if (!empresa.success || !anuncio.success) return c.json({ erro: "dados_invalidos" }, 400)
    const hoje = new Date().toISOString().slice(0, 10)
    const { data, error } = await banco(c).rpc("criativo_da_empresa", { p_empresa: empresa.data, p_anuncio: anuncio.data, p_de: somarDias(hoje, -1), p_ate: hoje })
    if (error) return falha(c, error)
    const d = data as Detalhe | null
    if (!d) return c.json({ erro: "nao_encontrado" }, 404)
    const url = d.formato === "video" ? await videoDoAnuncio(ambiente, empresa.data, d.criativoMeta, null) : null
    c.header("Cache-Control", "private, max-age=600")
    return c.json({ url })
  })

  app.post("/api/empresas/:empresa/criativos/:anuncio/analise", autenticado, async (c) => {
    const empresa = empresaDe(c)
    const anuncio = Anuncio.safeParse(c.req.param("anuncio"))
    if (!empresa.success || !anuncio.success) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    // O anúncio e o criativo atuais (o período só serve para a leitura; a análise é do criativo).
    const hoje = new Date().toISOString().slice(0, 10)
    const { data, error } = await db.rpc("criativo_da_empresa", { p_empresa: empresa.data, p_anuncio: anuncio.data, p_de: somarDias(hoje, -1), p_ate: hoje })
    if (error) return falha(c, error)
    const d = data as Detalhe | null
    if (!d) return c.json({ erro: "nao_encontrado" }, 404)
    const ia = await iaOuErro(c, empresa.data)
    if (ia instanceof Response) return ia
    const [ctx, dossie, imagem, video] = await Promise.all([
      contexto(c, empresa.data),
      lerDossie(db, empresa.data),
      baixarImagem(d.miniatura),
      d.formato === "video" && assisteVideo(ia) ? videoDoAnuncio(ambiente, empresa.data, d.criativoMeta) : Promise.resolve(null),
    ])
    const entrada = {
      nome: d.nome,
      formato: d.formato,
      criativo: d.criativo ? { titulo: d.criativo.titulo ?? null, texto: d.criativo.texto ?? null, chamada: chamadaLegivel(d.criativo.chamada) } : null,
      imagem,
      video,
      empresa: ctx.nome,
      dossie: dossieEmTexto(dossie) || null,
    }
    let r: Awaited<ReturnType<typeof analisarCriativo>>
    try {
      r = await analisarCriativo(ia, entrada)
    } catch (e) {
      // O vídeo é o que mais falha (o modelo recusa o arquivo): tenta de novo só com a imagem e o texto.
      if (!video || motivoDoOpenRouter(e)) return falhaDaIa(c, e)
      console.error("criativos: ia com vídeo", e instanceof Error ? e.message : e)
      try {
        r = await analisarCriativo(ia, { ...entrada, video: null })
      } catch (e2) {
        return falhaDaIa(c, e2)
      }
    }
    waitUntil(registrarUso(job, { empresa: empresa.data, pessoa: pessoa(c), funcionalidade: "criativos", modelo: ia.modelo, uso: r.uso, origem: ia.origem }))
    if (!r.saida) return c.json({ erro: "ia_sem_resposta" }, 502)
    const { data: criadaEm, error: e2 } = await db.rpc("salvar_analise_do_criativo", { p_empresa: empresa.data, p_anuncio: anuncio.data, p_analise: r.saida, p_modelo: ia.modelo, p_origem: ia.origem })
    if (e2) return falha(c, e2)
    return c.json({ analise: { analise: r.saida, modelo: ia.modelo, criadaEm, desatualizada: false } })
  })
}
