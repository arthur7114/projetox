import { BarrasDaMarca } from "@/components/movimento/sinal-de-trabalho"
import { cn } from "@/lib/utils"

// O Perguntar à IA flutuante (PD-208): a bolinha de 56 px no canto inferior direito abre o painel por cima da tela, sem
// empurrar o conteúdo. As barras da marca são o sinal da IA (nunca ✨ · PD-076); trabalhando, elas se mexem (PD-163).
// Serve à shell (com o atalho `/`) e ao link público do dashboard (PD-146), por isso não lê o contexto da shell.

/** A moldura do painel aberto: flutuante no canto; no celular, a tela inteira. */
export const PAINEL_FLUTUANTE =
  "fixed inset-0 z-40 flex flex-col overflow-hidden bg-popover text-popover-foreground shadow-e3 sm:inset-auto sm:right-4 sm:bottom-4 sm:h-[min(40rem,calc(100dvh-5rem))] sm:w-[25rem] sm:rounded-2xl sm:border motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-200"

export function BolinhaDaIa({
  rotulo = "Perguntar à IA",
  atalho,
  trabalhando = false,
  onClick,
  className,
}: {
  rotulo?: string
  /** O atalho do teclado, anunciado e na dica ("/"). */
  atalho?: string
  trabalhando?: boolean
  onClick: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={rotulo}
      aria-keyshortcuts={atalho}
      title={atalho ? `${rotulo} (atalho: ${atalho})` : rotulo}
      data-slot="bolinha-da-ia"
      className={cn(
        "fixed right-4 bottom-4 z-40 flex size-14 items-center justify-center rounded-full bg-brand-ocean text-white shadow-e3 outline-none",
        "transition-[transform,box-shadow] duration-(--dur-2) ease-(--ease-out) hover:shadow-e3 motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-95",
        "focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-90 motion-safe:duration-200",
        className,
      )}
    >
      <BarrasDaMarca modo={trabalhando ? "trabalhando" : "parado"} className={cn("size-6", !trabalhando && "fill-white")} />
    </button>
  )
}
