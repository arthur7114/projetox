import { Agent } from "@mastra/core/agent"
import { createTool } from "@mastra/core/tools"
import { z } from "zod"

import { DEF_DE_ACAO, DIMENSOES, higienizar, metricas, metricasDaEmpresa, METRICAS_DE_ACAO, Peca, ROTULO_DA_DIMENSAO, ROTULO_DO_TIPO, TIPOS, TIPOS_DE_CAMPANHA, VISUAIS, type Formula, type MetricaDaMidia, type TipoDeCampanha } from "../dashboards/pecas.js"
import type { ConteudoDoUsuario } from "./anexos.js"
import { comCache, criarModelo, OPCOES, somarUso, type IaPronta, type PassoDoModelo, type Uso } from "./modelo.js"
import { hojeEmBrasilia, horaEDia, nomes, VOZ, type Vocabulario } from "./textos.js"

// Criar dashboard por prompt (PD-070 · PD-091 · contrato 16.2): a pessoa descreve o que quer ver e a IA escolhe as peças
// da biblioteca (server/dashboards/pecas.ts) sobre a Meta Ads. Um agente por pedido, com três ferramentas que entregam
// o resultado e encerram: `montar_dashboard` (a prévia, que custa 5 créditos quando chega), `perguntar` e `falta_fonte`
// (não gastam). O catálogo de métricas vai no system prompt, no vocabulário da empresa (PD-048); o schema é plano (sem
// união na raiz) para valer em todos os modelos do OpenRouter.

export const CUSTO_DO_DASHBOARD = 5

/** O dashboard que a IA montou: o que a prévia mostra e o que Salvar grava. */
export type DashboardGerado = { titulo: string; descricao: string; pecas: Peca[] }

export type Entrega =
  | { tipo: "montou"; dashboard: DashboardGerado; resumo: string; sugestoes: string[] }
  | { tipo: "pergunta"; texto: string; sugestoes: string[] }
  | { tipo: "falta_fonte"; fonte: "google_ads" | "ga4" | "search_console" | "loja" | "crm"; texto: string }

export type ContextoDoCompositor = {
  nome: string
  segmento: string | null
  vocabulario: Vocabulario
  conta: { nome: string | null; moeda: string | null; atualizadaEm: string | null }
  /** As campanhas com dado nos últimos 30 dias (para o filtro por nome). */
  campanhas: { nome: string; status: string | null }[]
  /** As métricas suas da empresa (PD-213): a fórmula e o filtro de cada uma, para a peça `metrica_sua`. */
  metricasSuas?: (Formula & { filtroTipo: TipoDeCampanha | null; filtroNome: string | null; texto: string })[]
}

export type Turno = { role: "user" | "assistant"; content: string }

/** Até quantas peças um dashboard guarda (o banco aceita 8 · `interno.spec_valido`). */
export const MAXIMO_DE_PECAS = 8

/**
 * O resultado da IA com o dashboard que a pessoa edita (PD-210): o id fixo de cada peça e, com peças selecionadas, só
 * elas mudam. Peça do atual que voltou mantém o id; as outras ganham um id livre (`p<n>`). Sem seleção (ou sem atual),
 * o que a IA mandou vale inteiro. Com seleção, as não selecionadas ficam como estão; a selecionada que não voltou sai
 * (a pessoa pediu para tirar) e as novas entram logo depois da última selecionada.
 */
export function mesclarPecas(atual: Peca[] | null, selecionadas: string[], vindas: Peca[]): Peca[] {
  return mesclar(atual, selecionadas, vindas, MAXIMO_DE_PECAS)
}

