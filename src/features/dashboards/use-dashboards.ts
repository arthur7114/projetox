import { usePersistentState } from "@/lib/persist"
import { builtInDashboards, customSeed, type DashboardSpec } from "@/mocks/dashboards"

/**
 * Dashboards personalizados e links compartilhados da empresa ativa (PD-070), guardados no navegador (PD-036 · PD-042).
 * `links`: id do dashboard → token do link ativo. `encerrados`: tokens de links que pararam de valer neste navegador.
 */
export function useDashboards() {
  const [custom, setCustom] = usePersistentState<DashboardSpec[]>("dashboards:personalizados", customSeed)
  const [links, setLinks] = usePersistentState<Record<string, string>>("dashboards:links", {})
  const [encerrados, setEncerrados] = usePersistentState<string[]>("dashboards:encerrados", [])
  const builtIn = builtInDashboards()
  const find = (id: string | undefined) => builtIn.find((d) => d.id === id) ?? custom.find((d) => d.id === id)
  return {
    builtIn,
    custom,
    find,
    isCustom: (id: string) => custom.some((d) => d.id === id),
    save: (d: DashboardSpec) => setCustom((list) => (list.some((x) => x.id === d.id) ? list.map((x) => (x.id === d.id ? d : x)) : [d, ...list])),
    remove: (id: string) => setCustom((list) => list.filter((x) => x.id !== id)),
    restore: (d: DashboardSpec, index: number) => setCustom((list) => [...list.slice(0, index), d, ...list.slice(index)]),
    linkOf: (id: string) => links[id],
    share: (id: string, token: string) => setLinks((m) => ({ ...m, [id]: token })),
    unshare: (id: string) => {
      const t = links[id]
      if (t) setEncerrados((l) => [...l, t])
      setLinks((m) => {
        const n = { ...m }
        delete n[id]
        return n
      })
    },
    encerrados,
  }
}
