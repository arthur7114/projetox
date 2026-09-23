import { useCallback, useMemo, useState, type ReactNode } from "react"

import { PlaybooksContext } from "@/app/playbooks-context"
import { usePersistentState } from "@/lib/persist"
import { findPlaybook, itemsOf, playbookProgressSeed, type PlaybookProgress } from "@/mocks/playbooks"

/** "Hoje" do protótipo (o dado vai até 19 set; relatórios, rotinas e formações contam a partir de 21 set). */
const TODAY = "21 set"

type Progress = Record<string, PlaybookProgress>

const without = (m: Progress, id: string): Progress => Object.fromEntries(Object.entries(m).filter(([k]) => k !== id))

/**
 * Valor guardado em outro formato cai no seed em vez de quebrar a tela; item que o playbook não tem mais sai da
 * conta, e o playbook sem item marcado deixa de ter registro (volta a "não iniciado").
 */
function clean(raw: unknown): Progress {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return playbookProgressSeed
  const out: Progress = {}
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    const p = findPlaybook(id)
    const e = value as Partial<PlaybookProgress> | null
    if (!p || !e || typeof e.startedAt !== "string" || !Array.isArray(e.checked)) continue
    const valid = new Set(itemsOf(p).map((i) => i.id))
    const checked = [...new Set(e.checked)].filter((x): x is string => typeof x === "string" && valid.has(x))
    if (!checked.length) continue
    out[id] = { startedAt: e.startedAt, checked, ...(checked.length === valid.size && typeof e.finishedAt === "string" ? { finishedAt: e.finishedAt } : {}) }
  }
  return out
}

// Progresso dos playbooks, por empresa — ver `playbooks-context.ts` para o contrato do valor.
export function PlaybooksProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = usePersistentState<Progress>("playbooks:progresso", playbookProgressSeed, "empresa")
  const progress = useMemo(() => clean(stored), [stored])
  const [lastChange, setLastChange] = useState<string | null>(null)
  const [undo, setUndo] = useState<(() => void) | null>(null)

  const note = useCallback((msg: string, undoFn: (() => void) | null = null) => {
    setLastChange(msg)
    setUndo(undoFn ? () => () => { undoFn(); setLastChange(null); setUndo(null) } : null)
  }, [])

  const isChecked = useCallback((playbookId: string, itemId: string) => progress[playbookId]?.checked.includes(itemId) ?? false, [progress])

  const toggle = useCallback(
    (playbookId: string, itemId: string) => {
      const p = findPlaybook(playbookId)
      const total = p ? itemsOf(p).length : 0
      if (!p || !itemsOf(p).some((i) => i.id === itemId)) return
      const atual = progress[playbookId]
      const marcando = !atual?.checked.includes(itemId)
      const checked = marcando ? [...(atual?.checked ?? []), itemId] : (atual?.checked ?? []).filter((x) => x !== itemId)
      if (!checked.length) {
        // Desmarcar o último item volta o playbook a "não iniciado": a data de início é a do próximo primeiro item.
        // Sem contagem no aviso: zero não aparece (PD-046).
        setStored(without(progress, playbookId))
        note("Item desmarcado")
        return
      }
      const concluido = checked.length === total
      setStored({ ...progress, [playbookId]: { startedAt: atual?.startedAt ?? TODAY, checked, ...(concluido ? { finishedAt: TODAY } : {}) } })
      note(concluido ? `${p.title}: playbook concluído` : `${marcando ? "Item marcado" : "Item desmarcado"} · ${checked.length} de ${total}`)
    },
    [progress, setStored, note]
  )

  const restart = useCallback(
    (playbookId: string) => {
      const p = findPlaybook(playbookId)
      const antes = progress[playbookId]
      if (!p || !antes) return
      setStored(without(progress, playbookId))
      note(`${p.title}: progresso zerado`, () => setStored((m) => ({ ...clean(m), [playbookId]: antes })))
    },
    [progress, setStored, note]
  )

  const clearLastChange = useCallback(() => {
    setLastChange(null)
    setUndo(null)
  }, [])

  const value = useMemo(
    () => ({ progress, isChecked, toggle, restart, lastChange, undo, clearLastChange }),
    [progress, isChecked, toggle, restart, lastChange, undo, clearLastChange]
  )
  return <PlaybooksContext.Provider value={value}>{children}</PlaybooksContext.Provider>
}
