import { useLearn } from "@/app/use-learn"
import { lessonsOf, type Course, type Lesson } from "@/mocks/learn"
import type { Asset } from "@/mocks/misc"

export type CourseStatus = "nao-iniciada" | "em-andamento" | "concluida"
export const STATUS_LABEL: Record<CourseStatus, string> = { "nao-iniciada": "não iniciada", "em-andamento": "em andamento", concluida: "concluída" }

export const courseHref = (c: Course) => `/learn/${c.id}`
export const lessonHref = (c: Course, l: Lesson) => `/learn/${c.id}/${l.id}`

/** Estado de uma formação lido do `LearnProvider`: o catálogo, a formação e a aula dizem a mesma coisa. */
export function useCourseState(c: Course) {
  const { doneOf, isDone, completedAtOf } = useLearn()
  const lessons = lessonsOf(c)
  const done = doneOf(c.id)
  const total = lessons.length
  const next = lessons.find((x) => !isDone(c.id, x.id)) ?? null
  const status: CourseStatus = done === 0 ? "nao-iniciada" : done >= total ? "concluida" : "em-andamento"
  // Um verbo por destino: começar e continuar abrem a aula; rever abre a formação.
  const cta =
    status === "concluida" || !next
      ? { label: "Rever", to: courseHref(c) }
      : { label: status === "nao-iniciada" ? "Começar" : "Continuar", to: lessonHref(c, next) }
  return { lessons, done, total, next, status, cta, completedAt: completedAtOf(c.id) }
}

/** Arquivo de texto no lugar do original: o botão entrega algo em vez de prometer. */
export function downloadText(filename: string, lines: string[]) {
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/markdown" }))
  const el = document.createElement("a")
  el.href = url
  el.download = filename
  el.click()
  URL.revokeObjectURL(url)
}
export const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")

/** Material (de uma etapa de playbook ou de uma formação) em arquivo de texto, com título, categoria e formato de origem. */
export function downloadMaterial(a: Asset) {
  downloadText(`${slug(a.title)}.md`, [`# ${a.title}`, "", `Categoria: ${a.category}`, `Formato de origem: ${a.format}`])
}
/** Nome anterior (Formação e Aula ainda chamam assim): o arquivo era o playbook antes de ele virar processo (Q37 A). */
export const downloadPlaybook = downloadMaterial
