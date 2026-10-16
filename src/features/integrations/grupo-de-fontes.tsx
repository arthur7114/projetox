import type { ReactNode } from "react"

import { GRUPO, LINHA, LISTA } from "@/features/integrations/lista"
import { cn } from "@/lib/utils"

/** Um grupo de Integrações (PD-095): o título, o que a categoria traz e as linhas. E-commerce e CRM são adicionais (PD-074). */
export function GrupoDeFontes({ id, titulo, descricao, adicional = false, children }: { id: string; titulo: string; descricao: string; adicional?: boolean; children: ReactNode }) {
  return (
    <section aria-labelledby={`grupo-${id}`} className={GRUPO} data-grupo={id}>
      <div className="flex flex-col gap-0.5 @3xl:col-span-4">
        <h2 id={`grupo-${id}`} className="text-sm font-semibold">
          {titulo}
          {adicional && <span className="font-normal text-muted-foreground"> · adicional</span>}
        </h2>
        <p className="text-xs text-muted-foreground">{descricao}</p>
      </div>
      <ul className={LISTA} aria-labelledby={`grupo-${id}`}>
        {children}
      </ul>
    </section>
  )
}

/** Fonte sem conector ainda (PD-095): o nome e "Em breve", nunca um número ou um botão que não leva a lugar nenhum. */
export function LinhaEmBreve({ nome }: { nome: string }) {
  return (
    // No celular, o nome e o "Em breve" ficam na mesma linha.
    <li className={cn(LINHA, "@max-3xl:grid-cols-[minmax(0,1fr)_auto] @max-3xl:items-center")}>
      <span className="font-medium">{nome}</span>
      <span aria-hidden className="@max-3xl:hidden" />
      <span aria-hidden className="@max-3xl:hidden" />
      <span className="text-xs text-muted-foreground @3xl:justify-self-end">Em breve</span>
    </li>
  )
}
