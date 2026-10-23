import { m } from "motion/react"
import { ArrowUpRight, Check, Minus } from "lucide-react"
import { Fragment, useMemo, useState, type ReactNode } from "react"
import { Link } from "react-router"

import { EstadoVazio } from "@/components/domain/estado-vazio"
import { TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { NumeroQueRola } from "@/components/movimento/numero-que-rola"
import { BarrasDaMarca, SinalDeTrabalho } from "@/components/movimento/sinal-de-trabalho"
import { CURVA, DURACAO, atrasoDaCascata } from "@/components/movimento/tokens"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { CabecalhoDaPagina } from "@/components/shell/cabecalho-da-pagina"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { WidgetCartao, WidgetPendente } from "@/components/widgets/widget"
import { BarraNaCelula, Variacao } from "@/features/competitors/componentes"
import { ConfiguracaoPendente } from "@/features/competitors/configuracao-pendente"
import { CABECA, LINK, NUMERO, PRIMEIRA, ULTIMA } from "@/features/competitors/estilo"
import { Favicon } from "@/features/competitors/favicon"
import { widgetsDoPainel } from "@/features/geo/widgets"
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
  type Motor,
  type MonitorDeGeo,
  type Painel,
} from "@/lib/conta/geo"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// 17G Monitor de GEO/AEO (PD-117 a PD-121): onde a marca aparece quando alguém pergunta ao ChatGPT, ao Gemini e ao
// Google com IA, frente aos concorrentes, com as respostas reais dos apps (DataForSEO), uma coleta por semana e o
// "Rodar agora". No topo, a presença da marca com a participação de voz em barra empilhada e a presença em cada IA com o
// logotipo dela (PD-177); por pergunta, ✓ quando cita e − quando não, com a resposta na gaveta; fontes com o ícone do
// site e a barra de contagem; recomendações. Sem posição média (PD-121). Perguntas, marcas e IAs ficam em /geo/perguntas
// (17G.1). Sem a DataForSEO, a Configuração pendente com a prévia das IAs (PD-176): nenhum número de exemplo.

export function GeoScreen() {
  return empresaAberta ? <MonitorDaEmpresa empresa={empresaAberta} /> : null
}

const TITULO = "Monitor de GEO/AEO"

/** O site de cada IA, para o logotipo (o ícone do site, PD-177). */
const SITE_DO_MOTOR: Record<Motor, string> = {
  chatgpt: "chatgpt.com",
  gemini: "gemini.google.com",
  google_resumo: "google.com",
  google_modo_ia: "google.com",
}

const PCT = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 })
/** "37,5%": a presença com uma casa, quando tem. */
const pct = (v: number | null) => (v === null ? "—" : `${PCT.format(v)}%`)
/** A diferença em pontos percentuais para a coleta anterior, como tag: "9 p.p." com a seta do sentido. */
function pontos(atual: number | null, anterior: number | null): { texto: string; tom: "bom" | "ruim" | "neutro"; nome: string } | null {
  if (atual === null || anterior === null) return null
  const d = Math.round(atual - anterior)
  if (d === 0) return { texto: "igual", tom: "neutro", nome: "igual à coleta anterior" }
  return { texto: `${Math.abs(d)} p.p.`, tom: d > 0 ? "bom" : "ruim", nome: `${d > 0 ? "subiu" : "caiu"} ${Math.abs(d)} pontos percentuais desde a coleta anterior` }
}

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
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <Cabecalho empresa={empresa.id} dados={dados} recarregar={recarregar} />
      {dados.coleta === "pendente" || (dados.coleta === "parada" && !p) ? (
        <Pendente dados={dados} />
      ) : (
        <>
          {dados.coleta === "parada" ? <AvisoDaParada dados={dados} /> : <AvisoDaColeta dados={dados} />}
          {dados.perguntas.length === 0 ? <Comecar /> : !p ? <SemColeta dados={dados} /> : <PainelDoGeo painel={p} abrir={setAberta} />}
        </>
      )}
      <Resposta id={aberta} fechar={() => setAberta(null)} propria={dados.marcas.find((m) => m.tipo === "propria")?.id ?? null} />
    </div>
  )
}

