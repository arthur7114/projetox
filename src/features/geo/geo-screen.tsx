import { Check, ExternalLink, Minus } from "lucide-react"
import { Fragment, useMemo, useState } from "react"
import { Link } from "react-router"
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"

import { TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { Panel } from "@/components/domain/panel"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import { Progress } from "@/components/ui/progress"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import {
  dataCurta,
  diaDaSemana,
  MOTORES,
  NOME_DO_MOTOR,
  porcento,
  rodarAgora,
  textoDoErro,
  useMonitorDeGeo,
  useRespostaDoGeo,
  variacao,
  type EstadoNaPergunta,
  type MonitorDeGeo,
  type Motor,
  type Painel,
} from "@/lib/conta/geo"
import { cn } from "@/lib/utils"

// 17.2 Monitor de GEO/AEO (PD-117 a PD-121): onde a marca aparece quando alguém pergunta ao ChatGPT, ao Gemini e ao
// Google com IA, frente aos concorrentes, com as respostas reais dos apps (DataForSEO), uma coleta por semana e o
// "Rodar agora". Presença, participação, fontes citadas, evolução por IA e recomendações; sem posição média (PD-121).
// Perguntas, marcas e IAs ficam em /geo/perguntas (17.3). Sem a DataForSEO na plataforma, "Configuração pendente":
// nenhum número de exemplo.

export function GeoScreen() {
  return empresaAberta ? <MonitorDaEmpresa empresa={empresaAberta} /> : null
}

const TITULO = "Monitor de GEO/AEO"
const TOM: Record<"good" | "bad" | "neutral", string> = { good: "text-emerald-700", bad: "text-destructive", neutral: "text-muted-foreground" }

function MonitorDaEmpresa({ empresa }: { empresa: EmpresaReal }) {
  const { dados, erro, carregando, recarregar } = useMonitorDeGeo(empresa.id)
  const [aberta, setAberta] = useState<string | null>(null)
  const p = dados?.painel ?? null
  useAskScreenContext(
    TITULO,
    p
      ? [
          `Presença da marca nas respostas das IAs: ${porcento(p.presenca.valor)} (${p.respostas.validas} respostas, coleta de ${dataCurta(p.rodada.em)})`,
          `Participação entre as marcas acompanhadas: ${porcento(p.participacao.valor)}`,
          ...p.porMotor.map((m) => `${NOME_DO_MOTOR[m.motor]}: ${porcento(m.presenca.valor)}`),
        ]
      : ["Monitor de GEO/AEO sem coleta ainda"],
  )

  if (carregando && !dados) return <Carregando />
  if (!dados) return <TelaQueNaoCarregou titulo={TITULO} oque="o monitor" erro={erro} tentar={recarregar} />

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <Cabecalho empresa={empresa.id} dados={dados} recarregar={recarregar} />
      <AvisoDaColeta dados={dados} />
      {dados.perguntas.length === 0 ? (
        <Comecar />
      ) : !p ? (
        <SemColeta dados={dados} />
      ) : (
        <>
          <Destaques painel={p} />
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <QuemAparece painel={p} className="xl:col-span-5" />
            <Evolucao painel={p} className="xl:col-span-7" />
          </div>
          <Perguntas painel={p} abrir={setAberta} />
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <Fontes painel={p} className="xl:col-span-7" />
            <Recomendacoes painel={p} className="xl:col-span-5" />
          </div>
        </>
      )}
      <Resposta id={aberta} fechar={() => setAberta(null)} propria={dados.marcas.find((m) => m.tipo === "propria")?.id ?? null} />
    </div>
  )
}

function Carregando() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6" aria-busy="true">
      <h1 className="font-display text-2xl font-semibold">{TITULO}</h1>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Skeleton className="h-44 md:col-span-2" />
        <Skeleton className="h-44" />
      </div>
      <Skeleton className="h-72" />
    </div>
  )
}

