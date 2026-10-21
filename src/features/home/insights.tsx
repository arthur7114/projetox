import { ArrowRight, Check, Circle, X, type LucideIcon } from "lucide-react"
import { Link } from "react-router"

import type { Tom } from "@shared/widgets/esquema"
import { FalhaDeLeitura } from "@/components/domain/falha-de-leitura"
import { Cascata, LinhaEmCascata } from "@/components/movimento/cascata"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { dadoDoAchado } from "@/features/intelligence/achado-texto"
import { desempenhoDaMetrica } from "@/features/performance/visoes"
import type { Achado } from "@/lib/conta/dados"
import type { InsightsDaIa, ItemDeInsight } from "@/lib/conta/ia"
import type { IdDaMetrica } from "@/lib/conta/metricas"
import type { Vocabulario } from "@/lib/conta/tipos"
import { TIPO } from "@/styles/tipo"
import { cn } from "@/lib/utils"

// Insights do Início (PD-068 · PD-084 · PD-136 · PD-164): três colunas, cada uma com o cabeçalho tingido do tom dela
// (o fundo, a marca, o nome e a contagem), e cada insight uma linha-link com o título, uma linha de dado e a seta no
// hover, sempre com destino. Precisa de ação são os achados abertos (até 3, e Ver todos); Pode melhorar, as
// oportunidades das regras e o que a IA leu no dia; Indo bem, só a IA. Precisa de ação sempre aparece; os outros, só
// com item. Sai o cartão com borda esquerda colorida (direção visual de 20/10 › 6, item 4).
//
//   ┌▓ ✕ Precisa de ação  3   Ver todos ┐ ┌▓ ● Pode melhorar  2 ┐ ┌▓ ✓ Indo bem  2 ┐
//   │ CPA +60% na Prospecção          → │ │ …                    │ │ …               │
//   │ Prospecção · CPA R$ 31 vs R$ 19   │ │                      │ │                 │
//   ├───────────────────────────────────┤ │                      │ │                 │

type Item = { titulo: string; texto: string; link: string; acao: string }
type Grupo = { id: "acao" | "melhorar" | "bem"; nome: string; tom: Exclude<Tom, "neutro">; itens: Item[]; total: number }

const TOM: Record<Grupo["tom"], { fundo: string; texto: string; marca: LucideIcon; corDaMarca: string }> = {
  ruim: { fundo: "bg-bad-subtle", texto: "text-bad", marca: X, corDaMarca: "size-4 text-bad-mark" },
  atencao: { fundo: "bg-warn-subtle", texto: "text-warn-strong", marca: Circle, corDaMarca: "size-2.5 fill-warn-mark text-warn-mark" },
  bom: { fundo: "bg-good-subtle", texto: "text-good", marca: Check, corDaMarca: "size-4 text-good-mark" },
}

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

const doAchado = (a: Achado, vocabulario: Vocabulario, moeda: string): Item => ({
  titulo: cortar(a.titulo, 160),
  texto: cortar(`${a.entidade} · ${dadoDoAchado(a, vocabulario, moeda)}`, 400),
  link: `/intelligence/${a.id}`,
  acao: "Abrir o achado",
})

const daLeitura = (i: ItemDeInsight): Item => ({
  titulo: cortar(i.titulo, 160),
  texto: cortar(i.recomendacao ? `${/[.!?…]$/.test(i.dado) ? i.dado : `${i.dado}.`} ${i.recomendacao}` : i.dado, 400),
  ...destinoDaLeitura(i),
})

