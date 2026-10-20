import { Link } from "react-router"

import { buttonVariants } from "@/components/ui/button"
import { destinoDoAgente, FONTE_QUE_FALTA, type CatalogoDeAgentes } from "@/lib/conta/agentes"
import { cn } from "@/lib/utils"

/**
 * "Aplicar com agente" de um documento de Conhecimento (PD-142): abre o agente com o documento no contexto, nunca um agente
 * que não roda na empresa. Sem a fonte (o Analista de funil sem GA4), leva ao agente que faz o trabalho parecido; sem
 * nenhum, diz o que falta e leva a Integrações.
 */
export function AplicarComAgente({
  material,
  agente,
  catalogo,
  tamanho = "sm",
}: {
  material: { id: string; titulo: string }
  agente: { id: string; nome: string }
  catalogo: CatalogoDeAgentes | null
  tamanho?: "xs" | "sm"
}) {
  const d = destinoDoAgente(catalogo, agente)
  if (d.tipo === "falta") {
    const f = FONTE_QUE_FALTA[d.falta]
    return (
      <Link to={f.to} aria-label={`Aplicar ${material.titulo}: o ${d.nome} precisa ${d.falta === "ga4" ? "do GA4 conectado" : "de uma loja conectada"}`} className={cn(buttonVariants({ variant: "ghost", size: tamanho }), "text-muted-foreground")}>
        Precisa {d.falta === "ga4" ? "do GA4" : "de loja"}
      </Link>
    )
  }
  return (
    <Link to={`/agents/${d.agente.id}?material=${material.id}`} aria-label={`Aplicar ${material.titulo} com o ${d.agente.nome}`} className={cn(buttonVariants({ variant: "ghost", size: tamanho }))}>
      Aplicar com agente
    </Link>
  )
}
