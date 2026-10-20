import { BookOpen, MessagesSquare } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router"

import { Button } from "@/components/ui/button"
import { useMarketingOs } from "@/features/agents/use-marketing-os"

/**
 * A barra de cima da área da conversa: no celular, o botão que abre a barra de conversas; à direita, o que a tela quiser
 * pôr e o atalho para o contexto da empresa (o dossiê que todo agente lê · PD-129 · PD-144). Sem saldo nem custo (PD-131).
 */
export function Topo({ children, direita }: { children: ReactNode; direita?: ReactNode }) {
  const { empresa, abrirConversas } = useMarketingOs()
  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b px-3 sm:px-4">
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        <Button variant="ghost" size="icon-sm" onClick={abrirConversas} aria-label="Abrir as conversas" className="md:hidden">
          <MessagesSquare />
        </Button>
        {children}
      </div>
      <div className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
        {direita}
        <Link
          to="/settings?secao=context"
          aria-label={`Contexto da ${empresa.nome}: o dossiê que os agentes leem`}
          className="inline-flex items-center gap-1.5 rounded-sm hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <BookOpen aria-hidden className="size-3.5" />
          <span className="max-sm:hidden">Contexto da empresa</span>
        </Link>
      </div>
    </header>
  )
}
