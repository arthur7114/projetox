import { unidadeDoWidget, type Melhor, type Widget } from "@shared/widgets/esquema"
import { rodapeDaPeca } from "@/features/dashboards/textos"
import { ROTULO_DA_DIMENSAO, type Coluna, type DadosDaPeca, type Peca } from "@/lib/conta/dashboards"

// As peças dos dashboards (PD-091) na biblioteca de widgets (PD-104): o spec da peça e o dado que a API calculou viram um
// widget, e a grade desenha com o renderizador único. Números → números grandes; série → linha (com o período anterior
// tracejado ou duas métricas); barras por dia → barras; barras por entidade → barras horizontais; tabela → tabela. O
// visual da peça (PD-145) troca só o desenho: funil e antes e depois nos números, combinado e área na série, rosca e
// ranking nas barras por entidade.

/** Investimento e volume de entrega não são bons nem ruins por subir: a variação fica sem cor (como em `variacao`). */
const NEUTRAS = new Set(["investimento", "impressoes", "cliques", "cliques_no_link"])
const melhorDa = (c: Coluna): Melhor => (NEUTRAS.has(c.metrica) ? "neutro" : c.maiorMelhor ? "maior" : "menor")

const PLURAL: Record<string, string> = { campanha: "campanhas", conjunto: "conjuntos", anuncio: "anúncios", dia: "dias", canal: "canais", campanha_site: "campanhas", consulta: "consultas", pagina: "páginas", produto: "produtos", etapa: "etapas" }

export type ContextoDaPeca = { comparacao: string | null; somenteLeitura: boolean; ate: string | null; moeda: string }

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
          itens: dados.linhas.map((l) => ({ rotulo: l.nome, valor: l.atual[c.metrica] ?? null, ...(cx.comparacao && l.anterior ? { anterior: l.anterior[c.metrica] ?? null } : {}), ...(linkDa(l.id) ? { link: linkDa(l.id) } : {}) })),
        },
      }
    return { ...casca, tipo: "barras_horizontais", unidade: unidadeDoWidget(c.unidade), dados: { itens: dados.linhas.map((l) => ({ rotulo: l.nome, valor: l.atual[c.metrica] ?? null, ...(linkDa(l.id) ? { link: linkDa(l.id) } : {}) })) } }
  }

  const linhas = peca.dimensao === "dia" && cx.ate ? dados.linhas.filter((l) => l.nome <= (cx.ate ?? "")) : dados.linhas
  if (!linhas.length) return null
  return {
    ...casca,
    tipo: "tabela",
    dados: {
      colunas: [{ id: "nome", rotulo: ROTULO_DA_DIMENSAO[peca.dimensao ?? "campanha"], unidade: "texto" as const }, ...dados.colunas.map((x) => ({ id: x.metrica, rotulo: x.rotulo, unidade: unidadeDoWidget(x.unidade) }))],
      linhas: linhas.map((l) => ({
        id: l.id,
        ...(linkDa(l.id) ? { link: linkDa(l.id) } : {}),
        celulas: { nome: l.nome, ...Object.fromEntries(dados.colunas.map((x) => [x.metrica, l.atual[x.metrica] ?? null])) },
      })),
    },
  }
}
