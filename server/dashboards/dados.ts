import type { SupabaseClient } from "@supabase/supabase-js"

import { somarDias } from "../fontes/meta.js"
import { somar, type Somas, type Vocabulario } from "../ia/textos.js"
import { diasEntre, somas, type LinhaDoBanco } from "../rotas/midia.js"
import { calcularPecaDeFonte, type DadosDeFonte, type LeitorDeFontes } from "./fontes.js"
import { chaveDaLeitura, ehPecaDeFonte, leituraDa, metricas as definicoes, valorDe, type Leitura, type Metrica, type Peca, type Unidade } from "./pecas.js"

// O dado de cada peça (PD-091), calculado no servidor das mesmas somas das telas. Cada peça faz uma leitura (o nível e
// o filtro · `leituraDa`), e o banco aplica o filtro: a pessoa logada lê por `midia_do_dashboard` (o banco confere se
// ela é da empresa); quem tem o link, por `dashboard_publico_midia` (só a empresa do link, só na janela do período e só
// nas leituras das peças). Números e série saem da mesma leitura por dia, então somam sempre as mesmas campanhas. As
// fórmulas são as de `valorDe` (as do Gerenciador de Anúncios), e cada número vem com o do período de comparação para o Δ.

export type LinhaDeMidia = { id: string; nome: string; status: string | null; somas: Somas }

/** De onde vêm as somas: uma leitura numa janela. No nível "dia", `id` é o dia. */
export type Leitor = { ler(l: Leitura, de: string, ate: string): Promise<LinhaDeMidia[]> }

export type Janela = { de: string; ate: string }

type LinhaLida = LinhaDoBanco & { id: string; nome: string | null; status: string | null }
const linha = (l: LinhaLida): LinhaDeMidia => ({ id: l.id, nome: l.nome ?? l.id, status: l.status, somas: somas(l) })

const parametros = (l: Leitura, de: string, ate: string) => ({ p_nivel: l.nivel, p_de: de, p_ate: ate, p_nome: l.nome, p_ativas: l.ativas })

/** A leitura das telas, com a sessão da pessoa. */
export function leitorDaPessoa(db: SupabaseClient, empresa: string): Leitor {
  return comMemoria({
    ler: async (l, de, ate) => {
      const { data, error } = await db.rpc("midia_do_dashboard", { p_empresa: empresa, ...parametros(l, de, ate) })
      if (error) throw error
      return ((data ?? []) as LinhaLida[]).map(linha)
    },
  })
}

/** A leitura de quem tem o link (anônimo): o hash do token vai em cada chamada, e o banco limita empresa, janela e leitura. */
export function leitorDoLink(db: SupabaseClient, tokenHash: string): Leitor {
  return comMemoria({
    ler: async (l, de, ate) => {
      const { data, error } = await db.rpc("dashboard_publico_midia", { p_token_hash: tokenHash, ...parametros(l, de, ate) })
      if (error) throw error
      return ((data ?? []) as LinhaLida[]).map(linha)
    },
  })
}

/** Várias peças fazem a mesma leitura: cada uma sai uma vez por requisição. */
function comMemoria(l: Leitor): Leitor {
  const cache = new Map<string, Promise<LinhaDeMidia[]>>()
  return {
    ler: (leitura, de, ate) => {
      const chave = `${chaveDaLeitura(leitura)}|${de}|${ate}`
      let p = cache.get(chave)
      if (!p) {
        p = l.ler(leitura, de, ate)
        cache.set(chave, p)
      }
      return p
    },
  }
}

// ─── Cálculo ───────────────────────────────────────────────────────────────────────────────────────────────────

export type Coluna = { metrica: Metrica; rotulo: string; unidade: Unidade; maiorMelhor: boolean }
export type Valores = Partial<Record<Metrica, number | null>>

export type DadosDaPeca =
  | { id: string; tipo: "numeros"; colunas: Coluna[]; atual: Valores; anterior: Valores | null }
  | { id: string; tipo: "barras" | "tabela"; colunas: Coluna[]; linhas: { id: string; nome: string; status: string | null; atual: Valores; anterior: Valores | null }[]; total: number }
  | { id: string; tipo: "serie"; colunas: Coluna[]; pontos: { dia: string; atual: Valores; anterior: Valores | null }[] }
  | DadosDeFonte
  | { id: string; tipo: Peca["tipo"]; erro: "sem_dado" }

const VAZIO: Somas = { investimento: 0, impressoes: 0, cliques: 0, cliquesNoLink: 0, resultado: 0, valor: 0 }

const r4 = (n: number | null) => (n === null || !Number.isFinite(n) ? null : Math.round(n * 10_000) / 10_000)
const valores = (ms: Metrica[], s: Somas): Valores => Object.fromEntries(ms.map((m) => [m, r4(valorDe(m, s))]))

/** Linha sem nada no período (nem investimento, nem impressão, nem resultado) não entra nas peças. */
const temAlgo = (s: Somas) => s.investimento > 0 || s.impressoes > 0 || s.resultado > 0 || s.valor > 0

