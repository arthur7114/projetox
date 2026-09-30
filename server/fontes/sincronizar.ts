import type { SupabaseClient } from "@supabase/supabase-js"

import type { Ambiente, ConfigDaMeta } from "../ambiente.js"
import { bancoDoJob } from "../banco.js"
import { criarCofre } from "./cofre.js"
import { criarMeta, ErroDaFonte, somarDias, type Entidade, type LinhaDoDia } from "./meta.js"

// Sincronização das fontes (fase 2 do ADR-002). Uma rodada pega da fila as conexões na hora (`fontes_a_sincronizar`,
// com prazo para dois jobs não pegarem a mesma) e importa em janelas de 30 dias:
//
//   primeira sincronização   do início do histórico até ontem, janela a janela; cada janela já fica gravada, e a
//                            próxima rodada continua de onde parou (o job diário, a tela de Integrações ou a lacuna
//                            aberta puxam a rodada seguinte)
//   diária                   os últimos 28 dias de novo: a Meta ainda corrige o dado até 28 dias depois
//
// Ontem, e não hoje: o dia de hoje ainda muda, e "sincronizada até" diz um dia fechado. Datas no fuso da conta.

/** PD-081: 13 meses cobrem "vs mesmo período do ano anterior" num período de 30 dias. */
export const HISTORICO_EM_MESES = 13
const JANELA_EM_DIAS = 30
const DIAS_QUE_AINDA_MUDAM = 28
/** Hora do job diário, uma vez por dia (PD-081 · vercel.json › crons, em UTC; no plano Hobby ele roda em algum minuto dessa hora). */
export const HORA_DO_JOB_UTC = 9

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

/** A próxima hora do job diário depois de `agora`. */
export function proximaRodadaDiaria(agora = new Date()): Date {
  const d = new Date(agora)
  d.setUTCHours(HORA_DO_JOB_UTC, 0, 0, 0)
  if (d <= agora) d.setUTCDate(d.getUTCDate() + 1)
  return d
}

const min = (a: string, b: string) => (a < b ? a : b)
const max = (a: string, b: string) => (a > b ? a : b)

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
  if (!fontes?.meta) return resumo
  const banco = bancoDoJob(ambiente, fontes.chaveSecreta)
  const cofre = criarCofre(fontes.chaveDosTokens)
  const fim = Date.now() + opcoes.orcamentoMs
  const prazo = `${Math.ceil(opcoes.orcamentoMs / 1000) + 60} seconds`

  const fila = (await chamar(banco, "fontes_a_sincronizar", { p_limite: opcoes.limite, p_prazo: prazo, p_empresa: opcoes.empresa ?? null })) as NaFila[]
  for (const c of fila) {
    resumo.conexoes++
    if (c.fonte !== "meta_ads") continue
    const tipo = c.estado === "primeira_sincronizacao" ? "primeira" : "diaria"
    try {
      const r = await sincronizarMeta(banco, fontes.meta, cofre, c, fim)
      resumo.janelas += r.janelas
      resumo.linhas += r.linhas
    } catch (e) {
      resumo.falhas++
      const erro = e instanceof ErroDaFonte ? e : null
      const expirada = erro?.tipo === "expirada" || erro?.tipo === "permissao"
      // Limite de uso da Meta: volta em 15 min (a tela aberta puxa); outro erro: 1 h, e o job diário também tenta.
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
  return resumo
}

async function sincronizarMeta(banco: SupabaseClient, cfg: ConfigDaMeta, cofre: ReturnType<typeof criarCofre>, c: NaFila, fim: number) {
  if (!c.cifrado) throw new ErroDaFonte("sem token", "expirada")
  if (c.expira_em && new Date(c.expira_em).getTime() <= Date.now()) throw new ErroDaFonte("token vencido", "expirada")
  const token = cofre.decifrar(c.cifrado)
  const meta = criarMeta(cfg)
  const primeira = c.estado === "primeira_sincronizacao"
  const tipo = primeira ? "primeira" : "diaria"
  const ontem = somarDias(hojeNoFuso(c.fuso), -1)
  const desde = c.historico_desde ?? inicioDoHistorico(c.fuso)

  // De onde esta rodada começa: na primeira, do dia seguinte ao último importado; na diária, 28 dias atrás (ou do
  // último importado, se a conexão ficou parada mais tempo que isso).
  const reimportar = somarDias(ontem, -(DIAS_QUE_AINDA_MUDAM - 1))
  let de = primeira
    ? (c.sincronizada_ate ? somarDias(c.sincronizada_ate, 1) : desde)
    : max(desde, c.sincronizada_ate ? min(somarDias(c.sincronizada_ate, 1), reimportar) : desde)

  // Campanhas, conjuntos e anúncios: no começo da primeira sincronização e em toda diária.
  if (!primeira || !c.sincronizada_ate) {
    const entidades = await meta.entidades(token, c.conta_id, c.moeda)
    await gravarEmLotes(banco, "fonte_gravar_entidades", c.id, c.conta_id, entidades)
  }

  let janelas = 0
  let linhas = 0
  let tamanho = JANELA_EM_DIAS
  // Nada entre o último dia importado e ontem: a rodada só fecha.
  if (de > ontem) {
    await chamar(banco, "fonte_concluir_rodada", { p_conexao: c.id, p_tipo: tipo, p_de: null, p_ate: c.sincronizada_ate ?? somarDias(desde, -1), p_linhas: 0, p_concluiu: true, p_proxima: proximaRodadaDiaria().toISOString() })
    return { janelas, linhas }
  }
  while (de <= ontem) {
    if (Date.now() > fim) {
      // Sem tempo: a conexão volta para a fila já, e a próxima rodada continua daqui.
      await chamar(banco, "fonte_concluir_rodada", { p_conexao: c.id, p_tipo: tipo, p_de: null, p_ate: somarDias(de, -1), p_linhas: 0, p_concluiu: false, p_proxima: new Date().toISOString() })
      return { janelas, linhas }
    }
    const ate = min(somarDias(de, tamanho - 1), ontem)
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
    const acabou = ate >= ontem
    await chamar(banco, "fonte_concluir_rodada", {
      p_conexao: c.id,
      p_tipo: tipo,
      p_de: de,
      p_ate: ate,
      p_linhas: dias.length,
      p_concluiu: acabou,
      // Entre janelas a conexão segue com esta rodada (o prazo da fila); a última marca a próxima diária.
      p_proxima: acabou ? proximaRodadaDiaria().toISOString() : new Date(fim + 60_000).toISOString(),
    })
    janelas++
    linhas += dias.length
    de = somarDias(ate, 1)
  }
  return { janelas, linhas }
}
