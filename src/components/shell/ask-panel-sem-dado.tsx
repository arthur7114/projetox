import { Sparkles, X } from "lucide-react"

import { useAskContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import type { EmpresaReal } from "@/mocks/companies"

// Perguntar à IA numa empresa real sem fonte (PD-078): não há dado para ler, e nada é cobrado (PD-064).
export function AskPanelSemDado({ empresa }: { empresa: EmpresaReal }) {
  const { open, setOpen } = useAskContext()
  if (!open) return null
  return (
    <aside className="fixed inset-y-0 right-0 z-30 flex w-full flex-col border-l bg-popover text-popover-foreground shadow-xl sm:max-w-[360px]" role="complementary" aria-label="Perguntar à IA" data-slot="ask-panel">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="size-4" />
          Perguntar à IA
        </span>
        <Button variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label="Fechar">
          <X />
        </Button>
      </div>
      <p className="p-4 text-sm text-muted-foreground">Ainda não há dado da {empresa.nome} para ler. As respostas começam depois da primeira sincronização de uma fonte em Integrações.</p>
    </aside>
  )
}
