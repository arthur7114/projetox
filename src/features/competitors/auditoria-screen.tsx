import type { Widget } from "@shared/widgets/esquema"
import { Check, ChevronDown } from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"
import { Link, useSearchParams } from "react-router"

import { SortHeader } from "@/components/domain/data-table"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CorpoDoWidget, WidgetCartao } from "@/components/widgets/widget"
import { CabecalhoDoMercado, EstadoDaConsulta, Lacuna, NumeroDoTopo } from "@/features/competitors/componentes"
import { empresaAberta } from "@/lib/conta/empresa-aberta"
import {
  caminhoDaUrl,
  comecarAuditoria,
  compacto,
  numero,
  textoDaFalha,
  useAuditoria,
  useMercado,
  useVisaoDoDominio,
  type Auditoria,
  type Gravidade,
  type Velocidade,
} from "@/lib/conta/mercado"
import { cn } from "@/lib/utils"

// Mercado › Concorrentes › Auditoria do site (PD-113), a "Auditoria do site" do Ubersuggest: a DataForSEO lê até 100
// páginas do site do projeto (de minutos a uma hora, uma por dia) e o Lighthouse mede a página inicial no computador e
// no celular. A tela mostra a nota de SEO on-page, as páginas lidas por status, a velocidade, os problemas por gravidade
// com o que fazer, as verificações aprovadas e as páginas com problema.

const LINK = "text-link underline-offset-2 hover:underline"
const LINHAS = 50
const ESPERA = 30_000
/** Espaço sem quebra entre o número e a unidade. */
const NBSP = String.fromCharCode(160)

type Faixa = "otimo" | "melhorar" | "ruim"
const FAIXA: Record<Faixa, { rotulo: string; cor: string }> = {
  otimo: { rotulo: "Ótimo", cor: "bg-good-mark" },
  melhorar: { rotulo: "Precisa melhorar", cor: "bg-warn-mark" },
  ruim: { rotulo: "Ruim", cor: "bg-bad-mark" },
}

/** O selo de faixa: ponto colorido e o texto (a cor nunca fala sozinha). */
function SeloDaFaixa({ faixa }: { faixa: Faixa | null }) {
  if (!faixa) return <span className="text-xs text-muted-foreground">sem leitura</span>
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium">
      <span aria-hidden className={cn("size-2 rounded-full", FAIXA[faixa].cor)} />
      {FAIXA[faixa].rotulo}
    </span>
  )
}

/** SEO on-page: até 49 ruim, de 50 a 79 precisa melhorar, 80 ou mais ótimo. */
const faixaDaNota = (n: number | null): Faixa | null => (n === null ? null : n >= 80 ? "otimo" : n >= 50 ? "melhorar" : "ruim")
/** Nota de velocidade do Lighthouse: 90 ou mais ótimo, de 50 a 89 precisa melhorar, abaixo ruim. */
const faixaDaVelocidade = (n: number | null): Faixa | null => (n === null ? null : n >= 90 ? "otimo" : n >= 50 ? "melhorar" : "ruim")
const faixaAte = (v: number | null, bom: number, medio: number): Faixa | null => (v === null ? null : v <= bom ? "otimo" : v <= medio ? "melhorar" : "ruim")

const decimal = (n: number, casas: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })
const dataLonga = (d: string) => new Date(d).toLocaleString("pt-BR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })
const hora = (d: string) => new Date(d).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })

const GRAVIDADES: { id: "todos" | Gravidade; rotulo: string }[] = [
  { id: "todos", rotulo: "Todos" },
  { id: "critico", rotulo: "Erros críticos" },
  { id: "aviso", rotulo: "Advertências" },
  { id: "aviso_leve", rotulo: "Recomendações" },
]
const NOME_DA_GRAVIDADE: Record<Gravidade, string> = { critico: "Erro crítico", aviso: "Advertência", aviso_leve: "Recomendação" }

export function AuditoriaScreen() {
  return empresaAberta ? <AuditoriaDoSite empresa={empresaAberta.id} /> : null
}

