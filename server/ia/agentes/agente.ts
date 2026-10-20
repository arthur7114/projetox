import { Agent } from "@mastra/core/agent"
import { createTool } from "@mastra/core/tools"
import type { SupabaseClient } from "@supabase/supabase-js"

import { EsquemaDaResposta } from "../copiloto.js"
import { ferramentasDeLeitura, proporRedistribuicao, type FerramentaDeLeitura } from "../ferramentas.js"
import type { Mercado } from "../../mercado/consulta.js"
import { AGENTES_COM_MERCADO, ferramentasDoMercado } from "../../mercado/ferramentas.js"
import { comCache, criarModelo, type IaPronta } from "../modelo.js"
import { ferramentaDeWidgets } from "../widgets.js"
import type { AgenteDoCatalogo } from "./catalogo.js"
import { ferramentasDaConversa } from "./entrega.js"
import { instrucoesDoAgente, instrucoesDoMomento, type ContaDaMeta, type EmpresaDoAgente, type Momento } from "./instrucoes.js"

// Um agente do Marketing OS no Mastra (ADR-001 · PD-085): um por mensagem, fora do registro do servidor, com as
// ferramentas que leem o banco com a sessão de quem conversa. O que ele tem depende do momento:
//
//   antes     leitura · widget · oferecer_opcoes · pronto_para_entregar
//   depois    leitura · widget · oferecer_opcoes · pronto_para_entregar · responder · proposta
//   entrega   leitura · widget · entregar · proposta
//
// O widget (mostrar_widget · PD-141) só com a Meta Ads com dado: o gráfico ou os criativos com miniatura vão para a tela
// como a parte `data-widget`. Nada é cobrado (PD-131).
//
// Sem a Meta Ads com dado, as ferramentas de mídia saem e o agente trabalha com o print e o que a pessoa contar. Depois da
// entrega, sem saldo, saíam as que leem número; os créditos saíram do produto (PD-131) e a rota sempre manda `comSaldo`.

const MIDIA: FerramentaDeLeitura[] = ["consultar_midia", "detalhar_midia", "anuncios"]

/** As leituras que trazem número (a resposta que usa uma delas é resposta com dado · PD-063). */
export const LEITURAS_COM_DADO = new Set<string>(["consultar_midia", "detalhar_midia", "anuncios", "buscar_metas", "buscar_achados", "consultar_fontes", "anuncios_dos_concorrentes", "seo_de_dominio"])

/** As ferramentas que encerram a vez do agente: a API lê a chamada e escreve a parte da tela. */
export const FERRAMENTAS_DE_CONTROLE = new Set(["oferecer_opcoes", "pronto_para_entregar", "entregar", "responder", "propor_redistribuicao"])

export type ConfigDoAgente = {
  agente: AgenteDoCatalogo
  empresa: { id: string } & EmpresaDoAgente
  conta: ContaDaMeta
  /** A Meta Ads tem dado sincronizado: sem ele, as ferramentas de mídia saem. */
  temMidia: boolean
  momento: Momento
  /** O dossiê da empresa em texto (`dossieEmTexto` · PD-129): o contexto do negócio que todo agente lê. */
  dossie?: string
  /** Concorrentes, anúncios e SEO (PD-116), para os agentes de `AGENTES_COM_MERCADO`. */
  mercado?: Mercado | null
}

export function criarAgente(ia: IaPronta, banco: SupabaseClient, cfg: ConfigDoAgente) {
  const { agente: a, empresa, momento } = cfg
  const lidos = new Set<string>()
  const leitura = ferramentasDeLeitura(banco, { empresa: empresa.id, vocabulario: empresa.vocabulario }, lidos)
  const controle = ferramentasDaConversa()

  const tools: Record<string, unknown> = {}
  const semSaldoDepois = momento.tipo === "depois" && !momento.comSaldo
  for (const f of a.ferramentas) {
    if (!cfg.temMidia && MIDIA.includes(f)) continue
    if (semSaldoDepois && LEITURAS_COM_DADO.has(f)) continue
    tools[f] = leitura[f]
  }
  if (AGENTES_COM_MERCADO.has(a.id)) {
    const mercado = ferramentasDoMercado(banco, cfg.mercado ?? null, { empresa: empresa.id })
    for (const [nome, f] of Object.entries(mercado)) if (!(semSaldoDepois && LEITURAS_COM_DADO.has(nome))) tools[nome] = f
  }
  // Os widgets da biblioteca (PD-104 · PD-141): o gráfico ou os criativos com miniatura, montados com o dado do banco.
  if (cfg.temMidia && !semSaldoDepois) tools.mostrar_widget = ferramentaDeWidgets(banco, { empresa: empresa.id, vocabulario: empresa.vocabulario, moeda: cfg.conta?.moeda ?? null }, lidos)
  if (momento.tipo === "entrega") {
    tools.entregar = controle.entregar
  } else {
    tools.oferecer_opcoes = controle.oferecer_opcoes
    tools.pronto_para_entregar = controle.pronto_para_entregar
  }
  if (momento.tipo === "depois" && momento.comSaldo) {
    tools.responder = createTool({
      id: "responder",
      description: "Responde a uma pergunta com dado (das ferramentas ou do print), no padrão de evidência. Chame uma vez, no fim, depois de ler os números.",
      inputSchema: EsquemaDaResposta,
      execute: async () => ({ ok: true }),
    })
  }
  if (a.propoeVerba && cfg.temMidia && momento.tipo !== "antes" && !semSaldoDepois) tools.propor_redistribuicao = proporRedistribuicao(banco, { empresa: empresa.id, vocabulario: empresa.vocabulario })

  const agente = new Agent({
    id: `marketing-os-${a.id}`,
    name: a.nome,
    // A parte estável primeiro (o cache dos modelos da Anthropic aproveita); o momento depois.
    instructions: [comCache([instrucoesDoAgente(a, empresa, cfg.conta, cfg.temMidia), cfg.dossie].filter(Boolean).join("\n\n")), { role: "system" as const, content: instrucoesDoMomento(a, empresa.vocabulario, momento) }],
    model: criarModelo(ia),
    tools: tools as never,
  })
  return { agente, lidos }
}
