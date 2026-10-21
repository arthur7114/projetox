import { createTool } from "@mastra/core/tools"
import type { SupabaseClient } from "@supabase/supabase-js"
import { z } from "zod"

import { lerWidget, unidadeDoWidget, type Melhor, type Widget } from "../../shared/widgets/esquema.js"
import { resumoDoWidget } from "../../shared/widgets/resumo.js"
import { METRICAS, metricas as definicoes, metricasDaEmpresa, valorDe, type Metrica } from "../dashboards/pecas.js"
import { somarDias } from "../fontes/meta.js"
import { miniaturasDe } from "../fontes/miniaturas.js"
import { lerCriativos, montarConta } from "../criativos/leitura.js"
import { diasEntre, periodoDeComparacao, somas, type LinhaDoBanco } from "../rotas/midia.js"
import { faixa, hojeEmBrasilia, somar, type Somas, type Vocabulario } from "./textos.js"

// A IA responde com widgets da biblioteca (PD-104 · PD-105): a ferramenta `mostrar_widget` recebe o que mostrar (o tipo,
// as métricas, o nível e o período) e o servidor monta o widget com o dado do banco, lido com a sessão de quem conversa.
// A IA nunca escreve número nem endereço de miniatura: ela escolhe a forma, o banco dá o dado. O widget vai para a tela
// como a parte `data-widget` da resposta (server/rotas/ia.ts) e, para o modelo, volta o resumo em texto com os números.

const TIPOS = ["numeros", "linha", "combinado", "barras", "rosca", "ranking", "tabela", "grade_criativos", "funil", "dispersao", "cascata_meta", "progresso_meta", "antes_depois"] as const
type TipoPedido = (typeof TIPOS)[number]

const Dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("AAAA-MM-DD")

/** O pedido do modelo: generoso de propósito (nulos aceitos), como o de `responder`; o servidor completa o que falta. */
export const PedidoDeWidget = z.object({
  tipo: z.enum(TIPOS).describe(
    [
      "numeros: números grandes com variação e minilinha",
      "linha: uma ou duas métricas por dia, com o período anterior tracejado",
      "combinado: barras (1ª métrica) e linha (2ª) por dia",
      "barras: uma métrica por campanha, conjunto ou anúncio",
      "rosca: a participação de cada campanha numa métrica de volume (investimento, resultados)",
      "ranking: as melhores ou piores entidades numa métrica, com a variação",
      "tabela: entidades com até 4 métricas",
      "grade_criativos: os anúncios com a miniatura do criativo e as métricas",
      "funil: impressões, cliques, cliques no link e resultados",
      "dispersao: investimento × custo por resultado de cada entidade",
      "cascata_meta: a meta do mês de uma métrica (atual, meta, o que falta hoje, tendência, previsão)",
      "progresso_meta: todas as metas do mês com o ritmo",
      "antes_depois: métricas no período atual e no de comparação",
    ].join(" · "),
  ),
  titulo: z.string().describe("Título curto do widget, em português, até 80 caracteres."),
  de: Dia.describe("Primeiro dia do período (AAAA-MM-DD). Nas metas, ignorado: é o mês corrente."),
  ate: Dia.describe("Último dia do período, hoje ou antes."),
  comparar: z.enum(["anterior", "ano", "nenhum"]).nullish().describe("Comparação: o período anterior (padrão), o mesmo do ano anterior, ou nenhuma."),
  metricas: z.array(z.enum(METRICAS)).nullish().describe("As métricas, na ordem. Sem elas, as do tipo (investimento, resultados e custo)."),
  nivel: z.enum(["campanha", "conjunto", "anuncio"]).nullish().describe("O nível das entidades em barras, rosca, ranking, tabela e dispersão. Padrão: campanha."),
  ordem: z.enum(["asc", "desc"]).nullish().describe("asc: do menor ao maior (custo, para os melhores) · desc: do maior ao menor."),
  limite: z.number().int().nullish().describe("Quantas entidades ou criativos, até 12."),
  campanha: z.string().max(40).nullish().describe("Só esta campanha (o id), nos números, linha, combinado, funil e criativos."),
})
export type PedidoDeWidget = z.infer<typeof PedidoDeWidget>