function AuditoriaDoSite({ empresa }: { empresa: string }) {
  const mercado = useMercado(empresa)
  const consulta = useAuditoria(empresa)
  const auditoria = consulta.dados?.auditoria ?? null
  const projeto = mercado.dados?.projeto?.dominio ?? null
  const dominio = projeto ?? auditoria?.dominio ?? null
  const rodando = auditoria?.estado === "rodando"
  const { recarregar } = consulta

  // Enquanto lê o site, confere a cada 30 s (ler o andamento é de graça).
  useEffect(() => {
    if (!rodando) return
    const t = setInterval(() => void recarregar(), ESPERA)
    return () => clearInterval(t)
  }, [rodando, recarregar])

  const resumo = auditoria?.estado === "ok" ? auditoria.resumo : null
  const comProblema = resumo?.problemas.filter((p) => p.quantas > 0) ?? []
  useAskScreenContext(
    "Auditoria do site",
    dominio && auditoria
      ? [
          `Site: ${dominio}`,
          `Estado: ${auditoria.estado === "ok" ? "concluída" : auditoria.estado === "rodando" ? "lendo o site" : "falhou"}`,
          ...(resumo ? [`SEO on-page: ${resumo.nota ?? "sem nota"} de 100`, `Páginas lidas: ${resumo.paginas}`, `Problemas: ${comProblema.map((p) => `${p.rotulo} (${p.quantas})`).slice(0, 6).join("; ") || "nenhum"}`] : []),
        ]
      : undefined,
  )

  const [enviando, setEnviando] = useState(false)
  const [falha, setFalha] = useState<string | null>(null)
  const auditar = async () => {
    setEnviando(true)
    setFalha(null)
    const r = await comecarAuditoria(empresa)
    setEnviando(false)
    if (!r.ok) return setFalha(textoDaFalha(r.erro))
    await recarregar()
  }

  const quando = auditoria ? (auditoria.concluidaEm ?? auditoria.iniciadaEm) : null
  const detalhe = dominio ? (auditoria && auditoria.estado !== "rodando" && quando ? `${dominio} · última leitura em ${dataLonga(quando)}` : dominio) : undefined
  const podeAuditarDeNovo = !!projeto && !!auditoria && auditoria.estado !== "rodando"

  const cabecalho = (
    <CabecalhoDoMercado
      titulo="Auditoria do site"
      detalhe={detalhe}
      acoes={
        podeAuditarDeNovo ? (
          <>
            {falha && (
              <span role="alert" className="text-xs text-bad">
                {falha}
              </span>
            )}
            <Button variant="outline" size="sm" disabled={enviando} aria-busy={enviando} onClick={() => void auditar()}>
              {enviando ? "Começando…" : "Auditar de novo"}
            </Button>
          </>
        ) : undefined
      }
    />
  )
  const pagina = (conteudo: ReactNode) => (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      {cabecalho}
      {conteudo}
    </div>
  )

  const erroDaLeitura = (mercado.erro && !mercado.dados ? mercado : null) ?? (consulta.erro && !consulta.dados ? consulta : null)
  if (erroDaLeitura) return pagina(<EstadoDaConsulta erro={erroDaLeitura.erro} tentar={erroDaLeitura.recarregar} previa={{ tipo: "numeros", itens: ["Nota de SEO", "Páginas lidas", "Problemas", "Velocidade"] }} />)
  if (!mercado.dados || !consulta.dados) return pagina(<EsqueletoDaAuditoria />)

  if (!projeto) {
    return pagina(
      <Lacuna titulo="Falta o site da empresa" acao={<Link to="/competitors/novo" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>Cadastrar o site</Link>}>
        A auditoria lê o site da empresa. Cadastre o site para começar.
      </Lacuna>,
    )
  }

  if (!auditoria) {
    return pagina(
      <Lacuna
        titulo="Ainda não auditamos o site"
        acao={
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm" disabled={enviando} aria-busy={enviando} onClick={() => void auditar()}>
              {enviando ? "Começando…" : "Auditar o site"}
            </Button>
            {falha && (
              <span role="alert" className="text-xs text-bad">
                {falha}
              </span>
            )}
          </div>
        }
      >
        Lemos até 100 páginas de {projeto} e apontamos o que atrapalha o site no Google: erros, títulos, descrições, links quebrados e a velocidade no computador e no celular.
      </Lacuna>,
    )
  }

  if (auditoria.estado === "rodando") {
    return pagina(
      <Card>
        <CardContent className="flex flex-col gap-2" role="status" aria-live="polite">
          <p className="font-medium">Auditando {auditoria.dominio}</p>
          <p className="text-sm text-muted-foreground">Lendo até 100 páginas do site. Leva de alguns minutos a uma hora.</p>
          <p className="text-xs text-muted-foreground">
            Começou às {hora(auditoria.iniciadaEm)}. Esta página confere sozinha a cada 30 segundos.
          </p>
        </CardContent>
      </Card>,
    )
  }

  if (auditoria.estado === "erro" || !auditoria.resumo) {
    return pagina(
      <Alert>
        <AlertTitle>A auditoria não terminou</AlertTitle>
        <AlertDescription className="flex flex-col items-start gap-2">
          <span>{auditoria.falha ?? "A leitura do site falhou."} Dá para auditar de novo agora.</span>
        </AlertDescription>
      </Alert>,
    )
  }

  return pagina(<Resultado empresa={empresa} auditoria={auditoria} resumo={auditoria.resumo} />)
}

