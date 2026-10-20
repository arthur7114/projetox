import { EvidenceLine } from "@/components/domain/evidence-line"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { WidgetCartao } from "@/components/widgets/widget"
import { ReportChart } from "@/features/reports/components/report-chart"
import type { CorpoDoRelatorio, Kpi } from "@/lib/conta/relatorios"
import { cn } from "@/lib/utils"

const TOM: Record<NonNullable<Kpi["tom"]>, string> = { bom: "text-emerald-700", ruim: "text-destructive", neutro: "text-muted-foreground" }

/**
 * O corpo do relatório como ficou gravado na execução (PD-092): cada seção escolhida é um bloco (evidência, indicadores
 * com o gráfico do mês, lista ou tabela), na ordem fixa das seções, com os gráficos de cada bloco na biblioteca de
 * widgets (PD-148: os números com a variação, a meta em cascata e progresso, a comparação com o período anterior). Com
 * leitor (PD-147), a leitura para quem lê abre o relatório. A tela não recalcula nada: abrir uma execução antiga
 * mostra os números daquele dia.
 */
export function CorpoDoRelatorioView({ corpo }: { corpo: CorpoDoRelatorio }) {
  const cx = { moeda: corpo.moeda ?? "BRL", somenteLeitura: false, compacto: true }
  return (
    <div className="flex flex-col gap-5" data-slot="report-view">
      {corpo.leitor && (
        <p className="text-xs text-muted-foreground">
          Para {corpo.leitor.publico}
          {corpo.leitor.objetivo ? `: ${corpo.leitor.objetivo}` : ""}
        </p>
      )}
      {corpo.aviso && <p className="rounded-md bg-muted/60 px-3 py-2 text-xs text-foreground/80">{corpo.aviso}</p>}
      {corpo.blocos.map((b) => (
        <section key={b.secao} aria-labelledby={`bloco-${b.secao}`} className="flex flex-col gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h3 id={`bloco-${b.secao}`} className="font-heading text-sm font-semibold tracking-tight">
              {b.titulo}
            </h3>
            {b.tipo === "kpis" && b.subtitulo && <span className="text-xs text-muted-foreground">{b.subtitulo}</span>}
          </div>
          {b.tipo === "leitura" && (
            <div className="flex flex-col gap-2 rounded-lg bg-muted/60 px-3 py-2.5">
              <p className="text-sm text-pretty">{b.texto}</p>
              {b.destaques.length > 0 && (
                <ul className="flex flex-col gap-1 text-xs text-foreground/85">
                  {b.destaques.map((d) => (
                    <li key={d} className="flex gap-2">
                      <span aria-hidden className="mt-1.5 size-1 shrink-0 rounded-full bg-muted-foreground" />
                      {d}
                    </li>
                  ))}
                </ul>
              )}
              <span className="text-[11px] text-muted-foreground">leitura da IA para quem lê</span>
            </div>
          )}
          {b.widgets && b.widgets.length > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {b.widgets.map((w, i) => (
                <WidgetCartao key={`${w.tipo}-${i}`} w={w} cx={cx} className={cn((b.widgets!.length === 1 || w.tipo === "numeros" || w.tipo === "linha" || w.tipo === "grade_criativos") && "sm:col-span-2")} />
              ))}
            </div>
          )}
          {b.tipo === "evidencia" && (
            <div className="flex flex-col gap-1.5">
              <EvidenceLine layer="dado" strong>
                {b.dado}
              </EvidenceLine>
              {b.interpretacao && <EvidenceLine layer="interpretacao">{b.interpretacao}</EvidenceLine>}
              {b.recomendacao && <EvidenceLine layer="recomendacao">{b.recomendacao}</EvidenceLine>}
            </div>
          )}
          {b.tipo === "kpis" && (
            <>
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                {b.kpis.map((k) => (
                  <div key={k.rotulo} className="flex min-w-0 flex-col">
                    <span className="text-xs text-muted-foreground">{k.rotulo}</span>
                    <span className="font-display text-lg font-semibold tabular-nums">{k.valor}</span>
                    {/* O tom é o da meta (no ritmo, abaixo) ou o da variação contra o período anterior. */}
                    {k.nota && <span className={cn("text-xs", k.tom ? TOM[k.tom] : "text-muted-foreground")}>{k.nota}</span>}
                  </div>
                ))}
              </div>
              {/* Na moeda da conta, como os indicadores (retrato antigo sem a moeda: reais). */}
              {b.grafico && <ReportChart grafico={b.grafico} moeda={corpo.moeda} />}
            </>
          )}
          {b.tipo === "lista" && (
            <ul className={cn("flex flex-col gap-1", b.vazio ? "text-muted-foreground" : "text-foreground/85")}>
              {b.itens.map((i) => (
                <li key={i} className="flex gap-2">
                  {!b.vazio && <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-muted-foreground" />}
                  {i}
                </li>
              ))}
            </ul>
          )}
          {b.tipo === "tabela" && (
            <div className="overflow-x-auto rounded-md border">
              <Table className="text-xs">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    {b.colunas.map((c, i) => (
                      <TableHead key={c} className={cn("h-8 px-2 text-[11px] whitespace-nowrap", i > 0 && "text-right")}>
                        {c}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {b.linhas.map((l, n) => (
                    <TableRow key={`${l[0]}-${n}`}>
                      {l.map((v, i) => (
                        <TableCell key={i} className={cn("px-2 py-1.5", i > 0 ? "text-right whitespace-nowrap tabular-nums" : "max-w-64 truncate")} title={i === 0 ? v : undefined}>
                          {v}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </section>
      ))}
      <p className="text-[11px] text-muted-foreground">fontes: {corpo.fontes}</p>
    </div>
  )
}
