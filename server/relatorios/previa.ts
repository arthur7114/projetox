import type { SupabaseClient } from "@supabase/supabase-js"

import { somarDias } from "../fontes/meta.js"
import { hojeEmBrasilia, type Vocabulario } from "../ia/textos.js"
import type { BlocoDoDocumento } from "./blocos.js"
import { montarCorpo } from "./corpo.js"
import type { ContextoDaExecucao, CorpoDoRelatorio, Periodo } from "./tipos.js"

// A prévia do relatório em blocos (PD-211 · editor 08.5): o mesmo corpo que o envio monta, com a sessão de quem edita e
// o período do relatório, sem abrir execução nem gravar nada. O texto da IA fica com o pedido à vista (ela escreve no
// envio): a prévia não gasta IA.

/** O período do relatório até hoje (como `interno.periodo_do_relatorio`, no fuso de Brasília). */
export function periodoDoRelatorio(p: Periodo, hoje = hojeEmBrasilia()): { de: string; ate: string } {
  const ontem = somarDias(hoje, -1)
  if (p.tipo === "ontem") return { de: ontem, ate: ontem }
  if (p.tipo === "mes_atual") return { de: `${ontem.slice(0, 8)}01`, ate: ontem }
  if (p.tipo === "mes_anterior") {
    const ate = somarDias(`${hoje.slice(0, 8)}01`, -1)
    return { de: `${ate.slice(0, 8)}01`, ate }
  }
  if (p.tipo === "personalizado" && p.de && p.ate) return { de: p.de, ate: p.ate }
  return { de: somarDias(hoje, -7), ate: ontem }
}

type RelatorioLido = { id: string; nome: string; tipo: "relatorio" | "resumo_ia"; escopo: "empresa" | "midia" | null; secoes: ContextoDaExecucao["relatorio"]["secoes"]; entidade: ContextoDaExecucao["relatorio"]["entidade"]; periodo: Periodo; emails: string[] }
type ContextoLido = {
  pessoa: { id: string; nome: string; email?: string } | null
  empresa: { nome: string; segmento: string | null; vocabulario: Vocabulario; espaco?: string }
  conta: ContextoDaExecucao["conta"]
}

export async function montarPrevia(db: SupabaseClient, empresa: string, relatorio: RelatorioLido, cx: ContextoLido, blocos: BlocoDoDocumento[]): Promise<CorpoDoRelatorio> {
  const ctx: ContextoDaExecucao = {
    execucao: "previa",
    porAgenda: false,
    teste: false,
    relatorio: { id: relatorio.id, tipo: "relatorio", nome: relatorio.nome, escopo: relatorio.escopo, secoes: relatorio.secoes, entidade: relatorio.entidade, periodo: relatorio.periodo, instrucao: null, emails: [] },
    pessoa: { id: cx.pessoa?.id ?? "", nome: cx.pessoa?.nome ?? "", email: cx.pessoa?.email ?? "" },
    para: [],
    limite: false,
    criador: null,
    empresa: { id: empresa, nome: cx.empresa.nome, segmento: cx.empresa.segmento, vocabulario: cx.empresa.vocabulario, espaco: cx.empresa.espaco ?? "" },
    conta: cx.conta,
    periodo: periodoDoRelatorio(relatorio.periodo),
    custo: 0,
    reservado: false,
  }
  return (await montarCorpo(db, ctx, null, blocos)).corpo
}
