import { ArrowUpRight } from "lucide-react"
import { Link } from "react-router"

import { resumoDoWidget } from "@shared/widgets/resumo"
import type { WidgetDo } from "@shared/widgets/esquema"
import { Card, CardContent } from "@/components/ui/card"
import { CorpoDoWidget } from "@/components/widgets/widget"
import { cn } from "@/lib/utils"

// Um número grande do Início (PD-136 · PD-164): o corpo é o widget `numero` da biblioteca (PD-104), com o valor que rola,
// a variação na tag do tom, a meta numa linha própria com o alvo escrito e a minilinha dos dias; o cartão em volta é o
// link do Início. O cartão inteiro leva ao Desempenho na métrica: no hover sobe 2 px, ganha a sombra de nível 2 e
// mostra a seta. Sem meta, "Definir meta" fica por cima do link.

export function NumeroGrande({ w, para, definirMeta, className }: { w: WidgetDo<"numero">; para: string; definirMeta: string | null; className?: string }) {
  return (
    <Card
      size="sm"
      className={cn(
        "group/numero relative h-full gap-0 transition-[translate,box-shadow,scale] duration-(--dur-2) ease-out",
        "has-[a[data-cartao]:hover]:shadow-e2 motion-safe:has-[a[data-cartao]:hover]:-translate-y-0.5 motion-safe:has-[a[data-cartao]:active]:scale-[0.99]",
        className,
      )}
      data-slot="numero-grande"
    >
      <CardContent className="@container flex h-full flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <Link
            to={para}
            data-cartao
            aria-label={`${resumoDoWidget(w)} Abrir no Desempenho`}
            className="min-w-0 truncate text-[13px]/[18px] font-medium text-muted-foreground outline-none after:absolute after:inset-0 after:rounded-[inherit] group-hover/numero:text-foreground focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
          >
            {w.titulo}
          </Link>
          <ArrowUpRight aria-hidden className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity duration-(--dur-2) group-hover/numero:opacity-100" />
        </div>
        <CorpoDoWidget w={w} cx={{ moeda: w.moeda ?? "BRL", somenteLeitura: false, compacto: false }} />
        {definirMeta && (
          <span className="relative z-10 mt-auto w-fit pt-1 text-xs/4">
            <Link to={definirMeta} className="rounded-sm font-medium text-link underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
              Definir meta
            </Link>
          </span>
        )}
      </CardContent>
    </Card>
  )
}
