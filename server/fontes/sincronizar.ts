import type { SupabaseClient } from "@supabase/supabase-js"

import type { Ambiente, ConfigDaMeta } from "../ambiente.js"
import { bancoDoJob } from "../banco.js"
import { criarCofre } from "./cofre.js"
import type { Conector, LinhaDeFonte } from "./conector.js"
import { conectorPara } from "./conectores.js"
import { criarMeta, ErroDaFonte, somarDias, type ClienteDaMeta, type Entidade, type LinhaDoDia } from "./meta.js"

// Sincronização das fontes (fase 2 do ADR-002 · PD-082). O Supabase Cron chama o job a cada hora
// (supabase/migrations/*_agenda.sql); cada chamada pega da fila as conexões na hora (`fontes_a_sincronizar`, com prazo
// para duas chamadas não pegarem a mesma) e importa em janelas de 30 dias, sempre até hoje (o dia de hoje vai parcial
// e se completa nas rodadas seguintes):
//
//   primeira sincronização   do início do histórico até hoje, janela a janela; cada janela já fica gravada, e a
//                            próxima rodada continua de onde parou (o job, a tela de Integrações ou a lacuna aberta
//                            puxam a rodada seguinte)
//   de hora                  os últimos 3 dias de novo: hoje, que ainda muda, e a atribuição tardia de ontem; depois
//                            dos dias de todas as conexões, as miniaturas que faltam (PD-160), com o tempo que sobrar
//   revisão, 1x por dia      os últimos 28 dias de novo: a Meta ainda corrige o dado até 28 dias depois
//
// Datas no fuso da conta. As fontes novas (GA4, Search Console, Nuvemshop, RD Station CRM e HubSpot · PD-126) andam na
// mesma fila, com as mesmas rodadas: cada janela troca as métricas dela em `fonte_dias`, e o retrato do CRM (as etapas)
// é tirado na primeira sincronização e na revisão diária.

/** PD-081: 13 meses cobrem "vs mesmo período do ano anterior" num período de 30 dias. */
export const HISTORICO_EM_MESES = 13
const JANELA_EM_DIAS = 30
const DIAS_QUE_AINDA_MUDAM = 28
const DIAS_DA_RODADA_DE_HORA = 3
/** Idade e gênero por anúncio e dia (PD-154): só os últimos 30 dias de cada rodada, porque o recorte multiplica as linhas. */
const DIAS_DO_PUBLICO = 30
/** A revisão de 28 dias roda na primeira rodada depois de 20 h da anterior: uma vez por dia, sem horário fixo. */
const HORAS_ENTRE_REVISOES = 20
/** A próxima rodada fica para daqui a 50 min: a agenda chama no minuto 5 de cada hora e sempre a encontra na hora. */
const MINUTOS_ATE_A_PROXIMA = 50

type NaFila = {
  id: string
  empresa_id: string
  fonte: string
  estado: "primeira_sincronizacao" | "ativa" | "erro"
  conta_id: string
  moeda: string | null
  fuso: string | null
  historico_desde: string | null
  sincronizada_ate: string | null
  ultima_sincronizacao_em: string | null
  revisada_em: string | null
  cifrado: string | null
  expira_em: string | null
}

export type Resumo = { conexoes: number; janelas: number; linhas: number; falhas: number }

/** "AAAA-MM-DD" de hoje no fuso da conta. */
export function hojeNoFuso(fuso: string | null, agora = new Date()): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: fuso ?? "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(agora)
  } catch {
    return agora.toISOString().slice(0, 10)
  }
}

