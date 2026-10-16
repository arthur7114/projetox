import { Check } from "lucide-react"
import { Fragment, useState } from "react"
import { Link } from "react-router"
import { Area, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts"

import { KpiCell } from "@/components/domain/kpi-cell"
import { Panel } from "@/components/domain/panel"
import { FaixaBeta } from "@/components/domain/soon-area"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { consultas, evolucao, IAS, MARCAS, posicao, recomendacoes, sitesCitados, trecho, VOCE, type Consulta, type Ia } from "@/mocks/beta/geo"

const TODAS = "Todas as IAs"
const pct = (v: number) => `${Math.round(v)}%`

// 17 Monitor de GEO em Beta (PD-065 · PD-087, exceção): onde a marca aparece quando alguém pergunta a uma IA, com dados
// de exemplo (`mocks/beta/geo.ts`) e a faixa no topo dizendo isso. Marca fictícia ("Sua marca"), concorrentes "Marca
// A/B/C" e sites ".exemplo": nada da empresa aberta. GEO é a sigla do mercado (exceção da PD-023). Dado de exemplo não
// vai para a IA de verdade: a recomendação não segue para o Marketing OS (o agente leria uma marca fictícia e cobraria a
// entrega); o painel aponta o Planejador de conteúdo, que trabalha com os dados da empresa.
export function GeoScreen() {
  const respostas = consultas.flatMap((c) => IAS.map((ia) => c.resultados[ia]))
  const comVoce = respostas.filter((r) => posicao(r) !== null)
  const posicoes = comVoce.map((r) => posicao(r)!)
  const mediaDaPosicao = posicoes.length ? posicoes.reduce((a, b) => a + b, 0) / posicoes.length : null
  const mencoes = respostas.flatMap((r) => r.marcas)
  const suas = mencoes.filter((m) => m === VOCE).length
  const sites = sitesCitados()
  const presenca = (100 * comVoce.length) / respostas.length
  useAskScreenContext("Monitor de GEO", ["Área em Beta com dados de exemplo; nada nela é da empresa aberta"])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-semibold">Monitor de GEO</h1>
        <p className="text-sm text-muted-foreground">
          {consultas.length} consultas em {IAS.length} IAs · {VOCE} e {MARCAS.length - 1} concorrentes
        </p>
      </header>
      <FaixaBeta />

      <section aria-label="Indicadores" className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <KpiCell label="Presença" value={pct(presenca)} delta={`em ${comVoce.length} de ${respostas.length} respostas`} deltaTone="neutral" goalsTo={false} hideEmptyGoal />
        <KpiCell label="Posição média" value={mediaDaPosicao ? `${mediaDaPosicao.toFixed(1).replace(".", ",")}º` : "—"} delta="quando a marca é citada" deltaTone="neutral" goalsTo={false} hideEmptyGoal />
        <KpiCell label="Participação" value={pct((100 * suas) / mencoes.length)} delta="das menções de marca" deltaTone="neutral" goalsTo={false} hideEmptyGoal />
        <KpiCell label="Fontes citadas" value={String(sites.length)} delta={`você aparece em ${sites.filter((s) => s.voceAparece).length}`} deltaTone="neutral" goalsTo={false} hideEmptyGoal />
      </section>

      <Consultas />

      <Evolucao />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Panel title="Fontes que as IAs citam" titleId="fontes">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Site</TableHead>
                <TableHead className="text-right">Respostas</TableHead>
                <TableHead>Você aparece</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sites.map((s) => (
                <TableRow key={s.dominio}>
                  <TableCell>
                    <span className="flex flex-col">
                      <span className="font-medium">{s.dominio}</span>
                      <span className="text-xs text-muted-foreground">{s.tipo}</span>
                    </span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{s.vezes}</TableCell>
                  <TableCell>
                    {s.voceAparece ? (
                      <span className="inline-flex items-center gap-1">
                        <Check aria-hidden className="size-3.5 text-emerald-700" />
                        Sim
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Não</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>

        <Panel title="Recomendações" titleId="recomendacoes">
          <div className="flex flex-col gap-5">
            <ol className="flex flex-col gap-4">
              {recomendacoes.map((r, i) => (
                <li key={r.id} className="flex flex-col gap-1 text-sm">
                  <span className="font-medium">
                    <span className="text-muted-foreground tabular-nums">{i + 1}.</span> {r.titulo}
                  </span>
                  <span className="text-muted-foreground">{r.porque}</span>
                </li>
              ))}
            </ol>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
              Para uma pauta com os dados da sua empresa, use o Planejador de conteúdo.
              <Link to="/agents/content-plan" className={cn(buttonVariants({ variant: "outline", size: "xs" }))}>
                Abrir no Marketing OS
              </Link>
            </p>
          </div>
        </Panel>
      </div>
    </div>
  )
}

/** Consultas monitoradas × IAs: a posição da sua marca em cada resposta; abrir a consulta mostra a resposta. */
function Consultas() {
  const [aberta, setAberta] = useState<string>(consultas[0].id)
  const c = consultas.find((x) => x.id === aberta) ?? consultas[0]
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <Panel title="Consultas monitoradas" titleId="consultas" meta="posição da sua marca na resposta" className="xl:col-span-7">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Pergunta</TableHead>
              {IAS.map((ia) => (
                <TableHead key={ia} className="text-right">
                  {ia}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {consultas.map((q) => (
              <TableRow key={q.id} data-state={q.id === c.id ? "selected" : undefined}>
                <TableCell className="max-w-72 whitespace-normal">
                  <button type="button" onClick={() => setAberta(q.id)} aria-pressed={q.id === c.id} aria-controls="resposta" className="rounded-sm text-left outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                    {q.pergunta}
                  </button>
                </TableCell>
                {IAS.map((ia) => {
                  const p = posicao(q.resultados[ia])
                  return (
                    <TableCell key={ia} className={cn("text-right tabular-nums", p === null && "text-muted-foreground")}>
                      {p === null ? <span aria-label="não citada">—</span> : `${p}º`}
                    </TableCell>
                  )
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Panel>
      <Resposta consulta={c} className="xl:col-span-5" />
    </div>
  )
}

/** A resposta de cada IA à consulta aberta: o trecho com a sua marca marcada, as marcas citadas e as fontes. */
function Resposta({ consulta: c, className }: { consulta: Consulta; className?: string }) {
  return (
    <Card id="resposta" role="region" aria-labelledby="resposta-titulo" className={cn("min-w-0 gap-3", className)}>
      <CardContent className="flex flex-col gap-3">
        <h2 id="resposta-titulo" className="font-heading text-base font-semibold tracking-tight">
          {c.pergunta}
        </h2>
        <Tabs key={c.id} defaultValue={IAS[0]}>
          <TabsList className="max-w-full overflow-x-auto">
            {IAS.map((ia) => (
              <TabsTrigger key={ia} value={ia}>
                {ia}
              </TabsTrigger>
            ))}
          </TabsList>
          {IAS.map((ia) => (
            <TabsContent key={ia} value={ia} className="flex flex-col gap-3 pt-3 text-sm">
              <TrechoComMarca texto={trecho(c, ia)} />
              <dl className="grid grid-cols-[6rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-xs">
                <dt className="text-muted-foreground">Marcas citadas</dt>
                <dd>{c.resultados[ia].marcas.map((m, i) => `${i + 1}º ${m}`).join(", ")}</dd>
                <dt className="text-muted-foreground">Fontes</dt>
                <dd>{c.resultados[ia].fontes.join(", ")}</dd>
                <dt className="text-muted-foreground">Sua marca</dt>
                <dd>{posicao(c.resultados[ia]) === null ? "Não citada nesta resposta" : `Citada em ${posicao(c.resultados[ia])}º lugar`}</dd>
              </dl>
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  )
}

function TrechoComMarca({ texto }: { texto: string }) {
  const partes = texto.split(VOCE)
  return (
    <blockquote className="border-l-2 border-border pl-3 leading-relaxed">
      {partes.map((p, i) => (
        <Fragment key={i}>
          {p}
          {i < partes.length - 1 && <mark className="rounded-sm bg-brand-cloud px-0.5 font-medium text-foreground">{VOCE}</mark>}
        </Fragment>
      ))}
    </blockquote>
  )
}

const config = { presenca: { label: "Presença", color: "var(--chart-5)" } } satisfies ChartConfig
const FOCO = "[&_.recharts-surface:focus-visible]:rounded-md [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-offset-2 [&_.recharts-surface:focus-visible]:outline-ring"

type Ponto = { semana: string; presenca: number }

function Dica({ active, payload, rotulo }: { active?: boolean; payload?: { payload: Ponto }[]; rotulo: string }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="grid min-w-40 gap-1 rounded-lg border bg-popover px-3 py-2 text-xs shadow-sm">
      <div className="flex justify-between gap-4 text-muted-foreground">
        <span>{p.semana === "Esta" ? "Esta semana" : `Há ${p.semana}`}</span>
        <span>{rotulo}</span>
      </div>
      <div className="flex justify-between gap-4">
        <span>Presença</span>
        <span className="font-medium tabular-nums">{pct(p.presenca)}</span>
      </div>
    </div>
  )
}

/**
 * Evolução da presença em 8 semanas, uma IA por vez (ou a média das quatro): uma série só, escolhida pelos botões, como
 * o gráfico por dia de Desempenho. Quatro linhas juntas pediriam uma paleta de quatro cores que o sistema não tem.
 */
function Evolucao() {
  const [ia, setIa] = useState<Ia | typeof TODAS>(TODAS)
  const pontos: Ponto[] = evolucao.map((s) => ({ semana: s.semana, presenca: ia === TODAS ? IAS.reduce((a, x) => a + s[x], 0) / IAS.length : s[ia] }))
  const ultimo = pontos.at(-1)!
  const primeiro = pontos[0]
  const descricao = `Presença ${ia === TODAS ? "média nas quatro IAs" : `no ${ia}`}: ${pct(primeiro.presenca)} há 8 semanas, ${pct(ultimo.presenca)} nesta semana.`
  return (
    <Card role="region" aria-labelledby="evolucao" className="min-w-0 gap-3">
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          <h2 id="evolucao" className="font-heading text-base font-semibold tracking-tight">
            Evolução da presença
          </h2>
          <div className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground" role="group" aria-label="IA do gráfico">
            {[TODAS, ...IAS].map((x) => (
              <button
                key={x}
                type="button"
                aria-pressed={x === ia}
                onClick={() => setIa(x as Ia | typeof TODAS)}
                className={cn("rounded-md px-2 py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring", x === ia ? "bg-accent font-medium text-link" : "hover:bg-muted hover:text-foreground")}
              >
                {x}
              </button>
            ))}
          </div>
        </div>
        <p className="text-sm text-muted-foreground">{descricao}</p>
        <ChartContainer config={config} className={cn("aspect-auto h-60 w-full", FOCO)}>
          <ComposedChart data={pontos} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} title={`Presença da sua marca por semana, ${ia}`} desc={descricao}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="semana" tickLine={false} axisLine={false} tickMargin={8} tickFormatter={(v: string) => (v === "Esta" ? "esta semana" : `há ${v}`)} />
            <YAxis tickLine={false} axisLine={false} width={40} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v: number) => `${v}%`} />
            <ChartTooltip cursor={{ strokeDasharray: "3 3" }} content={<Dica rotulo={ia} />} />
            <Area type="monotone" dataKey="presenca" stroke="none" fill="var(--color-presenca)" fillOpacity={0.1} activeDot={false} tooltipType="none" isAnimationActive={false} />
            <Line type="monotone" dataKey="presenca" stroke="var(--color-presenca)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
          </ComposedChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
