import { useChat } from "@ai-sdk/react"
import { ArrowUp, ChevronRight } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router"

import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation"
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message"
import { PromptInput, PromptInputBody, PromptInputFooter, PromptInputSubmit, PromptInputTextarea, PromptInputTools } from "@/components/ai-elements/prompt-input"
import { Shimmer } from "@/components/ai-elements/shimmer"
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion"
import { useCredits } from "@/app/use-credits"
import { CreditsNote } from "@/components/domain/credits-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { WidgetGrid } from "@/features/dashboards/components/widget"
import { SUGESTOES, respondDashboard, type ComposeEnv, type DashUIMessage } from "@/features/dashboards/runtime/compose"
import { useDashboards } from "@/features/dashboards/use-dashboards"
import { ScriptedTransport } from "@/lib/scripted-stream"
import { CUSTO_DASHBOARD, creditos } from "@/mocks/credits"
import type { DashboardSpec } from "@/mocks/dashboards"
import { cn } from "@/lib/utils"

/** Prévia com nome editável e Salvar (contrato 16.2). */
function Preview({ spec, onSave, saved }: { spec: DashboardSpec; onSave: (s: DashboardSpec) => void; saved: boolean }) {
  const [nome, setNome] = useState(spec.title)
  const id = `nome-${spec.id}`
  return (
    <div className="flex w-full flex-col gap-3 rounded-2xl border bg-muted/40 p-3">
      <WidgetGrid widgets={spec.widgets} />
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex min-w-60 flex-1 flex-col gap-1">
          <Label htmlFor={id} className="text-xs text-muted-foreground">
            Nome
          </Label>
          <Input id={id} value={nome} onChange={(e) => setNome(e.target.value)} disabled={saved} />
        </div>
        <Button onClick={() => onSave({ ...spec, title: nome.trim() || spec.title })} disabled={saved}>
          {saved ? "Salvo" : "Salvar dashboard"}
        </Button>
      </div>
    </div>
  )
}

