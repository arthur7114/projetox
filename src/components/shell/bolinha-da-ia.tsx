import { X } from "lucide-react"
import { AnimatePresence, m } from "motion/react"
import { useEffect, useState, type ReactNode } from "react"

import { BarrasDaMarca } from "@/components/movimento/sinal-de-trabalho"
import { CURVA, DURACAO } from "@/components/movimento/tokens"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// O Perguntar à IA flutuante (PD-208): a bolinha de 56 px no canto inferior direito abre o painel por cima da tela, sem
// empurrar o conteúdo. As barras da marca são o sinal da IA (nunca ✨ · PD-076); trabalhando, elas se mexem (PD-163).
// Serve à shell (com o atalho `/`) e ao link público do dashboard (PD-146), por isso não lê o contexto da shell.
//
// O convite (contrato 16.3, 23/10): o balão da IA logo acima da bolinha, com a ponta nela, chamando para a conversa.
// Entra depois de a página assentar (os números já rolaram); tocar no balão faz o que ele oferece (`onAceitarConvite`,
// senão abre a conversa), o ✕ dispensa. Quem chama decide o texto e guarda a dispensa (a bolinha some com o painel
// aberto e o estado daqui iria junto).

/** A moldura do painel aberto: flutuante no canto; no celular, a tela inteira. */
export const PAINEL_FLUTUANTE =
  "fixed inset-0 z-40 flex flex-col overflow-hidden bg-popover text-popover-foreground shadow-e3 sm:inset-auto sm:right-4 sm:bottom-4 sm:h-[min(40rem,calc(100dvh-5rem))] sm:w-[25rem] sm:rounded-2xl sm:border motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-200"

/** Quanto o convite espera para entrar: o h1 e as peças terminam de rolar e desenhar antes (600 ms). */
const ATRASO_DO_CONVITE = 1500

export function BolinhaDaIa({
  rotulo = "Perguntar à IA",
  atalho,
  trabalhando = false,
  convite,
  onAceitarConvite,
  onDispensarConvite,
  onClick,
  className,
}: {
  rotulo?: string
  /** O atalho do teclado, anunciado e na dica ("/"). */
  atalho?: string
  trabalhando?: boolean
  /** O balão da IA acima da bolinha; sem ele, só a bolinha. */
  convite?: ReactNode
  /** Tocar no balão; sem ele, abre a conversa como a bolinha. */
  onAceitarConvite?: () => void
  onDispensarConvite?: () => void
  onClick: () => void
  className?: string
}) {
  const [conviteNaTela, setConviteNaTela] = useState(false)
  const temConvite = !!convite
  useEffect(() => {
    if (!temConvite) return
    const t = setTimeout(() => setConviteNaTela(true), ATRASO_DO_CONVITE)
    return () => clearTimeout(t)
  }, [temConvite])

  return (
    <>
      <AnimatePresence>
        {temConvite && conviteNaTela && (
          <m.div
            key="convite"
            data-slot="convite-da-ia"
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, transition: { duration: DURACAO.rapido, ease: CURVA.saida } }}
            transition={{ duration: DURACAO.base, ease: CURVA.chegada }}
            className="fixed right-4 bottom-21 z-40 flex w-[min(17rem,calc(100vw-2rem))] origin-bottom-right items-start gap-1 rounded-xl border bg-popover py-3 pr-1.5 pl-4 text-popover-foreground shadow-e3"
          >
            <button type="button" onClick={onAceitarConvite ?? onClick} className="-my-1 flex flex-1 flex-col gap-0.5 rounded-md py-1 text-left text-sm text-pretty outline-none focus-visible:ring-3 focus-visible:ring-ring">
              {convite}
            </button>
            <Button variant="ghost" size="icon-xs" className="-mt-1.5 shrink-0 text-muted-foreground" aria-label="Fechar a mensagem da IA" onClick={onDispensarConvite}>
              <X />
            </Button>
            {/* A ponta do balão, no meio da bolinha (16 px da borda + 28 px do raio). */}
            <span aria-hidden className="absolute right-5.5 -bottom-1.5 size-3 rotate-45 border-r border-b bg-popover" />
          </m.div>
        )}
      </AnimatePresence>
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
    </>
  )
}
