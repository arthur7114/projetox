import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts"
import { KpiStrip } from "@/components/domain/kpi-strip"
import { Panel } from "@/components/domain/panel"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { CommerceNoStore } from "@/features/commerce/commerce-screen"
import { CommerceHeader } from "@/features/commerce/components/commerce-header"
import { fmt } from "@/lib/format"
import { customers, type Customers } from "@/mocks/commerce"
import { activeCompany } from "@/mocks/companies"

const pct = (n: number) => `${Math.round(n * 100)}%`
const config = { base: { label: "Clientes", color: "var(--brand-cobalt)" } } satisfies ChartConfig

// 03 E-commerce › Clientes (screen-contracts.md › 03 · PD-075 · Q69 A): a base de clientes da loja pelos pedidos por
// cliente, com os cinco grupos de RFV (recência, frequência e valor).
export function CustomersTabScreen() {
  return activeCompany.hasStore && customers ? <Clientes c={customers} /> : <CommerceNoStore />
}

/** Barra proporcional (trilho muted, faixa primária), a mesma do painel do Início. */
function Barra({ valor, label }: { valor: number; label: string }) {
  return (
    <div role="img" aria-label={label} className="h-1.5 w-full min-w-16 overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(2, Math.round(valor * 100))}%` }} />
    </div>
  )
}

function Clientes({ c }: { c: Customers }) {
  const seg = (id: string) => c.segmentos.find((s) => s.id === id)!
  const campeoes = seg("campeoes")
  const parou = seg("em-risco").clientes + seg("parados").clientes
  useAskScreenContext("E-commerce › Clientes", [
    `Base: ${fmt.int(c.base)} clientes com compra em 12 meses (${c.baseDelta} no mês)`,
    `Novos no mês: ${fmt.int(c.novosMes)} · recompra ${c.recompra}%`,
    ...c.segmentos.map((s) => `${s.nome}: ${fmt.int(s.clientes)} clientes, ${pct(s.receita)} da receita`),
  ])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <CommerceHeader sources={["shopify"]} />
      <KpiStrip
        goalsTo={false}
        items={[
          { id: "base", label: "Clientes na base", value: fmt.int(c.base), delta: c.baseDelta, deltaTone: "good" },
          { id: "novos", label: "Novos no mês", value: fmt.int(c.novosMes), delta: c.novosDelta, deltaTone: "good" },
          { id: "recompra", label: "Taxa de recompra", value: `${c.recompra}%`, delta: c.recompraDelta, deltaTone: "good" },
          { id: "intervalo", label: "Tempo entre compras", value: `${c.entreCompras} dias`, delta: "—", deltaTone: "neutral" },
        ]}
        note={{ text: "Base = quem comprou nos últimos 12 meses. Recompra = quem comprou duas vezes ou mais." }}
      />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        <Panel title="Crescimento da base" titleId="crescimento" meta="Clientes com compra em 12 meses, no fim de cada mês" className="lg:col-span-5">
          <ChartContainer config={config} className="h-48 w-full">
            <BarChart data={c.historico} margin={{ top: 20, right: 0, left: 0, bottom: 0 }} accessibilityLayer title="Clientes na base de abril a setembro">
              <XAxis dataKey="mes" tickLine={false} axisLine={false} fontSize={12} />
              <YAxis hide domain={[0, "dataMax"]} />
              <Bar dataKey="base" fill="var(--color-base)" radius={4} isAnimationActive={false}>
                <LabelList dataKey="base" position="top" fontSize={11} formatter={(v: unknown) => fmt.int(Number(v))} className="fill-muted-foreground" />
              </Bar>
            </BarChart>
          </ChartContainer>
        </Panel>

        <Panel
          title="Quem compra mais e quem parou"
          titleId="rfv"
          meta="Recência, frequência e valor"
          className="lg:col-span-7"
          contentClassName="flex flex-col gap-3"
        >
          <p className="text-sm">
            Os Campeões são {pct(campeoes.clientes / c.base)} da base e trazem {pct(campeoes.receita)} da receita. {fmt.int(parou)} clientes ({pct(parou / c.base)}) estão em risco ou parados.
          </p>
          <div className="-mx-(--card-spacing) overflow-x-auto">
            <Table aria-label="Grupos de clientes" className="text-sm">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead scope="col" className="h-9 pl-(--card-spacing) text-xs">Grupo</TableHead>
                  <TableHead scope="col" className="h-9 text-right text-xs">Clientes</TableHead>
                  <TableHead scope="col" className="h-9 text-xs">Receita em 12 meses</TableHead>
                  <TableHead scope="col" className="h-9 pr-(--card-spacing) text-right text-xs">Ticket médio</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {c.segmentos.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="max-w-64 pl-(--card-spacing)">
                      <span className="flex min-w-0 flex-col">
                        <span className="font-medium">{s.nome}</span>
                        <span className="text-xs whitespace-normal text-muted-foreground">{s.regra}</span>
                      </span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmt.int(s.clientes)} <span className="text-xs text-muted-foreground">{pct(s.clientes / c.base)}</span>
                    </TableCell>
                    <TableCell className="min-w-32">
                      <span className="flex items-center gap-2">
                        <Barra valor={s.receita} label={`${s.nome}: ${pct(s.receita)} da receita`} />
                        <span className="w-9 shrink-0 text-right tabular-nums">{pct(s.receita)}</span>
                      </span>
                    </TableCell>
                    <TableCell className="pr-(--card-spacing) text-right tabular-nums">{fmt.brl(s.ticket)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="text-xs text-muted-foreground">Pelos pedidos por cliente da Shopify.</p>
        </Panel>
      </div>
    </div>
  )
}
