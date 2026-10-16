import type { SupabaseClient } from "@supabase/supabase-js"

import { somarDias } from "../fontes/meta.js"
import { somar, type Somas, type Vocabulario } from "../ia/textos.js"
import { diasEntre, somas, type LinhaDoBanco } from "../rotas/midia.js"
import { metricas as definicoes, valorDe, type Filtro, type Metrica, type Peca, type Unidade } from "./pecas.js"

// O dado de cada peça (PD-091), calculado no servidor das mesmas somas das telas: a pessoa logada lê por
// `midia_dias_da_empresa` e `midia_por_entidade` (o banco confere se ela é da empresa); quem tem o link lê por
// `dashboard_publico_midia` (só a empresa do link, só na janela do período). As fórmulas são as de `valorDe` (as do
// Gerenciador de Anúncios), e cada número vem com o do período de comparação para o Δ.

export type Nivel = "campanha" | "conjunto" | "anuncio"
export type LinhaDeMidia = { id: string; nome: string; status: string | null; somas: Somas }
export type DiaDeMidia = { dia: string; somas: Somas }

/** De onde vêm as somas. `campanha` em `dias`: uma campanha só. */
export type Leitor = {
  dias(de: string, ate: string, campanha?: string): Promise<DiaDeMidia[]>
  entidades(nivel: Nivel, de: string, ate: string): Promise<LinhaDeMidia[]>
}

export type Janela = { de: string; ate: string }

const linha = (l: LinhaDoBanco & { id: string; nome: string | null; status: string | null }): LinhaDeMidia => ({ id: l.id, nome: l.nome ?? l.id, status: l.status, somas: somas(l) })

/** A leitura das telas, com a sessão da pessoa. */
export function leitorDaPessoa(db: SupabaseClient, empresa: string): Leitor {
  return comMemoria({
    dias: async (de, ate, campanha) => {
      const { data, error } = await db.rpc("midia_dias_da_empresa", { p_empresa: empresa, p_de: de, p_ate: ate, p_campanha: campanha ?? null })
      if (error) throw error
      return ((data ?? []) as (LinhaDoBanco & { dia: string })[]).map((l) => ({ dia: l.dia, somas: somas(l) }))
    },
    entidades: async (nivel, de, ate) => {
      const { data, error } = await db.rpc("midia_por_entidade", { p_empresa: empresa, p_de: de, p_ate: ate, p_nivel: nivel, p_pai: null, p_id: null })
      if (error) throw error
      return ((data ?? []) as (LinhaDoBanco & { id: string; nome: string | null; status: string | null })[]).map(linha)
    },
  })
}

/** A leitura de quem tem o link (anônimo): o hash do token vai em cada chamada, e o banco limita empresa e janela. */
export function leitorDoLink(db: SupabaseClient, tokenHash: string): Leitor {
  type Linha = LinhaDoBanco & { id: string; nome: string | null; status: string | null }
  const ler = async (nivel: Nivel | "dia", de: string, ate: string, campanha?: string) => {
    const { data, error } = await db.rpc("dashboard_publico_midia", { p_token_hash: tokenHash, p_nivel: nivel, p_de: de, p_ate: ate, p_campanha: campanha ?? null })
    if (error) throw error
    return (data ?? []) as Linha[]
  }
  return comMemoria({
    dias: async (de, ate, campanha) => (await ler("dia", de, ate, campanha)).map((l) => ({ dia: l.id, somas: somas(l) })),
    entidades: async (nivel, de, ate) => (await ler(nivel, de, ate)).map(linha),
  })
}

/** Várias peças leem a mesma coisa: cada leitura sai uma vez por requisição. */
function comMemoria(l: Leitor): Leitor {
  const cache = new Map<string, Promise<unknown>>()
  const uma = <T>(chave: string, f: () => Promise<T>): Promise<T> => {
    let p = cache.get(chave) as Promise<T> | undefined
    if (!p) {
      p = f()
      cache.set(chave, p)
    }
    return p
  }
  return {
    dias: (de, ate, campanha) => uma(`d|${de}|${ate}|${campanha ?? ""}`, () => l.dias(de, ate, campanha)),
    entidades: (nivel, de, ate) => uma(`e|${nivel}|${de}|${ate}`, () => l.entidades(nivel, de, ate)),
  }
}

