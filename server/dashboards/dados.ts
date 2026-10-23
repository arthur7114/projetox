import type { SupabaseClient } from "@supabase/supabase-js"

import { somarDias } from "../fontes/meta.js"
import { miniaturasDe, miniaturasDoLink, type Miniatura } from "../fontes/miniaturas.js"
import { somar, type Somas, type Vocabulario } from "../ia/textos.js"
import { diasEntre, somas, type LinhaDoBanco } from "../rotas/midia.js"
import { calcularPecaDeFonte, type DadosDeFonte, type LeitorDeFontes } from "./fontes.js"
import { chaveDaLeitura, definicaoDaMidia, ehPecaDeFonte, leituraDa, leituraNova, valorDaFormula, valorDaMidia, type Acoes, type Leitura, type MetricaDaMidia, type Peca, type Unidade } from "./pecas.js"

// O dado de cada peça (PD-091), calculado no servidor das mesmas somas das telas. Cada peça faz uma leitura (o nível e
// o filtro · `leituraDa`), e o banco aplica o filtro: a pessoa logada lê por `midia_do_dashboard` (o banco confere se
// ela é da empresa); quem tem o link, por `dashboard_publico_midia` (só a empresa do link, só na janela do período e só
// nas leituras das peças). Números e série saem da mesma leitura por dia, então somam sempre as mesmas campanhas. As
// fórmulas são as de `valorDe` (as do Gerenciador de Anúncios), e cada número vem com o do período de comparação para o Δ.

export type LinhaDeMidia = { id: string; nome: string; status: string | null; somas: Somas; acoes?: Acoes; tipo?: string | null }

/**
 * De onde vêm as somas: uma leitura numa janela. No nível "dia", `id` é o dia. `miniaturas`: as dos anúncios, para as
 * peças por anúncio (PD-160); sem ela, as peças saem sem imagem.
 */
export type Leitor = { ler(l: Leitura, de: string, ate: string): Promise<LinhaDeMidia[]>; miniaturas?(anuncios: string[]): Promise<Record<string, Miniatura>> }

export type Janela = { de: string; ate: string }

type LinhaLida = LinhaDoBanco & { id: string; nome: string | null; status: string | null; tipo?: string | null; acoes?: Record<string, number | string> | null }
const linha = (l: LinhaLida): LinhaDeMidia => ({
  id: l.id,
  nome: l.nome ?? l.id,
  status: l.status,
  somas: somas(l),
  ...(l.acoes ? { acoes: Object.fromEntries(Object.entries(l.acoes).map(([k, v]) => [k, Number(v) || 0])) } : {}),
  ...(l.tipo !== undefined ? { tipo: l.tipo } : {}),
})

const parametros = (l: Leitura, de: string, ate: string) => ({ p_nivel: l.nivel, p_de: de, p_ate: ate, p_nome: l.nome, p_ativas: l.ativas })

/**
 * A leitura nova (`_com_acoes`: as ações do funil, o tipo da campanha e o nome normalizado · PD-151), com a de antes como
 * reserva num banco sem a função nova (só quando a leitura não filtra pelo tipo, que a de antes não sabe fazer).
 */
async function lerComReserva(db: SupabaseClient, nova: string, antiga: string, args: Record<string, unknown>, l: Leitura): Promise<LinhaDeMidia[]> {
  const r = await db.rpc(nova, { ...args, p_tipo: l.tipo ?? null })
  if (!r.error) return ((r.data ?? []) as LinhaLida[]).map(linha)
  if (r.error.code !== "PGRST202" || leituraNova(l)) throw r.error
  const { data, error } = await db.rpc(antiga, args)
  if (error) throw error
  return ((data ?? []) as LinhaLida[]).map(linha)
}

/** A leitura das telas, com a sessão da pessoa. */
export function leitorDaPessoa(db: SupabaseClient, empresa: string): Leitor {
  return comMemoria({
    ler: (l, de, ate) => lerComReserva(db, "midia_do_dashboard_com_acoes", "midia_do_dashboard", { p_empresa: empresa, ...parametros(l, de, ate) }, l),
    miniaturas: (anuncios) => miniaturasDe(db, empresa, anuncios),
  })
}

