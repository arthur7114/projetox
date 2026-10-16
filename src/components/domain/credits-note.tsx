import { Coins } from "lucide-react"
import { Link } from "react-router"

import { buttonVariants } from "@/components/ui/button"
import { empresaAberta } from "@/lib/conta/empresa-aberta"
import { renovaEm, useIa } from "@/lib/conta/ia"
import { cn } from "@/lib/utils"

/** Até quanto o saldo é "baixo" (PD-057). */
const SALDO_BAIXO = 60
const creditos = (n: number) => `${new Intl.NumberFormat("pt-BR").format(n)} ${Math.abs(n) === 1 ? "crédito" : "créditos"}`

/**
 * Abre Configurações › Créditos de IA com o pedido de compra aberto. Sem `voltar`: o pedido não credita na hora (o
 * time da The Growth lança a recarga depois do pagamento), então a confirmação fica em Créditos de IA.
 */
export const COMPRAR_CREDITOS = "/settings?secao=creditos&comprar=1"

/** Quem não gerencia o espaço não compra (PD-078): lê a quem pedir, sem link para um diálogo que não abre para ela. */
export const PECA_CREDITOS = "Peça créditos a quem gerencia o espaço."

/**
 * Aviso de saldo nas telas que gastam crédito (PD-057 · PRD § 22): esgotado, insuficiente para a ação da tela
 * (`falta`, o custo dela) ou baixo (até 60). Com saldo folgado não renderiza. Faixa sólida, como as notas da
 * plataforma: tracejado é só lacuna de dado (PD-046). O saldo é o do espaço, da API (PD-084 · PD-087): a tela que já
 * leu passa `real`; sem ele, o aviso lê o saldo da empresa aberta (nenhuma tela perde o aviso em silêncio).
 */
export function CreditsNote({ id, falta, compact = false, className, real }: { id?: string; falta?: { custo: number; oque: string } | null; compact?: boolean; className?: string; real?: { saldo: number; renova: string } }) {
  const lido = useIa(real ? null : (empresaAberta?.id ?? null))
  const total = real?.saldo ?? lido.dados?.saldo
  if (total === undefined) return null
  const saldo = { total }
  const renova = real?.renova ?? renovaEm()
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
      {empresaAberta?.espaco.gerencia === false ? (
        <span className="text-muted-foreground">{PECA_CREDITOS}</span>
      ) : (
        <Link to={COMPRAR_CREDITOS} className={cn(buttonVariants({ variant: "outline", size: "xs" }))}>
          Comprar créditos
        </Link>
      )}
    </div>
  )
}