/** Primeiro dia do histórico de uma conta que acabou de ser escolhida. */
export function inicioDoHistorico(fuso: string | null, agora = new Date()): string {
  const d = new Date(`${hojeNoFuso(fuso, agora)}T00:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() - HISTORICO_EM_MESES)
  return d.toISOString().slice(0, 10)
}

/** Quando a conexão volta para a fila depois de uma rodada completa. */
export const proximaRodada = (agora = new Date()) => new Date(agora.getTime() + MINUTOS_ATE_A_PROXIMA * 60_000)

type TipoDeRodada = "primeira" | "revisao" | "hora"

/** Primeira sincronização; revisão quando a última passou de 20 h (ou nunca houve); senão, a de hora. */
export function tipoDaRodada(c: Pick<NaFila, "estado" | "revisada_em">, agora = new Date()): TipoDeRodada {
  if (c.estado === "primeira_sincronizacao") return "primeira"
  if (!c.revisada_em || agora.getTime() - new Date(c.revisada_em).getTime() >= HORAS_ENTRE_REVISOES * 3_600_000) return "revisao"
  return "hora"
}

const min = (a: string, b: string) => (a < b ? a : b)
const max = (a: string, b: string) => (a > b ? a : b)

/** Até quantas miniaturas uma rodada copia e quanto tempo dela isso pode levar (o resto fica para a próxima rodada). */
const MINIATURAS_POR_RODADA = 80
const TEMPO_DAS_MINIATURAS_MS = 25_000
/** Na rodada de hora, as miniaturas só começam se sobrar isto do tempo da rodada (a importação dos dias vem antes). */
const SOBRA_PARA_AS_MINIATURAS_MS = 8_000
const BUCKET = "criativos"
const EXTENSAO: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" }

export type MiniaturasDaRodada = { copiadas: number; tentadas: number }

/**
 * Copia para o Storage as miniaturas dos anúncios que precisam (PD-107): sem cópia, criativo trocado ou cópia velha
 * (`fonte_miniaturas_a_copiar`). O endereço da Meta expira; a cópia fica no bucket público `criativos`, em
 * `<conexão>/<anúncio>-<criativo>.<ext>`, e o banco guarda o endereço público. Falha numa imagem não para a
 * sincronização. O que não deu cópia fica anotado como tentado, com o formato (PD-160): o anúncio sem imagem na Meta,
 * o que falhou ao baixar e, quando a rodada sabe quais estavam sem miniatura (`pendentes`), o que a Meta não listou
 * (o arquivado). Esses só voltam a ser buscados depois de 20 h; o que ficou de fora pelo limite ou pelo tempo, não.
 */
export async function copiarMiniaturas(
  banco: SupabaseClient,
  meta: Pick<ClienteDaMeta, "baixarImagem">,
  conexao: string,
  entidades: Entidade[],
  ate: number,
  pendentes: string[] = [],
): Promise<MiniaturasDaRodada> {
  const anuncios = entidades.filter((e) => e.nivel === "anuncio")
  // Os anúncios no ar primeiro: com o lote limitado, a miniatura que a tela mostra hoje chega antes.
  const comImagem = anuncios.filter((e) => e.imagem).sort((a, b) => Number(b.status === "ACTIVE") - Number(a.status === "ACTIVE"))
  const tentadas = new Map<string, Entidade["formato"]>()
  // Sem imagem na Meta: nada a copiar; o formato, quando veio, fica gravado.
  for (const e of anuncios) if (!e.imagem) tentadas.set(e.id, e.formato)
  // Sem miniatura no banco e fora da lista da Meta (arquivado, excluído): a Meta não dá a imagem.
  const listados = new Set(anuncios.map((e) => e.id))
  for (const id of pendentes) if (!listados.has(id)) tentadas.set(id, undefined)

  const feitas: { id: string; criativo: string; url: string; formato: string }[] = []
  if (comImagem.length) {
    // Todos os que precisam, na ordem acima (o banco não garante a ordem); a rodada copia até o limite ou o tempo.
    const ordem = new Map(comImagem.map((e, i) => [e.id, i]))
    const pedir = (((await chamar(banco, "fonte_miniaturas_a_copiar", {
      p_conexao: conexao,
      p_linhas: comImagem.map((e) => ({ id: e.id, criativo: e.imagem?.criativo })),
      p_limite: 500,
    })) ?? []) as string[]).sort((a, b) => (ordem.get(a) ?? 0) - (ordem.get(b) ?? 0))
    const porId = new Map(comImagem.map((e) => [e.id, e]))
    for (const id of pedir.slice(0, MINIATURAS_POR_RODADA)) {
      if (Date.now() > ate) break
      const img = porId.get(id)?.imagem
      if (!img) continue
      const baixada = await meta.baixarImagem(img.origem)
      if (!baixada) {
        tentadas.set(id, img.formato)
        continue
      }
      const caminho = `${conexao}/${id.replace(/\W/g, "")}-${img.criativo.replace(/\W/g, "")}.${EXTENSAO[baixada.tipo] ?? "jpg"}`
      const { error } = await banco.storage.from(BUCKET).upload(caminho, baixada.bytes, { contentType: baixada.tipo, upsert: true, cacheControl: "604800" })
      if (error) {
        console.error("sincronizar: miniatura", id, error.message)
        tentadas.set(id, img.formato)
        continue
      }
      const url = banco.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl
      feitas.push({ id, criativo: img.criativo, url, formato: img.formato })
    }
    if (feitas.length) await chamar(banco, "fonte_gravar_miniaturas", { p_conexao: conexao, p_linhas: feitas })
  }
  // A anotação é da migration de 20/10 (PD-160): sem ela no banco, a cópia segue e a anotação fica para depois.
  if (tentadas.size)
    await chamar(banco, "fonte_marcar_miniaturas_tentadas", { p_conexao: conexao, p_linhas: [...tentadas].map(([id, formato]) => ({ id, ...(formato ? { formato } : {}) })) }).catch((e) =>
      console.error("sincronizar: miniaturas tentadas", conexao, e instanceof Error ? e.message : e),
    )
  return { copiadas: feitas.length, tentadas: tentadas.size }
}

/**
 * Os anúncios da conexão ainda sem miniatura e sem tentativa recente (PD-160). Sem a função no banco, nenhum: a rodada
 * de hora segue como antes.
 */
async function anunciosSemMiniatura(banco: SupabaseClient, conexao: string): Promise<string[]> {
  const { data, error } = await banco.rpc("fonte_anuncios_sem_miniatura", { p_conexao: conexao, p_limite: 500 })
  if (error) {
    if (error.code !== "PGRST202") console.error("sincronizar: anúncios sem miniatura", conexao, error.message)
    return []
  }
  return (data ?? []) as string[]
}

/**
 * As miniaturas da rodada de hora (PD-160): com anúncio sem miniatura, busca os criativos na Meta e copia um lote, com o
 * que sobrou do tempo da rodada (até 25 s), depois da importação dos dias. Sem anúncio pendente, nem chama a Meta.
 */
async function miniaturasDaRodadaDeHora(banco: SupabaseClient, meta: ClienteDaMeta, token: string, c: NaFila, fim: number): Promise<void> {
  if (fim - Date.now() < SOBRA_PARA_AS_MINIATURAS_MS) return
  const pendentes = await anunciosSemMiniatura(banco, c.id)
  if (!pendentes.length) return
  const entidades = await meta.entidades(token, c.conta_id, c.moeda)
  const r = await copiarMiniaturas(banco, meta, c.id, entidades, Math.min(fim - 5_000, Date.now() + TEMPO_DAS_MINIATURAS_MS), pendentes)
  console.log(`sincronizar: miniaturas da rodada de hora ${c.id}: ${r.copiadas} copiadas, ${r.tentadas} sem imagem (${pendentes.length} pendentes)`)
}

/** Nomes que só as métricas trazem (campanha arquivada não vem na lista de campanhas): gravados sem status. */
function nomesDasMetricas(linhas: LinhaDoDia[]): Entidade[] {
  const vistos = new Map<string, Entidade>()
  for (const { nomes: n, ...l } of linhas) {
    if (n.campanha) vistos.set(`c${l.campanha}`, { nivel: "campanha", id: l.campanha, nome: n.campanha })
    if (n.conjunto) vistos.set(`s${l.conjunto}`, { nivel: "conjunto", id: l.conjunto, pai: l.campanha, nome: n.conjunto })
    if (n.anuncio) vistos.set(`a${l.anuncio}`, { nivel: "anuncio", id: l.anuncio, pai: l.conjunto, nome: n.anuncio })
  }
  return [...vistos.values()]
}

async function chamar(banco: SupabaseClient, funcao: string, args: Record<string, unknown>) {
  const { data, error } = await banco.rpc(funcao, args)
  if (error) throw new Error(`banco: ${funcao}: ${error.message}`)
  return data
}

async function gravarEmLotes(banco: SupabaseClient, funcao: string, conexao: string, conta: string, linhas: unknown[]) {
  for (let i = 0; i < linhas.length; i += 1000) await chamar(banco, funcao, { p_conexao: conexao, p_conta: conta, p_linhas: linhas.slice(i, i + 1000) })
}

/**
 * Uma rodada da fila. `empresa`: só as conexões dela (a carona da tela). `orcamentoMs`: tempo desta rodada; o que
 * não coube fica na fila para a próxima.
 */
export async function sincronizarFila(ambiente: Ambiente, opcoes: { empresa?: string; limite: number; orcamentoMs: number }): Promise<Resumo> {
  const fontes = ambiente.fontes
  const resumo: Resumo = { conexoes: 0, janelas: 0, linhas: 0, falhas: 0 }
  if (!fontes) return resumo
  const banco = bancoDoJob(ambiente, fontes.chaveSecreta)
  const cofre = criarCofre(fontes.chaveDosTokens)
  const fim = Date.now() + opcoes.orcamentoMs
  const prazo = `${Math.ceil(opcoes.orcamentoMs / 1000) + 60} seconds`

  const fila = (await chamar(banco, "fontes_a_sincronizar", { p_limite: opcoes.limite, p_prazo: prazo, p_empresa: opcoes.empresa ?? null })) as NaFila[]
  // As miniaturas que faltam nas rodadas de hora (PD-160): depois dos dias de todas as conexões, com o tempo que sobrar.
  const depois: { conexao: string; fazer: () => Promise<void> }[] = []
  for (const c of fila) {
    resumo.conexoes++
    const conector = c.fonte === "meta_ads" ? null : conectorPara(fontes, c.fonte)
    // Fonte sem o app neste deploy: fica na fila e volta quando o app for configurado.
    if (c.fonte === "meta_ads" ? !fontes.meta : !conector) continue
    const tipo = tipoDaRodada(c)
    try {
      const r: { janelas: number; linhas: number; depois?: () => Promise<void> } = conector ? await sincronizarFonte(banco, conector, cofre, c, fim) : await sincronizarMeta(banco, fontes.meta!, cofre, c, fim)
      resumo.janelas += r.janelas
      resumo.linhas += r.linhas
      if (r.depois) depois.push({ conexao: c.id, fazer: r.depois })
    } catch (e) {
      resumo.falhas++
      const erro = e instanceof ErroDaFonte ? e : null
      const expirada = erro?.tipo === "expirada" || erro?.tipo === "permissao"
      // Limite de uso da fonte: volta em 15 min (a tela aberta puxa); outro erro: na rodada da hora seguinte.
      const espera = erro?.tipo === "limite" ? 15 : 60
      console.error("sincronizar:", c.id, erro?.codigo ?? "", e instanceof Error ? e.message : e)
      await chamar(banco, "fonte_falhou", {
        p_conexao: c.id,
        p_tipo: tipo,
        p_expirada: expirada,
        p_mensagem: erro ? `${erro.tipo}${erro.codigo ? ` ${erro.codigo}` : ""}: ${erro.message}` : "erro interno",
        p_proxima: new Date(Date.now() + espera * 60_000).toISOString(),
      }).catch((x) => console.error("sincronizar: fonte_falhou:", x))
    }
  }
  for (const d of depois) {
    if (fim - Date.now() < SOBRA_PARA_AS_MINIATURAS_MS) break
    await d.fazer().catch((e) => console.error("sincronizar: miniaturas da rodada de hora", d.conexao, e instanceof Error ? e.message : e))
  }
  return resumo
}

async function sincronizarMeta(banco: SupabaseClient, cfg: ConfigDaMeta, cofre: ReturnType<typeof criarCofre>, c: NaFila, fim: number) {
  if (!c.cifrado) throw new ErroDaFonte("sem token", "expirada")
  if (c.expira_em && new Date(c.expira_em).getTime() <= Date.now()) throw new ErroDaFonte("token vencido", "expirada")
  const token = cofre.decifrar(c.cifrado)
  const meta = criarMeta(cfg)
  const tipo = tipoDaRodada(c)
  const primeira = tipo === "primeira"
  const hoje = hojeNoFuso(c.fuso)
  const desde = c.historico_desde ?? inicioDoHistorico(c.fuso)

  // De onde esta rodada começa: na primeira, do dia seguinte ao último importado; na de hora, 3 dias atrás, e na
  // revisão, 28 (ou do último importado, se a conexão ficou parada mais tempo que isso).
  const reimportar = somarDias(hoje, -((tipo === "revisao" ? DIAS_QUE_AINDA_MUDAM : DIAS_DA_RODADA_DE_HORA) - 1))
  let de = primeira
    ? (c.sincronizada_ate ? somarDias(c.sincronizada_ate, 1) : desde)
    : max(desde, c.sincronizada_ate ? min(somarDias(c.sincronizada_ate, 1), reimportar) : desde)

  // Campanhas, conjuntos e anúncios: no começo da primeira sincronização e na revisão. Na de hora, o nome do que for
  // novo vem nas métricas.
  if (tipo === "revisao" || (primeira && !c.sincronizada_ate)) {
    const entidades = await meta.entidades(token, c.conta_id, c.moeda)
    await gravarEmLotes(banco, "fonte_gravar_entidades", c.id, c.conta_id, entidades)
    // O público de cada conjunto (PD-154): sem a função no banco ainda, a rodada segue.
    const publicos = entidades.filter((e) => e.nivel === "conjunto" && e.publico).map((e) => ({ id: e.id, publico: e.publico }))
    if (publicos.length)
      await gravarEmLotes(banco, "fonte_gravar_publicos_dos_conjuntos", c.id, c.conta_id, publicos).catch((e) =>
        console.error("sincronizar: públicos dos conjuntos", c.id, e instanceof Error ? e.message : e),
      )
    // As miniaturas, com uma fatia do tempo da rodada: a importação dos dias vem antes de tudo.
    const pendentes = await anunciosSemMiniatura(banco, c.id)
    await copiarMiniaturas(banco, meta, c.id, entidades, Math.min(fim - 5_000, Date.now() + TEMPO_DAS_MINIATURAS_MS), pendentes).catch((e) =>
      console.error("sincronizar: miniaturas", c.id, e instanceof Error ? e.message : e),
    )
  }
  // Na de hora, as miniaturas que faltam ficam para depois dos dias de todas as conexões da fila (PD-160).
  const depois = tipo === "hora" ? () => miniaturasDaRodadaDeHora(banco, meta, token, c, fim) : undefined

  let janelas = 0
  let linhas = 0
  let tamanho = JANELA_EM_DIAS
  // Nada entre o último dia importado e hoje: a rodada só fecha.
  if (de > hoje) {
    await chamar(banco, "fonte_concluir_rodada", { p_conexao: c.id, p_tipo: tipo, p_de: null, p_ate: c.sincronizada_ate ?? somarDias(desde, -1), p_linhas: 0, p_concluiu: true, p_proxima: proximaRodada().toISOString() })
    return { janelas, linhas, depois }
  }
  while (de <= hoje) {
    if (Date.now() > fim) {
      // Sem tempo: a conexão volta para a fila já, e a próxima rodada continua daqui.
      await chamar(banco, "fonte_concluir_rodada", { p_conexao: c.id, p_tipo: tipo, p_de: null, p_ate: somarDias(de, -1), p_linhas: 0, p_concluiu: false, p_proxima: new Date().toISOString() })
      return { janelas, linhas }
    }
    const ate = min(somarDias(de, tamanho - 1), hoje)
    let dias: LinhaDoDia[]
    try {
      dias = await meta.dias(token, c.conta_id, de, ate)
    } catch (e) {
      // Dado demais numa chamada (código 100, subcódigo 1487534) ou tempo esgotado: janela menor e de novo.
      if (e instanceof ErroDaFonte && e.tipo === "outro" && tamanho > 1 && (e.subcodigo === 1487534 || e.codigo === 1 || e.codigo === 2)) {
        tamanho = tamanho > 7 ? 7 : 1
        continue
      }
      throw e
    }
    await gravarEmLotes(banco, "fonte_gravar_nomes", c.id, c.conta_id, nomesDasMetricas(dias))
    await gravarEmLotes(banco, "fonte_gravar_dias", c.id, c.conta_id, dias)
    // Idade e gênero (PD-154), só dos últimos 30 dias: falha aqui não derruba a rodada.
    const desdePublico = somarDias(hoje, -(DIAS_DO_PUBLICO - 1))
    if (ate >= desdePublico) {
      await meta
        .publico(token, c.conta_id, max(de, desdePublico), ate)
        .then((p) => gravarEmLotes(banco, "fonte_gravar_publico", c.id, c.conta_id, p))
        .catch((e) => console.error("sincronizar: idade e gênero", c.id, e instanceof Error ? e.message : e))
    }
    const acabou = ate >= hoje
    await chamar(banco, "fonte_concluir_rodada", {
      p_conexao: c.id,
      p_tipo: tipo,
      p_de: de,
      p_ate: ate,
      p_linhas: dias.length,
      p_concluiu: acabou,
      // Entre janelas a conexão segue com esta rodada (o prazo da fila); a última marca a próxima.
      p_proxima: acabou ? proximaRodada().toISOString() : new Date(fim + 60_000).toISOString(),
    })
    janelas++
    linhas += dias.length
    de = somarDias(ate, 1)
  }
  return { janelas, linhas, depois }
}

/** Linhas em lotes de 1000; o primeiro lote limpa a janela nos recortes dados. */
async function gravarMetricas(banco: SupabaseClient, c: NaFila, de: string, ate: string, recortes: string[], linhas: LinhaDeFonte[]) {
  const corpo = linhas.map((l) => ({ recorte: l.recorte, chave: l.chave ?? "", dia: l.dia, valores: l.valores }))
  for (let i = 0; i === 0 || i < corpo.length; i += 1000)
    await chamar(banco, "fonte_gravar_metricas", { p_conexao: c.id, p_conta: c.conta_id, p_de: de, p_ate: ate, p_recortes: recortes, p_limpar: i === 0, p_linhas: corpo.slice(i, i + 1000) })
}

/** Uma rodada de uma fonte nova: as mesmas janelas da Meta, com as linhas do conector em `fonte_dias`. */
async function sincronizarFonte(banco: SupabaseClient, conector: Conector, cofre: ReturnType<typeof criarCofre>, c: NaFila, fim: number) {
  if (!c.cifrado) throw new ErroDaFonte("sem token", "expirada")
  const token = await conector.acesso(cofre.decifrar(c.cifrado))
  const tipo = tipoDaRodada(c)
  const primeira = tipo === "primeira"
  const hoje = hojeNoFuso(c.fuso)
  const desde = c.historico_desde ?? inicioDoHistorico(c.fuso)
  const reimportar = somarDias(hoje, -((tipo === "revisao" ? DIAS_QUE_AINDA_MUDAM : DIAS_DA_RODADA_DE_HORA) - 1))
  let de = primeira
    ? (c.sincronizada_ate ? somarDias(c.sincronizada_ate, 1) : desde)
    : max(desde, c.sincronizada_ate ? min(somarDias(c.sincronizada_ate, 1), reimportar) : desde)

  // O retrato (as etapas abertas do CRM): no começo da primeira sincronização e na revisão diária.
  if (conector.retrato && (tipo === "revisao" || (primeira && !c.sincronizada_ate))) {
    await gravarMetricas(banco, c, hoje, hoje, [conector.retrato.recorte], await conector.retrato.ler(token, c, hoje))
  }

  let janelas = 0
  let linhas = 0
  const concluir = async (p: { de: string | null; ate: string; linhas: number; acabou: boolean; proxima: Date }) => {
    await chamar(banco, "fonte_concluir_rodada", { p_conexao: c.id, p_tipo: tipo, p_de: p.de, p_ate: p.ate, p_linhas: p.linhas, p_concluiu: p.acabou, p_proxima: p.proxima.toISOString() })
    // Primeira sincronização de uma conta trocada: as métricas da anterior saem agora.
    if (p.acabou && primeira) await chamar(banco, "fonte_limpar_conta_anterior", { p_conexao: c.id })
  }
  if (de > hoje) {
    await concluir({ de: null, ate: c.sincronizada_ate ?? somarDias(desde, -1), linhas: 0, acabou: true, proxima: proximaRodada() })
    return { janelas, linhas }
  }
  while (de <= hoje) {
    if (Date.now() > fim) {
      await concluir({ de: null, ate: somarDias(de, -1), linhas: 0, acabou: false, proxima: new Date() })
      return { janelas, linhas }
    }
    const ate = min(somarDias(de, JANELA_EM_DIAS - 1), hoje)
    const lidas = await conector.dias(token, c, de, ate, hoje)
    await gravarMetricas(banco, c, de, ate, conector.recortes, lidas)
    const acabou = ate >= hoje
    await concluir({ de, ate, linhas: lidas.length, acabou, proxima: acabou ? proximaRodada() : new Date(fim + 60_000) })
    janelas++
    linhas += lidas.length
    de = somarDias(ate, 1)
  }
  return { janelas, linhas }
}