/** A mesma mescla para qualquer lista com id (as peças do dashboard, os blocos do relatório · PD-211). */
export function mesclar<T extends { id: string }>(atual: T[] | null, selecionadas: string[], vindas: T[], maximo: number): T[] {
  const doAtual = new Set((atual ?? []).map((p) => p.id))
  const usados = new Set<string>()
  const livre = () => {
    let n = 1
    while (usados.has(`p${n}`) || doAtual.has(`p${n}`)) n += 1
    return `p${n}`
  }
  const comId = vindas.map((p) => {
    const id = doAtual.has(p.id) && !usados.has(p.id) ? p.id : livre()
    usados.add(id)
    return { ...p, id }
  })
  const escolhidas = new Set(selecionadas.filter((id) => doAtual.has(id)))
  if (!atual?.length || !escolhidas.size) return comId.slice(0, maximo)
  const trocadas = new Map(comId.filter((p) => escolhidas.has(p.id)).map((p) => [p.id, p]))
  const novas = comId.filter((p) => !doAtual.has(p.id))
  const ultima = atual.reduce((i, p, j) => (escolhidas.has(p.id) ? j : i), -1)
  const saida: T[] = []
  atual.forEach((p, j) => {
    if (!escolhidas.has(p.id)) saida.push(p)
    else if (trocadas.has(p.id)) saida.push(trocadas.get(p.id)!)
    if (j === ultima) saida.push(...novas)
  })
  return saida.slice(0, maximo)
}

/** O que a peça da métrica sua leva: a fórmula e o filtro da métrica (o tipo e o "nome contém"). */
function comMetricaSua(m: NonNullable<ContextoDoCompositor["metricasSuas"]>[number], ativas: boolean) {
  const formula: Formula = { id: m.id, nome: m.nome, a: m.a, operacao: m.operacao, b: m.b, unidade: m.unidade, maiorMelhor: m.maiorMelhor }
  return {
    formula,
    metricas: formula.b && formula.operacao ? [formula.a, formula.b] : [formula.a],
    filtro: { ...(m.filtroNome ? { nomeContem: m.filtroNome } : {}), ...(ativas ? { status: "ativas" as const } : {}), ...(m.filtroTipo ? { tipo: m.filtroTipo } : {}) },
  }
}

