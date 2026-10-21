import { unidadeDoWidget, type Melhor, type Tom, type Widget } from "@shared/widgets/esquema"
import { rodapeDaPeca } from "@/features/dashboards/textos"
import { ROTULO_DA_DIMENSAO, rotuloDoTipo, type Coluna, type DadosDaPeca, type LinhaDaPeca, type Peca } from "@/lib/conta/dashboards"

// As peças dos dashboards (PD-091) na biblioteca de widgets (PD-104): o spec da peça e o dado que a API calculou viram um
// widget, e a grade desenha com o renderizador único. Números → números grandes; série → linha (com o período anterior
// tracejado ou duas métricas); barras por dia → barras; barras por entidade → barras horizontais; tabela → tabela. O
// visual da peça (PD-145) troca só o desenho: funil e antes e depois nos números, combinado e área na série, rosca e
// ranking nas barras por entidade; dispersão, cartões e avaliação na tabela por entidade (os públicos do William) e a
// média por dia da semana nas barras por dia (o padrão dos melhores e piores dias · PD-151).

/** A avaliação de cada linha contra a média das outras (requisitos do William, páginas 1 e 4). */
export type Avaliacao = { tom: Tom; texto: "Acima da média" | "Na média" | "Abaixo da média" | "Sem avaliação" }

const CUSTOS = ["custo", "custo_lead", "custo_compra", "custo_conversa", "custo_carrinho", "cpv", "cpc", "cpm"]

/**
 * A % da verba e a avaliação de cada linha: com menos de 5% da verba, sem avaliação (pouco investimento não conclui
 * nada); entre as outras, pelo custo do resultado (menor é melhor) ou, sem ele, pelo CTR: até 15% melhor que a média
 * é "na média"; além disso, acima ou abaixo.
 */
export function avaliarLinhas(linhas: LinhaDaPeca[], colunas: Coluna[]): Map<string, { parte: number | null; avaliacao: Avaliacao }> {
  const total = linhas.reduce((t, l) => t + (Number(l.atual.investimento) || 0), 0)
  const ref = colunas.find((c) => CUSTOS.includes(c.metrica)) ?? colunas.find((c) => c.metrica === "ctr") ?? colunas.find((c) => c.maiorMelhor && c.metrica !== "investimento")
  const parteDe = (l: LinhaDaPeca) => (total > 0 && colunas.some((c) => c.metrica === "investimento") ? (Number(l.atual.investimento) || 0) / total : null)
  const avaliaveis = linhas.filter((l) => {
    const p = parteDe(l)
    return ref && (p === null || p >= 0.05) && l.atual[ref.metrica] !== null && l.atual[ref.metrica] !== undefined
  })
  const media = ref && avaliaveis.length ? avaliaveis.reduce((t, l) => t + Number(l.atual[ref.metrica]), 0) / avaliaveis.length : null
  const out = new Map<string, { parte: number | null; avaliacao: Avaliacao }>()
  for (const l of linhas) {
    const parte = parteDe(l)
    const v = ref ? l.atual[ref.metrica] : null
    let avaliacao: Avaliacao = { tom: "neutro", texto: "Sem avaliação" }
    if (ref && media && media > 0 && avaliaveis.includes(l) && v !== null && v !== undefined && avaliaveis.length >= 2) {
      const razao = v / media
      const melhor = ref.maiorMelhor ? razao >= 1.15 : razao <= 0.85
      const pior = ref.maiorMelhor ? razao <= 0.85 : razao >= 1.15
      avaliacao = melhor ? { tom: "bom", texto: "Acima da média" } : pior ? { tom: "ruim", texto: "Abaixo da média" } : { tom: "atencao", texto: "Na média" }
    }
    out.set(l.id, { parte, avaliacao })
  }
  return out
}

const DIAS_DA_SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"]
/** A média de cada dia da semana (segunda a domingo) das linhas por dia. */
function porDiaDaSemana(linhas: LinhaDaPeca[], c: Coluna): { rotulo: string; valor: number | null }[] {
  const somas = Array.from({ length: 7 }, () => ({ total: 0, n: 0 }))
  for (const l of linhas) {
    const v = l.atual[c.metrica]
    if (v === null || v === undefined) continue
    const d = new Date(`${l.nome}T12:00:00Z`).getUTCDay()
    somas[d].total += v
    somas[d].n += 1
  }
  return [1, 2, 3, 4, 5, 6, 0].map((d) => ({ rotulo: DIAS_DA_SEMANA[d], valor: somas[d].n ? Math.round((somas[d].total / somas[d].n) * 100) / 100 : null }))
}

