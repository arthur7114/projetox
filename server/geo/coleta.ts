import { createHmac, timingSafeEqual } from "node:crypto"

import type { SupabaseClient } from "@supabase/supabase-js"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDoJob } from "../banco.js"
import { enviarAvisoDeFonteParada } from "../email.js"
import { criarDataForSeo, ErroDaDataForSeo, type DataForSeo } from "../dataforseo/cliente.js"
import { cacheDaIa } from "../ia/configuracao.js"
import { escrever } from "../ia/leituras.js"
import { custoEmUsd, registrarUso, type Funcionalidade, type IaPronta } from "../ia/modelo.js"
import { VOZ } from "../ia/textos.js"
import { extrair, type MarcaAcompanhada, type Negocio } from "./extrator.js"
import { achadosDoGeo, acoesDaRegra, chaveDoTitulo, montarPainel, type AcaoNova, type MarcaDoMonitor, type Painel, type PerguntaDoMonitor, type RodadaGuardada } from "./metricas.js"
import { DEFINICAO, tarefaDe, type Motor } from "./motores.js"

// A coleta do Monitor de GEO/AEO (PD-119), no servidor e com a chave secreta (`geo_*` de service_role):
//
//   enviar      as respostas preparadas vão à fila padrão da DataForSEO, uma tarefa por pergunta × IA, com o pingback
//               `/api/geo/retorno?r=<resposta>&s=<assinatura>`; a tarefa e o custo voltam ao banco
//   buscar      o retorno (ou a varredura das que passaram de 50 minutos) lê o resultado (task_get/advanced), guarda o
//               JSON inteiro no Storage (`geo-respostas/<empresa>/<rodada>/<resposta>.json`) e o texto e as fontes no banco
//   extrair     as recebidas passam pelo extrator (apelidos + IA do espaço · PD-120)
//   recomendar  a rodada que fechou ganha as recomendações e as ações da IA (sem IA, as da regra) e os achados do GEO
//               para Precisa de ação (PD-223 · PD-224); as ações não repetem a chave de uma coleta anterior
//
// O job de hora em hora (`/api/tarefas/geo`) roda as quatro etapas até o prazo da função. O custo da DataForSEO e o da
// IA ficam na rodada (`custo_coleta_usd`, `custo_ia_usd`); a tela não mostra custo.

export const BUCKET = "geo-respostas"

/**
 * Os nomes da medição da IA (interno.uso_da_ia, com a origem da chave · PD-131): o check da coluna aceita qualquer nome no
 * formato ^[a-z][a-z-]{2,30}$ (migration da frente IA, Configurações e MCP).
 */
export const GEO = { extracao: "geo-extracao", recomendacoes: "geo-recomendacoes", sugestoes: "geo-sugestoes" } as unknown as Record<"extracao" | "recomendacoes" | "sugestoes", Funcionalidade>

export type Pronto = { job: SupabaseClient; dfs: DataForSeo; segredo: string }

/** O que a coleta precisa: DataForSEO, a chave secreta do banco e o segredo que assina o retorno. */
export function coletaPronta(ambiente: Ambiente): Pronto | null {
  if (!ambiente.dataforseo || !ambiente.fontes) return null
  return { job: bancoDoJob(ambiente, ambiente.fontes.chaveSecreta), dfs: criarDataForSeo(ambiente.dataforseo), segredo: ambiente.fontes.chaveDosTokens }
}

/** A assinatura do retorno de uma resposta: só quem tem o segredo monta o endereço. */
export const assinar = (segredo: string, resposta: string) => createHmac("sha256", segredo).update(`geo:${resposta.toLowerCase()}`).digest("base64url").slice(0, 32)

export function conferir(segredo: string, resposta: string, assinatura: string | undefined): boolean {
  const a = Buffer.from(assinar(segredo, resposta))
  const b = Buffer.from(assinatura ?? "")
  return a.length === b.length && timingSafeEqual(a, b)
}

/** A tarefa ainda está na fila da DataForSEO (40601 entregue ao robô · 40602 na fila). */
const naFila = (e: unknown) => e instanceof ErroDaDataForSeo && (e.codigo === 40601 || e.codigo === 40602)

type ParaEnviar = { resposta: string; empresa: string; rodada: string; motor: Motor; pergunta: string }

