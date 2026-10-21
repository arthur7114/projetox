import { m } from "motion/react"
import type { ReactNode } from "react"
import { useMatches } from "react-router"

import { CURVA, ROTA } from "@/components/movimento/tokens"
import { cn } from "@/lib/utils"

/**
 * Troca de rota (PD-163 · direção visual › 4, receita 3): a tela nova entra com opacidade e 4 px de subida em 180 ms, sem
 * saída (a tela velha não fica segurando). A chave é a tela, não o endereço: trocar de campanha dentro do Desempenho ou
 * de conversa dentro dos Agentes não remonta nada. Barra lateral e cabeçalho ficam fora e não animam. Com movimento
 * reduzido, só a opacidade.
 */
export function TrocaDeRota({ children, className }: { children: ReactNode; className?: string }) {
  // [0] é a shell; [1] é a tela aberta nela.
  const tela = useMatches()[1]?.id ?? "shell"
  return (
    <m.div
      key={tela}
      data-slot="troca-de-rota"
      initial={{ opacity: 0, y: ROTA.subida }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: ROTA.duracao, ease: CURVA.chegada }}
      className={cn("flex min-w-0 flex-1 flex-col", className)}
    >
      {children}
    </m.div>
  )
}