/** Investimento e volume de entrega não são bons nem ruins por subir: a variação fica sem cor (como em `variacao`). */
const NEUTRAS = new Set(["investimento", "impressoes", "cliques", "cliques_no_link"])
const melhorDa = (c: Coluna): Melhor => (NEUTRAS.has(c.metrica) ? "neutro" : c.maiorMelhor ? "maior" : "menor")

const PLURAL: Record<string, string> = { campanha: "campanhas", conjunto: "conjuntos", anuncio: "anúncios", dia: "dias", canal: "canais", campanha_site: "campanhas", consulta: "consultas", pagina: "páginas", produto: "produtos", etapa: "etapas" }

export type ContextoDaPeca = { comparacao: string | null; somenteLeitura: boolean; ate: string | null; moeda: string }

/**
 * A miniatura do criativo na linha da peça por anúncio (PD-160): o endereço, ou `null` para o quadro neutro com o
 * formato. Nas outras dimensões, nada (a peça não tem imagem).
 */
function fotoDa(peca: Peca, l: LinhaDaPeca): { miniatura?: string | null; formato?: "imagem" | "video" | "carrossel" } {
  if (peca.dimensao !== "anuncio") return {}
  const miniatura = l.miniatura && /^https:\/\//.test(l.miniatura) ? l.miniatura : null
  return { miniatura, ...(l.formato ? { formato: l.formato } : {}) }
}

/** Quantas linhas de quantas, quando a peça corta ("8 de 20 campanhas"). */
export function totalDaPeca(peca: Peca, dados: DadosDaPeca | undefined): string | null {
  if (!dados || !("linhas" in dados) || dados.total <= dados.linhas.length) return null
  return `${dados.linhas.length} de ${dados.total} ${PLURAL[peca.dimensao ?? "campanha"]}`
}