type Entidade = LinhaDoBanco & { id: string; nome: string; status: string | null }
type Anuncio = { id: string; nome: string; status: string | null; conjunto: string | null; miniatura?: string | null; formato?: "imagem" | "video" | "carrossel" | null; investimento: number; impressoes: number; cliques: number; cliquesNoLink: number; resultado: number; valor: number }

const NEUTRAS = new Set<Metrica>(["investimento", "impressoes", "cliques", "cliques_no_link"])
const VOLUME = new Set<Metrica>(["investimento", "resultados", "receita", "impressoes", "cliques", "cliques_no_link"])
const META_PARA_METRICA: Record<string, Metrica> = { spend: "investimento", leads: "resultados", cpl: "custo", roas: "roas", ctr: "ctr", cpm: "cpm" }

const r4 = (n: number | null) => (n === null || !Number.isFinite(n) ? null : Math.round(n * 10_000) / 10_000)

export type EmpresaDoWidget = { empresa: string; vocabulario: Vocabulario; moeda: string | null }

/** Monta o widget pedido com o dado do banco; `{ erro }` quando o pedido não fecha (período, metas que não existem). */
export async function montarWidget(banco: SupabaseClient, p: EmpresaDoWidget, pedido: PedidoDeWidget): Promise<{ widget: Widget } | { erro: string }> {
  const v = p.vocabulario
  const defs = definicoes(v)
  const permitidas = new Set(metricasDaEmpresa(v))
  const hoje = hojeEmBrasilia()
  const tipo: TipoPedido = pedido.tipo
  const { de, ate } = pedido
  if (tipo !== "cascata_meta" && tipo !== "progresso_meta" && (de > ate || ate > hoje || diasEntre(de, ate) > 400)) return { erro: "Período inválido: até 400 dias, terminando hoje ou antes." }
  const comparar = pedido.comparar ?? "anterior"
  const comp = periodoDeComparacao(de, ate, comparar)
  const padrao: Metrica[] = ["investimento", "resultados", "custo"]
  const ms = ([...new Set(pedido.metricas ?? [])].filter((m) => permitidas.has(m)) as Metrica[]).slice(0, 4)
  const metricas = ms.length ? ms : padrao
  const melhor = (m: Metrica): Melhor => (NEUTRAS.has(m) ? "neutro" : defs[m].maiorMelhor ? "maior" : "menor")
  const limite = Math.max(1, Math.min(12, pedido.limite ?? (tipo === "grade_criativos" ? 6 : 8)))
  const nivel = pedido.nivel ?? "campanha"
  const casca = {
    titulo: pedido.titulo.trim().slice(0, 100) || "Widget",
    moeda: p.moeda && /^[A-Z]{3}$/.test(p.moeda) ? p.moeda : "BRL",
    fonte: "Meta Ads",
    periodo: { rotulo: faixa(de, ate), de, ate },
    ...(comp ? { comparacao: { rotulo: comparar === "ano" ? "vs mesmo período do ano anterior" : "vs período anterior" } } : {}),
  }
  const link = (id: string) => (nivel === "campanha" ? `/performance/campaigns/${encodeURIComponent(id)}` : undefined)

  const dias = async (a: string, b: string): Promise<{ dia: string; s: Somas }[]> => {
    const { data, error } = await banco.rpc("midia_dias_da_empresa", { p_empresa: p.empresa, p_de: a, p_ate: b, p_campanha: pedido.campanha ?? null })
    if (error) throw new Error(error.message)
    const porDia = new Map(((data ?? []) as (LinhaDoBanco & { dia: string })[]).map((l) => [l.dia, somas(l)]))
    return Array.from({ length: Math.min(diasEntre(a, b), 400) }, (_, i) => {
      const dia = somarDias(a, i)
      return { dia, s: porDia.get(dia) ?? somar([]) }
    })
  }
  const entidades = async (a: string, b: string): Promise<{ id: string; nome: string; s: Somas }[]> => {
    const { data, error } = await banco.rpc("midia_por_entidade", { p_empresa: p.empresa, p_de: a, p_ate: b, p_nivel: nivel, p_pai: null, p_id: null })
    if (error) throw new Error(error.message)
    return ((data ?? []) as Entidade[]).map((l) => ({ id: l.id, nome: l.nome || l.id, s: somas(l) }))
  }
  const valor = (m: Metrica, s: Somas) => r4(valorDe(m, s))

  if (tipo === "numeros" || tipo === "antes_depois" || tipo === "funil") {
    const [atual, antes] = await Promise.all([dias(de, ate), comp ? dias(comp.de, comp.ate) : Promise.resolve(null)])
    const total = somar(atual.map((d) => d.s))
    const anterior = antes ? somar(antes.map((d) => d.s)) : null
    if (tipo === "funil") {
      const etapas = [
        { rotulo: "Impressões", valor: total.impressoes },
        { rotulo: "Cliques", valor: total.cliques },
        { rotulo: "Cliques no link", valor: total.cliquesNoLink },
        { rotulo: defs.resultados.rotulo, valor: total.resultado },
      ]
      return { widget: { ...casca, comparacao: undefined, tipo: "funil", unidade: "int", dados: { etapas } } }
    }
    if (tipo === "antes_depois") {
      if (!anterior) return { erro: "Antes e depois precisa de comparação." }
      return { widget: { ...casca, tipo: "antes_depois", dados: { itens: metricas.map((m) => ({ rotulo: defs[m].rotulo, antes: valor(m, anterior), depois: valor(m, total), unidade: unidadeDoWidget(defs[m].unidade), melhor: melhor(m) })) } } }
    }
    return {
      widget: {
        ...casca,
        tipo: "numeros",
        dados: {
          itens: metricas.map((m) => ({
            rotulo: defs[m].rotulo,
            valor: valor(m, total),
            unidade: unidadeDoWidget(defs[m].unidade),
            melhor: melhor(m),
            ...(anterior ? { anterior: valor(m, anterior) } : {}),
            ...(atual.length >= 2 && atual.length <= 92 ? { sparkline: atual.map((d) => valor(m, d.s)) } : {}),
          })),
        },
      },
    }
  }

  if (tipo === "linha" || tipo === "combinado") {
    const [atual, antes] = await Promise.all([dias(de, ate), comp ? dias(comp.de, comp.ate) : Promise.resolve(null)])
    if (tipo === "combinado") {
      const [mb, ml] = [metricas[0] ?? "investimento", metricas[1] ?? (metricas[0] === "resultados" ? "investimento" : "resultados")]
      return {
        widget: {
          ...casca,
          comparacao: undefined,
          tipo: "combinado",
          dados: {
            categorias: atual.map((d) => d.dia),
            barras: [{ rotulo: defs[mb].rotulo, unidade: unidadeDoWidget(defs[mb].unidade), valores: atual.map((d) => valor(mb, d.s)) }],
            linhas: [{ rotulo: defs[ml].rotulo, unidade: unidadeDoWidget(defs[ml].unidade), valores: atual.map((d) => valor(ml, d.s)) }],
          },
        },
      }
    }
    const duas = metricas.slice(0, 2)
    return {
      widget: {
        ...casca,
        tipo: "linha",
        unidade: unidadeDoWidget(defs[duas[0]].unidade),
        dados: {
          categorias: atual.map((d) => d.dia),
          series: duas.map((m) => ({ rotulo: defs[m].rotulo, unidade: unidadeDoWidget(defs[m].unidade), valores: atual.map((d) => valor(m, d.s)) })),
          ...(antes && duas.length === 1 ? { anterior: atual.map((_, i) => (antes[i] ? valor(duas[0], antes[i].s) : null)) } : {}),
        },
      },
    }
  }

  if (tipo === "barras" || tipo === "rosca" || tipo === "ranking" || tipo === "tabela" || tipo === "dispersao") {
    const [atual, antes] = await Promise.all([entidades(de, ate), comp && (tipo === "ranking" || tipo === "tabela") ? entidades(comp.de, comp.ate) : Promise.resolve(null)])
    const comAlgo = atual.filter((e) => e.s.investimento > 0 || e.s.impressoes > 0 || e.s.resultado > 0)
    const m = metricas[0]
    const ordem = pedido.ordem ?? (defs[m].maiorMelhor || NEUTRAS.has(m) ? "desc" : "asc")
    const ordenadas = comAlgo
      .map((e) => ({ ...e, v: valor(m, e.s) }))
      .filter((e) => e.v !== null || tipo === "tabela")
      .sort((a, b) => (a.v === null ? 1 : b.v === null ? -1 : ordem === "asc" ? a.v - b.v : b.v - a.v))
    if (!ordenadas.length) return { erro: "Nenhuma entidade com dado no período." }
    // Por anúncio, a miniatura do criativo vai junto (PD-107 · PD-160): sem ela, o quadro neutro com o formato.
    const fotos = nivel === "anuncio" && tipo !== "rosca" && tipo !== "barras" ? await miniaturasDe(banco, p.empresa, ordenadas.slice(0, 60).map((e) => e.id)) : null
    const foto = (id: string) => (fotos ? { miniatura: fotos[id]?.url ?? null, ...(fotos[id]?.formato ? { formato: fotos[id]!.formato! } : {}) } : {})
    if (tipo === "rosca") {
      const mv = VOLUME.has(m) ? m : "investimento"
      return { widget: { ...casca, comparacao: undefined, tipo: "rosca", unidade: unidadeDoWidget(defs[mv].unidade), dados: { fatias: comAlgo.map((e) => ({ rotulo: e.nome.slice(0, 80), valor: Math.max(0, valor(mv, e.s) ?? 0) })).filter((f) => f.valor > 0).slice(0, 12), centro: { rotulo: "Total" } } } }
    }
    if (tipo === "dispersao") {
      const [mx, my] = [metricas[0] && metricas[1] ? metricas[0] : "investimento", metricas[1] ?? (metricas[0] && metricas[0] !== "investimento" ? metricas[0] : "custo")] as Metrica[]
      const pontos = comAlgo
        .map((e) => ({ rotulo: e.nome.slice(0, 200), x: valor(mx, e.s), y: valor(my, e.s), tamanho: e.s.resultado, ...foto(e.id) }))
        .filter((pt): pt is typeof pt & { x: number; y: number } => pt.x !== null && pt.y !== null)
        .slice(0, 60)
      if (!pontos.length) return { erro: "Nenhuma entidade com as duas métricas no período." }
      return { widget: { ...casca, comparacao: undefined, tipo: "dispersao", dados: { eixoX: { rotulo: defs[mx].rotulo, unidade: unidadeDoWidget(defs[mx].unidade) }, eixoY: { rotulo: defs[my].rotulo, unidade: unidadeDoWidget(defs[my].unidade) }, pontos } } }
    }
    const top = ordenadas.slice(0, limite)
    const antesPorId = new Map((antes ?? []).map((e) => [e.id, e.s]))
    if (tipo === "barras") return { widget: { ...casca, comparacao: undefined, tipo: "barras_horizontais", unidade: unidadeDoWidget(defs[m].unidade), dados: { itens: top.map((e) => ({ rotulo: e.nome.slice(0, 200), valor: e.v, ...(link(e.id) ? { link: link(e.id) } : {}) })) } } }
    if (tipo === "ranking")
      return {
        widget: {
          ...casca,
          tipo: "ranking",
          unidade: unidadeDoWidget(defs[m].unidade),
          dados: { melhor: melhor(m), itens: top.map((e) => ({ rotulo: e.nome.slice(0, 200), valor: e.v, ...(antes ? { anterior: valor(m, antesPorId.get(e.id) ?? somar([])) } : {}), ...foto(e.id), ...(link(e.id) ? { link: link(e.id) } : {}) })) },
        },
      }
    return {
      widget: {
        ...casca,
        comparacao: undefined,
        tipo: "tabela",
        dados: {
          colunas: [{ id: "nome", rotulo: nivel === "campanha" ? "Campanha" : nivel === "conjunto" ? "Conjunto" : "Anúncio", unidade: "texto" as const }, ...metricas.map((x) => ({ id: x, rotulo: defs[x].rotulo, unidade: unidadeDoWidget(defs[x].unidade) }))],
          linhas: top.map((e) => ({ id: e.id, ...foto(e.id), ...(link(e.id) ? { link: link(e.id) } : {}), celulas: { nome: e.nome.slice(0, 300), ...Object.fromEntries(metricas.map((x) => [x, valor(x, e.s)])) } })),
        },
      },
    }
  }

  if (tipo === "grade_criativos") {
    const { data, error } = await banco.rpc("anuncios_da_empresa", { p_empresa: p.empresa, p_de: de, p_ate: ate, p_campanha: pedido.campanha ?? null })
    if (error) throw new Error(error.message)
    const lidos = (data ?? []) as Anuncio[]
    const miniaturas = await miniaturasDe(banco, p.empresa, lidos.map((a) => a.id))
    const anuncios = lidos.map((a) => ({ ...a, miniatura: miniaturas[a.id]?.url ?? null, formato: miniaturas[a.id]?.formato ?? null, s: { investimento: Number(a.investimento), impressoes: Number(a.impressoes), cliques: Number(a.cliques), cliquesNoLink: Number(a.cliquesNoLink), resultado: Number(a.resultado), valor: Number(a.valor) } }))
    if (!anuncios.length) return { erro: "Nenhum anúncio com dado no período." }
    const m = metricas[0] === "investimento" && !pedido.metricas?.length ? "custo" : metricas[0]
    const ordem = pedido.ordem ?? (defs[m].maiorMelhor || NEUTRAS.has(m) ? "desc" : "asc")
    // O selo e a minilinha dos últimos 7 dias, das mesmas regras dos cartões da campanha (shared/criativos/selo.ts ·
    // PD-153): cada anúncio se compara com os da campanha dele. O cartão leva ao detalhe do criativo na campanha.
    const montados = new Map(montarConta(await lerCriativos(banco, p.empresa, de, ate, pedido.campanha ?? null, 50).catch(() => []), de, ate, v).map((x) => [x.id, x]))
    const campanhaDe = (id: string) => montados.get(id)?.campanha ?? pedido.campanha ?? null
    const ordenados = [...anuncios].sort((a, b) => {
      const va = valor(m, a.s)
      const vb = valor(m, b.s)
      if (va === null || vb === null) return va === null ? (vb === null ? 0 : 1) : -1
      return ordem === "asc" ? va - vb : vb - va
    })
    const mostrar = [...new Set([m, "investimento", "resultados", ...metricas])].filter((x) => permitidas.has(x as Metrica)).slice(0, 4) as Metrica[]
    return {
      widget: {
        ...casca,
        comparacao: undefined,
        tipo: "grade_criativos",
        dados: {
          criativos: ordenados.slice(0, limite).map((a) => ({
            id: a.id,
            nome: (a.nome || a.id).slice(0, 200),
            miniatura: a.miniatura && /^https:\/\//.test(a.miniatura) ? a.miniatura : null,
            ...(a.formato ? { formato: a.formato } : {}),
            ...(montados.get(a.id)?.avaliacao ? { selo: { tom: montados.get(a.id)!.avaliacao!.tom, texto: montados.get(a.id)!.avaliacao!.texto } } : {}),
            metricas: mostrar.map((x) => ({ rotulo: defs[x].rotulo, valor: valor(x, a.s), unidade: unidadeDoWidget(defs[x].unidade) })),
            ...(montados.get(a.id) ? { sparkline: montados.get(a.id)!.ultimos7.map((d) => d.resultado) } : {}),
            ...(campanhaDe(a.id) ? { link: `/performance/campaigns/${encodeURIComponent(campanhaDe(a.id)!)}?criativo=${encodeURIComponent(a.id)}` } : {}),
          })),
        },
      },
    }
  }

  // Metas do mês corrente: cascata de uma métrica ou o progresso de todas.
  const mes = `${hoje.slice(0, 7)}-01`
  const [ano, mm, dd] = hoje.split("-").map(Number)
  const diasNoMes = new Date(Date.UTC(ano, mm, 0)).getUTCDate()
  const { data: dm, error: em } = await banco.rpc("metas_da_empresa", { p_empresa: p.empresa, p_mes: mes })
  if (em) throw new Error(em.message)
  const metas = ((dm as { metas?: { metrica: string; alvo: number }[] } | null)?.metas ?? []).map((x) => ({ metrica: META_PARA_METRICA[x.metrica], alvo: Number(x.alvo) })).filter((x) => x.metrica && x.alvo > 0 && permitidas.has(x.metrica))
  if (!metas.length) return { erro: "A empresa não tem meta cadastrada neste mês: diga isso e sugira definir em Metas." }
  const doMes = somar((await dias(mes, hoje)).map((d) => d.s))
  const casMes = { ...casca, comparacao: undefined, periodo: { rotulo: `${faixa(mes, hoje)}, mês corrente`, de: mes, ate: hoje } }
  const ritmo = Math.min(1, dd / diasNoMes)
  if (tipo === "cascata_meta") {
    const cumulativas = metas.filter((x) => VOLUME.has(x.metrica))
    const alvo = cumulativas.find((x) => x.metrica === metricas[0]) ?? cumulativas.find((x) => x.metrica === "resultados") ?? cumulativas[0]
    if (!alvo) return { erro: "A cascata é para metas de volume (resultado ou orçamento); esta empresa só tem metas de taxa. Use progresso_meta." }
    return { widget: { ...casMes, tipo: "cascata_meta", unidade: unidadeDoWidget(defs[alvo.metrica].unidade), dados: { atual: valor(alvo.metrica, doMes) ?? 0, meta: alvo.alvo, diaDoMes: dd, diasNoMes, melhor: melhor(alvo.metrica) === "neutro" ? "neutro" : "maior" } } }
  }
  return {
    widget: {
      ...casMes,
      tipo: "progresso_meta",
      dados: { itens: metas.map((x) => ({ rotulo: defs[x.metrica].rotulo, atual: valor(x.metrica, doMes), meta: x.alvo, unidade: unidadeDoWidget(defs[x.metrica].unidade), melhor: melhor(x.metrica), ...(VOLUME.has(x.metrica) ? { ritmo } : {}) })) },
    },
  }
}

