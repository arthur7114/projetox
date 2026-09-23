import { useCallback, useMemo, useState, type ReactNode } from "react"

import { LearnContext } from "@/app/learn-context"
import { usePersistentState } from "@/lib/persist"
import { findCourse, lessonsOf } from "@/mocks/learn"
import { assets } from "@/mocks/misc"

/** "Hoje" do protótipo (o dado vai até 19 set; relatórios e rotinas contam a partir de 21 set). */
const TODAY = "21 set 2026"

const seedDone = (courseId: string) => {
  const c = findCourse(courseId)
  return new Set(c ? lessonsOf(c).slice(0, c.done).map((x) => x.id) : [])
}

// Progresso · posição · anotações · downloads — ver `learn-context.ts` para o contrato do valor.
// Guardado no navegador (PD-036) e da pessoa, não da empresa (PD-042): trocar de empresa não zera as
// formações. As aulas concluídas ficam como lista de ids (um `Set` não sobrevive ao JSON), e um valor
// guardado em outro formato cai no seed em vez de quebrar a tela.
export function LearnProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = usePersistentState<Record<string, string[]>>("aprender:aulas", {}, "pessoa")
  const [finishedAt, setFinishedAt] = usePersistentState<Record<string, string | null>>("aprender:concluidas", {}, "pessoa")
  const [positions, setPositions] = usePersistentState<Record<string, number>>("aprender:posicoes", {}, "pessoa")
  const [notes, setNotes] = usePersistentState<Record<string, string>>("aprender:anotacoes", {}, "pessoa")
  const [downloaded, setDownloaded] = usePersistentState<Record<string, boolean>>("aprender:baixados", {}, "pessoa")
  const [lastChange, setLastChange] = useState<string | null>(null)

  const doneSet = useCallback((id: string) => (Array.isArray(progress[id]) ? new Set(progress[id]) : seedDone(id)), [progress])
  const doneOf = useCallback((id: string) => doneSet(id).size, [doneSet])
  const isDone = useCallback((courseId: string, lessonId: string) => doneSet(courseId).has(lessonId), [doneSet])

  const complete = useCallback(
    (courseId: string, lessonId: string) => {
      const c = findCourse(courseId)
      const cur = doneSet(courseId)
      if (!c || cur.has(lessonId)) return
      const next = new Set(cur).add(lessonId)
      const total = lessonsOf(c).length
      setProgress((m) => ({ ...m, [courseId]: [...next] }))
      if (next.size === total) {
        setFinishedAt((m) => ({ ...m, [courseId]: TODAY }))
        setLastChange(`${c.title}: formação concluída. Certificado disponível.`)
      } else {
        const lesson = lessonsOf(c).find((x) => x.id === lessonId)
        setLastChange(`Aula concluída: ${lesson?.title ?? lessonId} · ${next.size} de ${total}`)
      }
    },
    [doneSet, setProgress, setFinishedAt]
  )

  const restart = useCallback(
    (id: string) => {
      const c = findCourse(id)
      if (!c) return
      setProgress((m) => ({ ...m, [id]: [] }))
      setFinishedAt((m) => ({ ...m, [id]: null }))
      setPositions((m) => Object.fromEntries(Object.entries(m).filter(([k]) => !lessonsOf(c).some((x) => x.id === k))))
      setLastChange(`${c.title}: progresso zerado para refazer`)
    },
    [setProgress, setFinishedAt, setPositions]
  )

  const completedAtOf = useCallback(
    (id: string) => {
      const c = findCourse(id)
      if (!c || doneSet(id).size < lessonsOf(c).length) return null
      return finishedAt[id] ?? c.completedAt ?? TODAY
    },
    [doneSet, finishedAt]
  )

  const positionOf = useCallback((id: string) => positions[id] ?? 0, [positions])
  const savePosition = useCallback((id: string, s: number) => setPositions((m) => (m[id] === s ? m : { ...m, [id]: s })), [setPositions])
  const noteOf = useCallback((id: string) => notes[id] ?? "", [notes])
  const saveNote = useCallback(
    (id: string, text: string) => {
      setNotes((m) => ({ ...m, [id]: text }))
      setLastChange(text.trim() ? "Anotação salva" : "Anotação apagada")
    },
    [setNotes]
  )

  const downloadedOf = useCallback((id: string) => downloaded[id] ?? false, [downloaded])
  const downloadsOf = useCallback(
    (id: string) => (assets.find((a) => a.id === id)?.downloads ?? 0) + (downloaded[id] ? 1 : 0),
    [downloaded]
  )
  // O arquivo é o material de uma etapa ou de uma formação; o playbook virou processo (Q37 A · PD-050).
  const markDownloaded = useCallback(
    (id: string) => {
      setDownloaded((m) => ({ ...m, [id]: true }))
      setLastChange(`Material baixado: ${assets.find((a) => a.id === id)?.title ?? id}`)
    },
    [setDownloaded]
  )

  const clearLastChange = useCallback(() => setLastChange(null), [])

  const value = useMemo(
    () => ({ doneOf, isDone, complete, restart, completedAtOf, positionOf, savePosition, noteOf, saveNote, downloadedOf, markDownloaded, downloadsOf, lastChange, clearLastChange }),
    [doneOf, isDone, complete, restart, completedAtOf, positionOf, savePosition, noteOf, saveNote, downloadedOf, markDownloaded, downloadsOf, lastChange, clearLastChange]
  )
  return <LearnContext.Provider value={value}>{children}</LearnContext.Provider>
}
