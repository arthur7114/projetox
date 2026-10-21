import type { ReactNode } from "react"

import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

/** Um grupo de Integrações (PD-095 · PD-122): o título, "adicional" quando é (PD-074), o que a categoria traz e os cartões. */
export function GrupoDeFontes({ id, titulo, descricao, adicional = false, children }: { id: string; titulo: string; descricao: string; adicional?: boolean; children: ReactNode }) {
  return (
    <section aria-labelledby={`grupo-${id}`} className="flex flex-col gap-3" data-grupo={id}>
      <div className="flex flex-col gap-0.5">
        <h2 id={`grupo-${id}`} className={TIPO.secao}>
          {titulo}
          {adicional && <span className="font-normal text-muted-foreground"> · adicional</span>}
        </h2>
        <p className={cn(TIPO.secundario, "text-muted-foreground")}>{descricao}</p>
      </div>
      {children}
    </section>
  )
}