/** A ferramenta: o modelo pede, o servidor monta e valida; o widget vale só se passar no schema da biblioteca. */
export function ferramentaDeWidgets(banco: SupabaseClient, p: EmpresaDoWidget, lidos: Set<string>) {
  return createTool({
    id: "mostrar_widget",
    title: "Gráfico",
    description:
      "Mostra um gráfico ou cartão visual da biblioteca de widgets junto da resposta, com o dado da Meta Ads lido pelo servidor (você escolhe a forma, o banco dá os números e as miniaturas dos criativos). Use quando a resposta fica mais clara vendo: evolução por dia, ranking, comparação, criativos com a imagem, metas. Até 2 por resposta. Depois, termine com responder, sem repetir em kpis ou tabela o que o widget já mostra.",
    inputSchema: PedidoDeWidget,
    execute: async (pedido) => {
      try {
        const r = await montarWidget(banco, p, pedido)
        if ("erro" in r) return { erro: r.erro }
        const widget = lerWidget(r.widget)
        if (!widget) return { erro: "Não deu para montar esse widget com o dado do período. Responda sem ele." }
        if (widget.periodo?.rotulo) lidos.add(widget.periodo.rotulo)
        return { resumo: { mostrado: widget.titulo }, widget, texto: resumoDoWidget(widget) }
      } catch (e) {
        console.error("ia: mostrar_widget", e instanceof Error ? e.message : e)
        return { erro: "A leitura do dado falhou. Responda sem o widget." }
      }
    },
  })
}