function Cabecalho({ empresa, dados, recarregar }: { empresa: string; dados: MonitorDeGeo; recarregar: () => Promise<void> }) {
  const [rodando, setRodando] = useState(false)
  const [falha, setFalha] = useState<string | null>(null)
  const [agora] = useState(Date.now)
  const ativas = dados.perguntas.filter((q) => q.ativa).length
  const ias = dados.monitor.motores.length
  const ultima = dados.rodadas.find((r) => r.estado === "pronta")
  const partes = [
    `${ativas} ${ativas === 1 ? "pergunta" : "perguntas"} em ${ias} ${ias === 1 ? "IA" : "IAs"}`,
    ultima ? `coleta de ${dataCurta(ultima.criadaEm)}` : null,
    dados.monitor.ativo && dados.monitor.proximaEm ? `próxima ${diaDaSemana(dados.monitor.proximaEm)}` : "agenda desligada",
  ].filter(Boolean)
  const podeEm = dados.podeRodarEm ? new Date(dados.podeRodarEm) : null
  const bloqueio =
    dados.coleta === "pendente" ? "A coleta ainda não está configurada."
    : ativas === 0 ? "Ligue uma pergunta antes."
    : !podeEm ? "Há uma coleta em andamento."
    : podeEm.getTime() > agora ? `De novo a partir de ${podeEm.toLocaleString("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).replace(".", "")}.`
    : null

  const rodar = async () => {
    setRodando(true)
    setFalha(null)
    const r = await rodarAgora(empresa)
    setRodando(false)
    if (!r.ok) setFalha(textoDoErro(r.erro))
    await recarregar()
  }

  return (
    <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="font-display text-2xl font-semibold">{TITULO}</h1>
        <p className="text-sm text-muted-foreground">{partes.join(" · ")}</p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/geo/perguntas" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            Perguntas e marcas
          </Link>
          {dados.perguntas.length > 0 && (
            <Button size="sm" onClick={() => void rodar()} disabled={rodando || !!bloqueio} aria-busy={rodando} aria-describedby={bloqueio ? "geo-bloqueio" : undefined}>
              {rodando ? "Pedindo…" : "Rodar agora"}
            </Button>
          )}
        </div>
        {dados.perguntas.length > 0 && (bloqueio || falha) && (
          <p id="geo-bloqueio" className={cn("text-xs", falha ? "text-destructive" : "text-muted-foreground")} role={falha ? "alert" : undefined}>
            {falha ?? bloqueio}
          </p>
        )}
      </div>
    </header>
  )
}

/** Configuração pendente, a coleta em andamento ou a última que falhou. */
function AvisoDaColeta({ dados }: { dados: MonitorDeGeo }) {
  if (dados.coleta === "pendente") {
    return (
      <Alert>
        <AlertTitle>Configuração pendente</AlertTitle>
        <AlertDescription>
          A coleta das respostas das IAs liga quando a plataforma terminar de configurar a fonte. Você já pode montar as perguntas e as marcas: a primeira coleta sai assim que ela estiver pronta.
        </AlertDescription>
      </Alert>
    )
  }
  const aberta = dados.rodadas.find((r) => r.estado === "pedida" || r.estado === "coletando" || r.estado === "analisando")
  if (aberta) {
    const pct = aberta.respostas ? Math.round((100 * aberta.prontas) / aberta.respostas) : 0
    return (
      <Card size="sm" role="status">
        <CardContent className="flex flex-col gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
            <span className="font-medium">{aberta.estado === "analisando" ? "Escrevendo as recomendações" : "Coletando as respostas das IAs"}</span>
            <span className="text-muted-foreground tabular-nums">
              {aberta.respostas ? `${aberta.prontas} de ${aberta.respostas} respostas` : "na fila"} · pode levar até 1 hora
            </span>
          </div>
          <Progress value={pct} aria-label="Andamento da coleta" />
        </CardContent>
      </Card>
    )
  }
  const ultima = dados.rodadas[0]
  if (ultima?.estado === "erro") {
    return (
      <Alert>
        <AlertTitle>A coleta de {dataCurta(ultima.criadaEm)} não trouxe respostas.</AlertTitle>
        <AlertDescription>A próxima sai na agenda, ou use Rodar agora.</AlertDescription>
      </Alert>
    )
  }
  return null
}