/**
 * Manda à fila as respostas preparadas. Devolve quantas foram.
 *
 * Fonte parada (PD-221): a DataForSEO recusou a conta, o login ou o saldo. A resposta que bateu nisso e as seguintes não
 * viram erro: ficam preparadas e voltam à fila (`consultada_em`, 15 minutos). Com a fonte já parada, só uma vai, como
 * sonda; a primeira aceita tira a parada e a fila anda na próxima volta. O time recebe um e-mail quando a fonte para.
 */
export async function enviar(ambiente: Ambiente, p: Pronto, prazo: number): Promise<number> {
  const { data, error } = await p.job.rpc("geo_rodadas_para_enviar", { p_limite: 300 })
  if (error) {
    console.error("geo: fila", error.message)
    return 0
  }
  const { data: parada } = await p.job.rpc("geo_fonte_parada", { p_fonte: "dataforseo" })
  const itens = (data ?? []) as ParaEnviar[]
  const base = ambiente.appUrl
  let enviadas = 0
  let parou: string | null = null
  const resultados: { resposta: string; tarefa?: string; custo?: number; erro?: string }[] = []

  // Uma tarefa por chamada: o cliente recusa o lote inteiro quando uma falha, e a tarefa criada já é cobrada.
  const fila = parada ? itens.slice(0, 1) : [...itens]
  const trabalhador = async () => {
    for (let x = fila.shift(); x; x = fila.shift()) {
      // Fica preparada: volta à fila em 15 minutos.
      if (parou || Date.now() > prazo) continue
      const aviso = base ? `${base}/api/geo/retorno?r=${x.resposta}&s=${assinar(p.segredo, x.resposta)}` : null
      try {
        const [t] = await p.dfs.postar(DEFINICAO[x.motor].envio, [tarefaDe(x.motor, x.pergunta, x.resposta, aviso)])
        if (t?.id) {
          resultados.push({ resposta: x.resposta, tarefa: t.id, custo: t.custo })
          enviadas++
        } else resultados.push({ resposta: x.resposta, erro: "sem_tarefa" })
      } catch (e) {
        const ex = e instanceof ErroDaDataForSeo ? e : null
        console.error("geo: envio", x.motor, ex ? `${ex.codigo} ${ex.message}` : e)
        if (ex?.contaParada) parou = String(ex.codigo)
        else resultados.push({ resposta: x.resposta, erro: `envio_${ex?.codigo ?? "falhou"}` })
      }
    }
  }
  await Promise.all(Array.from({ length: parada ? 1 : 8 }, trabalhador))
  if (parou) await avisarParada(ambiente, p, parou)
  else if (parada && enviadas > 0) {
    const { error: e3 } = await p.job.rpc("geo_fonte_voltou", { p_fonte: "dataforseo" })
    if (e3) console.error("geo: fonte voltou", e3.message)
  }
  for (let i = 0; i < resultados.length; i += 100) {
    const { error: e2 } = await p.job.rpc("geo_registrar_envio", { p_itens: resultados.slice(i, i + 100) })
    if (e2) console.error("geo: registrar envio", e2.message)
  }
  return enviadas
}

/** Grava a parada da DataForSEO e, quando ela acabou de parar, manda o e-mail ao time (`EMAIL_DOS_PEDIDOS`). */
async function avisarParada(ambiente: Ambiente, p: Pronto, motivo: string) {
  const { data: nova, error } = await p.job.rpc("geo_fonte_parou", { p_fonte: "dataforseo", p_motivo: motivo })
  if (error) {
    console.error("geo: fonte parou", error.message)
    return
  }
  if (nova === true && ambiente.emailDosPedidos) {
    await enviarAvisoDeFonteParada(ambiente, { para: ambiente.emailDosPedidos, fonte: "DataForSEO", motivo }).catch((e) => console.error("geo: e-mail da parada", e))
  }
}

type NaFila = { resposta: string; empresa: string; rodada: string; motor: Motor; tarefa: string | null; estado?: string }

/** Guarda o JSON da DataForSEO no Storage (cria o bucket privado na primeira vez). Falha aqui não perde a resposta. */
async function guardarBruto(job: SupabaseClient, caminho: string, resultado: unknown): Promise<string | null> {
  const corpo = JSON.stringify(resultado)
  const subir = () => job.storage.from(BUCKET).upload(caminho, corpo, { contentType: "application/json", upsert: true })
  let { error } = await subir()
  if (error && /not found|bucket/i.test(error.message)) {
    await job.storage.createBucket(BUCKET, { public: false }).catch(() => null)
    ;({ error } = await subir())
  }
  if (error) {
    console.error("geo: bruto", error.message)
    return null
  }
  return caminho
}

