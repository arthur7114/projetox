import { ArrowUpRight } from "lucide-react"
import { Link } from "react-router"

import { resumoDoWidget } from "@shared/widgets/resumo"
import type { WidgetDo } from "@shared/widgets/esquema"
import { Card, CardContent } from "@/components/ui/card"
import { CorpoDoWidget } from "@/components/widgets/widget"
import { cn } from "@/lib/utils"

// Um número grande do Início (PD-136 · PD-164 · PD-185): o corpo é o widget `numero` da biblioteca (PD-104), com o valor
// que rola, a variação na tag do tom, a meta numa linha própria com o alvo escrito e a minilinha suave dos dias com a área
// e o ponto de hoje; o cartão em volta é o link do Início. O cartão inteiro leva ao Desempenho na métrica: no hover sobe
// 2 px, ganha a sombra de nível 2 e mostra a seta.
//
// Sem repetir o que os quatro dizem igual: a comparação ("vs período anterior") fica só para o leitor de tela, porque o
// destaque ao lado já a diz; e "Definir meta" aparece só no hover ou no foco do cartão (com o mouse), sempre no toque, e
// nunca toma a altura do cartão (fica no lugar da seta, no canto); no cartão estreito (o celular), some, para o nome
// da métrica não cortar: a meta se define em Metas.

export function NumeroGrande({ w, para, definirMeta, className }: { w: WidgetDo<"numero">; para: string; definirMeta: string | null; className?: string }) {
  return (
    <Card
      size="sm"
      className={cn(
        "group/numero relative h-full gap-0 transition-[translate,box-shadow,scale] duration-(--dur-2) ease-out",
        "has-[a[data-cartao]:hover]:shadow-e2 motion-safe:has-[a[data-cartao]:hover]:-translate-y-0.5 motion-safe:has-[a[data-cartao]:active]:scale-[0.99]",
        "[&_[data-slot=comparacao]]:sr-only",
        className,
      )}
      data-slot="numero-grande"
    >
      <CardContent className="@container flex h-full flex-col gap-2">
        <div className="flex min-h-5 items-center justify-between gap-2">
          <Link
            to={para}
            data-cartao
            aria-label={`${resumoDoWidget(w)} Abrir no Desempenho`}
            className="min-w-0 truncate text-[13px]/[18px] font-medium text-muted-foreground outline-none after:absolute after:inset-0 after:rounded-[inherit] group-hover/numero:text-foreground focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
          >
            {w.titulo}
          </Link>
          {definirMeta ? (
            // No canto, por cima do link do cartão: aparece com o mouse no cartão ou com o foco nele (Tab chega aqui).
            <Link
              to={definirMeta}
              className={cn(
                "relative z-10 shrink-0 rounded-sm text-xs/4 font-medium text-link underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring",
                "transition-opacity duration-(--dur-2) @max-[14rem]:hidden [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/numero:opacity-100 [@media(hover:hover)]:group-focus-within/numero:opacity-100",
              )}
            >
              Definir meta
            </Link>
          ) : (
            <ArrowUpRight aria-hidden className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity duration-(--dur-2) group-hover/numero:opacity-100" />
          )}
        </div>
        <CorpoDoWidget w={w} cx={{ moeda: w.moeda ?? "BRL", somenteLeitura: false, compacto: false }} />
      </CardContent>
    </Card>
  )
}
