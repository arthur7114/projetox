import { ArrowRight } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router"

import { formatar, passagem, tomDaMeta, variacao } from "@shared/widgets/calculos"
import type { Criativo, ItemDeNumero, MetricaDoCartao, TipoDeWidget, Tom, Unidade, WidgetDo } from "@shared/widgets/esquema"
import { MiniLinha } from "@/components/widgets/mini-linha"
import { Miniatura } from "@/components/widgets/miniatura"
import { useVideoDoCriativo } from "@/components/widgets/video-do-criativo"
import { TOM_BORDA, TOM_FUNDO, TOM_NOME, TOM_TEXTO, type ContextoDoWidget } from "@/components/widgets/estilo"
import { cn } from "@/lib/utils"

// Os widgets que não são gráfico de eixo (PD-104): números grandes, listas, progresso, criativos, comparação, funil,
// mapa de calor, insights e a leitura da IA. HTML e Tailwind sobre os tokens; o que é gráfico de verdade fica em
// graficos.tsx, sobre o chart do shadcn.

type Props<T extends TipoDeWidget> = { w: WidgetDo<T>; cx: ContextoDoWidget }

/** Link para dentro do app; no link público (só leitura), só o texto. */
function TalvezLink({ to, cx, className, children }: { to?: string; cx: ContextoDoWidget; className?: string; children: ReactNode }) {
  if (!to || cx.somenteLeitura) return <span className={className}>{children}</span>
  return (
    <Link to={to} className={cn("underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none", className)}>
      {children}
    </Link>
  )
}

function Variacao({ atual, anterior, melhor, comparacao }: { atual: number | null; anterior?: number | null; melhor?: ItemDeNumero["melhor"]; comparacao?: string }) {
  const v = comparacao ? variacao(atual, anterior, melhor) : null
  if (!v) return null
  return (
    <span className="flex flex-wrap items-baseline gap-x-1.5 text-xs">
      <span className={cn("font-medium tabular-nums", TOM_TEXTO[v.tom])}>{v.texto}</span>
      {comparacao?.trim() && <span className="text-muted-foreground">{comparacao}</span>}
    </span>
  )
}

/**
 * A meta em linha própria e com o alvo escrito, para não se misturar com a variação do período (defeito 13 da reunião de
 * 19/10: "−20% vs período anterior · abaixo da meta" parecia 20% abaixo da meta). Resultado: "55% da meta de 242";
 * custo: "dentro do teto de R$ 8,00"; investimento (neutro): "54% do orçamento de R$ 2.000".
 */
function textoDaMeta(valor: number | null, meta: number, melhor: ItemDeNumero["melhor"], unidade: Unidade | undefined, moeda: string): string {
  const alvo = formatar(unidade, meta, moeda)
  if (melhor === "menor") return valor === null ? `teto de ${alvo}` : `${valor <= meta ? "dentro" : "acima"} do teto de ${alvo}`
  const pct = valor !== null && meta ? `${Math.round((100 * valor) / meta)}% ` : ""
  return melhor === "neutro" ? `${pct}do orçamento de ${alvo}` : `${pct}da meta de ${alvo}`
}

function UmNumero({ rotulo, item, unidade, cx, comparacao, grande = true }: { rotulo?: string; item: Omit<ItemDeNumero, "rotulo" | "unidade">; unidade?: Unidade; cx: ContextoDoWidget; comparacao?: string; grande?: boolean }) {
  const meta = item.meta ?? null
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {rotulo && <dt className="truncate text-sm text-muted-foreground">{rotulo}</dt>}
      <dd className={cn("font-display leading-none font-semibold whitespace-nowrap tabular-nums", grande ? "text-2xl" : "text-xl")}>{formatar(unidade, item.valor, cx.moeda)}</dd>
      <dd className="flex flex-col gap-0.5">
        <Variacao atual={item.valor} anterior={item.anterior} melhor={item.melhor} comparacao={comparacao} />
        {meta !== null && <span className="text-xs text-muted-foreground tabular-nums">{textoDaMeta(item.valor, meta, item.melhor, unidade, cx.moeda)}</span>}
      </dd>
      {item.sparkline && item.sparkline.length > 1 && (
        <dd>
          <MiniLinha valores={item.sparkline} />
        </dd>
      )}
    </div>
  )
}

