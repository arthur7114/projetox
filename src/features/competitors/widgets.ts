import type { Widget } from "@shared/widgets/esquema"

import { mesCurto, type Posicoes } from "@/lib/conta/mercado"

// Os widgets das telas do Mercado (biblioteca única · PD-104), montados do que a API devolve.

const FONTE = "DataForSEO · Google Brasil"

/** Palavras-chave por faixa de posição, mês a mês (o "Ranking de palavras-chave SEO" do Ubersuggest). */
export function widgetDeFaixas(meses: { mes: string; posicoes: Posicoes }[], titulo = "Ranking de palavras-chave"): Widget {
  return {
    tipo: "barras_empilhadas",
    titulo,
    subtitulo: "Palavras-chave por posição no Google",
    unidade: "int",
    fonte: FONTE,
    dados: {
      categorias: meses.map((m) => mesCurto(m.mes)),
      series: [
        { rotulo: "Posição 1 a 3", valores: meses.map((m) => m.posicoes.p1_3) },
        { rotulo: "Posição 4 a 10", valores: meses.map((m) => m.posicoes.p4_10) },
        { rotulo: "Posição 11 a 50", valores: meses.map((m) => m.posicoes.p11_50) },
        { rotulo: "Posição 51 a 100", valores: meses.map((m) => m.posicoes.p51_100) },
      ],
    },
  }
}

/** Uma série por mês em área (tráfego, autoridade, backlinks). */
export function widgetMensal(titulo: string, rotulo: string, pontos: { mes: string; valor: number | null }[], unidade: "int" | "num" = "int", subtitulo?: string): Widget {
  return {
    tipo: "area",
    titulo,
    ...(subtitulo ? { subtitulo } : {}),
    unidade,
    fonte: FONTE,
    dados: { categorias: pontos.length ? pontos.map((p) => mesCurto(p.mes)) : ["—"], series: [{ rotulo, valores: pontos.length ? pontos.map((p) => p.valor) : [null] }] },
  }
}

/** Barras por mês (as buscas dos últimos 12 meses de uma palavra; novos e perdidos de backlinks). */
export function widgetDeBarras(titulo: string, categorias: string[], series: { rotulo: string; valores: (number | null)[] }[], subtitulo?: string): Widget {
  return {
    tipo: series.length > 1 ? "barras_agrupadas" : "barras",
    titulo,
    ...(subtitulo ? { subtitulo } : {}),
    unidade: "int",
    fonte: FONTE,
    dados: { categorias: categorias.length ? categorias : ["—"], series: series.map((s) => ({ ...s, valores: s.valores.length ? s.valores : [null] })) },
  }
}

/** Linhas por data, uma por termo (Google Trends). */
export function widgetDeTendencia(termos: string[], pontos: { data: string; valores: (number | null)[] }[], periodo: string): Widget {
  return {
    tipo: "linha",
    titulo: "Interesse ao longo do tempo",
    subtitulo: "100 é o pico de interesse no período",
    unidade: "int",
    periodo: { rotulo: periodo },
    fonte: "Google Trends · Brasil",
    dados: {
      categorias: pontos.length ? pontos.map((p) => `${p.data.slice(8, 10)}/${p.data.slice(5, 7)}/${p.data.slice(2, 4)}`) : ["—"],
      series: termos.slice(0, 4).map((t, i) => ({ rotulo: t.slice(0, 60), valores: pontos.length ? pontos.map((p) => p.valores[i] ?? null) : [null] })),
    },
  }
}
