import { Sparkles } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"

export type AskContext = { company: string; scope: string; period: string }

// Placeholder do estado contextual do Ask AI (screen-contracts.md › 05).
// Mostra só o contexto pinned; sem thread, sugestões ou lógica ainda.
export function AskAiSheet({ context }: { context: AskContext }) {
  return (
    <Sheet>
      <SheetTrigger render={<Button variant="outline" size="sm" />}>
        <Sparkles data-icon="inline-start" />
        Ask AI
      </SheetTrigger>
      <SheetContent side="right">
        <SheetHeader>
          <SheetTitle>Ask AI</SheetTitle>
          <SheetDescription className="sr-only">
            Pergunte sobre os dados no contexto da tela atual.
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-2 px-4">
          <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Context</p>
          <ul className="flex flex-col gap-0.5 text-sm">
            <li>{context.company}</li>
            <li>{context.scope}</li>
            <li className="text-muted-foreground">{context.period}</li>
          </ul>
        </div>
        <SheetFooter>
          <Input placeholder="Ask anything..." aria-label="Ask anything" />
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