function Carregando() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8" aria-busy="true" aria-label="Carregando o monitor">
      <div className="flex flex-col gap-2">
        <h1 className={TIPO.titulo}>{TITULO}</h1>
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Skeleton className="h-72 rounded-xl lg:col-span-5" />
        <div className="grid grid-cols-2 gap-4 lg:col-span-7">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[8.5rem] rounded-xl" />
          ))}
        </div>
      </div>
      <Skeleton className="h-80 rounded-xl" />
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
    // A coleta mostrada com respostas que falharam (PD-221): o número fica honesto sobre a base.
    ultima && ultima.falhas > 0 ? `${ultima.falhas} de ${ultima.respostas} respostas falharam` : null,
    dados.monitor.ativo && dados.monitor.proximaEm ? `próxima ${diaDaSemana(dados.monitor.proximaEm)}` : "agenda desligada",
  ].filter(Boolean)
  const podeEm = dados.podeRodarEm ? new Date(dados.podeRodarEm) : null
  const bloqueio =
    dados.coleta === "pendente" ? "A coleta ainda não está configurada."
    : dados.coleta === "parada" ? "A coleta está parada do nosso lado."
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
    <CabecalhoDaPagina
      titulo={TITULO}
      resumo={partes.join(" · ")}
      acoes={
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
            <p id="geo-bloqueio" className={cn("text-xs", falha ? "text-bad" : "text-muted-foreground")} role={falha ? "alert" : undefined}>
              {falha ?? bloqueio}
            </p>
          )}
        </div>
      }
    />
  )
}

/**
 * Sem a DataForSEO, ou com ela parada do nosso lado e sem coleta para mostrar (PD-176 · PD-221): a prévia das IAs que o
 * monitor vai ler e o que a pessoa faz agora. A parada é da plataforma: a pessoa não tem o que consertar.
 */
function Pendente({ dados }: { dados: MonitorDeGeo }) {
  const n = dados.perguntas.filter((q) => q.ativa).length
  const motores = (dados.monitor.motores.length ? dados.monitor.motores : [...MOTORES]).map((m) => ({ nome: NOME_DO_MOTOR[m], dominio: SITE_DO_MOTOR[m] }))
  const parada = dados.coleta === "parada" ? dados.fonteParada : null
  return (
    <>
    <ConfiguracaoPendente
      titulo={parada ? "Coleta parada do nosso lado" : undefined}
      texto={
        parada
          ? `A coleta está parada do nosso lado desde ${dataCurta(parada.desde)}. ${n === 0 ? "Monte as perguntas: a primeira coleta sai assim que ela voltar." : n === 1 ? "A pergunta entra assim que ela voltar." : `As ${n} perguntas entram assim que ela voltar.`}`
          : n > 0
          ? `A coleta das respostas das IAs liga quando a plataforma terminar de configurar a fonte. ${n === 1 ? "A pergunta já está pronta" : `As ${n} perguntas já estão prontas`} para a primeira coleta.`
          : "A coleta das respostas das IAs liga quando a plataforma terminar de configurar a fonte. Você já pode montar as perguntas e as marcas: a primeira coleta sai assim que ela estiver pronta."
      }
      previa={{ tipo: "motores", motores }}
      acao={
        dados.perguntas.length === 0 ? (
          <Link to="/geo/perguntas" className={cn(buttonVariants({ size: "sm" }))}>
            Escolher as perguntas
          </Link>
        ) : (
          <Link to="/geo/perguntas" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            Revisar as perguntas
          </Link>
        )
      }
    />
    <PerguntasProntas dados={dados} titulo={dados.rodadas.length ? "Perguntas da próxima coleta" : "Perguntas da primeira coleta"} />
    </>
  )
}

