/** Tecla do acorde `g` + letra por rota (PD-025). Documentado em DESIGN.md › Navigation. */
export const GO_KEYS: Record<string, string> = {
  "/": "i",
  "/performance": "d",
  "/commerce": "e",
  "/intelligence": "n",
  "/agents": "a",
  "/goals": "m",
  "/reports": "r",
  "/routines": "o",
  "/learn": "p",
  "/integrations": "t",
  "/settings": "c",
}

/** Abre o painel do Ask e leva o foco ao campo de pergunta. */
export function focusAsk(setOpen: (v: boolean) => void) {
  setOpen(true)
  requestAnimationFrame(() => document.getElementById("ask-composer")?.focus())
}