// 16.2 Criar dashboard (screen-contracts.md › 16.2 · PD-070 · ADR-001): a pessoa descreve o dashboard em texto e a IA
// monta com as peças da biblioteca. Conversa sobre AI Elements pelo `ScriptedTransport`; gasta 5 créditos por prévia
// entregue (a pergunta não gasta), e salvar não gasta. `?de=<id>` é o "Pedir mudança" de um personalizado.
export function CreateDashboardScreen() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { find, save } = useDashboards()
  const de = find(params.get("de") ?? undefined)
  const { saldo, gastar } = useCredits()
  const gastarRef = useRef(gastar)
  useEffect(() => {
    gastarRef.current = gastar
  }, [gastar])
  const [transport] = useState(() => new ScriptedTransport<DashUIMessage, ComposeEnv>(respondDashboard, { balance: saldo.total, de }))
  useEffect(() => {
    transport.update({ balance: saldo.total })
  }, [transport, saldo.total])
  const pagos = useRef(new Set<string>())
  const { messages, sendMessage, status, stop } = useChat<DashUIMessage>({
    transport,
    onFinish: ({ message }) => {
      const c = message.metadata?.credits
      const prev = message.parts.find((p) => p.type === "data-preview")
      if (c && !pagos.current.has(message.id)) {
        pagos.current.add(message.id)
        gastarRef.current({ feature: "dashboards", amount: c, title: prev?.type === "data-preview" ? `Dashboard · ${prev.data.spec.title}` : "Dashboard" })
      }
    },
  })
  const [salvos, setSalvos] = useState<Set<string>>(new Set())
  const busy = status === "submitted" || status === "streaming"
  const send = (text: string) => {
    if (!text.trim() || busy) return
    void sendMessage({ text })
  }
  useAskScreenContext("Criar dashboard", ["Pedido em texto; a IA monta com as peças da biblioteca", `Cada dashboard gerado custa ${creditos(CUSTO_DASHBOARD)}`, ...(de ? [`Mudança em: ${de.title}`] : [])])

  const salvar = (spec: DashboardSpec) => {
    save(spec)
    setSalvos((s) => new Set(s).add(spec.id))
    navigate(`/dashboards/${spec.id}`)
  }
  const semSaldo = saldo.total < CUSTO_DASHBOARD

  const vazia = messages.length === 0
  const campo = (
    <PromptInput onSubmit={({ text }) => send(text)} className="rounded-xl bg-background shadow-xs">
      <PromptInputBody>
        <PromptInputTextarea placeholder="Ex.: leads e CPL por campanha da Meta, com a série do mês" aria-label="Descreva o dashboard" className={cn(vazia && "min-h-24")} />
      </PromptInputBody>
      <PromptInputFooter className="px-3 pb-2.5">
        <PromptInputTools>
          <span className="text-xs text-muted-foreground tabular-nums">
            Cada dashboard gerado custa {creditos(CUSTO_DASHBOARD)}. Saldo: {saldo.total}.
          </span>
        </PromptInputTools>
        <PromptInputSubmit status={status} disabled={semSaldo && !busy} onClick={busy ? (e) => (e.preventDefault(), stop()) : undefined} aria-label={busy ? "Parar" : "Enviar"} className="rounded-full">
          {busy ? undefined : <ArrowUp className="size-4" />}
        </PromptInputSubmit>
      </PromptInputFooter>
    </PromptInput>
  )
  const titulo = de ? `Mudar ${de.title}` : "Criar dashboard"

  return (
    // Chat primeiro, como a conversa com o agente (PD-076): a conversa é a página, sem cartão em volta.
    <div className="-m-6 -mb-8 flex h-[calc(100svh-3.5rem)] min-h-[32rem] flex-col bg-background">
      <header className="flex h-12 shrink-0 items-center gap-1.5 border-b px-4 text-sm sm:px-6">
        <nav aria-label="Caminho" className="shrink-0">
          <Link to="/dashboards" className="rounded-sm text-muted-foreground hover:text-foreground">
            Dashboards
          </Link>
        </nav>
        <ChevronRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
        <h1 aria-current="page" className="truncate font-medium">
          {titulo}
        </h1>
      </header>

      {vazia ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col justify-center gap-6 px-4 py-10">
            <div className="flex flex-col items-center gap-2 text-center">
              <p className="font-display text-2xl font-semibold text-balance">{titulo}</p>
              <p className="max-w-lg text-sm text-pretty text-muted-foreground">
                {de ? `O pedido atual: “${de.prompt ?? de.description}”. O que muda?` : "Descreva o que quer ver. A IA monta com gráficos prontos e você salva em Personalizados."}
              </p>
              <p className="text-xs text-muted-foreground">Diga as métricas, como separar (por campanha, plataforma, produto, anúncio) e, se quiser, uma plataforma.</p>
            </div>
            <CreditsNote compact falta={{ custo: CUSTO_DASHBOARD, oque: "Cada dashboard gerado" }} />
            {campo}
            <div role="group" aria-label="Sugestões" className="flex flex-col">
              {SUGESTOES.map((s) => (
                // Gesto com preço (PD-061): a sugestão gera e custa o mesmo que o envio; sem saldo, fica desligada.
                <Suggestion key={s} suggestion={s} onClick={send} disabled={semSaldo} aria-label={`${s}, ${creditos(CUSTO_DASHBOARD)}`} variant="ghost" className="h-auto min-h-10 w-full justify-between gap-4 rounded-md px-3 py-2 text-left font-normal whitespace-normal">
                  <span>{s}</span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">{creditos(CUSTO_DASHBOARD)}</span>
                </Suggestion>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          <Conversation className="min-h-0">
            <ConversationContent className="mx-auto w-full max-w-4xl gap-6 px-4 py-8">
            {messages.map((m) => (
              <Message key={m.id} from={m.role}>
                <MessageContent className={m.role === "assistant" ? "w-full max-w-none" : undefined}>
                  {m.parts.map((p, i) => {
                    if (p.type === "text") return <MessageResponse key={i}>{p.text}</MessageResponse>
                    if (p.type === "data-preview") return <Preview key={i} spec={p.data.spec} onSave={salvar} saved={salvos.has(p.data.spec.id)} />
                    if (p.type === "data-notice")
                      return (
                        <p key={i} className="text-sm">
                          {p.data.text}{" "}
                          {p.data.to && (
                            <Link to={p.data.to} className="font-medium text-link underline-offset-4 hover:underline">
                              {p.data.toLabel}
                            </Link>
                          )}
                        </p>
                      )
                    if (p.type === "data-suggestions")
                      return (
                        <Suggestions key={i} aria-label="Sugestões">
                          {p.data.items.map((s) => (
                            <Suggestion key={s} suggestion={s} onClick={send} disabled={semSaldo} aria-label={`${s}, ${creditos(CUSTO_DASHBOARD)}`} className="h-auto min-h-8 max-w-full shrink rounded-md px-3 py-1 text-left font-normal whitespace-normal">
                              {s}
                              <span className="whitespace-nowrap text-muted-foreground tabular-nums">· {creditos(CUSTO_DASHBOARD)}</span>
                            </Suggestion>
                          ))}
                        </Suggestions>
                      )
                    return null
                  })}
                  {m.role === "assistant" && m.metadata?.credits && <span className="text-xs text-muted-foreground">{creditos(m.metadata.credits)} usados</span>}
                </MessageContent>
              </Message>
            ))}
            {status === "submitted" && <Shimmer className="text-sm">Escolhendo as peças…</Shimmer>}
            </ConversationContent>
            <ConversationScrollButton aria-label="Ir para o fim da conversa" />
          </Conversation>
          <div className="mx-auto flex w-full max-w-4xl shrink-0 flex-col gap-2.5 px-4 pb-4">
            <CreditsNote compact falta={{ custo: CUSTO_DASHBOARD, oque: "Cada dashboard gerado" }} />
            {campo}
          </div>
        </>
      )}
    </div>
  )
}
