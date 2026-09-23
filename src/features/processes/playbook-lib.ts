import { useEffect } from "react"

import { usePlaybooks } from "@/app/use-playbooks"
import { itemsOf, type Playbook, type PlaybookProgress, type PlaybookStep } from "@/mocks/playbooks"

export type PlaybookStatus = "nao-iniciado" | "em-andamento" | "concluido"

export type PlaybookState = {
  done: number
  total: number
  status: PlaybookStatus
  startedAt: string | null
  finishedAt: string | null
  /** Primeira etapa com item por marcar: "Continuar" leva à âncora dela. `null` quando concluído. */
  next: { number: number; step: PlaybookStep } | null
}

/** Estado de um playbook a partir do progresso guardado: o catálogo e o detalhe dizem a mesma coisa. */
export function playbookState(p: Playbook, entry: PlaybookProgress | undefined): PlaybookState {
  const checked = new Set(entry?.checked ?? [])
  const total = itemsOf(p).length
  const done = itemsOf(p).filter((i) => checked.has(i.id)).length
  const status: PlaybookStatus = done === 0 ? "nao-iniciado" : done >= total ? "concluido" : "em-andamento"
  const i = p.steps.findIndex((s) => s.items.some((x) => !checked.has(x.id)))
  return {
    done,
    total,
    status,
    startedAt: done ? (entry?.startedAt ?? null) : null,
    finishedAt: status === "concluido" ? (entry?.finishedAt ?? null) : null,
    next: i === -1 ? null : { number: i + 1, step: p.steps[i] },
  }
}

/** Estado do playbook na empresa ativa. */
export function usePlaybookState(p: Playbook) {
  const { progress } = usePlaybooks()
  return playbookState(p, progress[p.id])
}

export const stepCount = (p: Playbook) => `${p.steps.length} ${p.steps.length === 1 ? "etapa" : "etapas"}`

/** "Conversão · 5 etapas em 1 semana": a duração entra na frase para a cadeia "·" ficar em dois segmentos (PD-046). */
export const metaLine = (p: Playbook) => `${p.category} · ${stepCount(p)} em ${p.duration}`

/** O aviso some depois de 4 s; com "Desfazer", depois de 8 s (DESIGN.md › Status Note). */
export function useClearPlaybookNote() {
  const { lastChange, undo, clearLastChange } = usePlaybooks()
  useEffect(() => {
    if (!lastChange) return
    const t = setTimeout(clearLastChange, undo ? 8000 : 4000)
    return () => clearTimeout(t)
  }, [lastChange, undo, clearLastChange])
}
