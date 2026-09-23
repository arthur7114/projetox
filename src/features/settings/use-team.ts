import { useCallback, useState } from "react"

import { loadState, usePersistentState } from "@/lib/persist"
import { COMPANIES, activeCompanyId } from "@/mocks/companies"
import { HOJE, PLANO, equipeInicial, pessoasNoPlano, type Adicional, type Equipe, type Pedidos } from "@/mocks/team"

/**
 * Pessoas e plano (Q40 A · PD-053): a equipe da empresa ativa, a das outras (o que ficou guardado para elas neste
 * navegador, ou o seed) e os pedidos de adicional. O limite conta as pessoas únicas de todas, convites incluídos.
 * Um uso por tela: duas cópias do mesmo estado persistido não se veriam.
 */
export function useTeam() {
  const [equipe, setEquipe] = usePersistentState<Equipe>("equipe", () => equipeInicial(activeCompanyId), "empresa")
  // A outra empresa não muda com esta aberta (trocar recarrega a página · PD-042): lê uma vez.
  const [outras] = useState(() =>
    COMPANIES.filter((c) => c.id !== activeCompanyId).map((c) => ({ id: c.id, name: c.name, equipe: loadState<Equipe>("equipe", equipeInicial(c.id), "empresa", c.id) }))
  )
  const noPlano = pessoasNoPlano([equipe, ...outras.map((o) => o.equipe)])
  const [pedidos, setPedidos] = usePersistentState<Pedidos>("plano:pedidos", {}, "pessoa")
  const solicitar = useCallback((id: Adicional) => setPedidos((p) => (p[id] ? p : { ...p, [id]: HOJE })), [setPedidos])
  return { equipe, setEquipe, outras, noPlano, noLimite: noPlano >= PLANO.pessoas, pedidos, solicitar }
}

export type TeamState = ReturnType<typeof useTeam>
