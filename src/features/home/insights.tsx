import { useState } from "react"
import { Link } from "react-router"

import type { Tom, WidgetDo } from "@shared/widgets/esquema"
import { FalhaDeLeitura } from "@/components/domain/falha-de-leitura"
import { Cascata, ItemEmCascata } from "@/components/movimento/cascata"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { TOM_SUAVE, TOM_TEXTO_NO_FUNDO } from "@/components/widgets/estilo"
import { MarcaDoTom } from "@/components/widgets/tom"
import { CorpoDoWidget } from "@/components/widgets/widget"
import { dadoDoAchado } from "@/features/intelligence/achado-texto"
import { desempenhoDaMetrica } from "@/features/performance/visoes"
import type { Achado } from "@/lib/conta/dados"
import type { InsightsDaIa, ItemDeInsight } from "@/lib/conta/ia"
import type { IdDaMetrica } from "@/lib/conta/metricas"
import type { Vocabulario } from "@/lib/conta/tipos"
import { TIPO } from "@/styles/tipo"
import { cn } from "@/lib/utils"

// Insights do Início (PD-068 · PD-084 · PD-136 · PD-164): três colunas, cada uma num cartão com o cabeçalho tingido do
// tom dela (o fundo, a marca, o nome e a contagem, nos tons da biblioteca) e as linhas-link do widget `insights` (o
// título, a linha de dado e a ação, sempre com destino). Precisa de ação são os achados abertos (até 3, e Ver todos); Pode melhorar, as
// oportunidades das regras e o que a IA leu no dia; Indo bem, só a IA. Precisa de ação sempre aparece; os outros, só
// com item. Sai o cartão com borda esquerda colorida (direção visual de 20/10 › 6, item 4).
//
// Equilibradas (PD-185): até três linhas por coluna, cada dado em até duas linhas; o resto abre ali mesmo ("Ver mais 2")
// ou, nos achados, em Achados ("Ver todos"). As colunas não esticam até a mais alta: a vazia fica compacta, sem buraco.
// Com duas ou mais linhas em Precisa de ação, ela fica larga (7/12) e Pode melhorar e Indo bem empilham ao lado (PD-194).
//
//   ┌▓ ✕ Precisa de ação  3   Ver todos ┐ ┌▓ ● Pode melhorar  2 ┐ ┌▓ ✓ Indo bem  2 ┐
//   │ CPA +60% na Prospecção          → │ │ …                    │ │ …               │
//   │ Prospecção · CPA R$ 31 vs R$ 19   │ │                      │ │                 │
//   ├───────────────────────────────────┤ │                      │ │                 │

type Item = WidgetDo<"insights">["dados"]["itens"][number]
type Grupo = { id: "acao" | "melhorar" | "bem"; nome: string; tom: Exclude<Tom, "neutro">; itens: Item[]; total: number }

const cortar = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s)

/** A métrica de um item antigo da IA (sem `metrica`), pelo texto: o item da conta inteira leva ao Desempenho nela. */
function metricaDoTexto(texto: string): IdDaMetrica | null {
  if (/\bROAS\b/.test(texto)) return "roas"
  if (/\bCTR\b/.test(texto)) return "ctr"
  if (/\bCPM\b/.test(texto)) return "cpm"
  if (/\bCPC\b/.test(texto)) return "cpc"
  if (/\b(CPA|CPL)\b|custo por (conversa|lead|resultado|conversão)/i.test(texto)) return "cpl"
  if (/investimento|gasto|orçamento/i.test(texto)) return "spend"
  if (/convers(ões|as)|\bleads?\b|compras|resultados?/i.test(texto)) return "leads"
  return null
}

/** Para onde um item da IA leva (PD-136): a campanha, se for de uma; senão o Desempenho na métrica de que fala. */
function destinoDaLeitura(i: ItemDeInsight): { link: string; acao: string } {
  if (i.nivel === "campanha" && i.entidadeId) return { link: `/performance/campaigns/${encodeURIComponent(i.entidadeId)}`, acao: "Abrir a campanha" }
  const m = i.metrica ?? metricaDoTexto(i.titulo) ?? metricaDoTexto(i.dado)
  return { link: m ? desempenhoDaMetrica(m) : "/performance", acao: "Ver no Desempenho" }
}

