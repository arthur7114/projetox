import { useChat } from "@ai-sdk/react"
import { ChevronRight, Save } from "lucide-react"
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
          <Save data-icon="inline-start" />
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

  return (
    <div className="mx-auto flex h-[calc(100dvh-7.5rem)] w-full max-w-5xl flex-col gap-3">
      <header className="flex flex-col gap-1">
        <nav aria-label="Caminho" className="flex items-center gap-1 text-xs text-muted-foreground">
          <Link to="/dashboards" className="hover:text-foreground hover:underline">
            Dashboards
          </Link>
          <ChevronRight aria-hidden className="size-3" />
          <span aria-current="page" className="text-foreground">
            {de ? `Pedir mudança: ${de.title}` : "Criar dashboard"}
          </span>
        </nav>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">{de ? `Mudar ${de.title}` : "Criar dashboard"}</h1>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border bg-card">
        <Conversation className="min-h-0">
          <ConversationContent className="mx-auto w-full max-w-4xl gap-6 px-4 py-6">
            {messages.length === 0 && (
              <div className="flex flex-col gap-2 text-sm">
                <p className="font-medium">{de ? `O pedido atual: “${de.prompt ?? de.description}”. O que muda?` : "Descreva o que quer ver. A IA monta com gráficos prontos e você salva em Personalizados."}</p>
                <p className="text-muted-foreground">Diga as métricas, como separar (por campanha, plataforma, produto, anúncio) e, se quiser, uma plataforma.</p>
              </div>
            )}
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
                            <Link to={p.data.to} className="font-medium text-primary underline-offset-4 hover:underline">
                              {p.data.toLabel}
                            </Link>
                          )}
                        </p>
                      )
                    if (p.type === "data-suggestions")
                      return (
                        <Suggestions key={i} aria-label="Sugestões">
                          {p.data.items.map((s) => (
                            <Suggestion key={s} suggestion={s} onClick={send} />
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
          <ConversationScrollButton />
        </Conversation>
        <div className="flex flex-col gap-2 border-t p-3">
          {messages.length === 0 && (
            <Suggestions aria-label="Sugestões">
              {SUGESTOES.map((s) => (
                <Suggestion key={s} suggestion={s} onClick={send} />
              ))}
            </Suggestions>
          )}
          <CreditsNote compact falta={{ custo: CUSTO_DASHBOARD, oque: "Cada dashboard gerado" }} />
          <PromptInput onSubmit={({ text }) => send(text)} className="rounded-xl bg-background">
            <PromptInputBody>
              <PromptInputTextarea placeholder="Ex.: leads e CPL por campanha da Meta, com a série do mês" aria-label="Descreva o dashboard" />
            </PromptInputBody>
            <PromptInputFooter>
              <PromptInputTools>
                <span className="px-2 text-xs text-muted-foreground">
                  Cada dashboard gerado custa {creditos(CUSTO_DASHBOARD)}. Saldo: {saldo.total}.
                </span>
              </PromptInputTools>
              <PromptInputSubmit status={status} disabled={semSaldo && !busy} onClick={busy ? (e) => (e.preventDefault(), stop()) : undefined} aria-label={busy ? "Parar" : "Enviar"} />
            </PromptInputFooter>
          </PromptInput>
        </div>
      </div>
    </div>
  )
}