function instrucoes(c: ContextoDoCompositor): string {
  const n = nomes(c.vocabulario)
  const defs = metricas(c.vocabulario)
  const venda = c.vocabulario === "venda"
  return [
    `Você monta dashboards da The Growth para a empresa ${c.nome}${c.segmento ? ` (${c.segmento})` : ""}. A pessoa descreve o que quer ver e você escolhe as peças da biblioteca.`,
    `A fonte conectada é a Meta Ads, conta ${c.conta.nome ?? "sem nome"}, em ${c.conta.moeda ?? "BRL"}, com dado até ${horaEDia(c.conta.atualizadaEm) ?? "a última sincronização"}. Hoje é ${hojeEmBrasilia()} em Brasília.`,
    "Por pedido, o dashboard usa só a Meta Ads. GA4 (site), Search Console, loja (Nuvemshop) e CRM (HubSpot, RD Station CRM) têm dashboards prontos na central (Pago vs orgânico, Busca orgânica, E-commerce, Produtos, Vendas); Google Ads não tem conector.",
    `O resultado desta empresa se chama ${n.Resultado} e o custo dele, ${n.Custo}.${venda ? " Receita atribuída e ROAS são das compras atribuídas à Meta." : " Esta empresa capta leads: não há receita nem ROAS."}`,
    "",
    "Métricas (use o id):",
    ...metricasDaEmpresa(c.vocabulario).map((m) => `- ${m}: ${defs[m].rotulo}, ${defs[m].descricao}`),
    "Etapas do funil (das ações da Meta; a etapa que a conta não usa fica vazia):",
    ...METRICAS_DE_ACAO.map((m) => `- ${m}: ${DEF_DE_ACAO[m].rotulo}, ${DEF_DE_ACAO[m].descricao}`),
    ...(c.metricasSuas?.length
      ? [
          "Métricas suas (criadas pela empresa em Dados da empresa; use metrica_sua com o id, uma por peça, e metricas com a primeira métrica da fórmula; o filtro da métrica já vem com ela):",
          ...c.metricasSuas.map((m) => `- ${m.id}: ${m.nome}, ${m.texto}`),
        ]
      : []),
    "",
    "Peças:",
    "- numeros: até 4 métricas; os totais do período com a variação. Sem dimensão.",
    "- barras: 1 métrica por campanha, conjunto, anúncio ou dia.",
    "- tabela: até 4 métricas por campanha, conjunto, anúncio ou dia; ordena pela primeira.",
    "- serie: 1 ou 2 métricas por dia, ao longo do período.",
    "Visual (opcional, muda só o desenho; null no padrão):",
    "- rosca: barras por campanha, conjunto ou anúncio de uma métrica de volume (investimento, resultados, receita, cliques): a participação de cada um no total.",
    "- ranking: barras por campanha, conjunto ou anúncio, com a posição e a variação contra o período anterior.",
    "- combinado: serie com 2 métricas: barras da primeira e linha da segunda (investimento e resultados por dia).",
    "- area: serie com 1 métrica, em área, com o período anterior tracejado.",
    "- funil: numeros com o funil impressões → cliques → cliques no link → resultados (as métricas ficam essas).",
    "- antes_depois: numeros com cada métrica no período anterior e no atual, lado a lado.",
    "- funil com etapas próprias: numeros com até 7 métricas de volume na ordem (ex.: impressoes, cliques_no_link, pageviews, leads_meta; no e-commerce, view_content, carrinhos, pagamentos, compras).",
    "- dispersao: tabela por campanha, conjunto ou anúncio com 2 métricas: a primeira no eixo X, a segunda no Y (investimento × resultados).",
    "- cartoes: tabela por campanha, conjunto ou anúncio em cartões, com a avaliação (acima, na média, abaixo) pelo custo do resultado.",
    "- avaliacao: tabela com a % da verba e a avaliação de cada linha (os públicos: conjuntos).",
    "- dias_da_semana: barras por dia de uma métrica, como a média de cada dia da semana (o padrão dos melhores e piores dias).",
    `Dimensões: ${DIMENSOES.map((d) => `${d} (${ROTULO_DA_DIMENSAO[d].toLowerCase()})`).join(", ")}.`,
    "",
    "Regras:",
    "- De 1 a 8 peças. Números primeiro quando o pedido fala de totais. Largura 12 para números e tabelas; 6 para duas barras ou duas séries lado a lado; 12 para uma barra ou série sozinha.",
    "- Ordem: custo (custo, cpm, cpc) do menor ao maior (asc); volume e taxas, do maior ao menor (desc). Limite: 8 nas barras, 10 nas tabelas, até 20.",
    "- filtro_nome: só as linhas cujo nome contém o texto; em números e séries, o nome da campanha. Use quando a pessoa fala de um grupo de campanhas, com o trecho comum aos nomes da lista de campanhas.",
    "- filtro_status: ativas quando a pessoa pede só o que está rodando agora.",
    `- filtro_tipo: só as campanhas de um tipo (${TIPOS_DE_CAMPANHA.map((t) => `${t} = ${ROTULO_DO_TIPO[t].toLowerCase()}`).join(", ")}), quando a pessoa fala de um tipo de campanha.`,
    "- O dashboard não guarda período: quem abre escolhe (este mês, últimos 7 ou 30 dias, mês passado). Não crie peça para período.",
    "- Frequência e alcance não existem nesta fonte: monte sem eles e diga isso no resumo.",
    '- Títulos curtos que dizem o que a peça mostra, como "CPL por campanha, do menor ao maior".',
    "",
    "Como entregar (chame uma das ferramentas, uma vez):",
    "- montar_dashboard: quando dá para montar com a Meta Ads, mesmo que parte do pedido fique de fora (diga o que ficou de fora no resumo).",
    "- falta_fonte: quando o pedido inteiro depende de Google Ads, GA4, Search Console, loja ou CRM (a tela leva ao dashboard pronto da fonte). Não gasta crédito.",
    "- perguntar: quando o pedido é vago demais para escolher métricas; traga 2 ou 3 pedidos prontos como sugestão. Não gasta crédito.",
    "- Se a mensagem traz um dashboard atual, a pessoa pede mudança: parta dele e mude só o que ela pediu; mantenha o título, salvo se o assunto mudar. Cada peça que continua (mudada ou igual) volta com o id dela; peça nova vai com id null.",
    "- Se a pessoa anexar uma imagem (print de um dashboard ou relatório), use-a como referência do que montar, com as peças da biblioteca e o dado da Meta Ads.",
    VOZ,
  ].join("\n")
}

/**
 * A mensagem do pedido: as campanhas (para o filtro), o dashboard atual (o que a pessoa edita, com o id de cada peça ·
 * PD-210), as peças que ela selecionou e o texto dela.
 */
