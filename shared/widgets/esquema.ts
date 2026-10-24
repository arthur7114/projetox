import { z } from "zod"

// A biblioteca de widgets do The Growth OS (PD-104): um formato só para gráfico e cartão visual, o mesmo no chat (a IA
// responde com widgets), nos dashboards, nos relatórios e no link público. O servidor monta e valida (`lerWidget`), a
// tela desenha com um renderizador único (src/components/widgets, sobre o chart do shadcn). Código compartilhado:
// importado pela API (server/*, Node com ESM, por isso os imports relativos levam ".js") e pela tela (alias @shared).
//
// Todo widget tem a mesma casca: tipo, título, dados (o que muda por tipo), unidade, período e comparação. Número que
// falta é `null` (a conta não fecha: CPA sem resultado), nunca zero inventado. Dia é "AAAA-MM-DD" e a tela formata.

// ─── Peças comuns ──────────────────────────────────────────────────────────────────────────────────────────────

/** brl: dinheiro na moeda do widget (BRL por padrão) · int: contagem · num: decimal · pct: porcentagem já ×100 · x: múltiplo (ROAS). */
export const UNIDADES = ["brl", "int", "num", "pct", "x"] as const
export const Unidade = z.enum(UNIDADES)
export type Unidade = z.infer<typeof Unidade>
/** A unidade das métricas dos dashboards ("dec": a posição média do Search Console, PD-123) no formato do widget. */
export const unidadeDoWidget = (u: Unidade | "dec"): Unidade => (u === "dec" ? "num" : u)

/** Para que lado a métrica é boa: decide a cor da variação. Investimento e volume de entrega são neutros. */
export const Melhor = z.enum(["maior", "menor", "neutro"])
export type Melhor = z.infer<typeof Melhor>

/** A cor de um selo, insight ou alerta: verde, amarelo, vermelho ou cinza ("ainda sem conclusão"). */
export const Tom = z.enum(["bom", "atencao", "ruim", "neutro"])
export type Tom = z.infer<typeof Tom>