function EsqueletoDaAuditoria() {
  return (
    <div className="flex flex-col gap-4" aria-busy>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-52 rounded-xl" />
        <Skeleton className="h-52 rounded-xl lg:col-span-2" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
      <Skeleton className="h-72 w-full rounded-xl" />
    </div>
  )
}

type Resumo = NonNullable<Auditoria["resumo"]>

function Resultado({ empresa, auditoria, resumo }: { empresa: string; auditoria: Auditoria; resumo: Resumo }) {
  const visao = useVisaoDoDominio(empresa, auditoria.dominio)
  const comProblema = resumo.problemas.filter((p) => p.quantas > 0)
  const totalDeProblemas = comProblema.reduce((a, p) => a + p.quantas, 0)
  const faixa = faixaDaNota(resumo.nota)

  const medidor: Widget = { tipo: "medidor", titulo: "SEO on-page", unidade: "int", dados: { valor: resumo.nota, minimo: 0, maximo: 100, melhor: "maior" } }
  const status: Widget = {
    tipo: "rosca",
    titulo: "Páginas lidas",
    subtitulo: `Lemos ${numero(resumo.paginas)} páginas; ${numero(resumo.status.bloqueadas)} estavam bloqueadas para o Google.`,
    unidade: "int",
    fonte: "DataForSEO On-Page",
    dados: {
      fatias: [
        { rotulo: "Validadas", valor: resumo.status.validas },
        { rotulo: "Com redirecionamento", valor: resumo.status.redirecionadas },
        { rotulo: "Quebradas", valor: resumo.status.quebradas },
        { rotulo: "Bloqueadas", valor: resumo.status.bloqueadas },
      ],
      centro: { rotulo: "Páginas lidas" },
    },
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="min-w-0 gap-3">
          <CardHeader>
            <CardTitle className="font-semibold">SEO on-page</CardTitle>
            <CardDescription>De 0 a 100, pelo que a leitura das páginas achou.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-2">
            <CorpoDoWidget w={medidor} />
            <SeloDaFaixa faixa={faixa} />
          </CardContent>
        </Card>
        <Card className="min-w-0 lg:col-span-2">
          <CardContent className="flex h-full items-center">
            <dl className="grid w-full grid-cols-2 gap-x-6 gap-y-6">
              {visao.dados ? (
                <>
                  <NumeroDoTopo rotulo="Tráfego orgânico mensal" valor={compacto(visao.dados.trafegoOrganico)} dica="Visitas estimadas vindas do Google Brasil" />
                  <NumeroDoTopo rotulo="Palavras-chave orgânicas" valor={compacto(visao.dados.palavrasOrganicas)} />
                  <NumeroDoTopo rotulo="Backlinks" valor={compacto(visao.dados.backlinks)} />
                </>
              ) : visao.carregando ? (
                <>
                  <Skeleton className="h-12" />
                  <Skeleton className="h-12" />
                  <Skeleton className="h-12" />
                </>
              ) : null}
              <NumeroDoTopo rotulo="Problemas encontrados" valor={numero(totalDeProblemas)} dica="Soma das páginas em cada problema" />
            </dl>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <WidgetCartao w={status} />
        <Card className="min-w-0 gap-3">
          <CardHeader>
            <CardTitle className="font-semibold">Principais problemas</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {comProblema.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum problema nas páginas lidas.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border/70">
                {comProblema.slice(0, 3).map((p) => (
                  <li key={p.id} className="flex items-baseline justify-between gap-3 py-2 text-sm first:pt-0">
                    <span>
                      <span className="font-medium tabular-nums">{numero(p.quantas)} {p.quantas === 1 ? "página" : "páginas"}</span> · {p.rotulo}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">{NOME_DA_GRAVIDADE[p.gravidade]}</span>
                  </li>
                ))}
              </ul>
            )}
            {comProblema.length > 0 && (
              <a href="#problemas" className={cn(LINK, "text-sm")}>
                Ver todos os problemas
              </a>
            )}
            <div className="flex flex-col gap-2 border-t pt-3">
              <h3 className="text-sm font-medium">Checagens do site</h3>
              <dl className="grid grid-cols-1 gap-1.5 text-sm sm:grid-cols-3">
                <Checagem rotulo="Sitemap" ok={resumo.sitemap} />
                <Checagem rotulo="robots.txt" ok={resumo.robots} />
                <Checagem rotulo="HTTPS" ok={resumo.https} />
              </dl>
            </div>
          </CardContent>
        </Card>
      </div>

      <VelocidadeDoSite dominio={auditoria.dominio} velocidade={resumo.velocidade} />
      <Problemas problemas={resumo.problemas} />
      <PaginasComProblema auditoria={auditoria} resumo={resumo} />
    </div>
  )
}

