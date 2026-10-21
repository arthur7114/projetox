import { Check, ChevronDownIcon, Copy, RotateCcw } from "lucide-react"
import { m, useReducedMotion } from "motion/react"
import { useEffect, useState, type ReactNode } from "react"
import { Link, useNavigate } from "react-router"

import { resumoDoWidget } from "@shared/widgets/resumo"
import type { Widget } from "@shared/widgets/esquema"
import { MessageAction } from "@/components/ai-elements/message"
import { Source, Sources, SourcesContent, SourcesTrigger } from "@/components/ai-elements/sources"
import { Task, TaskContent, TaskItem, TaskTrigger } from "@/components/ai-elements/task"
import { EvidenceLine } from "@/components/domain/evidence-line"
import { ToolResult } from "@/components/domain/tool-result"
import { BarrasDaMarca, SinalDeTrabalho } from "@/components/movimento/sinal-de-trabalho"
import { CURVA, DURACAO } from "@/components/movimento/tokens"
import { Button, buttonVariants } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { WidgetCartao } from "@/components/widgets/widget"
import { AnswerFeedback } from "@/features/ask-ai/answer-feedback"
import type { MensagemDaIa } from "@/lib/ia/mensagem"
import type { Answer, Feedback } from "@/lib/ia/resposta"
import { cn } from "@/lib/utils"

// A resposta da IA na ordem da direção visual de 20/10 (› 3.2 · PD-165), no Início e no Perguntar à IA:
//
//   ▮▮▮ Consultando Meta Ads…            o trabalho: as barras que sobem e a fase com brilho; pronta, vira o autor
//   ✓ Consultou Meta Ads e achados ▾     as ferramentas, uma linha que abre o que cada uma leu
//   CPA de R$ 18 em outubro, 12% abaixo… a resposta curta, o número antes do adjetivo (15/24, 65 caracteres)
//   ┌ widget ┐ ┌ widget ┐                os widgets da biblioteca (PD-104), um embaixo do outro
//   hipótese: o formato pode…            a evidência compacta (PD-016)
//   1  Pausar "Oferta Black"  [Abrir]    a ação proposta, numerada
//   1 fonte consultada ▾   ⧉ ↻ 👍 👎      as ações da mensagem, no hover (sempre na última)
//
// O texto chega por palavra (de 2 px de desfoque a nítido) e os widgets entram depois dele, só na resposta que chegou
// agora; a conversa reaberta aparece pronta. Movimento reduzido: tudo pronto, sem desfoque nem escala.

type Parte = MensagemDaIa["parts"][number]
type ParteDeFerramenta = Extract<Parte, { toolCallId: string }>

const ehFerramenta = (p: Parte): p is ParteDeFerramenta => p.type.startsWith("tool-")
const tituloDe = (p: ParteDeFerramenta) => (p as { title?: string }).title ?? p.type.replace(/^tool-/, "")
/** Lista em prosa (PD-046): "Meta Ads, metas e achados". */
const lista = new Intl.ListFormat("pt-BR", { style: "long", type: "conjunction" })
/** O nome da fonte entra no meio da frase em minúscula, menos marca ("Meta Ads", "GA4"). */
const emFrase = (s: string) => (/^\p{Lu}\p{Ll}/u.test(s) && !/Ads|GA4|Shopify/.test(s) ? s[0].toLowerCase() + s.slice(1) : s)

/** Quem responde no Perguntar à IA e no Início (server/ia/copiloto.ts). */
const AUTOR_DA_RESPOSTA = "Copiloto de Growth"

/**
 * O que a IA está fazendo agora, lido das consultas que chegam no stream (contrato 05): antes da primeira, a leitura da
 * pergunta ou da imagem; durante, a consulta aberta; depois da última, a resposta sendo montada.
 */
function faseDaResposta(resposta: MensagemDaIa | undefined, comImagem = false): string {
  const consultas = resposta?.parts.filter(ehFerramenta) ?? []
  const aberta = consultas.find((p) => p.state === "input-streaming" || p.state === "input-available")
  if (aberta) return tituloDe(aberta) === "Gráfico" ? "Montando o gráfico…" : `Consultando ${emFrase(tituloDe(aberta))}…`
  if (consultas.length) return "Preparando a resposta…"
  return comImagem ? "Lendo a imagem…" : "Lendo a pergunta…"
}