/** A leitura de quem tem o link (anônimo): o hash do token vai em cada chamada, e o banco limita empresa, janela e leitura. */
export function leitorDoLink(db: SupabaseClient, tokenHash: string): Leitor {
  return comMemoria({
    ler: (l, de, ate) => lerComReserva(db, "dashboard_publico_midia_com_acoes", "dashboard_publico_midia", { p_token_hash: tokenHash, ...parametros(l, de, ate) }, l),
    miniaturas: (anuncios) => miniaturasDoLink(db, tokenHash, anuncios),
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
    ...(l.miniaturas ? { miniaturas: l.miniaturas } : {}),
  }
}

// ─── Cálculo ───────────────────────────────────────────────────────────────────────────────────────────────────

/** `formula`: a coluna da métrica sua (PD-213), a única da peça que tem fórmula. */
export type Coluna = { metrica: MetricaDaMidia | "formula"; rotulo: string; unidade: Unidade; maiorMelhor: boolean }
export type Valores = Partial<Record<MetricaDaMidia | "formula", number | null>>

export type DadosDaPeca =
  | { id: string; tipo: "numeros"; colunas: Coluna[]; atual: Valores; anterior: Valores | null }
  | { id: string; tipo: "barras" | "tabela"; colunas: Coluna[]; linhas: LinhaDaPeca[]; total: number }
  | { id: string; tipo: "serie"; colunas: Coluna[]; pontos: { dia: string; atual: Valores; anterior: Valores | null }[] }
  | DadosDeFonte
  | { id: string; tipo: Peca["tipo"]; erro: "sem_dado" }

/** Uma linha de barras ou tabela; por anúncio, com a miniatura do criativo (`null`: o quadro neutro · PD-160). */
export type LinhaDaPeca = {
  id: string
  nome: string
  status: string | null
  tipo?: string | null
  atual: Valores
  anterior: Valores | null
  miniatura?: string | null
  formato?: Miniatura["formato"]
}

const VAZIO: Somas = { investimento: 0, impressoes: 0, cliques: 0, cliquesNoLink: 0, resultado: 0, valor: 0 }

const r4 = (n: number | null) => (n === null || !Number.isFinite(n) ? null : Math.round(n * 10_000) / 10_000)
type Lido = { somas: Somas; acoes?: Acoes }
const valoresDe = (ms: MetricaDaMidia[], x: Lido): Valores => Object.fromEntries(ms.map((m) => [m, r4(valorDaMidia(m, x.somas, x.acoes))]))

/** Soma as ações de várias linhas (chave a chave). */
function somarAcoes(ls: (Acoes | undefined)[]): Acoes {
  const out: Acoes = {}
  for (const a of ls) for (const [k, v] of Object.entries(a ?? {})) out[k] = (out[k] ?? 0) + v
  return out
}

/** Linha sem nada no período (nem investimento, nem impressão, nem resultado) não entra nas peças. */
const temAlgo = (s: Somas) => s.investimento > 0 || s.impressoes > 0 || s.resultado > 0 || s.valor > 0

/** Os dias da janela (a leitura por dia, já filtrada no banco), com zero onde a conta não teve dado. */
async function diasDa(leitor: Leitor, j: Janela, l: Leitura): Promise<({ dia: string } & Lido)[]> {
  const porDia = new Map((await leitor.ler(l, j.de, j.ate)).map((d) => [d.id, d]))
  const n = Math.min(diasEntre(j.de, j.ate), 400)
  return Array.from({ length: n }, (_, i) => {
    const dia = somarDias(j.de, i)
    const d = porDia.get(dia)
    return { dia, somas: d?.somas ?? VAZIO, acoes: d?.acoes }
  })
}

/** O total da janela: a soma dos dias da leitura (as mesmas campanhas da série), com as ações. */
async function totalComAcoes(leitor: Leitor, j: Janela, l: Leitura): Promise<Lido> {
  const ls = await leitor.ler(l, j.de, j.ate)
  return { somas: somar(ls.map((d) => d.somas)), acoes: somarAcoes(ls.map((d) => d.acoes)) }
}
async function totalDa(leitor: Leitor, j: Janela, l: Leitura): Promise<Somas> {
  return (await totalComAcoes(leitor, j, l)).somas
}

async function calcular(p: Peca, leitor: Leitor, colunas: Coluna[], atual: Janela, anterior: Janela | null): Promise<DadosDaPeca> {
  // Só as peças da mídia chegam aqui (as de fonte vão para `calcularPecaDeFonte`).
  const ms = p.metricas as MetricaDaMidia[]
  const l = leituraDa(p)
  // A métrica sua (PD-213): a peça tem uma coluna só, a da fórmula sobre as somas.
  const f = p.formula
  const valores = (_: MetricaDaMidia[], x: Lido): Valores => (f ? { formula: r4(valorDaFormula(f, x.somas)) } : valoresDe(ms, x))
  if (p.tipo === "numeros") {
    const [a, b] = await Promise.all([totalComAcoes(leitor, atual, l), anterior ? totalComAcoes(leitor, anterior, l) : Promise.resolve(null)])
    return { id: p.id, tipo: "numeros", colunas, atual: valores(ms, a), anterior: b ? valores(ms, b) : null }
  }

  if (p.tipo === "serie" || l.nivel === "dia") {
    const [a, b] = await Promise.all([diasDa(leitor, atual, l), anterior ? diasDa(leitor, anterior, l) : Promise.resolve(null)])
    // O anterior alinhado pela posição do dia na janela (1º dia com 1º dia).
    const pontos = a.map((d, i) => ({ dia: d.dia, atual: valores(ms, d), anterior: b?.[i] ? valores(ms, b[i]) : null }))
    if (p.tipo === "serie") return { id: p.id, tipo: "serie", colunas, pontos }
    return { id: p.id, tipo: p.tipo, colunas, linhas: pontos.map((x) => ({ id: x.dia, nome: x.dia, status: null, atual: x.atual, anterior: x.anterior })), total: pontos.length }
  }

  const [a, b] = await Promise.all([leitor.ler(l, atual.de, atual.ate), anterior ? leitor.ler(l, anterior.de, anterior.ate) : Promise.resolve(null)])
  const antes = new Map((b ?? []).map((x) => [x.id, x]))
  const ordem = p.ordem ?? "desc"
  const chave = f ? "formula" : ms[0]
  const linhas = a
    .filter((x) => temAlgo(x.somas))
    .map((x) => ({ id: x.id, nome: x.nome, status: x.status, ...(x.tipo !== undefined ? { tipo: x.tipo } : {}), atual: valores(ms, x), anterior: b ? valores(ms, antes.get(x.id) ?? { somas: VAZIO }) : null }))
    // Barras sem o valor da métrica (CPA sem resultado) não têm o que desenhar; na tabela, vão para o fim.
    .filter((x) => p.tipo === "tabela" || x.atual[chave] !== null)
  linhas.sort((x, y) => {
    const vx = x.atual[chave] ?? null
    const vy = y.atual[chave] ?? null
    if (vx === null || vy === null) return vx === null ? (vy === null ? 0 : 1) : -1
    return ordem === "asc" ? vx - vy : vy - vx
  })
  const mostradas: LinhaDaPeca[] = linhas.slice(0, p.limite ?? 10)
  // Por anúncio, a miniatura de cada criativo; a leitura que falha deixa o quadro neutro.
  if (l.nivel === "anuncio" && leitor.miniaturas && mostradas.length) {
    const fotos = await leitor.miniaturas(mostradas.map((x) => x.id)).catch(() => ({}) as Record<string, Miniatura>)
    for (const x of mostradas) {
      x.miniatura = fotos[x.id]?.url ?? null
      if (fotos[x.id]?.formato) x.formato = fotos[x.id].formato
    }
  }
  return { id: p.id, tipo: p.tipo, colunas, linhas: mostradas, total: linhas.length }
}

/**
 * O dado de cada peça, na ordem; a que falha na leitura vem como `sem_dado` e as outras seguem. As peças das fontes
 * novas leem pelo `fontes` (sem ele, como no link público, vêm como `sem_dado`).
 */
export async function calcularPecas(pecas: Peca[], leitor: Leitor, v: Vocabulario, atual: Janela, anterior: Janela | null, fontes?: LeitorDeFontes): Promise<DadosDaPeca[]> {
  return Promise.all(
    pecas.map(async (p) => {
      try {
        if (ehPecaDeFonte(p)) {
          if (!fontes) return { id: p.id, tipo: p.tipo, erro: "sem_dado" as const }
          return await calcularPecaDeFonte(p, fontes, atual, anterior)
        }
        const colunas: Coluna[] = p.formula
          ? [{ metrica: "formula", rotulo: p.formula.nome, unidade: p.formula.unidade, maiorMelhor: p.formula.maiorMelhor }]
          : (p.metricas as MetricaDaMidia[]).map((m) => {
              const d = definicaoDaMidia(m, v)
              return { metrica: m, rotulo: d.rotulo, unidade: d.unidade, maiorMelhor: d.maiorMelhor }
            })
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