/** O widget da peça, ou `null` quando ela não tem o que desenhar no período (a tela diz "nenhum dado"). */
export function widgetDaPeca(peca: Peca, dados: DadosDaPeca, cx: ContextoDaPeca): Widget | null {
  if ("erro" in dados) return null
  const casca = {
    id: peca.id,
    titulo: peca.titulo,
    largura: peca.largura,
    moeda: cx.moeda,
    fonte: rodapeDaPeca(peca),
    ...(cx.comparacao ? { comparacao: { rotulo: cx.comparacao } } : {}),
  }
  const linkDa = (id: string) => (peca.dimensao === "campanha" && !cx.somenteLeitura ? `/performance/campaigns/${encodeURIComponent(id)}` : undefined)

  if (dados.tipo === "numeros") {
    if (peca.visual === "funil") {
      const etapas = dados.colunas.map((c) => ({ rotulo: c.rotulo, valor: Math.max(0, dados.atual[c.metrica] ?? 0) }))
      if (etapas.length >= 2) return { ...casca, comparacao: undefined, tipo: "funil", unidade: "int", dados: { etapas } }
    }
    if (peca.visual === "antes_depois" && dados.anterior) {
      const anterior = dados.anterior
      return {
        ...casca,
        tipo: "antes_depois",
        dados: { itens: dados.colunas.map((c) => ({ rotulo: c.rotulo, antes: anterior[c.metrica] ?? null, depois: dados.atual[c.metrica] ?? null, unidade: unidadeDoWidget(c.unidade), melhor: melhorDa(c) })) },
      }
    }
    return {
      ...casca,
      tipo: "numeros",
      dados: {
        itens: dados.colunas.map((c) => ({
          rotulo: c.rotulo,
          valor: dados.atual[c.metrica] ?? null,
          unidade: unidadeDoWidget(c.unidade),
          melhor: melhorDa(c),
          ...(dados.anterior ? { anterior: dados.anterior[c.metrica] ?? null } : {}),
        })),
      },
    }
  }

  if (dados.tipo === "serie") {
    const pontos = dados.pontos.filter((p) => !cx.ate || p.dia <= cx.ate)
    if (!pontos.length) return null
    const colunas = dados.colunas.slice(0, 2)
    if (peca.visual === "combinado" && colunas.length === 2) {
      const [b, l] = colunas
      return {
        ...casca,
        comparacao: undefined,
        tipo: "combinado",
        dados: {
          categorias: pontos.map((p) => p.dia),
          barras: [{ rotulo: b.rotulo, unidade: unidadeDoWidget(b.unidade), valores: pontos.map((p) => p.atual[b.metrica] ?? null) }],
          linhas: [{ rotulo: l.rotulo, unidade: unidadeDoWidget(l.unidade), valores: pontos.map((p) => p.atual[l.metrica] ?? null) }],
        },
      }
    }
    const comAnterior = colunas.length === 1 && !!cx.comparacao && pontos.some((p) => p.anterior)
    return {
      ...casca,
      tipo: peca.visual === "area" ? "area" : "linha",
      unidade: colunas[0] ? unidadeDoWidget(colunas[0].unidade) : undefined,
      dados: {
        categorias: pontos.map((p) => p.dia),
        series: colunas.map((c) => ({ rotulo: c.rotulo, unidade: unidadeDoWidget(c.unidade), valores: pontos.map((p) => p.atual[c.metrica] ?? null) })),
        ...(comAnterior && colunas[0] ? { anterior: pontos.map((p) => p.anterior?.[colunas[0].metrica] ?? null) } : {}),
      },
    }
  }

  const c = dados.colunas[0]
  if (dados.tipo === "barras") {
    if (!c) return null
    if (peca.dimensao === "dia" && peca.visual === "dias_da_semana") {
      const linhas = dados.linhas.filter((l) => !cx.ate || l.nome <= cx.ate)
      const media = porDiaDaSemana(linhas, c)
      const comValor = media.filter((m) => m.valor !== null) as { rotulo: string; valor: number }[]
      if (!comValor.length) return null
      const ordenados = [...comValor].sort((a, b) => (c.maiorMelhor ? b.valor - a.valor : a.valor - b.valor))
      return {
        ...casca,
        comparacao: undefined,
        tipo: "barras",
        unidade: unidadeDoWidget(c.unidade),
        subtitulo: ordenados.length >= 2 ? `Média por dia da semana · melhor: ${ordenados[0].rotulo}, pior: ${ordenados[ordenados.length - 1].rotulo}` : "Média por dia da semana",
        dados: { categorias: media.map((m) => m.rotulo), series: [{ rotulo: c.rotulo, valores: media.map((m) => m.valor) }] },
      }
    }
    if (peca.dimensao === "dia") {
      const linhas = dados.linhas.filter((l) => !cx.ate || l.nome <= cx.ate)
      if (!linhas.length) return null
      return { ...casca, tipo: "barras", unidade: unidadeDoWidget(c.unidade), comparacao: undefined, dados: { categorias: linhas.map((l) => l.nome), series: [{ rotulo: c.rotulo, valores: linhas.map((l) => l.atual[c.metrica] ?? null) }] } }
    }
    if (!dados.linhas.length) return null
    if (peca.visual === "rosca") {
      const fatias = dados.linhas.map((l) => ({ rotulo: l.nome.slice(0, 80), valor: Math.max(0, l.atual[c.metrica] ?? 0) })).filter((f) => f.valor > 0).slice(0, 12)
      if (fatias.length) return { ...casca, comparacao: undefined, tipo: "rosca", unidade: unidadeDoWidget(c.unidade), dados: { fatias, centro: { rotulo: "Total" } } }
    }
    if (peca.visual === "ranking")
      return {
        ...casca,
        tipo: "ranking",
        unidade: unidadeDoWidget(c.unidade),
        dados: {
          melhor: melhorDa(c),
          itens: dados.linhas.map((l) => ({ rotulo: l.nome, valor: l.atual[c.metrica] ?? null, ...(cx.comparacao && l.anterior ? { anterior: l.anterior[c.metrica] ?? null } : {}), ...fotoDa(peca, l), ...(linkDa(l.id) ? { link: linkDa(l.id) } : {}) })),
        },
      }
    return { ...casca, tipo: "barras_horizontais", unidade: unidadeDoWidget(c.unidade), dados: { itens: dados.linhas.map((l) => ({ rotulo: l.nome, valor: l.atual[c.metrica] ?? null, ...(linkDa(l.id) ? { link: linkDa(l.id) } : {}) })) } }
  }

  const linhas = peca.dimensao === "dia" && cx.ate ? dados.linhas.filter((l) => l.nome <= (cx.ate ?? "")) : dados.linhas
  if (!linhas.length) return null
  const [cx1, cy1] = dados.colunas
  if (peca.visual === "dispersao" && cx1 && cy1) {
    const pontos = linhas
      .map((l) => ({ rotulo: l.nome.slice(0, 200), x: l.atual[cx1.metrica], y: l.atual[cy1.metrica], ...fotoDa(peca, l) }))
      .filter((pt): pt is typeof pt & { x: number; y: number } => typeof pt.x === "number" && typeof pt.y === "number")
      .slice(0, 60)
    if (pontos.length)
      return { ...casca, comparacao: undefined, tipo: "dispersao", dados: { eixoX: { rotulo: cx1.rotulo, unidade: unidadeDoWidget(cx1.unidade) }, eixoY: { rotulo: cy1.rotulo, unidade: unidadeDoWidget(cy1.unidade) }, pontos } }
  }
  if (peca.visual === "cartoes" || peca.visual === "avaliacao") {
    const av = avaliarLinhas(linhas, dados.colunas)
    const pct = (x: number | null) => (x === null ? null : Math.round(x * 1000) / 10)
    if (peca.visual === "cartoes")
      return {
        ...casca,
        comparacao: undefined,
        tipo: "grade_criativos",
        dados: {
          criativos: linhas.slice(0, 12).map((l) => {
            const a = av.get(l.id)
            const tipo = rotuloDoTipo(l.tipo)
            return {
              id: l.id.slice(0, 80),
              nome: l.nome.slice(0, 200),
              ...fotoDa(peca, l),
              ...(a ? { selo: { tom: a.avaliacao.tom, texto: a.avaliacao.texto } } : {}),
              detalhe: [a?.parte !== null && a?.parte !== undefined ? `${String(pct(a.parte)).replace(".", ",")}% da verba` : null, tipo].filter(Boolean).join(" · ") || undefined,
              metricas: dados.colunas.slice(0, 6).map((x) => ({ rotulo: x.rotulo, valor: l.atual[x.metrica] ?? null, unidade: unidadeDoWidget(x.unidade) })),
            }
          }),
        },
      }
    return {
      ...casca,
      comparacao: undefined,
      tipo: "tabela",
      dados: {
        colunas: [
          { id: "nome", rotulo: ROTULO_DA_DIMENSAO[peca.dimensao ?? "campanha"], unidade: "texto" as const },
          { id: "parte", rotulo: "% da verba", unidade: "pct" as const },
          ...dados.colunas.slice(0, 5).map((x) => ({ id: x.metrica.replace(/[^\w-]/g, "_").slice(0, 40), rotulo: x.rotulo, unidade: unidadeDoWidget(x.unidade) })),
          { id: "avaliacao", rotulo: "Avaliação", unidade: "texto" as const },
        ],
        linhas: linhas.map((l) => {
          const a = av.get(l.id)
          return {
            id: l.id,
            ...fotoDa(peca, l),
            ...(linkDa(l.id) ? { link: linkDa(l.id) } : {}),
            celulas: {
              nome: l.nome,
              parte: pct(a?.parte ?? null),
              ...Object.fromEntries(dados.colunas.slice(0, 5).map((x) => [x.metrica.replace(/[^\w-]/g, "_").slice(0, 40), l.atual[x.metrica] ?? null])),
              avaliacao: a?.avaliacao.texto ?? "Sem avaliação",
            },
          }
        }),
      },
    }
  }
  return {
    ...casca,
    tipo: "tabela",
    dados: {
      colunas: [{ id: "nome", rotulo: ROTULO_DA_DIMENSAO[peca.dimensao ?? "campanha"], unidade: "texto" as const }, ...dados.colunas.map((x) => ({ id: x.metrica, rotulo: x.rotulo, unidade: unidadeDoWidget(x.unidade) }))],
      linhas: linhas.map((l) => ({
        id: l.id,
        ...fotoDa(peca, l),
        ...(linkDa(l.id) ? { link: linkDa(l.id) } : {}),
        celulas: { nome: l.nome, ...Object.fromEntries(dados.colunas.map((x) => [x.metrica, l.atual[x.metrica] ?? null])) },
      })),
    },
  }
}