// ─── Cálculo ───────────────────────────────────────────────────────────────────────────────────────────────────

export type Coluna = { metrica: Metrica; rotulo: string; unidade: Unidade; maiorMelhor: boolean }
export type Valores = Partial<Record<Metrica, number | null>>

export type DadosDaPeca =
  | { id: string; tipo: "numeros"; colunas: Coluna[]; atual: Valores; anterior: Valores | null }
  | { id: string; tipo: "barras" | "tabela"; colunas: Coluna[]; linhas: { id: string; nome: string; status: string | null; atual: Valores; anterior: Valores | null }[]; total: number }
  | { id: string; tipo: "serie"; colunas: Coluna[]; pontos: { dia: string; atual: Valores; anterior: Valores | null }[] }
  | { id: string; tipo: Peca["tipo"]; erro: "sem_dado" }

const VAZIO: Somas = { investimento: 0, impressoes: 0, cliques: 0, cliquesNoLink: 0, resultado: 0, valor: 0 }

const r4 = (n: number | null) => (n === null || !Number.isFinite(n) ? null : Math.round(n * 10_000) / 10_000)
const valores = (ms: Metrica[], s: Somas): Valores => Object.fromEntries(ms.map((m) => [m, r4(valorDe(m, s))]))

/** Sem acento e em minúsculas, para "contém" ("implante" acha "Implantes Dentários"). */
const normal = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()

function passa(f: Filtro | undefined, l: { nome: string; status: string | null }): boolean {
  if (!f) return true
  if (f.status === "ativas" && l.status !== "ACTIVE") return false
  if (f.nomeContem && !normal(l.nome).includes(normal(f.nomeContem))) return false
  return true
}

/** Linha sem nada no período (nem investimento, nem impressão, nem resultado) não entra nas peças. */
const temAlgo = (s: Somas) => s.investimento > 0 || s.impressoes > 0 || s.resultado > 0 || s.valor > 0

/** Os dias da janela, com zero onde a conta não teve dado; com filtro, a soma das campanhas que passam (até 20). */
async function diasDa(leitor: Leitor, j: Janela, filtro: Filtro | undefined): Promise<DiaDeMidia[]> {
  let lidos: DiaDeMidia[]
  if (!filtro) lidos = await leitor.dias(j.de, j.ate)
  else {
    const campanhas = (await leitor.entidades("campanha", j.de, j.ate)).filter((c) => temAlgo(c.somas) && passa(filtro, c)).slice(0, 20)
    const porCampanha = await Promise.all(campanhas.map((c) => leitor.dias(j.de, j.ate, c.id)))
    const soma = new Map<string, Somas>()
    for (const d of porCampanha.flat()) soma.set(d.dia, somar([soma.get(d.dia) ?? VAZIO, d.somas]))
    lidos = [...soma].map(([dia, s]) => ({ dia, somas: s }))
  }
  const porDia = new Map(lidos.map((d) => [d.dia, d.somas]))
  const n = Math.min(diasEntre(j.de, j.ate), 400)
  return Array.from({ length: n }, (_, i) => {
    const dia = somarDias(j.de, i)
    return { dia, somas: porDia.get(dia) ?? VAZIO }
  })
}

/** O total da janela: a soma dos dias; com filtro, a das campanhas que passam. */
async function totalDa(leitor: Leitor, j: Janela, filtro: Filtro | undefined): Promise<Somas> {
  if (!filtro) return somar((await leitor.dias(j.de, j.ate)).map((d) => d.somas))
  return somar((await leitor.entidades("campanha", j.de, j.ate)).filter((c) => passa(filtro, c)).map((c) => c.somas))
}