function Comecar() {
  return (
    <section aria-labelledby="comecar" className="flex max-w-prose flex-col gap-3 py-6">
      <h2 id="comecar" className="text-base font-semibold">
        Comece pelas perguntas
      </h2>
      <p className="text-sm text-muted-foreground">
        Escolha o que os seus clientes perguntam ao ChatGPT, ao Gemini e ao Google antes de comprar. A IA sugere temas e perguntas a partir do seu site, e você pode escrever as suas ou importar uma lista. Toda semana o monitor pergunta de novo e mostra se a sua marca aparece, quem aparece no lugar e que sites as IAs usam de fonte.
      </p>
      <div>
        <Link to="/geo/perguntas" className={cn(buttonVariants({ size: "sm" }))}>
          Escolher as perguntas
        </Link>
      </div>
    </section>
  )
}

function SemColeta({ dados }: { dados: MonitorDeGeo }) {
  if (dados.coleta === "pendente" || dados.rodadas.some((r) => r.estado !== "erro")) return null
  return (
    <section aria-label="Primeira coleta" className="flex max-w-prose flex-col gap-2 py-6 text-sm">
      <p className="font-medium">Nenhuma coleta ainda.</p>
      <p className="text-muted-foreground">
        {dados.monitor.ativo && dados.monitor.proximaEm ? `A primeira sai ${diaDaSemana(dados.monitor.proximaEm)}, ou agora, em Rodar agora.` : "A agenda está desligada: use Rodar agora ou ligue a agenda em Perguntas e marcas."}
      </p>
    </section>
  )
}

/** Presença em destaque (oceano) com a barra por IA, e ao lado participação e fontes. */
function Destaques({ painel: p }: { painel: Painel }) {
  const delta = variacao(p.presenca.valor, p.presenca.anterior)
  const deltaP = variacao(p.participacao.valor, p.participacao.anterior)
  return (
    <section aria-label="Indicadores" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <Card className="bg-brand-ocean text-white ring-0 lg:col-span-7">
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
            <div className="flex flex-col gap-1">
              <span className="text-sm text-white/70">Presença nas respostas</span>
              <span className="font-display text-4xl leading-none font-semibold tabular-nums">{porcento(p.presenca.valor)}</span>
              <span className="text-xs text-white/80">
                {delta && <span className={cn("font-medium", delta.tom === "good" ? "text-emerald-300" : delta.tom === "bad" ? "text-red-300" : "")}>{delta.texto} · </span>}
                sua marca aparece em {Math.round(((p.presenca.valor ?? 0) * p.presenca.base) / 100)} de {p.presenca.base} respostas
              </span>
            </div>
          </div>
          <ul className="flex flex-col gap-2.5" aria-label="Presença por IA">
            {p.porMotor.map((m) => {
              const d = variacao(m.presenca.valor, m.anterior)
              return (
                <li key={m.motor} className="grid grid-cols-[minmax(7rem,10rem)_1fr_auto] items-center gap-3 text-sm">
                  <span className="truncate text-white/80">{NOME_DO_MOTOR[m.motor]}</span>
                  <span className="h-2 rounded-full bg-white/10" aria-hidden>
                    <span className="block h-2 rounded-full bg-brand-aqua" style={{ width: `${m.presenca.valor ?? 0}%` }} />
                  </span>
                  <span className="w-28 text-right tabular-nums">
                    {m.presenca.base ? porcento(m.presenca.valor) : "sem IA"}
                    {d && d.tom !== "neutral" && <span className={cn("ml-1.5 text-xs", d.tom === "good" ? "text-emerald-300" : "text-red-300")}>{d.texto.split(" ")[0]}</span>}
                  </span>
                </li>
              )
            })}
          </ul>
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
        <Card size="sm">
          <CardContent className="flex flex-col gap-2">
            <span className="text-sm text-muted-foreground">Participação</span>
            <span className="font-display text-2xl leading-none font-semibold tabular-nums">{porcento(p.participacao.valor)}</span>
            <span className="text-xs text-muted-foreground">
              {deltaP && deltaP.tom !== "neutral" && <span className={cn("font-medium", TOM[deltaP.tom])}>{deltaP.texto} · </span>}
              das aparições entre você e os concorrentes
            </span>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="flex flex-col gap-2">
            <span className="text-sm text-muted-foreground">Fontes citadas</span>
            <span className="font-display text-2xl leading-none font-semibold tabular-nums">{p.fontes.dominios}</span>
            <span className="text-xs text-muted-foreground">
              sites · seu site é fonte em {p.fontes.respostasComVoce} {p.fontes.respostasComVoce === 1 ? "resposta" : "respostas"}
            </span>
          </CardContent>
        </Card>
      </div>
      {p.respostas.semIa > 0 && (
        <p className="text-xs text-muted-foreground lg:col-span-12">
          Em {p.respostas.semIa} {p.respostas.semIa === 1 ? "pergunta" : "perguntas"} o Google não mostrou resposta de IA: elas ficam fora da presença.
        </p>
      )}
    </section>
  )
}

