import type { SupabaseClient } from "@supabase/supabase-js"

import { chaveDoResultado, quantidade, RESULTADOS, resultadoDoObjetivo, resultadoDoVocabulario, type DefinicaoDoResultado, type TipoDeCampanha } from "../../shared/criativos/resultado.js"
import { avaliarCriativos, saturacao, type Avaliacao, type Saturacao } from "../../shared/criativos/selo.js"
import { somarDias } from "../fontes/meta.js"
import type { Vocabulario } from "../ia/textos.js"

// Os criativos montados para as telas e para a IA (PD-152 a PD-154), dos requisitos do William de 20/10: o resultado
// pelo objetivo da campanha, os números de destaque pelo tipo dela (performance, visitas ou videoview), a avaliação e a
// saturação (shared/criativos/selo.ts), os últimos 7 dias e os eixos da matriz. Lê `criativos_da_empresa` com a sessão
// de quem pede; sem a função no banco (a migration ainda não aplicada), volta vazio e a tela diz que não há criativo.

type Acoes = Record<string, number>
type DiaDoBanco = { dia: string; investimento: number | string; impressoes: number | string; cliques: number | string; cliquesNoLink: number | string; acoes: Acoes | null }
export type CriativoDoBanco = {
  id: string
  nome: string
  status: string | null
  campanha: string | null
  conjunto: string | null
  conjuntoNome: string | null
  objetivo: string | null
  investimentoDoConjunto: number | string
  criativo: { titulo?: string; texto?: string; chamada?: string } | null
  miniatura: string | null
  formato: "imagem" | "video" | "carrossel" | null
  inicio: string | null
  ultimo: string | null
  investimento: number | string
  impressoes: number | string
  cliques: number | string
  cliquesNoLink: number | string
  acoes: Acoes | null
  valores: Acoes | null
  dias: DiaDoBanco[]
}

export type Unidade = "brl" | "int" | "pct" | "num"
export type Numero = { id: string; rotulo: string; valor: number | null; unidade: Unidade }
export type ResultadoDaCampanha = { id: string; rotulo: string; custo: string }

export type CriativoMontado = {
  id: string
  nome: string
  status: string | null
  campanha: string | null
  conjunto: string | null
  conjuntoNome: string | null
  criativo: { titulo: string | null; texto: string | null; chamada: string | null } | null
  miniatura: string | null
  formato: "imagem" | "video" | "carrossel" | null
  inicio: string | null
  ultimo: string | null
  /** Todos os números do tipo da campanha, na ordem do William; `destaques` são os ids do cartão. */
  numeros: Numero[]
  destaques: string[]
  avaliacao: Avaliacao | null
  saturacao: Saturacao | null
  /** O custo por resultado dividido pelo da campanha (para o histórico dos melhores). */
  custoRelativo: number | null
  ultimos7: { dia: string; investimento: number; resultado: number }[]
  /** Os eixos da matriz e da leitura por interesse e intenção. */
  eixos: { investimento: number; resultado: number; cliques: number; ctr: number | null; conversao: number | null }
}

export type CriativosDaCampanha = {
  tipo: TipoDeCampanha
  resultado: ResultadoDaCampanha
  medias: { ctr: number | null; conversao: number | null; custo: number | null }
  criativos: CriativoMontado[]
}

const n = (x: unknown) => Number(x) || 0
const r = (x: number | null, casas = 4) => (x === null || !Number.isFinite(x) ? null : Math.round(x * 10 ** casas) / 10 ** casas)
const div = (a: number, b: number) => (b > 0 ? a / b : null)

export async function lerCriativos(banco: SupabaseClient, empresa: string, de: string, ate: string, campanha?: string | null, limite = 50): Promise<CriativoDoBanco[]> {
  const { data, error } = await banco.rpc("criativos_da_empresa", { p_empresa: empresa, p_de: de, p_ate: ate, p_campanha: campanha ?? null, p_limite: limite })
  if (error) {
    if (error.code === "PGRST202") return []
    throw error
  }
  return (data ?? []) as CriativoDoBanco[]
}

