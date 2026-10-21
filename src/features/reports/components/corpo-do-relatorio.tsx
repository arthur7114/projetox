import { EvidenceLine } from "@/components/domain/evidence-line"
import { NumeroQueRola } from "@/components/movimento/numero-que-rola"
import { BarrasDaMarca } from "@/components/movimento/sinal-de-trabalho"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { WidgetCartao } from "@/components/widgets/widget"
import { ReportChart } from "@/features/reports/components/report-chart"
import type { CorpoDoRelatorio, Kpi } from "@/lib/conta/relatorios"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

const TOM: Record<NonNullable<Kpi["tom"]>, string> = { bom: "text-good", ruim: "text-bad", neutro: "text-muted-foreground" }

/**
 * O corpo do relatório como ficou gravado na execução (PD-092): cada seção escolhida é um bloco (evidência, indicadores
 * com o gráfico do mês, lista ou tabela), na ordem fixa das seções, com os gráficos de cada bloco na biblioteca de
 * widgets (PD-148: os números com a variação, a meta em cascata e progresso, a comparação com o período anterior). Com
 * leitor (PD-147), a leitura para quem lê abre o relatório. A tela não recalcula nada: abrir uma execução antiga
 * mostra os números daquele dia.
 *
 * Passada visual (PD-162 · PD-163): lido como documento. A leitura no topo em 15 px, os indicadores numa faixa com os
 * números em Poppins que rolam ao abrir, o gráfico do mês que se desenha e a tabela densa com o cabeçalho em muted.
 */
export function CorpoDoRelatorioView({ corpo }: { corpo: CorpoDoRelatorio }) {
  const cx = { moeda: corpo.moeda ?? "BRL", somenteLeitura: false, compacto: true }
  return (
    <div className="flex flex-col gap-8" data-slot="report-view">
      {corpo.leitor && (
        <p className="-mb-4 text-[13px]/[18px] text-ink-2">
          Para {corpo.leitor.publico}
          {corpo.leitor.objetivo ? `: ${corpo.leitor.objetivo}` : ""}
        </p>
      )}
      {corpo.aviso && <p className="-mb-4 rounded-lg bg-muted/60 px-3 py-2 text-xs text-ink-2">{corpo.aviso}</p>}
      {corpo.blocos.map((b) => (
        <section key={b.secao} aria-labelledby={`bloco-${b.secao}`} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 border-b border-border/70 pb-2">
            <h3 id={`bloco-${b.secao}`} className={TIPO.secao}>
              {b.titulo}
            </h3>
            {b.tipo === "kpis" && b.subtitulo && <span className="text-xs text-muted-foreground">{b.subtitulo}</span>}
          </div>
          {b.tipo === "leitura" && (
            <div className="flex flex-col gap-3 rounded-lg bg-muted/60 px-4 py-3.5">
              <p className="max-w-[68ch] text-[15px]/6 text-pretty">{b.texto}</p>
              {b.destaques.length > 0 && (
                <ul className="flex flex-col gap-1.5 text-[13px]/[18px] text-ink-2">
                  {b.destaques.map((d) => (
                    <li key={d} className="flex gap-2">
                      <span aria-hidden className="mt-[7px] size-1 shrink-0 rounded-full bg-ink-2" />
                      {d}
                    </li>
                  ))}
                </ul>
              )}
              <span className="flex items-center gap-1.5 text-[11px]/[14px] text-muted-foreground">
                <BarrasDaMarca modo="pronto" className="size-3" />
                leitura da IA para quem lê
              </span>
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
              {/* A faixa de indicadores: um poço muted (nada de cartão dentro do cartão), os números rolando na abertura. */}
              <dl className="grid grid-cols-2 overflow-hidden rounded-lg bg-muted/50 sm:grid-cols-3">
                {b.kpis.map((k) => (
                  <div key={k.rotulo} className="flex min-w-0 flex-col gap-1 px-4 py-3">
                    <dt className="truncate text-[13px]/[18px] font-medium text-muted-foreground">{k.rotulo}</dt>
                    <dd>
                      {/* Centavos menores só no dinheiro (como a Mercury); em taxa a casa decimal é o dado. */}
                      <NumeroQueRola valor={k.valor} className={TIPO.kpiFaixa} decimaisMenores={k.valor.includes("R$")} />
                    </dd>
                    {/* O tom é o da meta (no ritmo, abaixo) ou o da variação contra o período anterior. */}
                    {k.nota && <dd className={cn("text-xs", k.tom ? TOM[k.tom] : "text-muted-foreground")}>{k.nota}</dd>}
                  </div>
                ))}
              </dl>
              {/* Na moeda da conta, como os indicadores (retrato antigo sem a moeda: reais). */}
              {b.grafico && <ReportChart grafico={b.grafico} moeda={corpo.moeda} />}
            </>
          )}
          {b.tipo === "lista" && (
            <ul className={cn("flex flex-col gap-1.5 text-sm", b.vazio ? "text-muted-foreground" : "text-ink-2")}>
              {b.itens.map((i) => (
                <li key={i} className="flex gap-2">
                  {!b.vazio && <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-ink-2" />}
                  {i}
                </li>
              ))}
            </ul>
          )}
          {b.tipo === "tabela" && (
            <div className="overflow-x-auto rounded-lg border border-border/70">
              <Table className="text-[13px]">
                <TableHeader className="bg-muted/60">
                  <TableRow className="hover:bg-transparent">
                    {b.colunas.map((c, i) => (
                      <TableHead key={c} className={cn("h-8 px-3 text-xs font-medium whitespace-nowrap text-muted-foreground", i > 0 && "text-right")}>
                        {c}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {b.linhas.map((l, n) => (
                    <TableRow key={`${l[0]}-${n}`} className="h-9">
                      {l.map((v, i) => (
                        <TableCell key={i} className={cn("px-3 py-1.5", i > 0 ? "text-right whitespace-nowrap text-ink-2 tabular-nums" : "max-w-64 truncate font-medium")} title={i === 0 ? v : undefined}>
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
      <p className="text-[11px]/[14px] text-muted-foreground">fontes: {corpo.fontes}</p>
    </div>
  )
}