/** Quem aparece nas respostas: a sua marca, os concorrentes e as outras marcas mais citadas, em barras. */
function QuemAparece({ painel: p, className }: { painel: Painel; className?: string }) {
  const maior = Math.max(1, ...p.marcas.map((m) => m.presenca))
  return (
    <Panel title="Quem aparece" titleId="quem-aparece" meta="% das respostas" className={className}>
      <ul className="flex flex-col gap-3">
        {p.marcas.map((m) => (
          <li key={m.id ?? m.nome} className="flex flex-col gap-1 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <span className={cn("truncate", m.tipo === "propria" && "font-medium")}>
                {m.nome}
                <span className="ml-2 text-xs text-muted-foreground">{m.tipo === "propria" ? "você" : m.tipo === "concorrente" ? "concorrente" : "outra marca"}</span>
              </span>
              <span className="shrink-0 tabular-nums">{porcento(m.presenca)}</span>
            </div>
            <span className="h-1.5 rounded-full bg-muted" aria-hidden>
              <span className={cn("block h-1.5 rounded-full", m.tipo === "propria" ? "bg-primary" : m.tipo === "concorrente" ? "bg-chart-1" : "bg-chart-2")} style={{ width: `${(100 * m.presenca) / maior}%` }} />
            </span>
          </li>
        ))}
      </ul>
      {p.marcas.some((m) => m.tipo === "outra") && (
        <p className="mt-4 text-xs text-muted-foreground">
          Outra marca aparece sempre?{" "}
          <Link to="/geo/perguntas#marcas" className="text-link underline-offset-2 hover:underline">
            Acompanhe como concorrente
          </Link>
          .
        </p>
      )}
    </Panel>
  )
}

const TODAS = "todas"
const config = { presenca: { label: "Presença", color: "var(--chart-5)" } } satisfies ChartConfig

/** A presença por coleta, uma IA por vez ou todas juntas (uma série, escolhida pelos botões, como em Desempenho). */
function Evolucao({ painel: p, className }: { painel: Painel; className?: string }) {
  const [ia, setIa] = useState<Motor | typeof TODAS>(TODAS)
  const motores = MOTORES.filter((m) => p.porMotor.some((x) => x.motor === m))
  const pontos = p.evolucao.map((e) => ({ em: dataCurta(e.em), presenca: ia === TODAS ? e.todas : (e.porMotor[ia] ?? null) }))
  const rotulo = ia === TODAS ? "todas as IAs" : NOME_DO_MOTOR[ia]
  const descricao = pontos.length > 1 ? `Presença em ${rotulo}: ${porcento(pontos[0].presenca)} em ${pontos[0].em}, ${porcento(pontos.at(-1)!.presenca)} em ${pontos.at(-1)!.em}.` : `Uma coleta até agora: ${porcento(pontos[0]?.presenca ?? null)} em ${rotulo}.`
  return (
    <Card role="region" aria-labelledby="evolucao" className={cn("min-w-0 gap-3", className)}>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          <h2 id="evolucao" className="font-heading text-base font-semibold tracking-tight">
            Evolução da presença
          </h2>
          <div className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground" role="group" aria-label="IA do gráfico">
            {[TODAS, ...motores].map((x) => (
              <button
                key={x}
                type="button"
                aria-pressed={x === ia}
                onClick={() => setIa(x as Motor | typeof TODAS)}
                className={cn("rounded-md px-2 py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring", x === ia ? "bg-accent font-medium text-link" : "hover:bg-muted hover:text-foreground")}
              >
                {x === TODAS ? "Todas as IAs" : NOME_DO_MOTOR[x as Motor]}
              </button>
            ))}
          </div>
        </div>
        <p className="text-sm text-muted-foreground">{descricao}</p>
        {pontos.length > 1 ? (
          <ChartContainer config={config} className="aspect-auto h-56 w-full">
            <LineChart data={pontos} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} title={`Presença por coleta, ${rotulo}`} desc={descricao}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="em" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis tickLine={false} axisLine={false} width={40} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v: number) => `${v}%`} />
              <ChartTooltip cursor={{ strokeDasharray: "3 3" }} formatter={(v) => [porcento(Number(v)), "Presença"]} />
              <Line type="monotone" dataKey="presenca" stroke="var(--color-presenca)" strokeWidth={2} dot={{ r: 3 }} connectNulls isAnimationActive={false} />
            </LineChart>
          </ChartContainer>
        ) : (
          <p className="rounded-lg border border-dashed border-brand-slate px-4 py-8 text-center text-sm text-muted-foreground">A linha aparece a partir da segunda coleta.</p>
        )}
      </CardContent>
    </Card>
  )
}