/** O resultado de uma campanha: a meta de otimização do conjunto que mais investiu; sem ela, o vocabulário da conta. */
export function definicaoDaCampanha(lidos: Pick<CriativoDoBanco, "objetivo" | "investimento" | "acoes">[], vocabulario: Vocabulario): { def: DefinicaoDoResultado; chave: string } {
  const porObjetivo = new Map<string, number>()
  for (const a of lidos) {
    const id = resultadoDoObjetivo(a.objetivo)
    if (id) porObjetivo.set(id, (porObjetivo.get(id) ?? 0) + n(a.investimento))
  }
  const id = [...porObjetivo.entries()].sort((x, y) => y[1] - x[1])[0]?.[0] as keyof typeof RESULTADOS | undefined
  const def = RESULTADOS[id ?? resultadoDoVocabulario(vocabulario)]
  const somadas: Acoes = {}
  for (const a of lidos) for (const [k, v] of Object.entries(a.acoes ?? {})) somadas[k] = (somadas[k] ?? 0) + n(v)
  return { def, chave: chaveDoResultado(def, somadas) }
}

/** Quantos dias o anúncio esteve no ar dentro do período (do primeiro ao último dia com investimento). */
export function diasNoPeriodo(a: { inicio: string | null; ultimo: string | null }, de: string, ate: string): number {
  const ini = a.inicio && a.inicio > de ? a.inicio : de
  const fim = a.ultimo && a.ultimo < ate ? a.ultimo : ate
  return Math.max(1, Math.round((Date.parse(`${fim}T00:00:00Z`) - Date.parse(`${ini}T00:00:00Z`)) / 86_400_000) + 1)
}

/** Os números do tipo da campanha (requisitos do William › 01 a 03), na ordem dele. */
function numerosDe(a: CriativoDoBanco, tipo: TipoDeCampanha, def: DefinicaoDoResultado, chave: string, de: string, ate: string): { numeros: Numero[]; destaques: string[] } {
  const inv = n(a.investimento)
  const imp = n(a.impressoes)
  const cli = n(a.cliques)
  const alcance = quantidade(a.acoes, "reach")
  const res = quantidade(a.acoes, chave)
  const dias = diasNoPeriodo(a, de, ate)
  const base = {
    cliques: { id: "cliques", rotulo: "Cliques", valor: cli, unidade: "int" as const },
    ctr: { id: "ctr", rotulo: "CTR", valor: r(div(cli * 100, imp)), unidade: "pct" as const },
    cpc: { id: "cpc", rotulo: "CPC", valor: r(div(inv, cli)), unidade: "brl" as const },
    frequencia: { id: "frequencia", rotulo: "Frequência por dia", valor: r(div(imp, alcance), 2), unidade: "num" as const },
    investimento: { id: "investimento", rotulo: "Investimento", valor: r(inv, 2), unidade: "brl" as const },
    inv_dia: { id: "inv_dia", rotulo: "Investimento por dia", valor: r(inv / dias, 2), unidade: "brl" as const },
    pct_conjunto: { id: "pct_conjunto", rotulo: "% do investimento do conjunto", valor: r(div(inv * 100, n(a.investimentoDoConjunto)), 1), unidade: "pct" as const },
    resultado: { id: "resultado", rotulo: def.rotulo, valor: res, unidade: "int" as const },
    custo: { id: "custo", rotulo: def.custo, valor: r(div(inv, res)), unidade: "brl" as const },
    alcance: { id: "alcance", rotulo: "Alcance (soma por dia)", valor: alcance || null, unidade: "int" as const },
  }
  if (tipo === "videoview") {
    const vv = (p: 25 | 50 | 75 | 100): Numero[] => {
      const q = quantidade(a.acoes, `video_p${p}`)
      return [
        { id: `vv${p}`, rotulo: `${p}% do vídeo`, valor: q, unidade: "int" },
        { id: `vv${p}_pct`, rotulo: `${p}% do vídeo, do alcance`, valor: r(div(q * 100, alcance), 1), unidade: "pct" },
      ]
    }
    return {
      numeros: [base.alcance, ...vv(25), ...vv(50), ...vv(75), ...vv(100), base.cliques, base.ctr, base.cpc, base.frequencia, base.investimento, base.inv_dia],
      destaques: ["investimento", "alcance", "vv25_pct", "vv100_pct"],
    }
  }
  if (tipo === "visitas")
    return {
      numeros: [base.alcance, base.cliques, base.ctr, base.cpc, base.frequencia, base.investimento, base.inv_dia, base.pct_conjunto, base.resultado, base.custo],
      destaques: ["investimento", "resultado", "custo", "alcance"],
    }
  return {
    numeros: [base.cliques, base.ctr, base.cpc, base.frequencia, base.investimento, base.inv_dia, base.pct_conjunto, base.resultado, base.custo],
    destaques: ["investimento", "resultado", "custo", "ctr"],
  }
}

