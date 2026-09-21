import { Maximize2, Minimize2, Sparkles, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { useAskContext } from "@/components/shell/ask-context"
import { AskThread, ContextChips } from "@/components/shell/ask-thread"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { savedThreads, type Message } from "@/mocks/ask"

// 05 Ask AI — contextual: side panel não-modal à direita (a tela continua clicável). Expanded: Sheet largo com threads.
export function AskPanel({ company, period }: { company: string; period: string }) {
  const { open, setOpen, expanded, setExpanded, setScreen, repin } = useAskContext()
  const [messages, setMessages] = useState<Message[]>([])
  const [activeThread, setActiveThread] = useState<string | null>(null)
  const panelRef = useRef<HTMLElement>(null)
  const returnTo = useRef<HTMLElement | null>(null)

  // Abrir move o foco para dentro do painel e guarda quem abriu; fechar devolve o foco a essa origem.
  useEffect(() => {
    if (open && !expanded) {
      if (!returnTo.current) returnTo.current = document.activeElement as HTMLElement | null
      panelRef.current?.querySelector<HTMLElement>("input, button")?.focus()
    }
    if (!open) {
      returnTo.current?.focus?.()
      returnTo.current = null
    }
  }, [open, expanded])

  if (!open) return null

  const loadThread = (id: string) => {
    const t = savedThreads.find((x) => x.id === id)
    if (!t) return
    setActiveThread(id)
    setMessages(t.messages)
    // A thread carrega o próprio contexto: retomar "CPL Campanha X" não pode herdar os chips da tela atual.
    setScreen(t.context)
    repin()
  }

  if (expanded) {
    return (
      <Sheet open onOpenChange={(v) => { if (!v) setExpanded(false) }}>
        <SheetContent side="right" className="gap-0 data-[side=right]:w-[min(1100px,94vw)] data-[side=right]:sm:max-w-none" aria-describedby={undefined}>
          <div className="flex items-center justify-between border-b px-4 py-3">
            <SheetTitle className="flex items-center gap-2 text-base"><Sparkles className="size-4" />Ask AI</SheetTitle>
            <SheetDescription className="sr-only">Conversa completa com o Ask AI.</SheetDescription>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" onClick={() => setExpanded(false)}><Minimize2 data-icon="inline-start" />Recolher</Button>
              <Button variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label="Fechar"><X /></Button>
            </div>
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-1 sm:grid-cols-[220px_minmax(0,1fr)]">
            <aside className="hidden flex-col gap-1 border-r p-3 sm:flex" aria-label="Conversas">
              <span className="px-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Conversas · {company}</span>
              <button type="button" onClick={() => { setActiveThread(null); setMessages([]) }} className={cn("rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted", activeThread === null && "bg-muted font-medium")}>+ nova</button>
              {savedThreads.map((t) => (
                <button key={t.id} type="button" onClick={() => loadThread(t.id)} className={cn("flex flex-col rounded-md px-2 py-1.5 text-left hover:bg-muted", activeThread === t.id && "bg-muted")}>
                  <span className="truncate text-sm font-medium">{t.title}</span>
                  <span className="text-[11px] text-muted-foreground">{t.when} · {t.context.scope}</span>
                </button>
              ))}
            </aside>
            <AskThread company={company} period={period} messages={messages} onMessages={setMessages} onNavigate={() => setOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <aside
      ref={panelRef}
      className="fixed inset-y-0 right-0 z-30 flex w-full max-w-[360px] flex-col border-l bg-popover text-popover-foreground shadow-xl"
      role="complementary"
      aria-label="Ask AI"
      data-slot="ask-panel"
      onKeyDown={(e) => {
        // Painel não-modal: Esc fecha e devolve o foco a quem abriu.
        if (e.key === "Escape") {
          e.stopPropagation()
          setOpen(false)
        }
      }}
    >
      <div className="flex items-center justify-between border-b px-4 py-3">
        <span className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="size-4" />Ask AI</span>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => setExpanded(true)}><Maximize2 data-icon="inline-start" />Expandir</Button>
          <Button variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label="Fechar Ask AI"><X /></Button>
        </div>
      </div>
      <AskThread company={company} period={period} messages={messages} onMessages={setMessages} />
    </aside>
  )
}

export { ContextChips }
