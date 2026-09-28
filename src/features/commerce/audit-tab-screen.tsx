import { AlertTriangle, Check, Minus } from "lucide-react"
import { Link } from "react-router"

import { useTriage } from "@/app/use-triage"
import { Panel } from "@/components/domain/panel"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { CommerceNoStore } from "@/features/commerce/commerce-screen"
import { CommerceHeader } from "@/features/commerce/components/commerce-header"
import { cn } from "@/lib/utils"
import { auditChecks, store, type AuditCheck, type AuditStatus } from "@/mocks/commerce"
import { activeCompany } from "@/mocks/companies"
import type { ItemStatus } from "@/mocks/intelligence"

const ORDEM: AuditStatus[] = ["problema", "nao-medido", "ok"]
const ROTULO: Record<AuditStatus, string> = { problema: "Problema", "nao-medido": "Não medido", ok: "Ok" }
const MARCA: Record<AuditStatus, { icon: typeof Check; className: string }> = {
  problema: { icon: AlertTriangle, className: "text-destructive" },
  "nao-medido": { icon: Minus, className: "text-muted-foreground" },
  ok: { icon: Check, className: "text-emerald-700" },
}
/** Achado tratado em Achados: a verificação diz o estado dele em vez de repetir o problema como novo. */
const TRATADO: Partial<Record<ItemStatus, string>> = { decided: "decidido em Achados", resolved: "resolvido em Achados", snoozed: "adiado em Achados", seen: "ignorado em Achados" }

// 03 E-commerce › Auditoria (screen-contracts.md › 03 · PD-075 · Q70 A): verificações da loja com Ok, Problema ou Não
// medido. Cada problema é um achado aberto em Achados (regras Q3, Q4 e C7 de detection-rules.md).
export function AuditTabScreen() {
  return activeCompany.hasStore ? <Auditoria /> : <CommerceNoStore />
}

function Auditoria() {
  const { statusOf } = useTriage()
  const conta = (st: AuditStatus) => auditChecks.filter((c) => c.status === st).length
  const problemas = conta("problema")
  useAskScreenContext("E-commerce › Auditoria", [
    `${problemas} de ${auditChecks.length} verificações com problema`,
    ...auditChecks.filter((c) => c.status !== "ok").map((c) => `${ROTULO[c.status]}: ${c.titulo}. ${c.detalhe}`),
  ])
  const ordenadas = [...auditChecks].sort((a, b) => ORDEM.indexOf(a.status) - ORDEM.indexOf(b.status))

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <CommerceHeader />
      <Panel
        title={`Auditoria da ${store.name}`}
        titleId="auditoria"
        meta={`${problemas} com problema, ${conta("ok")} ok e ${conta("nao-medido")} não medida`}
      >
        <ul className="-mx-2 flex flex-col divide-y divide-border/70">
          {ordenadas.map((c) => (
            <Verificacao key={c.id} c={c} tratado={c.achado ? TRATADO[statusOf(c.achado)] : undefined} />
          ))}
        </ul>
      </Panel>
    </div>
  )
}

function Verificacao({ c, tratado }: { c: AuditCheck; tratado?: string }) {
  const { icon: Icon, className } = MARCA[c.status]
  return (
    <li className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 gap-y-1 px-2 py-3 sm:grid-cols-[1.25rem_minmax(0,1fr)_auto]">
      <Icon aria-hidden className={cn("mt-0.5 size-4", className)} />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-sm font-semibold tracking-tight">{c.titulo}</span>
          <span className={cn("text-xs", className)}>{ROTULO[c.status]}</span>
        </span>
        <span className="text-sm text-muted-foreground">{c.detalhe}</span>
        <span className="text-xs text-muted-foreground">
          {c.fonte}
          {tratado && <> · {tratado}</>}
        </span>
      </span>
      {c.achado && (
        <Link to={`/intelligence/${c.achado}`} className="col-start-2 self-center text-xs font-medium text-primary underline-offset-4 hover:underline sm:col-start-3">
          Ver achado
        </Link>
      )}
    </li>
  )
}