/** Os 7 dias até `ate`, um por dia (zero no dia sem dado), com o resultado da campanha. */
function semana(dias: DiaDoBanco[], ate: string, chave: string) {
  const porDia = new Map(dias.map((d) => [d.dia, d]))
  return Array.from({ length: 7 }, (_, i) => {
    const dia = somarDias(ate, i - 6)
    const d = porDia.get(dia)
    return { dia, investimento: n(d?.investimento), resultado: quantidade(d?.acoes, chave) }
  })
}

/** Os criativos de uma campanha montados (todos os lidos são dela). */
export function montarCampanha(lidos: CriativoDoBanco[], de: string, ate: string, vocabulario: Vocabulario): CriativosDaCampanha {
  const { def, chave } = definicaoDaCampanha(lidos, vocabulario)
  const nomes = { resultado: def.rotulo.toLowerCase(), custo: def.custo.toLowerCase() }
  const avaliacoes = avaliarCriativos(lidos.map((a) => ({ id: a.id, investimento: n(a.investimento), resultado: quantidade(a.acoes, chave), inicio: a.inicio })), ate, nomes)
  const tot = lidos.reduce((t, a) => ({ inv: t.inv + n(a.investimento), imp: t.imp + n(a.impressoes), cli: t.cli + n(a.cliques), lnk: t.lnk + n(a.cliquesNoLink), res: t.res + quantidade(a.acoes, chave) }), { inv: 0, imp: 0, cli: 0, lnk: 0, res: 0 })
  const custoMedio = div(tot.inv, tot.res)
  const criativos = lidos.map((a): CriativoMontado => {
    const res = quantidade(a.acoes, chave)
    const inv = n(a.investimento)
    const cli = n(a.cliques)
    const lnk = n(a.cliquesNoLink) || cli
    const { numeros, destaques } = numerosDe(a, def.tipo, def, chave, de, ate)
    const custo = div(inv, res)
    return {
      id: a.id,
      nome: a.nome,
      status: a.status,
      campanha: a.campanha,
      conjunto: a.conjunto,
      conjuntoNome: a.conjuntoNome,
      criativo: a.criativo ? { titulo: a.criativo.titulo || null, texto: a.criativo.texto || null, chamada: a.criativo.chamada || null } : null,
      miniatura: a.miniatura && /^https:\/\//.test(a.miniatura) ? a.miniatura : null,
      formato: a.formato,
      inicio: a.inicio,
      ultimo: a.ultimo,
      numeros,
      destaques,
      avaliacao: avaliacoes.get(a.id) ?? null,
      saturacao: saturacao(
        a.dias.map((d) => ({ dia: d.dia, impressoes: n(d.impressoes), cliques: n(d.cliques), alcance: quantidade(d.acoes, "reach") })),
        ate,
      ),
      custoRelativo: custo !== null && custoMedio ? r(custo / custoMedio) : null,
      ultimos7: semana(a.dias, ate, chave),
      eixos: { investimento: r(inv, 2) ?? 0, resultado: res, cliques: cli, ctr: r(div(cli * 100, n(a.impressoes))), conversao: r(div(res * 100, lnk)) },
    }
  })
  return {
    tipo: def.tipo,
    resultado: { id: def.id, rotulo: def.rotulo, custo: def.custo },
    medias: { ctr: r(div(tot.cli * 100, tot.imp)), conversao: r(div(tot.res * 100, tot.lnk || tot.cli)), custo: r(custoMedio) },
    criativos,
  }
}

/** Criativos de várias campanhas: cada campanha se monta (e se compara) por dentro; a ordem é a do banco. */
export function montarConta(lidos: CriativoDoBanco[], de: string, ate: string, vocabulario: Vocabulario): (CriativoMontado & { resultado: ResultadoDaCampanha })[] {
  const grupos = new Map<string, CriativoDoBanco[]>()
  for (const a of lidos) grupos.set(a.campanha ?? "?", [...(grupos.get(a.campanha ?? "?") ?? []), a])
  const porId = new Map<string, CriativoMontado & { resultado: ResultadoDaCampanha }>()
  for (const g of grupos.values()) {
    const m = montarCampanha(g, de, ate, vocabulario)
    for (const c of m.criativos) porId.set(c.id, { ...c, resultado: m.resultado })
  }
  return lidos.map((a) => porId.get(a.id)!).filter(Boolean)
}
