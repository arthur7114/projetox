import { Plug } from "lucide-react"
import { Link, useLocation } from "react-router"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { EmpresaReal } from "@/mocks/companies"

// Empresa real sem fonte conectada (PD-078): no lugar da tela de dado, a lacuna de fonte da empresa (PD-030), com o
// nome da tela para a pessoa saber onde está. Nenhum número do seed passa por aqui.

const TITULOS: [RegExp, string][] = [
  [/^\/dashboards/, "Dashboards"],
  [/^\/performance/, "Desempenho"],
  [/^\/commerce/, "E-commerce"],
  [/^\/intelligence/, "Achados"],
  [/^\/goals/, "Metas"],
  [/^\/reports/, "Relatórios"],
  [/^\/agents/, "Marketing OS"],
]

export function EmpresaSemFonte({ empresa }: { empresa: EmpresaReal }) {
  const { pathname } = useLocation()
  const titulo = TITULOS.find(([r]) => r.test(pathname))?.[1] ?? "Início"
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">{titulo}</h1>
      <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-brand-slate/60 bg-card/60 px-4 py-3 text-sm">
        <span className="flex min-w-0 items-center gap-2">
          <Plug aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <span>
            <span className="font-medium">A {empresa.nome} ainda não tem fonte conectada.</span>{" "}
            <span className="text-muted-foreground">Os números aparecem aqui depois da primeira sincronização.</span>
          </span>
        </span>
        <Link to="/integrations" className={cn(buttonVariants({ variant: "outline", size: "xs" }))}>
          Abrir Integrações
        </Link>
      </div>
    </div>
  )
}
