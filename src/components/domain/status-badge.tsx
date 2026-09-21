import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

// Estado operacional de campanha e produto. Não é semântica de risco (DESIGN.md › Data Semantics):
// o ponto diz "ligado / em andamento / parado / sem estoque" e o texto sempre acompanha.
const DOT: Record<string, string> = {
  Ativa: "bg-emerald-600",
  Ativo: "bg-emerald-600",
  "Em aprendizado": "bg-primary",
  Pausada: "bg-brand-slate",
  Inativo: "bg-brand-slate",
  Esgotado: "bg-destructive",
  Sincronizando: "bg-primary",
  Desconectada: "bg-brand-slate",
  "Autorização expirada": "bg-destructive",
  Erro: "bg-destructive",
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Badge variant="outline" className={cn("gap-1.5 font-normal text-foreground", className)}>
      <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", DOT[status] ?? "bg-brand-slate")} />
      {status}
    </Badge>
  )
}