export function Numero({ w, cx }: Props<"numero">) {
  return (
    <dl>
      <UmNumero item={w.dados} unidade={w.unidade} cx={cx} comparacao={w.comparacao?.rotulo} />
    </dl>
  )
}

export function Numeros({ w, cx }: Props<"numeros">) {
  const n = w.dados.itens.length
  return (
    <dl className={cn("grid gap-x-4 gap-y-5", n === 1 ? "grid-cols-1" : "grid-cols-2", n === 3 && "@lg:grid-cols-3", n >= 4 && "@xl:grid-cols-4", n >= 5 && "@4xl:grid-cols-6")}>
      {w.dados.itens.map((i) => (
        <UmNumero key={i.rotulo} rotulo={i.rotulo} item={i} unidade={i.unidade ?? w.unidade} cx={cx} comparacao={w.comparacao?.rotulo} />
      ))}
    </dl>
  )
}

/** Barra proporcional: trilho muted, faixa primária (a mesma do painel do Início). */
function Barra({ valor, max, cor = "bg-primary", marca }: { valor: number; max: number; cor?: string; marca?: number }) {
  const pct = (v: number) => Math.max(0, Math.min(100, (100 * v) / (max || 1)))
  return (
    <div aria-hidden className="relative h-1.5 w-full overflow-visible rounded-full bg-muted">
      <div className={cn("h-full rounded-full", cor)} style={{ width: `${Math.max(2, pct(Math.max(0, valor)))}%` }} />
      {marca !== undefined && <div className="absolute -top-1 h-3.5 w-0.5 rounded-full bg-foreground/60" style={{ left: `${pct(marca)}%` }} />}
    </div>
  )
}

export function BarrasHorizontais({ w, cx }: Props<"barras_horizontais">) {
  const max = Math.max(0, ...w.dados.itens.map((i) => i.valor ?? 0))
  return (
    <ol className="flex flex-col gap-3 text-sm" aria-label={w.titulo}>
      {w.dados.itens.map((i, n) => (
        <li key={`${i.rotulo}-${n}`} className="flex flex-col gap-1">
          <span className="flex items-baseline justify-between gap-3">
            <TalvezLink to={i.link} cx={cx} className="min-w-0 truncate">
              {i.rotulo}
            </TalvezLink>
            <span className="shrink-0 tabular-nums">{formatar(w.unidade, i.valor, cx.moeda)}</span>
          </span>
          <Barra valor={i.valor ?? 0} max={max} />
        </li>
      ))}
    </ol>
  )
}

