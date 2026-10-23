import { NumeroQueRola } from "@/components/movimento/numero-que-rola"
import { BarrasDaMarca } from "@/components/movimento/sinal-de-trabalho"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { MarcaDoTom, TagDeVariacao } from "@/components/widgets/tom"
import { WidgetCartao } from "@/components/widgets/widget"
import { widgetDaPeca } from "@/features/dashboards/widgets-das-pecas"
import { ReportChart } from "@/features/reports/components/report-chart"
import type { Bloco, CorpoDoRelatorio, Kpi } from "@/lib/conta/relatorios"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

const TOM: Record<NonNullable<Kpi["tom"]>, string> = { bom: "text-good", ruim: "text-bad", neutro: "text-muted-foreground" }

/** As colunas da faixa de indicadores pelo número de indicadores: quatro numa linha, nunca um sozinho embaixo. */
const COLUNAS: Record<number, string> = { 1: "sm:grid-cols-1", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-4", 5: "sm:grid-cols-3 lg:grid-cols-5" }
/** A hairline entre os indicadores só quando eles cabem numa linha (com cinco, a partir de `lg`, na coluna de 880 px). */
const ENTRE = (n: number) => (n <= 4 ? "sm:border-l sm:first:border-l-0" : n === 5 ? "lg:border-l lg:first:border-l-0" : "")

/**
 * A nota do indicador (direção visual › 3.3): com a variação, a tag do tom com a seta e a comparação ao lado; com a meta,
 * a marca do tom (✓ ✕ −) e a palavra; sem tom, o texto de apoio.
 */
function NotaDoKpi({ k }: { k: Kpi }) {
  if (!k.nota) return null
  if (k.variacao && k.nota.startsWith(k.variacao)) return <TagDeVariacao texto={k.variacao} tom={k.tom ?? "neutro"} comparacao={k.nota.slice(k.variacao.length).trim()} />
  if (k.tom)
    return (
      <span className={cn("flex items-start gap-1 text-xs/4", TOM[k.tom])}>
        <MarcaDoTom tom={k.tom} className="mt-0.5" />
        {k.nota}
      </span>
    )
  return <span className="text-xs/4 text-muted-foreground">{k.nota}</span>
}

/** A severidade que o achado traz no fim da frase vira a marca do tom: alta é ruim, média é atenção. */
const tomDaLinha = (texto: string) => (/severidade alta/i.test(texto) ? "ruim" : /severidade m[ée]dia/i.test(texto) ? "atencao" : null)

/** Uma lista do relatório como linhas com hairline (o que mudou, o que pede ação, recomendações), numerada quando é ordem. */
function Linhas({ b }: { b: Extract<Bloco, { tipo: "lista" }> }) {
  if (b.vazio) return <p className="text-sm text-muted-foreground">{b.itens[0]}</p>
  const numerada = b.secao === "proximas_acoes"
  const Lista = numerada ? "ol" : "ul"
  return (
    <Lista className="flex flex-col divide-y divide-border/70 border-b border-border/70">
      {b.itens.map((i, n) => {
        const tom = b.secao === "precisa_de_acao" ? tomDaLinha(i) : null
        return (
          <li key={i} className="flex gap-3 py-2.5 text-sm/6 text-pretty">
            {numerada ? (
              <span className="w-4 shrink-0 font-medium text-muted-foreground tabular-nums">{n + 1}</span>
            ) : tom ? (
              <span className="flex h-6 w-4 shrink-0 items-center">
                <MarcaDoTom tom={tom} />
              </span>
            ) : null}
            <span className="min-w-0">{i}</span>
          </li>
        )
      })}
    </Lista>
  )
}

/**
 * O texto do documento (PD-211): o fixo como a pessoa escreveu; o da IA com a autoria uma vez e a instrução em nota; em
 * destaque, na caixa do topo (como a leitura para quem lê). Sem texto neste envio (a IA não estava ligada ou não
 * respondeu), o aviso com a instrução: o bloco volta no próximo envio.
 */
function TextoDoBloco({ b }: { b: Extract<Bloco, { tipo: "texto" }> }) {
  const daIa = !!b.instrucao
  if (b.semTexto)
    return (
      <p className="rounded-lg border border-dashed border-brand-slate/60 px-4 py-3 text-sm text-ink-2">
        A IA não escreveu este texto neste envio. Pedido: “{b.instrucao}”.
      </p>
    )
  return (
    <div className={cn("flex flex-col gap-2", b.destaque && "rounded-xl bg-primary-subtle px-5 py-4 ring-1 ring-primary/10 sm:px-6 sm:py-5")} data-slot="texto-do-relatorio">
      {daIa && (
        <span className="flex items-center gap-1.5 text-xs/4 font-medium text-ink-2">
          <BarrasDaMarca modo="pronto" className="size-3.5" />
          Escrito pela IA
        </span>
      )}
      {b.texto.split(/\n{2,}/).map((p, i) => (
        <p key={i} className="max-w-[68ch] text-[15px]/[25px] whitespace-pre-line text-pretty">
          {p}
        </p>
      ))}
    </div>
  )
}

/**
 * O corpo do relatório como ficou gravado na execução (PD-092): cada seção escolhida é um bloco (evidência, indicadores
 * com o gráfico do mês, lista ou tabela), na ordem fixa das seções, com os gráficos de cada bloco na biblioteca de
 * widgets (PD-148: os números com a variação, a meta em cascata e progresso, a comparação com o período anterior). Com
 * leitor (PD-147), a leitura para quem lê abre o relatório. A tela não recalcula nada: abrir uma execução antiga
 * mostra os números daquele dia.
 *
 * Lido como documento executivo (passada visual PD-162 · ciclo de referências de 21/10): a leitura da IA em destaque,
 * com o autor no topo (affectUI › resposta com fontes); o resumo executivo como texto corrido, sem rótulo em caixa alta
 * (TypeUI › rótulo e dado); os indicadores numa faixa sem indicador órfão, com a tag do tom; o que mudou primeiro em
 * frases, depois os gráficos (affectUI › o que mudou); listas em linhas com hairline e a tabela densa (Mercury).
 */
export function CorpoDoRelatorioView({ corpo }: { corpo: CorpoDoRelatorio }) {
  const cx = { moeda: corpo.moeda ?? "BRL", somenteLeitura: false, compacto: true }
  return (
    <div className="flex flex-col gap-10" data-slot="report-view">
      {corpo.aviso && <p className="-mb-6 rounded-lg bg-muted/60 px-3 py-2 text-xs text-ink-2">{corpo.aviso}</p>}
      {corpo.blocos.map((b, n) => {
        // Os blocos do documento (PD-211): o título, o texto e a peça de dado, na ordem que a pessoa montou.
        if (b.tipo === "titulo")
          return (
            <h2 key={`titulo-${n}`} className="-mb-4 font-display text-xl/7 font-semibold text-balance">
              {b.titulo}
            </h2>
          )
        if (b.tipo === "texto") return <TextoDoBloco key={`texto-${n}`} b={b} />
        if (b.tipo === "peca") {
          const w = widgetDaPeca(b.peca, b.dados, { comparacao: corpo.comparacao ? `vs ${corpo.comparacao.rotulo}` : null, somenteLeitura: true, ate: corpo.dadoAte, moeda: cx.moeda })
          return w ? (
            <WidgetCartao key={`peca-${n}`} w={{ ...w, largura: 12 }} cx={cx} />
          ) : (
            <section key={`peca-${n}`} className="flex flex-col gap-2">
              <h3 className={TIPO.secao}>{b.titulo}</h3>
              <p className="text-sm text-muted-foreground">Nenhum dado no período.</p>
            </section>
          )
        }
        const widgets =
          b.widgets && b.widgets.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {b.widgets.map((w, i) => (
                <WidgetCartao
                  key={`${w.tipo}-${i}`}
                  w={w}
                  cx={cx}
                  className={cn(
                    // Na coluna do documento, um widget por linha: meia largura deixava o lado direito vazio.
                    "sm:col-span-2",
                    // Antes e depois na largura toda: as métricas em três colunas, como total e partes (affectUI).
                    w.tipo === "antes_depois" && "sm:[&_ul]:grid sm:[&_ul]:grid-cols-3 sm:[&_ul]:gap-x-8 sm:[&_ul]:gap-y-5"
                  )}
                />
              ))}
            </div>
          ) : null
        return (
          <section key={`${b.secao}-${n}`} aria-labelledby={`bloco-${b.secao}-${n}`} className="flex flex-col gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b border-border/70 pb-2">
              <h3 id={`bloco-${b.secao}-${n}`} className={TIPO.secao}>
                {b.titulo}
              </h3>
              {b.tipo === "kpis" && b.subtitulo && <span className="text-xs text-muted-foreground">{b.subtitulo}</span>}
            </div>
            {b.tipo === "leitura" && (
              // A leitura da IA em destaque: o autor no topo, uma vez (uma atribuição de IA por bloco · PD-046), o texto em
              // 16/26 e os destaques em linhas.
              <div className="flex flex-col gap-3 rounded-xl bg-primary-subtle px-5 py-4 ring-1 ring-primary/10 sm:px-6 sm:py-5">
                <span className="flex items-center gap-1.5 text-xs/4 font-medium text-ink-2">
                  <BarrasDaMarca modo="pronto" className="size-3.5" />
                  Leitura da IA
                </span>
                <p className="max-w-[68ch] text-base/[26px] text-pretty">{b.texto}</p>
                {b.destaques.length > 0 && (
                  <ul className="flex flex-col gap-1.5 text-sm/5 text-ink-2">
                    {b.destaques.map((d) => (
                      <li key={d} className="flex gap-2">
                        <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-primary" />
                        {d}
                      </li>
                    ))}
                  </ul>
                )}
                {corpo.leitor?.objetivo && <p className="border-t border-primary/10 pt-3 text-xs/4 text-ink-2">O que transmitir: {corpo.leitor.objetivo}</p>}
              </div>
            )}
            {b.tipo !== "lista" && widgets}
            {b.tipo === "evidencia" && (
              // O padrão de evidência (PD-016) como texto de documento: o dado em destaque, sem rótulo (o dado se explica);
              // a interpretação e a recomendação com o prefixo em minúscula, como no espaço compacto.
              <div className="flex max-w-[72ch] flex-col gap-1.5">
                <p className="text-[15px]/6 font-medium text-pretty">{b.dado}</p>
                {b.interpretacao && (
                  <p className="text-sm/6 text-ink-2">
                    <span className="font-medium text-muted-foreground">interpretação:</span> {b.interpretacao}
                  </p>
                )}
                {b.recomendacao && (
                  <p className="text-sm/6 text-ink-2">
                    <span className="font-medium text-muted-foreground">recomendação:</span> {b.recomendacao}
                  </p>
                )}
              </div>
            )}
            {b.tipo === "kpis" && (
              <>
                {/* A faixa de indicadores: um poço muted (nada de cartão dentro do cartão), os números rolando na abertura. */}
                <dl className={cn("grid grid-cols-2 overflow-hidden rounded-lg bg-muted/50", COLUNAS[b.kpis.length] ?? "sm:grid-cols-3")}>
                  {b.kpis.map((k) => (
                    <div key={k.rotulo} className={cn("flex min-w-0 flex-col gap-1.5 border-border/70 px-4 py-3.5", ENTRE(b.kpis.length))}>
                      <dt className="truncate text-[13px]/[18px] font-medium text-muted-foreground">{k.rotulo}</dt>
                      <dd>
                        {/* Centavos menores só no dinheiro (como a Mercury); em taxa a casa decimal é o dado. */}
                        <NumeroQueRola valor={k.valor} className={TIPO.kpiFaixa} decimaisMenores={k.valor.includes("R$")} />
                      </dd>
                      {/* O tom é o da meta (no ritmo, abaixo) ou o da variação contra o período anterior. */}
                      {k.nota && (
                        <dd>
                          <NotaDoKpi k={k} />
                        </dd>
                      )}
                    </div>
                  ))}
                </dl>
                {/* Na moeda da conta, como os indicadores (retrato antigo sem a moeda: reais). */}
                {b.grafico && <ReportChart grafico={b.grafico} moeda={corpo.moeda} />}
              </>
            )}
            {b.tipo === "lista" && (
              <>
                {/* O que mudou: as frases primeiro (o número antes do adjetivo), depois os gráficos que as mostram. */}
                <Linhas b={b} />
                {widgets}
              </>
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
        )
      })}
      <p className="text-[11px]/[14px] text-muted-foreground">fontes: {corpo.fontes}</p>
    </div>
  )
}
