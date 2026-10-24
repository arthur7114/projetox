import { z } from "zod"

import { ehPecaDeFonte, higienizar, Peca } from "../dashboards/pecas.js"
import type { Vocabulario } from "../ia/textos.js"
import { SECOES } from "./tipos.js"

// O relatório em blocos (PD-211 · contrato 08): o documento é a lista de blocos, na ordem da pessoa. Cada bloco é um
// título, um texto fixo (o que a pessoa escreveu), um texto da IA (a instrução fica à vista e ela escreve a cada envio,
// para o relatório agendado não repetir o da semana passada), uma das seções de sempre (o resumo, as metas, o que
// mudou…) ou uma peça de dado da biblioteca dos dashboards (PD-091). Relatório sem blocos segue pelas seções.

export const MAXIMO_DE_BLOCOS = 20

/** O título de cada seção de sempre, como o corpo escreve (server/relatorios/corpo.ts). */
export const TITULO_DA_SECAO: Record<(typeof SECOES)[number], string> = {
  resumo_do_dia: "Resumo do dia",
  resumo_executivo: "Resumo executivo",
  indicadores_vs_meta: "Indicadores vs meta",
  o_que_mudou: "O que mudou",
  precisa_de_acao: "Precisa de ação",
  campanhas: "Campanhas",
  recomendacoes: "Recomendações",
  proximas_acoes: "Próximas ações",
}
const Id = z.string().regex(/^[a-z0-9-]{1,40}$/)

export const BlocoDoDocumento = z.discriminatedUnion("tipo", [
  z.object({ id: Id, tipo: z.literal("titulo"), texto: z.string().trim().min(1).max(120) }),
  z.object({
    id: Id,
    tipo: z.literal("texto"),
    /** "fixo": o texto vai como está; "ia": a IA escreve a cada envio, pela instrução. */
    modo: z.enum(["fixo", "ia"]),
    texto: z.string().trim().max(2000).optional(),
    instrucao: z.string().trim().max(400).optional(),
    /** O texto em destaque (a caixa do topo, como a leitura para quem lê). */
    destaque: z.boolean().optional(),
  }),
  z.object({ id: Id, tipo: z.literal("secao"), secao: z.enum(SECOES) }),
  z.object({ id: Id, tipo: z.literal("peca"), peca: Peca }),
])
export type BlocoDoDocumento = z.infer<typeof BlocoDoDocumento>

/**
 * Os blocos que valem: os válidos, com o texto fixo e a instrução da IA preenchidos, a peça higienizada para a empresa
 * (como nos dashboards), sem seção repetida e com ids únicos. Nada válido: nulo (o relatório segue pelas seções).
 */
export function lerBlocos(brutos: unknown, v: Vocabulario): BlocoDoDocumento[] | null {
  if (!Array.isArray(brutos)) return null
  const ids = new Set<string>()
  const secoes = new Set<string>()
  const out: BlocoDoDocumento[] = []
  for (const x of brutos.slice(0, MAXIMO_DE_BLOCOS * 2)) {
    const r = BlocoDoDocumento.safeParse(x)
    if (!r.success) continue
    const b = r.data
    if (b.tipo === "texto" && (b.modo === "fixo" ? !b.texto : !b.instrucao)) continue
    if (b.tipo === "secao") {
      if (secoes.has(b.secao)) continue
      secoes.add(b.secao)
    }
    let id = b.id
    for (let n = 2; ids.has(id); n++) id = `${b.id.slice(0, 36)}-${n}`
    ids.add(id)
    if (b.tipo === "peca") {
      // Nesta fatia, o relatório lê só a Meta Ads: a peça do GA4, da loja ou do CRM fica de fora.
      if (ehPecaDeFonte(b.peca)) continue
      const [h] = higienizar([b.peca], v)
      if (!h) continue
      out.push({ ...b, id, peca: h })
    } else out.push({ ...b, id })
    if (out.length >= MAXIMO_DE_BLOCOS) break
  }
  return out.length ? out : null
}

/** As seções que os blocos pedem (o corpo lê só o dado delas). */
export const secoesDosBlocos = (bs: BlocoDoDocumento[]) => bs.flatMap((b) => (b.tipo === "secao" ? [b.secao] : []))
