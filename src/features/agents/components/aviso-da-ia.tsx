import { Link } from "react-router"

import { buttonVariants } from "@/components/ui/button"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import { cn } from "@/lib/utils"

/**
 * A IA do espaço ainda não está conectada (PD-088): o mesmo estado do Perguntar à IA. Quem gerencia o espaço vai direto a
 * Integrações › IA; quem não gerencia fica sabendo a quem pedir.
 */
export function AvisoDaIa({ empresa }: { empresa: EmpresaReal }) {
  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-muted/60 px-4 py-3 text-sm">
      <span className="min-w-0">
        <span className="font-medium">Os agentes ainda não estão disponíveis para a {empresa.nome}.</span>{" "}
        <span className="text-muted-foreground">{empresa.espaco.gerencia ? "Falta conectar a IA do espaço." : "Falta conectar a IA do espaço, e quem gerencia o espaço faz isso em Integrações."}</span>
      </span>
      {empresa.espaco.gerencia && (
        <Link to="/integrations?categoria=ia" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
          Conectar a IA
        </Link>
      )}
    </div>
  )
}
