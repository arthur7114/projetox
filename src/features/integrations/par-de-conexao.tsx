import { ArrowLeftRight, Check } from "lucide-react"
import { m } from "motion/react"

import { CURVA, DURACAO } from "@/components/movimento/tokens"
import { LogoDaFonte, LogoDaTheGrowth } from "@/features/integrations/logo-da-fonte"

/**
 * O par do conectar (PD-043 · direção visual › 5, Integrações): a The Growth e a fonte lado a lado, com as setas entre
 * as duas. Quando a conexão fecha, as setas giram uma vez e viram ✓ (600 ms, sem quique). Decorativo: o título e o
 * passo do diálogo dizem o estado.
 */
export function ParDeConexao({ nome, conectado }: { nome: string; conectado: boolean }) {
  return (
    <div aria-hidden data-slot="par-de-conexao" className="flex items-center gap-2.5">
      <LogoDaTheGrowth />
      <span className="grid size-6 place-items-center">
        {conectado ? (
          <m.span key="ok" initial={{ rotate: -180, scale: 0.6, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} transition={{ duration: DURACAO.dado, ease: CURVA.chegada }} className="grid place-items-center">
            <Check className="size-4 text-good" strokeWidth={2.5} />
          </m.span>
        ) : (
          <ArrowLeftRight className="size-4 text-muted-foreground" />
        )}
      </span>
      <LogoDaFonte nome={nome} />
    </div>
  )
}