export function mensagemDoPedido(c: ContextoDoCompositor, atual: DashboardGerado | null, pedido: string, selecionadas: { id: string; metrica?: string }[] = []): string {
  const campanhas = c.campanhas.slice(0, 40).map((x) => `${x.nome}${x.status === "ACTIVE" ? " (ativa)" : ""}`)
  const titulo = (id: string) => atual?.pecas.find((p) => p.id === id)?.titulo ?? id
  const escolhidas = selecionadas.filter((s) => atual?.pecas.some((p) => p.id === s.id))
  return [
    campanhas.length ? `Campanhas da Meta Ads com dado nos últimos 30 dias: ${campanhas.join("; ")}.` : "A Meta Ads não teve campanha com dado nos últimos 30 dias.",
    atual ? `Dashboard atual (para mudar): ${JSON.stringify(atual)}` : "",
    escolhidas.length
      ? `A pessoa selecionou ${escolhidas.map((s) => `a peça ${s.id} ("${titulo(s.id)}")${s.metrica ? `, no número ${s.metrica}` : ""}`).join(" e ")}: mude só ${escolhidas.length === 1 ? "essa peça" : "essas peças"}. Devolva o dashboard inteiro; as outras peças voltam iguais, com o mesmo id. Para tirar uma peça selecionada, deixe-a de fora.`
      : "",
    "",
    `Pedido: ${pedido}`,
  ]
    .filter((l, i, todas) => l || i === todas.length - 2)
    .join("\n")
}

/**
 * Monta, pergunta ou diz a fonte que falta. `entrega` nula: o modelo não chamou nenhuma ferramenta válida (o `texto`
 * dele, se houver, vai como pergunta). O uso de cada chamada soma em `uso`, que é da rota: ela registra mesmo quando a
 * geração falha no meio ou é parada (PD-084).
 */