const doAchado = (a: Achado, tom: Tom, vocabulario: Vocabulario, moeda: string): Item => ({
  titulo: cortar(a.titulo, 160),
  texto: cortar(`${a.entidade} · ${dadoDoAchado(a, vocabulario, moeda)}`, 400),
  tom,
  link: `/intelligence/${a.id}`,
  acao: "Abrir o achado",
})

const daLeitura = (i: ItemDeInsight, tom: Tom): Item => ({
  titulo: cortar(i.titulo, 160),
  texto: cortar(i.recomendacao ? `${/[.!?…]$/.test(i.dado) ? i.dado : `${i.dado}.`} ${i.recomendacao}` : i.dado, 400),
  tom,
  ...destinoDaLeitura(i),
})

/** Quantas linhas cada coluna mostra antes de "Ver mais". */
const POR_COLUNA = 3

function Coluna({ g, moeda, achados }: { g: Grupo; moeda: string; achados: "lidos" | "carregando" | { erro: string; tentar: () => unknown } }) {
  const [todos, setTodos] = useState(false)
  const itens = todos ? g.itens : g.itens.slice(0, POR_COLUNA)
  const escondidos = g.itens.length - itens.length
  const carregando = g.id === "acao" && achados === "carregando"
  const falhou = g.id === "acao" && typeof achados === "object" ? achados : null
  return (
    <Card className="w-full min-w-0 gap-0 py-0" role="region" aria-labelledby={`ins-${g.id}`} data-slot="coluna-de-insights" data-tom={g.tom}>
      <div className={cn("flex min-h-12 items-center justify-between gap-3 border-b border-foreground/[0.06] px-4 py-2.5", TOM_SUAVE[g.tom])}>
        <h3 id={`ins-${g.id}`} className="flex min-w-0 items-center gap-2 text-sm/5 font-semibold">
          <span aria-hidden className="flex size-4 shrink-0 items-center justify-center">
            <MarcaDoTom tom={g.tom} className={g.tom === "atencao" ? "size-2.5" : "size-3.5"} />
          </span>
          <span className={cn("min-w-0", TOM_TEXTO_NO_FUNDO[g.tom])}>{g.nome}</span>
          {g.total > 0 && <span className="rounded-md bg-card/80 px-1.5 text-[11px]/[18px] font-medium text-foreground tabular-nums shadow-e1">{g.total}</span>}
        </h3>
        {g.id === "acao" && (
          <Link to="/intelligence" aria-label="Ver todos os achados" className="shrink-0 rounded-sm text-xs font-medium text-link underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            Ver todos
          </Link>
        )}
      </div>
      {carregando ? (
        <div className="flex flex-col gap-3 px-4 py-3" aria-busy="true" aria-label="Carregando os achados">
          {[0, 1].map((i) => (
            <div key={i} className="flex flex-col gap-1.5">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3.5 w-full" />
            </div>
          ))}
        </div>
      ) : falhou ? (
        <div className="p-3">
          <FalhaDeLeitura oque="os achados" erro={falhou.erro} tentar={falhou.tentar} />
        </div>
      ) : g.itens.length === 0 ? (
        <p className="flex items-center gap-2 px-4 py-3 text-sm text-muted-foreground">
          <MarcaDoTom tom="bom" />
          Nada fora do esperado na Meta Ads.
        </p>
      ) : (
        // As linhas-link do widget `insights` (PD-104): a coluna já diz o tom, então sem a marca em cada linha.
        // Os itens e o "Ver mais" na mesma margem do cabeçalho (16 px): antes o texto ficava a 6 px da borda.
        <div className="@container px-4 py-1.5 [&_.line-clamp-3]:line-clamp-2">
          <CorpoDoWidget w={{ tipo: "insights", titulo: g.nome, dados: { itens, rotulos: false } }} cx={{ moeda, somenteLeitura: false, compacto: true }} />
          {escondidos > 0 && (
            <Button type="button" variant="ghost" size="xs" onClick={() => setTodos(true)} className="mt-0.5 mb-1 -ml-2 text-link hover:text-link">
              Ver mais {escondidos}
            </Button>
          )}
        </div>
      )}
    </Card>
  )
}