function Celula({ estado, quem }: { estado: EstadoNaPergunta; quem: string[] }) {
  if (estado === "aparece")
    return (
      <span className="inline-flex items-center gap-1 text-emerald-700">
        <Check aria-hidden className="size-3.5" />
        Aparece
      </span>
    )
  if (estado === "nao_aparece")
    return (
      <span className="inline-flex items-center gap-1 text-muted-foreground">
        <Minus aria-hidden className="size-3.5" />
        {quem.length ? "Não aparece" : "Nenhuma marca"}
      </span>
    )
  return <span className="text-muted-foreground">{estado === "sem_resposta" ? "Sem IA" : estado === "erro" ? "Falhou" : "Coletando"}</span>
}

/** Por pergunta, em cada IA: aparece ou não aparece, e quem aparece. Abrir a célula mostra a resposta. */
function Perguntas({ painel: p, abrir }: { painel: Painel; abrir: (id: string) => void }) {
  const motores = MOTORES.filter((m) => p.porMotor.some((x) => x.motor === m))
  const ordenadas = useMemo(() => [...p.perguntas].sort((a, b) => (a.tema ?? "~").localeCompare(b.tema ?? "~") || a.texto.localeCompare(b.texto)), [p.perguntas])
  const temas = [...new Set(ordenadas.map((q) => q.tema ?? ""))]
  return (
    <Panel title="Por pergunta" titleId="por-pergunta" meta="abra a célula para ler a resposta" contentClassName="px-0">
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-(--card-spacing)">Pergunta</TableHead>
              {motores.map((m) => (
                <TableHead key={m}>{NOME_DO_MOTOR[m]}</TableHead>
              ))}
              <TableHead className="pr-(--card-spacing)">Quem aparece</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {temas.map((t) => (
              <Fragment key={t}>
                {temas.length > 1 && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={motores.length + 2} className="bg-muted/40 pl-(--card-spacing) text-xs font-medium text-muted-foreground">
                      {t || "Sem tema"}
                    </TableCell>
                  </TableRow>
                )}
                {ordenadas
                  .filter((q) => (q.tema ?? "") === t)
                  .map((q) => {
                    const quem = [...new Set(motores.flatMap((m) => q.motores[m]?.quem ?? []))]
                    return (
                      <TableRow key={q.id ?? q.texto}>
                        <TableCell className="max-w-80 pl-(--card-spacing) whitespace-normal">{q.texto}</TableCell>
                        {motores.map((m) => {
                          const c = q.motores[m]
                          return (
                            <TableCell key={m}>
                              {c ? (
                                c.estado === "aparece" || c.estado === "nao_aparece" ? (
                                  <button type="button" onClick={() => abrir(c.resposta)} className="rounded-sm text-left outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring" aria-label={`${NOME_DO_MOTOR[m]}: ${c.estado === "aparece" ? "aparece" : "não aparece"}. Ler a resposta`}>
                                    <Celula estado={c.estado} quem={c.quem} />
                                  </button>
                                ) : (
                                  <Celula estado={c.estado} quem={c.quem} />
                                )
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </TableCell>
                          )
                        })}
                        <TableCell className="max-w-64 pr-(--card-spacing) text-xs whitespace-normal text-muted-foreground">{quem.slice(0, 5).join(", ") || "—"}</TableCell>
                      </TableRow>
                    )
                  })}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul className="flex flex-col divide-y md:hidden">
        {ordenadas.map((q) => (
          <li key={q.id ?? q.texto} className="flex flex-col gap-2 px-(--card-spacing) py-3 text-sm">
            <span>{q.texto}</span>
            <span className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
              {motores.map((m) => {
                const c = q.motores[m]
                if (!c) return null
                const conteudo = (
                  <>
                    <span className="text-muted-foreground">{NOME_DO_MOTOR[m]}: </span>
                    <Celula estado={c.estado} quem={c.quem} />
                  </>
                )
                return c.estado === "aparece" || c.estado === "nao_aparece" ? (
                  <button key={m} type="button" onClick={() => abrir(c.resposta)} className="inline-flex items-center gap-1 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    {conteudo}
                  </button>
                ) : (
                  <span key={m} className="inline-flex items-center gap-1">
                    {conteudo}
                  </span>
                )
              })}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

/** Os sites que as IAs citam como fonte, de quem são e as páginas mais citadas de cada um. */
function Fontes({ painel: p, className }: { painel: Painel; className?: string }) {
  const [aberto, setAberto] = useState<string | null>(null)
  const maior = Math.max(1, ...p.dominios.map((d) => d.respostas))
  return (
    <Panel title="Fontes que as IAs citam" titleId="fontes" meta={`${p.fontes.respostasComFonte} respostas com fonte`} className={className}>
      {p.dominios.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma resposta desta coleta citou fonte.</p>
      ) : (
        <ul className="flex flex-col divide-y">
          {p.dominios.slice(0, 12).map((d) => (
            <li key={d.dominio} className="flex flex-col gap-1.5 py-2.5 text-sm first:pt-0">
              <button type="button" onClick={() => setAberto(aberto === d.dominio ? null : d.dominio)} aria-expanded={aberto === d.dominio} className="flex flex-col gap-1.5 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate font-medium">
                    {d.dominio}
                    {d.marca && <span className={cn("ml-2 text-xs font-normal", d.marca.tipo === "propria" ? "text-emerald-700" : "text-muted-foreground")}>{d.marca.tipo === "propria" ? "seu site" : d.marca.nome}</span>}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {d.respostas} {d.respostas === 1 ? "resposta" : "respostas"}
                  </span>
                </span>
                <span className="h-1 rounded-full bg-muted" aria-hidden>
                  <span className={cn("block h-1 rounded-full", d.marca?.tipo === "propria" ? "bg-emerald-600" : "bg-chart-1")} style={{ width: `${(100 * d.respostas) / maior}%` }} />
                </span>
              </button>
              {aberto === d.dominio && (
                <ul className="flex flex-col gap-1 pl-3 text-xs">
                  {d.paginas.map((pg) => (
                    <li key={pg.url} className="flex items-baseline justify-between gap-3">
                      <a href={pg.url} target="_blank" rel="noreferrer noopener" className="inline-flex min-w-0 items-center gap-1 text-link hover:underline">
                        <span className="truncate">{pg.titulo ?? pg.url.replace(/^https?:\/\//, "")}</span>
                        <ExternalLink aria-hidden className="size-3 shrink-0" />
                      </a>
                      <span className="shrink-0 text-muted-foreground tabular-nums">{pg.respostas}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

function Recomendacoes({ painel: p, className }: { painel: Painel; className?: string }) {
  return (
    <Panel title="Recomendações" titleId="recomendacoes" meta={p.recomendacoes.origem === "ia" ? "pela IA, com esta coleta" : "pelas regras do monitor"} className={className}>
      {p.recomendacoes.itens.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nada a recomendar nesta coleta.</p>
      ) : (
        <ol className="flex flex-col gap-4">
          {p.recomendacoes.itens.map((r, i) => (
            <li key={r.titulo} className="flex flex-col gap-1 text-sm">
              <span className="font-medium">
                <span className="text-muted-foreground tabular-nums">{i + 1}.</span> {r.titulo}
              </span>
              <span className="text-muted-foreground">{r.porque}</span>
              <span>{r.acao}</span>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
        Para virar pauta de conteúdo:
        <Link to="/agents/content-plan" className={cn(buttonVariants({ variant: "outline", size: "xs" }))}>
          Abrir o Planejador de conteúdo
        </Link>
      </p>
    </Panel>
  )
}

/** O texto da resposta, sem a marcação do markdown, com a marca da empresa destacada. */
function TextoDaResposta({ texto, destaques }: { texto: string; destaques: string[] }) {
  const limpo = texto
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/\*\*|__|`/g, "")
  const termos = destaques.filter((d) => d.length >= 2).sort((a, b) => b.length - a.length)
  const re = termos.length ? new RegExp(`(${termos.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi") : null
  return (
    <div className="flex flex-col gap-2 text-sm leading-relaxed">
      {limpo
        .split(/\n{2,}/)
        .filter((b) => b.trim())
        .map((bloco, i) => (
          <p key={i} className="whitespace-pre-line">
            {re
              ? bloco.split(re).map((parte, j) =>
                  j % 2 === 1 ? (
                    <mark key={j} className="rounded-sm bg-brand-cloud px-0.5 font-medium text-foreground">
                      {parte}
                    </mark>
                  ) : (
                    <Fragment key={j}>{parte}</Fragment>
                  ),
                )
              : bloco}
          </p>
        ))}
    </div>
  )
}

function Resposta({ id, fechar, propria }: { id: string | null; fechar: () => void; propria: string | null }) {
  const { dados: r, erro, carregando } = useRespostaDoGeo(id)
  const daMarca = r?.mencoes.filter((m) => m.marca === propria).map((m) => m.nome) ?? []
  return (
    <Sheet open={!!id} onOpenChange={(v) => !v && fechar()}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-lg">
        <SheetHeader className="border-b p-5 pr-12">
          <SheetTitle className="text-base font-semibold">{r?.pergunta ?? "Resposta"}</SheetTitle>
          <SheetDescription>{r ? `${NOME_DO_MOTOR[r.motor]}${r.recebidaEm ? ` · ${dataCurta(r.recebidaEm)}` : ""}${r.modelo ? ` · ${r.modelo}` : ""}` : carregando ? "Carregando…" : ""}</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-5 p-5">
          {erro && !r && <p className="text-sm text-destructive">Não foi possível abrir a resposta.</p>}
          {carregando && !r && <Skeleton className="h-40" />}
          {r && (
            <>
              <section aria-label="Marcas citadas" className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold">Marcas citadas</h3>
                {r.mencoes.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhuma marca nesta resposta.</p>
                ) : (
                  <ul className="flex flex-wrap gap-1.5">
                    {r.mencoes.map((m) => (
                      <li key={m.nome} className={cn("rounded-[5.2px] border px-2 py-0.5 text-xs", m.marca === propria ? "border-primary/40 bg-brand-cloud font-medium" : "text-muted-foreground")}>
                        {m.nome}
                        {m.recomendada && <span className="ml-1 text-emerald-700">· recomendada</span>}
                        {m.tom === "negativo" && <span className="ml-1 text-destructive">· tom negativo</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              {r.texto ? <TextoDaResposta texto={r.texto} destaques={daMarca} /> : <p className="text-sm text-muted-foreground">A IA não respondeu a esta pergunta.</p>}
              {r.citacoes.length > 0 && (
                <section aria-label="Fontes" className="flex flex-col gap-2">
                  <h3 className="text-sm font-semibold">Fontes</h3>
                  <ul className="flex flex-col gap-1 text-xs">
                    {r.citacoes.map((c) => (
                      <li key={c.url}>
                        <a href={c.url} target="_blank" rel="noreferrer noopener" className="inline-flex max-w-full items-center gap-1 text-link hover:underline">
                          <span className="truncate">{c.titulo ?? c.dominio}</span>
                          <span className="shrink-0 text-muted-foreground">{c.dominio}</span>
                          <ExternalLink aria-hidden className="size-3 shrink-0" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
