import { Area, AreaChart, XAxis, YAxis } from "recharts"
import { Link } from "react-router"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { fmt } from "@/lib/format"
import { cn } from "@/lib/utils"
import { DIMENSION_LABEL, METRIC, divisao, funil, kpiOf, seriePoints, totalOf, widgetRows, type Widget } from "@/mocks/dashboards"

const tone = { good: "text-emerald-700", bad: "text-destructive", neutral: "text-muted-foreground" } as const
const SPAN: Record<Widget["largura"], string> = { 4: "lg:col-span-4", 6: "lg:col-span-6", 12: "lg:col-span-12" }
const pct = (n: number) => `${Math.round(n * 100)}%`

/** Barra proporcional (trilho muted, faixa primária): a mesma do painel do Início. */
function Barra({ valor, max, label }: { valor: number; max: number; label: string }) {
  return (
    <div role="img" aria-label={label} className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(2, Math.round((100 * valor) / (max || 1)))}%` }} />
    </div>
  )
}

const serieConfig = { valor: { label: "Acumulado", color: "var(--brand-cobalt)" } } satisfies ChartConfig

function Corpo({ w, readOnly }: { w: Widget; readOnly?: boolean }) {
  if (w.kind === "numeros") {
    const itens = [
      ...(w.kpis ?? []).map((id) => kpiOf(id)).filter((k) => !!k).map((k) => ({ label: k.label, value: k.value, delta: k.delta, tone: k.deltaTone })),
      ...(w.metricas ?? []).flatMap((m) => {
        const v = totalOf(m, w.plataforma)
        return v === null ? [] : [{ label: METRIC[m].label, value: METRIC[m].format(v), delta: undefined, tone: "neutral" as const }]
      }),
    ]
    return (
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {itens.map((i) => (
          <div key={i.label} className="flex flex-col gap-1">
            <dt className="text-xs text-muted-foreground">{i.label}</dt>
            <dd className="font-heading text-2xl leading-none font-semibold tracking-tight tabular-nums">{i.value}</dd>
            {i.delta && <dd className={cn("text-xs tabular-nums", tone[i.tone])}>{i.delta} vs período anterior</dd>}
          </div>
        ))}
      </dl>
    )
  }
  if (w.kind === "barras") {
    const rows = widgetRows(w)
    const max = Math.max(...rows.map((r) => r.values[w.metrica] ?? 0))
    return (
      <ol className="flex flex-col gap-3 text-sm">
        {rows.map((r) => {
          const v = r.values[w.metrica] ?? 0
          return (
            <li key={r.id} className="flex flex-col gap-1">
              <span className="flex items-baseline justify-between gap-3">
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="truncate">{r.to && !readOnly ? <Link to={r.to} className="underline-offset-2 hover:underline">{r.label}</Link> : r.label}</span>
                  {/* O anúncio se repete de nome entre conjuntos: a campanha diz qual é. */}
                  {r.sub && <span className="hidden truncate text-xs text-muted-foreground sm:inline">{r.sub}</span>}
                </span>
                <span className="shrink-0 tabular-nums">{METRIC[w.metrica].format(v)}</span>
              </span>
              <Barra valor={v} max={max} label={`${r.label}: ${METRIC[w.metrica].format(v)}`} />
            </li>
          )
        })}
      </ol>
    )
  }
  if (w.kind === "tabela") {
    const rows = widgetRows(w)
    return (
      <div className="-mx-(--card-spacing) overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-(--card-spacing)">{DIMENSION_LABEL[w.dimensao]}</TableHead>
              {w.metricas.map((m) => (
                <TableHead key={m} className="text-right last:pr-(--card-spacing)">
                  {METRIC[m].label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="max-w-72 pl-(--card-spacing)">
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">{r.to && !readOnly ? <Link to={r.to} className="underline-offset-2 hover:underline">{r.label}</Link> : r.label}</span>
                    {r.sub && <span className="truncate text-xs text-muted-foreground">{r.sub}</span>}
                  </span>
                </TableCell>
                {w.metricas.map((m) => (
                  <TableCell key={m} className="text-right tabular-nums last:pr-(--card-spacing)">
                    {r.values[m] === undefined ? "—" : METRIC[m].format(r.values[m])}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    )
  }
  if (w.kind === "serie") {
    const pts = seriePoints(w.serie)
    const ultimo = pts[pts.length - 1]?.valor ?? 0
    const brl = w.serie === "spend" || w.serie === "revenue"
    return (
      <div className="flex flex-col gap-2">
        <span className="font-heading text-2xl font-semibold tracking-tight tabular-nums">{brl ? fmt.brl(ultimo) : fmt.int(ultimo)}</span>
        <ChartContainer config={serieConfig} className="h-32 w-full">
          <AreaChart data={pts} margin={{ top: 4, right: 0, left: 0, bottom: 0 }} accessibilityLayer={false} title={`${w.nome} acumulado no mês`}>
            <XAxis dataKey="day" tickLine={false} axisLine={false} interval={5} fontSize={11} />
            <YAxis hide />
            <Area type="monotone" dataKey="valor" stroke="var(--color-valor)" strokeWidth={2} fill="var(--color-valor)" fillOpacity={0.12} dot={false} isAnimationActive={false} />
          </AreaChart>
        </ChartContainer>
      </div>
    )
  }
  if (w.kind === "divisao") {
    const d = divisao()
    const pago = d.pago.reduce((a, x) => a + x.valor, 0)
    const org = d.organico?.reduce((a, x) => a + x.valor, 0) ?? 0
    const total = pago + org
    return (
      <div className="flex flex-col gap-4 text-sm">
        <div className="flex flex-col gap-1.5">
          <span className="flex items-baseline justify-between gap-3">
            <span className="font-medium">Pago</span>
            <span className="tabular-nums">
              {fmt.int(pago)}
              {d.organico && <span className="text-muted-foreground"> · {pct(pago / total)}</span>}
            </span>
          </span>
          <Barra valor={pago} max={d.organico ? total : pago} label={`Pago: ${fmt.int(pago)}`} />
          <span className="text-xs text-muted-foreground">{d.pago.map((p) => `${p.canal} ${fmt.int(p.valor)}`).join(", ")}</span>
        </div>
        {d.organico ? (
          <div className="flex flex-col gap-1.5">
            <span className="flex items-baseline justify-between gap-3">
              <span className="font-medium">Orgânico</span>
              <span className="tabular-nums">
                {fmt.int(org)} <span className="text-muted-foreground">· {pct(org / total)}</span>
              </span>
            </span>
            <Barra valor={org} max={total} label={`Orgânico: ${fmt.int(org)}`} />
            <span className="text-xs text-muted-foreground">{d.organico.map((o) => `${o.canal} ${fmt.int(o.valor)}`).join(", ")}</span>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Orgânico não medido: contatos por WhatsApp e ligação não viram evento no GA4.</p>
        )}
      </div>
    )
  }
  const etapas = funil(w.origem)
  if (!etapas) return <p className="rounded-xl border border-dashed border-brand-slate/60 px-3 py-4 text-sm text-muted-foreground">Precisa de {w.origem === "crm" ? "CRM" : "loja"} (adicional).</p>
  return (
    <ol className="flex flex-col gap-3 text-sm">
      {etapas.map((e, i) => (
        <li key={e.nome} className="flex flex-col gap-1">
          <span className="flex items-baseline justify-between gap-3">
            <span>{e.nome}</span>
            <span className="tabular-nums">
              {fmt.int(e.valor)}
              {i > 0 && <span className="text-muted-foreground"> · {pct(e.valor / etapas[i - 1].valor)} da etapa anterior</span>}
            </span>
          </span>
          <Barra valor={e.valor} max={etapas[0].valor} label={`${e.nome}: ${fmt.int(e.valor)}`} />
        </li>
      ))}
    </ol>
  )
}

/** Uma peça do dashboard (contrato 16.1): título, o corpo e a fonte embaixo. */
export function WidgetCard({ w, readOnly }: { w: Widget; readOnly?: boolean }) {
  return (
    <Card className={cn("min-w-0 gap-4", SPAN[w.largura])}>
      <CardHeader>
        <CardTitle className="text-base font-semibold">{w.titulo}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Corpo w={w} readOnly={readOnly} />
        <p className="text-xs text-muted-foreground">{w.fonte}</p>
      </CardContent>
    </Card>
  )
}

/** Grade de 12 colunas com as peças. */
export function WidgetGrid({ widgets, readOnly }: { widgets: Widget[]; /** Página compartilhada: sem links para dentro da plataforma. */ readOnly?: boolean }) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {widgets.map((w, i) => (
        <WidgetCard key={`${w.kind}-${i}`} w={w} readOnly={readOnly} />
      ))}
    </div>
  )
}
