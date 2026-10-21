import { m } from "motion/react"
import type { ReactNode } from "react"

import { CURVA, DURACAO } from "@/components/movimento/tokens"
import { Skeleton } from "@/components/ui/skeleton"
import { WidgetCartao, WidgetPendente } from "@/components/widgets/widget"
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
}) {
  // Sem dado ainda: o esqueleto com a geometria das peças (a grade entra quando o dado chega, sem pular). Na montagem,
  // nada: quem chama mostra a IA trabalhando, e as peças chegam uma a uma.
  if (!dados && carregando) return entrada === "montagem" ? null : <EsqueletoDasPecas pecas={pecas} />
  const porId = new Map((dados ?? []).map((d) => [d.id, d]))
  const cx = { moeda, somenteLeitura, compacto: false }
  const pecaDe = (p: Peca) => {
    const d = porId.get(p.id)
    if (!d) return <WidgetPendente titulo={p.titulo} estado={carregando ? "carregando" : "erro"} rodape={rodapeDaPeca(p)} altura={ALTURA[p.tipo]} />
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
      {pecas.map((p) => (
        <div key={p.id} className={spanDe(p)}>
          {pecaDe(p)}
        </div>
      ))}
    </m.div>
  )
}

/** O esqueleto das peças: o cartão de cada uma na largura e na altura dela, com o título e o corpo no lugar. */
export function EsqueletoDasPecas({ pecas, className }: { pecas: Pick<Peca, "id" | "tipo" | "largura">[]; className?: string }) {
  return (
    <div className={cn("grid grid-cols-1 gap-4 lg:grid-cols-12", className)} aria-busy aria-label="Carregando as peças">
      {pecas.map((p) => (
        <div key={p.id} className={cn("flex min-w-0 flex-col gap-4 rounded-xl bg-card p-5 shadow-e1", spanDe(p))}>
          <Skeleton className="h-4 w-40" />
          {p.tipo === "numeros" ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex flex-col gap-2">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-7 w-24" />
                  <Skeleton className="h-3 w-16" />
                </div>
              ))}
            </div>
          ) : (
            <Skeleton className={cn("w-full", ALTURA[p.tipo])} />
          )}
          <Skeleton className="h-3 w-28" />
        </div>
      ))}
    </div>
  )
}

/** As peças de um dashboard que ainda não abriu (sem o spec): a geometria de um dashboard típico. */
const PECAS_TIPICAS: Pick<Peca, "id" | "tipo" | "largura">[] = [
  { id: "a", tipo: "numeros", largura: 12 },
  { id: "b", tipo: "serie", largura: 6 },
  { id: "c", tipo: "serie", largura: 6 },
  { id: "d", tipo: "tabela", largura: 12 },
]

/** O esqueleto de um dashboard que ainda não abriu: números na largura toda, duas séries e a tabela. */
export function EsqueletoDeDashboard() {
  return <EsqueletoDasPecas pecas={PECAS_TIPICAS} />
}