export async function comporDashboard(
  ia: IaPronta,
  c: ContextoDoCompositor,
  historico: Turno[],
  conteudo: ConteudoDoUsuario,
  uso: Uso,
  abortSignal?: AbortSignal,
  /** O dashboard que a pessoa edita e as peças que ela selecionou (PD-210): o id fixo e a mudança só no selecionado. */
  edicao: { atual: DashboardGerado | null; selecionadas: string[] } = { atual: null, selecionadas: [] },
): Promise<{ entrega: Entrega | null; texto: string }> {
  const permitidas = [...metricasDaEmpresa(c.vocabulario), ...METRICAS_DE_ACAO] as unknown as [MetricaDaMidia, ...MetricaDaMidia[]]
  let entrega: Entrega | null = null

  const PecaDaIa = z.object({
    id: z.string().max(40).nullable().describe("o id da peça do dashboard atual que esta é (mudada ou igual); null em peça nova"),
    tipo: z.enum(TIPOS),
    titulo: z.string().min(1).max(80),
    largura: z.number().int().describe("4, 6 ou 12 (de 12 colunas)"),
    metricas: z.array(z.enum(permitidas)).min(1).max(7).describe("até 4; no funil, até 7 etapas"),
    dimensao: z.enum(DIMENSOES).nullable().describe("null em numeros; dia em serie"),
    ordem: z.enum(["asc", "desc"]).nullable(),
    limite: z.number().int().nullable(),
    filtro_nome: z.string().max(60).nullable(),
    filtro_status: z.enum(["ativas", "todas"]).nullable(),
    filtro_tipo: z.enum(TIPOS_DE_CAMPANHA).nullable().describe("null em todas as campanhas"),
    visual: z.enum(VISUAIS).nullable().describe("null no desenho padrão do tipo"),
    metrica_sua: z.string().max(40).nullable().describe("o id de uma métrica sua; null nas métricas do catálogo"),
  })
  const suas = new Map((c.metricasSuas ?? []).map((m) => [m.id, m]))

  const montar = createTool({
    id: "montar_dashboard",
    description: "Entrega o dashboard montado (a prévia que a pessoa vê e pode salvar). Chame uma vez.",
    inputSchema: z.object({
      titulo: z.string().min(1).max(60).describe("Nome do dashboard."),
      descricao: z.string().min(1).max(160).describe("O que ele mostra, numa frase, para a lista de dashboards."),
      resumo: z.string().min(1).max(500).describe("Para a pessoa: o que você entendeu, as peças que escolheu e o que ficou de fora."),
      pecas: z.array(PecaDaIa).min(1).max(MAXIMO_DE_PECAS),
      sugestoes: z.array(z.string().max(80)).max(3).describe("Até 3 pedidos de mudança curtos, em minúsculas."),
    }),
    execute: async (d) => {
      const brutas = d.pecas.map((p, i) => ({
        // O id que o modelo devolveu, quando é de uma peça do atual; o resto ganha um id livre em `mesclarPecas`.
        id: p.id && /^[a-z0-9-]{1,40}$/.test(p.id) ? p.id : `n${i + 1}`,
        tipo: p.tipo,
        titulo: p.titulo.trim(),
        largura: p.largura <= 4 ? 4 : p.largura <= 6 ? 6 : 12,
        metricas: p.metricas,
        dimensao: p.dimensao,
        ordem: p.ordem,
        limite: p.limite === null ? null : Math.min(20, Math.max(1, p.limite)),
        filtro: {
          ...(p.filtro_nome?.trim() ? { nomeContem: p.filtro_nome.trim() } : {}),
          ...(p.filtro_status === "ativas" ? { status: "ativas" as const } : {}),
          ...(p.filtro_tipo ? { tipo: p.filtro_tipo } : {}),
        },
        ...(p.visual ? { visual: p.visual } : {}),
        // A métrica sua: a fórmula vai no spec, e o filtro dela vale acima do que a IA pôs (PD-213).
        ...(p.metrica_sua && suas.has(p.metrica_sua) ? comMetricaSua(suas.get(p.metrica_sua)!, p.filtro_status === "ativas") : {}),
      }))
      const validas = brutas.map((p) => Peca.safeParse(p)).filter((r) => r.success).map((r) => r.data)
      const higienizadas = higienizar(validas, c.vocabulario)
      if (!higienizadas.length) return { erro: "Nenhuma peça válida: use as métricas e dimensões do catálogo." }
      const pecas = mesclarPecas(edicao.atual?.pecas ?? null, edicao.selecionadas, higienizadas)
      if (!pecas.length) return { erro: "O dashboard ficaria sem peça: mantenha ao menos uma." }
      entrega = {
        tipo: "montou",
        dashboard: { titulo: d.titulo.trim(), descricao: d.descricao.trim(), pecas },
        resumo: d.resumo.trim(),
        sugestoes: d.sugestoes.map((s) => s.trim()).filter(Boolean).slice(0, 3),
      }
      return { ok: true, pecas: pecas.length }
    },
  })

  const perguntar = createTool({
    id: "perguntar",
    description: "Pede à pessoa o que falta para montar, com pedidos prontos como sugestão. Não gasta crédito.",
    inputSchema: z.object({
      texto: z.string().min(1).max(400),
      sugestoes: z.array(z.string().min(1).max(80)).min(1).max(3).describe("Pedidos prontos, como a pessoa escreveria."),
    }),
    execute: async (d) => {
      entrega = { tipo: "pergunta", texto: d.texto.trim(), sugestoes: d.sugestoes.map((s) => s.trim()).filter(Boolean).slice(0, 3) }
      return { ok: true }
    },
  })

  const faltaFonte = createTool({
    id: "falta_fonte",
    description: "Diz que o pedido depende de uma fonte que a empresa não tem conectada. Não gasta crédito.",
    inputSchema: z.object({
      fonte: z.enum(["google_ads", "ga4", "search_console", "loja", "crm"]),
      texto: z.string().min(1).max(400).describe("O que o pedido precisa e por que a Meta Ads não tem. Não prometa conector nem dashboard: a tela completa com o caminho."),
    }),
    execute: async (d) => {
      entrega = { tipo: "falta_fonte", fonte: d.fonte, texto: d.texto.trim() }
      return { ok: true }
    },
  })

  const agente = new Agent({
    id: "compositor-de-dashboards",
    name: "Compositor de dashboards",
    instructions: comCache(instrucoes(c)),
    model: criarModelo(ia),
    tools: { montar_dashboard: montar, perguntar, falta_fonte: faltaFonte },
  })

  const r = await agente.generate([...historico, { role: "user" as const, content: conteudo }] as never, {
    // Uma volta a mais se a montagem voltar com erro de validação.
    maxSteps: 3,
    providerOptions: OPCOES,
    modelSettings: { maxOutputTokens: 8000 },
    abortSignal,
    onStepFinish: (passo: PassoDoModelo) => somarUso(uso, passo),
    // Entregue, não há mais o que fazer.
    stopWhen: (() => entrega !== null) as never,
  })
  return { entrega, texto: ((r as { text?: string }).text ?? "").trim() }
}

