import { useCallback, useMemo, type ReactNode } from "react"

import { CreditsContext, type CreditsValue } from "@/app/credits-context"
import { usePersistentState } from "@/lib/persist"
import { activeCompanyId } from "@/mocks/companies"
import { AGORA, alertaDe, lancamentosIniciais, saldoDe, SALDO_BAIXO, type Lancamento, type Pacote } from "@/mocks/credits"
import { currentUser } from "@/mocks/misc"

let seq = 0
// O id leva o relógio: o histórico guardado no navegador (PD-036) sobrevive à recarga, e o contador recomeça.
const novoId = (p: string) => `${p}-${Date.now().toString(36)}-${++seq}`

// Créditos de IA — ver `credits-context.ts` para o contrato do valor.
export function CreditsProvider({ children }: { children: ReactNode }) {
  const [lancamentos, setLancamentos] = usePersistentState<Lancamento[]>("creditos:lancamentos", lancamentosIniciais, "pessoa")
  const saldo = useMemo(() => saldoDe(lancamentos), [lancamentos])
  const alerta = useMemo(() => alertaDe(lancamentos), [lancamentos])

  const podeGastar = useCallback((custo: number) => saldo.total >= custo, [saldo.total])

  const gastar = useCallback<CreditsValue["gastar"]>(
    ({ feature, amount, title }) => {
      if (saldo.total < amount) return false
      setLancamentos((l) => [{ id: novoId("c"), kind: "consumo", amount: -amount, when: AGORA, title, feature, company: activeCompanyId, by: currentUser.name }, ...l])
      return true
    },
    [saldo.total, setLancamentos]
  )

  const comprar = useCallback(
    (pacote: Pacote) => setLancamentos((l) => [{ id: novoId("r"), kind: "recarga", amount: pacote.creditos, valor: pacote.preco, when: AGORA, title: `Pacote de ${pacote.creditos} créditos`, by: currentUser.name }, ...l]),
    [setLancamentos]
  )

  const simular = useCallback<CreditsValue["simular"]>(
    (kind) => {
      const alvo = kind === "baixo" ? Math.round((2 * SALDO_BAIXO) / 3) : 0
      if (saldo.total <= alvo) return false
      setLancamentos((l) => [{ id: novoId("a"), kind: "ajuste", amount: alvo - saldo.total, when: AGORA, title: "Ajuste de saldo", by: "Dados de exemplo" }, ...l])
      return true
    },
    [saldo.total, setLancamentos]
  )

  const value = useMemo(() => ({ lancamentos, saldo, alerta, podeGastar, gastar, comprar, simular }), [lancamentos, saldo, alerta, podeGastar, gastar, comprar, simular])
  return <CreditsContext.Provider value={value}>{children}</CreditsContext.Provider>
}
