import { m } from "motion/react"
import { useId, type ComponentType } from "react"

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { MOLA } from "@/components/movimento/tokens"
import { cn } from "@/lib/utils"

// Alternância entre visões do mesmo dado (direção visual de 20/10 › 3.5 e 3.8 · `affectui-controle-segmentado`), sobre o
// ToggleGroup do shadcn (Base UI: setas do teclado e `aria-pressed`). O indicador desliza para a opção escolhida na mola
// de 0,25 s sem quique (PD-163); com movimento reduzido, troca no lugar. Duas formas:
// - `fundo`: poço muted com a escolhida em papel (Cartões | Lista | Matriz);
// - `sublinhado`: o texto com o traço de tinta embaixo da escolhida (Visão geral · Mídia · Aquisição).

export type OpcaoDoControle<T extends string> = { id: T; rotulo: string; icone?: ComponentType<{ className?: string; "aria-hidden"?: boolean }> }

export function ControleSegmentado<T extends string>({
  opcoes,
  valor,
  aoMudar,
  rotulo,
  forma = "fundo",
  className,
}: {
  opcoes: readonly OpcaoDoControle<T>[]
  valor: T
  aoMudar: (v: T) => void
  /** O nome do grupo para o leitor de tela ("Visão dos criativos"). */
  rotulo: string
  forma?: "fundo" | "sublinhado"
  className?: string
}) {
  const indicador = `${useId()}-indicador`
  const fundo = forma === "fundo"
  return (
    <ToggleGroup
      value={[valor]}
      // Clicar na escolhida não a desliga: sempre há uma visão.
      onValueChange={(v) => v[0] && v[0] !== valor && aoMudar(v[0] as T)}
      aria-label={rotulo}
      spacing={fundo ? 0.5 : 4}
      className={cn(fundo ? "rounded-lg bg-muted p-0.5" : "items-stretch", className)}
      data-slot="controle-segmentado"
    >
      {opcoes.map(({ id, rotulo: nome, icone: Icone }) => {
        const ativa = id === valor
        return (
          <ToggleGroupItem
            key={id}
            value={id}
            className={cn(
              "relative isolate text-muted-foreground hover:bg-transparent hover:text-foreground aria-pressed:bg-transparent aria-pressed:text-foreground data-[state=on]:bg-transparent",
              fundo ? "h-7 min-w-0 rounded-md px-2.5 text-[13px]/[18px]" : "h-9 min-w-0 rounded-none px-0.5 text-sm",
            )}
          >
            {ativa && (
              <m.span
                layoutId={indicador}
                transition={MOLA}
                aria-hidden
                className={cn("absolute -z-10", fundo ? "inset-0 rounded-md bg-card shadow-e1" : "inset-x-0 -bottom-px h-0.5 rounded-full bg-foreground")}
              />
            )}
            {Icone && <Icone aria-hidden className="size-4" />}
            {nome}
          </ToggleGroupItem>
        )
      })}
    </ToggleGroup>
  )
}
