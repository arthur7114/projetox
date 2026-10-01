import { X } from "lucide-react"

import { useAskContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { EmpresaReal } from "@/mocks/companies"

// Perguntar à IA numa empresa real sem fonte (PD-080): não há dado para ler, e nada é cobrado (PD-064). `texto`: a IA não
// está ligada neste deploy (fase 4 · PD-084).
export function AskPanelSemDado({ empresa, texto }: { empresa: EmpresaReal; texto?: string | null }) {
  const { open, setOpen } = useAskContext()
  if (!open) return null
  return (
    <aside className="fixed inset-y-0 right-0 z-30 flex w-full flex-col border-l bg-popover text-popover-foreground shadow-xl sm:max-w-[360px]" role="complementary" aria-label="Perguntar à IA" data-slot="ask-panel">
      <div className="flex h-12 shrink-0 items-center justify-between border-b px-4">
        <span className="text-sm font-semibold">Perguntar à IA</span>
        <Button variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label="Fechar">
          <X />
        </Button>
      </div>
      {/* `texto` nulo: ainda lendo a fonte e a IA. */}
      {texto === null ? (
        <div className="flex flex-col gap-2 p-4" aria-busy="true" aria-label="Carregando a conversa">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : (
        <p className="p-4 text-sm text-muted-foreground">{texto ?? `Ainda não há dado da ${empresa.nome} para ler. As respostas começam depois da primeira sincronização de uma fonte em Integrações.`}</p>
      )}
    </aside>
  )
}
