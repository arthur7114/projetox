/**
 * Tecla do acorde `g` + letra por rota (PD-025). Documentado em DESIGN.md › Navigation. Segue o menu do
 * print (PD-044): Programação = p, Formações = f, Playbooks = b. Desempenho e Achados ficaram fora do menu:
 * Achados mantém o `g n`; Desempenho se abre por Dashboards. Área "em breve" não tem atalho.
 */
export const GO_KEYS: Record<string, string> = {
  "/": "i",
  "/dashboards": "d",
  "/reports": "r",
  "/routines": "p",
  "/goals": "m",
  "/commerce": "e",
  "/agents": "a",
  "/learn": "f",
  "/playbooks": "b",
  "/integrations": "t",
  "/settings": "c",
  "/intelligence": "n",
}

/** Abre o painel do Ask e leva o foco ao campo de pergunta. */
export function focusAsk(setOpen: (v: boolean) => void) {
  setOpen(true)
  requestAnimationFrame(() => document.getElementById("ask-composer")?.focus())
}