export function ProgressoMeta({ w, cx }: Props<"progresso_meta">) {
  return (
    <ul className="flex flex-col gap-4 text-sm" aria-label={w.titulo}>
      {w.dados.itens.map((i) => {
        const u = i.unidade ?? w.unidade
        const tom = tomDaMeta(i.atual, i.meta, i.melhor, i.ritmo)
        const pct = i.atual !== null ? Math.round((100 * i.atual) / i.meta) : null
        return (
          <li key={i.rotulo} className="flex flex-col gap-1.5">
            <span className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate font-medium">{i.rotulo}</span>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                <span className="text-sm font-medium text-foreground">{formatar(u, i.atual, cx.moeda)}</span> de {formatar(u, i.meta, cx.moeda)}
              </span>
            </span>
            <Barra valor={i.atual ?? 0} max={Math.max(i.meta, i.atual ?? 0)} cor={TOM_FUNDO[tom]} marca={i.ritmo !== undefined ? i.meta * i.ritmo : undefined} />
            <span className={cn("text-xs", TOM_TEXTO[tom])}>
              {pct !== null ? `${pct}% da meta` : "sem dado"}
              {i.ritmo !== undefined && <span className="text-muted-foreground"> · a marca é o ritmo de hoje</span>}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

export function Ranking({ w, cx }: Props<"ranking">) {
  const max = Math.max(0, ...w.dados.itens.map((i) => i.valor ?? 0))
  const comMiniatura = w.dados.itens.some((i) => i.miniatura !== undefined)
  return (
    <ol className="flex flex-col divide-y divide-border/70 text-sm" aria-label={w.titulo}>
      {w.dados.itens.map((i, n) => (
        <li key={`${i.rotulo}-${n}`} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
          <span className="w-5 shrink-0 text-right text-xs font-medium text-muted-foreground tabular-nums">{n + 1}</span>
          {comMiniatura && <Miniatura src={i.miniatura} alt={i.rotulo} formato={i.formato} className="size-10" />}
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="flex items-baseline justify-between gap-3">
              <TalvezLink to={i.link} cx={cx} className="min-w-0 truncate font-medium">
                {i.rotulo}
              </TalvezLink>
              <span className="shrink-0 tabular-nums">{formatar(w.unidade, i.valor, cx.moeda)}</span>
            </span>
            {i.detalhe && <span className="truncate text-xs text-muted-foreground">{i.detalhe}</span>}
            <span className="flex items-center gap-2">
              <Barra valor={i.valor ?? 0} max={max} />
              <span className="w-24 shrink-0 text-right">
                <Variacao atual={i.valor} anterior={i.anterior} melhor={w.dados.melhor} comparacao={w.comparacao ? " " : undefined} />
              </span>
            </span>
          </span>
        </li>
      ))}
    </ol>
  )
}

export function Selo({ tom, texto }: { tom: Tom; texto: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-background/95 px-1.5 py-0.5 text-[11px] font-medium shadow-xs", TOM_TEXTO[tom])}>
      <span aria-hidden className={cn("size-1.5 rounded-full", TOM_FUNDO[tom])} />
      {texto}
    </span>
  )
}

function Metricas({ metricas, cx, colunas = 2 }: { metricas: MetricaDoCartao[]; cx: ContextoDoWidget; colunas?: 2 | 3 }) {
  return (
    <dl className={cn("grid gap-x-3 gap-y-1.5", colunas === 3 ? "grid-cols-3" : "grid-cols-2")}>
      {metricas.map((m) => (
        <div key={m.rotulo} className="flex min-w-0 flex-col">
          <dt className="truncate text-[11px] text-muted-foreground">{m.rotulo}</dt>
          <dd className="text-sm font-semibold tabular-nums">{formatar(m.unidade, m.valor, cx.moeda)}</dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * O cartão de um criativo: miniatura com o selo (e o aviso, como "Saturando" · PD-153), nome, detalhe, métricas e a
 * minilinha dos últimos dias. Sem o campo `miniatura` (um público, uma campanha · PD-151), o cartão não tem imagem e os
 * selos abrem o corpo.
 */
export function CartaoDoCriativo({ c, cx, grande = false }: { c: Criativo; cx: ContextoDoWidget; grande?: boolean }) {
  const semImagem = c.miniatura === undefined
  // O vídeo toca mudo ao passar o mouse, no app logado (direção visual de 20/10 › 3.5); no link público, a miniatura.
  const buscarVideo = useVideoDoCriativo()
  const video = c.formato === "video" && buscarVideo && !cx.somenteLeitura ? () => buscarVideo(c.id) : null
  const selos = (c.selo || c.alerta) && (
    <>
      {c.selo && <Selo tom={c.selo.tom} texto={c.selo.texto} />}
      {c.alerta && <Selo tom={c.alerta.tom} texto={c.alerta.texto} />}
    </>
  )
  const corpo = (
    <>
      {!semImagem && (
        <div className="relative">
          {/* A miniatura grande, sangrada no topo do cartão (4:5), com o selo por cima. */}
          <Miniatura src={c.miniatura} alt={c.nome} formato={c.formato} video={video} className="aspect-[4/5] w-full rounded-none" />
          {selos && <span className="pointer-events-none absolute top-1.5 left-1.5 flex flex-col items-start gap-1">{selos}</span>}
        </div>
      )}
      <div className="flex min-w-0 flex-col gap-2 p-2.5">
        {semImagem && selos && (
          <span className="flex flex-col items-start gap-1">
            {selos}
          </span>
        )}
        <div className="flex min-w-0 flex-col">
          <span className={cn("truncate font-medium", grande ? "text-sm" : "text-[13px]")} title={c.nome}>
            {c.nome}
          </span>
          {c.detalhe && <span className="truncate text-[11px] text-muted-foreground">{c.detalhe}</span>}
        </div>
        {c.metricas.length > 0 && <Metricas metricas={c.metricas} cx={cx} />}
        {c.sparkline && c.sparkline.length > 1 && <MiniLinha valores={c.sparkline} className="h-6" />}
      </div>
    </>
  )
  const classe = "group/criativo flex w-full min-w-0 flex-col overflow-hidden rounded-xl border bg-card text-left"
  if (c.link && !cx.somenteLeitura)
    return (
      <Link to={c.link} className={cn(classe, "transition-[box-shadow,border-color] duration-300 outline-none hover:border-foreground/20 hover:shadow-[var(--shadow-2)] focus-visible:ring-2 focus-visible:ring-ring")} data-slot="cartao-do-criativo">
        {corpo}
      </Link>
    )
  return (
    <div className={classe} data-slot="cartao-do-criativo">
      {corpo}
    </div>
  )
}

export function GradeCriativos({ w, cx }: Props<"grade_criativos">) {
  return (
    <ul className={cn("grid gap-3", cx.compacto ? "grid-cols-2 @md:grid-cols-3" : "grid-cols-2 @md:grid-cols-3 @3xl:grid-cols-4")} aria-label={w.titulo}>
      {w.dados.criativos.map((c) => (
        <li key={c.id} className="flex">
          <CartaoDoCriativo c={c} cx={cx} />
        </li>
      ))}
    </ul>
  )
}

export function CriativoUnico({ w, cx }: Props<"criativo">) {
  const c = w.dados
  const buscarVideo = useVideoDoCriativo()
  const video = c.formato === "video" && buscarVideo && !cx.somenteLeitura ? () => buscarVideo(c.id) : null
  return (
    <div className="group/criativo grid gap-4 @md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
      <div className="relative">
        <Miniatura src={c.miniatura} alt={c.nome} formato={c.formato} video={video} className="aspect-[4/5] w-full rounded-xl" />
        {c.selo && (
          <span className="absolute top-2 left-2">
            <Selo tom={c.selo.tom} texto={c.selo.texto} />
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-col">
          <TalvezLink to={c.link} cx={cx} className="font-medium">
            {c.nome}
          </TalvezLink>
          {c.detalhe && <span className="text-xs text-muted-foreground">{c.detalhe}</span>}
        </div>
        <Metricas metricas={c.metricas} cx={cx} colunas={3} />
        {c.sparkline && c.sparkline.length > 1 && <MiniLinha valores={c.sparkline} className="h-10" />}
      </div>
    </div>
  )
}

/** Lado a lado: o melhor valor de cada métrica fica em verde (pelo sentido dela). */
export function Comparacao({ w, cx }: Props<"comparacao">) {
  const itens = w.dados.itens
  const melhorDe = (rotulo: string): number | null => {
    const valores = itens.map((i) => i.metricas.find((m) => m.rotulo === rotulo))
    const sentido = valores.find((m) => m?.melhor)?.melhor ?? "maior"
    if (sentido === "neutro") return null
    const nums = valores.map((m) => m?.valor ?? null)
    const validos = nums.filter((v): v is number => v !== null)
    if (validos.length < 2) return null
    const alvo = sentido === "maior" ? Math.max(...validos) : Math.min(...validos)
    return nums.indexOf(alvo)
  }
  const rotulos = [...new Set(itens.flatMap((i) => i.metricas.map((m) => m.rotulo)))]
  return (
    <div className={cn("grid gap-3", itens.length === 2 ? "grid-cols-2" : itens.length === 3 ? "grid-cols-2 @2xl:grid-cols-3" : "grid-cols-2 @2xl:grid-cols-4")}>
      {itens.map((i, n) => (
        <div key={`${i.titulo}-${n}`} className="flex min-w-0 flex-col gap-2 rounded-lg border p-2.5">
          {i.miniatura !== undefined && <Miniatura src={i.miniatura} alt={i.titulo} formato={i.formato} className="aspect-square w-full" />}
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-medium" title={i.titulo}>
              {i.titulo}
            </span>
            {i.subtitulo && <span className="truncate text-[11px] text-muted-foreground">{i.subtitulo}</span>}
          </div>
          <dl className="flex flex-col gap-1">
            {rotulos.map((r) => {
              const m = i.metricas.find((x) => x.rotulo === r)
              const venceu = melhorDe(r) === n
              return (
                <div key={r} className="flex items-baseline justify-between gap-2 text-xs">
                  <dt className="truncate text-muted-foreground">{r}</dt>
                  <dd className={cn("shrink-0 font-semibold tabular-nums", venceu && "text-emerald-700")}>{formatar(m?.unidade, m?.valor ?? null, cx.moeda)}</dd>
                </div>
              )
            })}
          </dl>
        </div>
      ))}
    </div>
  )
}

/** Antes e depois: as duas barras de cada métrica (anterior em cinza, atual em azul) e a variação. */
export function AntesDepois({ w, cx }: Props<"antes_depois">) {
  return (
    <ul className="flex flex-col gap-4 text-sm" aria-label={w.titulo}>
      {w.dados.itens.map((i) => {
        const u = i.unidade ?? w.unidade
        const max = Math.max(i.antes ?? 0, i.depois ?? 0)
        const v = variacao(i.depois, i.antes, i.melhor)
        return (
          <li key={i.rotulo} className="flex flex-col gap-1.5">
            <span className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate font-medium">{i.rotulo}</span>
              {v && <span className={cn("shrink-0 text-xs font-medium tabular-nums", TOM_TEXTO[v.tom])}>{v.texto}</span>}
            </span>
            <span className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 text-xs">
              <span className="text-muted-foreground">{w.comparacao ? "Antes" : "Anterior"}</span>
              <Barra valor={i.antes ?? 0} max={max} cor="bg-[var(--chart-2)]" />
              <span className="text-right text-muted-foreground tabular-nums">{formatar(u, i.antes, cx.moeda)}</span>
              <span className="text-muted-foreground">Agora</span>
              <Barra valor={i.depois ?? 0} max={max} />
              <span className="text-right font-medium tabular-nums">{formatar(u, i.depois, cx.moeda)}</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/** Funil em barras centradas, da maior para a menor, com a taxa de passagem entre as etapas. */
export function Funil({ w, cx }: Props<"funil">) {
  const max = Math.max(...w.dados.etapas.map((e) => e.valor), 1)
  return (
    <ol className="flex flex-col gap-1.5 text-sm" aria-label={w.titulo}>
      {w.dados.etapas.map((e, i) => {
        const p = i > 0 ? passagem(w.dados.etapas[i - 1].valor, e.valor) : null
        return (
          <li key={e.rotulo} className="flex flex-col gap-1">
            {p !== null && <span className="text-center text-[11px] text-muted-foreground tabular-nums">↓ {formatar("pct", p)}</span>}
            <div className="flex items-center gap-3">
              <span className="w-28 shrink-0 truncate text-xs text-muted-foreground">{e.rotulo}</span>
              <div className="flex flex-1 justify-center">
                <div className="flex h-7 items-center justify-center rounded-md bg-primary/85 px-2 text-xs font-medium text-primary-foreground tabular-nums" style={{ width: `${Math.max(12, (100 * e.valor) / max)}%` }}>
                  {formatar(w.unidade ?? "int", e.valor, cx.moeda)}
                </div>
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/** Mapa de calor em grade: a intensidade do azul diz o tamanho do número; o número aparece na dica e no leitor de tela. */
export function MapaDeCalor({ w, cx }: Props<"mapa_de_calor">) {
  const todos = w.dados.valores.flat().filter((v): v is number => v !== null)
  const max = Math.max(...todos, 0)
  const min = Math.min(...todos, 0)
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-0.5 text-[11px]">
        <caption className="sr-only">{w.titulo}</caption>
        <thead>
          <tr>
            <th />
            {w.dados.colunas.map((c) => (
              <th key={c} scope="col" className="px-0.5 pb-1 text-center font-normal text-muted-foreground">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {w.dados.linhas.map((l, li) => (
            <tr key={l}>
              <th scope="row" className="pr-2 text-left font-normal whitespace-nowrap text-muted-foreground">
                {l}
              </th>
              {w.dados.colunas.map((c, ci) => {
                const v = w.dados.valores[li]?.[ci] ?? null
                const forca = v === null || max === min ? 0 : (v - min) / (max - min)
                return (
                  <td key={c} title={`${l}, ${c}: ${formatar(w.unidade, v, cx.moeda)}`} className="h-6 min-w-6 rounded-sm" style={{ background: v === null ? "var(--muted)" : `color-mix(in oklab, var(--chart-5) ${Math.round(8 + forca * 88)}%, transparent)` }}>
                    <span className="sr-only">{formatar(w.unidade, v, cx.moeda)}</span>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** A leitura da IA: o texto e os destaques. Uma atribuição de IA por bloco (PD-046): o rodapé diz "leitura da IA". */
export function LeituraIa({ w }: Props<"leitura_ia">) {
  return (
    <div className="flex flex-col gap-3 text-sm leading-relaxed">
      {w.dados.texto.split(/\n{2,}/).map((p) => (
        <p key={p.slice(0, 40)}>{p}</p>
      ))}
      {w.dados.destaques && w.dados.destaques.length > 0 && (
        <ul className="flex flex-col gap-1.5 border-l-2 border-primary/60 pl-3 text-[13px]">
          {w.dados.destaques.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Insights em cartões por cor (vermelho, amarelo, verde), com cara de clicável: todo insight leva a algum lugar. */
export function Insights({ w, cx }: Props<"insights">) {
  return (
    <ul className={cn("grid gap-2", cx.compacto ? "grid-cols-1" : "grid-cols-1 @2xl:grid-cols-2 @4xl:grid-cols-3")} aria-label={w.titulo}>
      {w.dados.itens.map((i, n) => {
        const corpo = (
          <>
            {w.dados.rotulos === false ? (
              <span className="sr-only">{TOM_NOME[i.tom]}: </span>
            ) : (
              <span className="flex items-center gap-1.5 text-[11px] font-medium">
                <span aria-hidden className={cn("size-1.5 rounded-full", TOM_FUNDO[i.tom])} />
                <span className={TOM_TEXTO[i.tom]}>{TOM_NOME[i.tom]}</span>
              </span>
            )}
            <span className="text-sm font-medium">{i.titulo}</span>
            {i.texto && <span className="text-xs text-muted-foreground">{i.texto}</span>}
            {i.link && !cx.somenteLeitura && (
              <span className="mt-auto flex items-center gap-1 pt-1 text-xs font-medium text-link">
                {i.acao ?? "Abrir"}
                <ArrowRight aria-hidden className="size-3" />
              </span>
            )}
          </>
        )
        const classe = cn("flex h-full flex-col gap-1 rounded-lg border border-l-4 bg-card p-3 text-left", TOM_BORDA[i.tom])
        return (
          <li key={`${i.titulo}-${n}`} className="flex">
            {i.link && !cx.somenteLeitura ? (
              <Link to={i.link} className={cn(classe, "w-full transition-colors outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring")}>
                {corpo}
              </Link>
            ) : (
              <div className={cn(classe, "w-full")}>{corpo}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export function Lista({ w, cx }: Props<"lista">) {
  return (
    <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 text-sm">
      {w.dados.itens.map((i) => (
        <div key={i.rotulo} className="contents">
          <dt className="truncate text-muted-foreground">{i.rotulo}</dt>
          <dd className="text-right font-medium tabular-nums">{typeof i.valor === "string" ? i.valor : formatar(i.unidade ?? w.unidade, i.valor, cx.moeda)}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Sparkline({ w, cx }: Props<"sparkline">) {
  const ultimo = [...w.dados.valores].reverse().find((v) => v !== null) ?? null
  return (
    <div className="flex items-end justify-between gap-4">
      <span className="font-display text-2xl leading-none font-semibold tabular-nums">{formatar(w.unidade, w.dados.valor ?? ultimo, cx.moeda)}</span>
      <MiniLinha valores={w.dados.valores} className="h-10 max-w-48" />
    </div>
  )
}