/** A variação que veio com ponto decimal ("-34.7%") no formato do Brasil ("-34,7%"); o resto fica como veio. */
const decimalBr = (t: string) => (/^[-+−]?\d+\.\d+%$/.test(t.trim()) ? t.trim().replace(".", ",").replace(/^-/, "−") : t)

/** A resposta em texto corrido, para copiar: as camadas de evidência, os widgets em frase e as fontes. */
function textoParaCopiar(a: Answer, widgets: Widget[]): string {
  return [
    a.note,
    a.evidence.dado,
    a.evidence.interpretacao && `Interpretação: ${a.evidence.interpretacao}`,
    a.evidence.hipotese && `Hipótese: ${a.evidence.hipotese}`,
    a.evidence.recomendacao && `Recomendação: ${a.evidence.recomendacao}`,
    ...widgets.map(resumoDoWidget),
    `Fontes: ${a.sources}`,
  ]
    .filter(Boolean)
    .join("\n")
}

/** "pronto em 6s": do envio da pergunta (ou da chegada da resposta) até o fim. Só na resposta que chegou agora. */
function useTempoDaResposta(aoVivo: boolean, respondendo: boolean, desde?: number | null) {
  const [inicio] = useState(() => (aoVivo ? (desde ?? performance.now()) : null))
  const [ms, setMs] = useState<number | null>(null)
  useEffect(() => {
    if (inicio === null || respondendo || ms !== null) return
    // Fora do corpo do efeito: o fim da resposta é um evento, não um estado derivado.
    const t = window.setTimeout(() => setMs(performance.now() - inicio), 0)
    return () => window.clearTimeout(t)
  }, [inicio, respondendo, ms])
  return ms
}

/** O texto que chega por palavra: cada uma sai de 2 px de desfoque em 120 ms, 15 ms depois da anterior (até 0,6 s). */
const PASSO_DA_PALAVRA = 0.015
const tempoDoTexto = (texto: string) => Math.min(texto.split(/\s+/).length * PASSO_DA_PALAVRA, 0.6)

function TextoQueChega({ texto, aoVivo }: { texto: string; aoVivo: boolean }) {
  const reduzido = useReducedMotion()
  if (!aoVivo || reduzido) return <>{texto}</>
  const palavras = texto.split(/(\s+)/)
  let n = 0
  return (
    <>
      {palavras.map((p, i) =>
        /^\s+$/.test(p) ? (
          p
        ) : (
          <m.span
            key={i}
            initial={{ opacity: 0, filter: "blur(2px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            transition={{ duration: 0.12, ease: CURVA.chegada, delay: Math.min(n++ * PASSO_DA_PALAVRA, 0.6) }}
          >
            {p}
          </m.span>
        ),
      )}
    </>
  )
}

/** Um widget que entra com opacidade e escala de 0,98 a 1 em 360 ms, depois do texto; o gráfico desenha em seguida. */
function WidgetQueEntra({ w, i, compacto, aoVivo, atraso }: { w: Widget; i: number; compacto: boolean; aoVivo: boolean; atraso: number }) {
  // No compacto o próprio cartão da biblioteca já entra com opacidade e escala (PD-163): aqui só o atraso da fila.
  return (
    <m.div
      initial={aoVivo ? (compacto ? { opacity: 0 } : { opacity: 0, scale: 0.98 }) : false}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: DURACAO.enfase, ease: CURVA.chegada, delay: atraso + i * 0.08 }}
      className="min-w-0 origin-top"
    >
      <WidgetCartao w={w} cx={{ moeda: w.moeda ?? "BRL", somenteLeitura: false, compacto }} className="gap-3 py-3 [--card-spacing:--spacing(3)]" />
    </m.div>
  )
}

/** Copiar vira ✓ por 1,4 s. */
function BotaoDeCopiar({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false)
  useEffect(() => {
    if (!copiado) return
    const t = window.setTimeout(() => setCopiado(false), 1400)
    return () => window.clearTimeout(t)
  }, [copiado])
  return (
    <MessageAction
      tooltip={copiado ? "Copiado" : "Copiar"}
      label={copiado ? "Resposta copiada" : "Copiar resposta"}
      size="icon-xs"
      className="text-muted-foreground"
      onClick={() => {
        void navigator.clipboard?.writeText(texto)
        setCopiado(true)
      }}
    >
      {copiado ? <Check className="size-3.5 text-good" /> : <Copy className="size-3.5" />}
    </MessageAction>
  )
}