// ─── Histórico da conversa ────────────────────────────────────────────────────────────────────────────────────
// O que vem da tela não é confiável: cada turno é cortado no tamanho do pedido (2000) e as peças passam pela mesma
// validação do salvar, para a conversa não mandar ao modelo mais do que um pedido manda.

/** O tamanho de um pedido (a rota recusa acima disso); cada turno do histórico é cortado nele. */
export const TAMANHO_DO_PEDIDO = 2000

type Parte = { type?: string; text?: string; data?: unknown }
type MensagemDaTela = { role: string; parts: unknown[] }

export const textoDaMensagem = (m: MensagemDaTela) =>
  (m.parts as Parte[])
    .map((p) => (p.type === "text" && typeof p.text === "string" ? p.text : ""))
    .join(" ")
    .trim()

/** As peças de uma prévia como a tela mandou: só as válidas, higienizadas para a empresa (no máximo 8). */
function pecasDaPrevia(spec: { pecas?: unknown } | undefined, v: Vocabulario): Peca[] {
  if (!Array.isArray(spec?.pecas)) return []
  const validas = spec.pecas.map((x) => Peca.safeParse(x)).filter((x) => x.success).map((x) => x.data)
  return higienizar(validas, v)
}

type SpecDaTela = { titulo?: unknown; descricao?: unknown; pecas?: unknown }
const specDe = (p: Parte | undefined) => (p?.data as { spec?: SpecDaTela } | undefined)?.spec

/** A última prévia da conversa (o dashboard que a pessoa vê agora). */
export function ultimaPrevia(mensagens: MensagemDaTela[], v: Vocabulario): DashboardGerado | null {
  for (let i = mensagens.length - 1; i >= 0; i--) {
    const m = mensagens[i]
    if (m.role !== "assistant") continue
    const spec = specDe((m.parts as Parte[]).findLast((x) => x.type === "data-preview"))
    if (!spec || typeof spec.titulo !== "string") continue
    const pecas = pecasDaPrevia(spec, v)
    if (pecas.length) return { titulo: spec.titulo.slice(0, 80), descricao: typeof spec.descricao === "string" ? spec.descricao.slice(0, 300) : "", pecas }
  }
  return null
}

/** O histórico em texto, das últimas trocas: o pedido da pessoa e o que a IA entregou (resumo, prévia ou aviso). */
export function historicoDaConversa(mensagens: MensagemDaTela[], v: Vocabulario): Turno[] {
  const corte = (t: string) => (t.length > TAMANHO_DO_PEDIDO ? `${t.slice(0, TAMANHO_DO_PEDIDO)}…` : t)
  return mensagens
    .slice(-12)
    .map((m): Turno | null => {
      if (m.role === "user") {
        const t = textoDaMensagem(m)
        return t ? { role: "user", content: corte(t) } : null
      }
      if (m.role !== "assistant") return null
      const partes: string[] = []
      for (const p of m.parts as Parte[]) {
        if (p.type === "text" && typeof p.text === "string" && p.text) partes.push(p.text)
        if (p.type === "data-preview") {
          const s = specDe(p)
          const pecas = pecasDaPrevia(s, v)
          if (pecas.length)
            partes.push(`Prévia entregue: "${typeof s?.titulo === "string" ? s.titulo.slice(0, 80) : ""}" com ${pecas.map((x) => `${x.tipo} de ${x.formula ? x.formula.nome : x.metricas.join(", ")}${x.dimensao ? ` por ${x.dimensao}` : ""}`).join("; ")}.`)
        }
        if (p.type === "data-notice") {
          const t = (p.data as { texto?: unknown } | undefined)?.texto
          if (typeof t === "string" && t) partes.push(t)
        }
      }
      return partes.length ? { role: "assistant", content: corte(partes.join("\n")) } : null
    })
    .filter((t): t is Turno => !!t)
}
