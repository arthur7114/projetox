import { m } from "motion/react"
import type { ReactNode } from "react"

import { CURVA, DURACAO } from "@/components/movimento/tokens"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { EsqueletoDoWidget, WidgetCartao, WidgetPendente, type FormaDoEsqueleto } from "@/components/widgets/widget"
import { rodapeDaPeca } from "@/features/dashboards/textos"
import { totalDaPeca, widgetDaPeca } from "@/features/dashboards/widgets-das-pecas"
import type { DadosDaPeca, Peca } from "@/lib/conta/dashboards"
import { cn } from "@/lib/utils"

// As peças de um dashboard (contrato 16.1 · PD-091) desenhadas pela biblioteca de widgets (PD-104): cada peça e o dado
// que a API calculou para o período (`POST /dados` ou o link público) viram um widget (`widgetDaPeca`). A mesma grade
// serve à prévia da conversa (16.2), ao dashboard (16.1) e à página compartilhada (16.3, só leitura, sem link para dentro).
//
// Entrada (PD-163): no dashboard e no link, o esqueleto tem a geometria das peças e a grade entra por opacidade quando
// o dado chega (uma vez; trocar o período não reanima a grade, só o dado de dentro: o gráfico desenha e o número rola);
// na prévia do Criar dashboard, a IA "monta" o dashboard peça a peça (360 ms cada, 80 ms entre elas, de 0,98 a 1).

const ALTURA: Record<Peca["tipo"], string> = { numeros: "h-24", barras: "h-56", tabela: "h-56", serie: "h-56" }
const PLURAL: Record<string, string> = { campanha: "campanhas", conjunto: "conjuntos", anuncio: "anúncios", dia: "dias", canal: "canais", campanha_site: "campanhas", consulta: "consultas", pagina: "páginas", produto: "produtos", etapa: "etapas" }
const SPAN: Record<Peca["largura"], string> = { 4: "lg:col-span-4", 6: "lg:col-span-6", 12: "lg:col-span-12" }
const spanDe = (p: Pick<Peca, "largura">) => SPAN[p.largura] ?? SPAN[12]

export type Entrada = "troca" | "montagem"

/** A peça montada pela IA na prévia: opacidade e escala de 0,98 a 1, 80 ms depois da anterior. */
function PecaMontada({ i, className, children }: { i: number; className?: string; children: ReactNode }) {
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, scale: 0.98, y: 4 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: DURACAO.enfase, ease: CURVA.chegada, delay: 0.06 + Math.min(i, 11) * 0.08 }}
    >
      {children}
    </m.div>
  )
}