export type RespostaDaIaProps = {
  /** A mensagem da IA; sem ela, a pergunta acabou de sair e só o trabalho aparece. */
  mensagem?: MensagemDaIa
  /** Esta é a resposta em andamento. */
  respondendo: boolean
  /** A resposta chegou agora, nesta tela: o texto chega por palavra e os widgets entram (a reaberta aparece pronta). */
  aoVivo: boolean
  /** A pergunta levou imagem: a primeira fase é "Lendo a imagem…". */
  comImagem?: boolean
  /** `performance.now()` do envio da pergunta, para o "pronto em". */
  desde?: number | null
  /** Painel estreito: texto de 14 px e widgets compactos. */
  compacto?: boolean
  /** A última resposta da conversa: as ações da mensagem ficam sempre à vista. */
  ultima?: boolean
  /** Abrir uma entidade citada (o expandido fecha a conversa). */
  onNavegar?: () => void
  /** Perguntar de novo a mesma pergunta ("Tentar de novo" na falha, ↻ nas ações). */
  onRefazer?: () => void
  /** Útil / Não útil (PD-056), guardado na mensagem; sem `onAvaliar`, os botões não aparecem. */
  avaliacao?: Feedback
  onAvaliar?: (f: Feedback | undefined) => void
  /** Abaixo das ações (o que a tela quiser pôr depois da resposta). */
  depois?: ReactNode
  /** Quem responde, na linha do autor: o Copiloto de Growth, ou o agente que respondeu com dado (Agentes · PD-168). */
  autor?: string
}

