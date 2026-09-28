/**
 * Tecla do acorde `g` + letra por rota (PD-025). Documentado em DESIGN.md › Navigation. Segue o menu da
 * PD-065: Formações = f, Processos = b, Serviços = s. Desempenho, E-commerce e Achados ficam fora do menu:
 * E-commerce e Achados mantêm `g e` e `g n`; Desempenho se abre por Dashboards. Área "em breve" não tem atalho.
 */
export const GO_KEYS: Record<string, string> = {
  "/": "i",
  "/dashboards": "d",
  "/reports": "r",
  "/goals": "m",
  "/commerce": "e",
  "/agents": "a",
  "/learn": "f",
  "/processes": "b",
  "/services": "s",
  "/integrations": "t",
  "/settings": "c",
  "/intelligence": "n",
}

/** Abre o painel do Ask e leva o foco ao campo de pergunta. */
export function focusAsk(setOpen: (v: boolean) => void) {
  setOpen(true)
  requestAnimationFrame(() => document.getElementById("ask-composer")?.focus())
}
