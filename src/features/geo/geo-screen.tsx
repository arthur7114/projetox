import { Check, ExternalLink, Minus } from "lucide-react"
import { Fragment, useMemo, useState } from "react"
import { Link } from "react-router"

import { TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { Panel } from "@/components/domain/panel"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { WidgetCartao, WidgetPendente } from "@/components/widgets/widget"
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
  type EstadoNaPergunta,
  type MonitorDeGeo,
  type Painel,
} from "@/lib/conta/geo"
import { widgetsDoPainel } from "@/features/geo/widgets"
import { cn } from "@/lib/utils"

// 17G Monitor de GEO/AEO (PD-117 a PD-121): onde a marca aparece quando alguém pergunta ao ChatGPT, ao Gemini e ao
// Google com IA, frente aos concorrentes, com as respostas reais dos apps (DataForSEO), uma coleta por semana e o
// "Rodar agora". Presença, participação, fontes citadas, evolução por IA e recomendações; sem posição média (PD-121).
// Perguntas, marcas e IAs ficam em /geo/perguntas (17G.1). Sem a DataForSEO na plataforma, "Configuração pendente":
// nenhum número de exemplo.

export function GeoScreen() {
  return empresaAberta ? <MonitorDaEmpresa empresa={empresaAberta} /> : null
}

const TITULO = "Monitor de GEO/AEO"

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
          <PainelDoGeo painel={p} abrir={setAberta} />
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

/** O painel da última coleta: os gráficos pela biblioteca de widgets, a tabela por pergunta e as recomendações. */
function PainelDoGeo({ painel: p, abrir }: { painel: Painel; abrir: (id: string) => void }) {
  const w = useMemo(() => widgetsDoPainel(p), [p])
  return (
    <>
      <WidgetCartao w={w.numeros} />
      {(w.porIa || w.quem) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {w.porIa && <WidgetCartao w={w.porIa} />}
          {w.quem && (
            <WidgetCartao
              w={w.quem}
              extra={
                p.marcas.some((m) => m.tipo === "outra") ? (
                  <Link to="/geo/perguntas#marcas" className="text-link underline-offset-2 hover:underline">
                    Acompanhar outra marca
                  </Link>
                ) : undefined
              }
            />
          )}
        </div>
      )}
      {w.evolucao ? <WidgetCartao w={w.evolucao} /> : <WidgetPendente titulo="Evolução da presença" estado="vazio" rodape="A linha aparece a partir da segunda coleta." altura="h-24" />}
      <Perguntas painel={p} abrir={abrir} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {w.fontes ? <WidgetCartao w={{ ...w.fontes, largura: 8 }} /> : <WidgetPendente titulo="Fontes que as IAs citam" estado="vazio" rodape="Nenhuma resposta desta coleta citou fonte." largura={8} altura="h-24" />}
        <Recomendacoes painel={p} className="lg:col-span-4" />
      </div>
    </>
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
