import { ChevronDown } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

/**
 * Seletor de visão dos exploradores (Desempenho · E-commerce), o primeiro controle da barra. O
 * `ExplorerControl` escreve rótulo + valor, e "Visão" + "Visão geral" saía "Visão Visão geral": aqui o
 * botão mostra só a visão, e o nome acessível diz o que ele escolhe ("Visão: Aquisição").
 */
export function PresetControl({ value, children }: { value: string; children: ReactNode }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="sm" className="min-w-0 max-w-full gap-1 px-2" aria-label={`Visão: ${value}`} />}>
        <span className="max-w-64 truncate @max-md:max-w-32">{value}</span>
        <ChevronDown data-icon="inline-end" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-52">
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
