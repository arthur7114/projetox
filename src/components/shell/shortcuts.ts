/**
 * Tecla do acorde `g` + letra por rota (PD-025). Documentado em DESIGN.md › Navigation. Segue o menu da
 * PD-103: Agentes = a, Conhecimento = b, Concorrentes = o; Formações e Serviços saíram (as rotas levam ao Início). Desempenho, E-commerce e Achados ficam fora do menu:
 * E-commerce e Achados mantêm `g e` e `g n`; Desempenho se abre por Dashboards. Área "em breve" não tem atalho.
 */
export const GO_KEYS: Record<string, string> = {
  "/": "i",
  "/dashboards": "d",
  "/reports": "r",
  "/goals": "m",
  "/commerce": "e",
  "/agents": "a",
  "/processes": "b",
  "/competitors": "o",
  "/integrations": "t",
  "/settings": "c",
  "/intelligence": "n",
}

/**
 * Abre o painel do Ask e leva o foco ao campo de pergunta. Na tela com a própria caixa de conversa (o Início · PD-135),
 * o foco vai para ela, sem abrir o painel.
 */
export function focusAsk(setOpen: (v: boolean) => void) {
  const daTela = document.querySelector<HTMLElement>("[data-conversa-da-tela] textarea")
  if (daTela) {
    daTela.focus()
    daTela.scrollIntoView({ block: "nearest" })
    return
  }
  setOpen(true)
  requestAnimationFrame(() => document.getElementById("ask-composer")?.focus())
}