/** Sem coleta ainda: as perguntas ligadas, por tema, com o lugar de cada IA em tracejado (a resposta chega ali). */
function PerguntasProntas({ dados, titulo }: { dados: MonitorDeGeo; titulo: string }) {
  const ativas = dados.perguntas.filter((q) => q.ativa)
  if (!ativas.length) return null
  const motores = dados.monitor.motores.length ? dados.monitor.motores : [...MOTORES]
  const nomeDoTema = (id: string | null) => dados.temas.find((t) => t.id === id)?.nome ?? ""
  const ordenadas = [...ativas].sort((a, b) => (nomeDoTema(a.tema) || "~").localeCompare(nomeDoTema(b.tema) || "~") || a.texto.localeCompare(b.texto))
  const visiveis = ordenadas.slice(0, 8)
  const temas = [...new Set(visiveis.map((q) => nomeDoTema(q.tema)))]
  return (
    <section aria-labelledby="perguntas-prontas" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="perguntas-prontas" className={TIPO.secao}>
          {titulo}
        </h2>
        <Link to="/geo/perguntas" className={cn("text-sm", LINK)}>
          {ativas.length > visiveis.length ? `Ver as ${ativas.length}` : "Perguntas e marcas"}
        </Link>
      </div>
      <Card className="gap-0 py-0">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className={cn(CABECA, PRIMEIRA)}>Pergunta</TableHead>
              {motores.map((m) => (
                <TableHead key={m} className={cn(CABECA, "max-md:hidden")}>
                  <span className="inline-flex items-center gap-1.5">
                    <Favicon dominio={SITE_DO_MOTOR[m]} nome={NOME_DO_MOTOR[m]} className="size-3.5" />
                    {NOME_DO_MOTOR[m]}
                  </span>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {temas.map((t) => (
              <Fragment key={t}>
                {temas.length > 1 && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={motores.length + 1} className={cn(PRIMEIRA, "h-8 bg-muted/30 py-1 text-xs font-semibold text-ink-2")}>
                      {t || "Sem tema"}
                    </TableCell>
                  </TableRow>
                )}
                {visiveis
                  .filter((q) => nomeDoTema(q.tema) === t)
                  .map((q) => (
                    <TableRow key={q.id} className="hover:bg-muted/60">
                      <TableCell className={cn(PRIMEIRA, "max-w-96 py-2.5 whitespace-normal")}>{q.texto}</TableCell>
                      {motores.map((m) => (
                        <TableCell key={m} className="max-md:hidden">
                          <span aria-hidden className="block h-4 w-16 border-b-2 border-dashed border-brand-slate" />
                          <span className="sr-only">Sem coleta ainda</span>
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </Card>
    </section>
  )
}

/** A coleta em andamento (as barras trabalhando e o progresso) ou a última que falhou. */
function AvisoDaColeta({ dados }: { dados: MonitorDeGeo }) {
  const aberta = dados.rodadas.find((r) => r.estado === "pedida" || r.estado === "coletando" || r.estado === "analisando")
  if (aberta) {
    const feito = aberta.respostas ? Math.round((100 * aberta.prontas) / aberta.respostas) : 0
    return (
      <Card size="sm" className="gap-3 px-5">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <SinalDeTrabalho fase={aberta.estado === "analisando" ? "Escrevendo as recomendações…" : "Coletando as respostas das IAs…"} className="text-sm font-medium" />
          <span className="text-[13px]/[18px] text-muted-foreground tabular-nums">
            {aberta.respostas ? `${aberta.prontas} de ${aberta.respostas} respostas` : "na fila"}, pode levar até 1 hora
          </span>
        </div>
        <Progress value={feito} aria-label="Andamento da coleta" />
      </Card>
    )
  }
  const ultima = dados.rodadas[0]
  if (ultima?.estado === "erro") {
    const motivo = ultima.erro ? MOTIVO_DA_FALHA[ultima.erro] : undefined
    const proxima = dados.monitor.ativo && dados.monitor.proximaEm ? `A próxima sai ${diaDaSemana(dados.monitor.proximaEm)}.` : "A agenda está desligada: use Rodar agora."
    return (
      <p role="status" className="rounded-xl bg-warn-subtle px-4 py-3 text-sm text-warn-strong">
        {motivo ? (
          <span>
            <span className="font-semibold">A coleta de {dataCurta(ultima.criadaEm)} não rodou:</span> {motivo}
          </span>
        ) : (
          <span>
            <span className="font-semibold">A coleta de {dataCurta(ultima.criadaEm)} não trouxe respostas.</span> {proxima}
          </span>
        )}
      </p>
    )
  }
  return null
}

/** Quando a DataForSEO recusou pela conta da plataforma: tentar de novo não resolve, e a pessoa sabe a quem avisar. */
const MOTIVO_DA_FALHA: Record<string, string> = {
  dataforseo_nao_verificada: "a DataForSEO, a fonte das respostas, só libera a coleta depois que a conta da plataforma é verificada. Avise a equipe da The Growth.",
  dataforseo_sem_saldo: "a conta da plataforma na DataForSEO, a fonte das respostas, ficou sem saldo. Avise a equipe da The Growth.",
  dataforseo_recusada: "a DataForSEO, a fonte das respostas, recusou o acesso da plataforma. Avise a equipe da The Growth.",
}

/** A coleta parada do nosso lado com um painel antigo na tela (PD-221): uma linha acima dele, sem alarme. */
function AvisoDaParada({ dados }: { dados: MonitorDeGeo }) {
  if (!dados.fonteParada) return null
  const n = dados.perguntas.filter((q) => q.ativa).length
  return (
    <Card size="sm" role="status" className="flex-row items-center gap-3 px-5">
      <BarrasDaMarca modo="parado" className="size-5 shrink-0" />
      <p className="text-sm">
        <span className="font-medium">A coleta está parada do nosso lado desde {dataCurta(dados.fonteParada.desde)}.</span>{" "}
        <span className="text-muted-foreground">
          {n === 1 ? "A pergunta entra" : `As ${n} perguntas entram`} assim que ela voltar. Abaixo, a última coleta pronta.
        </span>
      </p>
    </Card>
  )
}

/** O vazio da base (EstadoVazio) num cartão, com o contorno da tabela por pergunta atrás da mensagem. */
function Vazio({ titulo, children, acao }: { titulo: string; children: ReactNode; acao?: ReactNode }) {
  return (
    <Card className="py-0">
      <EstadoVazio titulo={titulo} acao={acao} forma="tabela">
        {children}
      </EstadoVazio>
    </Card>
  )
}

function Comecar() {
  return (
    <Vazio
      titulo="Comece pelas perguntas"
      acao={
        <Link to="/geo/perguntas" className={cn(buttonVariants({ size: "sm" }))}>
          Escolher as perguntas
        </Link>
      }
    >
      Escolha o que os clientes perguntam ao ChatGPT, ao Gemini e ao Google antes de comprar. Toda semana o monitor mostra se a sua marca aparece, quem aparece no lugar e que sites as IAs citam.
    </Vazio>
  )
}

function SemColeta({ dados }: { dados: MonitorDeGeo }) {
  const aberta = dados.rodadas.some((r) => r.estado === "pedida" || r.estado === "coletando" || r.estado === "analisando")
  // Fechou pronta sem painel: nenhuma IA respondeu às perguntas ligadas.
  const pronta = dados.rodadas.find((r) => r.estado === "pronta")
  if (pronta && !aberta) {
    return <Vazio titulo="A coleta não trouxe respostas">Na coleta de {dataCurta(pronta.criadaEm)}, nenhuma IA respondeu às perguntas ligadas. A próxima sai na agenda, ou use Rodar agora.</Vazio>
  }
  // Já houve coleta (aberta ou que falhou): as perguntas que entram, nunca "Nenhuma coleta ainda" (PD-221).
  if (dados.rodadas.length) {
    return <PerguntasProntas dados={dados} titulo={aberta ? "Perguntas desta coleta" : "Perguntas da próxima coleta"} />
  }
  return (
    <Vazio titulo="Nenhuma coleta ainda">
      {dados.monitor.ativo && dados.monitor.proximaEm ? `A primeira sai ${diaDaSemana(dados.monitor.proximaEm)}, ou agora, em Rodar agora.` : "A agenda está desligada: use Rodar agora ou ligue a agenda em Perguntas e marcas."}
    </Vazio>
  )
}

/** O painel da última coleta. */
function PainelDoGeo({ painel: p, abrir }: { painel: Painel; abrir: (id: string) => void }) {
  const w = useMemo(() => widgetsDoPainel(p), [p])
  return (
    <>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <PresencaDaMarca painel={p} className="lg:col-span-5" />
        <PresencaPorIa painel={p} className="lg:col-span-7" />
      </div>
      <Perguntas painel={p} abrir={abrir} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {w.quem && (
          <WidgetCartao
            w={{ ...w.quem, largura: 6 }}
            extra={
              p.marcas.some((m) => m.tipo === "outra") ? (
                <Link to="/geo/perguntas#marcas" className="text-link underline-offset-2 hover:underline">
                  Acompanhar outra marca
                </Link>
              ) : undefined
            }
          />
        )}
        {w.evolucao ? (
          <WidgetCartao w={{ ...w.evolucao, largura: w.quem ? 6 : 12 }} />
        ) : (
          <WidgetPendente titulo="Evolução da presença" estado="vazio" rodape="A linha aparece a partir da segunda coleta." altura="h-24" largura={w.quem ? 6 : 12} />
        )}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
        <Fontes painel={p} className="lg:col-span-7" />
        <Recomendacoes painel={p} className="lg:col-span-5" />
      </div>
    </>
  )
}

/** As cores da participação de voz: a sua marca no azul do "agora", os concorrentes nas séries extras, o resto em névoa. */
const COR_DA_MARCA = ["bg-chart-1", "bg-chart-3", "bg-chart-4", "bg-chart-2"]

/** Presença da marca (o número grande que rola) e a participação de voz em barra empilhada que cresce uma vez. */
function PresencaDaMarca({ painel: p, className }: { painel: Painel; className?: string }) {
  const d = pontos(p.presenca.valor, p.presenca.anterior)
  const comVoce = Math.round(((p.presenca.valor ?? 0) * p.presenca.base) / 100)
  const marcas = [...p.marcas].filter((m) => (m.participacao ?? 0) > 0).sort((a, b) => (b.tipo === "propria" ? 1 : 0) - (a.tipo === "propria" ? 1 : 0) || (b.participacao ?? 0) - (a.participacao ?? 0))
  const fatias = marcas.slice(0, 5).map((m, i) => {
    const outros = marcas.slice(0, i).filter((x) => x.tipo !== "propria").length
    return { nome: m.tipo === "propria" ? `${m.nome} (você)` : m.nome, valor: m.participacao ?? 0, cor: m.tipo === "propria" ? "bg-chart-5" : (COR_DA_MARCA[outros] ?? "bg-brand-slate") }
  })
  const resto = Math.max(0, 100 - fatias.reduce((s, f) => s + f.valor, 0))
  if (resto >= 1) fatias.push({ nome: "Outras", valor: resto, cor: "bg-brand-slate/50" })
  return (
    <Card className={cn("gap-5 px-6", className)} role="region" aria-labelledby="presenca-da-marca">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="presenca-da-marca" className={TIPO.tituloDoCartao}>
          Presença da marca
        </h2>
        <span className="text-xs text-muted-foreground">coleta de {dataCurta(p.rodada.em)}</span>
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <NumeroQueRola valor={pct(p.presenca.valor)} className={TIPO.numeroDestaque} />
          {d && (
            <span title={d.nome}>
              <Variacao texto={d.texto} tom={d.tom} />
              <span className="sr-only">, {d.nome}</span>
            </span>
          )}
        </div>
        <p className="text-sm text-ink-2">
          A marca aparece em {comVoce} de {p.presenca.base} respostas das IAs.
        </p>
      </div>
      {fatias.length > 0 && (
        <div className="flex flex-col gap-3 border-t border-border pt-5">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-[13px]/[18px] font-medium text-muted-foreground">Participação de voz</h3>
            <span className="text-[13px]/[18px] font-semibold tabular-nums">{pct(p.participacao.valor)}</span>
          </div>
          <m.div
            aria-hidden
            className="flex h-2.5 origin-left gap-0.5 overflow-hidden rounded-full"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: DURACAO.dado, ease: CURVA.chegada, delay: 0.15 }}
          >
            {fatias.map((f) => (
              <span key={f.nome} className={cn("h-full first:rounded-l-full last:rounded-r-full", f.cor)} style={{ width: `${f.valor}%` }} />
            ))}
          </m.div>
          <ul className="grid grid-cols-1 gap-x-4 gap-y-1.5 text-[13px]/[18px] sm:grid-cols-2">
            {fatias.map((f) => (
              <li key={f.nome} className="flex min-w-0 items-center gap-2">
                <span aria-hidden className={cn("size-2 shrink-0 rounded-full", f.cor)} />
                <span className={cn("truncate", f.nome.endsWith("(você)") ? "font-medium" : "text-ink-2")}>{f.nome}</span>
                <span className="ml-auto tabular-nums text-muted-foreground">{pct(f.valor)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  )
}

/** A presença em cada IA, com o logotipo dela, a variação e a barra que cresce uma vez. */
function PresencaPorIa({ painel: p, className }: { painel: Painel; className?: string }) {
  return (
    <section aria-labelledby="presenca-por-ia" className={cn("flex min-w-0 flex-col", className)}>
      <h2 id="presenca-por-ia" className="sr-only">
        Presença por IA
      </h2>
      <ul className="grid h-full grid-cols-1 gap-4 sm:grid-cols-2">
        {p.porMotor.map((x, i) => {
          const d = pontos(x.presenca.valor, x.anterior)
          const semBase = x.presenca.base === 0
          return (
            <li key={x.motor} className="flex flex-col gap-3 rounded-xl bg-card p-5 shadow-xs ring-1 ring-foreground/10">
              <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
                <Favicon dominio={SITE_DO_MOTOR[x.motor]} nome={NOME_DO_MOTOR[x.motor]} className="size-5" />
                <span className="truncate">{NOME_DO_MOTOR[x.motor]}</span>
              </span>
              {semBase ? (
                <p className="text-sm text-muted-foreground">Sem resposta de IA nesta coleta.</p>
              ) : (
                <>
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <NumeroQueRola valor={pct(x.presenca.valor)} className={TIPO.kpi} />
                    {d && (
                      <span title={d.nome}>
                        <Variacao texto={d.texto} tom={d.tom} />
                        <span className="sr-only">, {d.nome}</span>
                      </span>
                    )}
                  </span>
                  <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <m.span
                      className="block h-full origin-left rounded-full bg-chart-5"
                      style={{ width: `${Math.max(2, x.presenca.valor ?? 0)}%` }}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: DURACAO.dado, ease: CURVA.chegada, delay: 0.15 + atrasoDaCascata(i) }}
                    />
                  </span>
                  <span className="text-xs text-muted-foreground">
                    em {Math.round(((x.presenca.valor ?? 0) * x.presenca.base) / 100)} de {x.presenca.base} respostas
                    {x.semIa > 0 && `, ${x.semIa} sem resposta de IA`}
                  </span>
                </>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Celula({ estado, quem }: { estado: EstadoNaPergunta; quem: string[] }) {
  if (estado === "aparece")
    return (
      <span className="inline-flex items-center gap-1.5 font-medium text-good">
        <span aria-hidden className="inline-flex size-4 items-center justify-center rounded-full bg-good-subtle">
          <Check className="size-3" strokeWidth={2.5} />
        </span>
        Aparece
      </span>
    )
  if (estado === "nao_aparece")
    return (
      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
        <Minus aria-hidden className="size-4" />
        {quem.length ? "Não aparece" : "Nenhuma marca"}
      </span>
    )
  return <span className="text-muted-foreground">{estado === "sem_resposta" ? "Sem IA" : estado === "erro" ? "Falhou" : "Coletando"}</span>
}

/** Por pergunta, em cada IA: aparece ou não aparece, e quem aparece. A célula abre a resposta. */
function Perguntas({ painel: p, abrir }: { painel: Painel; abrir: (id: string) => void }) {
  const motores = MOTORES.filter((m) => p.porMotor.some((x) => x.motor === m))
  const ordenadas = useMemo(() => [...p.perguntas].sort((a, b) => (a.tema ?? "~").localeCompare(b.tema ?? "~") || a.texto.localeCompare(b.texto)), [p.perguntas])
  const temas = [...new Set(ordenadas.map((q) => q.tema ?? ""))]
  return (
    <section aria-labelledby="por-pergunta" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="por-pergunta" className={TIPO.secao}>
          Por pergunta
        </h2>
        <span className="text-xs text-muted-foreground">Abra a célula para ler a resposta</span>
      </div>
      <Card className="gap-0 py-0">
        <div className="hidden md:block">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={cn(CABECA, PRIMEIRA)}>Pergunta</TableHead>
                {motores.map((m) => (
                  <TableHead key={m} className={CABECA}>
                    <span className="inline-flex items-center gap-1.5">
                      <Favicon dominio={SITE_DO_MOTOR[m]} nome={NOME_DO_MOTOR[m]} className="size-3.5" />
                      {NOME_DO_MOTOR[m]}
                    </span>
                  </TableHead>
                ))}
                <TableHead className={cn(CABECA, ULTIMA)}>Quem aparece</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {temas.map((t) => (
                <Fragment key={t}>
                  {temas.length > 1 && (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={motores.length + 2} className={cn(PRIMEIRA, "h-8 bg-muted/30 py-1 text-xs font-semibold text-ink-2")}>
                        {t || "Sem tema"}
                      </TableCell>
                    </TableRow>
                  )}
                  {ordenadas
                    .filter((q) => (q.tema ?? "") === t)
                    .map((q) => {
                      const quem = [...new Set(motores.flatMap((m) => q.motores[m]?.quem ?? []))]
                      return (
                        <TableRow key={q.id ?? q.texto} className="hover:bg-muted/60">
                          <TableCell className={cn(PRIMEIRA, "max-w-80 py-2.5 whitespace-normal")}>{q.texto}</TableCell>
                          {motores.map((m) => {
                            const c = q.motores[m]
                            return (
                              <TableCell key={m} className="p-0">
                                {c ? (
                                  c.estado === "aparece" || c.estado === "nao_aparece" ? (
                                    <button
                                      type="button"
                                      onClick={() => abrir(c.resposta)}
                                      className="flex h-11 w-full items-center px-2 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                                      aria-label={`${NOME_DO_MOTOR[m]}: ${c.estado === "aparece" ? "aparece" : "não aparece"}. Ler a resposta`}
                                    >
                                      <Celula estado={c.estado} quem={c.quem} />
                                    </button>
                                  ) : (
                                    <span className="flex h-11 items-center px-2">
                                      <Celula estado={c.estado} quem={c.quem} />
                                    </span>
                                  )
                                ) : (
                                  <span className="flex h-11 items-center px-2 text-muted-foreground">—</span>
                                )}
                              </TableCell>
                            )
                          })}
                          <TableCell className={cn(ULTIMA, "max-w-64 text-[13px]/[18px] whitespace-normal text-ink-2")}>{quem.slice(0, 5).join(", ") || "—"}</TableCell>
                        </TableRow>
                      )
                    })}
                </Fragment>
              ))}
            </TableBody>
          </Table>
        </div>
        <ul className="flex flex-col divide-y divide-border md:hidden">
          {ordenadas.map((q) => (
            <li key={q.id ?? q.texto} className="flex flex-col gap-2 px-4 py-3 text-sm">
              <span className="font-medium">{q.texto}</span>
              <span className="flex flex-col gap-1.5 text-[13px]/[18px]">
                {motores.map((m) => {
                  const c = q.motores[m]
                  if (!c) return null
                  const conteudo = (
                    <>
                      <span className="flex min-w-0 items-center gap-1.5 text-ink-2">
                        <Favicon dominio={SITE_DO_MOTOR[m]} nome={NOME_DO_MOTOR[m]} className="size-3.5" />
                        <span className="truncate">{NOME_DO_MOTOR[m]}</span>
                      </span>
                      <Celula estado={c.estado} quem={c.quem} />
                    </>
                  )
                  return c.estado === "aparece" || c.estado === "nao_aparece" ? (
                    <button key={m} type="button" onClick={() => abrir(c.resposta)} className="flex items-center justify-between gap-3 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      {conteudo}
                    </button>
                  ) : (
                    <span key={m} className="flex items-center justify-between gap-3">
                      {conteudo}
                    </span>
                  )
                })}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  )
}

/** As fontes que as respostas usam: o site com o ícone, de quem é, a barra de contagem e a página mais citada. */
function Fontes({ painel: p, className }: { painel: Painel; className?: string }) {
  const lista = p.dominios.slice(0, 10)
  const mais = Math.max(0, ...lista.map((d) => d.respostas))
  return (
    <Card className={cn("gap-0 pb-0", className)} role="region" aria-labelledby="fontes-citadas">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-5 pb-4">
        <h2 id="fontes-citadas" className={TIPO.tituloDoCartao}>
          Fontes que as IAs citam
        </h2>
        <span className="text-xs text-muted-foreground tabular-nums">
          {p.fontes.dominios} sites em {p.fontes.respostasComFonte} respostas
        </span>
      </div>
      {lista.length === 0 ? (
        <p className="px-5 pb-5 text-sm text-muted-foreground">Nenhuma resposta desta coleta citou fonte.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className={cn(CABECA, PRIMEIRA)}>Site</TableHead>
              <TableHead className={cn(CABECA, NUMERO)}>Respostas</TableHead>
              <TableHead className={cn(CABECA, ULTIMA, "max-sm:hidden")}>Página mais citada</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lista.map((d) => {
              const pagina = d.paginas[0]
              return (
                <TableRow key={d.dominio} className="hover:bg-muted/60">
                  <TableCell className={cn(PRIMEIRA, "py-2.5")}>
                    <span className="flex min-w-0 items-center gap-2">
                      <Favicon dominio={d.dominio} />
                      <span className="truncate font-medium">{d.dominio}</span>
                      {d.marca && (
                        <span className={cn("shrink-0 rounded-[5.2px] px-1.5 py-0.5 text-[11px]/[14px] font-medium", d.marca.tipo === "propria" ? "bg-primary-subtle text-primary-hover" : "bg-muted text-ink-2")}>
                          {d.marca.tipo === "propria" ? "Seu site" : d.marca.nome}
                        </span>
                      )}
                    </span>
                  </TableCell>
                  <TableCell className="w-32">
                    <BarraNaCelula valor={d.respostas} maximo={mais}>
                      {d.respostas}
                    </BarraNaCelula>
                  </TableCell>
                  <TableCell className={cn(ULTIMA, "max-w-0 max-sm:hidden")}>
                    {pagina ? (
                      <a href={pagina.url} target="_blank" rel="noreferrer noopener" className="flex min-w-0 items-center gap-1 text-[13px]/[18px] text-ink-2 hover:text-link hover:underline">
                        <span className="truncate">{pagina.titulo ?? pagina.url.replace(/^https?:\/\//, "")}</span>
                        <ArrowUpRight aria-hidden className="size-3.5 shrink-0" />
                      </a>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}
    </Card>
  )
}

function Recomendacoes({ painel: p, className }: { painel: Painel; className?: string }) {
  return (
    <Card className={cn("gap-4 px-5", className)} role="region" aria-labelledby="recomendacoes">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id="recomendacoes" className={TIPO.tituloDoCartao}>
          Recomendações
        </h2>
        <span className="text-xs text-muted-foreground">{p.recomendacoes.origem === "ia" ? "pela IA, com esta coleta" : "pelas regras do monitor"}</span>
      </div>
      {p.recomendacoes.itens.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nada a recomendar nesta coleta.</p>
      ) : (
        <ol className="flex flex-col divide-y divide-border">
          {p.recomendacoes.itens.map((r, i) => (
            <li key={r.titulo} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-2 py-3 text-sm first:pt-0">
              <span className="font-display text-base leading-5 font-semibold text-muted-foreground tabular-nums">{i + 1}</span>
              <span className="flex flex-col gap-1">
                <span className="font-semibold">{r.titulo}</span>
                <span className="text-[13px]/[18px] text-muted-foreground">{r.porque}</span>
                <span className="text-ink-2">{r.acao}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border pt-4 text-sm text-muted-foreground">
        Para virar pauta de conteúdo:
        <Link to="/agents/content-plan" className={cn("text-sm", LINK)}>
          Abrir o Planejador de conteúdo
        </Link>
      </p>
    </Card>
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
    <div className="flex max-w-prose flex-col gap-3 text-[15px]/6">
      {limpo
        .split(/\n{2,}/)
        .filter((b) => b.trim())
        .map((bloco, i) => (
          <p key={i} className="whitespace-pre-line">
            {re
              ? bloco.split(re).map((parte, j) =>
                  j % 2 === 1 ? (
                    <mark key={j} className="rounded-[3px] bg-primary-subtle px-0.5 font-medium text-primary-hover">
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
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-[35rem]">
        <SheetHeader className="gap-2 border-b p-5 pr-12">
          {r && (
            <span className="flex items-center gap-2 text-[13px]/[18px] text-muted-foreground">
              <Favicon dominio={SITE_DO_MOTOR[r.motor]} nome={NOME_DO_MOTOR[r.motor]} />
              {[NOME_DO_MOTOR[r.motor], r.recebidaEm ? dataCurta(r.recebidaEm) : null, r.modelo].filter(Boolean).join(" · ")}
            </span>
          )}
          <SheetTitle className="text-base font-semibold text-pretty">{r?.pergunta ?? "Resposta"}</SheetTitle>
          <SheetDescription className={r ? "sr-only" : undefined}>{r ? `Resposta do ${NOME_DO_MOTOR[r.motor]}` : carregando ? "Carregando…" : ""}</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-6 p-5">
          {erro && !r && <p className="text-sm text-bad">Não foi possível abrir a resposta.</p>}
          {carregando && !r && <Skeleton className="h-40" />}
          {r && (
            <>
              <section aria-label="Marcas citadas" className="flex flex-col gap-2">
                <h3 className="text-[13px]/[18px] font-medium text-muted-foreground">Marcas citadas</h3>
                {r.mencoes.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhuma marca nesta resposta.</p>
                ) : (
                  <ul className="flex flex-wrap gap-1.5">
                    {r.mencoes.map((m) => (
                      <li key={m.nome} className={cn("rounded-[5.2px] px-2 py-0.5 text-xs", m.marca === propria ? "bg-primary-subtle font-medium text-primary-hover" : "bg-muted text-ink-2")}>
                        {m.nome}
                        {m.recomendada && <span className="ml-1 text-good">· recomendada</span>}
                        {m.tom === "negativo" && <span className="ml-1 text-bad">· tom negativo</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              {r.texto ? <TextoDaResposta texto={r.texto} destaques={daMarca} /> : <p className="text-sm text-muted-foreground">A IA não respondeu a esta pergunta.</p>}
              {r.citacoes.length > 0 && (
                <section aria-label="Fontes" className="flex flex-col gap-2 border-t border-border pt-5">
                  <h3 className="text-[13px]/[18px] font-medium text-muted-foreground">Fontes</h3>
                  <ul className="flex flex-col gap-2 text-sm">
                    {r.citacoes.map((c) => (
                      <li key={c.url}>
                        <a href={c.url} target="_blank" rel="noreferrer noopener" className="flex max-w-full items-center gap-2 hover:underline">
                          <Favicon dominio={c.dominio} />
                          <span className="truncate text-link">{c.titulo ?? c.dominio}</span>
                          <span className="shrink-0 text-xs text-muted-foreground">{c.dominio}</span>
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
