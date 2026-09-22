import { useCallback, useMemo, useState, type ReactNode } from "react"

import { LearnContext } from "@/app/learn-context"
import { assets, courses } from "@/mocks/misc"
import { usePersistentState } from "@/lib/persist"

// Progresso e downloads — ver `learn-context.ts` para o contrato do valor.
export function LearnProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = usePersistentState<Record<string, number>>("aprender:progresso", {})
  const [downloaded, setDownloaded] = usePersistentState<Record<string, boolean>>("aprender:baixados", {})
  const [lastChange, setLastChange] = useState<string | null>(null)

  const doneOf = useCallback(
    (id: string) => progress[id] ?? courses.find((c) => c.id === id)?.done ?? 0,
    [progress]
  )

  const advance = useCallback(
    (id: string) => {
      const c = courses.find((x) => x.id === id)
      if (!c) return
      setProgress((m) => {
        const atual = m[id] ?? c.done
        const prox = Math.min(c.lessons, atual + 1)
        setLastChange(prox === c.lessons ? `${c.title}: curso concluído` : `${c.title}: aula ${prox} de ${c.lessons}`)
        return { ...m, [id]: prox }
      })
    },
    [setProgress]
  )

  const restart = useCallback((id: string) => {
    const c = courses.find((x) => x.id === id)
    if (!c) return
    setProgress((m) => ({ ...m, [id]: 0 }))
    setLastChange(`${c.title}: progresso zerado para refazer`)
  }, [setProgress])

  const downloadedOf = useCallback((id: string) => downloaded[id] ?? false, [downloaded])
  const downloadsOf = useCallback(
    (id: string) => (assets.find((a) => a.id === id)?.downloads ?? 0) + (downloaded[id] ? 1 : 0),
    [downloaded]
  )
  const markDownloaded = useCallback((id: string) => {
    setDownloaded((m) => ({ ...m, [id]: true }))
    setLastChange(`Material baixado: ${assets.find((a) => a.id === id)?.title ?? id}`)
  }, [setDownloaded])

  const clearLastChange = useCallback(() => setLastChange(null), [])

  const value = useMemo(
    () => ({ doneOf, advance, restart, downloadedOf, markDownloaded, downloadsOf, lastChange, clearLastChange }),
    [doneOf, advance, restart, downloadedOf, markDownloaded, downloadsOf, lastChange, clearLastChange]
  )
  return <LearnContext.Provider value={value}>{children}</LearnContext.Provider>
}