function Checagem({ rotulo, ok }: { rotulo: string; ok: boolean | null }) {
  return (
    <div className="flex items-baseline justify-between gap-2 sm:flex-col sm:gap-0.5">
      <dt className="text-muted-foreground">{rotulo}</dt>
      <dd className={cn("font-medium", ok === false && "text-bad", ok === null && "font-normal text-muted-foreground")}>
        {ok === null ? "sem leitura" : ok ? "Encontrado" : "Não encontrado"}
      </dd>
    </div>
  )
}

// ─── Velocidade ──────────────────────────────────────────────────────────────────────────────────────────────

function VelocidadeDoSite({ dominio, velocidade }: { dominio: string; velocidade: Resumo["velocidade"] }) {
  const [params, setParams] = useSearchParams()
  const aparelho = params.get("aparelho") === "celular" ? "celular" : "computador"
  const v = velocidade[aparelho]
  const escolher = (a: "computador" | "celular") =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p)
        if (a === "computador") n.delete("aparelho")
        else n.set("aparelho", a)
        return n
      },
      { replace: true },
    )
  return (
    <Card className="min-w-0 gap-4">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <CardTitle className="font-semibold">Velocidade do site</CardTitle>
          <CardDescription className="max-w-prose">Medida na página inicial de {dominio}: quanto o conteúdo principal demora, quanto a página trava ao clique e quanto o layout pula.</CardDescription>
        </div>
        <div role="group" aria-label="Aparelho" className="flex shrink-0 gap-1">
          {(["computador", "celular"] as const).map((a) => (
            <Button key={a} variant={aparelho === a ? "secondary" : "ghost"} size="sm" aria-pressed={aparelho === a} onClick={() => escolher(a)}>
              {a === "computador" ? "Computador" : "Celular"}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        {!v ? (
          <Lacuna titulo={`Sem leitura no ${aparelho}`}>A medição de velocidade não respondeu nesta auditoria. Ela sai de novo na próxima.</Lacuna>
        ) : (
          <MedidasDeVelocidade v={v} />
        )}
      </CardContent>
    </Card>
  )
}

function MedidasDeVelocidade({ v }: { v: Velocidade }) {
  const medidas = [
    {
      titulo: "Carregamento",
      texto: "Quanto o conteúdo principal demora para aparecer.",
      valor: v.carregamento === null ? null : `${decimal(v.carregamento, 2)}${NBSP}s`,
      faixa: faixaAte(v.carregamento, 2.5, 4),
      ideal: `Ideal: até 2,5${NBSP}s`,
    },
    {
      titulo: "Interatividade",
      texto: "Quanto a página fica sem responder a um clique ou toque.",
      valor: v.interatividade === null ? null : `${numero(v.interatividade)}${NBSP}ms`,
      faixa: faixaAte(v.interatividade, 200, 500),
      ideal: `Ideal: até 200${NBSP}ms`,
    },
    {
      titulo: "Estabilidade visual",
      texto: "Quanto o layout muda de lugar enquanto carrega.",
      valor: v.estabilidade === null ? null : decimal(v.estabilidade, 2),
      faixa: faixaAte(v.estabilidade, 0.1, 0.25),
      ideal: "Ideal: até 0,1",
    },
  ]
  return (
    <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
      <div className="flex flex-col gap-1.5">
        <dl className="flex flex-col gap-1.5">
          <NumeroDoTopo rotulo="Nota de velocidade" valor={v.nota ?? "—"} dica="De 0 a 100, pelo Lighthouse" />
        </dl>
        <SeloDaFaixa faixa={faixaDaVelocidade(v.nota)} />
        <p className="text-xs text-muted-foreground">De 0 a 100. Ótimo a partir de 90.</p>
      </div>
      {medidas.map((m) => (
        <div key={m.titulo} className="flex flex-col gap-1.5">
          <dl className="flex flex-col gap-1.5">
            <NumeroDoTopo rotulo={m.titulo} valor={m.valor ?? "—"} />
          </dl>
          <SeloDaFaixa faixa={m.faixa} />
          <p className="text-xs text-muted-foreground">
            {m.texto} {m.ideal}.
          </p>
        </div>
      ))}
    </div>
  )
}

// ─── Problemas ───────────────────────────────────────────────────────────────────────────────────────────────

function Problemas({ problemas }: { problemas: Resumo["problemas"] }) {
  const [params, setParams] = useSearchParams()
  const aba = GRAVIDADES.find((g) => g.id === params.get("gravidade"))?.id ?? "todos"
  const daAba = problemas.filter((p) => aba === "todos" || p.gravidade === aba)
  const abertos = daAba.filter((p) => p.quantas > 0)
  const aprovados = daAba.filter((p) => p.quantas === 0)
  const contar = (g: (typeof GRAVIDADES)[number]["id"]) => problemas.filter((p) => p.quantas > 0 && (g === "todos" || p.gravidade === g)).length
  const escolher = (g: string) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p)
        if (g === "todos") n.delete("gravidade")
        else n.set("gravidade", g)
        return n
      },
      { replace: true },
    )

  return (
    <section id="problemas" aria-labelledby="titulo-dos-problemas" className="flex scroll-mt-6 flex-col gap-3">
      <h2 id="titulo-dos-problemas" className="font-heading text-base font-semibold tracking-tight">
        Problemas de SEO
      </h2>
      <Tabs value={aba} onValueChange={(v) => escolher(String(v))}>
        <TabsList variant="line" className="max-w-full overflow-x-auto">
          {GRAVIDADES.map((g) => (
            <TabsTrigger key={g.id} value={g.id}>
              {g.rotulo}
              <span className="text-xs font-normal text-muted-foreground tabular-nums">{contar(g.id)}</span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <Card className="min-w-0 gap-0 py-0">
        {abertos.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted-foreground">Nenhum problema desse tipo nas páginas lidas.</p>
        ) : (
          <ul className="divide-y divide-border/70">
            {abertos.map((p) => (
              <li key={p.id}>
                <Collapsible className="flex flex-col gap-2 px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
                    <p className="min-w-0 text-sm">
                      <span className="font-medium tabular-nums">
                        {numero(p.quantas)} {p.quantas === 1 ? "página" : "páginas"}
                      </span>{" "}
                      · {p.rotulo}
                    </p>
                    <div className="flex items-center gap-3">
                      <span className={cn("text-xs", p.gravidade === "critico" ? "font-medium text-bad" : "text-muted-foreground")}>{NOME_DA_GRAVIDADE[p.gravidade]}</span>
                      <CollapsibleTrigger render={<Button variant="ghost" size="xs" className="group/como" />}>
                        Como resolver
                        <ChevronDown aria-hidden data-icon="inline-end" className="transition-transform group-data-[panel-open]/como:rotate-180" />
                      </CollapsibleTrigger>
                    </div>
                  </div>
                  <CollapsibleContent>
                    <p className="max-w-prose rounded-md bg-muted/60 px-3 py-2 text-sm">{p.como}</p>
                  </CollapsibleContent>
                </Collapsible>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {aprovados.length > 0 && (
        <Card className="min-w-0 gap-3">
          <CardHeader>
            <CardTitle className="font-semibold">Verificações aprovadas</CardTitle>
            <CardDescription>Nenhuma página lida tem estes problemas.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              {aprovados.map((p) => (
                <li key={p.id} className="flex items-start gap-2">
                  <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-good" />
                  <span>
                    {p.rotulo}
                    <span className="sr-only">: aprovado</span>
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </section>
  )
}

// ─── Páginas com problema ────────────────────────────────────────────────────────────────────────────────────

type Coluna = "url" | "status" | "nota" | "problemas"
type Dir = "asc" | "desc"

function PaginasComProblema({ auditoria, resumo }: { auditoria: Auditoria; resumo: Resumo }) {
  const [ordem, setOrdem] = useState<{ col: Coluna; dir: Dir }>({ col: "nota", dir: "asc" })
  const [todas, setTodas] = useState(false)
  const rotulo = new Map(resumo.problemas.map((p) => [p.id, p.rotulo]))
  const valor: Record<Coluna, (p: Auditoria["paginas"][number]) => number | string | null> = {
    url: (p) => caminhoDaUrl(p.url),
    status: (p) => p.status,
    nota: (p) => p.nota,
    problemas: (p) => p.problemas.length,
  }
  const linhas = [...auditoria.paginas].sort((a, b) => {
    const va = valor[ordem.col](a)
    const vb = valor[ordem.col](b)
    if (va === null && vb === null) return 0
    if (va === null) return 1
    if (vb === null) return -1
    const c = typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb), "pt-BR")
    return ordem.dir === "asc" ? c : -c
  })
  const visiveis = todas ? linhas : linhas.slice(0, LINHAS)
  const alternar = (col: Coluna) => setOrdem((o) => (o.col === col ? { col, dir: o.dir === "asc" ? "desc" : "asc" } : { col, dir: col === "problemas" ? "desc" : "asc" }))
  const cabeca = (col: Coluna, texto: string, direita = false) => (
    <TableHead scope="col" aria-sort={ordem.col === col ? (ordem.dir === "asc" ? "ascending" : "descending") : "none"} className={cn("h-9 text-xs", direita && "text-right")}>
      <div className={cn("flex", direita && "justify-end")}>
        <SortHeader label={texto} sorted={ordem.col === col ? ordem.dir : false} onClick={() => alternar(col)} />
      </div>
    </TableHead>
  )

  return (
    <section aria-labelledby="paginas-com-problema" className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <h2 id="paginas-com-problema" className="font-heading text-base font-semibold tracking-tight">
          Páginas com problema
        </h2>
        <p className="text-xs text-muted-foreground">Da nota mais baixa para a mais alta</p>
      </div>
      {linhas.length === 0 ? (
        <Lacuna titulo="Nenhuma página com problema">Todas as páginas lidas passaram nas verificações.</Lacuna>
      ) : (
        <Card className="min-w-0 gap-0 py-0">
          <Table className="text-sm" aria-label="Páginas com problema">
            <TableHeader className="bg-muted/40">
              <TableRow className="hover:bg-transparent">
                {cabeca("url", "Página")}
                {cabeca("status", "Status", true)}
                {cabeca("nota", "Nota", true)}
                {cabeca("problemas", "Problemas")}
              </TableRow>
            </TableHeader>
            <TableBody>
              {visiveis.map((p) => (
                <TableRow key={p.url}>
                  <TableCell className="max-w-72 min-w-44">
                    <a href={p.url} target="_blank" rel="noreferrer" className={cn(LINK, "block truncate")} title={p.url}>
                      {caminhoDaUrl(p.url)}
                    </a>
                  </TableCell>
                  <TableCell className={cn("text-right tabular-nums", p.status !== null && p.status >= 400 && "font-medium text-bad")}>{p.status ?? "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{p.nota ?? "—"}</TableCell>
                  <TableCell className="min-w-64 whitespace-normal">
                    <ul className="flex flex-wrap gap-1">
                      {p.problemas.map((id) => (
                        <li key={id} className="rounded-sm bg-muted px-1.5 py-0.5 text-xs">
                          {rotulo.get(id) ?? id}
                        </li>
                      ))}
                    </ul>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {linhas.length > LINHAS && (
            <div className="flex items-center justify-between gap-3 border-t px-4 py-2.5 text-xs text-muted-foreground">
              <span className="tabular-nums">
                Mostrando {numero(visiveis.length)} de {numero(linhas.length)}
              </span>
              <Button variant="ghost" size="xs" onClick={() => setTodas((t) => !t)}>
                {todas ? "Mostrar menos" : "Mostrar todas"}
              </Button>
            </div>
          )}
        </Card>
      )}
    </section>
  )
}