async function calcular(p: Peca, leitor: Leitor, colunas: Coluna[], atual: Janela, anterior: Janela | null): Promise<DadosDaPeca> {
  const ms = p.metricas
  if (p.tipo === "numeros") {
    const [a, b] = await Promise.all([totalDa(leitor, atual, p.filtro), anterior ? totalDa(leitor, anterior, p.filtro) : Promise.resolve(null)])
    return { id: p.id, tipo: "numeros", colunas, atual: valores(ms, a), anterior: b ? valores(ms, b) : null }
  }

  if (p.tipo === "serie" || p.dimensao === "dia") {
    const [a, b] = await Promise.all([diasDa(leitor, atual, p.filtro), anterior ? diasDa(leitor, anterior, p.filtro) : Promise.resolve(null)])
    // O anterior alinhado pela posição do dia na janela (1º dia com 1º dia).
    const pontos = a.map((d, i) => ({ dia: d.dia, atual: valores(ms, d.somas), anterior: b?.[i] ? valores(ms, b[i].somas) : null }))
    if (p.tipo === "serie") return { id: p.id, tipo: "serie", colunas, pontos }
    return { id: p.id, tipo: p.tipo, colunas, linhas: pontos.map((x) => ({ id: x.dia, nome: x.dia, status: null, atual: x.atual, anterior: x.anterior })), total: pontos.length }
  }

  const nivel = p.dimensao ?? "campanha"
  const [a, b] = await Promise.all([leitor.entidades(nivel, atual.de, atual.ate), anterior ? leitor.entidades(nivel, anterior.de, anterior.ate) : Promise.resolve(null)])
  const antes = new Map((b ?? []).map((l) => [l.id, l.somas]))
  const ordem = p.ordem ?? "desc"
  const chave = ms[0]
  const linhas = a
    .filter((l) => temAlgo(l.somas) && passa(p.filtro, l))
    .map((l) => ({ id: l.id, nome: l.nome, status: l.status, atual: valores(ms, l.somas), anterior: b ? valores(ms, antes.get(l.id) ?? VAZIO) : null }))
    // Barras sem o valor da métrica (CPA sem resultado) não têm o que desenhar; na tabela, vão para o fim.
    .filter((l) => p.tipo === "tabela" || l.atual[chave] !== null)
  linhas.sort((x, y) => {
    const vx = x.atual[chave] ?? null
    const vy = y.atual[chave] ?? null
    if (vx === null || vy === null) return vx === null ? (vy === null ? 0 : 1) : -1
    return ordem === "asc" ? vx - vy : vy - vx
  })
  return { id: p.id, tipo: p.tipo, colunas, linhas: linhas.slice(0, p.limite ?? 10), total: linhas.length }
}

/** O dado de cada peça, na ordem; a que falha na leitura vem como `sem_dado` e as outras seguem. */
export async function calcularPecas(pecas: Peca[], leitor: Leitor, v: Vocabulario, atual: Janela, anterior: Janela | null): Promise<DadosDaPeca[]> {
  const defs = definicoes(v)
  return Promise.all(
    pecas.map(async (p) => {
      const colunas = p.metricas.map((m) => ({ metrica: m, rotulo: defs[m].rotulo, unidade: defs[m].unidade, maiorMelhor: defs[m].maiorMelhor }))
      try {
        return await calcular(p, leitor, colunas, atual, anterior)
      } catch (e) {
        console.error("dashboards: peça", p.id, e)
        return { id: p.id, tipo: p.tipo, erro: "sem_dado" as const }
      }
    }),
  )
}

/** Os totais da janela e da de comparação (os dois números da linha de cada predefinido). */
export async function totais(leitor: Leitor, atual: Janela, anterior: Janela | null): Promise<{ atual: Somas; anterior: Somas | null }> {
  const [a, b] = await Promise.all([totalDa(leitor, atual, undefined), anterior ? totalDa(leitor, anterior, undefined) : Promise.resolve(null)])
  return { atual: a, anterior: b }
}