/** Os dias da janela (a leitura por dia, já filtrada no banco), com zero onde a conta não teve dado. */
async function diasDa(leitor: Leitor, j: Janela, l: Leitura): Promise<{ dia: string; somas: Somas }[]> {
  const porDia = new Map((await leitor.ler(l, j.de, j.ate)).map((d) => [d.id, d.somas]))
  const n = Math.min(diasEntre(j.de, j.ate), 400)
  return Array.from({ length: n }, (_, i) => {
    const dia = somarDias(j.de, i)
    return { dia, somas: porDia.get(dia) ?? VAZIO }
  })
}

/** O total da janela: a soma dos dias da leitura (as mesmas campanhas da série). */
async function totalDa(leitor: Leitor, j: Janela, l: Leitura): Promise<Somas> {
  return somar((await leitor.ler(l, j.de, j.ate)).map((d) => d.somas))
}

async function calcular(p: Peca, leitor: Leitor, colunas: Coluna[], atual: Janela, anterior: Janela | null): Promise<DadosDaPeca> {
  // Só as peças da mídia chegam aqui (as de fonte vão para `calcularPecaDeFonte`).
  const ms = p.metricas as Metrica[]
  const l = leituraDa(p)
  if (p.tipo === "numeros") {
    const [a, b] = await Promise.all([totalDa(leitor, atual, l), anterior ? totalDa(leitor, anterior, l) : Promise.resolve(null)])
    return { id: p.id, tipo: "numeros", colunas, atual: valores(ms, a), anterior: b ? valores(ms, b) : null }
  }

  if (p.tipo === "serie" || l.nivel === "dia") {
    const [a, b] = await Promise.all([diasDa(leitor, atual, l), anterior ? diasDa(leitor, anterior, l) : Promise.resolve(null)])
    // O anterior alinhado pela posição do dia na janela (1º dia com 1º dia).
    const pontos = a.map((d, i) => ({ dia: d.dia, atual: valores(ms, d.somas), anterior: b?.[i] ? valores(ms, b[i].somas) : null }))
    if (p.tipo === "serie") return { id: p.id, tipo: "serie", colunas, pontos }
    return { id: p.id, tipo: p.tipo, colunas, linhas: pontos.map((x) => ({ id: x.dia, nome: x.dia, status: null, atual: x.atual, anterior: x.anterior })), total: pontos.length }
  }

  const [a, b] = await Promise.all([leitor.ler(l, atual.de, atual.ate), anterior ? leitor.ler(l, anterior.de, anterior.ate) : Promise.resolve(null)])
  const antes = new Map((b ?? []).map((x) => [x.id, x.somas]))
  const ordem = p.ordem ?? "desc"
  const chave = ms[0]
  const linhas = a
    .filter((x) => temAlgo(x.somas))
    .map((x) => ({ id: x.id, nome: x.nome, status: x.status, atual: valores(ms, x.somas), anterior: b ? valores(ms, antes.get(x.id) ?? VAZIO) : null }))
    // Barras sem o valor da métrica (CPA sem resultado) não têm o que desenhar; na tabela, vão para o fim.
    .filter((x) => p.tipo === "tabela" || x.atual[chave] !== null)
  linhas.sort((x, y) => {
    const vx = x.atual[chave] ?? null
    const vy = y.atual[chave] ?? null
    if (vx === null || vy === null) return vx === null ? (vy === null ? 0 : 1) : -1
    return ordem === "asc" ? vx - vy : vy - vx
  })
  return { id: p.id, tipo: p.tipo, colunas, linhas: linhas.slice(0, p.limite ?? 10), total: linhas.length }
}

/**
 * O dado de cada peça, na ordem; a que falha na leitura vem como `sem_dado` e as outras seguem. As peças das fontes
 * novas leem pelo `fontes` (sem ele, como no link público, vêm como `sem_dado`).
 */
export async function calcularPecas(pecas: Peca[], leitor: Leitor, v: Vocabulario, atual: Janela, anterior: Janela | null, fontes?: LeitorDeFontes): Promise<DadosDaPeca[]> {
  const defs = definicoes(v)
  return Promise.all(
    pecas.map(async (p) => {
      try {
        if (ehPecaDeFonte(p)) {
          if (!fontes) return { id: p.id, tipo: p.tipo, erro: "sem_dado" as const }
          return await calcularPecaDeFonte(p, fontes, atual, anterior)
        }
        const colunas = (p.metricas as Metrica[]).map((m) => ({ metrica: m, rotulo: defs[m].rotulo, unidade: defs[m].unidade, maiorMelhor: defs[m].maiorMelhor }))
        return await calcular(p, leitor, colunas, atual, anterior)
      } catch (e) {
        console.error("dashboards: peça", p.id, e)
        return { id: p.id, tipo: p.tipo, erro: "sem_dado" as const }
      }
    }),
  )
}

/** Os totais da janela e da de comparação (os dois números da linha de cada predefinido), sem filtro. */
export async function totais(leitor: Leitor, atual: Janela, anterior: Janela | null): Promise<{ atual: Somas; anterior: Somas | null }> {
  const l: Leitura = { nivel: "dia", nome: null, ativas: false }
  const [a, b] = await Promise.all([totalDa(leitor, atual, l), anterior ? totalDa(leitor, anterior, l) : Promise.resolve(null)])
  return { atual: a, anterior: b }
}
