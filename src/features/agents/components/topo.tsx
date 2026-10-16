import { MessagesSquare } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router"

import { Button } from "@/components/ui/button"
import { useMarketingOs } from "@/features/agents/use-marketing-os"
import { creditosEm } from "@/lib/conta/agentes"

/**
 * A barra de cima da área da conversa: no celular, o botão que abre a barra de conversas; à direita, o saldo do espaço
 * (leva a Configurações › Créditos de IA) e o que a tela quiser pôr ao lado dele.
 */
export function Topo({ children, direita }: { children: ReactNode; direita?: ReactNode }) {
  const { ia, abrirConversas } = useMarketingOs()
  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b px-3 sm:px-4">
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        <Button variant="ghost" size="icon-sm" onClick={abrirConversas} aria-label="Abrir as conversas" className="md:hidden">
          <MessagesSquare />
        </Button>
        {children}
      </div>
      <div className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground tabular-nums">
        {direita}
        {ia && (
          <Link to="/settings?secao=creditos" className="rounded-sm hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            Saldo: {creditosEm(ia.saldo)}
          </Link>
        )}
      </div>
    </header>
  )
}