/** A grade de 12 colunas com as peças, na ordem do dashboard. */
export function GradeDePecas({
  pecas,
  dados,
  moeda,
  comparacao,
  carregando,
  somenteLeitura = false,
  ate = null,
  entrada = "troca",
  moldura,
}: {
  pecas: Peca[]
  /** O dado de cada peça (pelo id); `null` enquanto carrega ou se a leitura falhou. */
  dados: DadosDaPeca[] | null
  moeda: string
  comparacao: string | null
  carregando: boolean
  somenteLeitura?: boolean
  /** O último dia com dado ("dados até"). */
  ate?: string | null
  entrada?: Entrada
  /** No editor (PD-210): o que envolve cada peça (a seleção e os ajustes à mão). */
  moldura?: (p: Peca, i: number, conteudo: ReactNode) => ReactNode
}) {
  // Sem dado ainda: o esqueleto com a geometria das peças (a grade entra quando o dado chega, sem pular). Na montagem,
  // nada: quem chama mostra a IA trabalhando, e as peças chegam uma a uma.
  if (!dados && carregando) return entrada === "montagem" ? null : <EsqueletoDasPecas pecas={pecas} />
  const porId = new Map((dados ?? []).map((d) => [d.id, d]))
  const cx = { moeda, somenteLeitura, compacto: false }
  const pecaDe = (p: Peca) => {
    const d = porId.get(p.id)
    if (!d) return <WidgetPendente titulo={p.titulo} estado={carregando ? "carregando" : "erro"} rodape={rodapeDaPeca(p)} forma={formaDa(p)} altura={ALTURA[p.tipo]} />
    if ("erro" in d) return <WidgetPendente titulo={p.titulo} estado="erro" rodape={rodapeDaPeca(p)} />
    const w = widgetDaPeca(p, d, { comparacao, somenteLeitura, ate, moeda })
    if (!w) return <WidgetPendente titulo={p.titulo} estado="vazio" rodape={rodapeDaPeca(p)} vazio={`Nenhum dado de ${PLURAL[p.dimensao ?? "campanha"] ?? "linhas"} no período${p.filtro ? " com esse filtro" : ""}.`} />
    // A largura vai no item da grade (o invólucro da entrada); o cartão ocupa a altura da linha.
    return <WidgetCartao w={{ ...w, largura: undefined }} cx={cx} extra={totalDaPeca(p, d)} />
  }
  const grade = "grid grid-cols-1 gap-4 lg:grid-cols-12 *:min-w-0 [&>*>[data-slot=widget]]:h-full"
  if (entrada === "montagem")
    return (
      <div className={grade}>
        {pecas.map((p, i) => (
          <PecaMontada key={p.id} i={i} className={spanDe(p)}>
            {pecaDe(p)}
          </PecaMontada>
        ))}
      </div>
    )
  // O esqueleto sai e a grade entra por opacidade, de uma vez e sem pular: quem se move é o dado (o gráfico que se
  // desenha, o número que rola), não o cartão.
  return (
    <m.div className={grade} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: DURACAO.rapido, ease: CURVA.chegada }}>
      {pecas.map((p, i) => (
        <div key={p.id} className={spanDe(p)}>
          {moldura ? moldura(p, i, pecaDe(p)) : pecaDe(p)}
        </div>
      ))}
    </m.div>
  )
}

/** A forma do esqueleto de cada peça (a geometria do widget que vai chegar · `EsqueletoDoWidget` da biblioteca). */
function formaDa(p: Pick<Peca, "tipo" | "dimensao" | "visual">): FormaDoEsqueleto {
  if (p.tipo === "numeros") return p.visual === "funil" ? "grafico" : "numeros"
  if (p.tipo === "serie") return "grafico"
  if (p.tipo === "barras") return p.dimensao === "dia" ? "barras" : "tabela"
  return "tabela"
}

/**
 * O esqueleto das peças: o widget pendente da biblioteca, com o título de verdade e a forma do corpo, na largura de
 * cada peça. Sem o spec (o dashboard ainda não abriu), a geometria de um dashboard típico, sem título.
 */
export function EsqueletoDasPecas({ pecas }: { pecas: Peca[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 *:min-w-0" aria-busy aria-label="Carregando as peças">
      {pecas.map((p) => (
        <div key={p.id} className={spanDe(p)}>
          <WidgetPendente titulo={p.titulo} estado="carregando" rodape={rodapeDaPeca(p)} forma={formaDa(p)} altura={ALTURA[p.tipo]} />
        </div>
      ))}
    </div>
  )
}

/** Um dashboard típico (sem o spec): números na largura toda, duas séries e a tabela. */
const TIPICO: { id: string; forma: FormaDoEsqueleto; largura: Peca["largura"] }[] = [
  { id: "a", forma: "numeros", largura: 12 },
  { id: "b", forma: "grafico", largura: 6 },
  { id: "c", forma: "grafico", largura: 6 },
  { id: "d", forma: "tabela", largura: 12 },
]

/** O esqueleto de um dashboard que ainda não abriu: o cartão do widget com o título em esqueleto e a forma do corpo. */
export function EsqueletoDeDashboard() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 *:min-w-0" aria-hidden>
      {TIPICO.map((p) => (
        <Card key={p.id} className={cn("gap-4 [--card-spacing:--spacing(5)]", SPAN[p.largura])}>
          <CardHeader>
            <Skeleton className="h-4 w-40" />
          </CardHeader>
          <CardContent className="@container">
            <EsqueletoDoWidget forma={p.forma} altura="h-56" />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