export function Insights({
  acao,
  oportunidades,
  ia,
  vocabulario,
  moeda,
  achados,
}: {
  acao: Achado[]
  oportunidades: Achado[]
  ia: InsightsDaIa | null
  vocabulario: Vocabulario
  moeda: string
  /** A leitura dos achados: enquanto não chega, ou se falha, "Precisa de ação" não diz que nada está fora do esperado. */
  achados: "lidos" | "carregando" | { erro: string; tentar: () => unknown }
}) {
  const melhorar = ia?.itens.filter((i) => i.grupo === "melhorar") ?? []
  const bem = ia?.itens.filter((i) => i.grupo === "bem") ?? []
  const grupos = (
    [
      { id: "acao", nome: "Precisa de ação", tom: "ruim", itens: acao.slice(0, 3).map((a) => doAchado(a, "ruim", vocabulario, moeda)), total: acao.length },
      { id: "melhorar", nome: "Pode melhorar", tom: "atencao", itens: [...oportunidades.slice(0, 2).map((a) => doAchado(a, "atencao", vocabulario, moeda)), ...melhorar.map((i) => daLeitura(i, "atencao"))], total: oportunidades.length + melhorar.length },
      { id: "bem", nome: "Indo bem", tom: "bom", itens: bem.map((i) => daLeitura(i, "bom")), total: bem.length },
    ] satisfies Grupo[]
  ).filter((g) => g.id === "acao" || g.itens.length > 0)
  const total = grupos.reduce((n, g) => n + g.total, 0)
  // Com Precisa de ação cheio (duas linhas ou mais) e outro grupo, ele leva a coluna larga e os outros empilham ao lado
  // (PD-194): três colunas iguais deixavam a de ação com 3 linhas e as outras com 1, e um buraco embaixo delas.
  const [primeiro, ...resto] = grupos
  const lado = primeiro.id === "acao" && primeiro.itens.length >= 2 && resto.length > 0
  return (
    <section aria-labelledby="insights-titulo" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="insights-titulo" className={TIPO.secao}>
          Insights{total > 0 && <span className="ml-1.5 font-normal text-muted-foreground tabular-nums">{total}</span>}
        </h2>
        {/* Uma atribuição só (PD-046), e só quando a IA escreveu algo da seção. */}
        {ia && melhorar.length + bem.length > 0 && <span className="text-xs text-muted-foreground">leitura por IA</span>}
      </div>
      <div className={cn("grid items-start gap-4", lado ? "lg:grid-cols-12" : grupos.length === 2 ? "lg:grid-cols-2" : grupos.length === 3 && "lg:grid-cols-3")}>
        {/* As colunas entram em cascata, na ordem de leitura, uma vez. */}
        <Cascata>
          {lado ? (
            <>
              <ItemEmCascata i={0} className="flex min-w-0 lg:col-span-7">
                <Coluna g={primeiro} moeda={moeda} achados={achados} />
              </ItemEmCascata>
              <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
                {resto.map((g, i) => (
                  <ItemEmCascata key={g.id} i={i + 1} className="flex min-w-0">
                    <Coluna g={g} moeda={moeda} achados={achados} />
                  </ItemEmCascata>
                ))}
              </div>
            </>
          ) : (
            grupos.map((g, i) => (
              <ItemEmCascata key={g.id} i={i} className="flex min-w-0">
                <Coluna g={g} moeda={moeda} achados={achados} />
              </ItemEmCascata>
            ))
          )}
        </Cascata>
      </div>
    </section>
  )
}
