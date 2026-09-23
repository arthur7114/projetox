import { useEffect } from "react"

import { useLearn } from "@/app/use-learn"

/** A confirmação de Formações e Playbooks some depois de 4 s, como a `StatusNote` das outras telas. */
export function useClearLastChange() {
  const { lastChange, clearLastChange } = useLearn()
  useEffect(() => {
    if (!lastChange) return
    const t = setTimeout(clearLastChange, 4000)
    return () => clearTimeout(t)
  }, [lastChange, clearLastChange])
}