const Texto = (max: number) => z.string().trim().min(1).max(max)
const Num = z.number().finite().nullable()
const Dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
/** Link para dentro do app ("/performance/campaigns/123"); no link público a tela não leva para dentro. */
const Link = z.string().max(300).regex(/^\/[^/]/)
/** Endereço de uma miniatura: só https (o Storage do Supabase) ou `null` quando o criativo não tem imagem. */
const Miniatura = z.string().max(1000).regex(/^https:\/\//).nullable()
/** O formato do criativo: o selo da miniatura e o quadro neutro quando ela falta (PD-160). */
const Formato = z.enum(["imagem", "video", "carrossel"])

export const Periodo = z.object({ rotulo: Texto(60), de: Dia.optional(), ate: Dia.optional() })
export type Periodo = z.infer<typeof Periodo>

export const Comparacao = z.object({ rotulo: Texto(60) })
export type Comparacao = z.infer<typeof Comparacao>

/** Uma série de um gráfico por categoria (dia, campanha): um valor por categoria, na mesma ordem. */
export const Serie = z.object({
  rotulo: Texto(60),
  valores: z.array(Num).max(400),
  unidade: Unidade.optional(),
})
export type Serie = z.infer<typeof Serie>

const Categorias = z.array(Texto(80)).min(1).max(400)

/** Métrica curta de um cartão (criativo, comparação): rótulo, valor e unidade. */
export const MetricaDoCartao = z.object({ rotulo: Texto(40), valor: Num, unidade: Unidade.optional(), melhor: Melhor.optional() })
export type MetricaDoCartao = z.infer<typeof MetricaDoCartao>

export const Selo = z.object({ tom: Tom, texto: Texto(60) })
export type Selo = z.infer<typeof Selo>

/** Um criativo com a miniatura (a imagem ou o quadro do vídeo, copiados para o Storage · PD-107). */
export const Criativo = z.object({
  id: Texto(80),
  nome: Texto(200),
  miniatura: Miniatura.optional(),
  formato: Formato.optional(),
  /** Campanha ou conjunto, numa linha. */
  detalhe: z.string().max(200).optional(),
  selo: Selo.optional(),
  /** Um segundo aviso sobre a prévia ("Saturando" · PD-153). */
  alerta: Selo.optional(),
  metricas: z.array(MetricaDoCartao).max(6),
  /** Os últimos dias da métrica principal (7, no desenho do William). */
  sparkline: z.array(Num).max(31).optional(),
  link: Link.optional(),
})
export type Criativo = z.infer<typeof Criativo>

const ItemDeNumero = z.object({
  rotulo: Texto(40),
  valor: Num,
  unidade: Unidade.optional(),
  anterior: Num.optional(),
  meta: Num.optional(),
  melhor: Melhor.optional(),
  /** Numa métrica que acumula no mês (investimento, resultado), quanto do mês já passou (0 a 1): a meta é lida pelo ritmo. */
  ritmo: z.number().min(0).max(1).optional(),
  sparkline: z.array(Num).max(400).optional(),
})
export type ItemDeNumero = z.infer<typeof ItemDeNumero>

const SeriesCategoricas = z.object({
  categorias: Categorias,
  series: z.array(Serie).min(1).max(4),
  /** O período de comparação da primeira série, alinhado pela posição (1º dia com 1º dia). */
  anterior: z.array(Num).max(400).optional(),
  /** Linha de referência (a meta de uma taxa). */
  meta: Num.optional(),
  /** Marcos numa categoria (o que aconteceu a partir dali, como as ações do GEO feitas): linha vertical com o rótulo. */
  marcos: z.array(z.object({ categoria: Texto(80), rotulo: Texto(40) })).max(20).optional(),
})

// ─── Os tipos ──────────────────────────────────────────────────────────────────────────────────────────────────

const DADOS = {
  /** Número grande com variação, meta e sparkline. */
  numero: ItemDeNumero.omit({ rotulo: true, unidade: true }),
  /** Faixa de números grandes (big numbers). */
  numeros: z.object({ itens: z.array(ItemDeNumero).min(1).max(6) }),
  /** Linha por categoria (dia), com o período anterior tracejado. */
  linha: SeriesCategoricas,
  /** Área por categoria, com o período anterior tracejado. */
  area: SeriesCategoricas,
  /** Áreas empilhadas (a composição do total por dia). */
  area_empilhada: SeriesCategoricas,
  /** Barras verticais por categoria. */
  barras: SeriesCategoricas,
  /** Barras agrupadas lado a lado (duas a quatro séries). */
  barras_agrupadas: SeriesCategoricas,
  /** Barras empilhadas. */
  barras_empilhadas: SeriesCategoricas,
  /** Barras horizontais em lista: o nome inteiro cabe (campanhas, conjuntos). */
  barras_horizontais: z.object({ itens: z.array(z.object({ rotulo: Texto(200), valor: Num, link: Link.optional() })).min(1).max(20) }),
  /** Combinado: barras numa escala e linha na outra (investimento e resultado por dia). */
  combinado: z.object({ categorias: Categorias, barras: z.array(Serie).min(1).max(2), linhas: z.array(Serie).min(1).max(2) }),
  /** Rosca: a participação de cada parte no total. */
  rosca: z.object({ fatias: z.array(z.object({ rotulo: Texto(80), valor: z.number().finite().min(0) })).min(1).max(12), centro: z.object({ rotulo: Texto(40) }).optional() }),
  /** Pizza: como a rosca, sem o furo. */
  pizza: z.object({ fatias: z.array(z.object({ rotulo: Texto(80), valor: z.number().finite().min(0) })).min(1).max(12) }),
  /** Funil: etapas em sequência, com a taxa de passagem entre elas. */
  funil: z.object({ etapas: z.array(z.object({ rotulo: Texto(60), valor: z.number().finite().min(0) })).min(2).max(7) }),
  /**
   * Cascata da meta (o desenho do William): Atual → Meta (subtotal) → MTD (o que falta hoje para estar no ritmo) →
   * Tendência (onde o mês fecha no ritmo atual) → Previsão (sobra ou falta no fim). Os passos saem de `cascataDaMeta`.
   */
  cascata_meta: z.object({
    atual: z.number().finite(),
    meta: z.number().finite().positive(),
    diaDoMes: z.number().int().min(1).max(31),
    diasNoMes: z.number().int().min(28).max(31),
    melhor: Melhor.optional(),
    /** Quando a tendência vem de fora (outro modelo de projeção); sem ela, o ritmo linear do mês. */
    tendencia: z.number().finite().optional(),
  }),
  /** Cascata genérica: passos que somam ou subtraem, e totais. */
  cascata: z.object({ passos: z.array(z.object({ rotulo: Texto(40), valor: z.number().finite(), total: z.boolean().optional() })).min(2).max(12) }),
  /** Progresso até a meta, uma barra por métrica, com a marca do ritmo do mês. */
  progresso_meta: z.object({
    itens: z
      .array(z.object({ rotulo: Texto(60), atual: Num, meta: z.number().finite().positive(), unidade: Unidade.optional(), melhor: Melhor.optional(), ritmo: z.number().min(0).max(1).optional() }))
      .min(1)
      .max(8),
  }),
  /** Medidor (meia-lua) de um valor entre o mínimo e o máximo, com a meta marcada. */
  medidor: z.object({ valor: Num, minimo: z.number().finite().optional(), maximo: z.number().finite(), meta: Num.optional(), melhor: Melhor.optional() }),
  /** Ritmo da meta: o acumulado do mês contra a linha reta até a meta, com a projeção. */
  ritmo_meta: z.object({ categorias: Categorias, acumulado: z.array(Num).max(31), meta: z.number().finite().positive(), diasNoMes: z.number().int().min(28).max(31) }),
  /** Mapa de calor: linhas × colunas (dia da semana × hora, semana × dia). */
  mapa_de_calor: z.object({ linhas: z.array(Texto(30)).min(1).max(31), colunas: z.array(Texto(30)).min(1).max(31), valores: z.array(z.array(Num).max(31)).max(31) }),
  /** Dispersão: cada ponto uma entidade (custo × volume por campanha). */
  dispersao: z.object({
    eixoX: z.object({ rotulo: Texto(40), unidade: Unidade.optional() }),
    eixoY: z.object({ rotulo: Texto(40), unidade: Unidade.optional() }),
    pontos: z
      .array(
        z.object({
          rotulo: Texto(200),
          x: z.number().finite(),
          y: z.number().finite(),
          tamanho: z.number().finite().min(0).optional(),
          /** A cor do ponto pela avaliação (a matriz de criativos · PD-152); sem ela, a cor da série. */
          tom: Tom.optional(),
          /** O ponto de um criativo: a miniatura no lugar da bolinha, com o anel na cor do tom (PD-160). */
          miniatura: Miniatura.optional(),
          formato: Formato.optional(),
        }),
      )
      .min(1)
      .max(60),
    /** O nome de cada cor, quando os pontos têm `tom` ("Acima da média"...). */
    legenda: z.object({ bom: Texto(40).optional(), atencao: Texto(40).optional(), ruim: Texto(40).optional(), neutro: Texto(40).optional() }).optional(),
  }),
  /** Ranking: posição, nome (com a miniatura, quando há), valor e variação. */
  ranking: z.object({
    melhor: Melhor.optional(),
    itens: z.array(z.object({ rotulo: Texto(200), valor: Num, anterior: Num.optional(), detalhe: z.string().max(200).optional(), miniatura: Miniatura.optional(), formato: Formato.optional(), link: Link.optional() })).min(1).max(20),
  }),
  /**
   * Tabela ordenável; com `miniatura` na linha, a primeira coluna mostra a imagem do criativo. Coluna "selo": a célula é
   * "<tom>:<texto>" ("bom:Acima da média") e aparece como a tag colorida (a avaliação dos criativos · PD-152).
   */
  tabela: z.object({
    colunas: z.array(z.object({ id: z.string().regex(/^[\w-]{1,40}$/), rotulo: Texto(40), unidade: z.union([Unidade, z.literal("texto"), z.literal("selo")]).optional() })).min(1).max(14),
    linhas: z.array(z.object({ id: z.string().max(80).optional(), miniatura: Miniatura.optional(), formato: Formato.optional(), link: Link.optional(), celulas: z.record(z.string(), z.union([z.string().max(300), z.number().finite(), z.null()])) })).max(100),
  }),
  /** Grade de criativos: miniatura, selo, métricas e sparkline de 7 dias. */
  grade_criativos: z.object({ criativos: z.array(Criativo).min(1).max(12) }),
  /** Um criativo em destaque. */
  criativo: Criativo,
  /** Comparação lado a lado (dois a quatro itens), com o melhor de cada métrica marcado. */
  comparacao: z.object({ itens: z.array(z.object({ titulo: Texto(200), subtitulo: z.string().max(200).optional(), miniatura: Miniatura.optional(), formato: Formato.optional(), metricas: z.array(MetricaDoCartao).min(1).max(8) })).min(2).max(4) }),
  /** Antes e depois: cada métrica no período de comparação e no atual. */
  antes_depois: z.object({ itens: z.array(z.object({ rotulo: Texto(40), antes: Num, depois: Num, unidade: Unidade.optional(), melhor: Melhor.optional() })).min(1).max(8) }),
  /** A leitura da IA em texto, com até quatro destaques. */
  leitura_ia: z.object({ texto: Texto(1500), destaques: z.array(Texto(160)).max(4).optional() }),
  /** Insights em cartões por cor (vermelho, amarelo, verde), cada um levando a algum lugar. */
  insights: z.object({
    itens: z.array(z.object({ titulo: Texto(160), texto: z.string().max(400).optional(), tom: Tom, link: Link.optional(), acao: z.string().max(40).optional() })).min(1).max(12),
    /** `false`: o cartão não repete o nome do grupo (a tela já mostra os grupos em colunas, como o Início · PD-135). */
    rotulos: z.boolean().optional(),
  }),
  /** Lista de rótulo e valor (um resumo curto). */
  lista: z.object({ itens: z.array(z.object({ rotulo: Texto(60), valor: z.union([z.string().max(200), Num]), unidade: Unidade.optional() })).min(1).max(12) }),
  /** Linha mínima com o último valor (a tendência de uma métrica num cartão pequeno). */
  sparkline: z.object({ valores: z.array(Num).min(2).max(400), valor: Num.optional(), melhor: Melhor.optional() }),
} as const

export type TipoDeWidget = keyof typeof DADOS
export const TIPOS_DE_WIDGET = Object.keys(DADOS) as TipoDeWidget[]

/** A casca comum a todo widget. */
const Casca = {
  id: z.string().max(60).optional(),
  titulo: Texto(100),
  subtitulo: z.string().max(200).optional(),
  /** A unidade padrão dos valores; uma série ou um item pode trazer a própria. */
  unidade: Unidade.optional(),
  /** Moeda dos valores em "brl" (código ISO). */
  moeda: z.string().regex(/^[A-Z]{3}$/).optional(),
  periodo: Periodo.optional(),
  /** "vs período anterior": sem ela, nenhuma variação nem linha do período anterior. */
  comparacao: Comparacao.optional(),
  /** "Meta Ads · campanhas ativas": o rodapé. */
  fonte: z.string().max(160).optional(),
  /** Largura na grade de 12 colunas (no celular, sempre a linha inteira). */
  largura: z.union([z.literal(3), z.literal(4), z.literal(6), z.literal(8), z.literal(12)]).optional(),
}

const variante = <T extends TipoDeWidget>(tipo: T) => z.object({ tipo: z.literal(tipo), ...Casca, dados: DADOS[tipo] })

export const Widget = z.discriminatedUnion("tipo", [
  variante("numero"),
  variante("numeros"),
  variante("linha"),
  variante("area"),
  variante("area_empilhada"),
  variante("barras"),
  variante("barras_agrupadas"),
  variante("barras_empilhadas"),
  variante("barras_horizontais"),
  variante("combinado"),
  variante("rosca"),
  variante("pizza"),
  variante("funil"),
  variante("cascata_meta"),
  variante("cascata"),
  variante("progresso_meta"),
  variante("medidor"),
  variante("ritmo_meta"),
  variante("mapa_de_calor"),
  variante("dispersao"),
  variante("ranking"),
  variante("tabela"),
  variante("grade_criativos"),
  variante("criativo"),
  variante("comparacao"),
  variante("antes_depois"),
  variante("leitura_ia"),
  variante("insights"),
  variante("lista"),
  variante("sparkline"),
])
export type Widget = z.infer<typeof Widget>
export type WidgetDo<T extends TipoDeWidget> = Extract<Widget, { tipo: T }>

/** O nome de cada tipo, como a tela e a IA falam dele. */
export const NOME_DO_TIPO: Record<TipoDeWidget, string> = {
  numero: "Número grande",
  numeros: "Números grandes",
  linha: "Linha",
  area: "Área",
  area_empilhada: "Áreas empilhadas",
  barras: "Barras",
  barras_agrupadas: "Barras agrupadas",
  barras_empilhadas: "Barras empilhadas",
  barras_horizontais: "Barras horizontais",
  combinado: "Barras e linha",
  rosca: "Rosca",
  pizza: "Pizza",
  funil: "Funil",
  cascata_meta: "Cascata da meta",
  cascata: "Cascata",
  progresso_meta: "Progresso até a meta",
  medidor: "Medidor",
  ritmo_meta: "Ritmo da meta",
  mapa_de_calor: "Mapa de calor",
  dispersao: "Dispersão",
  ranking: "Ranking",
  tabela: "Tabela",
  grade_criativos: "Grade de criativos",
  criativo: "Criativo",
  comparacao: "Comparação lado a lado",
  antes_depois: "Antes e depois",
  leitura_ia: "Leitura da IA",
  insights: "Insights",
  lista: "Lista",
  sparkline: "Minilinha",
}

/** Um widget validado, ou `null` (o que vem da IA, do banco ou de um link antigo nunca derruba a tela). */
export function lerWidget(x: unknown): Widget | null {
  const r = Widget.safeParse(x)
  return r.success ? r.data : null
}

/** Os widgets válidos de uma lista, na ordem; os inválidos saem. */
export function lerWidgets(xs: unknown, limite = 12): Widget[] {
  if (!Array.isArray(xs)) return []
  return xs.map(lerWidget).filter((w): w is Widget => w !== null).slice(0, limite)
}
