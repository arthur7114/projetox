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

// Placeholder do estado contextual do Ask AI (screen-contracts.md › 05).
// Sem thread, contexto real ou lógica ainda.
export function AskAiSheet() {
  return (
    <Sheet>
      <SheetTrigger render={<Button variant="outline" size="sm" />}>
        <Sparkles data-icon="inline-start" />
        Ask AI
      </SheetTrigger>
      <SheetContent side="right" aria-describedby={undefined}>
        <SheetHeader>
          <SheetTitle>Ask AI</SheetTitle>
          <SheetDescription className="sr-only">
            Pergunte sobre os dados no contexto da tela atual.
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-2 px-4">
          <p className="text-xs font-medium text-muted-foreground uppercase">Context</p>
          <p className="text-sm text-muted-foreground">—</p>
        </div>
        <SheetFooter>
          <Input placeholder="Ask anything..." aria-label="Ask anything" />
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
