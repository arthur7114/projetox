import type { Widget, WidgetDo } from "@shared/widgets/esquema"

import { dataCurta, MOTORES, NOME_DO_MOTOR, variacao, type Acao, type Painel } from "@/lib/conta/geo"

// O painel do Monitor de GEO/AEO nos widgets da biblioteca da Fundação (PD-104): os números, a presença por IA, quem
// aparece, a evolução e as fontes saem daqui no formato único, o mesmo que o chat e os dashboards desenham. A variação
// da presença é em pontos percentuais (a da biblioteca é relativa e diria "+14%" para 28% → 32%), por isso vai no
// subtítulo, não no `anterior`.

const arredondar = (v: number | null) => (v === null ? null : Math.round(v * 10) / 10)
const fonte = (p: Painel) => `Coleta de ${dataCurta(p.rodada.em)} · ${p.respostas.validas} respostas com texto`

export function numerosDoGeo(p: Painel): WidgetDo<"numeros"> {
  const d = variacao(p.presenca.valor, p.presenca.anterior)
  const comVoce = Math.round(((p.presenca.valor ?? 0) * p.presenca.base) / 100)
  return {
    tipo: "numeros",
    titulo: "Como sua marca aparece",
    subtitulo: d ? `Presença ${d.texto}` : `Sua marca aparece em ${comVoce} de ${p.presenca.base} respostas`,
    fonte: fonte(p),
    largura: 12,
    dados: {
      itens: [
        { rotulo: "Presença", valor: arredondar(p.presenca.valor), unidade: "pct" },
        { rotulo: "Participação", valor: arredondar(p.participacao.valor), unidade: "pct" },
        { rotulo: "Fontes citadas", valor: p.fontes.dominios, unidade: "int" },
        { rotulo: "Seu site como fonte", valor: p.fontes.respostasComVoce, unidade: "int" },
      ],
    },
  }
}

export function presencaPorIa(p: Painel): WidgetDo<"barras_horizontais"> | null {
  const itens = p.porMotor.filter((m) => m.presenca.base > 0).map((m) => ({ rotulo: NOME_DO_MOTOR[m.motor], valor: arredondar(m.presenca.valor) }))
  if (!itens.length) return null
  const semIa = p.porMotor.filter((m) => m.semIa > 0)
  return {
    tipo: "barras_horizontais",
    titulo: "Presença por IA",
    subtitulo: "Em quantas respostas de cada IA a sua marca aparece",
    unidade: "pct",
    fonte: semIa.length ? `Fora da conta: ${semIa.map((m) => `${m.semIa} sem resposta de IA no ${NOME_DO_MOTOR[m.motor]}`).join(" · ")}` : fonte(p),
    largura: 6,
    dados: { itens },
  }
}

export function quemAparece(p: Painel): WidgetDo<"barras_horizontais"> | null {
  if (!p.marcas.length) return null
  const sufixo = { propria: " (você)", concorrente: "", outra: " · não acompanhada" } as const
  return {
    tipo: "barras_horizontais",
    titulo: "Quem aparece",
    subtitulo: "Em quantas respostas cada marca aparece",
    unidade: "pct",
    fonte: fonte(p),
    largura: 6,
    dados: { itens: p.marcas.map((m) => ({ rotulo: `${m.nome}${sufixo[m.tipo]}`, valor: arredondar(m.presenca) })) },
  }
}

const dia = (em: string) => new Date(em).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" })

/**
 * As ações feitas no gráfico (PD-224): cada uma marca a primeira coleta depois de feita, onde o efeito pode aparecer.
 * A feita depois da última coleta ainda não tem onde marcar.
 */
export function marcosDasAcoes(p: Painel, acoes: Acao[]): { categoria: string; rotulo: string }[] {
  const porColeta = new Map<string, number>()
  for (const a of acoes) {
    if (a.estado !== "feita" || !a.mudadaEm) continue
    const feita = new Date(a.mudadaEm).getTime()
    const depois = p.evolucao.find((e) => new Date(e.em).getTime() >= feita)
    if (depois) porColeta.set(dia(depois.em), (porColeta.get(dia(depois.em)) ?? 0) + 1)
  }
  return [...porColeta].map(([categoria, n]) => ({ categoria, rotulo: n === 1 ? "1 ação feita" : `${n} ações feitas` }))
}

/** A presença por coleta, uma linha por IA (até 4, o limite de séries da biblioteca), com as ações feitas marcadas. */
export function evolucaoDoGeo(p: Painel, acoes: Acao[] = []): WidgetDo<"linha"> | null {
  if (p.evolucao.length < 2) return null
  const motores = MOTORES.filter((m) => p.evolucao.some((e) => e.porMotor[m] !== undefined))
  const marcos = marcosDasAcoes(p, acoes)
  return {
    tipo: "linha",
    titulo: "Evolução da presença",
    subtitulo: "Por coleta, em cada IA",
    unidade: "pct",
    largura: 12,
    dados: {
      categorias: p.evolucao.map((e) => dia(e.em)),
      series: motores.map((m) => ({ rotulo: NOME_DO_MOTOR[m], valores: p.evolucao.map((e) => arredondar(e.porMotor[m] ?? null)) })),
      ...(marcos.length ? { marcos } : {}),
    },
  }
}

/** As fontes: o site, de quem é, em quantas respostas e a página mais citada. */
export function fontesDoGeo(p: Painel): WidgetDo<"tabela"> | null {
  if (!p.dominios.length) return null
  return {
    tipo: "tabela",
    titulo: "Fontes que as IAs citam",
    subtitulo: "Os sites que as respostas usam, e quando o site é seu ou de um concorrente",
    fonte: `${p.fontes.respostasComFonte} respostas com fonte`,
    largura: 12,
    dados: {
      colunas: [
        { id: "site", rotulo: "Site", unidade: "texto" },
        { id: "de", rotulo: "De quem", unidade: "texto" },
        { id: "respostas", rotulo: "Respostas", unidade: "int" },
        { id: "pagina", rotulo: "Página mais citada", unidade: "texto" },
      ],
      linhas: p.dominios.slice(0, 15).map((d) => ({
        id: d.dominio,
        celulas: {
          site: d.dominio,
          de: d.marca ? (d.marca.tipo === "propria" ? "Seu site" : d.marca.nome) : "—",
          respostas: d.respostas,
          pagina: (d.paginas[0]?.titulo ?? d.paginas[0]?.url.replace(/^https?:\/\//, "") ?? "—").slice(0, 300),
        },
      })),
    },
  }
}

export const widgetsDoPainel = (p: Painel, acoes: Acao[] = []) => ({
  numeros: numerosDoGeo(p),
  porIa: presencaPorIa(p),
  quem: quemAparece(p),
  evolucao: evolucaoDoGeo(p, acoes),
  fontes: fontesDoGeo(p),
})

export type WidgetsDoGeo = ReturnType<typeof widgetsDoPainel>
export type { Widget }
