import { Coins } from "lucide-react"
import { Link } from "react-router"

import { useCredits } from "@/app/use-credits"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { creditos, RENOVA_EM, SALDO_BAIXO } from "@/mocks/credits"

/** Abre Configurações › Créditos de IA com a compra aberta. */
export const COMPRAR_CREDITOS = "/settings?secao=creditos&comprar=1"

/** A compra volta para onde a pessoa estava (a conversa com o agente já leva `?conversa=` na URL). */
const comprarDaqui = () => {
  const aqui = window.location.pathname + window.location.search
  return window.location.pathname.startsWith("/settings") ? COMPRAR_CREDITOS : `${COMPRAR_CREDITOS}&voltar=${encodeURIComponent(aqui)}`
}

/**
 * Aviso de saldo nas telas que gastam crédito (PD-057 · PRD § 22): esgotado, insuficiente para a ação da tela
 * (`falta`, o custo dela) ou baixo (até 60). Com saldo folgado não renderiza. Faixa sólida, como as notas da
 * plataforma: tracejado é só lacuna de dado (PD-046).
 */
export function CreditsNote({ id, falta, compact = false, className, real }: { id?: string; falta?: { custo: number; oque: string } | null; compact?: boolean; className?: string; real?: { saldo: number; renova: string } }) {
  const doExemplo = useCredits().saldo
  // Empresa real (PD-084): o saldo do espaço vem da API e a renovação é o dia 1 do mês que vem.
  const saldo = real ? { total: real.saldo } : doExemplo
  const renova = real?.renova ?? RENOVA_EM
  const esgotado = saldo.total <= 0
  const insuficiente = !!falta && saldo.total < falta.custo
  if (!esgotado && !insuficiente && saldo.total > SALDO_BAIXO) return null
  return (
    <div id={id} role="status" className={cn("flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-xl bg-muted/60", compact ? "px-3 py-2 text-xs" : "px-4 py-2.5 text-sm", className)} data-slot="credits-note">
      <span className="flex min-w-0 items-start gap-2">
        <Coins aria-hidden className={cn("shrink-0 text-muted-foreground", compact ? "mt-px size-3.5" : "mt-0.5 size-4")} />
        {esgotado ? (
          <span>
            <span className="font-medium">Créditos de IA esgotados.</span> <span className="text-muted-foreground">A franquia renova em {renova}.</span>
          </span>
        ) : insuficiente ? (
          <span>
            <span className="font-medium">Saldo insuficiente.</span>{" "}
            <span className="text-muted-foreground">
              {falta.oque} custa {creditos(falta.custo)} e restam {saldo.total}.
            </span>
          </span>
        ) : (
          <span>
            <span className="font-medium">Saldo baixo: {creditos(saldo.total)} de IA.</span> <span className="text-muted-foreground">A franquia renova em {renova}.</span>
          </span>
        )}
      </span>
      <Link to={comprarDaqui()} className={cn(buttonVariants({ variant: "outline", size: "xs" }))}>
        Comprar créditos
      </Link>
    </div>
  )
}