/** Uma linha-link: título 14/600, uma linha de dado em `--ink-2` e a seta que aparece no hover. */
function Linha({ item }: { item: Item }) {
  return (
    <Link
      to={item.link}
      className="group/linha relative flex items-start gap-3 px-4 py-3 outline-none transition-colors duration-150 hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm/5 font-semibold text-pretty text-foreground">{item.titulo}</span>
        <span className="line-clamp-2 text-[13px]/[18px] text-ink-2">{item.texto}</span>
        <span className="sr-only">{item.acao}</span>
      </span>
      <ArrowRight
        aria-hidden
        className="mt-0.5 size-4 shrink-0 -translate-x-1 text-muted-foreground opacity-0 transition-[opacity,translate] duration-150 ease-out group-hover/linha:translate-x-0 group-hover/linha:text-foreground group-hover/linha:opacity-100 group-focus-visible/linha:translate-x-0 group-focus-visible/linha:opacity-100 pointer-coarse:translate-x-0 pointer-coarse:opacity-100"
      />
    </Link>
  )
}

function Coluna({ g, inicio, achados }: { g: Grupo; inicio: number; achados: "lidos" | "carregando" | { erro: string; tentar: () => unknown } }) {
  const tom = TOM[g.tom]
  const Marca = tom.marca
  const carregando = g.id === "acao" && achados === "carregando"
  const falhou = g.id === "acao" && typeof achados === "object" ? achados : null
  return (
    <Card className="min-w-0 gap-0 py-0" role="region" aria-labelledby={`ins-${g.id}`} data-slot="coluna-de-insights" data-tom={g.tom}>
      <div className={cn("flex min-h-12 items-center justify-between gap-3 border-b border-foreground/[0.06] px-4 py-2.5", tom.fundo)}>
        <h3 id={`ins-${g.id}`} className="flex min-w-0 items-center gap-2 text-sm/5 font-semibold">
          <span aria-hidden className="flex size-4 shrink-0 items-center justify-center">
            <Marca className={tom.corDaMarca} strokeWidth={2.5} />
          </span>
          <span className={cn("min-w-0", tom.texto)}>{g.nome}</span>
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
        <p className="flex items-center gap-2 px-4 py-4 text-sm text-muted-foreground">
          <Check aria-hidden className="size-4 shrink-0 text-good-mark" />
          Nada fora do esperado na Meta Ads.
        </p>
      ) : (
        <Cascata>
          <ul className="flex flex-col divide-y divide-border/70" aria-label={g.nome}>
            {g.itens.map((item, i) => (
              <LinhaEmCascata key={`${item.titulo}-${i}`} i={inicio + i}>
                <Linha item={item} />
              </LinhaEmCascata>
            ))}
          </ul>
        </Cascata>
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
      { id: "acao", nome: "Precisa de ação", tom: "ruim", itens: acao.slice(0, 3).map((a) => doAchado(a, vocabulario, moeda)), total: acao.length },
      { id: "melhorar", nome: "Pode melhorar", tom: "atencao", itens: [...oportunidades.slice(0, 2).map((a) => doAchado(a, vocabulario, moeda)), ...melhorar.map(daLeitura)], total: oportunidades.length + melhorar.length },
      { id: "bem", nome: "Indo bem", tom: "bom", itens: bem.map(daLeitura), total: bem.length },
    ] satisfies Grupo[]
  ).filter((g) => g.id === "acao" || g.itens.length > 0)
  const total = grupos.reduce((n, g) => n + g.total, 0)
  // A cascata corre pelas colunas na ordem de leitura: a primeira linha da segunda coluna vem depois da última da primeira.
  const inicios = grupos.map((_, i) => grupos.slice(0, i).reduce((n, g) => n + g.itens.length, 0))
  return (
    <section aria-labelledby="insights-titulo" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="insights-titulo" className={TIPO.secao}>
          Insights{total > 0 && <span className="ml-1.5 font-normal text-muted-foreground tabular-nums">{total}</span>}
        </h2>
        {/* Uma atribuição só (PD-046), e só quando a IA escreveu algo da seção. */}
        {ia && melhorar.length + bem.length > 0 && <span className="text-xs text-muted-foreground">leitura por IA</span>}
      </div>
      <div className={cn("grid gap-4", grupos.length === 2 && "lg:grid-cols-2", grupos.length === 3 && "lg:grid-cols-3")}>
        {grupos.map((g, i) => (
          <Coluna key={g.id} g={g} inicio={inicios[i]} achados={achados} />
        ))}
      </div>
    </section>
  )
}