/** Lê o resultado de uma tarefa e grava. "na_fila" quando a DataForSEO ainda não terminou. */
export async function buscar(p: Pronto, x: NaFila): Promise<"gravada" | "na_fila" | "falhou" | "ignorada"> {
  if (!x.tarefa || (x.estado && x.estado !== "aguardando")) return "ignorada"
  const def = DEFINICAO[x.motor]
  let resultado: unknown[]
  let custo: number
  try {
    const [t] = await p.dfs.ler(def.leitura(x.tarefa))
    resultado = t?.resultado ?? []
    custo = t?.custo ?? 0
  } catch (e) {
    if (naFila(e)) return "na_fila"
    const codigo = e instanceof ErroDaDataForSeo ? e.codigo : null
    console.error("geo: leitura", x.motor, codigo, e instanceof Error ? e.message : e)
    // Erro passageiro (rede, 5xx): a varredura tenta de novo em meia hora; erro da tarefa, falha.
    if (codigo && codigo >= 40000 && codigo < 50000) {
      await p.job.rpc("geo_falhar_resposta", { p_resposta: x.resposta, p_erro: `tarefa_${codigo}` })
      return "falhou"
    }
    return "na_fila"
  }
  const lida = def.ler(resultado)
  const bruto = await guardarBruto(p.job, `${x.empresa}/${x.rodada}/${x.resposta}.json`, resultado)
  const { error } = await p.job.rpc("geo_gravar_resposta", {
    p_resposta: x.resposta,
    p_texto: lida.texto,
    p_bruto: bruto,
    p_modelo: lida.modelo,
    p_custo: custo,
    p_citacoes: lida.fontes.map((f) => ({ url: f.url, titulo: f.titulo })),
  })
  if (error) {
    console.error("geo: gravar", error.message)
    return "falhou"
  }
  return "gravada"
}

/** O retorno de uma resposta (pingback): busca, grava e já extrai, se der. */
export async function aoRetornar(ambiente: Ambiente, p: Pronto, resposta: string, prazo: number): Promise<void> {
  const { data } = await p.job.rpc("geo_resposta_na_fila", { p_resposta: resposta })
  if (!data) return
  const r = await buscar(p, data as NaFila)
  if (r === "gravada") await extrairRecebidas(ambiente, p.job, prazo, 3)
}

type ParaExtrair = {
  resposta: string
  empresa: string
  rodada: string
  motor: Motor
  pergunta: string
  texto: string
  marcas: MarcaAcompanhada[]
  negocio: Negocio | null
}