export function RespostaDaIa({ mensagem, respondendo, aoVivo, comImagem = false, desde, compacto = false, ultima = false, onNavegar, onRefazer, avaliacao, onAvaliar, depois, autor = AUTOR_DA_RESPOSTA }: RespostaDaIaProps) {
  const navigate = useNavigate()
  const ms = useTempoDaResposta(aoVivo, respondendo, desde)
  const partes = mensagem?.parts ?? []
  // Parada no meio ("Parar"), a consulta que não voltou não entra no "Consultou"; o gráfico montado não é consulta (o
  // widget já está à vista), então também não entra.
  const ferramentas = partes.filter(ehFerramenta).filter((p) => p.state === "output-available" && tituloDe(p) !== "Gráfico")
  const answer = partes.find((p) => p.type === "data-answer")?.data
  const widgets = partes.flatMap((p) => (p.type === "data-widget" ? [p.data] : []))
  const fontes = partes.filter((p) => p.type === "source-url")
  const trabalhando = respondendo && !answer
  const falha = answer?.tipo === "falha"
  // Os widgets esperam a resposta curta: chegam juntos, embaixo dela, sem empurrar o texto depois.
  const mostraWidgets = !!answer || !respondendo
  const atrasoDosWidgets = aoVivo && answer?.evidence.dado ? tempoDoTexto(answer.evidence.dado) + 0.06 : 0
  const segundos = ms !== null ? Math.max(1, Math.round(ms / 1000)) : null
  const fala = compacto ? "text-sm/6" : "text-[15px]/6"

  return (
    <article className="group/resposta flex min-w-0 flex-col gap-3" data-slot="resposta-da-ia" aria-label={`Resposta de ${autor}`}>
      {/* 1 · o trabalho: enquanto anda, as barras e a fase; pronto, o autor (uma vez por resposta). */}
      {trabalhando ? (
        <SinalDeTrabalho fase={faseDaResposta(mensagem, comImagem)} />
      ) : (
        <p className="flex min-w-0 items-center gap-2 text-[13px]/[18px]">
          <BarrasDaMarca modo={aoVivo ? "pronto" : "parado"} className={cn(!aoVivo && "fill-foreground")} />
          <span className="font-medium">{autor}</span>
          {segundos !== null && <span className="text-muted-foreground tabular-nums">pronto em {segundos}s</span>}
        </p>
      )}

      {/* 2 · as ferramentas: o que a IA leu, numa linha que abre o detalhe. */}
      {ferramentas.length > 0 && (
        <Task defaultOpen={false} className="-mt-1">
          <TaskTrigger title={`Consultou ${lista.format(ferramentas.map((p) => emFrase(tituloDe(p))))}`} className="max-w-full text-left">
            <span className="flex min-w-0 items-center gap-2 text-[13px]/[18px] text-muted-foreground transition-colors hover:text-foreground">
              <Check aria-hidden className="size-4 shrink-0 text-good-mark" />
              <span className="min-w-0 truncate">Consultou {lista.format(ferramentas.map((p) => emFrase(tituloDe(p))))}</span>
              <ChevronDownIcon aria-hidden className="size-3.5 shrink-0 transition-transform in-data-panel-open:rotate-180" />
            </span>
          </TaskTrigger>
          <TaskContent>
            {ferramentas.map((p) => (
              <TaskItem key={p.toolCallId} className="flex flex-col gap-1">
                <span className="text-xs font-medium text-foreground">{tituloDe(p)}</span>
                <ToolResult output={p.output} />
              </TaskItem>
            ))}
          </TaskContent>
        </Task>
      )}

      {answer?.note && <p className="max-w-[65ch] rounded-md bg-muted/70 px-2.5 py-1.5 text-[13px]/[18px] text-ink-2">{answer.note}</p>}

      {/* 3 · a resposta curta: o dado, sem rótulo, é a frase que responde. A falha diz o que houve e deixa tentar. */}
      {answer?.evidence.dado && (
        <p className={cn("max-w-[65ch] text-pretty", fala, falha ? "text-bad" : "text-foreground")} data-slot="resposta-curta">
          <TextoQueChega texto={answer.evidence.dado} aoVivo={aoVivo} />
        </p>
      )}
      {falha && onRefazer && !respondendo && (
        <Button type="button" variant="outline" size="xs" className="self-start" onClick={onRefazer}>
          Tentar de novo
        </Button>
      )}

      {/* 4 · os widgets da biblioteca, um embaixo do outro na largura da coluna. */}
      {mostraWidgets && widgets.length > 0 && (
        <div className="flex flex-col gap-3">
          {widgets.map((w, i) => (
            <WidgetQueEntra key={`${w.tipo}-${i}`} w={w} i={i} compacto={compacto || widgets.length > 1} aoVivo={aoVivo} atraso={atrasoDosWidgets} />
          ))}
        </div>
      )}
      {answer?.kpis && (
        // Os números da resposta numa faixa de cartão (a mesma leitura do número grande): rótulo, valor e variação.
        <dl className="grid grid-cols-2 divide-border/70 overflow-hidden rounded-lg bg-card shadow-e1 sm:grid-cols-3 sm:divide-x" data-slot="numeros-da-resposta">
          {answer.kpis.map((k) => (
            <div key={k.label} className="flex min-w-0 flex-col gap-0.5 px-3.5 py-3">
              <dt className="truncate text-xs/4 text-muted-foreground">{k.label}</dt>
              <dd className="text-xl/7 font-semibold tracking-tight whitespace-nowrap tabular-nums">{k.value}</dd>
              {k.delta && <dd className="text-xs/4 text-ink-2 tabular-nums">{decimalBr(k.delta)}</dd>}
            </div>
          ))}
        </dl>
      )}
      {answer?.table && (
        <div className="overflow-x-auto rounded-lg bg-card shadow-e1">
          <Table className="text-xs">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {answer.table.columns.map((c, i) => (
                  <TableHead key={c} className={cn("h-8 px-2 text-xs font-medium whitespace-nowrap text-muted-foreground", i > 0 && "text-right")}>
                    {c}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {answer.table.rows.map((r) => (
                <TableRow key={r[0]}>
                  {r.map((v, i) => (
                    <TableCell key={i} className={cn("px-2 py-1.5 whitespace-nowrap", i > 0 && "text-right tabular-nums")}>
                      {v}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* 5 · a evidência compacta (PD-016): a leitura e a hipótese, com a camada no começo da linha. */}
      {(answer?.evidence.interpretacao || answer?.evidence.hipotese) && (
        <div className="flex max-w-[65ch] flex-col gap-1">
          {answer.evidence.interpretacao && <EvidenceLine layer="interpretacao" compact>{answer.evidence.interpretacao}</EvidenceLine>}
          {answer.evidence.hipotese && <EvidenceLine layer="hipotese" compact>{answer.evidence.hipotese}</EvidenceLine>}
        </div>
      )}

      {/* 6 · a ação proposta: o próximo passo numerado, com o destino de cada ação. */}
      {answer && (answer.evidence.recomendacao || answer.actions?.length || answer.openInExplorer) && (
        <ol aria-label="Próximo passo" className="flex flex-col">
          <li className="flex items-start gap-3 rounded-lg bg-muted/60 px-3 py-2.5">
            <span aria-hidden className="mt-px flex size-5 shrink-0 items-center justify-center rounded-md bg-background text-[11px] font-medium text-foreground tabular-nums shadow-e1">
              1
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              {answer.evidence.recomendacao && (
                <p className="text-sm/5 text-foreground">
                  <span className="sr-only">Recomendação: </span>
                  {answer.evidence.recomendacao}
                </p>
              )}
              {(answer.actions?.length || answer.openInExplorer) && (
                <div className="flex flex-wrap items-center gap-2">
                  {answer.actions?.map((ac) => (
                    <Link key={ac.label} to={ac.to} onClick={onNavegar} className={cn(buttonVariants({ variant: "outline", size: "xs" }), "bg-background")}>
                      {ac.label}
                    </Link>
                  ))}
                  {answer.openInExplorer && (
                    <Link to={answer.openInExplorer} onClick={onNavegar} className="rounded-sm text-xs font-medium text-link underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                      Abrir no Explorador
                    </Link>
                  )}
                </div>
              )}
            </div>
          </li>
        </ol>
      )}
      {answer?.related && (
        <p className="text-xs text-muted-foreground">
          Para aprofundar:{" "}
          <Link to={answer.related.to} onClick={onNavegar} className="rounded-sm font-medium text-foreground underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            {answer.related.label}
          </Link>
        </p>
      )}

      {/* 7 · as ações da mensagem: onde conferir à esquerda; copiar, refazer e a avaliação à direita. */}
      {answer && !respondendo && (
        <div className="flex items-start justify-between gap-2" data-slot="acoes-da-mensagem">
          <Sources className="mb-0 min-w-0 text-xs">
            <SourcesTrigger count={Math.max(1, fontes.length)} className="pt-1 text-xs text-muted-foreground hover:text-foreground">
              {answer.semDado ? (
                <>
                  <span className="font-medium">Onde conferir</span>
                  <ChevronDownIcon aria-hidden className="size-4" />
                </>
              ) : undefined}
            </SourcesTrigger>
            <SourcesContent className="mt-2 gap-1">
              <span className="text-[11px] text-muted-foreground">fontes: {answer.sources}</span>
              {fontes.map((s) => (
                <Source
                  key={s.sourceId}
                  href={s.url}
                  target="_self"
                  className="text-xs font-medium text-link underline-offset-2 hover:underline"
                  onClick={(e) => {
                    e.preventDefault()
                    navigate(s.url)
                    onNavegar?.()
                  }}
                >
                  {s.title}
                </Source>
              ))}
            </SourcesContent>
          </Sources>
          <div
            className={cn(
              "flex shrink-0 items-center gap-0.5 transition-opacity duration-150",
              !ultima && "opacity-0 group-focus-within/resposta:opacity-100 group-hover/resposta:opacity-100 pointer-coarse:opacity-100",
            )}
          >
            <BotaoDeCopiar texto={textoParaCopiar(answer, widgets)} />
            {onRefazer && !falha && (
              <MessageAction tooltip="Perguntar de novo" label="Perguntar de novo" size="icon-xs" className="text-muted-foreground" onClick={onRefazer}>
                <RotateCcw className="size-3.5" />
              </MessageAction>
            )}
            {onAvaliar && <AnswerFeedback value={avaliacao} onChange={onAvaliar} label="Avaliar esta resposta" />}
          </div>
        </div>
      )}
      {depois}
    </article>
  )
}