/** Extrai as recebidas até o prazo. Devolve quantas. */
export async function extrairRecebidas(ambiente: Ambiente, job: SupabaseClient, prazo: number, limite = 40): Promise<number> {
  const { data, error } = await job.rpc("geo_respostas_para_extrair", { p_limite: limite })
  if (error) {
    console.error("geo: extrair", error.message)
    return 0
  }
  const iaDe = cacheDaIa(ambiente, job)
  const fila = [...((data ?? []) as ParaExtrair[])]
  let feitas = 0
  const trabalhador = async () => {
    for (let x = fila.shift(); x; x = fila.shift()) {
      // Uma extração leva até uns 20 segundos.
      if (Date.now() > prazo - 30_000) return
      try {
        const ia = await iaDe(x.empresa).catch(() => null)
        const e = await extrair(ia, { pergunta: x.pergunta, texto: x.texto, marcas: x.marcas , negocio: x.negocio }).catch((erro) => {
          console.error("geo: ia da extração", erro)
          return extrair(null, { pergunta: x.pergunta, texto: x.texto, marcas: x.marcas , negocio: x.negocio })
        })
        const { error: e2 } = await job.rpc("geo_gravar_extracao", { p_resposta: x.resposta, p_extrator: e.extrator, p_mencoes: e.mencoes, p_custo_ia: Number(e.custoUsd.toFixed(6)) })
        if (e2) console.error("geo: gravar extração", e2.message)
        else feitas++
        if (ia) await registrarUso(job, { empresa: x.empresa, pessoa: null, funcionalidade: GEO.extracao, modelo: ia.modelo, uso: e.uso, origem: ia.origem })
      } catch (erro) {
        console.error("geo: extração", x.resposta, erro)
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, trabalhador))
  return feitas
}

const Recomendacoes = z.object({
  itens: z
    .array(
      z.object({
        titulo: z.string().describe("A ação em poucas palavras, até 80 caracteres."),
        porque: z.string().describe("O dado que sustenta: a pergunta, a IA, o concorrente ou a fonte. Até 200 caracteres."),
        acao: z.string().describe("O que fazer, concreto. Até 200 caracteres."),
        grupo: z.enum(["conteudo", "fontes", "tecnico"]).describe("conteudo: página ou texto no site; fontes: estar num site que as IAs citam; tecnico: ajuste no site."),
        oportunidade: z.enum(["alta", "media", "baixa"]).describe("alta quando atinge perguntas de compra ou várias IAs, ou onde o concorrente aparece."),
        perguntas: z.array(z.number().int()).describe("Os números (n) das perguntas de perguntasSemAMarca que a ação resolve; vazio se nenhuma."),
      }),
    )
    .describe("De 3 a 5 recomendações, da mais forte para a mais fraca."),
})

const cortar = (s: string, n: number) => {
  const t = s.replace(/\s+/g, " ").trim()
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t
}

function sistemaDasRecomendacoes(): string {
  return [
    "Você escreve as recomendações do Monitor de GEO/AEO da The Growth: o que a empresa pode fazer para aparecer mais nas respostas do ChatGPT, do Gemini e do Google com IA.",
    "Você recebe o resultado da última coleta: a presença da marca em cada IA, quem aparece, as perguntas em que a marca não aparece e quem aparece nelas, e as fontes que as IAs citam.",
    "Cada recomendação parte de um dado do resultado (uma pergunta, uma IA, um concorrente, uma fonte) e diz uma ação concreta: conteúdo para o site, presença numa fonte citada, comparativo, perguntas frequentes, avaliações.",
    "Diga o grupo, a oportunidade e as perguntas (pelo número n) que cada ação resolve.",
    "Não fale em posição nem em ranking. Não invente dado que não está no resultado.",
    "Entregue chamando a ferramenta escrever_recomendacoes uma vez.",
    VOZ,
  ].join("\n")
}

/** As recomendações das rodadas que fecharam a coleta. Sem IA, conclui sem elas (a leitura usa as da regra). */
export async function recomendar(ambiente: Ambiente, job: SupabaseClient, prazo: number): Promise<number> {
  const { data } = await job.rpc("geo_rodadas_para_recomendar", { p_limite: 5 })
  const iaDe = cacheDaIa(ambiente, job)
  let feitas = 0
  for (const { rodada, empresa } of (data ?? []) as { rodada: string; empresa: string }[]) {
    if (Date.now() > prazo - 60_000) break
    let itens: { titulo: string; porque: string; acao: string }[] | null = null
    let custo = 0
    try {
      const ia: IaPronta | null = await iaDe(empresa).catch(() => null)
      const { data: ctx } = await job.rpc("geo_resultados_do_job", { p_empresa: empresa })
      const c = ctx as ContextoDoJob | null
      const painel = c ? montarPainel(c.rodadas, c.marcas, c.perguntas) : null
      const semAMarca = painel?.perguntas.filter((q) => Object.values(q.motores).some((m) => m.estado === "nao_aparece")).slice(0, 15) ?? []
      let acoesDaIa: AcaoNova[] = []
      if (ia && c && painel && painel.respostas.validas > 0) {
        const resumo = {
          presenca: painel.presenca,
          participacao: painel.participacao,
          porMotor: painel.porMotor,
          marcas: painel.marcas,
          perguntasSemAMarca: semAMarca.map((q, n) => ({ n, pergunta: q.texto, quemAparece: [...new Set(Object.values(q.motores).flatMap((m) => m.quem))].slice(0, 6) })),
          fontes: painel.dominios.slice(0, 12).map((d) => ({ dominio: d.dominio, respostas: d.respostas, de: d.marca?.nome ?? null })),
        }
        const r = await escrever(ia, "escrever_recomendacoes", "Entrega as recomendações do Monitor de GEO/AEO.", Recomendacoes, sistemaDasRecomendacoes(),
          `Empresa: ${c.empresa.nome}${c.empresa.segmento ? ` (${c.empresa.segmento})` : ""}. A marca dela no monitor: ${c.marcas.find((m) => m.tipo === "propria")?.nome ?? c.empresa.nome}.\n\n${JSON.stringify(resumo)}`)
        custo = custoEmUsd(r.uso, ia.modelo)
        await registrarUso(job, { empresa, pessoa: null, funcionalidade: GEO.recomendacoes, modelo: ia.modelo, uso: r.uso, origem: ia.origem })
        const daIa = r.saida?.itens.filter((i) => i.titulo && i.acao).slice(0, 5) ?? []
        itens = daIa.map((i) => ({ titulo: cortar(i.titulo, 80), porque: cortar(i.porque, 200), acao: cortar(i.acao, 200) }))
        if (!itens.length) itens = null
        acoesDaIa = daIa.map((i) => {
          const ids = [...new Set(i.perguntas.map((n) => semAMarca[n]?.id).filter((x): x is string => !!x))]
          return {
            chave: i.grupo === "conteudo" && ids.length === 1 ? `pergunta:${ids[0]}` : chaveDoTitulo(i.titulo),
            grupo: i.grupo,
            oportunidade: i.oportunidade,
            titulo: cortar(i.titulo, 120),
            porque: cortar(i.porque, 300),
            acao: cortar(i.acao, 300),
            perguntas: ids,
            dominio: null,
            origem: "ia" as const,
          }
        })
      }
      if (c && painel && painel.respostas.validas > 0) await gravarAcoesEAchados(job, rodada, empresa, c, painel, acoesDaIa)
    } catch (e) {
      console.error("geo: recomendações", rodada, e)
    }
    const { error } = await job.rpc("geo_concluir_rodada", { p_rodada: rodada, p_recomendacoes: itens, p_custo_ia: Number(custo.toFixed(6)) })
    if (error) console.error("geo: concluir", error.message)
    else feitas++
  }
  return feitas
}

type ContextoDoJob = { empresa: { nome: string; segmento: string | null }; rodadas: RodadaGuardada[]; marcas: MarcaDoMonitor[]; perguntas: PerguntaDoMonitor[] }

/** As ações (as da IA primeiro, completadas pelas da regra sem repetir a chave) e os achados da coleta que fecha. */
async function gravarAcoesEAchados(job: SupabaseClient, rodada: string, empresa: string, c: ContextoDoJob, painel: Painel, daIa: AcaoNova[]) {
  const propria = c.marcas.find((m) => m.tipo === "propria")
  // A regra completa a IA sem repetir: nem a mesma chave, nem uma pergunta que uma ação da IA já resolve.
  const vistas = new Set(daIa.map((a) => a.chave))
  const cobertas = new Set(daIa.flatMap((a) => a.perguntas))
  const daRegra = acoesDaRegra(painel, propria).filter((a) => !vistas.has(a.chave) && !a.perguntas.some((q) => cobertas.has(q)))
  const acoes = [...daIa, ...daRegra].slice(0, 8)
  const { error: e1 } = await job.rpc("geo_gravar_acoes", { p_rodada: rodada, p_acoes: acoes })
  if (e1) console.error("geo: ações", e1.message)
  const fechadas = c.rodadas.filter((r) => r.estado !== "coletando")
  const atual = fechadas.at(-1)
  if (!atual) return
  const anterior = fechadas.length > 1 ? fechadas.at(-2)! : null
  const { error: e2 } = await job.rpc("geo_registrar_achados", { p_empresa: empresa, p_itens: achadosDoGeo(painel, atual, anterior, c.marcas) })
  if (e2) console.error("geo: achados", e2.message)
}

export type ResumoDoGeo = { enviadas: number; buscadas: number; extraidas: number; concluidas: number }

/** A rodada do job: manda o que está preparado, busca o que atrasou, extrai e fecha as rodadas, até o prazo. */
export async function rodarGeo(ambiente: Ambiente, prazo: number): Promise<ResumoDoGeo | null> {
  const p = coletaPronta(ambiente)
  if (!p) return null
  const resumo: ResumoDoGeo = { enviadas: 0, buscadas: 0, extraidas: 0, concluidas: 0 }
  resumo.enviadas = await enviar(ambiente, p, prazo - 120_000)
  const { data } = await p.job.rpc("geo_respostas_atrasadas", { p_limite: 100 })
  const atrasadas = [...((data ?? []) as NaFila[])]
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let x = atrasadas.shift(); x && Date.now() < prazo - 90_000; x = atrasadas.shift()) {
        if ((await buscar(p, x)) === "gravada") resumo.buscadas++
      }
    }),
  )
  resumo.extraidas = await extrairRecebidas(ambiente, p.job, prazo)
  resumo.concluidas = await recomendar(ambiente, p.job, prazo)
  return resumo
}
